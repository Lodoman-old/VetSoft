const DIAS = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
] as const;

export function getWeekdayInTimeZone(
  timeZone: string,
  date: Date = new Date(),
): number {
  const nombre = new Intl.DateTimeFormat("es-MX", {
    timeZone,
    weekday: "long",
  })
    .format(date)
    .toLowerCase();

  const indice = DIAS.indexOf(nombre as (typeof DIAS)[number]);
  return indice >= 0 ? indice : date.getDay();
}

export function getTodayName(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("es-MX", { weekday: "long" }).format(date);
}

export type DateParts = {
  year: number;
  month: number;
  day: number;
};

export function getZonedDateParts(
  date: Date,
  timeZone: string,
): DateParts {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const mapa: Record<string, string> = {};
  for (const parte of partes) {
    if (parte.type !== "literal") mapa[parte.type] = parte.value;
  }

  return {
    year: Number(mapa.year),
    month: Number(mapa.month),
    day: Number(mapa.day),
  };
}

export function toISODate({ year, month, day }: DateParts): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(
    2,
    "0",
  )}-${String(day).padStart(2, "0")}`;
}

export function parseISODate(fecha: string): DateParts {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);

  if (!coincidencia) {
    throw new Error(`Fecha inválida: ${fecha}`);
  }

  return {
    year: Number(coincidencia[1]),
    month: Number(coincidencia[2]),
    day: Number(coincidencia[3]),
  };
}

export function addDaysISO(fecha: string, dias: number): string {
  const { year, month, day } = parseISODate(fecha);
  const resultado = new Date(Date.UTC(year, month - 1, day + dias, 12));

  return toISODate({
    year: resultado.getUTCFullYear(),
    month: resultado.getUTCMonth() + 1,
    day: resultado.getUTCDate(),
  });
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);

  const mapa: Record<string, string> = {};
  for (const parte of partes) {
    if (parte.type !== "literal") mapa[parte.type] = parte.value;
  }

  const hora = Number(mapa.hour) === 24 ? 0 : Number(mapa.hour);
  const comoUtc = Date.UTC(
    Number(mapa.year),
    Number(mapa.month) - 1,
    Number(mapa.day),
    hora,
    Number(mapa.minute),
    Number(mapa.second),
  );

  return comoUtc - Math.floor(date.getTime() / 1000) * 1000;
}

export function zonedDateTimeToUtc(
  parts: DateParts & { hour: number; minute: number },
  timeZone: string,
): Date {
  const ingenuo = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  );

  const offset = getTimeZoneOffsetMs(new Date(ingenuo), timeZone);
  let resultado = new Date(ingenuo - offset);

  const offsetAjustado = getTimeZoneOffsetMs(resultado, timeZone);
  if (offsetAjustado !== offset) {
    resultado = new Date(ingenuo - offsetAjustado);
  }

  return resultado;
}

export function getDayRange(
  fecha: string,
  timeZone: string,
): { start: Date; end: Date } {
  const inicio = parseISODate(fecha);
  const siguiente = parseISODate(addDaysISO(fecha, 1));

  return {
    start: zonedDateTimeToUtc({ ...inicio, hour: 0, minute: 0 }, timeZone),
    end: zonedDateTimeToUtc({ ...siguiente, hour: 0, minute: 0 }, timeZone),
  };
}

export function getTodayISO(
  timeZone: string,
  date: Date = new Date(),
): string {
  return toISODate(getZonedDateParts(date, timeZone));
}

export function getWeekdayFromISO(fecha: string): number {
  const { year, month, day } = parseISODate(fecha);
  return new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
}

export function restarDias(fecha: Date, dias: number): Date {
  const resultado = new Date(fecha);
  resultado.setDate(resultado.getDate() - dias);
  return resultado;
}

export function diferenciaEnDias(desde: Date, hasta: Date): number {
  return Math.floor(
    (hasta.getTime() - desde.getTime()) / (24 * 60 * 60 * 1000),
  );
}
