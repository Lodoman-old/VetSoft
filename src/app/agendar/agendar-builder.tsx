"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Cat,
  Check,
  ChevronRight,
  Clock3,
  Dog,
  Plus,
  Scissors,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import { formatCurrency, formatDuration } from "@/lib/format";
import {
  consultarDisponibilidad,
  type RespuestaDisponibilidad,
} from "./actions";

type Especie = "PERRO" | "GATO" | "OTRO";
type Tamano = "CHICO" | "MEDIANO" | "GRANDE" | "GIGANTE";
type Categoria = "GROOMING" | "ESTETICA" | "EXTRA" | "PAQUETE" | "OTRO";

type ServicioDTO = {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  categoria: Categoria;
  especies: Especie[];
  precioBase: number;
  duracionMinutos: number;
  precios: {
    tamano: Tamano;
    precio: number;
    duracionMinutos: number;
  }[];
};

export type DiaReserva = {
  iso: string;
  diaSemana: string;
  dia: string;
  mes: string;
  esHoy: boolean;
};

type GroomerDTO = {
  id: string;
  nombre: string;
  avatarUrl: string | null;
};

const TAMANOS: {
  value: Tamano;
  label: string;
  rango: string;
  icono: string;
}[] = [
  {
    value: "CHICO",
    label: "Chico",
    rango: "Hasta 10 kg",
    icono: "size-7",
  },
  {
    value: "MEDIANO",
    label: "Mediano",
    rango: "10 – 20 kg",
    icono: "size-8",
  },
  {
    value: "GRANDE",
    label: "Grande",
    rango: "20 – 35 kg",
    icono: "size-10",
  },
  {
    value: "GIGANTE",
    label: "Gigante",
    rango: "35 kg o más",
    icono: "size-12",
  },
];

function precioPara(servicio: ServicioDTO, tamano: Tamano): number {
  return (
    servicio.precios.find((precio) => precio.tamano === tamano)?.precio ??
    servicio.precioBase
  );
}

function duracionPara(servicio: ServicioDTO, tamano: Tamano): number {
  return (
    servicio.precios.find((precio) => precio.tamano === tamano)
      ?.duracionMinutos ?? servicio.duracionMinutos
  );
}

