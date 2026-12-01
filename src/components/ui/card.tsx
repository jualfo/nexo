import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-[var(--radius-card)] border bg-surface p-5 shadow-[var(--shadow-card)]", className)}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  action,
  hint,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div>
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "default" | "accent" | "warning" | "danger";
}) {
  const toneCls = {
    default: "",
    accent: "bg-accent-soft border-transparent",
    warning: "bg-warning-soft border-transparent",
    danger: "bg-danger-soft border-transparent",
  }[tone];
  return (
    <Card className={cn("flex min-w-0 flex-col gap-1 p-4 sm:p-5", toneCls)}>
      <p className="text-sm text-muted">{label}</p>
      <p className="truncate text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{value}</p>
      {sub && <p className="line-clamp-2 text-xs text-muted">{sub}</p>}
    </Card>
  );
}
