/**
 * Normaliza teléfonos mexicanos a E.164 (+52 + 10 dígitos).
 * Acepta 10 dígitos, +52, +521 y formatos con espacios/guiones.
 */
export function normalizarTelefonoMx(valor: string): string | null {
  const digitos = valor.replace(/\D/g, "");

  if (digitos.length === 10) return `+52${digitos}`;
  if (digitos.length === 12 && digitos.startsWith("52")) {
    return `+52${digitos.slice(2)}`;
  }
  if (digitos.length === 13 && digitos.startsWith("521")) {
    return `+52${digitos.slice(3)}`;
  }

  return null;
}

export function variantesTelefonoMx(normalizado: string): string[] {
  const digitos = normalizado.replace(/\D/g, "").slice(-10);
  return [normalizado, `+521${digitos}`, `+52${digitos}`, digitos];
}

export function telefonoVisible(telefono: string | null | undefined): string {
  if (!telefono) return "Sin teléfono";
  const digitos = telefono.replace(/\D/g, "").slice(-10);
  return digitos.replace(/(\d{2})(\d{4})(\d{4})/, "$1 $2 $3");
}
