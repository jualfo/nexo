import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fmt } from "@/lib/dates";
import { cap } from "@/lib/utils";

/** Selector de mes por URL (?m=YYYY-MM). `extra` conserva otros parámetros. */
export function MonthNav({ base, ym, prev, next, extra = "" }: { base: string; ym: string; prev: string; next: string; extra?: string }) {
  const label = fmt(`${ym}-15`, { month: "long", year: "numeric" });
  const cls = "grid h-9 w-9 place-items-center rounded-xl border bg-surface hover:bg-surface-2";
  return (
    <div className="flex items-center gap-1.5">
      <Link href={`${base}?m=${prev}${extra}`} className={cls} aria-label="Mes anterior" scroll={false}>
        <ChevronLeft className="h-4 w-4" />
      </Link>
      <span className="min-w-32 text-center text-sm font-medium">{cap(label)}</span>
      <Link href={`${base}?m=${next}${extra}`} className={cls} aria-label="Mes siguiente" scroll={false}>
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
