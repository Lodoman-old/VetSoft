import { EstadoCita } from "@/generated/prisma/enums";
import { getBranding } from "@/lib/branding";
import {
  addDaysISO,
  getDayRange,
  getTodayISO,
  getWeekdayFromISO,
  parseISODate,
  zonedDateTimeToUtc,
} from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { limpiarSolicitudesExpiradas } from "@/lib/solicitudes";

export type SlotDisponibilidad = {
  inicioISO: string;
  hora: string;
  ocupados: number;
  disponible: boolean;
};

export type Disponibilidad = {
  fecha: string;
  abierto: boolean;
  motivo?: string;
  zonaHoraria: string;
  capacidad: number;
  duracionMinutos: number;
  horario: { abre: string; cierra: string } | null;
  groomerId: string | null;
  groomerNombre: string | null;
  slots: SlotDisponibilidad[];
};

function minutosDesdeHora(hora: string): number {
  const [horas, minutos] = hora.split(":").map(Number);
  return horas * 60 + minutos;
}

function minutosLocales(fecha: Date, timeZone: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(fecha);

  const hora = Number(
    partes.find((parte) => parte.type === "hour")?.value ?? 0,
  );
  const minuto = Number(
    partes.find((parte) => parte.type === "minute")?.value ?? 0,
  );

  return (hora === 24 ? 0 : hora) * 60 + minuto;
}

/** Indica si una cita se cruza con el horario de comida del groomer. */
export async function citaCruzaComidaGroomer(
  groomerId: string,
  inicio: Date,
  fin: Date,
): Promise<boolean> {
  const branding = await getBranding();
  const fecha = getTodayISO(branding.zonaHoraria, inicio);
  const diaSemana = getWeekdayFromISO(fecha);

  const horario = await prisma.horarioGroomer.findUnique({
    where: {
      groomerId_diaSemana: {
        groomerId,
        diaSemana,
      },
    },
    select: { comidaInicio: true, comidaFin: true },
  });

  if (!horario?.comidaInicio || !horario?.comidaFin) return false;

  const comidaInicio = minutosDesdeHora(horario.comidaInicio);
  const comidaFin = minutosDesdeHora(horario.comidaFin);
  const inicioMinutos = minutosLocales(inicio, branding.zonaHoraria);
  const finMinutos = minutosLocales(fin, branding.zonaHoraria);

  return inicioMinutos < comidaFin && finMinutos > comidaInicio;
}

