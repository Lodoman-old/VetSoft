"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
} from "lucide-react";
import {
  cambiarPasswordPropia,
  type PasswordFormState,
} from "./actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<
    PasswordFormState,
    FormData
  >(cambiarPasswordPropia, {});

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <p className="flex items-start gap-2 rounded-xl border border-rojo/15 bg-rojo-50 px-3 py-2.5 text-xs font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          {state.success}
        </p>
      )}

      <label className="block">
        <span className="text-xs font-extrabold text-marino/70">
          Contraseña actual *
        </span>
        <input
          name="actual"
          type="password"
          required
          autoComplete="current-password"
          maxLength={100}
          className={`mt-1.5 ${inputClass}`}
        />
      </label>

      <label className="block">
        <span className="text-xs font-extrabold text-marino/70">
          Nueva contraseña *
        </span>
        <input
          name="nueva"
          type="password"
          required
          minLength={8}
          maxLength={100}
          autoComplete="new-password"
          className={`mt-1.5 ${inputClass}`}
        />
        <span className="mt-1 block text-[10px] font-semibold text-marino/50">
          Mínimo 8 caracteres, con al menos una letra y un número.
        </span>
      </label>

      <label className="block">
        <span className="text-xs font-extrabold text-marino/70">
          Confirmar nueva contraseña *
        </span>
        <input
          name="confirmar"
          type="password"
          required
          minLength={8}
          maxLength={100}
          autoComplete="new-password"
          className={`mt-1.5 ${inputClass}`}
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <KeyRound className="size-4" aria-hidden="true" />
        )}
        Cambiar mi contraseña
      </button>
    </form>
  );
}
