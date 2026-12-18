"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

export type ProductoFormState = {
  error?: string;
};

const productoSchema = z.object({
  sku: z.string().trim().min(1, "El SKU es obligatorio").max(60),
  codigoBarras: z.string().trim().max(80).optional(),
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(160),
  descripcion: z.string().trim().max(2000).optional(),
  categoriaId: z.coerce.number().int().positive().optional(),
  precioVenta: z.coerce.number().min(0, "El precio no puede ser negativo"),
  precioComparativo: z.coerce.number().min(0).optional(),
  costo: z.coerce.number().min(0),
  stockInicial: z.coerce.number().int().min(0).default(0),
  stockMinimo: z.coerce.number().int().min(0).default(0),
  unidad: z.string().trim().min(1).max(30).default("pieza"),
  imagenUrl: z.string().trim().max(500).optional(),
});

function numeroOpcional(valor: FormDataEntryValue | null): number | undefined {
  const texto = String(valor ?? "").trim();
  if (!texto) return undefined;
  const numero = Number(texto);
  return Number.isFinite(numero) ? numero : undefined;
}

export async function guardarProducto(
  _prevState: ProductoFormState,
  formData: FormData,
): Promise<ProductoFormState> {
  await requireRole(["ADMIN"]);

  const id = String(formData.get("id") ?? "").trim();
  const parsed = productoSchema.safeParse({
    sku: formData.get("sku"),
    codigoBarras: String(formData.get("codigoBarras") ?? "").trim() || undefined,
    nombre: formData.get("nombre"),
    descripcion: String(formData.get("descripcion") ?? "").trim() || undefined,
    categoriaId: numeroOpcional(formData.get("categoriaId")),
    precioVenta: formData.get("precioVenta"),
    precioComparativo: numeroOpcional(formData.get("precioComparativo")),
    costo: formData.get("costo"),
    stockInicial: formData.get("stockInicial") ?? 0,
    stockMinimo: formData.get("stockMinimo") ?? 0,
    unidad: formData.get("unidad") || "pieza",
    imagenUrl: String(formData.get("imagenUrl") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Revisa los datos del producto.",
    };
  }

  const datos = parsed.data;
  const base = {
    sku: datos.sku,
    codigoBarras: datos.codigoBarras ?? null,
    nombre: datos.nombre,
    descripcion: datos.descripcion ?? null,
    categoriaId: datos.categoriaId ?? null,
    precioVenta: datos.precioVenta,
    precioComparativo: datos.precioComparativo ?? null,
    costo: datos.costo,
    stockMinimo: datos.stockMinimo,
    unidad: datos.unidad,
    imagenUrl: datos.imagenUrl ?? null,
    esInsumo: formData.get("esInsumo") === "on",
    activo: formData.get("activo") === "on",
  };

  try {
    if (id) {
      await prisma.producto.update({ where: { id }, data: base });
    } else {
      const stockInicial = datos.stockInicial;
      await prisma.$transaction(async (tx) => {
        const producto = await tx.producto.create({
          data: { ...base, stock: stockInicial },
        });

        if (stockInicial > 0) {
          await tx.movimientoInventario.create({
            data: {
              productoId: producto.id,
              tipo: "ENTRADA",
              cantidad: stockInicial,
              stockAnterior: 0,
              stockNuevo: stockInicial,
              costoUnitario: datos.costo,
              motivo: "Stock inicial",
            },
          });
        }
      });
    }
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        error: "El SKU o el código de barras ya existen en otro producto.",
      };
    }

    console.error("[productos] Error al guardar:", error);
    return { error: "No se pudo guardar el producto. Intenta de nuevo." };
  }

  revalidatePath("/admin/productos");
  revalidatePath("/admin/inventario");
  revalidatePath("/tienda");
  revalidatePath("/");

  redirect("/admin/productos");
}

export async function eliminarProducto(formData: FormData) {
  const user = await requireRole(["ADMIN"]);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const producto = await prisma.producto.findUnique({
    where: { id },
    select: { id: true, nombre: true, activo: true },
  });

  if (!producto || !producto.activo) return;

  await prisma.producto.update({
    where: { id },
    data: { activo: false },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "producto_eliminar",
    entidad: "Producto",
    entidadId: producto.id,
    detalle: { nombre: producto.nombre },
  });

  revalidatePath("/admin/productos");
  revalidatePath("/admin/inventario");
  revalidatePath("/admin/pos");
  revalidatePath("/tienda");
  revalidatePath("/");
}
