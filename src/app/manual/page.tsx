import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck2,
  Mail,
  MessageCircle,
} from "lucide-react";
import { ManualTabs } from "@/components/manuales/manual-tabs";
import { ManualView } from "@/components/manuales/manual-view";
import { SiteHeader } from "@/components/public/site-header";
import { getCurrentUser } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import {
  esManualRol,
  MANUALES,
  manualesParaRol,
} from "@/lib/manuales";
import { resolverSoporte } from "@/lib/soporte";

export const metadata: Metadata = { title: "Manuales" };

export default async function ManualesPage({
  searchParams,
}: {
  searchParams: Promise<{ manual?: string }>;
}) {
  const branding = await getBranding();
  const user = await getCurrentUser();
  const { manual } = await searchParams;

  const disponibles = manualesParaRol(user?.rol ?? null);
  const seleccionado =
    manual && esManualRol(manual) && disponibles.includes(manual)
      ? manual
      : disponibles[0];

  const soporte = resolverSoporte(branding);

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <SiteHeader branding={branding} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-rojo-600"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver al inicio
        </Link>

        <div className="mt-4 space-y-3">
          <ManualTabs
            manuales={disponibles}
            seleccionado={seleccionado}
            basePath="/manual"
          />
          <ManualView manual={MANUALES[seleccionado]} />
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-3xl bg-marino px-6 py-7 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-extrabold tracking-[0.18em] text-cielo/75 uppercase">
              ¿Necesitas ayuda?
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight">
              Escríbenos por WhatsApp o correo, o agenda tu próxima cita.
            </h2>
            <p className="mt-1 text-xs font-semibold text-cielo/70">
              {soporte.nombre}
              {soporte.horario ? ` · ${soporte.horario}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {soporte.whatsappUrl && (
              <a
                href={soporte.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-white/10"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                WhatsApp
              </a>
            )}
            {soporte.email && (
              <a
                href={`mailto:${soporte.email}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-white/10"
              >
                <Mail className="size-4" aria-hidden="true" />
                Correo
              </a>
            )}
            <Link
              href="/agendar"
              className="inline-flex items-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
            >
              <CalendarCheck2 className="size-4" aria-hidden="true" />
              Agendar cita
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-marino/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-xs font-semibold text-marino/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            {branding.nombreComercial} · Precios en {branding.moneda}.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/" className="transition hover:text-rojo-600">
              Inicio
            </Link>
            <Link href="/tienda" className="transition hover:text-rojo-600">
              Tienda
            </Link>
            <Link
              href="/mis-pedidos"
              className="transition hover:text-rojo-600"
            >
              Mi pedido
            </Link>
            <Link
              href="/login"
              className="font-extrabold text-marino/75 underline-offset-4 transition hover:text-rojo-600 hover:underline"
            >
              Acceso equipo
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
