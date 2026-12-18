import type { Metadata } from "next";
import Link from "next/link";
import { Truck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { InventarioCliente } from "./inventario-cliente";

export const metadata: Metadata = { title: "Inventario" };

export default async function InventarioPage() {
  await requireRole(["ADMIN", "CASHIER"]);

  const [productos, movimientos] = await Promise.all([
    prisma.producto.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: {
        id: true,
        nombre: true,
        sku: true,
        codigoBarras: true,
        stock: true,
        stockMinimo: true,
        costo: true,
        unidad: true,
        esInsumo: true,
      },
    }),
    prisma.movimientoInventario.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        producto: { select: { nombre: true } },
        usuario: { select: { nombre: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Operación
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Inventario
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            Existencias, ajustes y consumo interno con historial auditable.
          </p>
        </div>
        <Link
          href="/admin/inventario/compras"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-4 py-2.5 text-xs font-extrabold text-marino/70 transition hover:bg-cielo-100"
        >
          <Truck className="size-3.5" aria-hidden="true" />
          Compras y proveedores
        </Link>
      </div>

      <InventarioCliente
        productos={productos.map((producto) => ({
          ...producto,
          costo: producto.costo.toNumber(),
        }))}
        movimientos={movimientos.map((movimiento) => ({
          id: movimiento.id,
          tipo: movimiento.tipo,
          cantidad: movimiento.cantidad,
          stockAnterior: movimiento.stockAnterior,
          stockNuevo: movimiento.stockNuevo,
          motivo: movimiento.motivo,
          createdAt: movimiento.createdAt.toISOString(),
          producto: movimiento.producto.nombre,
          usuario: movimiento.usuario?.nombre ?? null,
        }))}
      />
    </div>
  );
}
