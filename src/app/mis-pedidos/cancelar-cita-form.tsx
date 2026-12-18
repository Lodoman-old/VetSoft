"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  XCircle,
} from "lucide-react";
import {
  cancelarCitaCliente,
  type CancelarCitaState,
} from "./actions";

export function CancelarCitaForm({
  citaId,
  telefono,
  folio,
  tieneProductos,
}: {
  citaId: string;
  telefono: string;
  folio: string;
  tieneProductos: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    CancelarCitaState,
    FormData
  >(cancelarCitaCliente, {});

  if (state.success) {
    return (
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        {state.success}
      </p>
    );
  }

  return (
    <details className="mt-3 rounded-xl border border-rojo/15 bg-white/70 p-3">
      <summary className="cursor-pointer list-none text-[11px] font-extrabold text-rojo-700">
        Cancelar esta cita
      </summary>

      <form action={formAction} className="mt-3 space-y-2">
        <input type="hidden" name="citaId" value={citaId} />
        <input type="hidden" name="telefono" value={telefono} />
        <input type="hidden" name="folio" value={folio} />
        <input
          name="motivo"
          maxLength={250}
          placeholder="Motivo (opcional)"
          className="w-full rounded-xl border border-marino/10 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
        />

        <fieldset className="space-y-1.5 rounded-xl bg-arena/70 p-2.5">
          <legend className="px-1 text-[9px] font-extrabold tracking-[0.08em] text-marino/55 uppercase">
            ¿Qué deseas cancelar?
          </legend>
          <label
            className={`flex items-start gap-2 text-[10px] font-semibold ${
              tieneProductos ? "text-marino/70" : "text-marino/35"
            }`}
          >
            <input
              type="radio"
              name="alcance"
              value="CITA"
              defaultChecked={tieneProductos}
              disabled={!tieneProductos}
              className="mt-0.5 size-3.5 border-marino/20"
            />
            <span>
              <strong>Solo la cita</strong> y conservar los productos.
              {!tieneProductos && " (no hay productos en este pedido)"}
            </span>
          </label>
          <label className="flex items-start gap-2 text-[10px] font-semibold text-marino/70">
            <input
              type="radio"
              name="alcance"
              value="TODO"
              defaultChecked={!tieneProductos}
              className="mt-0.5 size-3.5 border-marino/20"
            />
            <span>
              <strong>La cita y todo el pedido</strong>. Se libera el stock de
              productos.
            </span>
          </label>
        </fieldset>

        <label className="flex items-start gap-2 text-[10px] font-semibold text-marino/65">
          <input
            type="checkbox"
            name="confirmo"
            className="mt-0.5 size-3.5 rounded border-marino/20"
          />
          Confirmo que deseo cancelar esta cita y entiendo que el horario se
          liberará.
        </label>

        {state.error && (
          <p className="flex items-start gap-2 rounded-lg bg-rojo-50 px-2.5 py-1.5 text-[10px] font-bold text-rojo-700">
            <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-1.5 rounded-full bg-rojo px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-rojo-600 disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
          ) : (
            <XCircle className="size-3" aria-hidden="true" />
          )}
          Confirmar cancelación
        </button>
      </form>
    </details>
  );
}
