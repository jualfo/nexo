import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { one, query } from "@/lib/db";
import { money } from "@/lib/utils";
import { Logo } from "@/components/shell/logo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pagar", robots: { index: false } };

/** Página pública de un link de pago. No cobra en línea: muestra monto e instrucciones. */
export default async function PayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9_-]{4,40}$/.test(slug)) notFound();
  const link = await one<{ id: number; title: string; description: string | null; amount: number; active: number; owner: string; email: string }>(
    `SELECT l.id, l.title, l.description, l.amount, l.active, u.name AS owner, u.email
     FROM payment_links l JOIN users u ON u.id = l.user_id WHERE l.slug = ?`,
    [slug],
  );
  if (!link) notFound();
  if (link.active) await query("UPDATE payment_links SET views = views + 1 WHERE id = ?", [link.id]);

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="w-full max-w-md space-y-6">
        <Logo className="justify-center" />
        <div className="rounded-[var(--radius-card)] border bg-surface p-8 text-center shadow-[var(--shadow-card)]">
          <p className="text-sm text-muted">{link.owner} te envió un cobro</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{link.title}</h1>
          <p className="mt-4 text-5xl font-semibold tabular-nums tracking-tight">{money(Number(link.amount), { decimals: true })}</p>
          {link.description && <p className="mt-4 whitespace-pre-wrap text-left text-[15px] leading-relaxed text-muted">{link.description}</p>}
          {link.active ? (
            <a
              href={`mailto:${link.email}?subject=${encodeURIComponent(`Pago: ${link.title}`)}`}
              className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-xl bg-accent font-medium text-accent-foreground hover:brightness-110"
            >
              Avisar que pagué
            </a>
          ) : (
            <p className="mt-8 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">Este enlace ya no está activo.</p>
          )}
        </div>
      </div>
    </main>
  );
}
