"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  PackagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";
import {
  crearOrdenCompra,
  type OrdenCompraState,
} from "./actions";

type Proveedor = { id: string; nombre: string };
type Producto = {
  id: string;
  nombre: string;
  costo: number;
  stock: number;
  unidad: string;
};

type Linea = {
  key: string;
  productoId: string;
  cantidad: number;
  costoUnitario: number;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2 text-xs font-semibold text-marino outline-none transition focus:border-rojo focus:ring-2 focus:ring-rojo/15";

function nuevaLinea(): Linea {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productoId: "",
    cantidad: 1,
    costoUnitario: 0,
  };
}

export function OrdenCompraForm({
  proveedores,
  productos,
}: {
  proveedores: Proveedor[];
  productos: Producto[];
}) {
  const [state, formAction, pending] = useActionState<
    OrdenCompraState,
    FormData
  >(crearOrdenCompra, {});
  const [lineas, setLineas] = useState<Linea[]>([nuevaLinea()]);

  const total = lineas.reduce(
    (suma, linea) => suma + linea.cantidad * linea.costoUnitario,
    0,
  );
  const completo = lineas.every((linea) => linea.productoId);

  function actualizar(
    key: string,
    cambios: Partial<Pick<Linea, "productoId" | "cantidad" | "costoUnitario">>,
  ) {
    setLineas((actuales) =>
      actuales.map((linea) => {
        if (linea.key !== key) return linea;

        if (cambios.productoId) {
          const producto = productos.find(
            (item) => item.id === cambios.productoId,
          );
          return {
            ...linea,
            ...cambios,
            costoUnitario:
              cambios.costoUnitario ?? producto?.costo ?? linea.costoUnitario,
          };
        }

        return { ...linea, ...cambios };
      }),
    );
  }

  function quitar(key: string) {
    setLineas((actuales) => actuales.filter((linea) => linea.key !== key));
  }

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm"
    >
      <h2 className="flex items-center gap-2 text-base font-extrabold">
        <PackagePlus className="size-4 text-rojo" aria-hidden="true" />
        Nueva orden de compra
      </h2>
      <p className="mt-1 text-[11px] font-semibold text-marino/55">
        Todos los productos deben ser del mismo proveedor.
      </p>

      <input
        type="hidden"
        name="items"
        value={JSON.stringify(
          lineas.map((linea) => ({
            productoId: linea.productoId,
            cantidad: linea.cantidad,
            costoUnitario: linea.costoUnitario,
          })),
        )}
      />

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

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Proveedor *
          </span>
          <select name="proveedorId" required className={`mt-1.5 ${inputClass}`}>
            <option value="">Selecciona proveedor...</option>
            {proveedores.map((proveedor) => (
              <option key={proveedor.id} value={proveedor.id}>
                {proveedor.nombre}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-2">
          {lineas.map((linea, indice) => (
            <div
              key={linea.key}
              className="rounded-xl border border-marino/8 bg-arena/50 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-extrabold text-marino/55 uppercase">
                  Producto {indice + 1}
                </p>
                {lineas.length > 1 && (
                  <button
                    type="button"
                    onClick={() => quitar(linea.key)}
                    className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rojo-700"
                  >
                    <Trash2 className="size-3" aria-hidden="true" />
                    Quitar
                  </button>
                )}
              </div>

              <select
                value={linea.productoId}
                onChange={(event) =>
                  actualizar(linea.key, { productoId: event.target.value })
                }
                className={`mt-2 ${inputClass}`}
              >
                <option value="">Selecciona producto...</option>
                {productos.map((producto) => (
                  <option key={producto.id} value={producto.id}>
                    {producto.nombre} · stock {producto.stock}
                  </option>
                ))}
              </select>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[9px] font-extrabold text-marino/55">
                    Cantidad
                  </span>
                  <input
                    type="number"
                    min="1"
                    value={linea.cantidad}
                    onChange={(event) =>
                      actualizar(linea.key, {
                        cantidad: Math.max(
                          1,
                          Number(event.target.value) || 1,
                        ),
                      })
                    }
                    className={`mt-0.5 ${inputClass}`}
                  />
                </label>
                <label className="block">
                  <span className="text-[9px] font-extrabold text-marino/55">
                    Costo unitario
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={linea.costoUnitario}
                    onChange={(event) =>
                      actualizar(linea.key, {
                        costoUnitario: Math.max(
                          0,
                          Number(event.target.value) || 0,
                        ),
                      })
                    }
                    className={`mt-0.5 ${inputClass}`}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLineas((actuales) => [...actuales, nuevaLinea()])}
          className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 bg-white px-3 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
        >
          <Plus className="size-3" aria-hidden="true" />
          Agregar otro producto
        </button>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Notas
          </span>
          <input name="notas" className={`mt-1.5 ${inputClass}`} />
        </label>

        <div className="flex items-center justify-between rounded-xl bg-marino px-3 py-2 text-white">
          <span className="text-[10px] font-extrabold tracking-[0.08em] uppercase">
            Total orden
          </span>
          <span className="text-lg font-extrabold">
            {formatCurrency(total)}
          </span>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending || lineas.length === 0 || !completo}
        className="mt-4 rounded-full bg-rojo px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-rojo-600 disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="mr-2 inline size-3.5 animate-spin" aria-hidden="true" />
        ) : null}
        Crear orden
      </button>

      {proveedores.length === 0 && (
        <p className="mt-2 text-[10px] font-semibold text-amber-700">
          Primero crea un proveedor.
        </p>
      )}
    </form>
  );
}
