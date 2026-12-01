"use client";

import { useState } from "react";
import { money } from "@/lib/utils";

type Cell = { date: string; spent: number | null };
const DAYS = ["L", "M", "X", "J", "V", "S", "D"];

/** Mapa de calor: columnas = semanas, filas = días. Intensidad del acento según el gasto. */
export function SpendHeatmap({ weeks }: { weeks: Cell[][] }) {
  const max = Math.max(1, ...weeks.flat().map((c) => c.spent ?? 0));
  const [hover, setHover] = useState<Cell | null>(null);
  const label = (d: string) => new Intl.DateTimeFormat("es-DO", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${d}T12:00:00Z`));

  return (
    <div className="space-y-3">
      <div className="-mx-1 overflow-x-auto px-1">
        <div className="grid min-w-[520px] grid-cols-[20px_repeat(12,1fr)] gap-1.5">
          {DAYS.map((d, row) => (
            <div key={d} className="contents">
              <span className="grid place-items-center text-[11px] text-muted">{d}</span>
              {weeks.map((w, col) => {
                const c = w[row];
                const v = c.spent;
                const alpha = v == null ? 0 : v === 0 ? 0.06 : 0.18 + 0.82 * (v / max);
                return (
                  <button
                    key={col}
                    type="button"
                    onMouseEnter={() => setHover(c)}
                    onFocus={() => setHover(c)}
                    onClick={() => setHover(c)}
                    disabled={v == null}
                    aria-label={`${label(c.date)}: ${v == null ? "—" : money(v)}`}
                    className="aspect-[1.6] rounded-md ring-1 ring-inset ring-border/60 transition-transform hover:scale-105 disabled:opacity-0"
                    style={{ background: `color-mix(in oklab, var(--accent) ${Math.round(alpha * 100)}%, transparent)` }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="h-5 text-sm text-muted">
        {hover ? (
          <>
            <span>{label(hover.date)[0].toUpperCase() + label(hover.date).slice(1)}</span> · <span className="font-medium text-foreground">{money(hover.spent ?? 0)}</span>
          </>
        ) : (
          "Toca o pasa sobre un día para ver cuánto se gastó."
        )}
      </p>
    </div>
  );
}
