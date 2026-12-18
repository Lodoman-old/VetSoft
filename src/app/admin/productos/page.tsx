import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Tags } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductosTabla } from "./productos-tabla";

export const metadata: Metadata = { title: "Productos" };

export default async function ProductosPage() {
  await requireRole(["ADMIN"]);

  const productos = await prisma.producto.findMany({
    orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    include: { categoria: { select: { nombre: true } } },
  });

  const dtos = productos.map((producto) => ({
    id: producto.id,
    nombre: producto.nombre,
    sku: producto.sku,
    codigoBarras: producto.codigoBarras,
    categoria: producto.categoria?.nombre ?? null,
    precioVenta: producto.precioVenta.toNumber(),
    precioComparativo: producto.precioComparativo?.toNumber() ?? null,
    costo: producto.costo.toNumber(),
    stock: producto.stock,
    stockMinimo: producto.stockMinimo,
    unidad: producto.unidad,
    esInsumo: producto.esInsumo,
    activo: producto.activo,
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Catálogo
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Productos
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            Precios, costo, códigos de barras y stock.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/categorias"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-5 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
          >
            <Tags className="size-4" aria-hidden="true" />
            Categorías
          </Link>
          <Link
            href="/admin/productos/nuevo"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
          >
            <Plus className="size-4" aria-hidden="true" />
            Nuevo producto
          </Link>
        </div>
      </div>

      <ProductosTabla productos={dtos} />
    </div>
  );
}
