import { randomInt } from "node:crypto";

const MINUTOS_VIGENCIA = 30;

export function generarCodigoVerificacion(): string {
  return String(randomInt(100000, 1000000));
}

export function fechaExpiracionVerificacion(desde = new Date()): Date {
  return new Date(desde.getTime() + MINUTOS_VIGENCIA * 60_000);
}

export function verificacionVigente(expiraEn: Date): boolean {
  return expiraEn.getTime() > Date.now();
}

export { MINUTOS_VIGENCIA };
