"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";

export type ReembolsoParcialState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  ventaId: z.string().min(1),
  motivo: z.string().trim().min(3, "Escribe el motivo").max(250),
  metodo: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]),
  detalleIds: z.array(z.string().min(1)).min(1, "Selecciona al menos una línea"),
});

export async function reembolsarParcialVenta(
  _prevState: ReembolsoParcialState,
  formData: FormData,
): Promise<ReembolsoParcialState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  let detalleIds: unknown;

  try {
    detalleIds = JSON.parse(String(formData.get("detalleIds") ?? "[]"));
  } catch {
    return { error: "No pudimos leer las líneas seleccionadas." };
  }

  const parsed = schema.safeParse({
    ventaId: formData.get("ventaId"),
    motivo: formData.get("motivo"),
    metodo: formData.get("metodo"),
    detalleIds,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos del reembolso.",
    };
  }

  if (formData.get("confirmo") !== "on") {
    return {
      error: "Confirma que ya realizaste el reembolso al cliente.",
    };
  }

  const venta = await prisma.venta.findUnique({
    where: { id: parsed.data.ventaId },
    include: {
      detalles: true,
      cita: { select: { id: true } },
    },
  });

  if (!venta) return { error: "La venta no existe." };
  if (venta.estado !== "PAGADA") {
    return { error: "Solo se pueden reembolsar ventas pagadas." };
  }

  const seleccionados = venta.detalles.filter((detalle) =>
    parsed.data.detalleIds.includes(detalle.id),
  );

  if (seleccionados.length === 0) {
    return { error: "Selecciona al menos una línea de la venta." };
  }

  const restantes = venta.detalles.filter(
    (detalle) => !parsed.data.detalleIds.includes(detalle.id),
  );
  const subtotalNuevo = restantes.reduce(
    (suma, detalle) => suma + detalle.subtotal.toNumber(),
    0,
  );
  const descuentoNuevo = Math.min(
    venta.descuento.toNumber(),
    subtotalNuevo,
  );
  const totalNuevo = subtotalNuevo - descuentoNuevo;
  const montoReembolso = venta.total.toNumber() - totalNuevo;

  if (montoReembolso <= 0) {
    return {
      error: "El monto seleccionado no genera un reembolso válido.",
    };
  }

  const hayServiciosRestantes = restantes.some(
    (detalle) => detalle.tipo !== "PRODUCTO",
  );

  try {
    await prisma.$transaction(async (tx) => {
      for (const detalle of seleccionados) {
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
            motivo: `Reembolso parcial ${venta.folio}`,
            referencia: venta.folio,
          },
        });
      }

      await tx.ventaDetalle.deleteMany({
        where: { id: { in: parsed.data.detalleIds } },
      });

      await tx.notaCredito.create({
        data: {
          ventaId: venta.id,
          usuarioId: user.id,
          citaId: venta.citaId,
          monto: montoReembolso,
          motivo: parsed.data.motivo,
          metodo: parsed.data.metodo,
          tipo: restantes.length > 0 ? "PARCIAL" : "TOTAL",
          estado: "APLICADA",
          aplicadaEn: new Date(),
        },
      });

      await tx.venta.update({
        where: { id: venta.id },
        data: {
          subtotal: subtotalNuevo,
          descuento: descuentoNuevo,
          total: totalNuevo,
          estado: restantes.length > 0 ? "PAGADA" : "REEMBOLSADA",
          citaId: hayServiciosRestantes ? venta.citaId : null,
          notas: `${venta.notas ?? ""} · Reembolso parcial: ${
            parsed.data.motivo
          }`.trim(),
        },
      });

      if (!hayServiciosRestantes && venta.citaId) {
        await tx.cita.update({
          where: { id: venta.citaId },
          data: {
            estado: "CANCELADA",
            motivoCancelacion: `Reembolso parcial: ${parsed.data.motivo}`,
          },
        });
      }
    });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "venta_reembolso_parcial",
      entidad: "Venta",
      entidadId: venta.id,
      detalle: {
        folio: venta.folio,
        monto: montoReembolso,
        detalleIds: parsed.data.detalleIds,
        motivo: parsed.data.motivo,
        metodo: parsed.data.metodo,
      },
    });

    revalidatePath(`/admin/pos/ticket/${venta.id}`);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/inventario");
    revalidatePath("/admin/reportes");
    revalidatePath("/admin/agenda");

    return {
      success: `Reembolso parcial de $${montoReembolso.toFixed(
        2,
      )} registrado.`,
    };
  } catch (error) {
    console.error("[reembolso parcial] Error:", error);
    return { error: "No se pudo registrar el reembolso parcial." };
  }
}
