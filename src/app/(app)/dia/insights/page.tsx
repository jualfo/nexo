import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { minutesToHours, pct } from "@/lib/utils";
import { fmt, lastDays } from "@/lib/dates";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LinkTabs, PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { FocusChart } from "../focus-chart";
import { HabitsChart } from "./habits-chart";

export const metadata: Metadata = { title: "Insights" };

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const u = await requireUser();
  const { r } = await searchParams;
  const range = [7, 14, 28].includes(Number(r)) ? Number(r) : 28;
  const days = lastDays(range);
  const from = days[0];

  const [focus, areas, habitCount, logs, goals, sleep] = await Promise.all([
    query<{ d: string; minutes: number }>(
      "SELECT DATE(started_at) AS d, SUM(minutes) AS minutes FROM focus_sessions WHERE user_id = ? AND started_at >= ? GROUP BY DATE(started_at)",
      [u.uid, from],
    ),
    query<{ area: string; minutes: number }>(
      "SELECT area, SUM(minutes) AS minutes FROM focus_sessions WHERE user_id = ? AND started_at >= ? GROUP BY area ORDER BY minutes DESC",
      [u.uid, from],
    ),
    query<{ n: number }>("SELECT COUNT(*) AS n FROM habits WHERE user_id = ? AND archived = 0", [u.uid]),
    query<{ d: string; n: number }>(
      "SELECT l.log_date AS d, COUNT(*) AS n FROM habit_logs l JOIN habits h ON h.id = l.habit_id WHERE h.user_id = ? AND h.archived = 0 AND l.log_date >= ? GROUP BY l.log_date",
      [u.uid, from],
    ),
    query<{ done: number; total: number; avg: number | null }>(
      "SELECT SUM(progress >= target) AS done, COUNT(*) AS total, AVG(LEAST(100, progress * 100 / target)) AS avg FROM goals WHERE user_id = ?",
      [u.uid],
    ),
    query<{ avg: number | null }>("SELECT AVG(NULLIF(sleep_min,0)) AS avg FROM wellness_logs WHERE user_id = ? AND log_date >= ?", [u.uid, from]),
  ]);

  const fMap = new Map(focus.map((f) => [String(f.d).slice(0, 10), Number(f.minutes)]));
  const focusSeries = days.map((d) => ({ date: d, minutes: fMap.get(d) ?? 0 }));
  const focusTotal = focusSeries.reduce((s, x) => s + x.minutes, 0);
  const best = focusSeries.reduce((a, b) => (b.minutes > a.minutes ? b : a), focusSeries[0]);

  const nHabits = Number(habitCount[0]?.n ?? 0);
  const lMap = new Map(logs.map((l) => [String(l.d).slice(0, 10), Number(l.n)]));
  const habitSeries = days.map((d) => ({ label: fmt(d, { day: "numeric", month: "short" }), pct: pct(lMap.get(d) ?? 0, nHabits) }));
  const habitRate = nHabits ? Math.round(habitSeries.reduce((s, x) => s + x.pct, 0) / days.length) : 0;

  const g = goals[0] ?? { done: 0, total: 0, avg: 0 };
  const sleepAvg = Math.round(Number(sleep[0]?.avg ?? 0));
  const topArea = areas[0];
  const maxArea = Math.max(1, ...areas.map((a) => Number(a.minutes)));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Insights"
        description="Cómo se sumaron los días, para que la próxima semana sea un poco mejor."
        action={
          <LinkTabs
            active={String(range)}
            tabs={[7, 14, 28].map((n) => ({ id: String(n), label: `${n} días`, href: `/dia/insights?r=${n}` }))}
          />
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal i={1}><Stat label="Foco" value={minutesToHours(focusTotal)} tone="accent" sub={`${minutesToHours(Math.round(focusTotal / range))} por día`} /></Reveal>
        <Reveal i={2}><Stat label="Hábitos cumplidos" value={`${habitRate}%`} sub={`${nHabits} hábitos activos`} /></Reveal>
        <Reveal i={3}><Stat label="Metas" value={`${Number(g.done ?? 0)} de ${Number(g.total ?? 0)}`} sub={`${Math.round(Number(g.avg ?? 0))}% de avance medio`} /></Reveal>
        <Reveal i={4}><Stat label="Sueño" value={sleepAvg ? minutesToHours(sleepAvg) : "—"} sub="promedio por noche" /></Reveal>
      </div>

      {focusTotal > 0 && (
        <Reveal i={5}>
          <Card className="bg-accent-soft border-transparent">
            <p className="text-[15px]">
              En los últimos {range} días te enfocaste <strong>{minutesToHours(focusTotal)}</strong>
              {topArea ? <>, sobre todo en <strong>{topArea.area.toLowerCase()}</strong></> : null}. Tu mejor día fue el{" "}
              <strong>{fmt(best.date, { weekday: "long", day: "numeric", month: "long" })}</strong> con {minutesToHours(best.minutes)}. Cumpliste el{" "}
              <strong>{habitRate}%</strong> de tus hábitos{sleepAvg ? <> y dormiste <strong>{minutesToHours(sleepAvg)}</strong> por noche</> : null}.
            </p>
          </Card>
        </Reveal>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={6} className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader title="Foco por día" />
            <FocusChart data={focusSeries} />
          </Card>
        </Reveal>
        <Reveal i={7}>
          <Card className="h-full">
            <CardHeader title="Foco por área" />
            <ul className="space-y-3.5">
              {areas.map((a) => (
                <li key={a.area} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span>{a.area}</span>
                    <span className="tabular-nums text-muted">{minutesToHours(Number(a.minutes))}</span>
                  </div>
                  <Progress value={pct(Number(a.minutes), maxArea)} />
                </li>
              ))}
              {!areas.length && <p className="text-sm text-muted">Sin sesiones en este periodo.</p>}
            </ul>
          </Card>
        </Reveal>
      </div>

      <Reveal i={8}>
        <Card>
          <CardHeader title="Hábitos cumplidos por día" hint="% de hábitos activos" />
          <HabitsChart data={habitSeries} />
        </Card>
      </Reveal>
    </div>
  );
}
