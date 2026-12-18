"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";
import { guardarSoporte, type SoporteState } from "./soporte-actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function SoporteForm({
  soporte,
}: {
  soporte: {
    nombre: string | null;
    whatsapp: string | null;
    email: string | null;
    horario: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState<
    SoporteState,
    FormData
  >(guardarSoporte, {});

  return (
    <form action={formAction} className="space-y-4">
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

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Nombre o área
          </span>
          <input
            name="soporteNombre"
            maxLength={120}
            defaultValue={soporte.nombre ?? ""}
            placeholder="Ej. Soporte VetSoft"
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Horario de soporte
          </span>
          <input
            name="soporteHorario"
            maxLength={160}
            defaultValue={soporte.horario ?? ""}
            placeholder="Ej. Lun a Vie 9:00 a 18:00"
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            WhatsApp de soporte
          </span>
          <input
            name="soporteWhatsapp"
            maxLength={30}
            defaultValue={soporte.whatsapp ?? ""}
            placeholder="10 dígitos o +52..."
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Correo de soporte
          </span>
          <input
            name="soporteEmail"
            type="email"
            maxLength={160}
            defaultValue={soporte.email ?? ""}
            placeholder="soporte@tudominio.com"
            className={`mt-1.5 ${inputClass}`}
          />
        </label>
      </div>

      <p className="rounded-xl bg-arena px-3 py-2 text-[10px] font-semibold text-marino/60">
        Este contacto se muestra al personal en el panel y en las páginas de
        manuales. Si dejas vacíos el WhatsApp o el correo, se usan los datos de
        contacto del negocio.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-marino px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="size-4" aria-hidden="true" />
        )}
        Guardar soporte
      </button>
    </form>
  );
}
