import { Skeleton } from "@/components/arc/skeleton/skeleton";

/** Mientras carga una pantalla: la forma de la página con el esqueleto de Arc, sin saltos al llegar los datos. */
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-2">
        <div className="h-9 w-48 max-w-full rounded-xl bg-surface-2" />
        <div className="h-4 w-72 max-w-full rounded-lg bg-surface-2" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-[var(--radius-card)] border bg-surface p-5">
            <Skeleton lines={2} label="Cargando indicador" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-[var(--radius-card)] border bg-surface p-5 xl:col-span-2">
          <Skeleton lines={6} label="Cargando contenido" />
        </div>
        <div className="rounded-[var(--radius-card)] border bg-surface p-5">
          <Skeleton lines={4} avatar label="Cargando" />
        </div>
      </div>
    </div>
  );
}
