"use client";

import { useNotify } from "@/components/ui/notify";
import { useRef, useTransition } from "react";
import { Archive, Plus } from "lucide-react";
import { addHabit, archiveHabit } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewHabitForm() {
  const notify = useNotify();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      action={async (fd) => {
        await addHabit(fd);
        ref.current?.reset();
        notify.success("Hábito agregado");
      }}
      className="flex h-full flex-col gap-3"
    >
      <p className="font-semibold">Nuevo hábito</p>
      <Input name="name" placeholder="Ej. Meditar 10 minutos" required maxLength={120} />
      <Button type="submit" className="mt-auto">
        <Plus className="h-4 w-4" /> Agregar hábito
      </Button>
    </form>
  );
}

export function ArchiveHabit({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8"
      disabled={pending}
      onClick={() => start(() => archiveHabit(id))}
      aria-label="Archivar hábito"
      title="Archivar"
    >
      <Archive className="h-4 w-4" />
    </Button>
  );
}
