"use client";

import { useState, useTransition } from "react";
import { Droplets, Minus, Moon, Plus } from "lucide-react";
import { saveWellness } from "../actions";
import { MOODS, SLEEP_GOAL_MIN, WATER_GOAL_ML } from "@/lib/constants";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn, minutesToHours, pct } from "@/lib/utils";

type State = { water_ml: number; sleep_min: number; mood: number | null };

export function WellnessToday({ initial }: { initial: State }) {
  const [s, setS] = useState(initial);
  const [, start] = useTransition();

  const save = (patch: Partial<State>) => {
    setS((prev) => ({ ...prev, ...patch }));
    start(() => saveWellness(patch));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader title="Agua" action={<Droplets className="h-4 w-4 text-muted" />} />
        <p className="text-3xl font-semibold tabular-nums">{(s.water_ml / 1000).toFixed(2)} L</p>
        <p className="text-sm text-muted">Meta {WATER_GOAL_ML / 1000} L</p>
        <Progress value={pct(s.water_ml, WATER_GOAL_ML)} className="my-4" />
        <div className="flex gap-2">
          <Button variant="secondary" size="icon" aria-label="Quitar un vaso" onClick={() => save({ water_ml: Math.max(0, s.water_ml - 250) })}>
            <Minus className="h-4 w-4" />
          </Button>
          <Button className="flex-1" onClick={() => save({ water_ml: s.water_ml + 250 })}>
            <Plus className="h-4 w-4" /> Un vaso (250 ml)
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title="Sueño de anoche" action={<Moon className="h-4 w-4 text-muted" />} />
        <p className="text-3xl font-semibold tabular-nums">{s.sleep_min ? minutesToHours(s.sleep_min) : "—"}</p>
        <p className="text-sm text-muted">Meta {SLEEP_GOAL_MIN / 60} h</p>
        <input
          type="range"
          min={0}
          max={720}
          step={15}
          value={s.sleep_min}
          onChange={(e) => setS((p) => ({ ...p, sleep_min: Number(e.target.value) }))}
          onPointerUp={(e) => save({ sleep_min: Number((e.target as HTMLInputElement).value) })}
          onKeyUp={(e) => save({ sleep_min: Number((e.target as HTMLInputElement).value) })}
          className="mt-6 w-full accent-[var(--accent)]"
          aria-label="Horas de sueño"
        />
      </Card>

      <Card>
        <CardHeader title="¿Cómo te sientes hoy?" />
        <div className="grid grid-cols-5 gap-2">
          {MOODS.map((m) => (
            <button
              key={m.value}
              onClick={() => save({ mood: m.value })}
              aria-pressed={s.mood === m.value}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border py-3 transition-colors",
                s.mood === m.value ? "border-transparent bg-accent-soft text-accent-strong" : "hover:bg-surface-2",
              )}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="text-[11px]">{m.label}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
