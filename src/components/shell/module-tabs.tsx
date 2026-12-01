"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { findCurrent } from "./nav";
import { cn } from "@/lib/utils";

/** En móvil y tablet (sin menú lateral): las pantallas del módulo actual, deslizables. */
export function ModuleTabs() {
  const pathname = usePathname();
  const { module, item } = findCurrent(pathname);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [pathname]);

  return (
    <nav aria-label={module.label} className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 border-b bg-background/85 backdrop-blur lg:hidden print:hidden">
      <div ref={ref} className="flex gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
        {module.items
          .filter((i) => i.ready)
          .map((i) => {
            const active = i.href === item.href;
            return (
              <Link
                key={i.href}
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm transition-colors",
                  active ? "bg-accent text-accent-foreground" : "bg-surface text-muted ring-1 ring-inset ring-border",
                )}
              >
                <i.icon className="h-4 w-4" />
                {i.label}
              </Link>
            );
          })}
      </div>
    </nav>
  );
}
