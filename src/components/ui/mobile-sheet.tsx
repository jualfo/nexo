"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { BottomSheet } from "@/components/arc/bottom-sheet/bottom-sheet";

/**
 * En móvil y tablet: botón flotante "+" que abre un formulario en una hoja inferior (Arc Bottom sheet).
 * En escritorio no se muestra; el formulario vive en la columna lateral.
 */
export function MobileSheet({ title, description, label, children }: { title: string; description?: string; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="xl:hidden">
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        detents={[0.7, 0.95]}
        trigger={
          <button
            type="button"
            aria-label={label}
            className="fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-foreground shadow-lg transition-transform active:scale-95 lg:bottom-6"
          >
            <Plus className="h-6 w-6" />
          </button>
        }
      >
        <div onSubmitCapture={() => setTimeout(() => setOpen(false), 150)}>{children}</div>
      </BottomSheet>
    </div>
  );
}
