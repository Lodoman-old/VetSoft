"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";

const itemSchema = z.object({
  tipo: z.enum(["PRODUCTO", "SERVICIO"]),
  productoId: z.string().optional(),
  servicioId: z.string().optional(),
  tamano: z.enum(["CHICO", "MEDIANO", "GRANDE", "GIGANTE"]).optional(),
  cantidad: z.coerce.number().int().min(1).max(99),
});

const ventaSchema = z.object({
  items: z.array(itemSchema).min(1, "Agrega al menos un artículo"),
  descuento: z.coerce.number().min(0).default(0),
  metodoPago: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]),
  pagos: z
    .array(
      z.object({
        metodo: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]),
        monto: z.coerce.number().min(0.01),
      }),
    )
    .optional(),
  notas: z.string().trim().max(500).optional(),
  citaId: z.string().optional(),
  clienteId: z.string().optional(),
});

export type VentaItemInput = z.infer<typeof itemSchema>;
export type VentaInput = z.infer<typeof ventaSchema>;
export type VentaResult =
  | { ok: true; ventaId: string; folio: string }
  | { ok: false; error: string };

class VentaError extends Error {}

const TAMANO_LABEL: Record<string, string> = {
  CHICO: "Chico",
  MEDIANO: "Mediano",
  GRANDE: "Grande",
  GIGANTE: "Gigante",
};

