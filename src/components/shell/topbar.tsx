"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Search } from "lucide-react";
import { findCurrent } from "./nav";
import { Logo } from "./logo";
import { logout } from "@/app/login/actions";
import { ThemeSwitch } from "@/components/arc/theme-switch/theme-switch";
import { UserMenu, type ThemePreference } from "@/components/arc/user-menu/user-menu";
import { Tooltip } from "@/components/arc/tooltip/tooltip";

function clearOfflinePages() {
  if ("caches" in window) caches.keys().then((ks) => ks.filter((k) => k.endsWith("-pages")).forEach((k) => caches.delete(k)));
}

export function Topbar({ onOpenCommand, user }: { onOpenCommand: () => void; user: { name: string; email: string } }) {
  const pathname = usePathname();
  const { module, item } = findCurrent(pathname);
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const resolved = mounted && resolvedTheme === "dark" ? "dark" : "light";

  return (
    <header className="print:hidden sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] items-center gap-3 border-b bg-background/80 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-6">
      <div className="lg:hidden">
        <Logo compact />
      </div>
      <p className="hidden text-sm text-muted sm:block">
        {module.label} <span className="mx-1.5 text-border">/</span>
        <span className="text-foreground">{item.label}</span>
      </p>

      <div className="ml-auto flex items-center gap-2">
        <Tooltip content="Buscar o ir a… (⌘K)" side="bottom">
          <button
            onClick={onOpenCommand}
            aria-label="Buscar"
            className="flex h-9 items-center gap-2 rounded-xl border bg-surface px-3 text-sm text-muted transition-colors hover:text-foreground sm:w-64"
          >
            <Search className="h-4 w-4" />
            <span className="hidden flex-1 text-left sm:inline">Buscar o ir a…</span>
            <kbd className="hidden rounded-md border bg-surface-2 px-1.5 text-[11px] sm:inline">⌘K</kbd>
          </button>
        </Tooltip>
        <ThemeSwitch
          iconOnly
          theme={resolved}
          label={resolved === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          onThemeChange={(next) => setTheme(next)}
        />
        <UserMenu
          user={{ name: user.name, email: user.email, plan: "Nexo" }}
          theme={(mounted ? theme : "system") as ThemePreference}
          onThemeChange={(t) => setTheme(t)}
          onSignOut={async () => {
            clearOfflinePages();
            await logout();
          }}
        />
      </div>
    </header>
  );
}
