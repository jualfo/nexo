"use client";

import { useOptimistic, useRef, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Plus } from "lucide-react";
import { addTask, toggleTask } from "./actions";
import { cn } from "@/lib/utils";

type Task = { id: number; title: string; done: boolean };

export function TaskList({ tasks, date }: { tasks: Task[]; date?: string }) {
  const [optimistic, setOptimistic] = useOptimistic(tasks, (state, id: number) =>
    state.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
  );
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="space-y-3">
      <ul className="space-y-1">
        <AnimatePresence initial={false}>
          {optimistic.map((t) => (
            <motion.li key={t.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}>
              <button
                type="button"
                onClick={() =>
                  startTransition(async () => {
                    setOptimistic(t.id);
                    await toggleTask(t.id);
                  })
                }
                className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2"
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
                    t.done ? "border-accent bg-accent text-accent-foreground" : "group-hover:border-accent",
                  )}
                >
                  {t.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
                <span className={cn("text-[15px]", t.done && "text-muted line-through")}>{t.title}</span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <form
        ref={formRef}
        action={async (fd) => {
          await addTask(fd);
          formRef.current?.reset();
        }}
        className="flex items-center gap-2 rounded-xl border border-dashed px-2 py-1.5"
      >
        {date && <input type="hidden" name="date" value={date} />}
        <Plus className="h-4 w-4 text-muted" />
        <input
          name="title"
          placeholder="Agregar una tarea y pulsar Enter"
          className="h-8 min-w-0 flex-1 bg-transparent text-base sm:text-[15px] outline-none placeholder:text-muted"
          maxLength={200}
        />
      </form>
    </div>
  );
}
