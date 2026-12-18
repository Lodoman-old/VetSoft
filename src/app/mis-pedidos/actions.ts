"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import { enviarPushEquipo } from "@/lib/push";
import {
  normalizarTelefonoMx,
  variantesTelefonoMx,
} from "@/lib/telefono";

export type CancelarCitaState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  citaId: z.string().min(1),
  telefono: z.string().min(8),
  folio: z.string().min(4),
  motivo: z.string().trim().max(250).optional(),
  alcance: z.enum(["CITA", "TODO"]),
});

export async function cancelarCitaCliente(
  _prevState: CancelarCitaState,
  formData: FormData,
): Promise<CancelarCitaState> {
  const parsed = schema.safeParse({
    citaId: formData.get("citaId"),
    telefono: formData.get("telefono"),
    folio: formData.get("folio"),
    motivo: String(formData.get("motivo") ?? "").trim() || undefined,
    alcance: formData.get("alcance"),
  });

  if (!parsed.success) {
    return { error: "No pudimos identificar la cita." };
  }

  if (formData.get("confirmo") !== "on") {
    return {
      error: "Marca la casilla para confirmar que deseas cancelar la cita.",
    };
  }

  const telefono = normalizarTelefonoMx(parsed.data.telefono);

  if (!telefono) {
    return { error: "El WhatsApp no es válido." };
  }

  const cita = await prisma.cita.findUnique({
    where: { id: parsed.data.citaId },
    include: {
      cliente: { select: { id: true, nombre: true, telefonoWhatsapp: true } },
      mascota: { select: { nombre: true } },
      venta: {
        include: {
          detalles: {
            select: {
              id: true,
              tipo: true,
              productoId: true,
              cantidad: true,
              subtotal: true,
            },
          },
        },
      },
    },
  });

  if (!cita) return { error: "La cita no existe." };

  const variantesCliente = variantesTelefonoMx(
    cita.cliente.telefonoWhatsapp,
  );
  const coincideTelefono = variantesTelefonoMx(telefono).some((variante) =>
    variantesCliente.includes(variante),
  );

  if (!coincideTelefono) {
    return { error: "El WhatsApp no coincide con la cita." };
  }

  if (cita.venta && cita.venta.folio !== parsed.data.folio) {
    return { error: "El folio no coincide con la cita." };
  }

  if (
    cita.estado === "CANCELADA" ||
    cita.estado === "NO_ASISTIO"
  ) {
    return { error: "La cita ya estaba cancelada." };
  }

  if (cita.estado === "COBRADA") {
    return {
      error:
        "La cita ya fue cobrada. Contacta a la tienda para revisar un reembolso.",
    };
  }

  if (cita.fechaHoraInicio.getTime() < Date.now()) {
    return {
      error: "La cita ya pasó. Contacta a la tienda por WhatsApp.",
    };
  }

  if (cita.venta?.estado === "PAGADA") {
    return {
      error:
        "La cita ya tiene pago. Contacta a la tienda para cancelar y reembolsar.",
    };
  }

  const motivo = parsed.data.motivo
    ? `Cliente: ${parsed.data.motivo}`
    : "Cancelada por el cliente desde el portal";

  const alcance = parsed.data.alcance;
  const detallesProducto =
    cita.venta?.detalles.filter((detalle) => detalle.tipo === "PRODUCTO") ??
    [];

  if (alcance === "CITA") {
    if (!cita.venta || detallesProducto.length === 0) {
      return {
        error:
          "Este pedido solo tiene servicio. Para cancelar la cita debes cancelar todo el pedido.",
      };
    }

    if (cita.venta.estado !== "PENDIENTE") {
      return {
        error:
          "El pedido ya no está pendiente. Contacta a la tienda por WhatsApp.",
      };
    }
  }

  const subtotalConservado = detallesProducto.reduce(
    (suma, detalle) => suma + detalle.subtotal.toNumber(),
    0,
  );
  const descuentoConservado = Math.min(
    cita.venta?.descuento.toNumber() ?? 0,
    subtotalConservado,
  );
  const totalConservado = subtotalConservado - descuentoConservado;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.cita.update({
        where: { id: cita.id },
        data: {
          estado: "CANCELADA",
          motivoCancelacion: motivo,
        },
      });

      if (alcance === "CITA" && cita.venta) {
        await tx.ventaDetalle.deleteMany({
          where: {
            ventaId: cita.venta.id,
            tipo: { in: ["SERVICIO", "EXTRA", "PAQUETE"] },
          },
        });

        await tx.venta.update({
          where: { id: cita.venta.id },
          data: {
            citaId: null,
            subtotal: subtotalConservado,
            descuento: descuentoConservado,
            total: totalConservado,
            notas: `${cita.venta.notas ?? ""} · Cita cancelada; productos conservados`.trim(),
          },
        });
      }

      if (alcance === "TODO" && cita.venta && cita.venta.estado === "PENDIENTE") {
        await tx.venta.update({
          where: { id: cita.venta.id },
          data: {
            estado: "CANCELADA",
            notas: `${cita.venta.notas ?? ""} · Cancelada por el cliente`.trim(),
          },
        });

        for (const detalle of cita.venta.detalles) {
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
              usuarioId: null,
              tipo: "DEVOLUCION",
              cantidad: detalle.cantidad,
              stockAnterior: producto.stock,
              stockNuevo,
              costoUnitario: producto.costo,
              motivo: `Cancelación portal ${cita.venta.folio}`,
              referencia: cita.venta.folio,
            },
          });
        }

        await tx.verificacionTelefono.updateMany({
          where: { ventaId: cita.venta.id },
          data: { estado: "CANCELADO" },
        });
      }
    });

    await registrarAuditoria({
      accion: "cita_cancelar_portal",
      entidad: "Cita",
      entidadId: cita.id,
      detalle: {
        cliente: cita.cliente.nombre,
        telefono,
        folio: cita.venta?.folio ?? null,
        motivo,
        alcance,
        totalConservado,
      },
    });

    await enviarPushEquipo({
      title: `Cita cancelada por el cliente · ${cita.mascota.nombre}`,
      body:
        alcance === "CITA"
          ? `${cita.cliente.nombre} canceló solo la cita y conserva productos por $${totalConservado.toFixed(2)}.`
          : `${cita.cliente.nombre} canceló la cita y todo el pedido. ${
              cita.venta ? `Folio ${cita.venta.folio}.` : ""
            }`,
      url: "/admin/agenda",
      tag: `cancelacion-${cita.id}`,
    });

    revalidatePath("/mis-pedidos");
    revalidatePath("/admin");
    revalidatePath("/admin/agenda");
    revalidatePath(`/admin/citas/${cita.id}`);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/inventario");

    return {
      success:
        alcance === "CITA"
          ? `Cita cancelada. Conservamos tus productos por $${totalConservado.toFixed(
              2,
            )}; el pedido sigue pendiente.`
          : "Cita y pedido cancelados. El stock de productos se liberó.",
    };
  } catch (error) {
    console.error("[portal] Error al cancelar cita:", error);
    return {
      error: "No pudimos cancelar la cita. Contacta a la tienda por WhatsApp.",
    };
  }
}
