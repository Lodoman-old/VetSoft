import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductoForm } from "../producto-form";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NuevoProductoPage() {
  await requireRole(["ADMIN"]);

  const categorias = await prisma.categoriaProducto.findMany({
    where: { activo: true },
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    select: { id: true, nombre: true, activo: true },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Catálogo
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Nuevo producto
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          Captura precios, costo, código de barras y stock inicial.
        </p>
      </div>

      <ProductoForm categorias={categorias} />
    </div>
  );
}
