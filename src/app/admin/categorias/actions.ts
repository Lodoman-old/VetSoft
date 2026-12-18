"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

export type CategoriaFormState = {
  error?: string;
};

const categoriaSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(120),
  slug: z.string().trim().max(140).optional(),
  descripcion: z.string().trim().max(2000).optional(),
  orden: z.coerce
    .number()
    .int()
    .min(0, "El orden no puede ser negativo")
    .max(9999)
    .default(0),
  activo: z.boolean(),
});

function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export async function guardarCategoria(
  _prevState: CategoriaFormState,
  formData: FormData,
): Promise<CategoriaFormState> {
  await requireRole(["ADMIN"]);

  const idTexto = String(formData.get("id") ?? "").trim();
  const id = idTexto ? Number(idTexto) : null;

  if (idTexto && (!Number.isInteger(id) || (id ?? 0) <= 0)) {
    return { error: "La categoría no es válida." };
  }

  const parsed = categoriaSchema.safeParse({
    nombre: formData.get("nombre"),
    slug: String(formData.get("slug") ?? "").trim() || undefined,
    descripcion: String(formData.get("descripcion") ?? "").trim() || undefined,
    orden: formData.get("orden") || 0,
    activo: formData.get("activo") === "on",
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Revisa los datos de la categoría.",
    };
  }

  const datos = parsed.data;
  const slug = slugify(datos.slug || datos.nombre);

  if (!slug) {
    return {
      error:
        "No pudimos generar el slug de la categoría. Escribe uno manualmente.",
    };
  }

  const base = {
    nombre: datos.nombre,
    slug,
    descripcion: datos.descripcion ?? null,
    orden: datos.orden,
    activo: datos.activo,
  };

  try {
    if (id) {
      await prisma.categoriaProducto.update({
        where: { id },
        data: base,
      });
    } else {
      await prisma.categoriaProducto.create({ data: base });
    }
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "El slug ya existe. Usa uno diferente." };
    }

    console.error("[categorias] Error al guardar:", error);
    return { error: "No se pudo guardar la categoría. Intenta de nuevo." };
  }

  revalidatePath("/admin/categorias");
  revalidatePath("/admin/productos");
  revalidatePath("/admin/productos/nuevo");
  revalidatePath("/tienda");
  revalidatePath("/");

  redirect("/admin/categorias");
}

export async function eliminarCategoria(formData: FormData) {
  const user = await requireRole(["ADMIN"]);
  const id = Number(String(formData.get("id") ?? "").trim());

  if (!Number.isInteger(id) || id <= 0) return;

  const categoria = await prisma.categoriaProducto.findUnique({
    where: { id },
    select: { id: true, nombre: true, activo: true },
  });

  if (!categoria || !categoria.activo) return;

  await prisma.categoriaProducto.update({
    where: { id },
    data: { activo: false },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "categoria_eliminar",
    entidad: "CategoriaProducto",
    entidadId: String(categoria.id),
    detalle: { nombre: categoria.nombre },
  });

  revalidatePath("/admin/categorias");
  revalidatePath("/admin/productos");
  revalidatePath("/tienda");
  revalidatePath("/");
}
