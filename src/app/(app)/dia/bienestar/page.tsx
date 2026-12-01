import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { minutesToHours, todayISO } from "@/lib/utils";
import { fmt, lastDays } from "@/lib/dates";
import { MOODS } from "@/lib/constants";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { WellnessToday } from "./wellness-today";
import { WellnessChart } from "./wellness-chart";

export const metadata: Metadata = { title: "Bienestar" };

export default async function BienestarPage() {
  const u = await requireUser();
  const today = todayISO();
  const days = lastDays(14, today);

  const rows = await query<{ log_date: string; water_ml: number; sleep_min: number; mood: number | null }>(
    "SELECT log_date, water_ml, sleep_min, mood FROM wellness_logs WHERE user_id = ? AND log_date >= ? ORDER BY log_date",
    [u.uid, days[0]],
  );
  const map = new Map(rows.map((r) => [String(r.log_date).slice(0, 10), r]));
  const t = map.get(today);
  const series = days.map((d) => ({
    label: fmt(d, { day: "numeric" }),
    water: (map.get(d)?.water_ml ?? 0) / 1000,
    sleep: (map.get(d)?.sleep_min ?? 0) / 60,
  }));
  const logged = rows.filter((r) => r.sleep_min > 0);
  const avgSleep = logged.length ? Math.round(logged.reduce((s, r) => s + r.sleep_min, 0) / logged.length) : 0;
  const moods = rows.filter((r) => r.mood);
  const avgMood = moods.length ? Math.round(moods.reduce((s, r) => s + (r.mood ?? 0), 0) / moods.length) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Bienestar" description="Agua, sueño y ánimo: lo básico que sostiene todo lo demás." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Sueño promedio" value={avgSleep ? minutesToHours(avgSleep) : "—"} sub="últimos 14 días" /></Reveal>
        <Reveal i={2}><Stat label="Ánimo promedio" value={avgMood ? `${MOODS[avgMood - 1].emoji} ${MOODS[avgMood - 1].label}` : "—"} /></Reveal>
        <Reveal i={3}><Stat label="Días registrados" value={`${rows.length}/14`} /></Reveal>
      </div>

      <Reveal i={4}>
        <WellnessToday initial={{ water_ml: t?.water_ml ?? 0, sleep_min: t?.sleep_min ?? 0, mood: t?.mood ?? null }} />
      </Reveal>

      <Reveal i={5}>
        <Card>
          <CardHeader title="Últimos 14 días" hint="Agua (L) y sueño (h)" />
          <WellnessChart data={series} />
        </Card>
      </Reveal>
    </div>
  );
}
