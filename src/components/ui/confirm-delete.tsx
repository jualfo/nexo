"use client";

import { Trash2 } from "lucide-react";
import { ConfirmMorph } from "@/components/arc/confirm-morph/confirm-morph";
import { useNotify } from "./notify";

/** Borrar con confirmación en el mismo botón (Arc Confirm morph): Eliminar → ¿Seguro? → Eliminado. */
export function ConfirmDelete({
  action,
  label = "Eliminar",
  prompt = "¿Eliminar?",
  done = "Eliminado",
  className,
}: {
  action: () => Promise<unknown>;
  label?: string;
  prompt?: string;
  done?: string;
  className?: string;
}) {
  const notify = useNotify();
  return (
    <ConfirmMorph
      className={className}
      label={label}
      icon={<Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />}
      prompt={prompt}
      confirmLabel="Sí, eliminar"
      cancelLabel="Cancelar"
      pendingLabel="Eliminando"
      doneLabel={done}
      errorLabel="No se pudo"
      retryLabel="Reintentar"
      onConfirm={async () => {
        try {
          await action();
        } catch (e) {
          notify.error("No se pudo eliminar");
          throw e;
        }
      }}
    />
  );
}
