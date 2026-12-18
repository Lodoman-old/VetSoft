import type { MetadataRoute } from "next";
import { getBranding } from "@/lib/branding";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const branding = await getBranding();

  return {
    name: `${branding.nombreComercial} — ${branding.eslogan ?? "Estética canina y Pet Shop"}`,
    short_name: branding.nombreComercial.split(/\s+/)[0].slice(0, 12),
    description:
      branding.descripcion ??
      "Agenda servicios de estética, compra productos y recibe recordatorios de tus citas.",
    start_url: "/?utm_source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#ffffff",
    theme_color: "#001952",
    lang: "es-MX",
    categories: ["shopping", "lifestyle"],
    icons: [
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Agendar cita",
        short_name: "Agendar",
        url: "/#agenda",
        icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Ver servicios",
        short_name: "Servicios",
        url: "/#servicios",
        icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
