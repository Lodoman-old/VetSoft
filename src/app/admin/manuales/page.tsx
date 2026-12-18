import type { Metadata } from "next";
import { BookOpen, LifeBuoy, Mail, MessageCircle } from "lucide-react";
import { ManualTabs } from "@/components/manuales/manual-tabs";
import { ManualView } from "@/components/manuales/manual-view";
import { requireUser } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import {
  esManualRol,
  MANUAL_ROL_LABEL,
  MANUALES,
  manualesParaRol,
} from "@/lib/manuales";
import { resolverSoporte } from "@/lib/soporte";

export const metadata: Metadata = { title: "Manuales" };

export default async function ManualesAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ manual?: string }>;
}) {
  const user = await requireUser();
  const branding = await getBranding();
  const soporte = resolverSoporte(branding);
  const { manual } = await searchParams;

  const disponibles = manualesParaRol(user.rol);
  const seleccionado =
    manual && esManualRol(manual) && disponibles.includes(manual)
      ? manual
      : disponibles[0];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Ayuda
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <BookOpen className="size-6 text-rojo-600" aria-hidden="true" />
          Manuales
        </h1>
        <p className="mt-1 max-w-2xl text-sm font-semibold text-marino/65">
          {user.rol === "ADMIN"
            ? "Como administrador puedes consultar los manuales de todos los roles."
            : `Consulta la guía paso a paso para ${MANUAL_ROL_LABEL[
                disponibles[0]
              ].toLowerCase()}.`}
        </p>
      </div>

      <ManualTabs
        manuales={disponibles}
        seleccionado={seleccionado}
        basePath="/admin/manuales"
      />

      <ManualView manual={MANUALES[seleccionado]} />

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo-100 text-marino">
              <LifeBuoy className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold">¿Necesitas apoyo?</h2>
              <p className="mt-1 text-xs font-semibold text-marino/60">
                {soporte.nombre}
                {soporte.horario ? ` · ${soporte.horario}` : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {soporte.whatsappUrl && (
              <a
                href={soporte.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-marino px-4 py-2 text-xs font-extrabold text-white transition hover:bg-marino-800"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                WhatsApp
              </a>
            )}
            {soporte.email && (
              <a
                href={`mailto:${soporte.email}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 bg-white px-4 py-2 text-xs font-extrabold text-marino transition hover:bg-arena"
              >
                <Mail className="size-3.5" aria-hidden="true" />
                Correo
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
