"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Save } from "lucide-react";
import {
  guardarProducto,
  type ProductoFormState,
} from "./actions";

type Categoria = { id: number; nombre: string; activo?: boolean };

type ProductoEditable = {
  id: string;
  sku: string;
  codigoBarras: string | null;
  nombre: string;
  descripcion: string | null;
  categoriaId: number | null;
  precioVenta: number;
  precioComparativo: number | null;
  costo: number;
  stock: number;
  stockMinimo: number;
  unidad: string;
  imagenUrl: string | null;
  esInsumo: boolean;
  activo: boolean;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ProductoForm({
  categorias,
  producto,
}: {
  categorias: Categoria[];
  producto?: ProductoEditable;
}) {
  const [state, formAction, pending] = useActionState<
    ProductoFormState,
    FormData
  >(guardarProducto, {});

  return (
    <form action={formAction} className="space-y-5">
      {producto && <input type="hidden" name="id" value={producto.id} />}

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
        <h2 className="text-base font-extrabold">Datos del producto</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Nombre *
            </span>
            <input
              name="nombre"
              required
              maxLength={160}
              defaultValue={producto?.nombre}
              placeholder="Ej. Alimento premium adulto 10 kg"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">SKU *</span>
            <input
              name="sku"
              required
              maxLength={60}
              defaultValue={producto?.sku}
              placeholder="ALI-001"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Código de barras
            </span>
            <input
              name="codigoBarras"
              maxLength={80}
              defaultValue={producto?.codigoBarras ?? ""}
              placeholder="7501234567890"
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/65">
              Escanéalo con un lector USB/Bluetooth o escríbelo.
            </span>
          </label>

          <div className="block">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="categoriaId"
                className="text-xs font-extrabold text-marino/70"
              >
                Categoría
              </label>
              <Link
                href="/admin/categorias"
                className="text-[10px] font-extrabold text-rojo-600 hover:underline"
              >
                Administrar categorías
              </Link>
            </div>
            <select
              id="categoriaId"
              name="categoriaId"
              defaultValue={producto?.categoriaId ?? ""}
              className={`mt-1.5 ${inputClass}`}
            >
              <option value="">Sin categoría</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nombre}
                  {categoria.activo === false ? " (inactiva)" : ""}
                </option>
              ))}
            </select>
          </div>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Unidad
            </span>
            <input
              name="unidad"
              maxLength={30}
              defaultValue={producto?.unidad ?? "pieza"}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Descripción
            </span>
            <textarea
              name="descripcion"
              rows={2}
              maxLength={2000}
              defaultValue={producto?.descripcion ?? ""}
              placeholder="Descripción breve para la tienda"
              className={`mt-1.5 resize-none ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              URL de imagen
            </span>
            <input
              name="imagenUrl"
              maxLength={500}
              defaultValue={producto?.imagenUrl ?? ""}
              placeholder="/uploads/productos/mi-producto.jpg"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold">Precios e inventario</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Precio de venta *
            </span>
            <input
              name="precioVenta"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={producto?.precioVenta ?? 0}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Precio anterior / comparativo
            </span>
            <input
              name="precioComparativo"
              type="number"
              step="0.01"
              min="0"
              defaultValue={producto?.precioComparativo ?? ""}
              placeholder="Opcional"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Costo *
            </span>
            <input
              name="costo"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={producto?.costo ?? 0}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          {!producto && (
            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Stock inicial
              </span>
              <input
                name="stockInicial"
                type="number"
                min="0"
                step="1"
                defaultValue={0}
                className={`mt-1.5 ${inputClass}`}
              />
            </label>
          )}

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Stock mínimo
            </span>
            <input
              name="stockMinimo"
              type="number"
              min="0"
              step="1"
              defaultValue={producto?.stockMinimo ?? 5}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          {producto && (
            <div className="rounded-xl bg-arena px-3 py-2.5">
              <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                Stock actual
              </p>
              <p className="mt-0.5 text-sm font-extrabold">
                {producto.stock} {producto.unidad}
              </p>
              <Link
                href="/admin/inventario"
                className="text-[10px] font-extrabold text-rojo-600 hover:underline"
              >
                Ajustar desde inventario
              </Link>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2 text-sm font-bold text-marino/70">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="esInsumo"
              defaultChecked={producto?.esInsumo}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Es insumo interno (no se muestra en la tienda)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="activo"
              defaultChecked={producto?.activo ?? true}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Producto activo
          </label>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/admin/productos"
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
          Guardar producto
        </button>
      </div>
    </form>
  );
}
