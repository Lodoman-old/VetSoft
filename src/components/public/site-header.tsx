import Link from "next/link";
import { ArrowRight, BookOpen, PawPrint } from "lucide-react";
import { CartButton } from "@/components/cart/cart-button";
import type { Branding } from "@/lib/branding";

const enlaces = [
  { href: "/agendar", label: "Servicios" },
  { href: "/tienda", label: "Tienda" },
  { href: "/mis-pedidos", label: "Mi pedido" },
  { href: "/manual", label: "Manuales" },
  { href: "/#beneficios", label: "Cómo funciona" },
  { href: "/#galeria", label: "Galería" },
];

export function SiteHeader({ branding }: { branding: Branding }) {
  return (
    <header className="sticky top-0 z-50 border-b border-marino/5 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt={branding.nombreComercial}
              className="max-h-11 w-auto max-w-40 object-contain"
            />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-marino text-white shadow-card">
              <PawPrint
                className="size-6"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </span>
          )}
          <span className="hidden min-w-0 min-[360px]:block">
            <span className="block max-w-36 truncate text-base leading-none font-extrabold tracking-tight sm:max-w-64 sm:text-lg">
              {branding.nombreComercial}
            </span>
            <span className="mt-1 hidden max-w-64 truncate text-[10px] font-bold tracking-[0.16em] text-marino/65 uppercase sm:block">
              {branding.eslogan ?? "Estética canina & Pet Shop"}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-bold text-marino/70 lg:flex">
          {enlaces.map((enlace) => (
            <Link
              key={enlace.href}
              href={enlace.href}
              className="transition hover:text-rojo-600"
            >
              {enlace.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/manual"
            aria-label="Manuales"
            title="Manuales"
            className="flex size-10 items-center justify-center rounded-full border border-marino/10 text-marino/60 transition hover:bg-arena lg:hidden"
          >
            <BookOpen className="size-4" aria-hidden="true" />
          </Link>
          <CartButton />
          <Link
            href="/agendar"
            className="inline-flex items-center gap-1.5 rounded-full bg-rojo px-3.5 py-2.5 text-xs font-extrabold text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.98] sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
          >
            <span className="sm:hidden">Agendar</span>
            <span className="hidden sm:inline">Agendar cita</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
