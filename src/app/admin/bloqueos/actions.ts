"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { registrarAuditoria } from "@/lib/auditoria";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type BloqueoFormState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  groomerId: z.string().optional(),
  tipo: z.enum(["VACACIONES", "INCAPACIDAD", "FESTIVO", "OTRO"]),
  fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inicial inválida"),
  fechaFin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha final inválida"),
  todoElDia: z.boolean(),
  horaInicio: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  horaFin: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  motivo: z.string().trim().max(200).optional(),
});

function fechaUTC(fecha: string): Date {
  return new Date(`${fecha}T00:00:00.000Z`);
}

export async function crearBloqueo(
  _prevState: BloqueoFormState,
  formData: FormData,
): Promise<BloqueoFormState> {
  const user = await requireRole(["ADMIN"]);

  const parsed = schema.safeParse({
    groomerId: String(formData.get("groomerId") ?? "").trim() || undefined,
    tipo: formData.get("tipo"),
    fechaInicio: formData.get("fechaInicio"),
    fechaFin: formData.get("fechaFin"),
    todoElDia: formData.get("todoElDia") === "on",
    horaInicio:
      String(formData.get("horaInicio") ?? "").trim() || undefined,
    horaFin: String(formData.get("horaFin") ?? "").trim() || undefined,
    motivo: String(formData.get("motivo") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos del bloqueo.",
    };
  }

  const datos = parsed.data;

  if (datos.fechaFin < datos.fechaInicio) {
    return { error: "La fecha final no puede ser anterior a la inicial." };
  }

  if (!datos.todoElDia) {
    if (!datos.horaInicio || !datos.horaFin) {
      return {
        error: "Indica la hora de inicio y fin, o marca todo el día.",
      };
    }

    if (datos.horaInicio >= datos.horaFin) {
      return { error: "La hora final debe ser mayor que la inicial." };
    }
  }

  if (datos.groomerId) {
    const groomer = await prisma.usuario.findFirst({
      where: { id: datos.groomerId, rol: "GROOMER", activo: true },
      select: { id: true, nombre: true },
    });

    if (!groomer) return { error: "El groomer ya no está disponible." };
  }

  try {
    await prisma.bloqueoAgenda.create({
      data: {
        groomerId: datos.groomerId ?? null,
        tipo: datos.tipo,
        fechaInicio: fechaUTC(datos.fechaInicio),
        fechaFin: fechaUTC(datos.fechaFin),
        todoElDia: datos.todoElDia,
        horaInicio: datos.todoElDia ? null : datos.horaInicio,
        horaFin: datos.todoElDia ? null : datos.horaFin,
        motivo: datos.motivo ?? null,
        creadoPorId: user.id,
      },
    });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "bloqueo_crear",
      entidad: "BloqueoAgenda",
      detalle: {
        groomerId: datos.groomerId ?? null,
        tipo: datos.tipo,
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
        todoElDia: datos.todoElDia,
        horaInicio: datos.horaInicio ?? null,
        horaFin: datos.horaFin ?? null,
      },
    });
  } catch (error) {
    console.error("[bloqueos] Error al crear:", error);
    return { error: "No se pudo guardar el bloqueo." };
  }

  revalidatePath("/admin/bloqueos");
  revalidatePath("/admin/agenda");
  revalidatePath("/agendar");

  return { success: "Bloqueo creado. La agenda ya lo respeta." };
}

export async function eliminarBloqueo(formData: FormData) {
  const user = await requireRole(["ADMIN"]);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const bloqueo = await prisma.bloqueoAgenda.findUnique({
    where: { id },
    select: {
      id: true,
      tipo: true,
      fechaInicio: true,
      fechaFin: true,
      groomerId: true,
    },
  });

  if (!bloqueo) return;

  await prisma.bloqueoAgenda.delete({ where: { id } });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "bloqueo_eliminar",
    entidad: "BloqueoAgenda",
    entidadId: bloqueo.id,
    detalle: {
      tipo: bloqueo.tipo,
      fechaInicio: bloqueo.fechaInicio,
      fechaFin: bloqueo.fechaFin,
      groomerId: bloqueo.groomerId,
    },
  });

  revalidatePath("/admin/bloqueos");
  revalidatePath("/admin/agenda");
  revalidatePath("/agendar");
}
