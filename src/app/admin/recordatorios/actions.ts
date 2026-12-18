"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import { prepararRecordatorios } from "@/lib/recordatorios";

export async function marcarRecordatorioEnviado(formData: FormData) {
  const user = await requireRole(["ADMIN", "CASHIER", "GROOMER"]);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const recordatorio = await prisma.recordatorioCita.findUnique({
    where: { id },
    select: { id: true, citaId: true, tipo: true, estado: true },
  });

  if (!recordatorio || recordatorio.estado !== "PENDIENTE") return;

  await prisma.$transaction([
    prisma.recordatorioCita.update({
      where: { id },
      data: { estado: "ENVIADO", enviadoEn: new Date() },
    }),
    prisma.cita.update({
      where: { id: recordatorio.citaId },
      data:
        recordatorio.tipo === "INICIAL"
          ? { recordatorioInicialEnviado: true }
          : { recordatorioFinalEnviado: true },
    }),
  ]);

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "recordatorio_enviado",
    entidad: "RecordatorioCita",
    entidadId: recordatorio.id,
    detalle: { tipo: recordatorio.tipo },
  });

  revalidatePath("/admin/recordatorios");
  revalidatePath("/admin/agenda");
}

export async function ejecutarRecordatorios() {
  await requireRole(["ADMIN", "CASHIER"]);
  await prepararRecordatorios();
  revalidatePath("/admin/recordatorios");
}
