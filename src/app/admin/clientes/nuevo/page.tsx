import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { ClienteForm } from "../cliente-form";

export const metadata: Metadata = { title: "Nuevo cliente" };

export default async function NuevoClientePage() {
  await requireRole(["ADMIN", "CASHIER", "GROOMER"]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/admin/clientes"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-marino"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a clientes
      </Link>

      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Directorio
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Nuevo cliente
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/60">
          Después de crearlo podrás agregar mascotas y ver su historial.
        </p>
      </div>

      <ClienteForm />
    </div>
  );
}
