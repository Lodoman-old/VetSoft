import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CategoriaForm } from "../categoria-form";

export const metadata: Metadata = { title: "Editar categoría" };

export default async function EditarCategoriaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["ADMIN"]);

  const { id } = await params;
  const categoriaId = Number(id);

  if (!Number.isInteger(categoriaId) || categoriaId <= 0) notFound();

  const categoria = await prisma.categoriaProducto.findUnique({
    where: { id: categoriaId },
    include: { _count: { select: { productos: true } } },
  });

  if (!categoria) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Catálogo
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Editar categoría
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          {categoria.nombre} · {categoria._count.productos}{" "}
          {categoria._count.productos === 1 ? "producto" : "productos"}
        </p>
      </div>

      <CategoriaForm
        categoria={{
          id: categoria.id,
          nombre: categoria.nombre,
          slug: categoria.slug,
          descripcion: categoria.descripcion,
          orden: categoria.orden,
          activo: categoria.activo,
        }}
      />
    </div>
  );
}
