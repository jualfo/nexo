"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/utils";

export async function toggleTask(id: number) {
  const u = await requireUser();
  await query("UPDATE tasks SET done = 1 - done WHERE id = ? AND user_id = ?", [id, u.uid]);
  revalidatePath("/dia");
}

export async function addTask(form: FormData) {
  const u = await requireUser();
  const title = z.string().trim().min(1).max(200).safeParse(form.get("title"));
  if (!title.success) return;
  await query("INSERT INTO tasks (user_id, title, due_date) VALUES (?, ?, ?)", [u.uid, title.data, todayISO()]);
  revalidatePath("/dia");
}

export async function toggleHabit(habitId: number, date: string) {
  const u = await requireUser();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const owned = await query("SELECT id FROM habits WHERE id = ? AND user_id = ?", [habitId, u.uid]);
  if (!owned.length) return;
  const existing = await query("SELECT 1 FROM habit_logs WHERE habit_id = ? AND log_date = ?", [habitId, date]);
  if (existing.length) await query("DELETE FROM habit_logs WHERE habit_id = ? AND log_date = ?", [habitId, date]);
  else await query("INSERT INTO habit_logs (habit_id, log_date) VALUES (?, ?)", [habitId, date]);
  revalidatePath("/dia");
}

export async function logFocus(minutes: number, area: string) {
  const u = await requireUser();
  const m = Math.max(1, Math.min(240, Math.round(minutes)));
  const a = ["Trabajo", "Aprendizaje", "Casa", "Salud"].includes(area) ? area : "Trabajo";
  await query("INSERT INTO focus_sessions (user_id, minutes, area, started_at) VALUES (?, ?, ?, NOW())", [u.uid, m, a]);
  revalidatePath("/dia");
}
