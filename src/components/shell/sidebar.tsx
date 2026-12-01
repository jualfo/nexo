"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { MODULES } from "./nav";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

export function Sidebar({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden print:!hidden h-dvh w-64 shrink-0 flex-col border-r bg-surface/60 px-3 py-5 backdrop-blur lg:flex">
      <Link href="/dia" className="px-2">
        <Logo />
      </Link>

      <nav className="mt-6 flex-1 space-y-6 overflow-y-auto pr-1" aria-label="Principal">
        {MODULES.map((m) => (
          <div key={m.id}>
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{m.label}</p>
            <ul className="space-y-0.5">
              {m.items.map((item) => {
                const isRoot = item.href === m.items[0].href;
                const active = pathname === item.href || (!isRoot && pathname.startsWith(item.href + "/"));
                const Icon = item.icon;
                const inner = (
                  <>
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-xl bg-accent-soft"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                    <Icon className="relative h-4 w-4" />
                    <span className="relative flex-1">{item.label}</span>
                    {!item.ready && <span className="relative text-[10px] text-muted/80">pronto</span>}
                  </>
                );
                const cls = cn(
                  "relative flex h-9 items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors",
                  active ? "font-medium text-accent-strong" : "text-muted hover:text-foreground",
                  !item.ready && "pointer-events-none opacity-55",
                );
                return (
                  <li key={item.href}>
                    {item.ready ? (
                      <Link href={item.href} className={cls} aria-current={active ? "page" : undefined}>
                        {inner}
                      </Link>
                    ) : (
                      <span className={cls} aria-disabled>
                        {inner}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-4 flex items-center gap-3 rounded-2xl border bg-surface p-2.5">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
      </div>
    </aside>
  );
}
