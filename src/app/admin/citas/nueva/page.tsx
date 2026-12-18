import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { getTodayISO } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { CitaForm } from "./cita-form";

export const metadata: Metadata = { title: "Nueva cita" };

export default async function NuevaCitaPage() {
  await requireRole(["ADMIN", "CASHIER"]);
  const branding = await getBranding();

  const [clientes, servicios, groomers] = await Promise.all([
    prisma.cliente.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      take: 300,
      include: {
        mascotas: {
          where: { activo: true },
          orderBy: { nombre: "asc" },
          select: { id: true, nombre: true },
        },
      },
    }),
    prisma.servicio.findMany({
      where: { activo: true },
      orderBy: [{ categoria: "asc" }, { nombre: "asc" }],
      include: { precios: true },
    }),
    prisma.usuario.findMany({
      where: { rol: "GROOMER", activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link
        href="/admin/agenda"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-marino"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a la agenda
      </Link>

      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Agenda
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Nueva cita
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/60">
          Cita manual para mostrador o teléfono. Se valida el horario y el
          groomer.
        </p>
      </div>

      {clientes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-10 text-center">
          <p className="text-sm font-extrabold">Primero crea un cliente</p>
          <p className="mt-1 text-xs font-semibold text-marino/60">
            Necesitas al menos un cliente con una mascota registrada.
          </p>
          <Link
            href="/admin/clientes/nuevo"
            className="mt-4 inline-flex rounded-full bg-rojo px-5 py-2.5 text-xs font-extrabold text-white"
          >
            Crear cliente
          </Link>
        </div>
      ) : (
        <CitaForm
          clientes={clientes.map((cliente) => ({
            id: cliente.id,
            nombre: cliente.nombre,
            apellidos: cliente.apellidos,
            telefonoWhatsapp: cliente.telefonoWhatsapp,
            mascotas: cliente.mascotas,
          }))}
          servicios={servicios.map((servicio) => ({
            id: servicio.id,
            nombre: servicio.nombre,
            precioBase: servicio.precioBase.toNumber(),
            duracionMinutos: servicio.duracionMinutos,
            precios: servicio.precios.map((precio) => ({
              tamano: precio.tamano,
              precio: precio.precio.toNumber(),
              duracionMinutos: precio.duracionMinutos,
            })),
          }))}
          groomers={groomers}
          fechaDefault={getTodayISO(branding.zonaHoraria)}
        />
      )}
    </div>
  );
}
