import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { pct } from "@/lib/utils";
import { lastDays, streak } from "@/lib/dates";
import { HabitsHeatmap } from "./habits-heatmap";
import { Card, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { HabitGrid } from "../habit-grid";
import { ArchiveHabit, NewHabitForm } from "./habit-forms";

export const metadata: Metadata = { title: "Hábitos" };

export default async function HabitosPage() {
  const u = await requireUser();
  const days28 = lastDays(28);
  const days14 = days28.slice(-14);

  const days182 = lastDays(182);
  const [habits, logs, perDay] = await Promise.all([
    query<{ id: number; name: string }>("SELECT id, name FROM habits WHERE user_id = ? AND archived = 0 ORDER BY position, id", [u.uid]),
    query<{ habit_id: number; log_date: string }>(
      "SELECT l.habit_id, l.log_date FROM habit_logs l JOIN habits h ON h.id = l.habit_id WHERE h.user_id = ? AND l.log_date >= ?",
      [u.uid, days28[0]],
    ),
    query<{ d: string; n: number }>(
      "SELECT l.log_date AS d, COUNT(*) AS n FROM habit_logs l JOIN habits h ON h.id = l.habit_id WHERE h.user_id = ? AND l.log_date >= ? GROUP BY l.log_date",
      [u.uid, days182[0]],
    ),
  ]);
  const perDayMap = new Map(perDay.map((r) => [String(r.d).slice(0, 10), Number(r.n)]));
  const heat = days182.map((date) => ({ date, count: perDayMap.get(date) ?? 0 }));

  const byHabit = new Map<number, Set<string>>();
  for (const l of logs) {
    const d = String(l.log_date).slice(0, 10);
    if (!byHabit.has(l.habit_id)) byHabit.set(l.habit_id, new Set());
    byHabit.get(l.habit_id)!.add(d);
  }
  const doneKeys = logs.map((l) => `${l.habit_id}:${String(l.log_date).slice(0, 10)}`);

  return (
    <div className="space-y-6">
      <PageHeader title="Hábitos" description="Lo que repites te define. Marca cada día que lo cumples." />

      <Reveal i={1}>
        <Card className="overflow-x-auto">
          <CardHeader title="Últimos 14 días" />
          <HabitGrid habits={habits} days={days14} done={doneKeys} />
        </Card>
      </Reveal>

      <Reveal i={2}>
        <Card className="overflow-x-auto">
          <CardHeader title="Últimos 6 meses" />
          <HabitsHeatmap days={heat} period="en los últimos 6 meses" />
        </Card>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {habits.map((h, i) => {
          const set = byHabit.get(h.id) ?? new Set<string>();
          const rate = pct(set.size, 28);
          return (
            <Reveal key={h.id} i={i + 2}>
              <Card className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{h.name}</p>
                  <ArchiveHabit id={h.id} />
                </div>
                <div className="flex gap-6">
                  <div>
                    <p className="text-2xl font-semibold tabular-nums">{streak(set)}</p>
                    <p className="text-xs text-muted">días de racha</p>
                  </div>
                  <div>
                    <p className="text-2xl font-semibold tabular-nums">{rate}%</p>
                    <p className="text-xs text-muted">en 28 días</p>
                  </div>
                </div>
                <Progress value={rate} />
              </Card>
            </Reveal>
          );
        })}
        <Reveal i={habits.length + 2}>
          <Card className="h-full border-dashed bg-transparent shadow-none">
            <NewHabitForm />
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
