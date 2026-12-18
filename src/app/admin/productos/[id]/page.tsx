import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductoForm } from "../producto-form";

export const metadata: Metadata = { title: "Editar producto" };

export default async function EditarProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["ADMIN"]);

  const { id } = await params;

  const [producto, categorias] = await Promise.all([
    prisma.producto.findUnique({ where: { id } }),
    prisma.categoriaProducto.findMany({
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      select: { id: true, nombre: true, activo: true },
    }),
  ]);

  if (!producto) notFound();

  const categoriasDisponibles = categorias.filter(
    (categoria) => categoria.activo || categoria.id === producto.categoriaId,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Catálogo
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Editar producto
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          {producto.nombre}
        </p>
      </div>

      <ProductoForm
        categorias={categoriasDisponibles}
        producto={{
          id: producto.id,
          sku: producto.sku,
          codigoBarras: producto.codigoBarras,
          nombre: producto.nombre,
          descripcion: producto.descripcion,
          categoriaId: producto.categoriaId,
          precioVenta: producto.precioVenta.toNumber(),
          precioComparativo: producto.precioComparativo?.toNumber() ?? null,
          costo: producto.costo.toNumber(),
          stock: producto.stock,
          stockMinimo: producto.stockMinimo,
          unidad: producto.unidad,
          imagenUrl: producto.imagenUrl,
          esInsumo: producto.esInsumo,
          activo: producto.activo,
        }}
      />
    </div>
  );
}
