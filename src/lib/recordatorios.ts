import { getBranding } from "@/lib/branding";
import { formatDateShort, formatTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { enviarPushEquipo } from "@/lib/push";

const HORAS_INICIAL = 24;
const HORAS_FINAL = 2;
const HORAS_REAVISO = 6;

/**
 * Crea la cola de recordatorios de las próximas 25 horas y avisa al equipo de
 * los que ya vencieron. No envía WhatsApp automático: deja el enlace listo en
 * /admin/recordatorios para que el equipo lo mande.
 */
export async function prepararRecordatorios(): Promise<{
  creados: number;
  notificados: number;
}> {
  const ahora = new Date();
  const hasta = new Date(ahora.getTime() + 25 * 60 * 60_000);

  const citas = await prisma.cita.findMany({
    where: {
      fechaHoraInicio: { gt: ahora, lte: hasta },
      estado: { in: ["AGENDADA", "EN_RECEPCION"] },
    },
    select: {
      id: true,
      fechaHoraInicio: true,
      cliente: { select: { nombre: true, telefonoWhatsapp: true } },
      mascota: { select: { nombre: true } },
      groomer: { select: { nombre: true } },
    },
  });

  const registros = citas.flatMap((cita) => [
    {
      citaId: cita.id,
      tipo: "INICIAL" as const,
      programadoPara: new Date(
        cita.fechaHoraInicio.getTime() - HORAS_INICIAL * 60 * 60_000,
      ),
    },
    {
      citaId: cita.id,
      tipo: "FINAL" as const,
      programadoPara: new Date(
        cita.fechaHoraInicio.getTime() - HORAS_FINAL * 60 * 60_000,
      ),
    },
  ]);

  if (registros.length > 0) {
    await prisma.recordatorioCita.createMany({
      data: registros,
      skipDuplicates: true,
    });
  }

  const limiteReaviso = new Date(
    ahora.getTime() - HORAS_REAVISO * 60 * 60_000,
  );

  const pendientes = await prisma.recordatorioCita.findMany({
    where: {
      estado: "PENDIENTE",
      programadoPara: { lte: ahora },
      OR: [
        { notificadoEn: null },
        { notificadoEn: { lt: limiteReaviso } },
      ],
    },
    orderBy: { programadoPara: "asc" },
    take: 50,
    include: {
      cita: {
        include: {
          cliente: { select: { nombre: true, telefonoWhatsapp: true } },
          mascota: { select: { nombre: true } },
          groomer: { select: { nombre: true } },
        },
      },
    },
  });

  if (pendientes.length > 0) {
    const branding = await getBranding();

    for (const recordatorio of pendientes) {
      const etiqueta =
        recordatorio.tipo === "INICIAL" ? "24 horas" : "2 horas";
      const hora = formatTime(
        recordatorio.cita.fechaHoraInicio,
        branding.zonaHoraria,
      );
      const fecha = formatDateShort(
        recordatorio.cita.fechaHoraInicio,
        branding.zonaHoraria,
      );

      await enviarPushEquipo({
        title: `Recordatorio ${etiqueta} · ${recordatorio.cita.mascota.nombre}`,
        body: `${recordatorio.cita.cliente.nombre} · ${fecha} ${hora}. Prepara el mensaje de WhatsApp.`,
        url: "/admin/recordatorios",
        tag: `recordatorio-${recordatorio.id}`,
      });

      await prisma.recordatorioCita.update({
        where: { id: recordatorio.id },
        data: { notificadoEn: new Date() },
      });
    }
  }

  return {
    creados: registros.length,
    notificados: pendientes.length,
  };
}
