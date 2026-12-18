"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";
import {
  reembolsarParcialVenta,
  type ReembolsoParcialState,
} from "./reembolso-parcial-actions";

type Detalle = {
  id: string;
  descripcion: string;
  tipo: string;
  cantidad: number;
  subtotal: number;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ReembolsoParcialForm({
  ventaId,
  detalles,
}: {
  ventaId: string;
  detalles: Detalle[];
}) {
  const [state, formAction, pending] = useActionState<
    ReembolsoParcialState,
    FormData
  >(reembolsarParcialVenta, {});
  const [seleccionados, setSeleccionados] = useState<string[]>([]);

  const totalSeleccionado = detalles
    .filter((detalle) => seleccionados.includes(detalle.id))
    .reduce((suma, detalle) => suma + detalle.subtotal, 0);

  function alternar(id: string) {
    setSeleccionados((actuales) =>
      actuales.includes(id)
        ? actuales.filter((item) => item !== id)
        : [...actuales, id],
    );
  }

  return (
    <form
      action={formAction}
      className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 print:hidden"
    >
      <input type="hidden" name="ventaId" value={ventaId} />
      <input
        type="hidden"
        name="detalleIds"
        value={JSON.stringify(seleccionados)}
      />

      <div className="flex items-center gap-2">
        <RotateCcw className="size-4 text-amber-800" aria-hidden="true" />
        <h2 className="text-sm font-extrabold text-amber-950">
          Reembolso parcial
        </h2>
      </div>
      <p className="mt-1 text-[11px] font-semibold text-amber-900/70">
        Selecciona las líneas que quieres devolver. Puedes devolver solo el
        servicio, solo un producto o una combinación.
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

      <ul className="mt-3 space-y-2">
        {detalles.map((detalle) => {
          const activo = seleccionados.includes(detalle.id);

          return (
            <li key={detalle.id}>
              <label
                className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-2.5 transition ${
                  activo
                    ? "border-amber-400 bg-white"
                    : "border-amber-200 bg-white/60 hover:bg-white"
                }`}
              >
                <span className="flex min-w-0 items-start gap-2">
                  <input
                    type="checkbox"
                    checked={activo}
                    onChange={() => alternar(detalle.id)}
                    className="mt-0.5 size-3.5 rounded border-marino/20"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold">
                      {detalle.descripcion}
                    </span>
                    <span className="text-[10px] font-semibold text-marino/50">
                      {detalle.tipo === "PRODUCTO" ? "Producto" : "Servicio"} ·{" "}
                      {detalle.cantidad} ×{" "}
                      {formatCurrency(detalle.subtotal / detalle.cantidad)}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-xs font-extrabold">
                  {formatCurrency(detalle.subtotal)}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-[10px] font-extrabold text-amber-900/70">
            Motivo *
          </span>
          <input
            name="motivo"
            required
            minLength={3}
            maxLength={250}
            placeholder="Ej. devolución de producto"
            className={`mt-1 ${inputClass}`}
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-extrabold text-amber-900/70">
            Método del reembolso
          </span>
          <select name="metodo" className={`mt-1 ${inputClass}`}>
            <option value="EFECTIVO">Efectivo</option>
            <option value="TARJETA">Tarjeta</option>
            <option value="TRANSFERENCIA">Transferencia</option>
          </select>
        </label>
      </div>

      <label className="mt-3 flex items-start gap-2 text-[10px] font-semibold text-amber-900/75">
        <input
          type="checkbox"
          name="confirmo"
          className="mt-0.5 size-3.5 rounded border-marino/20"
        />
        Confirmo que ya realicé el reembolso al cliente.
      </label>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-amber-950">
          Seleccionado: {formatCurrency(totalSeleccionado)}
        </p>
        <button
          type="submit"
          disabled={
            pending || seleccionados.length === 0 || Boolean(state.success)
          }
          className="inline-flex items-center gap-2 rounded-full bg-amber-700 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-amber-800 disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RotateCcw className="size-3.5" aria-hidden="true" />
          )}
          Reembolsar seleccionados
        </button>
      </div>
    </form>
  );
}
