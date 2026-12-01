"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one, pool, query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { addDays } from "@/lib/dates";
import { FREQUENCIES, PAYMENT_METHODS, type Frequency } from "@/lib/business";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.coerce.number().min(0).max(999_999_999);
const id = z.coerce.number().int().positive();

function refresh(...paths: string[]) {
  for (const p of ["/negocio", ...paths]) revalidatePath(p);
}

async function ownsClient(userId: number, clientId: number) {
  return !!(await one("SELECT id FROM clients WHERE id = ? AND user_id = ?", [clientId, userId]));
}

async function nextNumber(userId: number, table: "invoices" | "estimates", prefix: string) {
  const row = await one<{ n: number | null }>(
    `SELECT MAX(CAST(SUBSTRING_INDEX(number, '-', -1) AS UNSIGNED)) AS n FROM ${table} WHERE user_id = ?`,
    [userId],
  );
  return `${prefix}-${(Number(row?.n) || (table === "invoices" ? 2000 : 100)) + 1}`;
}

// ───────── Clientes
export async function addClient(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({
      name: z.string().trim().min(1).max(160),
      contact: z.string().trim().max(120).optional(),
      email: z.string().trim().email().max(190).optional().or(z.literal("")),
      city: z.string().trim().max(80).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success) return;
  await query("INSERT INTO clients (user_id, name, contact, email, city) VALUES (?, ?, ?, ?, ?)", [
    u.uid, d.data.name, d.data.contact || null, d.data.email || null, d.data.city || null,
  ]);
  refresh("/negocio/clientes");
}

// ───────── Cotizaciones
export async function addEstimate(form: FormData) {
  const u = await requireUser();
  const d = z.object({ client_id: id, title: z.string().trim().min(1).max(200), amount: money }).safeParse(Object.fromEntries(form));
  if (!d.success || !(await ownsClient(u.uid, d.data.client_id))) return;
  const number = await nextNumber(u.uid, "estimates", "COT");
  await query("INSERT INTO estimates (user_id, client_id, number, title, amount, status, created_at) VALUES (?, ?, ?, ?, ?, 'draft', ?)", [
    u.uid, d.data.client_id, number, d.data.title, d.data.amount, todayISO(),
  ]);
  refresh("/negocio/cotizaciones");
}

export async function moveEstimate(estimateId: number, status: "draft" | "sent" | "accepted" | "declined") {
  const u = await requireUser();
  if (!["draft", "sent", "accepted", "declined"].includes(status)) return;
  await query("UPDATE estimates SET status = ? WHERE id = ? AND user_id = ?", [status, estimateId, u.uid]);
  refresh("/negocio/cotizaciones");
}

export async function estimateToInvoice(estimateId: number) {
  const u = await requireUser();
  const e = await one<{ client_id: number; title: string; amount: number; number: string }>(
    "SELECT client_id, title, amount, number FROM estimates WHERE id = ? AND user_id = ? AND status = 'accepted'",
    [estimateId, u.uid],
  );
  if (!e) return;
  const invId = await createInvoice(u.uid, e.client_id, e.title, [{ description: `${e.title} (${e.number})`, qty: 1, unit_price: Number(e.amount) }], 30, "draft");
  await query("DELETE FROM estimates WHERE id = ? AND user_id = ?", [estimateId, u.uid]);
  refresh("/negocio/cotizaciones", "/negocio/facturas");
  redirect(`/negocio/facturas/${invId}`);
}

// ───────── Facturas
type Item = { description: string; qty: number; unit_price: number };

async function createInvoice(userId: number, clientId: number, title: string, items: Item[], dueDays: number, status: "draft" | "sent") {
  const total = items.reduce((s, i) => s + i.qty * i.unit_price, 0);
  const number = await nextNumber(userId, "invoices", "FAC");
  const issued = todayISO();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(
      "INSERT INTO invoices (user_id, client_id, number, title, amount, status, issued_at, due_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [userId, clientId, number, title, total, status, issued, addDays(issued, dueDays)],
    );
    const invoiceId = (r as { insertId: number }).insertId;
    for (const it of items) {
      await conn.query("INSERT INTO invoice_items (invoice_id, description, qty, unit_price) VALUES (?, ?, ?, ?)", [invoiceId, it.description, it.qty, it.unit_price]);
    }
    await conn.commit();
    return invoiceId;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function addInvoice(form: FormData) {
  const u = await requireUser();
  const base = z
    .object({ client_id: id, title: z.string().trim().min(1).max(200), due_days: z.coerce.number().int().min(0).max(365).catch(30), send: z.string().optional() })
    .safeParse(Object.fromEntries(form));
  if (!base.success || !(await ownsClient(u.uid, base.data.client_id))) return;

  const desc = form.getAll("item_description").map(String);
  const qty = form.getAll("item_qty").map(Number);
  const price = form.getAll("item_price").map(Number);
  const items: Item[] = desc
    .map((d, i) => ({ description: d.trim().slice(0, 200), qty: Math.max(0, qty[i] || 0), unit_price: Math.max(0, price[i] || 0) }))
    .filter((i) => i.description && i.qty > 0);
  if (!items.length) return;

  const invId = await createInvoice(u.uid, base.data.client_id, base.data.title, items, base.data.due_days, base.data.send ? "sent" : "draft");
  refresh("/negocio/facturas");
  redirect(`/negocio/facturas/${invId}`);
}

export async function setInvoiceStatus(invoiceId: number, status: "sent" | "paid" | "void" | "draft") {
  const u = await requireUser();
  if (!["sent", "paid", "void", "draft"].includes(status)) return;
  await query("UPDATE invoices SET status = ?, paid_at = IF(? = 'paid', CURDATE(), NULL) WHERE id = ? AND user_id = ?", [status, status, invoiceId, u.uid]);
  refresh("/negocio/facturas", `/negocio/facturas/${invoiceId}`, "/negocio/pagos", "/negocio/clientes");
}

// ───────── Pagos
export async function addPayment(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({
      description: z.string().trim().min(1).max(200),
      amount: money.refine((n) => n > 0),
      method: z.enum(PAYMENT_METHODS).catch("Transferencia"),
      received_at: isoDate.catch(todayISO()),
      client_id: z.coerce.number().int().optional().catch(undefined),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success) return;
  const clientId = d.data.client_id && (await ownsClient(u.uid, d.data.client_id)) ? d.data.client_id : null;
  await query("INSERT INTO payments (user_id, client_id, description, amount, method, received_at) VALUES (?, ?, ?, ?, ?, ?)", [
    u.uid, clientId, d.data.description, d.data.amount, d.data.method, d.data.received_at,
  ]);
  refresh("/negocio/pagos");
}

// ───────── Recurrentes
function advance(date: string, f: Frequency) {
  const spec = FREQUENCIES[f];
  if (spec.days) return addDays(date, spec.days);
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + spec.months);
  return d.toISOString().slice(0, 10);
}

export async function addRecurring(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({
      client_id: id,
      title: z.string().trim().min(1).max(200),
      amount: money.refine((n) => n > 0),
      frequency: z.enum(["weekly", "monthly", "quarterly", "yearly"]).catch("monthly"),
      next_date: isoDate.catch(todayISO()),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success || !(await ownsClient(u.uid, d.data.client_id))) return;
  await query("INSERT INTO recurring_invoices (user_id, client_id, title, amount, frequency, next_date) VALUES (?, ?, ?, ?, ?, ?)", [
    u.uid, d.data.client_id, d.data.title, d.data.amount, d.data.frequency, d.data.next_date,
  ]);
  refresh("/negocio/recurrentes");
}

export async function toggleRecurring(recId: number) {
  const u = await requireUser();
  await query("UPDATE recurring_invoices SET active = 1 - active WHERE id = ? AND user_id = ?", [recId, u.uid]);
  refresh("/negocio/recurrentes");
}

export async function runRecurring(recId: number) {
  const u = await requireUser();
  const r = await one<{ client_id: number; title: string; amount: number; frequency: Frequency; next_date: string }>(
    "SELECT client_id, title, amount, frequency, next_date FROM recurring_invoices WHERE id = ? AND user_id = ?",
    [recId, u.uid],
  );
  if (!r) return;
  await createInvoice(u.uid, r.client_id, r.title, [{ description: r.title, qty: 1, unit_price: Number(r.amount) }], 15, "sent");
  await query("UPDATE recurring_invoices SET next_date = ? WHERE id = ?", [advance(String(r.next_date).slice(0, 10), r.frequency), recId]);
  refresh("/negocio/recurrentes", "/negocio/facturas");
}

// ───────── Links de pago
export async function addPaymentLink(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({ title: z.string().trim().min(1).max(160), description: z.string().trim().max(500).optional(), amount: money.refine((n) => n > 0) })
    .safeParse(Object.fromEntries(form));
  if (!d.success) return;
  const slug = randomBytes(6).toString("base64url").toLowerCase();
  await query("INSERT INTO payment_links (user_id, slug, title, description, amount) VALUES (?, ?, ?, ?, ?)", [
    u.uid, slug, d.data.title, d.data.description || null, d.data.amount,
  ]);
  refresh("/negocio/checkouts");
}

export async function togglePaymentLink(linkId: number) {
  const u = await requireUser();
  await query("UPDATE payment_links SET active = 1 - active WHERE id = ? AND user_id = ?", [linkId, u.uid]);
  refresh("/negocio/checkouts");
}

export async function recordLinkPayment(linkId: number) {
  const u = await requireUser();
  const l = await one<{ title: string; amount: number }>("SELECT title, amount FROM payment_links WHERE id = ? AND user_id = ?", [linkId, u.uid]);
  if (!l) return;
  await query("UPDATE payment_links SET paid_count = paid_count + 1 WHERE id = ?", [linkId]);
  await query("INSERT INTO payments (user_id, description, amount, method, received_at) VALUES (?, ?, ?, 'Link de pago', ?)", [
    u.uid, l.title, l.amount, todayISO(),
  ]);
  refresh("/negocio/checkouts", "/negocio/pagos");
}

// ───────── Aprobaciones
export async function addApproval(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({
      kind: z.enum(["refund", "expense", "discount", "writeoff"]),
      title: z.string().trim().min(1).max(200),
      amount: money,
      requested_by: z.string().trim().max(120).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success) return;
  await query("INSERT INTO approvals (user_id, kind, title, amount, requested_by) VALUES (?, ?, ?, ?, ?)", [
    u.uid, d.data.kind, d.data.title, d.data.amount, d.data.requested_by || null,
  ]);
  refresh("/negocio/aprobaciones");
}

export async function decideApproval(approvalId: number, decision: "approved" | "rejected") {
  const u = await requireUser();
  if (!["approved", "rejected"].includes(decision)) return;
  await query("UPDATE approvals SET status = ?, decided_at = NOW() WHERE id = ? AND user_id = ? AND status = 'pending'", [decision, approvalId, u.uid]);
  refresh("/negocio/aprobaciones");
}
