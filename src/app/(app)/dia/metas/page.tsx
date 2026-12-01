import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { pct, shortDate } from "@/lib/utils";
import { AREAS } from "@/lib/constants";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { LinkTabs, PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { GoalControls, NewGoalForm } from "./goal-controls";

export const metadata: Metadata = { title: "Metas" };

export default async function MetasPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const u = await requireUser();
  const { area = "all" } = await searchParams;

  const goals = await query<{ id: number; title: string; area: string; target: number; progress: number; due_date: string | null }>(
    "SELECT id, title, area, target, progress, due_date FROM goals WHERE user_id = ? ORDER BY progress >= target, due_date IS NULL, due_date",
    [u.uid],
  );
  const shown = area === "all" ? goals : goals.filter((g) => g.area === area);
  const counts = new Map<string, number>();
  goals.forEach((g) => counts.set(g.area, (counts.get(g.area) ?? 0) + 1));

  return (
    <div className="space-y-6">
      <PageHeader title="Metas" description="Pasos pequeños cada día, y los hitos que construyen." />

      <Reveal i={1}>
        <LinkTabs
          active={area}
          tabs={[
            { id: "all", label: "Todas", href: "/dia/metas", count: goals.length },
            ...AREAS.filter((a) => counts.has(a)).map((a) => ({ id: a, label: a, href: `/dia/metas?area=${encodeURIComponent(a)}`, count: counts.get(a) })),
          ]}
        />
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((g, i) => {
          const p = pct(g.progress, g.target);
          const done = g.progress >= g.target;
          return (
            <Reveal key={g.id} i={i + 2}>
              <Card className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone={done ? "accent" : "neutral"}>{g.area}</Badge>
                  {g.due_date && <span className="text-xs text-muted">Vence {shortDate(g.due_date, { day: "numeric", month: "short", year: "numeric" })}</span>}
                </div>
                <p className="text-lg font-semibold leading-snug">{g.title}</p>
                <div className="mt-auto space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">{done ? "¡Lograda!" : `${g.progress} de ${g.target}`}</span>
                    <span className="font-medium tabular-nums">{p}%</span>
                  </div>
                  <Progress value={p} />
                </div>
                <GoalControls id={g.id} target={g.target} />
              </Card>
            </Reveal>
          );
        })}
        <Reveal i={shown.length + 2}>
          <Card className="h-full border-dashed bg-transparent shadow-none">
            <NewGoalForm />
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
