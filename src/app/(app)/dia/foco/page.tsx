import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { minutesToHours, pct, todayISO } from "@/lib/utils";
import { lastDays } from "@/lib/dates";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { FocusTimer } from "../focus-timer";
import { Soundscapes } from "./soundscapes";

export const metadata: Metadata = { title: "Foco" };

export default async function FocoPage() {
  const u = await requireUser();
  const today = todayISO();
  const week = lastDays(7, today);

  const [sessions, byArea, totals] = await Promise.all([
    query<{ id: number; minutes: number; area: string; started_at: string }>(
      "SELECT id, minutes, area, started_at FROM focus_sessions WHERE user_id = ? AND started_at >= ? ORDER BY started_at DESC LIMIT 12",
      [u.uid, week[0]],
    ),
    query<{ area: string; minutes: number }>(
      "SELECT area, SUM(minutes) AS minutes FROM focus_sessions WHERE user_id = ? AND started_at >= ? GROUP BY area ORDER BY minutes DESC",
      [u.uid, week[0]],
    ),
    query<{ today: number; week: number; n: number }>(
      `SELECT COALESCE(SUM(CASE WHEN DATE(started_at) = ? THEN minutes END),0) AS today,
              COALESCE(SUM(minutes),0) AS week, COUNT(*) AS n
       FROM focus_sessions WHERE user_id = ? AND started_at >= ?`,
      [today, u.uid, week[0]],
    ),
  ]);

  const t = totals[0] ?? { today: 0, week: 0, n: 0 };
  const maxArea = Math.max(1, ...byArea.map((a) => Number(a.minutes)));
  const timeFmt = new Intl.DateTimeFormat("es-DO", { weekday: "short", hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-6">
      <PageHeader title="Foco" description="Una tarea, un temporizador. Las pausas también son parte del trabajo." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Hoy" value={minutesToHours(Number(t.today))} tone="accent" /></Reveal>
        <Reveal i={2}><Stat label="Últimos 7 días" value={minutesToHours(Number(t.week))} /></Reveal>
        <Reveal i={3}><Stat label="Sesiones" value={Number(t.n)} sub="en 7 días" /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={4}>
          <Card className="h-full">
            <CardHeader title="Temporizador" hint="Al terminar un bloque de foco se guarda solo." />
            <FocusTimer />
          </Card>
        </Reveal>
        <Reveal i={5} className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader title="Sonidos" hint="Ruido generado en tu navegador, sin descargas." />
            <Soundscapes />
          </Card>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Reveal i={6}>
          <Card className="h-full">
            <CardHeader title="Por área" hint="Últimos 7 días" />
            <ul className="space-y-3.5">
              {byArea.map((a) => (
                <li key={a.area} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span>{a.area}</span>
                    <span className="tabular-nums text-muted">{minutesToHours(Number(a.minutes))}</span>
                  </div>
                  <Progress value={pct(Number(a.minutes), maxArea)} />
                </li>
              ))}
              {!byArea.length && <p className="text-sm text-muted">Aún no hay sesiones esta semana.</p>}
            </ul>
          </Card>
        </Reveal>
        <Reveal i={7}>
          <Card className="h-full">
            <CardHeader title="Sesiones recientes" />
            <ul className="-mx-2 divide-y">
              {sessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-2 py-2.5 text-sm">
                  <span>
                    {s.area}
                    <span className="ml-2 text-xs capitalize text-muted">{timeFmt.format(new Date(s.started_at.replace(" ", "T")))}</span>
                  </span>
                  <span className="tabular-nums">{s.minutes} min</span>
                </li>
              ))}
              {!sessions.length && <p className="px-2 text-sm text-muted">Sin sesiones todavía.</p>}
            </ul>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
