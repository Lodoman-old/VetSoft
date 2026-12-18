"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDisponibilidad, validarGroomerEnHorario } from "@/lib/agenda";
import { requireUser } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { getBranding } from "@/lib/branding";
import { parseISODate, zonedDateTimeToUtc } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import type { EstadoCita } from "@/generated/prisma/enums";

export type CitaFormState = {
  error?: string;
  success?: string;
};

const crearCitaSchema = z.object({
  clienteId: z.string().min(1, "Selecciona un cliente"),
  mascotaId: z.string().min(1, "Selecciona una mascota"),
  servicioId: z.string().min(1, "Selecciona un servicio"),
  tamano: z.enum(["CHICO", "MEDIANO", "GRANDE", "GIGANTE"]),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  groomerId: z.string().optional(),
  notas: z.string().trim().max(1000).optional(),
});

const reagendarSchema = z.object({
  id: z.string().min(1),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  groomerId: z.string().optional(),
});

function folioCita(): string {
  return `C-${new Date()
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

function partesHora(hora: string): { hour: number; minute: number } | null {
  const [horas, minutos] = hora.split(":").map(Number);
  if (horas < 0 || horas > 23 || minutos < 0 || minutos > 59) return null;
  return { hour: horas, minute: minutos };
}

const TRANSICIONES: Record<string, EstadoCita[]> = {
  AGENDADA: ["EN_RECEPCION", "CANCELADA", "NO_ASISTIO"],
  EN_RECEPCION: ["EN_PROCESO"],
  EN_PROCESO: ["LISTA_ENTREGA"],
  LISTA_ENTREGA: [],
  COBRADA: [],
  CANCELADA: [],
  NO_ASISTIO: [],
};

export async function actualizarEstadoCita(formData: FormData) {
  const user = await requireUser();

  const id = String(formData.get("id") ?? "");
  const nuevoEstado = String(formData.get("estado") ?? "") as EstadoCita;

  if (!id) return;

  const cita = await prisma.cita.findUnique({
    where: { id },
    select: { id: true, estado: true },
  });

  if (!cita) return;

  const permitidos = TRANSICIONES[cita.estado] ?? [];
  if (!permitidos.includes(nuevoEstado)) return;

  await prisma.cita.update({
    where: { id: cita.id },
    data: { estado: nuevoEstado },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "cita_estado",
    entidad: "Cita",
    entidadId: cita.id,
    detalle: { anterior: cita.estado, nuevo: nuevoEstado },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  revalidatePath(`/admin/citas/${cita.id}`);
}

export async function asignarGroomerCita(formData: FormData) {
  const user = await requireUser();

  const id = String(formData.get("id") ?? "");
  const groomerId = String(formData.get("groomerId") ?? "").trim();

  if (!id) return;

  const cita = await prisma.cita.findUnique({
    where: { id },
    select: {
      id: true,
      fechaHoraInicio: true,
      fechaHoraFin: true,
    },
  });

  if (!cita) return;

  if (groomerId) {
    const groomer = await prisma.usuario.findFirst({
      where: { id: groomerId, rol: "GROOMER", activo: true },
      select: { id: true },
    });

    if (!groomer) return;

    const validacion = await validarGroomerEnHorario(
      groomerId,
      cita.fechaHoraInicio,
      cita.fechaHoraFin,
      cita.id,
    );

    if (!validacion.ok) {
      redirect(
        `/admin/citas/${cita.id}?error=${encodeURIComponent(validacion.motivo)}`,
      );
    }

    const choque = await prisma.cita.count({
      where: {
        id: { not: cita.id },
        groomerId,
        estado: { notIn: ["CANCELADA", "NO_ASISTIO"] },
        fechaHoraInicio: { lt: cita.fechaHoraFin },
        fechaHoraFin: { gt: cita.fechaHoraInicio },
      },
    });

    if (choque > 0) {
      redirect(
        `/admin/citas/${cita.id}?error=${encodeURIComponent(
          "Ese horario ya está ocupado para el groomer.",
        )}`,
      );
    }
  }

  await prisma.cita.update({
    where: { id: cita.id },
    data: { groomerId: groomerId || null },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "cita_groomer",
    entidad: "Cita",
    entidadId: cita.id,
    detalle: { groomerId: groomerId || null },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  revalidatePath(`/admin/citas/${cita.id}`);
}

export async function crearCitaManual(
  _prevState: CitaFormState,
  formData: FormData,
): Promise<CitaFormState> {
  const user = await requireUser();

  const parsed = crearCitaSchema.safeParse({
    clienteId: formData.get("clienteId"),
    mascotaId: formData.get("mascotaId"),
    servicioId: formData.get("servicioId"),
    tamano: formData.get("tamano"),
    fecha: formData.get("fecha"),
    hora: formData.get("hora"),
    groomerId: String(formData.get("groomerId") ?? "").trim() || undefined,
    notas: String(formData.get("notas") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos de la cita.",
    };
  }

  const datos = parsed.data;
  const partes = partesHora(datos.hora);

  if (!partes) return { error: "La hora no es válida." };

  const [cliente, mascota, servicio, branding] = await Promise.all([
    prisma.cliente.findFirst({
      where: { id: datos.clienteId, activo: true },
      select: { id: true },
    }),
    prisma.mascota.findFirst({
      where: {
        id: datos.mascotaId,
        clienteId: datos.clienteId,
        activo: true,
      },
      select: { id: true },
    }),
    prisma.servicio.findFirst({
      where: { id: datos.servicioId, activo: true },
      include: { precios: true },
    }),
    getBranding(),
  ]);

  if (!cliente) return { error: "El cliente ya no está disponible." };
  if (!mascota) return { error: "La mascota no pertenece a ese cliente." };
  if (!servicio) return { error: "El servicio ya no está disponible." };

  const precioTamano = servicio.precios.find(
    (precio) => precio.tamano === datos.tamano,
  );
  const precio = (precioTamano?.precio ?? servicio.precioBase).toNumber();
  const duracion = precioTamano?.duracionMinutos ?? servicio.duracionMinutos;

  let inicio: Date;
  let fin: Date;

  try {
    inicio = zonedDateTimeToUtc(
      { ...parseISODate(datos.fecha), ...partes },
      branding.zonaHoraria,
    );
    fin = new Date(inicio.getTime() + duracion * 60_000);
  } catch {
    return { error: "La fecha u hora no es válida." };
  }

  if (inicio.getTime() < Date.now()) {
    return { error: "La cita no puede quedar en el pasado." };
  }

  const disponibilidad = await getDisponibilidad(
    datos.fecha,
    duracion,
    datos.groomerId,
  );

  if (!disponibilidad.abierto) {
    return {
      error:
        disponibilidad.motivo ?? "Ese día no tiene horario disponible.",
    };
  }

  const slot = disponibilidad.slots.find(
    (opcion) =>
      Math.abs(new Date(opcion.inicioISO).getTime() - inicio.getTime()) <
      60_000,
  );

  if (!slot || !slot.disponible) {
    return {
      error:
        "Ese horario ya está ocupado o no está dentro del horario de atención.",
    };
  }

  let citaId: string;

  try {
    const cita = await prisma.cita.create({
      data: {
        folio: folioCita(),
        clienteId: datos.clienteId,
        mascotaId: datos.mascotaId,
        groomerId: datos.groomerId ?? null,
        fechaHoraInicio: inicio,
        fechaHoraFin: fin,
        estado: "AGENDADA",
        origen: "ADMIN",
        notasCliente: datos.notas ?? null,
        notasInternas: datos.notas ?? null,
        totalEstimado: precio,
        servicios: {
          create: [
            {
              servicioId: servicio.id,
              precio,
              duracionMinutos: duracion,
            },
          ],
        },
      },
      select: { id: true },
    });

    citaId = cita.id;

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "cita_crear",
      entidad: "Cita",
      entidadId: cita.id,
      detalle: {
        clienteId: datos.clienteId,
        mascotaId: datos.mascotaId,
        fecha: datos.fecha,
        hora: datos.hora,
      },
    });
  } catch (error) {
    console.error("[citas] Error al crear cita manual:", error);
    return { error: "No se pudo crear la cita." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  redirect(`/admin/citas/${citaId}`);
}

export async function reagendarCita(
  _prevState: CitaFormState,
  formData: FormData,
): Promise<CitaFormState> {
  const user = await requireUser();

  const parsed = reagendarSchema.safeParse({
    id: formData.get("id"),
    fecha: formData.get("fecha"),
    hora: formData.get("hora"),
    groomerId: String(formData.get("groomerId") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa la nueva fecha y hora.",
    };
  }

  const datos = parsed.data;
  const partes = partesHora(datos.hora);

  if (!partes) return { error: "La hora no es válida." };

  const [cita, branding] = await Promise.all([
    prisma.cita.findUnique({
      where: { id: datos.id },
      select: {
        id: true,
        estado: true,
        fechaHoraInicio: true,
        groomerId: true,
        servicios: { select: { duracionMinutos: true } },
      },
    }),
    getBranding(),
  ]);

  if (!cita) return { error: "La cita no existe." };
  if (["COBRADA", "CANCELADA", "NO_ASISTIO"].includes(cita.estado)) {
    return { error: "Esta cita ya no se puede reagendar." };
  }

  const duracion = cita.servicios.reduce(
    (total, servicio) => total + servicio.duracionMinutos,
    0,
  );

  if (duracion <= 0) return { error: "La cita no tiene servicios válidos." };

  let inicio: Date;
  let fin: Date;

  try {
    inicio = zonedDateTimeToUtc(
      { ...parseISODate(datos.fecha), ...partes },
      branding.zonaHoraria,
    );
    fin = new Date(inicio.getTime() + duracion * 60_000);
  } catch {
    return { error: "La fecha u hora no es válida." };
  }

  if (inicio.getTime() < Date.now()) {
    return { error: "No puedes reagendar al pasado." };
  }

  if (datos.groomerId) {
    const validacion = await validarGroomerEnHorario(
      datos.groomerId,
      inicio,
      fin,
      cita.id,
    );

    if (!validacion.ok) {
      return { error: validacion.motivo };
    }
  }

  const mismoHorario =
    inicio.getTime() === cita.fechaHoraInicio.getTime() &&
    (datos.groomerId ?? null) === cita.groomerId;

  if (!mismoHorario) {
    const config = await prisma.configuracionNegocio.findUnique({
      where: { id: 1 },
      select: { capacidadSimultanea: true },
    });
    const capacidad = Math.max(1, config?.capacidadSimultanea ?? 2);
    const filtroBase = {
      fechaHoraInicio: { lt: fin },
      fechaHoraFin: { gt: inicio },
    };

    const [citas, reservas] = await Promise.all([
      prisma.cita.count({
        where: {
          ...filtroBase,
          id: { not: cita.id },
          estado: { notIn: ["CANCELADA", "NO_ASISTIO"] },
          ...(datos.groomerId ? { groomerId: datos.groomerId } : {}),
        },
      }),
      prisma.reservaTemporal.count({
        where: {
          ...filtroBase,
          expiraEn: { gt: new Date() },
          ...(datos.groomerId ? { groomerId: datos.groomerId } : {}),
        },
      }),
    ]);

    const limite = datos.groomerId ? 1 : capacidad;

    if (citas + reservas >= limite) {
      return { error: "Ese horario ya está ocupado. Elige otro." };
    }
  }

  await prisma.cita.update({
    where: { id: cita.id },
    data: {
      fechaHoraInicio: inicio,
      fechaHoraFin: fin,
      groomerId: datos.groomerId ?? null,
    },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "cita_reagendar",
    entidad: "Cita",
    entidadId: cita.id,
    detalle: {
      fecha: datos.fecha,
      hora: datos.hora,
      groomerId: datos.groomerId ?? null,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  revalidatePath(`/admin/citas/${cita.id}`);

  return { success: "Cita reagendada." };
}
