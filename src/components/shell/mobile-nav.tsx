"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MODULES } from "./nav";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Módulos"
      className="print:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {MODULES.map((m) => {
        const href = m.items[0].href;
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={m.id}
            href={href}
            className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs", active ? "text-accent-strong" : "text-muted")}
          >
            <m.icon className="h-5 w-5" />
            {m.short}
          </Link>
        );
      })}
    </nav>
  );
}
