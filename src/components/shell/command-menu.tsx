"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { Moon } from "lucide-react";
import { MODULES } from "./nav";

export function CommandMenu({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-lg overflow-hidden rounded-2xl border bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Command label="Buscar" loop>
              <Command.Input
                autoFocus
                placeholder="Buscar páginas y acciones…"
                className="h-12 w-full border-b bg-transparent px-4 text-base sm:text-[15px] outline-none placeholder:text-muted"
              />
              <Command.List className="max-h-[360px] overflow-y-auto p-2">
                <Command.Empty className="p-6 text-center text-sm text-muted">Sin resultados</Command.Empty>
                {MODULES.map((m) => (
                  <Command.Group
                    key={m.id}
                    heading={m.label}
                    className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted"
                  >
                    {m.items.map((i) => (
                      <Command.Item
                        key={i.href}
                        value={`${m.label} ${i.label}`}
                        disabled={!i.ready}
                        onSelect={() => go(i.href)}
                        className="flex h-10 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-sm data-[disabled=true]:cursor-default data-[disabled=true]:opacity-45 data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent-strong"
                      >
                        <i.icon className="h-4 w-4" />
                        <span className="flex-1">{i.label}</span>
                        {!i.ready && <span className="text-[11px] text-muted">pronto</span>}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
                <Command.Group heading="Acciones" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted">
                  <Command.Item
                    onSelect={() => {
                      setTheme(resolvedTheme === "dark" ? "light" : "dark");
                      setOpen(false);
                    }}
                    className="flex h-10 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-sm data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent-strong"
                  >
                    <Moon className="h-4 w-4" /> Cambiar tema claro/oscuro
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