export async function registrarVenta(input: VentaInput): Promise<VentaResult> {
  const user = await requireUser();
  const parsed = ventaSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos de la venta.",
    };
  }

  const datos = parsed.data;
  const folio = `V-${new Date()
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  try {
    const venta = await prisma.$transaction(async (tx) => {
      if (datos.citaId) {
        const cita = await tx.cita.findUnique({
          where: { id: datos.citaId },
          select: {
            id: true,
            estado: true,
            venta: { select: { id: true } },
          },
        });

        if (!cita) {
          throw new VentaError("La cita ya no existe.");
        }

        if (cita.estado === "COBRADA" || cita.venta) {
          throw new VentaError("Esta cita ya fue cobrada.");
        }
      }

      if (datos.clienteId) {
        const cliente = await tx.cliente.findFirst({
          where: { id: datos.clienteId, activo: true },
          select: { id: true },
        });

        if (!cliente) {
          throw new VentaError("El cliente seleccionado ya no está disponible.");
        }
      }

      const lineas: {
        tipo: "PRODUCTO" | "SERVICIO" | "EXTRA";
        productoId?: string;
        servicioId?: string;
        descripcion: string;
        cantidad: number;
        precioUnitario: number;
        costoUnitario: number;
        subtotal: number;
      }[] = [];

      const cantidadesProducto = new Map<string, number>();

      for (const item of datos.items) {
        if (item.tipo === "PRODUCTO") {
          if (!item.productoId) {
            throw new VentaError("Un producto no tiene identificador.");
          }

          cantidadesProducto.set(
            item.productoId,
            (cantidadesProducto.get(item.productoId) ?? 0) + item.cantidad,
          );
          continue;
        }

        if (!item.servicioId || !item.tamano) {
          throw new VentaError("Un servicio no tiene servicio o tamaño.");
        }

        const servicio = await tx.servicio.findUnique({
          where: { id: item.servicioId },
          include: { precios: true },
        });

        if (!servicio || !servicio.activo) {
          throw new VentaError("Un servicio ya no está disponible.");
        }

        const precioTamano = servicio.precios.find(
          (precio) => precio.tamano === item.tamano,
        );
        const precioUnitario = (
          precioTamano?.precio ?? servicio.precioBase
        ).toNumber();

        lineas.push({
          tipo: servicio.categoria === "EXTRA" ? "EXTRA" : "SERVICIO",
          servicioId: servicio.id,
          descripcion: `${servicio.nombre} · ${TAMANO_LABEL[item.tamano]}`,
          cantidad: item.cantidad,
          precioUnitario,
          costoUnitario: 0,
          subtotal: precioUnitario * item.cantidad,
        });
      }

      for (const [productoId, cantidad] of cantidadesProducto) {
        const producto = await tx.producto.findUnique({
          where: { id: productoId },
        });

        if (!producto || !producto.activo) {
          throw new VentaError("Un producto ya no está disponible.");
        }

        if (producto.stock < cantidad) {
          throw new VentaError(
            `Stock insuficiente de "${producto.nombre}". Disponible: ${producto.stock}.`,
          );
        }

        const precioUnitario = producto.precioVenta.toNumber();
        const costoUnitario = producto.costo.toNumber();

        lineas.push({
          tipo: "PRODUCTO",
          productoId: producto.id,
          descripcion: producto.nombre,
          cantidad,
          precioUnitario,
          costoUnitario,
          subtotal: precioUnitario * cantidad,
        });

        const stockNuevo = producto.stock - cantidad;

        await tx.producto.update({
          where: { id: producto.id },
          data: { stock: stockNuevo },
        });

        await tx.movimientoInventario.create({
          data: {
            productoId: producto.id,
            usuarioId: user.id,
            tipo: "VENTA",
            cantidad,
            stockAnterior: producto.stock,
            stockNuevo,
            costoUnitario,
            motivo: "Venta en POS",
            referencia: folio,
          },
        });
      }

      if (lineas.length === 0) {
        throw new VentaError("La venta no tiene artículos válidos.");
      }

      const subtotal = lineas.reduce((total, linea) => total + linea.subtotal, 0);
      const descuento = Math.min(datos.descuento, subtotal);
      const total = subtotal - descuento;

      const pagos =
        datos.pagos && datos.pagos.length > 0
          ? datos.pagos
          : [{ metodo: datos.metodoPago, monto: total }];
      const sumaPagos = pagos.reduce((suma, pago) => suma + pago.monto, 0);

      if (Math.abs(sumaPagos - total) > 0.01) {
        throw new VentaError(
          "La suma de los pagos debe coincidir con el total de la venta.",
        );
      }

      const corteAbierto = await tx.corteCaja.findFirst({
        where: { usuarioId: user.id, estado: "ABIERTA" },
        orderBy: { fechaApertura: "desc" },
        select: { id: true },
      });

      const ventaCreada = await tx.venta.create({
        data: {
          folio,
          usuarioId: user.id,
          citaId: datos.citaId,
          clienteId: datos.clienteId ?? null,
          corteCajaId: corteAbierto?.id ?? null,
          estado: "PAGADA",
          subtotal,
          descuento,
          total,
          notas: datos.notas ?? null,
          detalles: {
            create: lineas.map((linea) => ({
              tipo: linea.tipo,
              productoId: linea.productoId,
              servicioId: linea.servicioId,
              descripcion: linea.descripcion,
              cantidad: linea.cantidad,
              precioUnitario: linea.precioUnitario,
              costoUnitario: linea.costoUnitario,
              subtotal: linea.subtotal,
            })),
          },
          pagos: {
            create: pagos.map((pago) => ({
              metodo: pago.metodo,
              monto: pago.monto,
            })),
          },
        },
      });

      if (datos.citaId) {
        await tx.cita.update({
          where: { id: datos.citaId },
          data: {
            estado: "COBRADA",
            totalFinal: total,
          },
        });
      }

      return ventaCreada;
    });

    revalidatePath("/admin");
    revalidatePath("/admin/inventario");
    revalidatePath("/admin/reportes");
    revalidatePath("/admin/agenda");
    revalidatePath("/tienda");

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "pos_venta",
      entidad: "Venta",
      entidadId: venta.id,
      detalle: {
        folio: venta.folio,
        total: venta.total.toNumber(),
        metodoPago: datos.metodoPago,
        clienteId: datos.clienteId ?? null,
      },
    });
    if (datos.citaId) {
      revalidatePath(`/admin/citas/${datos.citaId}`);
    }

    return { ok: true, ventaId: venta.id, folio: venta.folio };
  } catch (error) {
    if (error instanceof VentaError) {
      return { ok: false, error: error.message };
    }

    console.error("[pos] Error al registrar venta:", error);
    return {
      ok: false,
      error: "No se pudo registrar la venta. Intenta de nuevo.",
    };
  }
}
