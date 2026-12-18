import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { BotonEliminar } from "@/components/admin/boton-eliminar";
import { requireRole } from "@/lib/auth";
import { formatCurrency, formatDuration } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { eliminarServicio } from "./actions";

export const metadata: Metadata = { title: "Servicios" };

const CATEGORIA_LABEL: Record<string, string> = {
  GROOMING: "Grooming",
  ESTETICA: "Estética",
  EXTRA: "Extra",
  PAQUETE: "Paquete",
  OTRO: "Otro",
};

export default async function ServiciosPage() {
  await requireRole(["ADMIN"]);

  const servicios = await prisma.servicio.findMany({
    orderBy: [{ activo: "desc" }, { categoria: "asc" }, { nombre: "asc" }],
    include: { precios: { orderBy: { precio: "asc" } } },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Catálogo
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Servicios
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            Precios y duración por tamaño de mascota.
          </p>
        </div>
        <Link
          href="/admin/servicios/nuevo"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
        >
          <Plus className="size-4" aria-hidden="true" />
          Nuevo servicio
        </Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {servicios.map((servicio) => {
          const precios = servicio.precios.map((precio) => precio.precio.toNumber());
          const minimo = precios.length > 0 ? Math.min(...precios) : servicio.precioBase.toNumber();
          const maximo = precios.length > 0 ? Math.max(...precios) : servicio.precioBase.toNumber();

          return (
            <article
              key={servicio.id}
              className="flex flex-col rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-cielo px-2.5 py-1 text-[10px] font-extrabold text-marino/70">
                      {CATEGORIA_LABEL[servicio.categoria] ?? servicio.categoria}
                    </span>
                    {servicio.especies.map((especie) => (
                      <span
                        key={especie}
                        className="rounded-full bg-arena px-2.5 py-1 text-[10px] font-extrabold text-marino/65"
                      >
                        {especie === "PERRO"
                          ? "Perro"
                          : especie === "GATO"
                            ? "Gato"
                            : "Otro"}
                      </span>
                    ))}
                    {!servicio.activo && (
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-extrabold text-gray-500">
                        Inactivo
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-base font-extrabold">
                    {servicio.nombre}
                  </h2>
                  {servicio.descripcion && (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 font-semibold text-marino/65">
                      {servicio.descripcion}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Link
                    href={`/admin/servicios/${servicio.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[11px] font-extrabold text-marino/65 transition hover:bg-cielo-100 hover:text-marino"
                  >
                    <Pencil className="size-3" aria-hidden="true" />
                    Editar
                  </Link>
                  {servicio.activo && (
                    <BotonEliminar
                      id={servicio.id}
                      nombre={servicio.nombre}
                      action={eliminarServicio}
                    />
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-marino/5 pt-3">
                <div>
                  <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                    Precio
                  </p>
                  <p className="text-sm font-extrabold">
                    {minimo === maximo
                      ? formatCurrency(minimo)
                      : `${formatCurrency(minimo)} – ${formatCurrency(maximo)}`}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                    Duración base
                  </p>
                  <p className="text-sm font-extrabold">
                    {formatDuration(servicio.duracionMinutos)}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {servicio.precios.map((precio) => (
                  <span
                    key={precio.id}
                    className="rounded-lg bg-arena px-2 py-1 text-[10px] font-bold text-marino/60"
                  >
                    {precio.tamano}: {formatCurrency(precio.precio.toNumber())} ·{" "}
                    {formatDuration(precio.duracionMinutos)}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {servicios.length === 0 && (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-12 text-center">
          <p className="text-sm font-extrabold">No hay servicios todavía</p>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            Crea el primero para que aparezca en la agenda.
          </p>
        </div>
      )}
    </div>
  );
}
