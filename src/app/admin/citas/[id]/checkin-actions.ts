"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { registrarAuditoria } from "@/lib/auditoria";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { guardarArchivo } from "@/lib/storage";

export type CheckinState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  citaId: z.string().min(1),
  tipo: z.enum(["recepcion", "entrega"]),
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe el nombre de quien entrega o recibe.")
    .max(120),
  firma: z.string().optional(),
});

const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
const MAX_FOTO = 6 * 1024 * 1024;
const MAX_FIRMA = 2 * 1024 * 1024;

async function guardarFoto(archivo: File, prefijo: string): Promise<string> {
  if (archivo.size > MAX_FOTO) {
    throw new Error("La foto no puede pesar más de 6 MB.");
  }

  if (!TIPOS_IMAGEN.includes(archivo.type)) {
    throw new Error("La foto debe ser JPG, PNG o WebP.");
  }

  const extensionOriginal =
    archivo.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const extension = ["jpg", "jpeg", "png", "webp"].includes(extensionOriginal)
    ? extensionOriginal
    : "jpg";
  const nombre = `${prefijo}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}.${extension}`;

  return guardarArchivo({
    contenido: Buffer.from(await archivo.arrayBuffer()),
    nombre,
    contentType: archivo.type,
    prefijo: "citas",
  });
}

async function guardarFirma(dataUrl: string, prefijo: string): Promise<string> {
  const coincidencia = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl,
  );

  if (!coincidencia) {
    throw new Error("La firma no tiene un formato válido.");
  }

  const contenido = Buffer.from(coincidencia[1], "base64");

  if (contenido.length > MAX_FIRMA) {
    throw new Error("La firma es demasiado grande.");
  }

  const nombre = `${prefijo}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}.png`;

  return guardarArchivo({
    contenido,
    nombre,
    contentType: "image/png",
    prefijo: "citas",
  });
}

export async function registrarCheckin(
  _prevState: CheckinState,
  formData: FormData,
): Promise<CheckinState> {
  const user = await requireRole(["ADMIN", "CASHIER", "GROOMER"]);

  const parsed = schema.safeParse({
    citaId: formData.get("citaId"),
    tipo: formData.get("tipo"),
    nombre: formData.get("nombre"),
    firma: String(formData.get("firma") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos del registro.",
    };
  }

  const foto = formData.get("foto");
  const fotoValida = foto instanceof File && foto.size > 0;

  if (!parsed.data.firma && !fotoValida) {
    return {
      error: "Captura al menos una firma o una foto para continuar.",
    };
  }

  const cita = await prisma.cita.findUnique({
    where: { id: parsed.data.citaId },
    select: {
      id: true,
      estado: true,
      recepcionEn: true,
      entregaEn: true,
    },
  });

  if (!cita) return { error: "La cita no existe." };

  const esRecepcion = parsed.data.tipo === "recepcion";

  if (esRecepcion && cita.recepcionEn) {
    return { error: "Esta cita ya tiene un check-in registrado." };
  }

  if (!esRecepcion && cita.entregaEn) {
    return { error: "Esta cita ya tiene un check-out registrado." };
  }

  const prefijo = `cita-${cita.id}-${parsed.data.tipo}`;

  try {
    const firmaUrl = parsed.data.firma
      ? await guardarFirma(parsed.data.firma, `${prefijo}-firma`)
      : null;
    const fotoUrl = fotoValida
      ? await guardarFoto(foto as File, `${prefijo}-foto`)
      : null;

    if (esRecepcion) {
      await prisma.cita.update({
        where: { id: cita.id },
        data: {
          recepcionEn: new Date(),
          recepcionNombre: parsed.data.nombre,
          recepcionFirmaUrl: firmaUrl,
          recepcionFotoUrl: fotoUrl,
          ...(cita.estado === "AGENDADA"
            ? { estado: "EN_RECEPCION" as const }
            : {}),
        },
      });
    } else {
      await prisma.cita.update({
        where: { id: cita.id },
        data: {
          entregaEn: new Date(),
          entregaNombre: parsed.data.nombre,
          entregaFirmaUrl: firmaUrl,
          entregaFotoUrl: fotoUrl,
        },
      });
    }

    await registrarAuditoria({
      usuarioId: user.id,
      accion: esRecepcion ? "cita_check_in" : "cita_check_out",
      entidad: "Cita",
      entidadId: cita.id,
      detalle: {
        nombre: parsed.data.nombre,
        firma: Boolean(firmaUrl),
        foto: Boolean(fotoUrl),
      },
    });
  } catch (error) {
    console.error("[checkin] Error:", error);
    return {
      error:
        error instanceof Error
          ? error.message
          : "No se pudo guardar el registro.",
    };
  }

  revalidatePath(`/admin/citas/${cita.id}`);
  revalidatePath("/admin/agenda");
  revalidatePath("/admin");

  return {
    success: esRecepcion
      ? "Check-in registrado."
      : "Check-out registrado.",
  };
}
