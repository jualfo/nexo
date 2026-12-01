"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { money } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Account = { id: number; name: string; kind: string; last4: string | null; balance: number };
const KIND = { checking: "Corriente", savings: "Ahorros", credit: "Crédito", cash: "Efectivo" } as Record<string, string>;

/** Pila de tarjetas al estilo de Verdelo: la de arriba gira para mostrar el reverso. */
export function AccountCards({ accounts }: { accounts: Account[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  if (!accounts.length) return <p className="text-sm text-muted">Aún no tienes cuentas.</p>;

  const a = accounts[index];
  const move = (d: number) => {
    setFlipped(false);
    setIndex((i) => (i + d + accounts.length) % accounts.length);
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-[1.6] w-full max-w-sm [perspective:1200px]">
        {accounts.length > 1 && (
          <div className="absolute inset-x-6 -bottom-2 top-2 rounded-2xl border bg-surface-2" aria-hidden />
        )}
        <motion.button
          key={a.id}
          type="button"
          onClick={() => setFlipped((f) => !f)}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, rotateY: flipped ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 160, damping: 20 }}
          className="relative h-full w-full rounded-2xl text-left [transform-style:preserve-3d]"
          aria-label={`${a.name}, girar tarjeta`}
        >
          <div className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-[linear-gradient(135deg,var(--accent),color-mix(in_oklab,var(--accent)_55%,black))] p-5 text-accent-foreground [backface-visibility:hidden]">
            <div className="flex items-center justify-between text-sm opacity-90">
              <span>{a.name}</span>
              <span>{KIND[a.kind] ?? a.kind}</span>
            </div>
            <div>
              <p className="text-xs opacity-75">Saldo</p>
              <p className="text-2xl font-semibold tabular-nums">{money(a.balance)}</p>
            </div>
            <p className="font-mono text-sm tracking-widest opacity-90">•••• {a.last4 ?? "----"}</p>
          </div>
          <div className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-foreground p-5 text-background [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="-mx-5 mt-3 h-9 bg-background/20" />
            <div className="text-sm">
              <p className="opacity-70">Número</p>
              <p className="font-mono tracking-widest">•••• •••• •••• {a.last4 ?? "----"}</p>
            </div>
            <p className="text-xs opacity-60">Tipo: {KIND[a.kind] ?? a.kind}</p>
          </div>
        </motion.button>
      </div>
      {accounts.length > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="secondary" size="icon" aria-label="Anterior" onClick={() => move(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex gap-1.5">
            {accounts.map((x, i) => (
              <span key={x.id} className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-accent" : "w-1.5 bg-border"}`} />
            ))}
          </div>
          <Button variant="secondary" size="icon" aria-label="Siguiente" onClick={() => move(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
