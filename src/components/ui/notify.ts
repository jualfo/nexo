"use client";

import { useMemo } from "react";
import { useToastStack } from "@/components/arc/toast-stack/toast-stack";

/** Avisos cortos con la pila de toasts de Arc. */
export function useNotify() {
  const { toast } = useToastStack();
  return useMemo(
    () => ({
      success: (title: string, description?: string) => toast({ type: "success", title, description }),
      info: (title: string, description?: string) => toast({ type: "info", title, description }),
      error: (title = "No se pudo guardar", description = "Revisa los datos o tu conexión e inténtalo de nuevo.") =>
        toast({ type: "error", title, description }),
    }),
    [toast],
  );
}
