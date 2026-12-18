"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  Loader2,
  PawPrint,
  Scissors,
  UserRound,
} from "lucide-react";
import { crearCitaManual, type CitaFormState } from "../actions";

type ClienteCita = {
  id: string;
  nombre: string;
  apellidos: string | null;
  telefonoWhatsapp: string;
  mascotas: { id: string; nombre: string }[];
};

type ServicioCita = {
  id: string;
  nombre: string;
  precioBase: number;
  duracionMinutos: number;
  precios: { tamano: string; precio: number; duracionMinutos: number }[];
};

type GroomerCita = {
  id: string;
  nombre: string;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

const TAMANOS = [
  { value: "CHICO", label: "Chico" },
  { value: "MEDIANO", label: "Mediano" },
  { value: "GRANDE", label: "Grande" },
  { value: "GIGANTE", label: "Gigante" },
] as const;

export function CitaForm({
  clientes,
  servicios,
  groomers,
  fechaDefault,
}: {
  clientes: ClienteCita[];
  servicios: ServicioCita[];
  groomers: GroomerCita[];
  fechaDefault: string;
}) {
  const [state, formAction, pending] = useActionState<CitaFormState, FormData>(
    crearCitaManual,
    {},
  );
  const [clienteId, setClienteId] = useState("");
  const [mascotaId, setMascotaId] = useState("");
  const [servicioId, setServicioId] = useState("");
  const [tamano, setTamano] = useState("MEDIANO");

  const cliente = clientes.find((item) => item.id === clienteId);
  const servicio = servicios.find((item) => item.id === servicioId);
  const precio =
    servicio?.precios.find((item) => item.tamano === tamano)?.precio ??
    servicio?.precioBase ??
    0;
  const duracion =
    servicio?.precios.find((item) => item.tamano === tamano)
      ?.duracionMinutos ??
    servicio?.duracionMinutos ??
    0;

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-2xl border border-marino/8 bg-white p-5 shadow-sm"
    >
      {state.error && (
        <p className="flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-marino/70">
            <UserRound className="size-3.5" aria-hidden="true" />
            Cliente *
          </span>
          <select
            name="clienteId"
            required
            value={clienteId}
            onChange={(event) => {
              setClienteId(event.target.value);
              const siguiente = clientes.find(
                (item) => item.id === event.target.value,
              )?.mascotas[0];
              setMascotaId(siguiente?.id ?? "");
            }}
            className={`mt-1.5 ${inputClass}`}
          >
            <option value="">Selecciona cliente...</option>
            {clientes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre} {item.apellidos ?? ""} · {item.telefonoWhatsapp}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-marino/70">
            <PawPrint className="size-3.5" aria-hidden="true" />
            Mascota *
          </span>
          <select
            name="mascotaId"
            required
            value={mascotaId}
            onChange={(event) => setMascotaId(event.target.value)}
            disabled={!cliente}
            className={`mt-1.5 ${inputClass} disabled:bg-arena`}
          >
            <option value="">Selecciona mascota...</option>
            {cliente?.mascotas.map((mascota) => (
              <option key={mascota.id} value={mascota.id}>
                {mascota.nombre}
              </option>
            ))}
          </select>
          {cliente && cliente.mascotas.length === 0 && (
            <span className="mt-1 block text-[10px] font-semibold text-amber-700">
              Este cliente no tiene mascotas. Agrega una en su ficha.
            </span>
          )}
        </label>

        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-marino/70">
            <Scissors className="size-3.5" aria-hidden="true" />
            Servicio *
          </span>
          <select
            name="servicioId"
            required
            value={servicioId}
            onChange={(event) => setServicioId(event.target.value)}
            className={`mt-1.5 ${inputClass}`}
          >
            <option value="">Selecciona servicio...</option>
            {servicios.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">Tamaño</span>
          <select
            name="tamano"
            value={tamano}
            onChange={(event) => setTamano(event.target.value)}
            className={`mt-1.5 ${inputClass}`}
          >
            {TAMANOS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-marino/70">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            Fecha *
          </span>
          <input
            type="date"
            name="fecha"
            required
            defaultValue={fechaDefault}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-marino/70">
            <Clock3 className="size-3.5" aria-hidden="true" />
            Hora *
          </span>
          <input
            type="time"
            name="hora"
            required
            step="900"
            defaultValue="10:00"
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-extrabold text-marino/70">
            Groomer
          </span>
          <select name="groomerId" defaultValue="" className={`mt-1.5 ${inputClass}`}>
            <option value="">Cualquiera disponible</option>
            {groomers.map((groomer) => (
              <option key={groomer.id} value={groomer.id}>
                {groomer.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-extrabold text-marino/70">
            Notas
          </span>
          <textarea
            name="notas"
            rows={2}
            maxLength={1000}
            className={`mt-1.5 resize-none ${inputClass}`}
          />
        </label>
      </div>

      {servicio && (
        <p className="rounded-xl bg-cielo-100 px-3 py-2 text-[11px] font-bold text-marino/70">
          {servicio.nombre} · {duracion} min · ${precio.toFixed(2)}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full bg-rojo px-5 py-2.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <CalendarDays className="size-4" aria-hidden="true" />
        )}
        Agendar cita
      </button>
    </form>
  );
}
