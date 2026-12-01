"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { AREAS } from "@/lib/constants";

const area = z.enum(AREAS).catch("Trabajo");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hhmm = z.string().regex(/^\d{2}:\d{2}$/);

function refresh(...paths: string[]) {
  for (const p of ["/dia", ...paths]) revalidatePath(p);
}

// ───────── Tareas
export async function toggleTask(id: number) {
  const u = await requireUser();
  await query("UPDATE tasks SET done = 1 - done WHERE id = ? AND user_id = ?", [id, u.uid]);
  refresh("/dia/planner");
}

export async function addTask(form: FormData) {
  const u = await requireUser();
  const title = z.string().trim().min(1).max(200).safeParse(form.get("title"));
  if (!title.success) return;
  const date = isoDate.safeParse(form.get("date"));
  await query("INSERT INTO tasks (user_id, title, due_date) VALUES (?, ?, ?)", [u.uid, title.data, date.success ? date.data : todayISO()]);
  refresh("/dia/planner");
}

export async function deleteTask(id: number) {
  const u = await requireUser();
  await query("DELETE FROM tasks WHERE id = ? AND user_id = ?", [id, u.uid]);
  refresh("/dia/planner");
}

// ───────── Hábitos
export async function toggleHabit(habitId: number, date: string) {
  const u = await requireUser();
  if (!isoDate.safeParse(date).success) return;
  const owned = await query("SELECT id FROM habits WHERE id = ? AND user_id = ?", [habitId, u.uid]);
  if (!owned.length) return;
  const existing = await query("SELECT 1 FROM habit_logs WHERE habit_id = ? AND log_date = ?", [habitId, date]);
  if (existing.length) await query("DELETE FROM habit_logs WHERE habit_id = ? AND log_date = ?", [habitId, date]);
  else await query("INSERT INTO habit_logs (habit_id, log_date) VALUES (?, ?)", [habitId, date]);
  refresh("/dia/habitos", "/dia/insights");
}

export async function addHabit(form: FormData) {
  const u = await requireUser();
  const name = z.string().trim().min(1).max(120).safeParse(form.get("name"));
  if (!name.success) return;
  await query(
    "INSERT INTO habits (user_id, name, position) SELECT ?, ?, COALESCE(MAX(position), -1) + 1 FROM habits WHERE user_id = ?",
    [u.uid, name.data, u.uid],
  );
  refresh("/dia/habitos");
}

export async function archiveHabit(id: number) {
  const u = await requireUser();
  await query("UPDATE habits SET archived = 1 WHERE id = ? AND user_id = ?", [id, u.uid]);
  refresh("/dia/habitos");
}

// ───────── Foco
export async function logFocus(minutes: number, focusArea: string) {
  const u = await requireUser();
  const m = Math.max(1, Math.min(240, Math.round(minutes)));
  await query("INSERT INTO focus_sessions (user_id, minutes, area, started_at) VALUES (?, ?, ?, NOW())", [u.uid, m, area.parse(focusArea)]);
  refresh("/dia/foco", "/dia/insights");
}

// ───────── Metas
export async function addGoal(form: FormData) {
  const u = await requireUser();
  const data = z
    .object({
      title: z.string().trim().min(1).max(200),
      area,
      target: z.coerce.number().int().min(1).max(100000).catch(100),
      due_date: isoDate.optional().or(z.literal("")),
    })
    .safeParse(Object.fromEntries(form));
  if (!data.success) return;
  const d = data.data;
  await query("INSERT INTO goals (user_id, title, area, target, due_date) VALUES (?, ?, ?, ?, ?)", [
    u.uid, d.title, d.area, d.target, d.due_date || null,
  ]);
  refresh("/dia/metas");
}

export async function stepGoal(id: number, delta: number) {
  const u = await requireUser();
  const step = Math.max(-100000, Math.min(100000, Math.round(delta)));
  await query("UPDATE goals SET progress = LEAST(target, GREATEST(0, CAST(progress AS SIGNED) + ?)) WHERE id = ? AND user_id = ?", [step, id, u.uid]);
  refresh("/dia/metas", "/dia/insights");
}

export async function deleteGoal(id: number) {
  const u = await requireUser();
  await query("DELETE FROM goals WHERE id = ? AND user_id = ?", [id, u.uid]);
  refresh("/dia/metas");
}

// ───────── Planner
export async function addBlock(form: FormData) {
  const u = await requireUser();
  const data = z
    .object({ title: z.string().trim().min(1).max(160), area, block_date: isoDate, start_time: hhmm, end_time: hhmm })
    .safeParse(Object.fromEntries(form));
  if (!data.success) return;
  const d = data.data;
  const [start, end] = d.start_time < d.end_time ? [d.start_time, d.end_time] : [d.end_time, d.start_time];
  await query("INSERT INTO plan_blocks (user_id, title, area, block_date, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)", [
    u.uid, d.title, d.area, d.block_date, start, end,
  ]);
  refresh("/dia/planner");
}

export async function deleteBlock(id: number) {
  const u = await requireUser();
  await query("DELETE FROM plan_blocks WHERE id = ? AND user_id = ?", [id, u.uid]);
  refresh("/dia/planner");
}

// ───────── Bienestar
export async function saveWellness(input: { water_ml?: number; sleep_min?: number; mood?: number | null }) {
  const u = await requireUser();
  const today = todayISO();
  const water = input.water_ml == null ? null : Math.max(0, Math.min(10000, Math.round(input.water_ml)));
  const sleep = input.sleep_min == null ? null : Math.max(0, Math.min(1440, Math.round(input.sleep_min)));
  const mood = input.mood == null ? null : Math.max(1, Math.min(5, Math.round(input.mood)));
  await query(
    `INSERT INTO wellness_logs (user_id, log_date, water_ml, sleep_min, mood) VALUES (?, ?, COALESCE(?, 0), COALESCE(?, 0), ?)
     ON DUPLICATE KEY UPDATE
       water_ml = IF(? IS NULL, water_ml, VALUES(water_ml)),
       sleep_min = IF(? IS NULL, sleep_min, VALUES(sleep_min)),
       mood = IF(? IS NULL, mood, VALUES(mood))`,
    [u.uid, today, water, sleep, mood, water, sleep, mood],
  );
  refresh("/dia/bienestar", "/dia/insights");
}

// ───────── Diario
export async function addJournal(form: FormData) {
  const u = await requireUser();
  const data = z
    .object({ body: z.string().trim().min(1).max(5000), kind: z.enum(["entry", "gratitude"]).catch("entry") })
    .safeParse(Object.fromEntries(form));
  if (!data.success) return;
  await query("INSERT INTO journal_entries (user_id, kind, body) VALUES (?, ?, ?)", [u.uid, data.data.kind, data.data.body]);
  refresh("/dia/diario");
}

export async function deleteJournal(id: number) {
  const u = await requireUser();
  await query("DELETE FROM journal_entries WHERE id = ? AND user_id = ?", [id, u.uid]);
  refresh("/dia/diario");
}
