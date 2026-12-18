"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  UserPlus,
} from "lucide-react";
import { guardarCliente, type ClienteState } from "./actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ClienteForm({
  cliente,
}: {
  cliente?: {
    id: string;
    nombre: string;
    apellidos: string | null;
    telefonoWhatsapp: string;
    email: string | null;
    notas: string | null;
    aceptaPromociones: boolean;
  };
}) {
  const [state, formAction, pending] = useActionState<
    ClienteState,
    FormData
  >(guardarCliente, {});

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm"
    >
      {cliente && <input type="hidden" name="id" value={cliente.id} />}

      {state.error && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.success}
        </p>
      )}

      <div className="flex items-center gap-2">
        <UserPlus className="size-4 text-rojo" aria-hidden="true" />
        <h2 className="text-base font-extrabold">
          {cliente ? "Datos del cliente" : "Nuevo cliente"}
        </h2>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Nombre *
          </span>
          <input
            name="nombre"
            required
            maxLength={120}
            defaultValue={cliente?.nombre ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Apellidos
          </span>
          <input
            name="apellidos"
            maxLength={120}
            defaultValue={cliente?.apellidos ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            WhatsApp *
          </span>
          <input
            name="telefono"
            type="tel"
            required
            maxLength={30}
            defaultValue={cliente?.telefonoWhatsapp ?? ""}
            placeholder="55 1234 5678"
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Correo
          </span>
          <input
            name="email"
            type="email"
            maxLength={160}
            defaultValue={cliente?.email ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-extrabold text-marino/70">
            Notas internas
          </span>
          <textarea
            name="notas"
            rows={2}
            maxLength={2000}
            defaultValue={cliente?.notas ?? ""}
            className={`mt-1.5 resize-none ${inputClass}`}
          />
        </label>

        <label className="flex items-center gap-2 text-xs font-bold text-marino/70 sm:col-span-2">
          <input
            type="checkbox"
            name="aceptaPromociones"
            defaultChecked={cliente?.aceptaPromociones ?? false}
            className="size-4 rounded border-marino/20"
          />
          Acepta promociones y recordatorios
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-rojo px-5 py-2.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="size-4" aria-hidden="true" />
        )}
        {cliente ? "Guardar cambios" : "Crear cliente"}
      </button>
    </form>
  );
}
