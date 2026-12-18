"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";

const proveedorSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(160),
  contacto: z.string().trim().max(160).optional(),
  telefono: z.string().trim().max(30).optional(),
  email: z.string().trim().max(160).optional(),
  notas: z.string().trim().max(1000).optional(),
});

const ordenSchema = z.object({
  proveedorId: z.string().min(1, "Selecciona proveedor"),
  notas: z.string().trim().max(1000).optional(),
  items: z
    .array(
      z.object({
        productoId: z.string().min(1),
        cantidad: z.coerce.number().int().min(1).max(100000),
        costoUnitario: z.coerce.number().min(0).max(100000),
      }),
    )
    .min(1, "Agrega al menos un producto"),
});

export type OrdenCompraState = {
  error?: string;
  success?: string;
};

function texto(valor: FormDataEntryValue | null): string | undefined {
  const limpio = String(valor ?? "").trim();
  return limpio || undefined;
}

export async function crearProveedor(formData: FormData) {
  await requireRole(["ADMIN", "CASHIER"]);

  const parsed = proveedorSchema.safeParse({
    nombre: formData.get("nombre"),
    contacto: texto(formData.get("contacto")),
    telefono: texto(formData.get("telefono")),
    email: texto(formData.get("email")),
    notas: texto(formData.get("notas")),
  });

  if (!parsed.success) return;

  await prisma.proveedor.create({
    data: {
      nombre: parsed.data.nombre,
      contacto: parsed.data.contacto ?? null,
      telefono: parsed.data.telefono ?? null,
      email: parsed.data.email ?? null,
      notas: parsed.data.notas ?? null,
    },
  });

  revalidatePath("/admin/inventario/compras");
}

export async function crearOrdenCompra(
  _prevState: OrdenCompraState,
  formData: FormData,
): Promise<OrdenCompraState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  let itemsCrudos: unknown;

  try {
    itemsCrudos = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "No pudimos leer los productos de la orden." };
  }

  const parsed = ordenSchema.safeParse({
    proveedorId: formData.get("proveedorId"),
    notas: texto(formData.get("notas")),
    items: itemsCrudos,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Revisa los datos de la orden de compra.",
    };
  }

  const proveedor = await prisma.proveedor.findFirst({
    where: { id: parsed.data.proveedorId, activo: true },
    select: { id: true },
  });

  if (!proveedor) {
    return { error: "Selecciona un proveedor válido." };
  }

  const productos = await prisma.producto.findMany({
    where: {
      id: { in: parsed.data.items.map((item) => item.productoId) },
      activo: true,
    },
    select: { id: true },
  });

  if (productos.length !== parsed.data.items.length) {
    return { error: "Uno de los productos ya no está disponible." };
  }

  const folio = `OC-${new Date()
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const total = parsed.data.items.reduce(
    (suma, item) => suma + item.cantidad * item.costoUnitario,
    0,
  );

  try {
    const orden = await prisma.ordenCompra.create({
      data: {
        folio,
        proveedorId: proveedor.id,
        usuarioId: user.id,
        estado: "PEDIDA",
        total,
        notas: parsed.data.notas ?? null,
        detalles: {
          create: parsed.data.items.map((item) => ({
            productoId: item.productoId,
            cantidad: item.cantidad,
            costoUnitario: item.costoUnitario,
            subtotal: item.cantidad * item.costoUnitario,
          })),
        },
      },
      select: { id: true },
    });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "compra_crear",
      entidad: "OrdenCompra",
      entidadId: orden.id,
      detalle: {
        folio,
        proveedorId: proveedor.id,
        items: parsed.data.items,
      },
    });

    revalidatePath("/admin/inventario/compras");
    revalidatePath("/admin/inventario");

    return { success: `Orden ${folio} creada con ${parsed.data.items.length} productos.` };
  } catch (error) {
    console.error("[compras] Error al crear orden:", error);
    return { error: "No se pudo crear la orden de compra." };
  }
}

export async function recibirOrdenCompra(formData: FormData) {
  const user = await requireRole(["ADMIN", "CASHIER"]);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const orden = await prisma.ordenCompra.findUnique({
    where: { id },
    include: { detalles: true },
  });

  if (
    !orden ||
    (orden.estado !== "BORRADOR" && orden.estado !== "PEDIDA")
  ) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    for (const detalle of orden.detalles) {
      const producto = await tx.producto.findUnique({
        where: { id: detalle.productoId },
        select: { stock: true },
      });

      if (!producto) continue;

      const stockNuevo = producto.stock + detalle.cantidad;

      await tx.producto.update({
        where: { id: detalle.productoId },
        data: {
          stock: stockNuevo,
          costo: detalle.costoUnitario,
        },
      });

      await tx.movimientoInventario.create({
        data: {
          productoId: detalle.productoId,
          usuarioId: user.id,
          tipo: "ENTRADA",
          cantidad: detalle.cantidad,
          stockAnterior: producto.stock,
          stockNuevo,
          costoUnitario: detalle.costoUnitario,
          motivo: `Compra ${orden.folio}`,
          referencia: orden.folio,
        },
      });
    }

    await tx.ordenCompra.update({
      where: { id: orden.id },
      data: { estado: "RECIBIDA", fechaRecepcion: new Date() },
    });
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "compra_recibir",
    entidad: "OrdenCompra",
    entidadId: orden.id,
    detalle: { folio: orden.folio },
  });

  revalidatePath("/admin/inventario/compras");
  revalidatePath("/admin/inventario");
  revalidatePath("/admin/productos");
}

export async function cancelarOrdenCompra(formData: FormData) {
  const user = await requireRole(["ADMIN", "CASHIER"]);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const orden = await prisma.ordenCompra.findUnique({
    where: { id },
    select: { id: true, estado: true, folio: true },
  });

  if (
    !orden ||
    (orden.estado !== "BORRADOR" && orden.estado !== "PEDIDA")
  ) {
    return;
  }

  await prisma.ordenCompra.update({
    where: { id },
    data: { estado: "CANCELADA" },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "compra_cancelar",
    entidad: "OrdenCompra",
    entidadId: orden.id,
    detalle: { folio: orden.folio },
  });

  revalidatePath("/admin/inventario/compras");
}
