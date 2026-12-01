"use client";

import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Moon, Search, Sun } from "lucide-react";
import { findCurrent } from "./nav";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { logout } from "@/app/login/actions";

export function Topbar({ onOpenCommand }: { onOpenCommand: () => void }) {
  const pathname = usePathname();
  const { module, item } = findCurrent(pathname);
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <header className="print:hidden sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] items-center gap-3 border-b bg-background/80 px-4 backdrop-blur sm:px-6">
      <div className="lg:hidden">
        <Logo compact />
      </div>
      <p className="hidden text-sm text-muted sm:block">
        {module.label} <span className="mx-1.5 text-border">/</span>
        <span className="text-foreground">{item.label}</span>
      </p>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          onClick={onOpenCommand}
          className="flex h-9 items-center gap-2 rounded-xl border bg-surface px-3 text-sm text-muted transition-colors hover:text-foreground sm:w-64"
        >
          <Search className="h-4 w-4" />
          <span className="hidden flex-1 text-left sm:inline">Buscar o ir a…</span>
          <kbd className="hidden rounded-md border bg-surface-2 px-1.5 text-[11px] sm:inline">⌘K</kbd>
        </button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Cambiar tema"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Sun className="h-4 w-4 dark:hidden" />
          <Moon className="hidden h-4 w-4 dark:block" />
        </Button>
        <form
          action={logout}
          onSubmit={() => {
            // Al salir, borra las páginas guardadas para uso sin conexión.
            if ("caches" in window) caches.keys().then((ks) => ks.filter((k) => k.endsWith("-pages")).forEach((k) => caches.delete(k)));
          }}
        >
          <Button variant="ghost" size="icon" aria-label="Salir" type="submit">
            <LogOut className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