function horaDesdeMinutos(total: number): string {
  const horas = Math.floor(total / 60);
  const minutos = total % 60;
  return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(
    2,
    "0",
  )}`;
}

function fechaDateParaISO(fecha: string): Date {
  return new Date(`${fecha}T00:00:00.000Z`);
}

function intervalosParciales(
  bloqueos: {
    todoElDia: boolean;
    horaInicio: string | null;
    horaFin: string | null;
  }[],
): { inicio: number; fin: number }[] {
  return bloqueos
    .filter(
      (bloqueo) =>
        !bloqueo.todoElDia && bloqueo.horaInicio && bloqueo.horaFin,
    )
    .map((bloqueo) => ({
      inicio: minutosDesdeHora(bloqueo.horaInicio!),
      fin: minutosDesdeHora(bloqueo.horaFin!),
    }));
}

function motivoBloqueo(bloqueo: {
  motivo: string | null;
  tipo: string;
}): string {
  const etiquetas: Record<string, string> = {
    VACACIONES: "Vacaciones",
    INCAPACIDAD: "Incapacidad",
    FESTIVO: "Día festivo",
    OTRO: "Bloqueo de agenda",
  };

  const base = etiquetas[bloqueo.tipo] ?? "Bloqueo de agenda";
  return bloqueo.motivo ? `${base}: ${bloqueo.motivo}` : base;
}

export type ResultadoValidacionGroomer =
  | { ok: true }
  | { ok: false; motivo: string };

/**
 * Valida que un groomer pueda atender una cita concreta.
 * Considera horario semanal, comida, bloqueos (negocio o groomer) y el
 * máximo de citas por día.
 */
export async function validarGroomerEnHorario(
  groomerId: string,
  inicio: Date,
  fin: Date,
  excluirCitaId?: string,
): Promise<ResultadoValidacionGroomer> {
  const branding = await getBranding();
  const fecha = getTodayISO(branding.zonaHoraria, inicio);
  const diaSemana = getWeekdayFromISO(fecha);
  const dia = fechaDateParaISO(fecha);
  const { start, end } = getDayRange(fecha, branding.zonaHoraria);

  const [groomer, horario, bloqueos, citasDia] = await Promise.all([
    prisma.usuario.findFirst({
      where: { id: groomerId, rol: "GROOMER", activo: true },
      select: { id: true, citasMaximasDia: true },
    }),
    prisma.horarioGroomer.findUnique({
      where: { groomerId_diaSemana: { groomerId, diaSemana } },
      select: {
        abre: true,
        cierra: true,
        cerrado: true,
        comidaInicio: true,
        comidaFin: true,
      },
    }),
    prisma.bloqueoAgenda.findMany({
      where: {
        fechaInicio: { lte: dia },
        fechaFin: { gte: dia },
        OR: [{ groomerId: null }, { groomerId }],
      },
      select: {
        todoElDia: true,
        horaInicio: true,
        horaFin: true,
        motivo: true,
        tipo: true,
      },
    }),
    prisma.cita.count({
      where: {
        ...(excluirCitaId ? { id: { not: excluirCitaId } } : {}),
        groomerId,
        estado: { notIn: [EstadoCita.CANCELADA, EstadoCita.NO_ASISTIO] },
        fechaHoraInicio: { gte: start, lt: end },
      },
    }),
  ]);

  if (!groomer) {
    return { ok: false, motivo: "El groomer ya no está disponible." };
  }

  const bloqueoDia = bloqueos.find((bloqueo) => bloqueo.todoElDia);
  if (bloqueoDia) {
    return { ok: false, motivo: motivoBloqueo(bloqueoDia) };
  }

  if (!horario || horario.cerrado) {
    return { ok: false, motivo: "El groomer no trabaja este día." };
  }

  const inicioMinutos = minutosLocales(inicio, branding.zonaHoraria);
  const finMinutos = minutosLocales(fin, branding.zonaHoraria);

  if (
    inicioMinutos < minutosDesdeHora(horario.abre) ||
    finMinutos > minutosDesdeHora(horario.cierra)
  ) {
    return {
      ok: false,
      motivo: "Ese horario queda fuera del horario del groomer.",
    };
  }

  if (horario.comidaInicio && horario.comidaFin) {
    const comidaInicio = minutosDesdeHora(horario.comidaInicio);
    const comidaFin = minutosDesdeHora(horario.comidaFin);

    if (inicioMinutos < comidaFin && finMinutos > comidaInicio) {
      return {
        ok: false,
        motivo: "Ese horario se cruza con la comida del groomer.",
      };
    }
  }

  for (const bloqueo of bloqueos) {
    if (bloqueo.todoElDia || !bloqueo.horaInicio || !bloqueo.horaFin) {
      continue;
    }

    const bloqueoInicio = minutosDesdeHora(bloqueo.horaInicio);
    const bloqueoFin = minutosDesdeHora(bloqueo.horaFin);

    if (inicioMinutos < bloqueoFin && finMinutos > bloqueoInicio) {
      return { ok: false, motivo: motivoBloqueo(bloqueo) };
    }
  }

  if (
    groomer.citasMaximasDia > 0 &&
    citasDia >= groomer.citasMaximasDia
  ) {
    return {
      ok: false,
      motivo: `El groomer ya alcanzó su límite de ${groomer.citasMaximasDia} citas para ese día.`,
    };
  }

  return { ok: true };
}

/**
 * Calcula la disponibilidad de un día completo.
 *
 * Regla de ocupación:
 * - Cada cita ocupa una estación durante toda su duración (inicio → fin).
 * - Un horario está disponible si las citas traslapadas son menos que
 *   `capacidadSimultanea` (mesas/groomers activos).
 * - Se respetan horarios de atención, días cerrados, duración del servicio,
 *   anticipación mínima y ventana máxima de reserva.
 */
export async function getDisponibilidad(
  fecha: string,
  duracionMinutos: number,
  groomerId?: string | null,
): Promise<Disponibilidad> {
  await limpiarSolicitudesExpiradas();

  const config = await prisma.configuracionNegocio.findUnique({
    where: { id: 1 },
    select: {
      zonaHoraria: true,
      capacidadSimultanea: true,
      duracionBloqueMinutos: true,
      anticipacionMinimaMinutos: true,
      diasMaximosReserva: true,
    },
  });

  const zonaHoraria = config?.zonaHoraria ?? "America/Mexico_City";
  const capacidadGlobal = Math.max(1, config?.capacidadSimultanea ?? 2);
  const bloque = Math.max(15, config?.duracionBloqueMinutos ?? 30);
  const anticipacion = Math.max(0, config?.anticipacionMinimaMinutos ?? 60);
  const diasMaximos = Math.max(1, config?.diasMaximosReserva ?? 60);
  const duracion = Math.max(15, Math.min(duracionMinutos, 480));

  const groomer = groomerId
    ? await prisma.usuario.findFirst({
        where: { id: groomerId, rol: "GROOMER", activo: true },
        select: { id: true, nombre: true, citasMaximasDia: true },
      })
    : null;

  const respuesta: Disponibilidad = {
    fecha,
    abierto: false,
    zonaHoraria,
    capacidad: groomer ? 1 : capacidadGlobal,
    duracionMinutos: duracion,
    horario: null,
    groomerId: groomer?.id ?? null,
    groomerNombre: groomer?.nombre ?? null,
    slots: [],
  };

  if (groomerId && !groomer) {
    return { ...respuesta, motivo: "El groomer ya no está disponible." };
  }

  try {
    parseISODate(fecha);
  } catch {
    return { ...respuesta, motivo: "La fecha no es válida." };
  }

  const hoy = getTodayISO(zonaHoraria);

  if (fecha < hoy) {
    return { ...respuesta, motivo: "La fecha ya pasó." };
  }

  if (fecha > addDaysISO(hoy, diasMaximos)) {
    return {
      ...respuesta,
      motivo: `Solo puedes reservar hasta ${diasMaximos} días adelante.`,
    };
  }

  const diaSemana = getWeekdayFromISO(fecha);
  const dia = fechaDateParaISO(fecha);

  const bloqueosNegocio = await prisma.bloqueoAgenda.findMany({
    where: {
      groomerId: null,
      fechaInicio: { lte: dia },
      fechaFin: { gte: dia },
    },
    select: {
      todoElDia: true,
      horaInicio: true,
      horaFin: true,
      motivo: true,
      tipo: true,
    },
  });

  const bloqueoNegocioDia = bloqueosNegocio.find(
    (bloqueo) => bloqueo.todoElDia,
  );

  if (bloqueoNegocioDia) {
    return { ...respuesta, motivo: motivoBloqueo(bloqueoNegocioDia) };
  }

  let bloqueosGroomer: typeof bloqueosNegocio = [];
  let groomersDisponiblesDia: {
    id: string;
    horariosGroomer: { abre: string; cierra: string; cerrado: boolean }[];
    bloqueosAgenda: {
      todoElDia: boolean;
      horaInicio: string | null;
      horaFin: string | null;
    }[];
  }[] = [];

  if (groomer) {
    bloqueosGroomer = await prisma.bloqueoAgenda.findMany({
      where: {
        groomerId: groomer.id,
        fechaInicio: { lte: dia },
        fechaFin: { gte: dia },
      },
      select: {
        todoElDia: true,
        horaInicio: true,
        horaFin: true,
        motivo: true,
        tipo: true,
      },
    });

    const bloqueoGroomerDia = bloqueosGroomer.find(
      (bloqueo) => bloqueo.todoElDia,
    );

    if (bloqueoGroomerDia) {
      return { ...respuesta, motivo: motivoBloqueo(bloqueoGroomerDia) };
    }
  } else {
    // Sin groomer seleccionado la capacidad baja si hay groomers de
    // vacaciones/incapacidad, sin horario ese día o que ya llegaron a su
    // límite diario.
    const { start: inicioDiaCheck, end: finDiaCheck } = getDayRange(
      fecha,
      zonaHoraria,
    );

    const groomersActivos = await prisma.usuario.findMany({
      where: { rol: "GROOMER", activo: true },
      select: {
        id: true,
        citasMaximasDia: true,
        horariosGroomer: {
          where: { diaSemana },
          select: { abre: true, cierra: true, cerrado: true },
        },
        bloqueosAgenda: {
          where: {
            fechaInicio: { lte: dia },
            fechaFin: { gte: dia },
          },
          select: {
            todoElDia: true,
            horaInicio: true,
            horaFin: true,
          },
        },
        _count: {
          select: {
            citasComoGroomer: {
              where: {
                estado: {
                  notIn: [EstadoCita.CANCELADA, EstadoCita.NO_ASISTIO],
                },
                fechaHoraInicio: { gte: inicioDiaCheck, lt: finDiaCheck },
              },
            },
          },
        },
      },
    });

    if (groomersActivos.length > 0) {
      const disponibles = groomersActivos.filter((item) => {
        const horarioDia = item.horariosGroomer[0];
        const alMaximo =
          item.citasMaximasDia > 0 &&
          item._count.citasComoGroomer >= item.citasMaximasDia;

        return (
          horarioDia &&
          !horarioDia.cerrado &&
          !item.bloqueosAgenda.some((bloqueo) => bloqueo.todoElDia) &&
          !alMaximo
        );
      });

      if (disponibles.length === 0) {
        return {
          ...respuesta,
          motivo:
            "No hay groomers disponibles este día: están bloqueados o ya alcanzaron su límite de citas.",
        };
      }

      groomersDisponiblesDia = disponibles;
      respuesta.capacidad = Math.min(capacidadGlobal, disponibles.length);
    }
  }

  const intervalosBloqueados = intervalosParciales([
    ...bloqueosNegocio,
    ...bloqueosGroomer,
  ]);

  const [horario, diaCerrado] = await Promise.all([
    groomer
      ? prisma.horarioGroomer.findUnique({
          where: {
            groomerId_diaSemana: {
              groomerId: groomer.id,
              diaSemana,
            },
          },
        })
      : prisma.horarioAtencion.findFirst({
          where: { configuracionId: 1, diaSemana },
        }),
    prisma.diaCerrado.findFirst({
      where: {
        configuracionId: 1,
        fecha: new Date(`${fecha}T00:00:00.000Z`),
      },
    }),
  ]);

  if (diaCerrado) {
    return {
      ...respuesta,
      motivo: diaCerrado.motivo
        ? `Cerrado: ${diaCerrado.motivo}`
        : "Cerrado por día festivo.",
    };
  }

  if (!horario || horario.cerrado) {
    return {
      ...respuesta,
      motivo: groomer
        ? "El groomer no trabaja este día."
        : "Cerrado este día.",
    };
  }

  const abre = minutosDesdeHora(horario.abre);
  const cierra = minutosDesdeHora(horario.cierra);
  const ventana = cierra - abre;
  const comidaInicio =
    "comidaInicio" in horario && horario.comidaInicio
      ? minutosDesdeHora(horario.comidaInicio)
      : null;
  const comidaFin =
    "comidaFin" in horario && horario.comidaFin
      ? minutosDesdeHora(horario.comidaFin)
      : null;
  const duracionTexto =
    duracion >= 60
      ? `${Math.floor(duracion / 60)} h${
          duracion % 60 ? ` ${duracion % 60} min` : ""
        }`
      : `${duracion} min`;

  if (duracion > ventana) {
    return {
      ...respuesta,
      abierto: true,
      horario: { abre: horario.abre, cierra: horario.cierra },
      motivo: `No es posible agendar este servicio por el horario: dura ${duracionTexto} y la atención es de ${horario.abre} a ${horario.cierra}. Elige otro día o un servicio más corto.`,
    };
  }

  const { start: inicioDia, end: finDia } = getDayRange(
    fecha,
    zonaHoraria,
  );

  const citas = await prisma.cita.findMany({
    where: {
      fechaHoraInicio: { lt: finDia },
      fechaHoraFin: { gt: inicioDia },
      ...(groomer ? { groomerId: groomer.id } : {}),
      estado: {
        notIn: [EstadoCita.CANCELADA, EstadoCita.NO_ASISTIO],
      },
    },
    select: {
      fechaHoraInicio: true,
      fechaHoraFin: true,
      groomerId: true,
    },
  });

  if (
    groomer &&
    groomer.citasMaximasDia > 0 &&
    citas.length >= groomer.citasMaximasDia
  ) {
    return {
      ...respuesta,
      abierto: true,
      horario: { abre: horario.abre, cierra: horario.cierra },
      motivo: `El groomer ya alcanzó su límite de ${groomer.citasMaximasDia} citas para ese día.`,
    };
  }

  const reservas = await prisma.reservaTemporal.findMany({
    where: {
      fechaHoraInicio: { lt: finDia },
      fechaHoraFin: { gt: inicioDia },
      expiraEn: { gt: new Date() },
      ...(groomer ? { groomerId: groomer.id } : {}),
    },
    select: {
      fechaHoraInicio: true,
      fechaHoraFin: true,
      groomerId: true,
    },
  });

  const ocupaciones = [...citas, ...reservas];

  const reglasGroomers = groomersDisponiblesDia
    .map((item) => {
      const horarioDia = item.horariosGroomer[0];
      if (!horarioDia) return null;

      return {
        id: item.id,
        abre: minutosDesdeHora(horarioDia.abre),
        cierra: minutosDesdeHora(horarioDia.cierra),
        bloqueos: intervalosParciales(item.bloqueosAgenda),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const limite = new Date(Date.now() + anticipacion * 60_000);
  const slots: SlotDisponibilidad[] = [];
  let huboBloques = false;

  for (
    let minuto = abre;
    minuto + duracion <= cierra;
    minuto += bloque
  ) {
    huboBloques = true;

    const inicio = zonedDateTimeToUtc(
      {
        ...parseISODate(fecha),
        hour: Math.floor(minuto / 60),
        minute: minuto % 60,
      },
      zonaHoraria,
    );

    if (inicio < limite) continue;

    const fin = new Date(inicio.getTime() + duracion * 60_000);

    if (
      comidaInicio !== null &&
      comidaFin !== null &&
      minuto < comidaFin &&
      minuto + duracion > comidaInicio
    ) {
      continue;
    }

    if (
      intervalosBloqueados.some(
        (intervalo) =>
          minuto < intervalo.fin && minuto + duracion > intervalo.inicio,
      )
    ) {
      continue;
    }

    const ocupados = ocupaciones.filter(
      (cita) =>
        cita.fechaHoraInicio < fin && cita.fechaHoraFin > inicio,
    ).length;

    let disponible = ocupados < respuesta.capacidad;

    if (!groomer && reglasGroomers.length > 0) {
      const hayGroomerLibre = reglasGroomers.some((regla) => {
        if (minuto < regla.abre || minuto + duracion > regla.cierra) {
          return false;
        }

        if (
          regla.bloqueos.some(
            (intervalo) =>
              minuto < intervalo.fin &&
              minuto + duracion > intervalo.inicio,
          )
        ) {
          return false;
        }

        const ocupado = ocupaciones.some(
          (ocupacion) =>
            ocupacion.groomerId === regla.id &&
            ocupacion.fechaHoraInicio < fin &&
            ocupacion.fechaHoraFin > inicio,
        );

        return !ocupado;
      });

      disponible = disponible && hayGroomerLibre;
    }

    slots.push({
      inicioISO: inicio.toISOString(),
      hora: horaDesdeMinutos(minuto),
      ocupados,
      disponible,
    });
  }

  if (slots.length === 0) {
    return {
      ...respuesta,
      abierto: true,
      horario: { abre: horario.abre, cierra: horario.cierra },
      motivo: huboBloques
        ? `No es posible agendar este servicio por el horario: ya no queda tiempo suficiente antes del cierre (${horario.cierra}) para una duración de ${duracionTexto}. Prueba otro día.`
        : `No es posible agendar este servicio por el horario de atención (${horario.abre} a ${horario.cierra}).`,
    };
  }

  return {
    ...respuesta,
    abierto: true,
    horario: { abre: horario.abre, cierra: horario.cierra },
    slots,
  };
}
