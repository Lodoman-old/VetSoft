"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import {
  reembolsarServicioCita,
  type ReembolsoServicioState,
} from "./reembolso-servicio-actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ReembolsoServicioForm({
  citaId,
  montoEstimado,
  conservaProductos,
}: {
  citaId: string;
  montoEstimado: number;
  conservaProductos: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    ReembolsoServicioState,
    FormData
  >(reembolsarServicioCita, {});

  return (
    <form action={formAction} className="mt-3 space-y-3">
      <input type="hidden" name="citaId" value={citaId} />

      <p className="rounded-xl bg-amber-50 px-3 py-2 text-[10px] font-semibold text-amber-900">
        Se cancelará el servicio y se registrará un reembolso de{" "}
        <strong>${montoEstimado.toFixed(2)}</strong>.
        {conservaProductos
          ? " Los productos del pedido se conservan."
          : " El pedido quedará totalmente reembolsado."}
      </p>

      {state.error && (
        <p className="flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-[10px] font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700">
          <CheckCircle2 className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          {state.success}
        </p>
      )}

      <label className="block">
        <span className="text-[10px] font-extrabold text-marino/60">
          Motivo
        </span>
        <input
          name="motivo"
          required
          minLength={3}
          maxLength={250}
          placeholder="Ej. el cliente canceló el servicio"
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <label className="block">
        <span className="text-[10px] font-extrabold text-marino/60">
          Método del reembolso
        </span>
        <select name="metodo" className={`mt-1 ${inputClass}`}>
          <option value="EFECTIVO">Efectivo</option>
          <option value="TARJETA">Tarjeta</option>
          <option value="TRANSFERENCIA">Transferencia</option>
        </select>
      </label>

      <label className="flex items-start gap-2 text-[10px] font-semibold text-marino/65">
        <input
          type="checkbox"
          name="confirmo"
          className="mt-0.5 size-3.5 rounded border-marino/20"
        />
        Confirmo que ya realicé el reembolso al cliente.
      </label>

      <button
        type="submit"
        disabled={pending || Boolean(state.success)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-amber-800 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <RotateCcw className="size-3.5" aria-hidden="true" />
        )}
        Cancelar servicio y reembolsar
      </button>
    </form>
  );
}
