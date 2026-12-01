"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Entrada escalonada y corta para las tarjetas de un resumen. */
export function Reveal({ children, i = 0, className }: { children: React.ReactNode; i?: number; className?: string }) {
  return (
    <motion.div
      // min-w-0: como hijo de un grid, no dejar que el contenido ancho (tablas, filas) ensanche la columna.
      className={cn("min-w-0", className)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
