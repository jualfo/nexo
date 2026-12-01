import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import { Pwa } from "@/components/pwa";
import "@/components/arc/foundation.css";
import "./globals.css";
import { Providers } from "@/components/providers";

const urbanist = Urbanist({ subsets: ["latin"], variable: "--font-urbanist", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Nexo", template: "%s · Nexo" },
  description: "Tu día, tu negocio y tus finanzas en un solo lugar.",
  applicationName: "Nexo",
  appleWebApp: { capable: true, title: "Nexo", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1b1b" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-accent="green" suppressHydrationWarning className={urbanist.variable}>
      <body className="min-h-dvh font-sans">
        <Providers>
          {children}
          <Pwa />
        </Providers>
      </body>
    </html>
  );
}
