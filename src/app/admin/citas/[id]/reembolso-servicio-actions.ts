"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";

export type ReembolsoServicioState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  citaId: z.string().min(1),
  motivo: z.string().trim().min(3, "Escribe el motivo").max(250),
  metodo: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]),
});

export async function reembolsarServicioCita(
  _prevState: ReembolsoServicioState,
  formData: FormData,
): Promise<ReembolsoServicioState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const parsed = schema.safeParse({
    citaId: formData.get("citaId"),
    motivo: formData.get("motivo"),
    metodo: formData.get("metodo"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Revisa los datos.",
    };
  }

  if (formData.get("confirmo") !== "on") {
    return {
      error:
        "Confirma que ya realizaste el reembolso del servicio al cliente.",
    };
  }

  const cita = await prisma.cita.findUnique({
    where: { id: parsed.data.citaId },
    include: {
      servicios: true,
      venta: {
        include: {
          detalles: true,
          notasCredito: true,
        },
      },
    },
  });

  if (!cita) return { error: "La cita no existe." };
  if (!cita.venta) {
    return { error: "La cita no tiene una venta pagada asociada." };
  }
  if (cita.venta.estado !== "PAGADA") {
    return { error: "La venta ya no está pagada." };
  }
  if (cita.venta.notasCredito.length > 0) {
    return { error: "Esta venta ya tiene una nota de crédito." };
  }
  if (cita.estado === "CANCELADA" || cita.estado === "NO_ASISTIO") {
    return { error: "La cita ya está cancelada." };
  }

  const detallesServicio = cita.venta.detalles.filter(
    (detalle) => detalle.tipo !== "PRODUCTO",
  );
  const detallesProducto = cita.venta.detalles.filter(
    (detalle) => detalle.tipo === "PRODUCTO",
  );

  if (detallesServicio.length === 0) {
    return {
      error:
        "La venta no tiene líneas de servicio para reembolsar. Usa el reembolso total desde el ticket.",
    };
  }

  const subtotalProductos = detallesProducto.reduce(
    (suma, detalle) => suma + detalle.subtotal.toNumber(),
    0,
  );
  const descuento = Math.min(
    cita.venta.descuento.toNumber(),
    subtotalProductos,
  );
  const totalNuevo = subtotalProductos - descuento;
  const montoReembolso = cita.venta.total.toNumber() - totalNuevo;

  if (montoReembolso <= 0) {
    return {
      error:
        "No hay un monto de servicio por reembolsar. Revisa la venta.",
    };
  }

  const parcial = detallesProducto.length > 0;
  const motivo = `Servicio cancelado: ${parsed.data.motivo}`;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.ventaDetalle.deleteMany({
        where: {
          ventaId: cita.venta!.id,
          tipo: { in: ["SERVICIO", "EXTRA", "PAQUETE"] },
        },
      });

      await tx.notaCredito.create({
        data: {
          ventaId: cita.venta!.id,
          usuarioId: user.id,
          citaId: cita.id,
          monto: montoReembolso,
          motivo,
          metodo: parsed.data.metodo,
          tipo: parcial ? "PARCIAL" : "TOTAL",
          estado: "APLICADA",
          aplicadaEn: new Date(),
        },
      });

      await tx.venta.update({
        where: { id: cita.venta!.id },
        data: {
          citaId: null,
          subtotal: subtotalProductos,
          descuento,
          total: totalNuevo,
          estado: parcial ? "PAGADA" : "REEMBOLSADA",
          notas: `${cita.venta!.notas ?? ""} · ${
            parcial
              ? "Servicio cancelado; reembolso parcial y productos conservados"
              : "Servicio cancelado; reembolso total"
          }`.trim(),
        },
      });

      await tx.cita.update({
        where: { id: cita.id },
        data: {
          estado: "CANCELADA",
          motivoCancelacion: motivo,
        },
      });
    });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "cita_reembolso_servicio",
      entidad: "Cita",
      entidadId: cita.id,
      detalle: {
        ventaId: cita.venta.id,
        montoReembolso,
        parcial,
        metodo: parsed.data.metodo,
        motivo: parsed.data.motivo,
      },
    });

    revalidatePath(`/admin/citas/${cita.id}`);
    revalidatePath(`/admin/pos/ticket/${cita.venta.id}`);
    revalidatePath("/admin");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/reportes");

    return {
      success: parcial
        ? `Servicio cancelado. Reembolso parcial de $${montoReembolso.toFixed(
            2,
          )} registrado; los productos se conservan.`
        : `Servicio cancelado. Reembolso total de $${montoReembolso.toFixed(
            2,
          )} registrado.`,
    };
  } catch (error) {
    console.error("[citas] Error en reembolso de servicio:", error);
    return { error: "No se pudo registrar el reembolso del servicio." };
  }
}
