"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type AjusteState = {
  error?: string;
  success?: string;
};

const ajusteSchema = z.object({
  productoId: z.string().min(1, "Selecciona un producto"),
  tipo: z.enum(["ENTRADA", "SALIDA", "AJUSTE", "CONSUMO_INTERNO"]),
  cantidad: z.coerce.number().int().min(1, "La cantidad debe ser mayor a 0"),
  motivo: z.string().trim().max(200).optional(),
});

export async function ajustarStock(
  _prevState: AjusteState,
  formData: FormData,
): Promise<AjusteState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const parsed = ajusteSchema.safeParse({
    productoId: formData.get("productoId"),
    tipo: formData.get("tipo"),
    cantidad: formData.get("cantidad"),
    motivo: String(formData.get("motivo") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos del ajuste.",
    };
  }

  const { productoId, tipo, cantidad, motivo } = parsed.data;
  const producto = await prisma.producto.findUnique({
    where: { id: productoId },
    select: { id: true, nombre: true, stock: true, costo: true },
  });

  if (!producto) {
    return { error: "El producto ya no existe." };
  }

  const stockNuevo =
    tipo === "ENTRADA"
      ? producto.stock + cantidad
      : tipo === "AJUSTE"
        ? cantidad
        : producto.stock - cantidad;

  if (stockNuevo < 0) {
    return {
      error: `No puedes dejar el stock en negativo. Stock actual: ${producto.stock}.`,
    };
  }

  if (tipo === "AJUSTE" && cantidad === producto.stock) {
    return { error: "El stock nuevo es igual al actual." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.producto.update({
      where: { id: producto.id },
      data: { stock: stockNuevo },
    });

    await tx.movimientoInventario.create({
      data: {
        productoId: producto.id,
        usuarioId: user.id,
        tipo,
        cantidad:
          tipo === "AJUSTE" ? Math.abs(stockNuevo - producto.stock) : cantidad,
        stockAnterior: producto.stock,
        stockNuevo,
        costoUnitario: producto.costo,
        motivo:
          motivo ??
          (tipo === "ENTRADA"
            ? "Entrada de inventario"
            : tipo === "AJUSTE"
              ? "Ajuste manual"
              : tipo === "CONSUMO_INTERNO"
                ? "Consumo interno"
                : "Salida de inventario"),
        referencia: `${tipo}-${Date.now()}`,
      },
    });
  });

  revalidatePath("/admin/inventario");
  revalidatePath("/admin/productos");
  revalidatePath("/admin");
  revalidatePath("/tienda");

  return {
    success: `${producto.nombre}: ${producto.stock} → ${stockNuevo} ${tipo === "AJUSTE" ? "(ajuste)" : ""}`.trim(),
  };
}
