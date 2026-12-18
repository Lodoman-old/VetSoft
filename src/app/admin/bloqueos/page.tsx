import type { Metadata } from "next";
import {
  CalendarDays,
  CalendarOff,
  Clock3,
  History,
  Users,
} from "lucide-react";
import { BotonEliminar } from "@/components/admin/boton-eliminar";
import { requireRole } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { getTodayISO } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { eliminarBloqueo } from "./actions";
import { BloqueoForm } from "./bloqueo-form";

export const metadata: Metadata = { title: "Bloqueos de agenda" };

const TIPO_LABEL: Record<string, string> = {
  VACACIONES: "Vacaciones",
  INCAPACIDAD: "Incapacidad",
  FESTIVO: "Día festivo",
  OTRO: "Otro",
};

const TIPO_CLASE: Record<string, string> = {
  VACACIONES: "bg-cielo text-marino",
  INCAPACIDAD: "bg-amber-100 text-amber-800",
  FESTIVO: "bg-rojo-50 text-rojo-700",
  OTRO: "bg-arena text-marino/60",
};

function formatearFecha(fecha: Date): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "UTC",
    dateStyle: "medium",
  }).format(fecha);
}

export default async function BloqueosPage() {
  await requireRole(["ADMIN"]);

  const branding = await getBranding();
  const hoyISO = getTodayISO(branding.zonaHoraria);
  const hoy = new Date(`${hoyISO}T00:00:00.000Z`);

  const [groomers, bloqueos] = await Promise.all([
    prisma.usuario.findMany({
      where: { rol: "GROOMER", activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true },
    }),
    prisma.bloqueoAgenda.findMany({
      include: { groomer: { select: { nombre: true } } },
      orderBy: [{ fechaInicio: "asc" }],
    }),
  ]);

  const proximos = bloqueos.filter((bloqueo) => bloqueo.fechaFin >= hoy);
  const pasados = bloqueos.filter((bloqueo) => bloqueo.fechaFin < hoy);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Agenda
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <CalendarOff className="size-6 text-rojo-600" aria-hidden="true" />
          Bloqueos de agenda
        </h1>
        <p className="mt-1 max-w-2xl text-sm font-semibold text-marino/65">
          Bloquea vacaciones, incapacidades, días festivos o ratos específicos.
          La agenda pública y la creación de citas respetan estos bloqueos.
        </p>
      </div>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-extrabold">
          <CalendarOff className="size-4 text-marino/55" aria-hidden="true" />
          Nuevo bloqueo
        </h2>
        <p className="mt-1 text-[11px] font-semibold text-marino/55">
          Déjalo en “Todo el negocio” para un día festivo, o elige un groomer
          para vacaciones o incapacidad.
        </p>
        <div className="mt-4">
          <BloqueoForm groomers={groomers} hoyISO={hoyISO} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold">
          <CalendarDays className="size-4 text-marino/55" aria-hidden="true" />
          Próximos bloqueos ({proximos.length})
        </h2>

        {proximos.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-marino/15 bg-white px-4 py-6 text-center text-xs font-semibold text-marino/50">
            No hay bloqueos próximos.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {proximos.map((bloqueo) => (
              <article
                key={bloqueo.id}
                className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${
                      TIPO_CLASE[bloqueo.tipo] ?? "bg-arena text-marino/60"
                    }`}
                  >
                    {TIPO_LABEL[bloqueo.tipo] ?? bloqueo.tipo}
                  </span>
                  <BotonEliminar
                    id={bloqueo.id}
                    nombre={`${TIPO_LABEL[bloqueo.tipo] ?? bloqueo.tipo} ${
                      bloqueo.groomer?.nombre ?? "todo el negocio"
                    }`}
                    action={eliminarBloqueo}
                    mensaje="¿Eliminar este bloqueo? La agenda volverá a quedar disponible en esas fechas."
                  />
                </div>

                <p className="mt-2 flex items-center gap-1.5 text-xs font-extrabold">
                  <CalendarDays className="size-3.5 text-marino/45" aria-hidden="true" />
                  {formatearFecha(bloqueo.fechaInicio)}
                  {bloqueo.fechaFin.getTime() !==
                    bloqueo.fechaInicio.getTime() && (
                    <> – {formatearFecha(bloqueo.fechaFin)}</>
                  )}
                </p>

                <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-marino/60">
                  <Clock3 className="size-3.5 text-marino/40" aria-hidden="true" />
                  {bloqueo.todoElDia
                    ? "Todo el día"
                    : `${bloqueo.horaInicio} – ${bloqueo.horaFin}`}
                </p>

                <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-marino/60">
                  <Users className="size-3.5 text-marino/40" aria-hidden="true" />
                  {bloqueo.groomer?.nombre ?? "Todo el negocio"}
                </p>

                {bloqueo.motivo && (
                  <p className="mt-2 rounded-lg bg-arena px-2.5 py-1.5 text-[11px] font-semibold text-marino/70">
                    {bloqueo.motivo}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {pasados.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-marino/60">
            <History className="size-4" aria-hidden="true" />
            Bloqueos pasados ({pasados.length})
          </h2>
          <div className="overflow-hidden rounded-2xl border border-marino/8 bg-white">
            <ul className="divide-y divide-marino/5">
              {pasados.map((bloqueo) => (
                <li
                  key={bloqueo.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-extrabold">
                      {TIPO_LABEL[bloqueo.tipo] ?? bloqueo.tipo} ·{" "}
                      {bloqueo.groomer?.nombre ?? "Todo el negocio"}
                    </p>
                    <p className="text-[10px] font-semibold text-marino/50">
                      {formatearFecha(bloqueo.fechaInicio)}
                      {bloqueo.fechaFin.getTime() !==
                        bloqueo.fechaInicio.getTime() &&
                        ` – ${formatearFecha(bloqueo.fechaFin)}`}
                      {bloqueo.motivo ? ` · ${bloqueo.motivo}` : ""}
                    </p>
                  </div>
                  <BotonEliminar
                    id={bloqueo.id}
                    nombre={`${TIPO_LABEL[bloqueo.tipo] ?? bloqueo.tipo} ${
                      bloqueo.groomer?.nombre ?? "todo el negocio"
                    }`}
                    action={eliminarBloqueo}
                    mensaje="¿Eliminar este bloqueo? La agenda volverá a quedar disponible en esas fechas."
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
