"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import {
  registrarReembolso,
  type ReembolsoState,
} from "./reembolso-actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ReembolsoForm({
  ventaId,
  total,
}: {
  ventaId: string;
  total: number;
}) {
  const [state, formAction, pending] = useActionState<
    ReembolsoState,
    FormData
  >(registrarReembolso, {});

  return (
    <form
      action={formAction}
      className="mt-5 rounded-2xl border border-rojo/15 bg-rojo-50/50 p-5 print:hidden"
    >
      <input type="hidden" name="ventaId" value={ventaId} />

      <div className="flex items-center gap-2">
        <RotateCcw className="size-4 text-rojo-600" aria-hidden="true" />
        <h2 className="text-sm font-extrabold text-rojo-800">
          Registrar devolución
        </h2>
      </div>
      <p className="mt-1 text-[11px] font-semibold text-rojo-700/70">
        Se reembolsará el total de ${total.toFixed(2)}, se restaurará el stock de
        productos y se cancelará la cita asociada.
      </p>

      {state.error && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.success}
        </p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-extrabold text-rojo-800/70">
            Motivo *
          </span>
          <input
            name="motivo"
            required
            minLength={3}
            maxLength={250}
            placeholder="Ej. producto dañado, cancelación"
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-rojo-800/70">
            Método del reembolso
          </span>
          <select name="metodo" className={`mt-1.5 ${inputClass}`}>
            <option value="EFECTIVO">Efectivo</option>
            <option value="TARJETA">Tarjeta</option>
            <option value="TRANSFERENCIA">Transferencia</option>
          </select>
        </label>
      </div>

      <button
        type="submit"
        disabled={pending || Boolean(state.success)}
        className="mt-3 inline-flex items-center gap-2 rounded-full bg-rojo px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-rojo-600 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <RotateCcw className="size-3.5" aria-hidden="true" />
        )}
        Confirmar reembolso total
      </button>
    </form>
  );
}
