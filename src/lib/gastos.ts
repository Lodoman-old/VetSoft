import type { MetodoPagoGasto } from "@/generated/prisma/enums";

export const METODOS_GASTO: {
  value: MetodoPagoGasto;
  label: string;
}[] = [
  { value: "EFECTIVO", label: "Efectivo" },
  { value: "TRANSFERENCIA", label: "Transferencia" },
  { value: "TARJETA", label: "Tarjeta" },
  { value: "OTRO", label: "Otro" },
];

export const METODO_GASTO_LABEL: Record<MetodoPagoGasto, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  TARJETA: "Tarjeta",
  OTRO: "Otro",
};

export function fechaUTCGasto(fecha: string): Date {
  return new Date(`${fecha}T00:00:00.000Z`);
}

export function fechaGastoISO(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export function formatearFechaGasto(fecha: Date): string {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(fecha);
}
