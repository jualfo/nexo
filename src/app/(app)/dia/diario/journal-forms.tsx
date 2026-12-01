"use client";

import { useNotify } from "@/components/ui/notify";
import { useRef, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { addJournal, deleteJournal } from "../actions";
import { Button } from "@/components/ui/button";

export function JournalForm({ kind }: { kind: "entry" | "gratitude" }) {
  const notify = useNotify();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      action={async (fd) => {
        await addJournal(fd);
        ref.current?.reset();
        notify.success(kind === "gratitude" ? "Gracias anotada" : "Entrada guardada");
      }}
      className="space-y-3"
    >
      <input type="hidden" name="kind" value={kind} />
      <textarea
        name="body"
        required
        maxLength={5000}
        rows={kind === "gratitude" ? 2 : 6}
        placeholder={kind === "gratitude" ? "Algo por lo que estás agradecido…" : "Escribe libremente…"}
        className="w-full resize-y rounded-xl border bg-surface p-3.5 text-base sm:text-[15px] leading-relaxed outline-none placeholder:text-muted focus:shadow-[0_0_0_3px_var(--ring)]"
      />
      <Button type="submit" className="w-full">
        <Plus className="h-4 w-4" /> {kind === "gratitude" ? "Agregar" : "Guardar entrada"}
      </Button>
    </form>
  );
}

export function DeleteEntry({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => deleteJournal(id))}
      disabled={pending}
      className="rounded-md p-1 text-muted opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus:opacity-100"
      aria-label="Eliminar"
    >
      <X className="h-4 w-4" />
    </button>
  );
}
