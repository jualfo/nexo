import Link from "next/link";
import { Reveal } from "./reveal";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, action }: { title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Reveal className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {action}
    </Reveal>
  );
}

/** Pestañas por URL (?tab=…), sin estado en el cliente. */
export function LinkTabs({ tabs, active }: { tabs: { id: string; label: string; href: string; count?: number }[]; active: string }) {
  return (
    <div className="-mx-4 max-w-[100vw] overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
    <div className="inline-flex rounded-xl border bg-surface p-1">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          scroll={false}
          className={cn(
            "flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm transition-colors",
            t.id === active ? "bg-accent-soft font-medium text-accent-strong" : "text-muted hover:text-foreground",
          )}
        >
          {t.label}
          {t.count != null && <span className="text-xs opacity-70">{t.count}</span>}
        </Link>
      ))}
    </div>
    </div>
  );
}
