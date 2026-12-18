"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

export type ServicioFormState = {
  error?: string;
};

const TAMANOS = ["CHICO", "MEDIANO", "GRANDE", "GIGANTE"] as const;

const servicioSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(120),
  slug: z.string().trim().max(140).optional(),
  descripcion: z.string().trim().max(2000).optional(),
  categoria: z.enum(["GROOMING", "ESTETICA", "EXTRA", "PAQUETE", "OTRO"]),
  precioBase: z.coerce.number().min(0),
  duracionMinutos: z.coerce.number().int().min(15).max(480),
  especies: z.array(z.enum(["PERRO", "GATO", "OTRO"])).min(1),
  requiereCita: z.boolean(),
  activo: z.boolean(),
  precios: z.array(
    z.object({
      tamano: z.enum(TAMANOS),
      precio: z.coerce.number().min(0),
      duracionMinutos: z.coerce.number().int().min(5).max(480),
    }),
  ),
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

export async function guardarServicio(
  _prevState: ServicioFormState,
  formData: FormData,
): Promise<ServicioFormState> {
  await requireRole(["ADMIN"]);

  const id = String(formData.get("id") ?? "").trim();
  const nombre = String(formData.get("nombre") ?? "").trim();
  const slugIngresado = String(formData.get("slug") ?? "").trim();
  const especies = ["PERRO", "GATO", "OTRO"].filter(
    (especie) => formData.get(`especie_${especie}`) === "on",
  );

  const precios = TAMANOS.map((tamano) => ({
    tamano,
    precio: formData.get(`precio_${tamano}`),
    duracionMinutos: formData.get(`duracion_${tamano}`),
  }));

  const parsed = servicioSchema.safeParse({
    nombre,
    slug: slugIngresado || undefined,
    descripcion: String(formData.get("descripcion") ?? "").trim() || undefined,
    categoria: formData.get("categoria"),
    precioBase: formData.get("precioBase"),
    duracionMinutos: formData.get("duracionMinutos"),
    especies: especies.length > 0 ? especies : ["PERRO"],
    requiereCita: formData.get("requiereCita") === "on",
    activo: formData.get("activo") === "on",
    precios,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Revisa los datos del servicio y sus precios.",
    };
  }

  const datos = parsed.data;
  const slug = datos.slug || slugify(datos.nombre);

  if (!slug) {
    return { error: "No pudimos generar el slug del servicio." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const servicio = id
        ? await tx.servicio.update({
            where: { id },
            data: {
              nombre: datos.nombre,
              slug,
              descripcion: datos.descripcion ?? null,
              categoria: datos.categoria,
              precioBase: datos.precioBase,
              duracionMinutos: datos.duracionMinutos,
              especies: datos.especies,
              requiereCita: datos.requiereCita,
              activo: datos.activo,
            },
          })
        : await tx.servicio.create({
            data: {
              nombre: datos.nombre,
              slug,
              descripcion: datos.descripcion ?? null,
              categoria: datos.categoria,
              precioBase: datos.precioBase,
              duracionMinutos: datos.duracionMinutos,
              especies: datos.especies,
              requiereCita: datos.requiereCita,
              activo: datos.activo,
            },
          });

      for (const precio of datos.precios) {
        await tx.servicioPrecioTamano.upsert({
          where: {
            servicioId_tamano: {
              servicioId: servicio.id,
              tamano: precio.tamano,
            },
          },
          update: {
            precio: precio.precio,
            duracionMinutos: precio.duracionMinutos,
          },
          create: {
            servicioId: servicio.id,
            tamano: precio.tamano,
            precio: precio.precio,
            duracionMinutos: precio.duracionMinutos,
          },
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "El slug ya existe. Usa uno diferente." };
    }

    console.error("[servicios] Error al guardar:", error);
    return { error: "No se pudo guardar el servicio. Intenta de nuevo." };
  }

  revalidatePath("/admin/servicios");
  revalidatePath("/agendar");
  revalidatePath("/");

  redirect("/admin/servicios");
}

export async function eliminarServicio(formData: FormData) {
  const user = await requireRole(["ADMIN"]);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const servicio = await prisma.servicio.findUnique({
    where: { id },
    select: { id: true, nombre: true, activo: true },
  });

  if (!servicio || !servicio.activo) return;

  await prisma.servicio.update({
    where: { id },
    data: { activo: false },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "servicio_eliminar",
    entidad: "Servicio",
    entidadId: servicio.id,
    detalle: { nombre: servicio.nombre },
  });

  revalidatePath("/admin/servicios");
  revalidatePath("/admin/pos");
  revalidatePath("/agendar");
  revalidatePath("/");
}
