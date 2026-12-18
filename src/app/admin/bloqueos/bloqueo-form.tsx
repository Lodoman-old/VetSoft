"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  CalendarOff,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { crearBloqueo, type BloqueoFormState } from "./actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition focus:border-rojo focus:ring-2 focus:ring-rojo/15";

const TIPOS = [
  { value: "VACACIONES", label: "Vacaciones" },
  { value: "INCAPACIDAD", label: "Incapacidad" },
  { value: "FESTIVO", label: "Día festivo" },
  { value: "OTRO", label: "Otro" },
];

export function BloqueoForm({
  groomers,
  hoyISO,
}: {
  groomers: { id: string; nombre: string }[];
  hoyISO: string;
}) {
  const [state, formAction, pending] = useActionState<
    BloqueoFormState,
    FormData
  >(crearBloqueo, {});
  const [todoElDia, setTodoElDia] = useState(true);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          {state.success}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Aplica a
          </span>
          <select name="groomerId" className={`mt-1 ${inputClass}`}>
            <option value="">Todo el negocio</option>
            {groomers.map((groomer) => (
              <option key={groomer.id} value={groomer.id}>
                {groomer.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Tipo
          </span>
          <select name="tipo" className={`mt-1 ${inputClass}`}>
            {TIPOS.map((tipo) => (
              <option key={tipo.value} value={tipo.value}>
                {tipo.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Desde
          </span>
          <input
            type="date"
            name="fechaInicio"
            required
            defaultValue={hoyISO}
            className={`mt-1 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Hasta
          </span>
          <input
            type="date"
            name="fechaFin"
            required
            defaultValue={hoyISO}
            className={`mt-1 ${inputClass}`}
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-xs font-bold text-marino/70">
        <input
          type="checkbox"
          name="todoElDia"
          checked={todoElDia}
          onChange={(evento) => setTodoElDia(evento.target.checked)}
          className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
        />
        Todo el día
      </label>

      {!todoElDia && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[10px] font-extrabold text-marino/60">
              Hora inicial
            </span>
            <input
              type="time"
              name="horaInicio"
              defaultValue="09:00"
              className={`mt-1 ${inputClass}`}
            />
          </label>
          <label className="block">
            <span className="text-[10px] font-extrabold text-marino/60">
              Hora final
            </span>
            <input
              type="time"
              name="horaFin"
              defaultValue="13:00"
              className={`mt-1 ${inputClass}`}
            />
          </label>
        </div>
      )}

      <label className="block">
        <span className="text-[10px] font-extrabold text-marino/60">
          Motivo (opcional)
        </span>
        <input
          name="motivo"
          maxLength={200}
          placeholder="Ej. vacaciones, cita médica, día festivo"
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <CalendarOff className="size-3.5" aria-hidden="true" />
        )}
        Crear bloqueo
      </button>
    </form>
  );
}
