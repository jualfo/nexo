"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { one, query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/utils";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.coerce.number().min(0).max(999_999_999);
const optId = z.coerce.number().int().positive().optional().catch(undefined);

function refresh(...paths: string[]) {
  for (const p of ["/finanzas", ...paths]) revalidatePath(p);
}

async function owns(table: "accounts" | "household_members" | "savings_goals" | "budgets", id: number, userId: number) {
  return !!(await one(`SELECT id FROM ${table} WHERE id = ? AND user_id = ?`, [id, userId]));
}

// ───────── Cuentas / tarjetas
export async function addAccount(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({
      name: z.string().trim().min(1).max(80),
      kind: z.enum(["checking", "savings", "credit", "cash"]).catch("checking"),
      last4: z.string().regex(/^\d{4}$/).optional().or(z.literal("")),
      opening_balance: z.coerce.number().min(-999_999_999).max(999_999_999).catch(0),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success) return;
  await query("INSERT INTO accounts (user_id, name, kind, last4, opening_balance) VALUES (?, ?, ?, ?, ?)", [
    u.uid, d.data.name, d.data.kind, d.data.last4 || null, d.data.opening_balance,
  ]);
  refresh("/finanzas/tarjetas");
}

export async function deleteAccount(accountId: number) {
  const u = await requireUser();
  await query("DELETE FROM accounts WHERE id = ? AND user_id = ?", [accountId, u.uid]);
  refresh("/finanzas/tarjetas", "/finanzas/movimientos");
}

// ───────── Movimientos
export async function addTransaction(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({
      account_id: z.coerce.number().int().positive(),
      type: z.enum(["out", "in"]).catch("out"),
      amount: money.refine((n) => n > 0),
      category: z.string().trim().min(1).max(40).catch("Otros"),
      description: z.string().trim().min(1).max(160),
      occurred_at: isoDate.catch(todayISO()),
      member_id: optId,
      shared: z.literal("1").optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success || !(await owns("accounts", d.data.account_id, u.uid))) return;
  const memberId = d.data.member_id && (await owns("household_members", d.data.member_id, u.uid)) ? d.data.member_id : null;
  const signed = d.data.type === "out" ? -d.data.amount : d.data.amount;
  await query(
    "INSERT INTO transactions (user_id, account_id, amount, category, description, occurred_at, member_id, shared) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [u.uid, d.data.account_id, signed, d.data.category, d.data.description, d.data.occurred_at, memberId, d.data.shared ? 1 : 0],
  );
  refresh("/finanzas/movimientos", "/finanzas/insights", "/finanzas/presupuestos", "/finanzas/hogar", "/finanzas/tarjetas");
}

export async function deleteTransaction(txId: number) {
  const u = await requireUser();
  await query("DELETE FROM transactions WHERE id = ? AND user_id = ?", [txId, u.uid]);
  refresh("/finanzas/movimientos", "/finanzas/insights", "/finanzas/presupuestos", "/finanzas/hogar");
}

// ───────── Presupuestos
export async function saveBudget(form: FormData) {
  const u = await requireUser();
  const d = z.object({ category: z.string().trim().min(1).max(40), monthly_limit: money.refine((n) => n > 0) }).safeParse(Object.fromEntries(form));
  if (!d.success) return;
  await query(
    "INSERT INTO budgets (user_id, category, monthly_limit) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE monthly_limit = VALUES(monthly_limit)",
    [u.uid, d.data.category, d.data.monthly_limit],
  );
  refresh("/finanzas/presupuestos");
}

export async function deleteBudget(budgetId: number) {
  const u = await requireUser();
  await query("DELETE FROM budgets WHERE id = ? AND user_id = ?", [budgetId, u.uid]);
  refresh("/finanzas/presupuestos");
}

// ───────── Ahorro
export async function addSavingsGoal(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({ name: z.string().trim().min(1).max(120), target: money.refine((n) => n > 0), due_date: isoDate.optional().or(z.literal("")) })
    .safeParse(Object.fromEntries(form));
  if (!d.success) return;
  await query("INSERT INTO savings_goals (user_id, name, target, due_date) VALUES (?, ?, ?, ?)", [u.uid, d.data.name, d.data.target, d.data.due_date || null]);
  refresh("/finanzas/ahorro");
}

export async function moveSavings(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({ goal_id: z.coerce.number().int().positive(), amount: money.refine((n) => n > 0), direction: z.enum(["in", "out"]) })
    .safeParse(Object.fromEntries(form));
  if (!d.success || !(await owns("savings_goals", d.data.goal_id, u.uid))) return;
  const delta = d.data.direction === "in" ? d.data.amount : -d.data.amount;
  await query("UPDATE savings_goals SET saved = GREATEST(0, saved + ?) WHERE id = ? AND user_id = ?", [delta, d.data.goal_id, u.uid]);
  refresh("/finanzas/ahorro");
}

export async function deleteSavingsGoal(goalId: number) {
  const u = await requireUser();
  await query("DELETE FROM savings_goals WHERE id = ? AND user_id = ?", [goalId, u.uid]);
  refresh("/finanzas/ahorro");
}

// ───────── Hogar
export async function addMember(form: FormData) {
  const u = await requireUser();
  const d = z
    .object({ name: z.string().trim().min(1).max(80), share: z.coerce.number().int().min(0).max(100).catch(50) })
    .safeParse(Object.fromEntries(form));
  if (!d.success) return;
  await query("INSERT INTO household_members (user_id, name, share) VALUES (?, ?, ?)", [u.uid, d.data.name, d.data.share]);
  refresh("/finanzas/hogar", "/finanzas/movimientos");
}

export async function deleteMember(memberId: number) {
  const u = await requireUser();
  await query("DELETE FROM household_members WHERE id = ? AND user_id = ?", [memberId, u.uid]);
  refresh("/finanzas/hogar", "/finanzas/movimientos");
}
