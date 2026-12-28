import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { getTodayISO } from "@/lib/datetime";
import { obtenerCajaAbiertaParaGasto } from "@/lib/gastos-server";
import { GastoForm } from "../gasto-form";

export const metadata: Metadata = { title: "Nuevo gasto" };

export default async function NuevoGastoPage() {
  const user = await requireRole(["ADMIN", "CASHIER"]);
  const [branding, cajaAbierta] = await Promise.all([
    getBranding(),
    obtenerCajaAbiertaParaGasto(user.id),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Finanzas
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Nuevo gasto
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          Captura el pago o gasto del negocio.
        </p>
      </div>

      <GastoForm
        fechaHoy={getTodayISO(branding.zonaHoraria)}
        cajaAbierta={
          cajaAbierta ? { usuarioNombre: cajaAbierta.usuario.nombre } : null
        }
      />
    </div>
  );
}
