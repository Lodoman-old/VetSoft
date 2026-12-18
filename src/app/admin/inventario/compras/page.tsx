import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  ReceiptText,
  Truck,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { formatCurrency, formatDateShort } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  cancelarOrdenCompra,
  crearProveedor,
  recibirOrdenCompra,
} from "./actions";
import { OrdenCompraForm } from "./orden-form";

export const metadata: Metadata = { title: "Compras y proveedores" };

const ESTADO_LABEL: Record<string, string> = {
  BORRADOR: "Borrador",
  PEDIDA: "Pedida",
  RECIBIDA: "Recibida",
  CANCELADA: "Cancelada",
};

const ESTADO_CLASE: Record<string, string> = {
  BORRADOR: "bg-arena text-marino/60",
  PEDIDA: "bg-amber-100 text-amber-800",
  RECIBIDA: "bg-emerald-50 text-emerald-700",
  CANCELADA: "bg-gray-100 text-gray-500",
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export default async function ComprasPage() {
  await requireRole(["ADMIN", "CASHIER"]);

  const [proveedores, productos, ordenes] = await Promise.all([
    prisma.proveedor.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
    }),
    prisma.producto.findMany({
      where: { activo: true, esInsumo: false },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, costo: true, stock: true, unidad: true },
    }),
    prisma.ordenCompra.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        proveedor: { select: { nombre: true } },
        detalles: {
          include: {
            producto: { select: { nombre: true, unidad: true } },
          },
        },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link
        href="/admin/inventario"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-marino"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a inventario
      </Link>

      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Inventario
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Compras y proveedores
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/60">
          Registra proveedores, órdenes de compra y entradas de mercancía.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <form
          action={crearProveedor}
          className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <Building2 className="size-4 text-rojo" aria-hidden="true" />
            Nuevo proveedor
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-extrabold text-marino/70">
                Nombre *
              </span>
              <input name="nombre" required className={`mt-1.5 ${inputClass}`} />
            </label>
            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Contacto
              </span>
              <input name="contacto" className={`mt-1.5 ${inputClass}`} />
            </label>
            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Teléfono
              </span>
              <input name="telefono" className={`mt-1.5 ${inputClass}`} />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-extrabold text-marino/70">
                Correo
              </span>
              <input name="email" type="email" className={`mt-1.5 ${inputClass}`} />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-extrabold text-marino/70">
                Notas
              </span>
              <input name="notas" className={`mt-1.5 ${inputClass}`} />
            </label>
          </div>
          <button
            type="submit"
            className="mt-4 rounded-full bg-marino px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800"
          >
            Guardar proveedor
          </button>
        </form>

        <OrdenCompraForm
          proveedores={proveedores.map((proveedor) => ({
            id: proveedor.id,
            nombre: proveedor.nombre,
          }))}
          productos={productos.map((producto) => ({
            id: producto.id,
            nombre: producto.nombre,
            costo: producto.costo.toNumber(),
            stock: producto.stock,
            unidad: producto.unidad,
          }))}
        />
      </div>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-extrabold">
          <Truck className="size-4 text-marino/55" aria-hidden="true" />
          Órdenes recientes
        </h2>

        {ordenes.length === 0 ? (
          <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/60">
            Aún no hay órdenes de compra.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-marino/5">
            {ordenes.map((orden) => (
              <li key={orden.id} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-xs font-extrabold">
                        {orden.folio}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          ESTADO_CLASE[orden.estado] ?? "bg-arena"
                        }`}
                      >
                        {ESTADO_LABEL[orden.estado] ?? orden.estado}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold">
                      {orden.proveedor.nombre} ·{" "}
                      {formatCurrency(orden.total.toNumber())}
                    </p>
                    <p className="text-[10px] font-semibold text-marino/55">
                      {orden.detalles
                        .map(
                          (detalle) =>
                            `${detalle.cantidad} ${detalle.producto.unidad} de ${detalle.producto.nombre}`,
                        )
                        .join(" · ")}
                    </p>
                    <p className="text-[9px] font-semibold text-marino/40">
                      Pedida{" "}
                      {formatDateShort(
                        orden.fechaPedido,
                        "America/Mexico_City",
                      )}
                      {orden.fechaRecepcion
                        ? ` · recibida ${formatDateShort(
                            orden.fechaRecepcion,
                            "America/Mexico_City",
                          )}`
                        : ""}
                    </p>
                  </div>

                  {(orden.estado === "BORRADOR" ||
                    orden.estado === "PEDIDA") && (
                    <div className="flex gap-2">
                      <form action={recibirOrdenCompra}>
                        <input type="hidden" name="id" value={orden.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-emerald-700"
                        >
                          <ReceiptText className="size-3" aria-hidden="true" />
                          Recibir
                        </button>
                      </form>
                      <form action={cancelarOrdenCompra}>
                        <input type="hidden" name="id" value={orden.id} />
                        <button
                          type="submit"
                          className="rounded-full border border-rojo/15 px-3 py-1.5 text-[10px] font-extrabold text-rojo-700 transition hover:bg-rojo-50"
                        >
                          Cancelar
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
