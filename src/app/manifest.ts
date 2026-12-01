import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nexo",
    short_name: "Nexo",
    description: "Tu día, tu negocio y tus finanzas en un solo lugar.",
    lang: "es",
    start_url: "/dia",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f4ef",
    theme_color: "#2c6a55",
    categories: ["productivity", "finance", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Hoy", url: "/dia", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Facturas", url: "/negocio/facturas", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Movimientos", url: "/finanzas/movimientos", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
