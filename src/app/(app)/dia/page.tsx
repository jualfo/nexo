import type { Metadata } from "next";
import { query, one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { greeting, minutesToHours, pct, todayISO } from "@/lib/utils";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/ui/reveal";
import { TaskList } from "./task-list";
import { FocusTimer } from "./focus-timer";
import { HabitGrid } from "./habit-grid";
import { FocusChart } from "./focus-chart";

export const metadata: Metadata = { title: "Hoy" };

function lastDays(n: number, end: string) {
  const out: string[] = [];
  const base = new Date(`${end}T12:00:00`);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export default async function DiaPage() {
  const u = await requireUser();
  const today = todayISO();
  const week = lastDays(7, today);
  const twoWeeks = lastDays(14, today);

  const [tasks, habits, logs, focusDays, goals, wellness] = await Promise.all([
    query<{ id: number; title: string; done: number }>(
      "SELECT id, title, done FROM tasks WHERE user_id = ? AND due_date = ? ORDER BY done, id",
      [u.uid, today],
    ),
    query<{ id: number; name: string }>(
      "SELECT id, name FROM habits WHERE user_id = ? AND archived = 0 ORDER BY position, id",
      [u.uid],
    ),
    query<{ habit_id: number; log_date: string }>(
      "SELECT l.habit_id, l.log_date FROM habit_logs l JOIN habits h ON h.id = l.habit_id WHERE h.user_id = ? AND l.log_date >= ?",
      [u.uid, week[0]],
    ),
    query<{ d: string; minutes: number }>(
      "SELECT DATE(started_at) AS d, SUM(minutes) AS minutes FROM focus_sessions WHERE user_id = ? AND started_at >= ? GROUP BY DATE(started_at)",
      [u.uid, twoWeeks[0]],
    ),
    query<{ id: number; title: string; area: string; target: number; progress: number; due_date: string | null }>(
      "SELECT id, title, area, target, progress, due_date FROM goals WHERE user_id = ? ORDER BY due_date IS NULL, due_date LIMIT 4",
      [u.uid],
    ),
    one<{ water_ml: number; sleep_min: number; mood: number | null }>(
      "SELECT water_ml, sleep_min, mood FROM wellness_logs WHERE user_id = ? AND log_date = ?",
      [u.uid, today],
    ),
  ]);

  const focusMap = new Map(focusDays.map((r) => [String(r.d).slice(0, 10), Number(r.minutes)]));
  const focusSeries = twoWeeks.map((d) => ({ date: d, minutes: focusMap.get(d) ?? 0 }));
  const focusToday = focusMap.get(today) ?? 0;
  const focusTotal = focusSeries.reduce((s, r) => s + r.minutes, 0);

  const logSet = new Set(logs.map((l) => `${l.habit_id}:${String(l.log_date).slice(0, 10)}`));
  const habitsToday = habits.filter((h) => logSet.has(`${h.id}:${today}`)).length;
  const done = tasks.filter((t) => t.done).length;
  const moods = ["", "Mal", "Regular", "Bien", "Muy bien", "Excelente"];

  const dateLabel = new Intl.DateTimeFormat("es-DO", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${today}T12:00:00`));

  return (
    <div className="space-y-6">
      <Reveal>
        <p className="text-sm capitalize text-muted">{dateLabel}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {greeting()}, {u.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-muted">
          {tasks.length - done > 0 ? `Te quedan ${tasks.length - done} tareas para hoy.` : "Terminaste tus tareas de hoy."}
        </p>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal i={1}><Stat label="Tareas" value={`${done}/${tasks.length}`} sub={`${pct(done, tasks.length)}% completado`} tone="accent" /></Reveal>
        <Reveal i={2}><Stat label="Foco hoy" value={minutesToHours(focusToday)} sub={`${minutesToHours(focusTotal)} en 14 días`} /></Reveal>
        <Reveal i={3}><Stat label="Hábitos hoy" value={`${habitsToday}/${habits.length}`} sub="Marca los que cumpliste abajo" /></Reveal>
        <Reveal i={4}>
          <Stat
            label="Bienestar"
            value={wellness ? `${(wellness.water_ml / 1000).toFixed(1)} L` : "—"}
            sub={wellness ? `${minutesToHours(wellness.sleep_min)} de sueño · ánimo ${moods[wellness.mood ?? 0] || "—"}` : "Sin registro hoy"}
          />
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={5} className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader title="Tareas de hoy" hint="Lo que hace que el día cuente." />
            <TaskList tasks={tasks.map((t) => ({ ...t, done: !!t.done }))} />
          </Card>
        </Reveal>
        <Reveal i={6}>
          <Card className="h-full">
            <CardHeader title="Sesión de foco" />
            <FocusTimer />
          </Card>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={7} className="xl:col-span-2">
          <Card className="h-full overflow-x-auto">
            <CardHeader title="Hábitos" hint="Últimos 7 días" />
            <HabitGrid habits={habits} days={week} done={[...logSet]} />
          </Card>
        </Reveal>
        <Reveal i={8}>
          <Card className="h-full">
            <CardHeader title="Metas" />
            <ul className="space-y-4">
              {goals.map((g) => {
                const p = pct(g.progress, g.target);
                return (
                  <li key={g.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">{g.title}</p>
                      <span className="text-xs tabular-nums text-muted">{p}%</span>
                    </div>
                    <Progress value={p} />
                    <Badge>{g.area}</Badge>
                  </li>
                );
              })}
              {!goals.length && <p className="text-sm text-muted">Aún no tienes metas.</p>}
            </ul>
          </Card>
        </Reveal>
      </div>

      <Reveal i={9}>
        <Card>
          <CardHeader title="Minutos de foco" hint="Últimos 14 días" />
          <FocusChart data={focusSeries} />
        </Card>
      </Reveal>
    </div>
  );
}
