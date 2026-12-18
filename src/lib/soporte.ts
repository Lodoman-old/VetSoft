import type { Branding } from "@/lib/branding";
import { whatsappUrl } from "@/lib/whatsapp";

export type Soporte = {
  nombre: string;
  whatsapp: string | null;
  email: string | null;
  horario: string | null;
  whatsappUrl: string | null;
  configurado: boolean;
};

/**
 * Contacto de soporte. Si no se capturó uno específico, usa el WhatsApp y el
 * correo del negocio como respaldo.
 */
export function resolverSoporte(
  branding: Pick<
    Branding,
    | "nombreComercial"
    | "telefonoWhatsapp"
    | "email"
    | "soporteNombre"
    | "soporteWhatsapp"
    | "soporteEmail"
    | "soporteHorario"
  >,
): Soporte {
  const whatsapp = branding.soporteWhatsapp?.trim() || branding.telefonoWhatsapp;
  const email = branding.soporteEmail?.trim() || branding.email;
  const configurado = Boolean(
    branding.soporteNombre ||
      branding.soporteWhatsapp ||
      branding.soporteEmail ||
      branding.soporteHorario,
  );

  return {
    nombre: branding.soporteNombre?.trim() || "Atención al cliente",
    whatsapp: whatsapp || null,
    email: email || null,
    horario: branding.soporteHorario?.trim() || null,
    whatsappUrl: whatsapp
      ? whatsappUrl(whatsapp, "Hola, necesito ayuda con el sistema.")
      : null,
    configurado,
  };
}
