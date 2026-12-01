"use client";

import { useOptimistic, useTransition } from "react";
import { motion } from "motion/react";
import { toggleHabit } from "./actions";
import { cn } from "@/lib/utils";

export function HabitGrid({ habits, days, done }: { habits: { id: number; name: string }[]; days: string[]; done: string[] }) {
  const [set, toggle] = useOptimistic(new Set(done), (state, key: string) => {
    const next = new Set(state);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  });
  const [, start] = useTransition();
  const dayLabel = (d: string) =>
    new Intl.DateTimeFormat("es-DO", { weekday: "narrow" }).format(new Date(`${d}T12:00:00`)).toUpperCase();

  if (!habits.length) return <p className="text-sm text-muted">Aún no tienes hábitos.</p>;

  return (
    <table className="w-full min-w-[420px] border-separate border-spacing-y-1.5">
      <thead>
        <tr>
          <th className="w-1/3" />
          {days.map((d) => (
            <th key={d} className="text-center text-[11px] font-medium text-muted">
              {dayLabel(d)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {habits.map((h) => (
          <tr key={h.id}>
            <td className="truncate pr-3 text-sm">{h.name}</td>
            {days.map((d) => {
              const key = `${h.id}:${d}`;
              const on = set.has(key);
              return (
                <td key={d} className="text-center">
                  <button
                    aria-label={`${h.name} ${d}`}
                    aria-pressed={on}
                    onClick={() =>
                      start(async () => {
                        toggle(key);
                        await toggleHabit(h.id, d);
                      })
                    }
                    className={cn(
                      "mx-auto grid h-8 w-8 place-items-center rounded-full border transition-colors sm:h-6 sm:w-6",
                      on ? "border-accent bg-accent" : "hover:border-accent",
                    )}
                  >
                    {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-2 w-2 rounded-full bg-accent-foreground" />}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
