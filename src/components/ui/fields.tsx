import * as React from "react";
import { cn } from "@/lib/utils";
import { EmptyState as ArcEmptyState } from "@/components/arc/empty-state/empty-state";

const base =
  "h-11 w-full rounded-xl border bg-surface px-3.5 text-base sm:text-[15px] outline-none transition-shadow placeholder:text-muted focus:shadow-[0_0_0_3px_var(--ring)]";

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(base, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, "h-auto min-h-[88px] resize-y py-3 leading-relaxed", className)} {...props} />;
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return <ArcEmptyState title={title} description={hint ?? ""} />;
}
