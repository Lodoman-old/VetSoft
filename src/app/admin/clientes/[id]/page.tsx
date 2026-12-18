import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  PawPrint,
  ReceiptText,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import {
  formatCurrency,
  formatDateShort,
  formatTime,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { telefonoVisible } from "@/lib/telefono";
import { ClienteForm } from "../cliente-form";
import { MascotaForm } from "../mascota-form";

export const metadata: Metadata = { title: "Ficha del cliente" };

const ESTADO_LABEL: Record<string, string> = {
  AGENDADA: "Agendada",
  EN_RECEPCION: "En recepción",
  EN_PROCESO: "En proceso",
  LISTA_ENTREGA: "Lista",
  COBRADA: "Cobrada",
  CANCELADA: "Cancelada",
  NO_ASISTIO: "No asistió",
};

export default async function ClienteDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["ADMIN", "CASHIER", "GROOMER"]);
  const { id } = await params;

  const cliente = await prisma.cliente.findUnique({
    where: { id },
    include: {
      mascotas: {
        where: { activo: true },
        orderBy: { nombre: "asc" },
      },
      citas: {
        orderBy: { fechaHoraInicio: "desc" },
        take: 20,
        include: {
          mascota: { select: { nombre: true } },
          groomer: { select: { nombre: true } },
          servicios: { include: { servicio: { select: { nombre: true } } } },
        },
      },
      ventas: {
        orderBy: { fechaVenta: "desc" },
        take: 20,
        include: {
          _count: { select: { detalles: true } },
        },
      },
    },
  });

  if (!cliente) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link
        href="/admin/clientes"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-marino"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a clientes
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Cliente
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {cliente.nombre} {cliente.apellidos ?? ""}
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/60">
            {telefonoVisible(cliente.telefonoWhatsapp)}
            {cliente.email ? ` · ${cliente.email}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-cielo-100 px-3 py-1.5 text-[10px] font-extrabold text-marino/70">
            {cliente.mascotas.length} mascotas
          </span>
          <span className="rounded-full bg-arena px-3 py-1.5 text-[10px] font-extrabold text-marino/60">
            {cliente.citas.length} citas
          </span>
          <span className="rounded-full bg-arena px-3 py-1.5 text-[10px] font-extrabold text-marino/60">
            {cliente.ventas.length} compras
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
        <div className="space-y-4">
          <ClienteForm
            cliente={{
              id: cliente.id,
              nombre: cliente.nombre,
              apellidos: cliente.apellidos,
              telefonoWhatsapp: cliente.telefonoWhatsapp,
              email: cliente.email,
              notas: cliente.notas,
              aceptaPromociones: cliente.aceptaPromociones,
            }}
          />

          <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <PawPrint className="size-4 text-rojo" aria-hidden="true" />
              Mascotas
            </h2>

            {cliente.mascotas.length === 0 ? (
              <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/60">
                Este cliente aún no tiene mascotas registradas.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {cliente.mascotas.map((mascota) => (
                  <details
                    key={mascota.id}
                    className="rounded-xl border border-marino/8 bg-white p-3"
                  >
                    <summary className="cursor-pointer list-none">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold">
                            {mascota.nombre}
                          </p>
                          <p className="text-[10px] font-semibold text-marino/55">
                            {mascota.especie} · {mascota.tamano}
                            {mascota.raza ? ` · ${mascota.raza}` : ""}
                          </p>
                        </div>
                        <span className="text-[10px] font-extrabold text-rojo-600">
                          Editar
                        </span>
                      </div>
                      {(mascota.alergias ||
                        mascota.condicionesMedicas ||
                        mascota.agresivo) && (
                        <p className="mt-1.5 rounded-lg bg-rojo-50 px-2 py-1 text-[9px] font-bold text-rojo-700">
                          {mascota.agresivo ? "Reactiva · " : ""}
                          {mascota.alergias
                            ? `Alergias: ${mascota.alergias}`
                            : ""}
                          {mascota.condicionesMedicas
                            ? ` Condiciones: ${mascota.condicionesMedicas}`
                            : ""}
                        </p>
                      )}
                    </summary>

                    <div className="mt-3 border-t border-marino/8 pt-3">
                      <MascotaForm
                        clienteId={cliente.id}
                        compacto
                        mascota={{
                          id: mascota.id,
                          nombre: mascota.nombre,
                          especie: mascota.especie,
                          tamano: mascota.tamano,
                          raza: mascota.raza,
                          sexo: mascota.sexo,
                          pesoKg: mascota.pesoKg?.toNumber() ?? null,
                          alergias: mascota.alergias,
                          condicionesMedicas: mascota.condicionesMedicas,
                          notasGrooming: mascota.notasGrooming,
                          agresivo: mascota.agresivo,
                        }}
                      />
                    </div>
                  </details>
                ))}
              </div>
            )}

            <div className="mt-4 border-t border-marino/8 pt-4">
              <p className="mb-2 text-xs font-extrabold text-marino/60">
                Agregar mascota
              </p>
              <MascotaForm clienteId={cliente.id} compacto />
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <CalendarDays className="size-4 text-rojo" aria-hidden="true" />
              Historial de citas
            </h2>
            {cliente.citas.length === 0 ? (
              <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/60">
                Sin citas registradas.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-marino/5">
                {cliente.citas.map((cita) => (
                  <li key={cita.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold">
                          {cita.mascota.nombre}
                          <span className="ml-1 font-semibold text-marino/50">
                            · {ESTADO_LABEL[cita.estado] ?? cita.estado}
                          </span>
                        </p>
                        <p className="text-[10px] font-semibold text-marino/55">
                          {formatDateShort(
                            cita.fechaHoraInicio,
                            "America/Mexico_City",
                          )}{" "}
                          ·{" "}
                          {formatTime(
                            cita.fechaHoraInicio,
                            "America/Mexico_City",
                          )}{" "}
                          {cita.groomer ? `· ${cita.groomer.nombre}` : ""}
                        </p>
                        <p className="truncate text-[9px] font-semibold text-marino/45">
                          {cita.servicios
                            .map((item) => item.servicio.nombre)
                            .join(" + ")}
                        </p>
                      </div>
                      <Link
                        href={`/admin/citas/${cita.id}`}
                        className="shrink-0 text-[10px] font-extrabold text-rojo-600 hover:underline"
                      >
                        Ver
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <ReceiptText className="size-4 text-rojo" aria-hidden="true" />
              Historial de compras
            </h2>
            {cliente.ventas.length === 0 ? (
              <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/60">
                Sin compras registradas.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-marino/5">
                {cliente.ventas.map((venta) => (
                  <li key={venta.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-extrabold">
                          {venta.folio}
                        </p>
                        <p className="text-[10px] font-semibold text-marino/55">
                          {formatDateShort(
                            venta.fechaVenta,
                            "America/Mexico_City",
                          )}{" "}
                          · {venta._count.detalles} líneas ·{" "}
                          {venta.estado.toLowerCase()}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-xs font-extrabold">
                          {formatCurrency(venta.total.toNumber())}
                        </span>
                        <Link
                          href={`/admin/pos/ticket/${venta.id}`}
                          className="text-[10px] font-extrabold text-rojo-600 hover:underline"
                        >
                          Ticket
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
