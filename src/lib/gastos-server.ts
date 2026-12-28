import { prisma } from "@/lib/prisma";

/**
 * Busca la caja abierta para ligar un gasto en efectivo.
 * Prefiere la caja del usuario actual; si no tiene, usa cualquier caja abierta.
 */
export async function obtenerCajaAbiertaParaGasto(usuarioId: string) {
  const select = {
    id: true,
    fechaApertura: true,
    usuario: { select: { nombre: true } },
  } as const;

  const propia = await prisma.corteCaja.findFirst({
    where: { usuarioId, estado: "ABIERTA" },
    orderBy: { fechaApertura: "desc" },
    select,
  });

  if (propia) return propia;

  return prisma.corteCaja.findFirst({
    where: { estado: "ABIERTA" },
    orderBy: { fechaApertura: "desc" },
    select,
  });
}
