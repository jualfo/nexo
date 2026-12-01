import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { addDays, fmt } from "@/lib/dates";
import { Card } from "@/components/ui/card";
import { LinkTabs, PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { DeleteEntry, JournalForm } from "./journal-forms";

export const metadata: Metadata = { title: "Diario" };

export default async function DiarioPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const u = await requireUser();
  const { tab } = await searchParams;
  const kind = tab === "gratitud" ? "gratitude" : "entry";

  const [entries, counts] = await Promise.all([
    query<{ id: number; body: string; created_at: string }>(
      "SELECT id, body, created_at FROM journal_entries WHERE user_id = ? AND kind = ? ORDER BY created_at DESC LIMIT 60",
      [u.uid, kind],
    ),
    query<{ kind: string; n: number }>("SELECT kind, COUNT(*) AS n FROM journal_entries WHERE user_id = ? GROUP BY kind", [u.uid]),
  ]);
  const count = (k: string) => Number(counts.find((c) => c.kind === k)?.n ?? 0);

  const today = todayISO();
  const groups = new Map<string, typeof entries>();
  for (const e of entries) {
    const d = String(e.created_at).slice(0, 10);
    if (!groups.has(d)) groups.set(d, []);
    groups.get(d)!.push(e);
  }
  const dayLabel = (d: string) => (d === today ? "Hoy" : d === addDays(today, -1) ? "Ayer" : fmt(d, { weekday: "long", day: "numeric", month: "long" }));
  const todayGratitude = kind === "gratitude" ? (groups.get(today)?.length ?? 0) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Diario" description="Unas líneas honestas al día. Con el tiempo aparecen los patrones." />
      <Reveal i={1}>
        <LinkTabs
          active={kind === "gratitude" ? "gratitud" : "entradas"}
          tabs={[
            { id: "entradas", label: "Entradas", href: "/dia/diario", count: count("entry") },
            { id: "gratitud", label: "Gratitud", href: "/dia/diario?tab=gratitud", count: count("gratitude") },
          ]}
        />
      </Reveal>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Reveal i={2} className="xl:col-span-2">
          <Card>
            <p className="mb-1 font-semibold">{kind === "gratitude" ? "Tres cosas buenas" : "Nueva entrada"}</p>
            <p className="mb-4 text-sm text-muted">
              {kind === "gratitude" ? `${Math.min(todayGratitude, 3)} de 3 hoy` : "¿Qué pasó hoy? ¿Qué aprendiste?"}
            </p>
            <JournalForm kind={kind} />
          </Card>
        </Reveal>
        <Reveal i={3} className="xl:col-span-3">
          <Card>
            {[...groups.entries()].map(([d, items]) => (
              <section key={d} className="mb-5 last:mb-0">
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{dayLabel(d)}</p>
                <ul className="space-y-2">
                  {items.map((e) => (
                    <li key={e.id} className="group flex items-start gap-3 rounded-xl px-2 py-1.5 hover:bg-surface-2">
                      <p className="flex-1 whitespace-pre-wrap text-[15px] leading-relaxed">{e.body}</p>
                      <DeleteEntry id={e.id} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {!entries.length && <p className="py-8 text-center text-sm text-muted">Todavía no hay nada aquí.</p>}
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
