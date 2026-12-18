"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";

export type ReembolsoState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  ventaId: z.string().min(1),
  motivo: z.string().trim().min(3, "Escribe el motivo").max(250),
  metodo: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]),
});

export async function registrarReembolso(
  _prevState: ReembolsoState,
  formData: FormData,
): Promise<ReembolsoState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const parsed = schema.safeParse({
    ventaId: formData.get("ventaId"),
    motivo: formData.get("motivo"),
    metodo: formData.get("metodo"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Revisa los datos.",
    };
  }

  const venta = await prisma.venta.findUnique({
    where: { id: parsed.data.ventaId },
    include: {
      detalles: true,
      notasCredito: true,
      cita: { select: { id: true } },
    },
  });

  if (!venta) return { error: "La venta no existe." };
  if (venta.estado !== "PAGADA") {
    return { error: "Solo se pueden reembolsar ventas pagadas." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.notaCredito.create({
        data: {
          ventaId: venta.id,
          usuarioId: user.id,
          citaId: venta.citaId,
          monto: venta.total,
          motivo: parsed.data.motivo,
          metodo: parsed.data.metodo,
          tipo: "TOTAL",
          estado: "APLICADA",
          aplicadaEn: new Date(),
        },
      });

      await tx.venta.update({
        where: { id: venta.id },
        data: { estado: "REEMBOLSADA" },
      });

      for (const detalle of venta.detalles) {
        if (!detalle.productoId) continue;

        const producto = await tx.producto.findUnique({
          where: { id: detalle.productoId },
          select: { stock: true, costo: true },
        });

        if (!producto) continue;

        const stockNuevo = producto.stock + detalle.cantidad;

        await tx.producto.update({
          where: { id: detalle.productoId },
          data: { stock: stockNuevo },
        });

        await tx.movimientoInventario.create({
          data: {
            productoId: detalle.productoId,
            usuarioId: user.id,
            tipo: "DEVOLUCION",
            cantidad: detalle.cantidad,
            stockAnterior: producto.stock,
            stockNuevo,
            costoUnitario: producto.costo,
            motivo: `Reembolso ${venta.folio}`,
            referencia: venta.folio,
          },
        });
      }

      if (venta.citaId) {
        await tx.cita.update({
          where: { id: venta.citaId },
          data: {
            estado: "CANCELADA",
            motivoCancelacion: "Reembolso de venta",
          },
        });
      }
    });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "venta_reembolsar",
      entidad: "Venta",
      entidadId: venta.id,
      detalle: {
        folio: venta.folio,
        monto: venta.total.toNumber(),
        motivo: parsed.data.motivo,
        metodo: parsed.data.metodo,
      },
    });

    revalidatePath(`/admin/pos/ticket/${venta.id}`);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/inventario");
    revalidatePath("/admin/reportes");
    revalidatePath("/admin/agenda");

    return { success: "Reembolso registrado y stock restaurado." };
  } catch (error) {
    console.error("[reembolso] Error:", error);
    return { error: "No se pudo registrar el reembolso." };
  }
}
