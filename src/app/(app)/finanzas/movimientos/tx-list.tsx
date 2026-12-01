"use client";

import { Trash2 } from "lucide-react";
import { SwipeActions, SwipeActionsRow } from "@/components/arc/swipe-actions/swipe-actions";
import { Badge } from "@/components/ui/badge";
import { useNotify } from "@/components/ui/notify";
import { CATEGORY_COLORS } from "@/lib/finance";
import { cn, money } from "@/lib/utils";
import { deleteTransaction } from "../actions";

export type TxItem = { id: number; description: string; category: string; amount: number; account: string; member: string | null; shared: boolean };

/** Movimientos de un día: desliza a la izquierda para eliminar (o usa el menú de la fila). */
export function TxList({ day, items }: { day: string; items: TxItem[] }) {
  const notify = useNotify();
  return (
    <SwipeActions label={`Movimientos del ${day}`}>
      {items.map((r) => (
        <SwipeActionsRow
          key={r.id}
          label={r.description}
          trailing={[
            {
              label: "Eliminar",
              icon: <Trash2 size={18} strokeWidth={1.75} />,
              tone: "danger",
              onSelect: () => {
                deleteTransaction(r.id).then(
                  () => notify.success("Movimiento eliminado"),
                  () => notify.error("No se pudo eliminar"),
                );
              },
            },
          ]}
        >
          <div className="flex items-center gap-3 px-5 py-3">
            <span
              className="h-8 w-1.5 shrink-0 rounded-full"
              style={{ background: r.amount > 0 ? "var(--accent)" : CATEGORY_COLORS[r.category] ?? "var(--text-muted)" }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{r.description}</p>
              <p className="truncate text-xs text-muted">
                {r.category} · {r.account}
                {r.member ? ` · ${r.member}` : ""}
              </p>
            </div>
            {r.shared && <Badge className="hidden sm:inline-flex">Compartido</Badge>}
            <p className={cn("text-right text-sm font-semibold tabular-nums", r.amount > 0 && "text-accent-strong")}>
              {r.amount > 0 ? "+" : ""}
              {money(r.amount)}
            </p>
          </div>
        </SwipeActionsRow>
      ))}
    </SwipeActions>
  );
}
