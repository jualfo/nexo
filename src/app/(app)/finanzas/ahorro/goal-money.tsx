"use client";

import { useNotify } from "@/components/ui/notify";
import { useRef, useState, useTransition } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { deleteSavingsGoal, moveSavings } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function GoalMoney({ id }: { id: number }) {
  const notify = useNotify();
  const [amount, setAmount] = useState("");
  const [pending, start] = useTransition();
  const ref = useRef<HTMLInputElement>(null);

  const send = (direction: "in" | "out") => {
    if (!Number(amount)) return ref.current?.focus();
    const fd = new FormData();
    fd.set("goal_id", String(id));
    fd.set("amount", amount);
    fd.set("direction", direction);
    start(async () => {
      await moveSavings(fd);
      setAmount("");
      notify.success(direction === "in" ? "Dinero agregado a la meta" : "Dinero retirado de la meta");
    });
  };

  return (
    <div className="flex gap-1.5">
      <Input
        ref={ref}
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Monto"
        className="h-9 min-w-0 flex-1 px-2.5"
        aria-label="Monto"
      />
      <Button size="icon" disabled={pending} onClick={() => send("in")} aria-label="Agregar dinero">
        <Plus className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="secondary" disabled={pending} onClick={() => send("out")} aria-label="Sacar dinero">
        <Minus className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" disabled={pending} onClick={() => start(() => deleteSavingsGoal(id))} aria-label="Eliminar meta">
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
