import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/shell/logo";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <section className="flex flex-col justify-between p-8 sm:p-12">
        <Logo />
        <div className="mx-auto w-full max-w-sm py-12">
          <h1 className="text-3xl font-semibold tracking-tight">Bienvenido de vuelta</h1>
          <p className="mt-2 text-muted">Tu día, tu negocio y tus finanzas, en un solo lugar.</p>
          <LoginForm next={next} />
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} Nexo</p>
      </section>

      <aside className="relative hidden overflow-hidden border-l bg-surface-2 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--accent-soft),transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-center gap-4 p-16">
          {[
            ["Mi día", "Tareas, foco, hábitos y metas."],
            ["Negocio", "Cotizaciones, facturas y cobros."],
            ["Finanzas", "Cuentas, gastos, presupuestos y ahorro."],
          ].map(([title, desc], i) => (
            <div
              key={title}
              className="max-w-md rounded-[var(--radius-card)] border bg-surface p-5 shadow-[var(--shadow-card)]"
              style={{ marginLeft: i * 32 }}
            >
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </aside>
    </main>
  );
}
