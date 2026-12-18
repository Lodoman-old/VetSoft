"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { BarcodeScanInput } from "@/components/admin/barcode-scan-input";
import { formatCurrency } from "@/lib/format";
import { ajustarStock, type AjusteState } from "./actions";

type ProductoInventario = {
  id: string;
  nombre: string;
  sku: string;
  codigoBarras: string | null;
  stock: number;
  stockMinimo: number;
  costo: number;
  unidad: string;
  esInsumo: boolean;
};

type Movimiento = {
  id: string;
  tipo: string;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  motivo: string | null;
  createdAt: string;
  producto: string;
  usuario: string | null;
};

const TIPO_LABEL: Record<string, string> = {
  ENTRADA: "Entrada",
  SALIDA: "Salida",
  AJUSTE: "Ajuste",
  VENTA: "Venta",
  CONSUMO_INTERNO: "Consumo interno",
  DEVOLUCION: "Devolución",
};

const TIPO_CLASE: Record<string, string> = {
  ENTRADA: "bg-emerald-50 text-emerald-700",
  SALIDA: "bg-rojo-50 text-rojo-700",
  AJUSTE: "bg-cielo text-marino",
  VENTA: "bg-marino text-white",
  CONSUMO_INTERNO: "bg-crema text-[#a8541a]",
  DEVOLUCION: "bg-amber-100 text-amber-800",
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function InventarioCliente({
  productos,
  movimientos,
}: {
  productos: ProductoInventario[];
  movimientos: Movimiento[];
}) {
  const [state, formAction, pending] = useActionState<AjusteState, FormData>(
    ajustarStock,
    {},
  );
  const [productoId, setProductoId] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const productoSeleccionado = productos.find(
    (producto) => producto.id === productoId,
  );

  const filtrados = busqueda
    ? productos.filter((producto) =>
        [producto.nombre, producto.sku, producto.codigoBarras]
          .filter(Boolean)
          .some((valor) =>
            valor!.toLowerCase().includes(busqueda.toLowerCase()),
          ),
      )
    : productos;

  const stockBajo = productos.filter(
    (producto) => producto.stock <= producto.stockMinimo,
  );
  const valorInventario = productos.reduce(
    (total, producto) => total + producto.stock * producto.costo,
    0,
  );

  function escanear(codigo: string) {
    const encontrado = productos.find(
      (producto) =>
        producto.codigoBarras === codigo ||
        producto.sku.toLowerCase() === codigo.toLowerCase(),
    );

    if (encontrado) {
      setProductoId(encontrado.id);
      setBusqueda(codigo);
    } else {
      setBusqueda(codigo);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-marino/8 bg-white p-4">
          <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            Valor del inventario
          </p>
          <p className="mt-1 text-2xl font-extrabold">
            {formatCurrency(valorInventario)}
          </p>
          <p className="text-[11px] font-semibold text-marino/65">
            {productos.length} SKUs activos
          </p>
        </div>
        <div className="rounded-2xl border border-marino/8 bg-white p-4">
          <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            Stock bajo
          </p>
          <p className="mt-1 text-2xl font-extrabold text-rojo-600">
            {stockBajo.length}
          </p>
          <p className="text-[11px] font-semibold text-marino/65">
            Productos en o bajo el mínimo
          </p>
        </div>
        <div className="rounded-2xl border border-marino/8 bg-white p-4">
          <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            Insumos internos
          </p>
          <p className="mt-1 text-2xl font-extrabold">
            {productos.filter((producto) => producto.esInsumo).length}
          </p>
          <p className="text-[11px] font-semibold text-marino/65">
            No se venden en tienda
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-extrabold">Ajustar inventario</h2>
          <p className="text-xs font-semibold text-marino/65">
            Usa el lector USB/Bluetooth o selecciona el producto manualmente.
          </p>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1fr]">
          <BarcodeScanInput onScan={escanear} />
          <select
            value={productoId}
            onChange={(event) => setProductoId(event.target.value)}
            className={inputClass}
            aria-label="Producto"
          >
            <option value="">Selecciona un producto...</option>
            {productos.map((producto) => (
              <option key={producto.id} value={producto.id}>
                {producto.nombre} · {producto.stock} {producto.unidad}
              </option>
            ))}
          </select>
        </div>

        {productoSeleccionado && (
          <p className="mt-2 text-xs font-bold text-marino/60">
            Seleccionado: {productoSeleccionado.nombre} · stock actual{" "}
            {productoSeleccionado.stock} {productoSeleccionado.unidad}
          </p>
        )}

        <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-[1fr_120px_1fr_auto] sm:items-end">
          <input type="hidden" name="productoId" value={productoId} />

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
              Movimiento
            </span>
            <select name="tipo" className={`mt-1 ${inputClass}`} defaultValue="ENTRADA">
              <option value="ENTRADA">Entrada</option>
              <option value="SALIDA">Salida</option>
              <option value="AJUSTE">Ajuste (stock final)</option>
              <option value="CONSUMO_INTERNO">Consumo interno</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
              Cantidad
            </span>
            <input
              name="cantidad"
              type="number"
              min="1"
              step="1"
              required
              className={`mt-1 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
              Motivo
            </span>
            <input
              name="motivo"
              maxLength={200}
              placeholder="Compra, merma, conteo..."
              className={`mt-1 ${inputClass}`}
            />
          </label>

          <button
            type="submit"
            disabled={pending || !productoId}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowDownToLine className="size-4" aria-hidden="true" />
            )}
            Aplicar
          </button>
        </form>

        {state.error && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {state.success}
          </p>
        )}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="overflow-hidden rounded-2xl border border-marino/8 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-marino/8 p-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-extrabold">Existencias</h2>
            <input
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Filtrar productos..."
              className="w-full rounded-lg border border-marino/10 px-3 py-2 text-xs font-semibold outline-none focus:border-rojo sm:w-56"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-arena text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Producto</th>
                  <th className="px-4 py-2.5">Stock</th>
                  <th className="px-4 py-2.5">Mínimo</th>
                  <th className="px-4 py-2.5">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-marino/5">
                {filtrados.map((producto) => {
                  const bajo = producto.stock <= producto.stockMinimo;

                  return (
                    <tr key={producto.id}>
                      <td className="px-4 py-2.5">
                        <p className="text-xs font-extrabold">{producto.nombre}</p>
                        <p className="text-[10px] font-semibold text-marino/65">
                          {producto.sku}
                          {producto.esInsumo ? " · Insumo" : ""}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            bajo
                              ? "bg-rojo-50 text-rojo-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {producto.stock} {producto.unidad}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs font-semibold text-marino/60">
                        {producto.stockMinimo}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-bold">
                        {formatCurrency(producto.stock * producto.costo)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-extrabold">Movimientos recientes</h2>
          <ul className="mt-3 space-y-2">
            {movimientos.length === 0 && (
              <li className="rounded-xl bg-arena px-3 py-4 text-xs font-semibold text-marino/65">
                Todavía no hay movimientos registrados.
              </li>
            )}
            {movimientos.map((movimiento) => (
              <li
                key={movimiento.id}
                className="rounded-xl border border-marino/8 px-3 py-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold">
                      {movimiento.producto}
                    </p>
                    <p className="text-[10px] font-semibold text-marino/65">
                      {movimiento.stockAnterior} → {movimiento.stockNuevo} ·{" "}
                      {movimiento.motivo ?? TIPO_LABEL[movimiento.tipo]}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                      TIPO_CLASE[movimiento.tipo] ?? "bg-arena text-marino/60"
                    }`}
                  >
                    {TIPO_LABEL[movimiento.tipo] ?? movimiento.tipo}
                  </span>
                </div>
                <p className="mt-1 text-[9px] font-semibold text-marino/60">
                  {movimiento.usuario ? `${movimiento.usuario} · ` : ""}
                  {new Date(movimiento.createdAt).toLocaleString("es-MX", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
