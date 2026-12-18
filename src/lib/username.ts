export const USERNAME_REGEX = /^[a-z0-9._-]{3,40}$/;

export function normalizarUsername(valor: string): string {
  return valor.trim().toLowerCase();
}

export function validarUsername(valor: string): string | null {
  if (!USERNAME_REGEX.test(valor)) {
    return "El usuario debe tener entre 3 y 40 caracteres y usar solo letras minúsculas, números, punto, guion o guion bajo.";
  }

  return null;
}
