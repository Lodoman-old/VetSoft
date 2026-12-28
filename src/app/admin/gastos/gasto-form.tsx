"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Loader2,
  Save,
} from "lucide-react";
import type { MetodoPagoGasto } from "@/generated/prisma/enums";
import { METODOS_GASTO } from "@/lib/gastos";
import { guardarGasto, type GastoFormState } from "./actions";

type GastoEditable = {
  id: string;
  fecha: string;
  descripcion: string;
  monto: number;
  metodoPago: MetodoPagoGasto;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/50 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function GastoForm({
  gasto,
  fechaHoy,
  cajaAbierta,
}: {
  gasto?: GastoEditable;
  fechaHoy: string;
  cajaAbierta: { usuarioNombre: string } | null;
}) {
  const [state, formAction, pending] = useActionState<
    GastoFormState,
    FormData
  >(guardarGasto, {});
  const [metodoPago, setMetodoPago] = useState<MetodoPagoGasto>(
    gasto?.metodoPago ?? "EFECTIVO",
  );

  return (
    <form action={formAction} className="space-y-5">
      {gasto && <input type="hidden" name="id" value={gasto.id} />}

      {state.error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rojo/15 bg-rojo-50 px-4 py-3 text-sm font-bold text-rojo-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold">Datos del gasto</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Fecha *
            </span>
            <input
              name="fecha"
              type="date"
              required
              defaultValue={gasto?.fecha ?? fechaHoy}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Monto *
            </span>
            <input
              name="monto"
              type="number"
              min="0.01"
              step="0.01"
              required
              defaultValue={gasto?.monto ?? ""}
              placeholder="0.00"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Descripción *
            </span>
            <textarea
              name="descripcion"
              required
              rows={2}
              maxLength={300}
              defaultValue={gasto?.descripcion}
              placeholder="Ej. Pago de renta enero, pago de factura 3456, nómina quincena 2"
              className={`mt-1.5 resize-none ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Método de pago *
            </span>
            <select
              name="metodoPago"
              required
              value={metodoPago}
              onChange={(event) =>
                setMetodoPago(event.target.value as MetodoPagoGasto)
              }
              className={`mt-1.5 ${inputClass}`}
            >
              {METODOS_GASTO.map((metodo) => (
                <option key={metodo.value} value={metodo.value}>
                  {metodo.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {metodoPago === "EFECTIVO" ? (
          cajaAbierta ? (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800">
              <Banknote className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                Este gasto se descontará de la caja abierta de{" "}
                <strong>{cajaAbierta.usuarioNombre}</strong>.
              </span>
            </p>
          ) : (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900">
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                No hay caja abierta. Para registrar un gasto en efectivo primero
                abre Caja.{" "}
                <Link
                  href="/admin/caja"
                  className="font-extrabold underline underline-offset-2"
                >
                  Ir a Caja
                </Link>
              </span>
            </p>
          )
        ) : (
          <p className="mt-4 rounded-xl border border-cielo-300 bg-cielo-100 px-3 py-2.5 text-xs font-semibold text-marino/70">
            Este gasto no afecta el efectivo de la caja.
          </p>
        )}
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/admin/gastos"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-5 py-3 text-sm font-extrabold text-marino transition hover:bg-arena"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-6 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          Guardar gasto
        </button>
      </div>
    </form>
  );
}
