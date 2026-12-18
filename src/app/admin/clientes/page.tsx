import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  PawPrint,
  Phone,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateShort } from "@/lib/format";
import { telefonoVisible } from "@/lib/telefono";

export const metadata: Metadata = { title: "Clientes" };

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireRole(["ADMIN", "CASHIER", "GROOMER"]);
  const { q } = await searchParams;
  const termino = q?.trim() ?? "";

  const clientes = await prisma.cliente.findMany({
    where: {
      activo: true,
      ...(termino
        ? {
            OR: [
              { nombre: { contains: termino, mode: "insensitive" } },
              { apellidos: { contains: termino, mode: "insensitive" } },
              { telefonoWhatsapp: { contains: termino.replace(/\D/g, "") } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      mascotas: {
        where: { activo: true },
        select: { id: true, nombre: true, especie: true },
        take: 4,
      },
      _count: {
        select: { mascotas: true, citas: true, ventas: true },
      },
      citas: {
        orderBy: { fechaHoraInicio: "desc" },
        take: 1,
        select: { fechaHoraInicio: true, estado: true },
      },
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Directorio
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Clientes y mascotas
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/60">
            Historial, notas y mascotas de cada cliente.
          </p>
        </div>
        <Link
          href="/admin/clientes/nuevo"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
        >
          <Plus className="size-4" aria-hidden="true" />
          Nuevo cliente
        </Link>
      </div>

      <form className="flex gap-2 rounded-2xl border border-marino/8 bg-white p-3 shadow-sm">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Buscar cliente</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-marino/40"
            aria-hidden="true"
          />
          <input
            name="q"
            defaultValue={termino}
            placeholder="Buscar por nombre o WhatsApp..."
            className="w-full rounded-xl border border-marino/10 bg-white py-2.5 pr-3 pl-10 text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
          />
        </label>
        <button
          type="submit"
          className="rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800"
        >
          Buscar
        </button>
      </form>

      {clientes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-14 text-center">
          <Users className="mx-auto size-8 text-marino/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-extrabold">Sin clientes</p>
          <p className="mt-1 text-xs font-semibold text-marino/60">
            Crea el primero o revisa la búsqueda.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {clientes.map((cliente) => (
            <Link
              key={cliente.id}
              href={`/admin/clientes/${cliente.id}`}
              className="group rounded-2xl border border-marino/8 bg-white p-4 shadow-sm transition hover:border-cielo-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">
                    {cliente.nombre} {cliente.apellidos ?? ""}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-marino/60">
                    <Phone className="size-3" aria-hidden="true" />
                    {telefonoVisible(cliente.telefonoWhatsapp)}
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-marino/30 transition group-hover:text-rojo-600" aria-hidden="true" />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {cliente.mascotas.map((mascota) => (
                  <span
                    key={mascota.id}
                    className="inline-flex items-center gap-1 rounded-full bg-cielo-100 px-2 py-1 text-[9px] font-extrabold text-marino/70"
                  >
                    <PawPrint className="size-2.5" aria-hidden="true" />
                    {mascota.nombre}
                  </span>
                ))}
                {cliente._count.mascotas > cliente.mascotas.length && (
                  <span className="rounded-full bg-arena px-2 py-1 text-[9px] font-bold text-marino/50">
                    +{cliente._count.mascotas - cliente.mascotas.length}
                  </span>
                )}
              </div>

              <p className="mt-3 text-[10px] font-semibold text-marino/50">
                {cliente._count.citas} citas · {cliente._count.ventas} compras
                {cliente.citas[0]
                  ? ` · última ${formatDateShort(
                      cliente.citas[0].fechaHoraInicio,
                      "America/Mexico_City",
                    )}`
                  : ""}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
