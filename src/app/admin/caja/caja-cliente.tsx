"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  LockKeyhole,
  PackageCheck,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { abrirCaja, cerrarCaja, type CajaState } from "./actions";

type Totales = {
  efectivo: number;
  tarjeta: number;
  transferencia: number;
  paquetes: number;
  total: number;
};

type VentaCaja = {
  id: string;
  folio: string;
  total: number;
  fecha: string;
  metodo: string;
  cliente: string | null;
};

type CorteAbierto = {
  id: string;
  fechaApertura: string;
  fondoInicial: number;
  notasApertura: string | null;
  totales: Totales;
  ventas: VentaCaja[];
};

type CorteHistorial = {
  id: string;
  fechaApertura: string;
  fechaCierre: string | null;
  fondoInicial: number;
  totales: Totales;
  efectivoContado: number | null;
  diferencia: number | null;
  notasCierre: string | null;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function CajaCliente({
  abierta,
  historial,
}: {
  abierta: CorteAbierto | null;
  historial: CorteHistorial[];
}) {
  const [abrirState, abrirAction, abriendo] = useActionState<
    CajaState,
    FormData
  >(abrirCaja, {});
  const [cerrarState, cerrarAction, cerrando] = useActionState<
    CajaState,
    FormData
  >(cerrarCaja, {});
  const [contado, setContado] = useState("");

  const esperado = abierta
    ? abierta.fondoInicial + abierta.totales.efectivo
    : 0;
  const diferencia = contado ? Number(contado) - esperado : null;

  return (
    <div className="space-y-5">
      {abrirState.error && (
        <p className="flex items-start gap-2 rounded-2xl border border-rojo/15 bg-rojo-50 px-4 py-3 text-sm font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {abrirState.error}
        </p>
      )}
      {abrirState.success && (
        <p className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {abrirState.success}
        </p>
      )}

      {!abierta ? (
        <form
          action={abrirAction}
          className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <Wallet className="size-5 text-rojo" aria-hidden="true" />
            <h2 className="text-base font-extrabold">Abrir caja</h2>
          </div>
          <p className="mt-1 text-xs font-semibold text-marino/60">
            Cuenta el fondo inicial con el que empiezas el turno.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Fondo inicial *
              </span>
              <input
                name="fondoInicial"
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="0.00"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Notas de apertura
              </span>
              <input
                name="notas"
                maxLength={500}
                placeholder="Ej. cambio, observaciones"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={abriendo}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-rojo px-5 py-2.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:opacity-60"
          >
            {abriendo ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LockKeyhole className="size-4" aria-hidden="true" />
            )}
            Abrir caja
          </button>
        </form>
      ) : (
        <>
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold tracking-[0.12em] text-emerald-800 uppercase">
                  Caja abierta
                </p>
                <p className="mt-1 text-sm font-extrabold text-emerald-950">
                  Fondo inicial ${abierta.fondoInicial.toFixed(2)}
                </p>
                <p className="text-[11px] font-semibold text-emerald-900/70">
                  {abierta.notasApertura ?? "Sin notas de apertura"}
                </p>
              </div>
              <span className="rounded-full bg-emerald-600 px-3 py-1.5 text-[10px] font-extrabold text-white">
                {abierta.ventas.length} ventas
              </span>
            </div>
          </section>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "Efectivo", value: abierta.totales.efectivo, icono: Banknote },
              { label: "Tarjeta", value: abierta.totales.tarjeta, icono: CreditCard },
              { label: "Transferencia", value: abierta.totales.transferencia, icono: Landmark },
              { label: "Paquetes", value: abierta.totales.paquetes, icono: PackageCheck },
              { label: "Total vendido", value: abierta.totales.total, icono: ReceiptText },
            ].map(({ label, value, icono: Icono }) => (
              <div
                key={label}
                className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
              >
                <Icono className="size-4 text-marino/45" aria-hidden="true" />
                <p className="mt-2 text-[10px] font-extrabold tracking-[0.1em] text-marino/55 uppercase">
                  {label}
                </p>
                <p className="mt-1 text-lg font-extrabold">${value.toFixed(2)}</p>
              </div>
            ))}
          </div>

          <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold">Ventas del turno</h2>
            {abierta.ventas.length === 0 ? (
              <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/60">
                Aún no hay ventas ligadas a esta caja.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-marino/10 text-[10px] font-extrabold tracking-[0.08em] text-marino/50 uppercase">
                      <th className="py-2">Folio</th>
                      <th className="py-2">Cliente</th>
                      <th className="py-2">Método</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-marino/5">
                    {abierta.ventas.map((venta) => (
                      <tr key={venta.id}>
                        <td className="py-2 font-mono font-bold">{venta.folio}</td>
                        <td className="py-2 font-semibold text-marino/70">
                          {venta.cliente ?? "Público general"}
                        </td>
                        <td className="py-2 font-semibold text-marino/60">
                          {venta.metodo}
                        </td>
                        <td className="py-2 text-right font-extrabold">
                          ${venta.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <form
            action={cerrarAction}
            className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <LockKeyhole className="size-5 text-rojo" aria-hidden="true" />
              <h2 className="text-base font-extrabold">Cerrar caja</h2>
            </div>
            <p className="mt-1 text-xs font-semibold text-marino/60">
              Efectivo esperado:{" "}
              <strong>
                ${esperado.toFixed(2)}
              </strong>{" "}
              (fondo + efectivo).
            </p>

            {cerrarState.error && (
              <p className="mt-3 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
                {cerrarState.error}
              </p>
            )}
            {cerrarState.success && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                {cerrarState.success}
              </p>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-extrabold text-marino/70">
                  Efectivo contado *
                </span>
                <input
                  name="efectivoContado"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={contado}
                  onChange={(event) => setContado(event.target.value)}
                  placeholder="0.00"
                  className={`mt-1.5 ${inputClass}`}
                />
              </label>

              <label className="block">
                <span className="text-xs font-extrabold text-marino/70">
                  Notas de cierre
                </span>
                <input
                  name="notas"
                  maxLength={500}
                  placeholder="Diferencias, observaciones"
                  className={`mt-1.5 ${inputClass}`}
                />
              </label>
            </div>

            {diferencia !== null && (
              <p
                className={`mt-3 rounded-xl px-3 py-2 text-xs font-bold ${
                  Math.abs(diferencia) < 0.01
                    ? "bg-emerald-50 text-emerald-700"
                    : diferencia > 0
                      ? "bg-amber-50 text-amber-800"
                      : "bg-rojo-50 text-rojo-700"
                }`}
              >
                Diferencia: ${diferencia.toFixed(2)}
                {Math.abs(diferencia) < 0.01
                  ? " · cuadra"
                  : diferencia > 0
                    ? " · sobra efectivo"
                    : " · falta efectivo"}
              </p>
            )}

            <button
              type="submit"
              disabled={cerrando}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-marino px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-marino-800 disabled:opacity-60"
            >
              {cerrando ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LockKeyhole className="size-4" aria-hidden="true" />
              )}
              Cerrar caja
            </button>
          </form>
        </>
      )}

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold">Historial de cortes</h2>
        {historial.length === 0 ? (
          <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/60">
            Todavía no hay cortes cerrados.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-marino/5">
            {historial.map((corte) => (
              <li key={corte.id} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold">
                      {corte.fechaCierre
                        ? new Intl.DateTimeFormat("es-MX", {
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(new Date(corte.fechaCierre))
                        : "Sin cerrar"}
                    </p>
                    <p className="text-[10px] font-semibold text-marino/55">
                      Fondo ${corte.fondoInicial.toFixed(2)} · Efectivo $
                      {corte.totales.efectivo.toFixed(2)} · Total $
                      {corte.totales.total.toFixed(2)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                      corte.diferencia === null ||
                      Math.abs(corte.diferencia) < 0.01
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rojo-50 text-rojo-700"
                    }`}
                  >
                    {corte.diferencia === null
                      ? "Sin arqueo"
                      : `Diferencia $${corte.diferencia.toFixed(2)}`}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
