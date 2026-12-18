/** Construye un enlace de WhatsApp con el teléfono en formato E.164. */
export function whatsappUrl(telefono: string, mensaje?: string): string {
  const numero = telefono.replace(/\D/g, "");
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : "";
  return `https://wa.me/${numero}${texto}`;
}
