"use server";

import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { eliminarArchivo, guardarArchivo } from "@/lib/storage";

export type ConfiguracionState = {
  error?: string;
  success?: string;
};

const configSchema = z.object({
  nombreComercial: z.string().trim().min(1, "El nombre es obligatorio").max(120),
  eslogan: z.string().trim().max(160).optional(),
  razonSocial: z.string().trim().max(180).optional(),
  rfc: z.string().trim().max(13).optional(),
  telefonoWhatsapp: z
    .string()
    .trim()
    .min(8, "El WhatsApp es obligatorio")
    .max(30),
  telefono: z.string().trim().max(30).optional(),
  email: z.string().trim().email("Correo inválido").optional(),
  direccion: z.string().trim().max(250).optional(),
  colonia: z.string().trim().max(120).optional(),
  ciudad: z.string().trim().max(120).optional(),
  estado: z.string().trim().max(120).optional(),
  codigoPostal: z.string().trim().max(10).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  leyendaTicket: z.string().trim().max(2000).optional(),
});

function textoOpcional(valor: FormDataEntryValue | null): string | undefined {
  const texto = String(valor ?? "").trim();
  return texto || undefined;
}

export async function guardarConfiguracion(
  _prevState: ConfiguracionState,
  formData: FormData,
): Promise<ConfiguracionState> {
  await requireRole(["ADMIN"]);

  const parsed = configSchema.safeParse({
    nombreComercial: formData.get("nombreComercial"),
    eslogan: textoOpcional(formData.get("eslogan")),
    razonSocial: textoOpcional(formData.get("razonSocial")),
    rfc: textoOpcional(formData.get("rfc")),
    telefonoWhatsapp: formData.get("telefonoWhatsapp"),
    telefono: textoOpcional(formData.get("telefono")),
    email: textoOpcional(formData.get("email")),
    direccion: textoOpcional(formData.get("direccion")),
    colonia: textoOpcional(formData.get("colonia")),
    ciudad: textoOpcional(formData.get("ciudad")),
    estado: textoOpcional(formData.get("estado")),
    codigoPostal: textoOpcional(formData.get("codigoPostal")),
    logoUrl: textoOpcional(formData.get("logoUrl")),
    leyendaTicket: textoOpcional(formData.get("leyendaTicket")),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Revisa los datos de configuración.",
    };
  }

  let logoUrl = parsed.data.logoUrl ?? null;
  const archivo = formData.get("logo");
  const subioLogo = archivo instanceof File && archivo.size > 0;

  if (archivo instanceof File && archivo.size > 0) {
    if (archivo.size > 2 * 1024 * 1024) {
      return { error: "El logo no puede pesar más de 2 MB." };
    }

    if (!archivo.type.startsWith("image/")) {
      return { error: "El logo debe ser una imagen." };
    }

    const nombreArchivo = `logo-${Date.now()}.png`;
    const original = Buffer.from(await archivo.arrayBuffer());

    let optimizado: Buffer;

    try {
      optimizado = await sharp(original)
        .resize({
          width: 512,
          height: 512,
          fit: "inside",
          withoutEnlargement: true,
        })
        .png({ compressionLevel: 9 })
        .toBuffer();
    } catch {
      return {
        error:
          "No pudimos procesar el logo. Usa un PNG, JPG, WebP o SVG válido.",
      };
    }

    logoUrl = await guardarArchivo({
      contenido: optimizado,
      nombre: nombreArchivo,
      contentType: "image/png",
      prefijo: "branding",
    });
  }

  const logoAnterior = await prisma.configuracionNegocio.findUnique({
    where: { id: 1 },
    select: { logoUrl: true },
  });

  try {
    await prisma.configuracionNegocio.update({
      where: { id: 1 },
      data: {
        nombreComercial: parsed.data.nombreComercial,
        eslogan: parsed.data.eslogan ?? null,
        razonSocial: parsed.data.razonSocial ?? null,
        rfc: parsed.data.rfc ?? null,
        telefonoWhatsapp: parsed.data.telefonoWhatsapp,
        telefono: parsed.data.telefono ?? null,
        email: parsed.data.email ?? null,
        direccion: parsed.data.direccion ?? null,
        colonia: parsed.data.colonia ?? null,
        ciudad: parsed.data.ciudad ?? null,
        estado: parsed.data.estado ?? null,
        codigoPostal: parsed.data.codigoPostal ?? null,
        logoUrl,
        leyendaTicket: parsed.data.leyendaTicket ?? null,
      },
    });

    if (
      subioLogo &&
      logoAnterior?.logoUrl &&
      logoAnterior.logoUrl !== logoUrl
    ) {
      await eliminarArchivo(logoAnterior.logoUrl);
    }
  } catch (error) {
    console.error("[configuracion] Error al guardar:", error);
    return { error: "No se pudo guardar la configuración." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/tienda");
  revalidatePath("/agendar");
  revalidatePath("/carrito");
  revalidatePath("/manifest.webmanifest");

  return { success: "Configuración guardada. La identidad ya se actualizó." };
}
