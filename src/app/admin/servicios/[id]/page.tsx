import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ServicioForm } from "../servicio-form";

export const metadata: Metadata = { title: "Editar servicio" };

export default async function EditarServicioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["ADMIN"]);

  const { id } = await params;
  const servicio = await prisma.servicio.findUnique({
    where: { id },
    include: { precios: true },
  });

  if (!servicio) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Catálogo
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Editar servicio
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          {servicio.nombre}
        </p>
      </div>

      <ServicioForm
        servicio={{
          id: servicio.id,
          nombre: servicio.nombre,
          slug: servicio.slug,
          descripcion: servicio.descripcion,
          categoria: servicio.categoria,
          precioBase: servicio.precioBase.toNumber(),
          duracionMinutos: servicio.duracionMinutos,
          especies: servicio.especies,
          requiereCita: servicio.requiereCita,
          activo: servicio.activo,
          precios: servicio.precios.map((precio) => ({
            tamano: precio.tamano,
            precio: precio.precio.toNumber(),
            duracionMinutos: precio.duracionMinutos,
          })),
        }}
      />
    </div>
  );
}