export function AgendarBuilder({
  servicios,
  dias,
  groomers,
}: {
  servicios: ServicioDTO[];
  dias: DiaReserva[];
  groomers: GroomerDTO[];
}) {
  const [especie, setEspecie] = useState<Especie>("PERRO");
  const [tamano, setTamano] = useState<Tamano>("MEDIANO");
  const [servicioId, setServicioId] = useState<string | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const [mascota, setMascota] = useState("");
  const [fecha, setFecha] = useState(dias[0]?.iso ?? "");
  const [groomerId, setGroomerId] = useState<string | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [disponibilidad, setDisponibilidad] = useState<{
    key: string;
    data: RespuestaDisponibilidad;
  } | null>(null);
  const { addServicio } = useCart();

  const serviciosBase = servicios.filter(
    (servicio) =>
      servicio.categoria !== "EXTRA" &&
      servicio.categoria !== "PAQUETE" &&
      servicio.especies.includes(especie),
  );
  const extrasDisponibles = servicios.filter(
    (servicio) => servicio.categoria === "EXTRA",
  );

  const servicioSeleccionado =
    serviciosBase.find((servicio) => servicio.id === servicioId) ?? null;
  const extrasSeleccionados = extrasDisponibles.filter((servicio) =>
    extras.includes(servicio.id),
  );

  const total = servicioSeleccionado
    ? precioPara(servicioSeleccionado, tamano) +
      extrasSeleccionados.reduce(
        (suma, extra) => suma + precioPara(extra, tamano),
        0,
      )
    : 0;

  const duracionTotal = servicioSeleccionado
    ? duracionPara(servicioSeleccionado, tamano) +
      extrasSeleccionados.reduce(
        (suma, extra) => suma + duracionPara(extra, tamano),
        0,
      )
    : 0;

  const requestKey = `${fecha}:${duracionTotal}:${groomerId ?? "cualquiera"}`;
  const consulta =
    disponibilidad?.key === requestKey ? disponibilidad.data : null;
  const cargando =
    duracionTotal > 0 && disponibilidad?.key !== requestKey;
  const errorConsulta =
    consulta && "error" in consulta ? consulta.error : null;
  const datosConsulta =
    consulta && !("error" in consulta) ? consulta : null;
  const slots = datosConsulta?.abierto ? datosConsulta.slots : [];
  const slotSeleccionado =
    slots.find((slot) => slot.inicioISO === hora) ?? null;
  const diaSeleccionado = dias.find((dia) => dia.iso === fecha) ?? null;
  const indiceFecha = dias.findIndex((dia) => dia.iso === fecha);
  const siguienteDia =
    indiceFecha >= 0 ? dias[indiceFecha + 1] ?? null : null;
  const groomerSeleccionado =
    groomers.find((groomer) => groomer.id === groomerId) ?? null;

  useEffect(() => {
    if (!fecha || duracionTotal <= 0) return;

    let cancelado = false;
    const key = `${fecha}:${duracionTotal}:${groomerId ?? "cualquiera"}`;

    consultarDisponibilidad({ fecha, duracion: duracionTotal, groomerId })
      .then((data) => {
        if (!cancelado) setDisponibilidad({ key, data });
      })
      .catch(() => {
        if (!cancelado) {
          setDisponibilidad({
            key,
            data: {
              error:
                "No pudimos consultar los horarios. Intenta de nuevo.",
            },
          });
        }
      });

    return () => {
      cancelado = true;
    };
  }, [fecha, duracionTotal, groomerId]);

  const etiquetaTamano =
    TAMANOS.find((item) => item.value === tamano)?.label ?? tamano;

  function cambiarEspecie(nuevaEspecie: Especie) {
    setEspecie(nuevaEspecie);
    setHora(null);

    const compatibles = servicios.filter(
      (servicio) =>
        servicio.categoria !== "EXTRA" &&
        servicio.categoria !== "PAQUETE" &&
        servicio.especies.includes(nuevaEspecie),
    );

    if (
      servicioId &&
      !compatibles.some((servicio) => servicio.id === servicioId)
    ) {
      setServicioId(null);
    }
  }

  function cambiarFecha(nuevaFecha: string) {
    setFecha(nuevaFecha);
    setHora(null);
  }

  function cambiarGroomer(nuevoGroomer: string | null) {
    setGroomerId(nuevoGroomer);
    setHora(null);
  }

  function alternarExtra(id: string) {
    setHora(null);
    setExtras((actuales) =>
      actuales.includes(id)
        ? actuales.filter((extraId) => extraId !== id)
        : [...actuales, id],
    );
  }

  function agregarAlCarrito() {
    if (!servicioSeleccionado || !slotSeleccionado || !diaSeleccionado) {
      return;
    }

    const nombreMascota = mascota.trim();
    const nombresExtras = extrasSeleccionados.map((extra) => extra.nombre);
    const fechaTexto = `${diaSeleccionado.diaSemana} ${diaSeleccionado.dia} ${diaSeleccionado.mes}, ${slotSeleccionado.hora}`;

    addServicio({
      servicioId: servicioSeleccionado.id,
      nombre: `${servicioSeleccionado.nombre}${
        nombreMascota ? ` · ${nombreMascota}` : ""
      }`,
      detalle: [
        fechaTexto,
        groomerSeleccionado ? `Con ${groomerSeleccionado.nombre}` : null,
        etiquetaTamano,
        nombresExtras.length > 0 ? `+ ${nombresExtras.join(", ")}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      precio: total,
      tamano,
      extras: extrasSeleccionados.map((extra) => extra.id),
      fechaHora: slotSeleccionado.inicioISO,
      mascotaNombre: nombreMascota || undefined,
      especie,
      groomerId: groomerSeleccionado?.id,
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0 space-y-5">
        <section className="rounded-3xl border border-marino/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marino text-xs font-extrabold text-white">
              1
            </span>
            <div>
              <h2 className="text-base font-extrabold">Tu mascota</h2>
              <p className="text-xs font-semibold text-marino/65">
                Elegimos el precio según especie y tamaño.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:max-w-sm">
            {[
              { value: "PERRO" as const, label: "Perro", icono: Dog },
              { value: "GATO" as const, label: "Gato", icono: Cat },
            ].map(({ value, label, icono: Icono }) => {
              const activo = especie === value;

              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => cambiarEspecie(value)}
                  aria-pressed={activo}
                  className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-extrabold transition ${
                    activo
                      ? "border-marino bg-marino text-white"
                      : "border-marino/10 bg-white text-marino/70 hover:border-cielo-300 hover:bg-cielo-100"
                  }`}
                >
                  <Icono className="size-5" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>

          <label className="mt-5 block max-w-sm">
            <span className="text-xs font-extrabold text-marino/70">
              Nombre de tu mascota <span className="font-semibold">(opcional)</span>
            </span>
            <input
              type="text"
              value={mascota}
              onChange={(event) => setMascota(event.target.value)}
              placeholder="Ej. Luna"
              maxLength={40}
              className="mt-2 w-full rounded-2xl border border-marino/10 bg-white px-4 py-3 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
            />
          </label>
        </section>

        <section className="rounded-3xl border border-marino/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marino text-xs font-extrabold text-white">
              2
            </span>
            <div>
              <h2 className="text-base font-extrabold">Tamaño</h2>
              <p className="text-xs font-semibold text-marino/65">
                El precio y la duración cambian por tamaño.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TAMANOS.map((item) => {
              const activo = tamano === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setTamano(item.value);
                    setHora(null);
                  }}
                  aria-pressed={activo}
                  className={`flex flex-col items-center rounded-2xl border px-3 py-4 text-center transition ${
                    activo
                      ? "border-rojo bg-rojo-50 text-marino shadow-sm"
                      : "border-marino/10 bg-white text-marino/70 hover:border-cielo-300 hover:bg-cielo-100"
                  }`}
                >
                  <Dog
                    className={`${item.icono} ${
                      activo ? "text-rojo" : "text-marino/45"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="mt-2 text-sm font-extrabold">{item.label}</span>
                  <span className="text-[10px] font-semibold text-marino/65">
                    {item.rango}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-marino/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marino text-xs font-extrabold text-white">
              3
            </span>
            <div>
              <h2 className="text-base font-extrabold">Tipo de baño o servicio</h2>
              <p className="text-xs font-semibold text-marino/65">
                Precios para tamaño {etiquetaTamano.toLowerCase()}.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {serviciosBase.map((servicio) => {
              const activo = servicioId === servicio.id;
              const precio = precioPara(servicio, tamano);
              const duracion = duracionPara(servicio, tamano);

              return (
                <button
                  key={servicio.id}
                  type="button"
                  onClick={() => {
                    setServicioId(servicio.id);
                    setHora(null);
                  }}
                  aria-pressed={activo}
                  className={`relative flex min-w-0 flex-col rounded-2xl border p-4 text-left transition ${
                    activo
                      ? "border-rojo bg-rojo-50 shadow-sm"
                      : "border-marino/10 bg-white hover:border-cielo-300 hover:bg-cielo-100"
                  }`}
                >
                  {activo && (
                    <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-rojo text-white">
                      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                  )}

                  <span className="flex min-w-0 items-center gap-2 text-sm font-extrabold">
                    <Scissors
                      className={`size-4 shrink-0 ${
                        activo ? "text-rojo" : "text-marino/45"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">
                      {servicio.nombre}
                    </span>
                  </span>
                  {servicio.descripcion && (
                    <span className="mt-1 line-clamp-2 text-xs leading-5 font-semibold break-words text-marino/65">
                      {servicio.descripcion}
                    </span>
                  )}
                  <span className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-extrabold">
                      {formatCurrency(precio)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-marino/65">
                      <Clock3 className="size-3" aria-hidden="true" />
                      {formatDuration(duracion)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {serviciosBase.length === 0 && (
            <p className="mt-5 rounded-2xl bg-arena p-4 text-sm font-semibold text-marino/65">
              No hay servicios disponibles para esta especie.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-marino/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marino text-xs font-extrabold text-white">
              4
            </span>
            <div>
              <h2 className="text-base font-extrabold">Extras</h2>
              <p className="text-xs font-semibold text-marino/65">
                Súmalos al mismo servicio si tu mascota los necesita.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {extrasDisponibles.map((extra) => {
              const activo = extras.includes(extra.id);
              const precio = precioPara(extra, tamano);

              return (
                <button
                  key={extra.id}
                  type="button"
                  onClick={() => alternarExtra(extra.id)}
                  aria-pressed={activo}
                  className={`flex min-w-0 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                    activo
                      ? "border-marino bg-cielo-100"
                      : "border-marino/10 bg-white hover:border-cielo-300"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex size-8 items-center justify-center rounded-full ${
                        activo
                          ? "bg-marino text-white"
                          : "bg-arena text-marino/65"
                      }`}
                    >
                      {activo ? (
                        <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                      ) : (
                        <Plus className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-extrabold break-words">
                        {extra.nombre}
                      </span>
                      <span className="block text-[11px] font-semibold text-marino/65">
                        {formatDuration(duracionPara(extra, tamano))}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-extrabold">
                    + {formatCurrency(precio)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-marino/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marino text-xs font-extrabold text-white">
              5
            </span>
            <div>
              <h2 className="text-base font-extrabold">Fecha y horario</h2>
              <p className="text-xs font-semibold text-marino/65">
                Disponibilidad calculada con las citas y estaciones activas.
              </p>
            </div>
          </div>

          {!servicioSeleccionado ? (
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-arena px-4 py-3">
              <CalendarDays
                className="mt-0.5 size-4 shrink-0 text-marino/50"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-marino/65">
                Elige un tipo de baño o servicio para consultar los horarios
                disponibles.
              </p>
            </div>
          ) : (
            <>
              {groomers.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs font-extrabold text-marino/70">
                    ¿Con quién prefieres tu cita?
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => cambiarGroomer(null)}
                      aria-pressed={groomerId === null}
                      className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-xs font-extrabold transition ${
                        groomerId === null
                          ? "border-marino bg-marino text-white"
                          : "border-marino/10 bg-white text-marino/65 hover:border-cielo-300"
                      }`}
                    >
                      Cualquiera disponible
                    </button>

                    {groomers.map((groomer) => {
                      const activo = groomerId === groomer.id;
                      const iniciales = groomer.nombre
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((parte) => parte[0])
                        .join("")
                        .toUpperCase();

                      return (
                        <button
                          key={groomer.id}
                          type="button"
                          onClick={() => cambiarGroomer(groomer.id)}
                          aria-pressed={activo}
                          className={`inline-flex max-w-full items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-extrabold transition ${
                            activo
                              ? "border-rojo bg-rojo-50 text-marino"
                              : "border-marino/10 bg-white text-marino/65 hover:border-cielo-300"
                          }`}
                        >
                          <span
                            className={`flex size-6 items-center justify-center rounded-full text-[9px] font-extrabold ${
                              activo
                                ? "bg-rojo text-white"
                                : "bg-arena text-marino/60"
                            }`}
                          >
                            {iniciales}
                          </span>
                          <span className="max-w-40 truncate">
                            {groomer.nombre}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[10px] font-semibold text-marino/65">
                    Cada groomer tiene su propia agenda y horarios.
                  </p>
                </div>
              )}

              <div className="mt-5 flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-2">
                {dias.map((dia) => {
                  const activo = fecha === dia.iso;

                  return (
                    <button
                      key={dia.iso}
                      type="button"
                      onClick={() => cambiarFecha(dia.iso)}
                      aria-pressed={activo}
                      className={`flex min-w-[72px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                        activo
                          ? "border-marino bg-marino text-white"
                          : "border-marino/10 bg-white text-marino/70 hover:border-cielo-300 hover:bg-cielo-100"
                      }`}
                    >
                      <span
                        className={`text-[10px] font-extrabold tracking-[0.06em] uppercase ${
                          activo ? "text-cielo/75" : "text-marino/65"
                        }`}
                      >
                        {dia.esHoy ? "Hoy" : dia.diaSemana}
                      </span>
                      <span className="text-xl leading-tight font-extrabold">
                        {dia.dia}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          activo ? "text-cielo/75" : "text-marino/65"
                        }`}
                      >
                        {dia.mes}
                      </span>
                    </button>
                  );
                })}
              </div>

              {cargando && (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, indice) => (
                    <div
                      key={indice}
                      className="h-16 animate-pulse rounded-2xl bg-arena"
                    />
                  ))}
                </div>
              )}

              {!cargando && errorConsulta && (
                <p className="mt-4 rounded-2xl bg-rojo-50 px-4 py-3 text-sm font-semibold text-rojo-600">
                  {errorConsulta}
                </p>
              )}

              {!cargando &&
                datosConsulta &&
                datosConsulta.abierto === false && (
                  <div className="mt-4 flex items-start gap-3 rounded-2xl bg-arena px-4 py-3">
                    <CalendarDays
                      className="mt-0.5 size-4 shrink-0 text-marino/50"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-semibold text-marino/65">
                      {datosConsulta.motivo ?? "No hay horarios disponibles."}
                    </p>
                  </div>
                )}

              {!cargando &&
                datosConsulta &&
                datosConsulta.abierto === true && (
                  <>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-marino/70">
                        {diaSeleccionado?.esHoy ? "Hoy" : diaSeleccionado?.diaSemana}{" "}
                        {diaSeleccionado?.dia} de {diaSeleccionado?.mes}
                      </p>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-cielo-100 px-2.5 py-1 text-[10px] font-extrabold text-marino/70">
                        <Clock3 className="size-3" aria-hidden="true" />
                        {datosConsulta.capacidad}{" "}
                        {datosConsulta.capacidad === 1
                          ? "estación"
                          : "estaciones"}
                      </span>
                    </div>

                    {slots.length === 0 ? (
                      <div className="mt-4 rounded-2xl bg-arena px-4 py-3">
                        <p className="text-sm font-semibold text-marino/65">
                          {datosConsulta.motivo ??
                            "No quedan horarios para este día con la duración del servicio. Prueba otra fecha."}
                        </p>
                        {siguienteDia && (
                          <button
                            type="button"
                            onClick={() => cambiarFecha(siguienteDia.iso)}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-marino px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-marino-800"
                          >
                            Probar {siguienteDia.diaSemana} {siguienteDia.dia}{" "}
                            {siguienteDia.mes}
                            <ChevronRight className="size-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {slots.map((slot) => {
                          const lugares =
                            datosConsulta.capacidad - slot.ocupados;
                          const seleccionado = hora === slot.inicioISO;

                          return (
                            <button
                              key={slot.inicioISO}
                              type="button"
                              disabled={!slot.disponible}
                              onClick={() => setHora(slot.inicioISO)}
                              aria-pressed={seleccionado}
                              className={`flex flex-col items-center rounded-2xl border px-2 py-2.5 transition ${
                                !slot.disponible
                                  ? "cursor-not-allowed border-marino/5 bg-arena text-marino/35"
                                  : seleccionado
                                    ? "border-rojo bg-rojo text-white shadow-sm"
                                    : "border-marino/10 bg-white text-marino hover:border-rojo/40 hover:bg-rojo-50"
                              }`}
                            >
                              <span className="text-sm font-extrabold">
                                {slot.hora}
                              </span>
                              <span
                                className={`text-[10px] font-bold ${
                                  !slot.disponible
                                    ? "text-marino/40"
                                    : seleccionado
                                      ? "text-white"
                                      : lugares === 1
                                        ? "text-rojo-600"
                                        : "text-marino/65"
                                }`}
                              >
                                {!slot.disponible
                                  ? "Ocupado"
                                  : seleccionado
                                    ? "Seleccionado"
                                    : lugares === 1
                                      ? "Último lugar"
                                      : `${lugares} lugares`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] font-bold text-marino/65">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-white ring-1 ring-marino/20" />
                        Disponible
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-rojo" />
                        Seleccionado
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-arena ring-1 ring-marino/10" />
                        Ocupado
                      </span>
                    </div>

                    <p className="mt-3 text-[11px] leading-4 font-semibold text-marino/65">
                      La ocupación se calcula con las citas confirmadas y la
                      capacidad simultánea de estaciones/groomers. El horario
                      queda sujeto a confirmación por WhatsApp.
                    </p>
                  </>
                )}
            </>
          )}
        </section>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-24">
        <div className="rounded-3xl border border-marino/10 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2">
            <ShoppingBag className="size-5 text-rojo" aria-hidden="true" />
            <h2 className="text-lg font-extrabold tracking-tight">
              Tu servicio
            </h2>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-start justify-between gap-3 rounded-2xl bg-arena px-4 py-3">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-marino/65 uppercase">
                  Mascota
                </p>
                <p className="mt-0.5 text-sm font-extrabold">
                  {mascota.trim() || "Mi mascota"} · {etiquetaTamano}
                </p>
              </div>
              {especie === "GATO" ? (
                <Cat className="size-5 text-marino/65" aria-hidden="true" />
              ) : (
                <Dog className="size-5 text-marino/65" aria-hidden="true" />
              )}
            </div>

            <div className="rounded-2xl border border-marino/8 px-4 py-3">
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-marino/65 uppercase">
                Servicio
              </p>
              {servicioSeleccionado ? (
                <>
                  <p className="mt-0.5 text-sm font-extrabold">
                    {servicioSeleccionado.nombre}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-marino/65">
                    <Clock3 className="size-3" aria-hidden="true" />
                    {formatDuration(duracionTotal)}
                  </p>
                </>
              ) : (
                <p className="mt-0.5 text-sm font-semibold text-marino/65">
                  Elige un tipo de baño o servicio.
                </p>
              )}
            </div>

            {groomerSeleccionado && (
              <div className="rounded-2xl border border-marino/8 px-4 py-3">
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-marino/65 uppercase">
                  Groomer
                </p>
                <p className="mt-0.5 text-sm font-extrabold">
                  {groomerSeleccionado.nombre}
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-marino/8 px-4 py-3">
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-marino/65 uppercase">
                Fecha y hora
              </p>
              {slotSeleccionado && diaSeleccionado ? (
                <p className="mt-0.5 text-sm font-extrabold">
                  {diaSeleccionado.esHoy ? "Hoy" : diaSeleccionado.diaSemana}{" "}
                  {diaSeleccionado.dia} {diaSeleccionado.mes} ·{" "}
                  {slotSeleccionado.hora}
                </p>
              ) : (
                <p className="mt-0.5 text-sm font-semibold text-marino/65">
                  Elige un horario disponible.
                </p>
              )}
            </div>

            {extrasSeleccionados.length > 0 && (
              <div className="rounded-2xl border border-marino/8 px-4 py-3">
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-marino/65 uppercase">
                  Extras
                </p>
                <ul className="mt-1 space-y-1">
                  {extrasSeleccionados.map((extra) => (
                    <li
                      key={extra.id}
                      className="flex justify-between gap-2 text-xs font-bold text-marino/70"
                    >
                      <span>{extra.nombre}</span>
                      <span>{formatCurrency(precioPara(extra, tamano))}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-5 flex items-end justify-between border-t border-marino/10 pt-4">
            <span className="text-sm font-bold text-marino/65">Total</span>
            <span className="text-2xl font-extrabold">
              {formatCurrency(total)}
            </span>
          </div>

          <button
            type="button"
            onClick={agregarAlCarrito}
            disabled={!servicioSeleccionado || !slotSeleccionado}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-rojo px-5 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-marino/20 disabled:shadow-none"
          >
            <Plus className="size-4" aria-hidden="true" />
            {!servicioSeleccionado
              ? "Elige un servicio"
              : !slotSeleccionado
                ? "Elige fecha y horario"
                : "Agregar al carrito"}
          </button>

          {servicioSeleccionado && !slotSeleccionado && (
            <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-4 font-bold text-amber-800">
              Falta elegir un horario en el paso 5. Hasta que selecciones una
              hora, el servicio no se agrega al carrito.
            </p>
          )}

          <p className="mt-3 flex items-start gap-2 text-[11px] leading-4 font-semibold text-marino/65">
            <Store className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            El horario se confirma por WhatsApp. Pago al recoger en tienda.
          </p>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-cielo-100 px-3 py-2 text-[11px] font-bold text-marino/65">
            <Sparkles className="size-3.5 text-marino/65" aria-hidden="true" />
            Precio calculado para tamaño {etiquetaTamano.toLowerCase()}.
          </div>
        </div>
      </aside>
    </div>
  );
}
