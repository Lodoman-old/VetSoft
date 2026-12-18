"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  LifeBuoy,
  Mail,
  Menu,
  PawPrint,
  X,
} from "lucide-react";
import { CartButton } from "@/components/cart/cart-button";
import type { Branding } from "@/lib/branding";
import { resolverSoporte } from "@/lib/soporte";

const enlaces = [
  { href: "/agendar", label: "Servicios" },
  { href: "/tienda", label: "Tienda" },
  { href: "/mis-pedidos", label: "Mi pedido" },
  { href: "/manual", label: "Manuales" },
  { href: "/#beneficios", label: "Cómo funciona" },
  { href: "/#galeria", label: "Galería" },
];

export function SiteHeader({ branding }: { branding: Branding }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const soporte = resolverSoporte(branding);
  const soporteHref =
    soporte.whatsappUrl ??
    (soporte.email ? `mailto:${soporte.email}` : null);

  useEffect(() => {
    if (!menuAbierto) return;

    function alPresionarTecla(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuAbierto(false);
    }

    window.addEventListener("keydown", alPresionarTecla);

    return () => {
      window.removeEventListener("keydown", alPresionarTecla);
    };
  }, [menuAbierto]);

  function cerrarMenu() {
    setMenuAbierto(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-marino/5 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={cerrarMenu}
          className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 xl:flex-none"
        >
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt={branding.nombreComercial}
              className="max-h-9 w-auto max-w-16 shrink-0 object-contain sm:max-h-11 sm:max-w-40"
            />
          ) : (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-marino text-white shadow-card sm:size-11">
              <PawPrint
                className="size-5 sm:size-6"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </span>
          )}
          <span className="min-w-0">
            <span className="block text-[13px] leading-[1.15] font-extrabold tracking-tight break-words sm:text-base lg:text-lg">
              {branding.nombreComercial}
            </span>
            <span className="mt-0.5 hidden text-[10px] font-bold tracking-[0.16em] text-marino/65 uppercase sm:block">
              {branding.eslogan ?? "Estética canina & Pet Shop"}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-bold text-marino/70 xl:flex">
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
          {soporteHref && (
            <a
              href={soporteHref}
              target={soporte.whatsappUrl ? "_blank" : undefined}
              rel={soporte.whatsappUrl ? "noopener noreferrer" : undefined}
              aria-label="Atención al cliente"
              title={
                soporte.whatsappUrl
                  ? "Atención al cliente por WhatsApp"
                  : "Atención al cliente por correo"
              }
              className="hidden size-10 items-center justify-center rounded-full border border-marino/10 text-marino/60 transition hover:bg-arena xl:flex"
            >
              <LifeBuoy className="size-4" aria-hidden="true" />
            </a>
          )}
          <Link
            href="/manual"
            aria-label="Manuales"
            title="Manuales"
            className="hidden size-10 items-center justify-center rounded-full border border-marino/10 text-marino/60 transition hover:bg-arena xl:flex"
          >
            <BookOpen className="size-4" aria-hidden="true" />
          </Link>
          <CartButton />
          <Link
            href="/agendar"
            className="hidden items-center gap-1.5 rounded-full bg-rojo px-4 py-2.5 text-xs font-extrabold text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.98] sm:inline-flex sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
          >
            Agendar cita
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuAbierto((abierto) => !abierto)}
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuAbierto}
            aria-controls="menu-publico"
            className="flex size-10 items-center justify-center rounded-full border border-marino/10 bg-white text-marino transition hover:bg-arena xl:hidden"
          >
            {menuAbierto ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuAbierto && (
        <div
          id="menu-publico"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-marino/5 bg-white shadow-card xl:hidden"
        >
          <nav className="mx-auto grid max-w-7xl gap-1 px-4 py-3 sm:px-6">
            {enlaces.map((enlace) => (
              <Link
                key={enlace.href}
                href={enlace.href}
                onClick={cerrarMenu}
                className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-extrabold text-marino/75 transition hover:bg-arena"
              >
                {enlace.label}
                <ArrowRight className="size-4 text-marino/35" aria-hidden="true" />
              </Link>
            ))}
            {(soporte.whatsappUrl || soporte.email) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {soporte.whatsappUrl && (
                  <a
                    href={soporte.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={cerrarMenu}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-marino/10 bg-cielo-100 px-4 py-3 text-xs font-extrabold text-marino transition hover:bg-cielo-200"
                  >
                    <LifeBuoy className="size-4" aria-hidden="true" />
                    Atención al cliente
                  </a>
                )}
                {soporte.email && (
                  <a
                    href={`mailto:${soporte.email}`}
                    onClick={cerrarMenu}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-4 py-3 text-xs font-extrabold text-marino/75 transition hover:bg-arena"
                  >
                    <Mail className="size-4" aria-hidden="true" />
                    Correo
                  </a>
                )}
              </div>
            )}
            <Link
              href="/agendar"
              onClick={cerrarMenu}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
            >
              Agendar cita
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
