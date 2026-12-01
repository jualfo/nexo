import { cn } from "@/lib/utils";

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-accent" />
        <circle cx="12.5" cy="16" r="5.5" fill="none" strokeWidth="2.5" className="stroke-accent-foreground" />
        <circle cx="19.5" cy="16" r="5.5" fill="none" strokeWidth="2.5" className="stroke-accent-foreground" opacity=".65" />
      </svg>
      {!compact && <span className="text-lg font-semibold tracking-tight">Nexo</span>}
    </div>
  );
}
