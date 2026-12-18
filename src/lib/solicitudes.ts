import { prisma } from "@/lib/prisma";

export type LineaSolicitud = {
  tipo: "PRODUCTO" | "SERVICIO";
  productoId?: string;
  servicioId?: string;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  costoUnitario: number;
  subtotal: number;
};

export type ServicioCitaSolicitud = {
  servicioId: string;
  extras: { servicioId: string; precio: number; duracionMinutos: number }[];
  precioBase: number;
  duracionBase: number;
  precio: number;
  duracionMinutos: number;
  cantidad: number;
  mascotaNombre: string;
  especie: "PERRO" | "GATO" | "OTRO";
  tamano: "CHICO" | "MEDIANO" | "GRANDE" | "GIGANTE";
  groomerId: string | null;
  fechaHora: string;
};

export type DatosSolicitud = {
  lineas: LineaSolicitud[];
  serviciosCita: ServicioCitaSolicitud[];
  notas: string | null;
  metodo: "EFECTIVO" | "TRANSFERENCIA";
  bancoOrigen: string | null;
  cuentaId: number | null;
  cep: string | null;
  comprobanteUrl: string | null;
  apicepStatus: string | null;
  apicepValidationId: string | null;
  apicepRespuesta: unknown | null;
  pagoValidado: boolean;
};

export function leerDatosSolicitud(valor: unknown): DatosSolicitud {
  return valor as DatosSolicitud;
}

/**
 * Marca como expiradas las solicitudes vencidas y libera sus apartados de
 * horario y stock. Se ejecuta de forma perezosa al consultar agenda o panel.
 */
export async function limpiarSolicitudesExpiradas(): Promise<number> {
  const ahora = new Date();

  const expiradas = await prisma.solicitudCheckout.findMany({
    where: {
      estado: { in: ["PENDIENTE", "ENVIADA"] },
      expiraEn: { lt: ahora },
    },
    select: { id: true },
  });

  if (expiradas.length === 0) return 0;

  const ids = expiradas.map((solicitud) => solicitud.id);

  await prisma.$transaction([
    prisma.reservaTemporal.deleteMany({
      where: { solicitudId: { in: ids } },
    }),
    prisma.reservaStock.deleteMany({
      where: { solicitudId: { in: ids } },
    }),
    prisma.solicitudCheckout.updateMany({
      where: { id: { in: ids } },
      data: { estado: "EXPIRADA" },
    }),
  ]);

  return ids.length;
}

/** Libera los apartados de una solicitud que se cancela. */
export async function liberarReservasSolicitud(
  solicitudId: string,
): Promise<void> {
  await prisma.$transaction([
    prisma.reservaTemporal.deleteMany({ where: { solicitudId } }),
    prisma.reservaStock.deleteMany({ where: { solicitudId } }),
  ]);
}
