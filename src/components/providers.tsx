"use client";

import Link from "next/link";
import { ThemeProvider } from "next-themes";
import { ArcProvider, type ArcLinkProps } from "@/components/arc/lib/arc-provider";
import { ToastStack, ToastStackProvider } from "@/components/arc/toast-stack/toast-stack";

function ArcLink({ href, ...props }: ArcLinkProps) {
  return <Link href={href} {...props} />;
}

/** Tema (data-theme para Arc), enlaces de Next en Arc y la pila de avisos global. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ArcProvider link={ArcLink}>
        <ToastStackProvider duration={4000}>
          {children}
          <ToastStack label="Avisos" position="bottom-center" />
        </ToastStackProvider>
      </ArcProvider>
    </ThemeProvider>
  );
}
