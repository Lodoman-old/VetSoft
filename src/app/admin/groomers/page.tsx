import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Pencil, Plus, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Groomers" };

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export default async function GroomersPage() {
  await requireRole(["ADMIN"]);

  const groomers = await prisma.usuario.findMany({
    where: { rol: "GROOMER" },
    orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    include: { horariosGroomer: { orderBy: { diaSemana: "asc" } } },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Equipo
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Groomers
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            Horarios independientes y agenda propia para cada groomer.
          </p>
        </div>
        <Link
          href="/admin/groomers/nuevo"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
        >
          <Plus className="size-4" aria-hidden="true" />
          Nuevo groomer
        </Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {groomers.map((groomer) => {
          const iniciales = groomer.nombre
            .split(/\s+/)
            .slice(0, 2)
            .map((parte) => parte[0])
            .join("")
            .toUpperCase();
          const diasAbiertos = groomer.horariosGroomer.filter(
            (horario) => !horario.cerrado,
          );

          return (
            <article
              key={groomer.id}
              className="min-w-0 rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-marino text-xs font-extrabold text-white">
                    {iniciales}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-base font-extrabold">
                        {groomer.nombre}
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          groomer.activo
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {groomer.activo ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                    <p className="text-xs font-semibold break-words text-marino/65">
                      @{groomer.username}
                      {groomer.email ? ` · ${groomer.email}` : ""}
                    </p>
                    <p className="text-[11px] font-semibold text-marino/65">
                      {groomer.telefono ?? "Sin teléfono"} · Comisión{" "}
                      {groomer.comisionPorcentaje.toNumber()}% ·{" "}
                      {groomer.citasMaximasDia > 0
                        ? `Máx. ${groomer.citasMaximasDia} citas/día`
                        : "Sin límite diario"}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/admin/groomers/${groomer.id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[11px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
                >
                  <Pencil className="size-3" aria-hidden="true" />
                  Editar
                </Link>
              </div>

              <div className="mt-4 border-t border-marino/5 pt-3">
                <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                  Horario
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {groomer.horariosGroomer.map((horario) => (
                    <span
                      key={horario.id}
                      className={`rounded-lg px-2 py-1 text-[9px] font-bold ${
                        horario.cerrado
                          ? "bg-arena text-marino/60"
                          : "bg-cielo text-marino/70"
                      }`}
                    >
                      {DIAS[horario.diaSemana]}{" "}
                      {horario.cerrado
                        ? "cerrado"
                        : `${horario.abre}–${horario.cierra}`}
                    </span>
                  ))}
                </div>
                {diasAbiertos.length === 0 && (
                  <p className="mt-2 rounded-lg bg-rojo-50 px-2.5 py-1.5 text-[10px] font-bold text-rojo-700">
                    Sin días abiertos: no aparecerá en la agenda pública.
                  </p>
                )}
              </div>

              <div className="mt-3 flex gap-2">
                <Link
                  href={`/admin/agenda?groomerId=${groomer.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-arena px-3 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
                >
                  <CalendarDays className="size-3" aria-hidden="true" />
                  Ver agenda
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {groomers.length === 0 && (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-14 text-center">
          <Users className="mx-auto size-8 text-marino/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-extrabold">No hay groomers</p>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            Agrega al menos uno para habilitar la agenda pública.
          </p>
        </div>
      )}
    </div>
  );
}
