import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, todayISO } from "@/lib/utils";
import { addDays, fmt, weekDays, weekStart } from "@/lib/dates";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { BlockItem, NewBlockForm } from "./planner-forms";
import { TaskList } from "../task-list";

export const metadata: Metadata = { title: "Planner" };

export default async function PlannerPage({ searchParams }: { searchParams: Promise<{ w?: string; d?: string }> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const today = todayISO();
  const start = weekStart(sp.w && /^\d{4}-\d{2}-\d{2}$/.test(sp.w) ? sp.w : today);
  const days = weekDays(start);
  const selected = days.includes(sp.d ?? "") ? sp.d! : days.includes(today) ? today : days[0];

  const [blocks, tasks] = await Promise.all([
    query<{ id: number; title: string; area: string; block_date: string; start_time: string; end_time: string }>(
      "SELECT id, title, area, block_date, start_time, end_time FROM plan_blocks WHERE user_id = ? AND block_date BETWEEN ? AND ? ORDER BY block_date, start_time",
      [u.uid, days[0], days[6]],
    ),
    query<{ id: number; title: string; done: number; due_date: string }>(
      "SELECT id, title, done, due_date FROM tasks WHERE user_id = ? AND due_date BETWEEN ? AND ? ORDER BY done, id",
      [u.uid, days[0], days[6]],
    ),
  ]);

  const dayBlocks = (d: string) => blocks.filter((b) => String(b.block_date).slice(0, 10) === d);
  const dayTasks = (d: string) => tasks.filter((t) => String(t.due_date).slice(0, 10) === d);
  const href = (w: string, d?: string) => `/dia/planner?w=${w}${d ? `&d=${d}` : ""}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planner"
        description={`Semana del ${fmt(days[0], { day: "numeric", month: "long" })} al ${fmt(days[6], { day: "numeric", month: "long" })}`}
        action={
          <div className="flex items-center gap-1.5">
            <Link href={href(addDays(start, -7))} className="grid h-9 w-9 place-items-center rounded-xl border bg-surface hover:bg-surface-2" aria-label="Semana anterior">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link href="/dia/planner" className="flex h-9 items-center rounded-xl border bg-surface px-3 text-sm hover:bg-surface-2">
              Hoy
            </Link>
            <Link href={href(addDays(start, 7))} className="grid h-9 w-9 place-items-center rounded-xl border bg-surface hover:bg-surface-2" aria-label="Semana siguiente">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        }
      />

      <Reveal i={1}>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {days.map((d) => {
            const n = dayBlocks(d).length + dayTasks(d).length;
            return (
              <Link
                key={d}
                href={href(start, d)}
                scroll={false}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-2xl border py-3 transition-colors",
                  d === selected ? "border-transparent bg-accent text-accent-foreground" : "bg-surface hover:bg-surface-2",
                  d === today && d !== selected && "border-accent",
                )}
              >
                <span className="text-[11px] uppercase opacity-75">{fmt(d, { weekday: "short" })}</span>
                <span className="text-lg font-semibold tabular-nums">{fmt(d, { day: "numeric" })}</span>
                <span className={cn("h-1.5 w-1.5 rounded-full", n ? (d === selected ? "bg-accent-foreground" : "bg-accent") : "bg-transparent")} />
              </Link>
            );
          })}
        </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={2} className="xl:col-span-2">
          <Card className="h-full">
            <p className="mb-4 text-lg font-semibold capitalize">{fmt(selected, { weekday: "long", day: "numeric", month: "long" })}</p>
            <ol className="relative space-y-2 border-l pl-5">
              {dayBlocks(selected).map((b) => (
                <BlockItem key={b.id} block={{ ...b, start_time: b.start_time.slice(0, 5), end_time: b.end_time.slice(0, 5) }} />
              ))}
              {!dayBlocks(selected).length && <p className="py-6 text-sm text-muted">Nada planificado. Agrega un bloque de tiempo.</p>}
            </ol>
            <div className="mt-6 border-t pt-4">
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">Tareas del día</p>
              <TaskList key={selected} date={selected} tasks={dayTasks(selected).map((t) => ({ id: t.id, title: t.title, done: !!t.done }))} />
            </div>
          </Card>
        </Reveal>
        <Reveal i={3}>
          <Card>
            <p className="mb-3 font-semibold">Nuevo bloque</p>
            <NewBlockForm date={selected} />
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
