"use client";

import { useMemo, useState } from "react";
import {
  Bone,
  Droplets,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import { formatCurrency } from "@/lib/format";

export type ProductoDTO = {
  id: string;
  nombre: string;
  descripcion: string | null;
  precioVenta: number;
  precioComparativo: number | null;
  stock: number;
  stockMinimo: number;
  categoria: string;
  categoriaSlug: string;
};

type CategoriaDTO = {
  id: number;
  nombre: string;
  slug: string;
};

const iconos: Record<string, LucideIcon> = {
  alimentos: Bone,
  juguetes: Sparkles,
  accesorios: Package,
  higiene: Droplets,
  general: ShoppingBag,
};

const fondos: Record<string, string> = {
  alimentos: "bg-crema text-rojo",
  juguetes: "bg-cielo text-marino",
  accesorios: "bg-[#fdf0e6] text-[#a8541a]",
  higiene: "bg-[#eaf7f1] text-[#0b6b48]",
  general: "bg-arena text-marino",
};

export function Catalogo({
  productos,
  categorias,
  categoriaInicial,
}: {
  productos: ProductoDTO[];
  categorias: CategoriaDTO[];
  categoriaInicial: string;
}) {
  const [categoria, setCategoria] = useState(categoriaInicial);
  const [busqueda, setBusqueda] = useState("");
  const { addProducto } = useCart();

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return productos.filter((producto) => {
      const coincideCategoria =
        categoria === "todos" || producto.categoriaSlug === categoria;
      const coincideBusqueda =
        termino.length === 0 ||
        producto.nombre.toLowerCase().includes(termino) ||
        producto.categoria.toLowerCase().includes(termino);

      return coincideCategoria && coincideBusqueda;
    });
  }, [productos, categoria, busqueda]);

  const filtros = [
    { slug: "todos", nombre: "Todos" },
    ...categorias.map((item) => ({ slug: item.slug, nombre: item.nombre })),
  ];

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {filtros.map((filtro) => {
            const activo = categoria === filtro.slug;

            return (
              <button
                key={filtro.slug}
                type="button"
                onClick={() => setCategoria(filtro.slug)}
                className={`rounded-full px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
                  activo
                    ? "bg-marino text-white shadow-card"
                    : "border border-marino/10 bg-white text-marino/70 hover:border-cielo-300 hover:bg-cielo-100"
                }`}
              >
                {filtro.nombre}
              </button>
            );
          })}
        </div>

        <label className="relative block w-full lg:max-w-xs">
          <span className="sr-only">Buscar productos</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-marino/60"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Buscar alimento, juguete..."
            className="w-full rounded-full border border-marino/10 bg-white py-3 pr-4 pl-11 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
          />
        </label>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <p className="text-xs font-bold text-marino/60">
          {filtrados.length}{" "}
          {filtrados.length === 1 ? "producto" : "productos"}
        </p>
        {(categoria !== "todos" || busqueda.length > 0) && (
          <button
            type="button"
            onClick={() => {
              setCategoria("todos");
              setBusqueda("");
            }}
            className="text-xs font-extrabold text-rojo-600 underline-offset-4 hover:underline"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {filtrados.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-marino/15 bg-arena px-6 py-16 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-white text-marino/65">
            <ShoppingBag className="size-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold">No encontramos productos</h2>
          <p className="mt-1 max-w-sm text-sm font-semibold text-marino/60">
            Prueba con otra categoría o revisa el término de búsqueda.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {filtrados.map((producto) => {
            const Icono = iconos[producto.categoriaSlug] ?? Package;
            const fondo = fondos[producto.categoriaSlug] ?? fondos.general;
            const agotado = producto.stock <= 0;
            const ultimasPiezas =
              producto.stock > 0 && producto.stock <= producto.stockMinimo + 2;

            return (
              <article
                key={producto.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-marino/8 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-cielo-300 hover:shadow-card"
              >
                <div
                  className={`relative flex aspect-[4/3] items-center justify-center rounded-2xl ${fondo}`}
                >
                  <Icono
                    className="size-14 transition group-hover:scale-105 sm:size-16"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  {agotado ? (
                    <span className="absolute top-2 left-2 rounded-full bg-marino px-2.5 py-1 text-[10px] font-extrabold text-white">
                      Agotado
                    </span>
                  ) : ultimasPiezas ? (
                    <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold text-rojo-600">
                      Quedan {producto.stock}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col px-1 pt-4 pb-1">
                  <p className="text-[10px] font-extrabold tracking-[0.14em] text-marino/65 uppercase">
                    {producto.categoria}
                  </p>
                  <h2 className="mt-1 line-clamp-2 text-sm leading-5 font-extrabold">
                    {producto.nombre}
                  </h2>
                  {producto.descripcion && (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 font-semibold text-marino/60">
                      {producto.descripcion}
                    </p>
                  )}

                  <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                    <div>
                      <p className="text-base font-extrabold sm:text-lg">
                        {formatCurrency(producto.precioVenta)}
                      </p>
                      {producto.precioComparativo &&
                        producto.precioComparativo > producto.precioVenta && (
                          <p className="text-[11px] font-semibold text-marino/60 line-through">
                            {formatCurrency(producto.precioComparativo)}
                          </p>
                        )}
                    </div>

                    <button
                      type="button"
                      disabled={agotado}
                      onClick={() =>
                        addProducto({
                          id: producto.id,
                          nombre: producto.nombre,
                          precio: producto.precioVenta,
                          stock: producto.stock,
                          categoria: producto.categoria,
                        })
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rojo px-3 py-2 text-[11px] font-extrabold text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-marino/20 disabled:shadow-none sm:px-3.5 sm:text-xs"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Agregar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
