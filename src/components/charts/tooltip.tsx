"use client";

type Item = { name?: string; value?: number | string; color?: string };

/** Tooltip compartido para recharts, con los tokens de Nexo. */
export function ChartTooltip({
  active,
  payload,
  label,
  format = (v) => String(v),
}: {
  active?: boolean;
  payload?: Item[];
  label?: string | number;
  format?: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border bg-surface px-3 py-2 text-xs shadow-lg">
      {label !== undefined && <p className="mb-1 text-muted">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 tabular-nums">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted">{p.name}</span>
          <span className="ml-auto font-medium">{format(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}
