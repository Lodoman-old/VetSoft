import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDays,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
  Settings2,
} from "lucide-react";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import {
  addDaysISO,
  getDayRange,
  getTodayISO,
  getWeekdayFromISO,
} from "@/lib/datetime";
import { formatDateLong, formatTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Agenda" };

const ESTADO_LABEL: Record<string, string> = {
  AGENDADA: "Agendada",
  EN_RECEPCION: "En recepción",
  EN_PROCESO: "En proceso",
  LISTA_ENTREGA: "Lista",
  COBRADA: "Cobrada",
  CANCELADA: "Cancelada",
  NO_ASISTIO: "No asistió",
};

const ESTADO_CLASE: Record<string, string> = {
  AGENDADA: "bg-cielo text-marino",
  EN_RECEPCION: "bg-amber-100 text-amber-800",
  EN_PROCESO: "bg-blue-100 text-blue-800",
  LISTA_ENTREGA: "bg-emerald-100 text-emerald-800",
  COBRADA: "bg-marino text-white",
  CANCELADA: "bg-gray-100 text-gray-500",
  NO_ASISTIO: "bg-gray-100 text-gray-500",
};

const BLOQUEO_LABEL: Record<string, string> = {
  VACACIONES: "Vacaciones",
  INCAPACIDAD: "Incapacidad",
  FESTIVO: "Día festivo",
  OTRO: "Bloqueado",
};

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; groomerId?: string }>;
}) {
  const [user, branding] = await Promise.all([
    getCurrentUser(),
    getBranding(),
  ]);
  await requireUser();

  const parametros = await searchParams;
  const hoyISO = getTodayISO(branding.zonaHoraria);
  const fecha =
    parametros.fecha && /^\d{4}-\d{2}-\d{2}$/.test(parametros.fecha)
      ? parametros.fecha
      : hoyISO;
  const { start, end } = getDayRange(fecha, branding.zonaHoraria);
  const diaSemana = getWeekdayFromISO(fecha);
  const dia = new Date(`${fecha}T00:00:00.000Z`);

  const groomers = await prisma.usuario.findMany({
    where: {
      rol: "GROOMER",
      activo: true,
      ...(user?.rol === "GROOMER" ? { id: user.id } : {}),
    },
    orderBy: { nombre: "asc" },
    include: {
      horariosGroomer: { where: { diaSemana } },
      bloqueosAgenda: {
        where: {
          fechaInicio: { lte: dia },
          fechaFin: { gte: dia },
        },
        select: {
          tipo: true,
          todoElDia: true,
          horaInicio: true,
          horaFin: true,
          motivo: true,
        },
      },
      citasComoGroomer: {
        where: { fechaHoraInicio: { gte: start, lt: end } },
        orderBy: { fechaHoraInicio: "asc" },
        include: {
          cliente: { select: { nombre: true, apellidos: true } },
          mascota: {
            select: { nombre: true, agresivo: true, alergias: true },
          },
          servicios: {
            include: { servicio: { select: { nombre: true } } },
          },
        },
      },
    },
  });

  const filtrados =
    parametros.groomerId && user?.rol !== "GROOMER"
      ? groomers.filter((groomer) => groomer.id === parametros.groomerId)
      : groomers;

  const bloqueosNegocio = await prisma.bloqueoAgenda.findMany({
    where: {
      groomerId: null,
      fechaInicio: { lte: dia },
      fechaFin: { gte: dia },
    },
    select: {
      tipo: true,
      todoElDia: true,
      horaInicio: true,
      horaFin: true,
      motivo: true,
    },
  });

  const mostrarSinAsignar =
    user?.rol !== "GROOMER" && !parametros.groomerId;

  const sinAsignar = mostrarSinAsignar
    ? await prisma.cita.findMany({
        where: {
          fechaHoraInicio: { gte: start, lt: end },
          groomerId: null,
          estado: { notIn: ["CANCELADA", "NO_ASISTIO"] },
        },
        orderBy: { fechaHoraInicio: "asc" },
        include: {
          cliente: { select: { nombre: true, apellidos: true } },
          mascota: { select: { nombre: true } },
          servicios: {
            include: { servicio: { select: { nombre: true } } },
          },
        },
      })
    : [];

  const fechaAnterior = addDaysISO(fecha, -1);
  const fechaSiguiente = addDaysISO(fecha, 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Operación
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Agenda por groomer
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            {formatDateLong(start, branding.zonaHoraria)} · Cada groomer tiene su
            propia columna.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/agenda?fecha=${fechaAnterior}${
              parametros.groomerId ? `&groomerId=${parametros.groomerId}` : ""
            }`}
            className="flex size-9 items-center justify-center rounded-full border border-marino/10 bg-white text-marino/60 transition hover:bg-arena"
            aria-label="Día anterior"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>

          <form className="flex items-center gap-2">
            <input
              type="date"
              name="fecha"
              defaultValue={fecha}
              className="rounded-xl border border-marino/10 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-rojo"
            />
            {parametros.groomerId && (
              <input
                type="hidden"
                name="groomerId"
                value={parametros.groomerId}
              />
            )}
            <button
              type="submit"
              className="rounded-xl bg-marino px-3 py-2 text-xs font-extrabold text-white"
            >
              Ver
            </button>
          </form>

          <Link
            href={`/admin/agenda?fecha=${fechaSiguiente}${
              parametros.groomerId ? `&groomerId=${parametros.groomerId}` : ""
            }`}
            className="flex size-9 items-center justify-center rounded-full border border-marino/10 bg-white text-marino/60 transition hover:bg-arena"
            aria-label="Día siguiente"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>

          {user?.rol !== "GROOMER" && (
            <Link
              href="/admin/citas/nueva"
              className="inline-flex items-center gap-1.5 rounded-full bg-rojo px-3 py-2 text-xs font-extrabold text-white transition hover:bg-rojo-600"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Nueva cita
            </Link>
          )}

          {user?.rol === "ADMIN" && (
            <Link
              href="/admin/groomers"
              className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 bg-white px-3 py-2 text-xs font-extrabold text-marino/65 transition hover:bg-cielo-100"
            >
              <Settings2 className="size-3.5" aria-hidden="true" />
              Gestionar
            </Link>
          )}
        </div>
      </div>

      {user?.rol === "ADMIN" && filtrados.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          <Link
            href={`/admin/agenda?fecha=${fecha}`}
            className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold transition ${
              !parametros.groomerId
                ? "bg-marino text-white"
                : "bg-white text-marino/65"
            }`}
          >
            Todos
          </Link>
          {groomers.map((groomer) => (
            <Link
              key={groomer.id}
              href={`/admin/agenda?fecha=${fecha}&groomerId=${groomer.id}`}
              className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold transition ${
                parametros.groomerId === groomer.id
                  ? "bg-marino text-white"
                  : "bg-white text-marino/65"
              }`}
            >
              {groomer.nombre}
            </Link>
          ))}
        </div>
      )}

      {sinAsignar.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-amber-950">
                Reservas web sin groomer asignado
              </h2>
              <p className="text-[11px] font-semibold text-amber-900/80">
                Estas citas ya apartan lugar en la agenda y necesitan que
                asignes un groomer.
              </p>
            </div>
            <span className="rounded-full bg-amber-200 px-2.5 py-1 text-[10px] font-extrabold text-amber-900">
              {sinAsignar.length}{" "}
              {sinAsignar.length === 1 ? "reserva" : "reservas"}
            </span>
          </div>

          <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {sinAsignar.map((cita) => (
              <li key={cita.id}>
                <Link
                  href={`/admin/citas/${cita.id}`}
                  className="block rounded-xl border border-amber-200 bg-white px-3 py-2.5 transition hover:border-amber-400"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 text-xs font-extrabold">
                      {formatTime(cita.fechaHoraInicio, branding.zonaHoraria)}{" "}
                      · {cita.mascota.nombre}
                    </p>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-extrabold text-amber-800">
                      Asignar
                      <ChevronRight className="size-2.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="truncate text-[10px] font-semibold text-marino/60">
                    {cita.cliente.nombre} {cita.cliente.apellidos ?? ""}
                  </p>
                  <p className="mt-0.5 truncate text-[9px] font-semibold text-marino/55">
                    {cita.servicios
                      .map((item) => item.servicio.nombre)
                      .join(" + ")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {filtrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-14 text-center">
          <CalendarDays className="mx-auto size-8 text-marino/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-extrabold">No hay groomers activos</p>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            Agrega un groomer para ver su agenda.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((groomer) => {
            const horario = groomer.horariosGroomer[0];
            const cerrado = !horario || horario.cerrado;
            const bloqueos = [
              ...bloqueosNegocio,
              ...groomer.bloqueosAgenda,
            ];
            const bloqueoDia = bloqueos.find(
              (bloqueo) => bloqueo.todoElDia,
            );
            const bloqueosParciales = bloqueos.filter(
              (bloqueo) => !bloqueo.todoElDia,
            );

            return (
              <section
                key={groomer.id}
                className="rounded-2xl border border-marino/8 bg-white shadow-sm"
              >
                <header className="flex items-center justify-between gap-2 border-b border-marino/8 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-marino text-[10px] font-extrabold text-white">
                      {groomer.nombre
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((parte) => parte[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold">
                        {groomer.nombre}
                      </p>
                      <p className="flex items-center gap-1 text-[10px] font-semibold text-marino/65">
                        <Clock3 className="size-2.5" aria-hidden="true" />
                        {bloqueoDia
                          ? BLOQUEO_LABEL[bloqueoDia.tipo] ?? "Bloqueado"
                          : cerrado
                            ? "Día libre"
                            : `${horario.abre} – ${horario.cierra}`}
                      </p>
                      {!bloqueoDia &&
                        !cerrado &&
                        horario.comidaInicio &&
                        horario.comidaFin && (
                          <p className="text-[9px] font-semibold text-amber-700">
                            Comida {horario.comidaInicio} – {horario.comidaFin}
                          </p>
                        )}
                      {bloqueoDia && (
                        <p className="flex items-center gap-1 text-[9px] font-extrabold text-rojo-700">
                          <CalendarOff
                            className="size-2.5"
                            aria-hidden="true"
                          />
                          {bloqueoDia.motivo ?? "No disponible"}
                        </p>
                      )}
                      {bloqueosParciales.map((bloqueo, index) => (
                        <p
                          key={`${bloqueo.tipo}-${index}`}
                          className="text-[9px] font-semibold text-rojo-700"
                        >
                          {BLOQUEO_LABEL[bloqueo.tipo] ?? "Bloqueo"}{" "}
                          {bloqueo.horaInicio} – {bloqueo.horaFin}
                        </p>
                      ))}
                    </div>
                  </div>
                  <span className="rounded-full bg-arena px-2 py-0.5 text-[9px] font-extrabold text-marino/65">
                    {groomer.citasComoGroomer.length} citas
                  </span>
                </header>

                <div className="p-3">
                  {groomer.citasComoGroomer.length === 0 ? (
                    <p className="rounded-xl bg-arena px-3 py-6 text-center text-[11px] font-semibold text-marino/65">
                      Sin citas para este día
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {groomer.citasComoGroomer.map((cita) => {
                        const notasCriticas =
                          cita.notasInternas &&
                          !cita.notasInternas.startsWith("Pedido web ");
                        const critica =
                          cita.mascota.agresivo ||
                          Boolean(cita.mascota.alergias) ||
                          Boolean(notasCriticas);

                        return (
                          <li
                            key={cita.id}
                            className="rounded-xl border border-marino/8 p-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold">
                                  {formatTime(
                                    cita.fechaHoraInicio,
                                    branding.zonaHoraria,
                                  )}{" "}
                                  · {cita.mascota.nombre}
                                </p>
                                <p className="truncate text-[10px] font-semibold text-marino/65">
                                  {cita.cliente.nombre}{" "}
                                  {cita.cliente.apellidos ?? ""}
                                </p>
                                <p className="mt-0.5 truncate text-[9px] font-semibold text-marino/65">
                                  {cita.servicios
                                    .map((item) => item.servicio.nombre)
                                    .join(" + ")}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[8px] font-extrabold ${
                                  ESTADO_CLASE[cita.estado] ??
                                  "bg-arena text-marino/65"
                                }`}
                              >
                                {ESTADO_LABEL[cita.estado] ?? cita.estado}
                              </span>
                            </div>
                            {critica && (
                              <p className="mt-1.5 rounded-md bg-rojo-50 px-1.5 py-1 text-[8px] font-extrabold text-rojo-700">
                                Revisar notas críticas
                              </p>
                            )}
                            <Link
                              href={`/admin/citas/${cita.id}`}
                              className="mt-2 inline-flex items-center gap-1 text-[9px] font-extrabold text-marino/65 transition hover:text-rojo-600"
                            >
                              Ver cita
                              <ChevronRight className="size-2.5" aria-hidden="true" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
