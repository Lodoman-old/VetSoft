"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { registrarAuditoria } from "@/lib/auditoria";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizarTelefonoMx } from "@/lib/telefono";

export type SoporteState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  soporteNombre: z.string().trim().max(120).optional(),
  soporteWhatsapp: z.string().trim().max(30).optional(),
  soporteEmail: z.string().trim().max(160).optional(),
  soporteHorario: z.string().trim().max(160).optional(),
});

function textoOpcional(valor: FormDataEntryValue | null): string | undefined {
  const texto = String(valor ?? "").trim();
  return texto || undefined;
}

export async function guardarSoporte(
  _prevState: SoporteState,
  formData: FormData,
): Promise<SoporteState> {
  const user = await requireRole(["ADMIN"]);

  const parsed = schema.safeParse({
    soporteNombre: textoOpcional(formData.get("soporteNombre")),
    soporteWhatsapp: textoOpcional(formData.get("soporteWhatsapp")),
    soporteEmail: textoOpcional(formData.get("soporteEmail")),
    soporteHorario: textoOpcional(formData.get("soporteHorario")),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos de soporte.",
    };
  }

  let soporteWhatsapp: string | null = null;

  if (parsed.data.soporteWhatsapp) {
    const normalizado = normalizarTelefonoMx(parsed.data.soporteWhatsapp);

    if (!normalizado) {
      return {
        error:
          "El WhatsApp de soporte debe ser un número mexicano válido (10 dígitos o +52...).",
      };
    }

    soporteWhatsapp = normalizado;
  }

  if (
    parsed.data.soporteEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.data.soporteEmail)
  ) {
    return { error: "El correo de soporte no es válido." };
  }

  try {
    await prisma.configuracionNegocio.update({
      where: { id: 1 },
      data: {
        soporteNombre: parsed.data.soporteNombre ?? null,
        soporteWhatsapp,
        soporteEmail: parsed.data.soporteEmail ?? null,
        soporteHorario: parsed.data.soporteHorario ?? null,
      },
    });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "config_soporte",
      entidad: "ConfiguracionNegocio",
      entidadId: "1",
      detalle: {
        soporteNombre: parsed.data.soporteNombre ?? null,
        soporteWhatsapp,
        soporteEmail: parsed.data.soporteEmail ?? null,
        soporteHorario: parsed.data.soporteHorario ?? null,
      },
    });
  } catch (error) {
    console.error("[soporte] Error al guardar:", error);
    return { error: "No se pudo guardar el contacto de soporte." };
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/admin/manuales");
  revalidatePath("/manual");
  revalidatePath("/", "layout");

  return { success: "Contacto de soporte actualizado." };
}
