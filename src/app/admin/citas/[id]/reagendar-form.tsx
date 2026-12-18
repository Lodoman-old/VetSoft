"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MoveRight,
} from "lucide-react";
import { reagendarCita, type CitaFormState } from "../actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ReagendarForm({
  citaId,
  fechaISO,
  hora,
  groomerId,
  groomers,
}: {
  citaId: string;
  fechaISO: string;
  hora: string;
  groomerId: string | null;
  groomers: { id: string; nombre: string }[];
}) {
  const [state, formAction, pending] = useActionState<
    CitaFormState,
    FormData
  >(reagendarCita, {});

  return (
    <form action={formAction} className="mt-3 space-y-3">
      <input type="hidden" name="id" value={citaId} />

      {state.error && (
        <p className="flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-[10px] font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700">
          <CheckCircle2 className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          {state.success}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Fecha
          </span>
          <input
            type="date"
            name="fecha"
            required
            defaultValue={fechaISO}
            className={`mt-1 ${inputClass}`}
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Hora
          </span>
          <input
            type="time"
            name="hora"
            required
            step="900"
            defaultValue={hora}
            className={`mt-1 ${inputClass}`}
          />
        </label>
      </div>

      <label className="block">
        <span className="text-[10px] font-extrabold text-marino/60">
          Groomer
        </span>
        <select
          name="groomerId"
          defaultValue={groomerId ?? ""}
          className={`mt-1 ${inputClass}`}
        >
          <option value="">Sin asignar / cualquiera</option>
          {groomers.map((groomer) => (
            <option key={groomer.id} value={groomer.id}>
              {groomer.nombre}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cielo-100 px-3 py-2.5 text-xs font-extrabold text-marino transition hover:bg-cielo-200 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <MoveRight className="size-3.5" aria-hidden="true" />
        )}
        Reagendar cita
      </button>

      <p className="flex items-start gap-1 text-[9px] leading-3 font-semibold text-marino/45">
        <CalendarDays className="mt-0.5 size-2.5 shrink-0" aria-hidden="true" />
        Se valida que el nuevo horario esté libre.
      </p>
    </form>
  );
}
