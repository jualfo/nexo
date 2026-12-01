"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { logFocus } from "./actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MODES = [
  { id: "focus", label: "Foco", minutes: 25 },
  { id: "short", label: "Pausa corta", minutes: 5 },
  { id: "long", label: "Pausa larga", minutes: 15 },
] as const;
const AREAS = ["Trabajo", "Aprendizaje", "Casa", "Salud"];

export function FocusTimer() {
  const [mode, setMode] = useState<(typeof MODES)[number]>(MODES[0]);
  const [area, setArea] = useState(AREAS[0]);
  const [left, setLeft] = useState(MODES[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const endRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    endRef.current = Date.now() + left * 1000;
    const t = setInterval(() => {
      const remaining = Math.max(0, Math.round(((endRef.current ?? 0) - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        clearInterval(t);
        setRunning(false);
        if (mode.id === "focus") void logFocus(mode.minutes, area);
      }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const total = mode.minutes * 60;
  const progress = 1 - left / total;
  const R = 70;
  const C = 2 * Math.PI * R;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  const pick = (m: (typeof MODES)[number]) => {
    setRunning(false);
    setMode(m);
    setLeft(m.minutes * 60);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={R} fill="none" strokeWidth="8" className="stroke-surface-2" />
          <motion.circle
            cx="80"
            cy="80"
            r={R}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className="stroke-accent"
            strokeDasharray={C}
            animate={{ strokeDashoffset: C * (1 - progress) }}
            transition={{ ease: "linear", duration: 0.25 }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-4xl font-semibold tabular-nums tracking-tight">
              {mm}:{ss}
            </p>
            <p className="text-xs text-muted">{mode.label}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button onClick={() => setRunning((r) => !r)} aria-label={running ? "Pausar" : "Iniciar"}>
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? "Pausar" : "Iniciar"}
        </Button>
        <Button variant="secondary" size="icon" aria-label="Reiniciar" onClick={() => pick(mode)}>
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => pick(m)}
            className={cn(
              "rounded-full px-3 py-1 text-xs transition-colors",
              m.id === mode.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-surface-2",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <select
        value={area}
        onChange={(e) => setArea(e.target.value)}
        className="h-8 rounded-lg border bg-surface px-2 text-xs text-muted"
        aria-label="Área"
      >
        {AREAS.map((a) => (
          <option key={a}>{a}</option>
        ))}
      </select>
    </div>
  );
}
