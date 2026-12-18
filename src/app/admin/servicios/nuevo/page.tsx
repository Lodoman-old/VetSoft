import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { ServicioForm } from "../servicio-form";

export const metadata: Metadata = { title: "Nuevo servicio" };

export default async function NuevoServicioPage() {
  await requireRole(["ADMIN"]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Catálogo
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Nuevo servicio
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          Define el precio y la duración para cada tamaño.
        </p>
      </div>

      <ServicioForm />
    </div>
  );
}
