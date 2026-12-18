"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Pencil, Search } from "lucide-react";
import { BarcodeScanInput } from "@/components/admin/barcode-scan-input";
import { BotonEliminar } from "@/components/admin/boton-eliminar";
import { formatCurrency } from "@/lib/format";
import { eliminarProducto } from "./actions";

export type ProductoAdmin = {
  id: string;
  nombre: string;
  sku: string;
  codigoBarras: string | null;
  categoria: string | null;
  precioVenta: number;
  precioComparativo: number | null;
  costo: number;
  stock: number;
  stockMinimo: number;
  unidad: string;
  esInsumo: boolean;
  activo: boolean;
};

export function ProductosTabla({ productos }: { productos: ProductoAdmin[] }) {
  const [busqueda, setBusqueda] = useState("");

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return productos;

    return productos.filter((producto) =>
      [producto.nombre, producto.sku, producto.codigoBarras, producto.categoria]
        .filter(Boolean)
        .some((valor) => valor!.toLowerCase().includes(termino)),
    );
  }, [productos, busqueda]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_360px]">
        <label className="relative block">
          <span className="sr-only">Buscar producto</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-marino/60"
            aria-hidden="true"
          />
          <input
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Buscar por nombre, SKU, código o categoría..."
            className="w-full rounded-xl border border-marino/10 bg-white py-2.5 pr-3 pl-10 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
          />
        </label>

        <BarcodeScanInput onScan={(codigo) => setBusqueda(codigo)} />
      </div>

      <p className="text-xs font-bold text-marino/65">
        {filtrados.length} de {productos.length} productos
      </p>

      <div className="overflow-x-auto rounded-2xl border border-marino/8 bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-marino/8 bg-arena text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            <tr>
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3">Categoría</th>
              <th className="px-4 py-3">Precio</th>
              <th className="px-4 py-3">Costo</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-marino/5">
            {filtrados.map((producto) => {
              const bajo =
                producto.stock <= producto.stockMinimo && !producto.esInsumo;

              return (
                <tr key={producto.id} className="hover:bg-arena/60">
                  <td className="px-4 py-3">
                    <p className="font-extrabold">{producto.nombre}</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-marino/65">
                      {producto.sku}
                      {producto.codigoBarras
                        ? ` · ${producto.codigoBarras}`
                        : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-marino/65">
                    {producto.categoria ?? "General"}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-extrabold">
                      {formatCurrency(producto.precioVenta)}
                    </p>
                    {producto.precioComparativo && (
                      <p className="text-[10px] font-semibold text-marino/60 line-through">
                        {formatCurrency(producto.precioComparativo)}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-marino/65">
                    {formatCurrency(producto.costo)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        producto.stock <= 0
                          ? "bg-rojo-50 text-rojo-700"
                          : bajo
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {producto.stock} {producto.unidad}
                    </span>
                    <p className="mt-1 text-[10px] font-semibold text-marino/60">
                      Mín. {producto.stockMinimo}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <span
                        className={`w-fit rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          producto.activo
                            ? "bg-cielo text-marino"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {producto.activo ? "Activo" : "Inactivo"}
                      </span>
                      {producto.esInsumo && (
                        <span className="w-fit rounded-full bg-crema px-2 py-0.5 text-[10px] font-extrabold text-[#a8541a]">
                          Insumo
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/admin/productos/${producto.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[11px] font-extrabold text-marino/65 transition hover:bg-cielo-100 hover:text-marino"
                      >
                        <Pencil className="size-3" aria-hidden="true" />
                        Editar
                      </Link>
                      {producto.activo && (
                        <BotonEliminar
                          id={producto.id}
                          nombre={producto.nombre}
                          action={eliminarProducto}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filtrados.length === 0 && (
          <p className="px-4 py-10 text-center text-sm font-semibold text-marino/65">
            No hay productos que coincidan con la búsqueda.
          </p>
        )}
      </div>
    </div>
  );
}
