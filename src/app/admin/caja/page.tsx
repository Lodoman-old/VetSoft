import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { calcularTotalesCaja } from "@/lib/caja-totales";
import { prisma } from "@/lib/prisma";
import { CajaCliente } from "./caja-cliente";

export const metadata: Metadata = { title: "Caja" };

type VentaConPagos = {
  id: string;
  folio: string;
  total: { toNumber: () => number };
  createdAt: Date;
  cliente?: { nombre: string; apellidos: string | null } | null;
  pagos: { metodo: string; monto: { toNumber: () => number } }[];
  notasCredito?: { metodo: string; monto: { toNumber: () => number } }[];
};

function metodoVisible(venta: VentaConPagos): string {
  const metodos = [...new Set(venta.pagos.map((pago) => pago.metodo))];
  if (metodos.length === 0) return "Sin pago";
  return metodos.join(" + ");
}

export default async function CajaPage() {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const [abiertaRaw, historialRaw] = await Promise.all([
    prisma.corteCaja.findFirst({
      where: { usuarioId: user.id, estado: "ABIERTA" },
      orderBy: { fechaApertura: "desc" },
      include: {
        ventas: {
          where: { estado: "PAGADA" },
          orderBy: { fechaVenta: "asc" },
          include: {
            cliente: { select: { nombre: true, apellidos: true } },
            pagos: { select: { metodo: true, monto: true } },
            notasCredito: { select: { metodo: true, monto: true } },
          },
        },
        gastos: {
          where: { activo: true, metodoPago: "EFECTIVO" },
          orderBy: [{ fecha: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            descripcion: true,
            fecha: true,
            monto: true,
          },
        },
      },
    }),
    prisma.corteCaja.findMany({
      where: { usuarioId: user.id, estado: "CERRADA" },
      orderBy: { fechaCierre: "desc" },
      take: 10,
      include: {
        ventas: {
          where: { estado: "PAGADA" },
          include: {
            pagos: { select: { metodo: true, monto: true } },
            notasCredito: { select: { metodo: true, monto: true } },
          },
        },
      },
    }),
  ]);

  const abierta = abiertaRaw
    ? {
        id: abiertaRaw.id,
        fechaApertura: abiertaRaw.fechaApertura.toISOString(),
        fondoInicial: abiertaRaw.fondoInicial.toNumber(),
        notasApertura: abiertaRaw.notasApertura,
        totales: calcularTotalesCaja(abiertaRaw.ventas),
        gastosEfectivo: abiertaRaw.gastos.reduce(
          (suma, gasto) => suma + gasto.monto.toNumber(),
          0,
        ),
        gastos: abiertaRaw.gastos.map((gasto) => ({
          id: gasto.id,
          descripcion: gasto.descripcion,
          fecha: gasto.fecha.toISOString(),
          monto: gasto.monto.toNumber(),
        })),
        ventas: abiertaRaw.ventas.map((venta) => ({
          id: venta.id,
          folio: venta.folio,
          total: venta.total.toNumber(),
          fecha: venta.createdAt.toISOString(),
          metodo: metodoVisible(venta),
          cliente: venta.cliente
            ? `${venta.cliente.nombre} ${venta.cliente.apellidos ?? ""}`.trim()
            : null,
        })),
      }
    : null;

  const historial = historialRaw.map((corte) => ({
    id: corte.id,
    fechaApertura: corte.fechaApertura.toISOString(),
    fechaCierre: corte.fechaCierre?.toISOString() ?? null,
    fondoInicial: corte.fondoInicial.toNumber(),
    totales: calcularTotalesCaja(corte.ventas),
    gastosEfectivo: corte.totalGastosEfectivo.toNumber(),
    efectivoContado: corte.efectivoContado?.toNumber() ?? null,
    diferencia: corte.diferencia?.toNumber() ?? null,
    notasCierre: corte.notasCierre,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Mostrador
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Corte de caja
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/60">
          Abre el turno, revisa las ventas y cierra con el efectivo contado.
        </p>
      </div>

      <CajaCliente abierta={abierta} historial={historial} />
    </div>
  );
}
