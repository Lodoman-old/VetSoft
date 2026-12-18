import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { CategoriaForm } from "../categoria-form";

export const metadata: Metadata = { title: "Nueva categoría" };

export default async function NuevaCategoriaPage() {
  await requireRole(["ADMIN"]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Catálogo
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Nueva categoría
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          Se mostrará en la tienda y al asignar categorías a los productos.
        </p>
      </div>

      <CategoriaForm />
    </div>
  );
}
