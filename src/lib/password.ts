/**
 * Reglas mínimas para contraseñas nuevas.
 * Devuelve un mensaje de error o null si la contraseña es válida.
 */
export function validarPasswordSegura(password: string): string | null {
  if (password.length < 8) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }

  if (!/[A-Za-zÁÉÍÓÚÜáéíóúüÑñ]/.test(password) || !/\d/.test(password)) {
    return "La contraseña debe incluir al menos una letra y un número.";
  }

  return null;
}
