import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Plus, Tags } from "lucide-react";
import { BotonEliminar } from "@/components/admin/boton-eliminar";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { eliminarCategoria } from "./actions";

export const metadata: Metadata = { title: "Categorías" };

export default async function CategoriasPage() {
  await requireRole(["ADMIN"]);

  const categorias = await prisma.categoriaProducto.findMany({
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    include: { _count: { select: { productos: true } } },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Catálogo
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Categorías de productos
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            Agrega, renombra, ordena o desactiva las categorías que se usan en
            la tienda y en el catálogo.
          </p>
        </div>
        <Link
          href="/admin/categorias/nueva"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
        >
          <Plus className="size-4" aria-hidden="true" />
          Nueva categoría
        </Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {categorias.map((categoria) => (
          <article
            key={categoria.id}
            className="min-w-0 rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo text-marino">
                  <Tags className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-base font-extrabold break-words">
                      {categoria.nombre}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                        categoria.activo
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {categoria.activo ? "Activa" : "Inactiva"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold break-all text-marino/60">
                    /{categoria.slug} · Orden {categoria.orden}
                  </p>
                  <p className="mt-1 text-xs font-bold text-marino/70">
                    {categoria._count.productos}{" "}
                    {categoria._count.productos === 1
                      ? "producto"
                      : "productos"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <Link
                  href={`/admin/categorias/${categoria.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[11px] font-extrabold text-marino/65 transition hover:bg-cielo-100 hover:text-marino"
                >
                  <Pencil className="size-3" aria-hidden="true" />
                  Editar
                </Link>
                {categoria.activo && (
                  <BotonEliminar
                    id={String(categoria.id)}
                    nombre={categoria.nombre}
                    action={eliminarCategoria}
                    mensaje={`¿Eliminar la categoría "${categoria.nombre}"?\n\nDejará de aparecer en la tienda. Los productos que la usan se conservan.`}
                  />
                )}
              </div>
            </div>

            {categoria.descripcion && (
              <p className="mt-3 border-t border-marino/5 pt-3 text-xs leading-5 font-semibold text-marino/65">
                {categoria.descripcion}
              </p>
            )}
          </article>
        ))}
      </div>

      {categorias.length === 0 && (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-12 text-center">
          <Tags className="mx-auto size-8 text-marino/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-extrabold">No hay categorías todavía</p>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            Crea la primera para organizar los productos de la tienda.
          </p>
        </div>
      )}
    </div>
  );
}
