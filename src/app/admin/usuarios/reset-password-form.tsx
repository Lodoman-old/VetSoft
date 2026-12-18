"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
} from "lucide-react";
import {
  restablecerPassword,
  type ResetPasswordState,
} from "./actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/50 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ResetPasswordForm({
  usuarioId,
  nombre,
}: {
  usuarioId: string;
  nombre: string;
}) {
  const [state, formAction, pending] = useActionState<
    ResetPasswordState,
    FormData
  >(restablecerPassword, {});

  return (
    <form action={formAction} className="mt-3 space-y-3">
      <input type="hidden" name="usuarioId" value={usuarioId} />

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

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Nueva contraseña para {nombre}
          </span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={100}
            autoComplete="new-password"
            placeholder="Mínimo 8, con letra y número"
            className={`mt-1 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Confirmar contraseña
          </span>
          <input
            name="confirmar"
            type="password"
            required
            minLength={8}
            maxLength={100}
            autoComplete="new-password"
            placeholder="Repite la contraseña"
            className={`mt-1 ${inputClass}`}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <KeyRound className="size-3.5" aria-hidden="true" />
        )}
        Restablecer contraseña
      </button>
    </form>
  );
}
