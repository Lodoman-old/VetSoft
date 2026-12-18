import { CartProvider } from "@/components/cart/cart-context";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { CartToast } from "@/components/cart/cart-toast";
import { FloatingCart } from "@/components/cart/floating-cart";
import { PwaRegister } from "@/components/pwa-register";
import { getBranding } from "@/lib/branding";
import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

export const dynamic = "force-dynamic";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();
  const titulo = `${branding.nombreComercial} | ${
    branding.eslogan ?? "Estética canina y Pet Shop"
  }`;

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    ),
    title: {
      default: titulo,
      template: `%s | ${branding.nombreComercial}`,
    },
    description:
      branding.descripcion ??
      "Agenda servicios de estética canina, compra alimentos y accesorios, y cuida a tu mascota desde cualquier dispositivo.",
    applicationName: branding.nombreComercial,
    manifest: "/manifest.webmanifest",
    icons: branding.faviconUrl
      ? {
          icon: branding.faviconUrl,
          apple: "/brand/apple-touch-icon.png",
        }
      : undefined,
    appleWebApp: {
      capable: true,
      title: branding.nombreComercial,
      statusBarStyle: "default",
    },
    openGraph: {
      type: "website",
      locale: "es_MX",
      siteName: branding.nombreComercial,
      title: titulo,
      description:
        branding.descripcion ??
        "Estética canina, alimentos y accesorios en un solo lugar.",
    },
    formatDetection: {
      telephone: false,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#001952",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX" className={`${nunito.variable} h-full`}>
      <body className="flex min-h-full flex-col overflow-x-clip bg-white text-marino">
        <CartProvider>
          <PwaRegister />
          {children}
          <CartDrawer />
          <FloatingCart />
          <CartToast />
        </CartProvider>
      </body>
    </html>
  );
}
