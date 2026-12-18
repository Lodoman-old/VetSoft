import type { Metadata } from "next";
import Link from "next/link";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { formatDateShort, formatTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { prepararRecordatorios } from "@/lib/recordatorios";
import { telefonoVisible } from "@/lib/telefono";
import { whatsappUrl } from "@/lib/whatsapp";
import {
  ejecutarRecordatorios,
  marcarRecordatorioEnviado,
} from "./actions";

export const metadata: Metadata = { title: "Recordatorios" };

export default async function RecordatoriosPage() {
  await requireUser();
  const branding = await getBranding();
  await prepararRecordatorios();

  const [pendientes, enviados] = await Promise.all([
    prisma.recordatorioCita.findMany({
      where: { estado: "PENDIENTE" },
      orderBy: { programadoPara: "asc" },
      take: 80,
      include: {
        cita: {
          include: {
            cliente: { select: { nombre: true, telefonoWhatsapp: true } },
            mascota: { select: { nombre: true } },
            groomer: { select: { nombre: true } },
          },
        },
      },
    }),
    prisma.recordatorioCita.findMany({
      where: { estado: "ENVIADO" },
      orderBy: { enviadoEn: "desc" },
      take: 20,
      include: {
        cita: {
          include: {
            mascota: { select: { nombre: true } },
            cliente: { select: { nombre: true } },
          },
        },
      },
    }),
  ]);

  const ahora = new Date();

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Agenda
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Recordatorios
          </h1>
          <p className="mt-1 max-w-2xl text-sm font-semibold text-marino/60">
            Cola de avisos 24 h y 2 h antes. El sistema avisa al equipo y deja
            el mensaje de WhatsApp listo para enviar.
          </p>
        </div>
        <form action={ejecutarRecordatorios}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full border border-marino/10 bg-white px-4 py-2.5 text-xs font-extrabold text-marino/70 transition hover:bg-cielo-100"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Actualizar cola
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-cielo-300 bg-cielo-100 px-4 py-3 text-[11px] font-semibold text-marino/70">
        <div className="flex items-start gap-2">
          <BellRing className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 break-words">
            El envío automático de WhatsApp requiere un proveedor. Sin costo
            extra, el cron notifica al equipo y aquí se abre el mensaje listo
            para enviar. Configura el cron en{" "}
            <code className="font-mono break-all">/api/cron/recordatorios</code>{" "}
            con <code className="font-mono break-all">CRON_SECRET</code>.
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold">
            Pendientes ({pendientes.length})
          </h2>
          <span className="text-[10px] font-semibold text-marino/45">
            {branding.zonaHoraria}
          </span>
        </div>

        {pendientes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-10 text-center">
            <CalendarClock className="mx-auto size-8 text-marino/25" aria-hidden="true" />
            <p className="mt-3 text-sm font-extrabold">Sin recordatorios pendientes</p>
            <p className="mt-1 text-xs font-semibold text-marino/60">
              La cola se llena con las citas de las próximas 25 horas.
            </p>
          </div>
        ) : (
          pendientes.map((recordatorio) => {
            const cita = recordatorio.cita;
            const fecha = formatDateShort(
              cita.fechaHoraInicio,
              branding.zonaHoraria,
            );
            const hora = formatTime(
              cita.fechaHoraInicio,
              branding.zonaHoraria,
            );
            const etiqueta =
              recordatorio.tipo === "INICIAL" ? "24 h antes" : "2 h antes";
            const vencido = recordatorio.programadoPara <= ahora;
            const mensaje = [
              `Hola ${cita.cliente.nombre}, te recordamos la cita de ${cita.mascota.nombre}.`,
              `Es el ${fecha} a las ${hora} en ${branding.nombreComercial}.`,
              cita.groomer ? `Groomer: ${cita.groomer.nombre}.` : "",
              "Confirma por este medio, por favor.",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <article
                key={recordatorio.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm ${
                  vencido ? "border-amber-300" : "border-marino/8"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold">
                        {cita.mascota.nombre}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          vencido
                            ? "bg-amber-100 text-amber-800"
                            : "bg-cielo-100 text-marino/65"
                        }`}
                      >
                        {etiqueta}
                      </span>
                      {vencido && (
                        <span className="rounded-full bg-rojo-50 px-2 py-0.5 text-[9px] font-extrabold text-rojo-700">
                          Ya toca enviarlo
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-marino/60">
                      {cita.cliente.nombre} ·{" "}
                      {telefonoVisible(cita.cliente.telefonoWhatsapp)}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-marino/75">
                      {fecha} · {hora}
                      {cita.groomer ? ` · ${cita.groomer.nombre}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={whatsappUrl(
                        cita.cliente.telefonoWhatsapp,
                        mensaje,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-emerald-700"
                    >
                      <MessageCircle className="size-3" aria-hidden="true" />
                      Enviar por WhatsApp
                    </a>
                    <form action={marcarRecordatorioEnviado}>
                      <input type="hidden" name="id" value={recordatorio.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[10px] font-extrabold text-marino/60 transition hover:bg-cielo-100"
                      >
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        Marcar enviado
                      </button>
                    </form>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold">Enviados recientemente</h2>
        {enviados.length === 0 ? (
          <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/60">
            Todavía no se ha marcado ningún recordatorio como enviado.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-marino/5">
            {enviados.map((recordatorio) => (
              <li
                key={recordatorio.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <p className="text-xs font-extrabold">
                    {recordatorio.cita.mascota.nombre} ·{" "}
                    {recordatorio.tipo === "INICIAL" ? "24 h" : "2 h"}
                  </p>
                  <p className="text-[10px] font-semibold text-marino/50">
                    {recordatorio.cita.cliente.nombre} ·{" "}
                    {recordatorio.enviadoEn
                      ? new Intl.DateTimeFormat("es-MX", {
                          dateStyle: "short",
                          timeStyle: "short",
                        }).format(recordatorio.enviadoEn)
                      : "—"}
                  </p>
                </div>
                <Link
                  href={`/admin/citas/${recordatorio.citaId}`}
                  className="text-[10px] font-extrabold text-rojo-600 hover:underline"
                >
                  Ver cita
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
