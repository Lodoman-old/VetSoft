"use client";

import { useActionState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  UserCog,
} from "lucide-react";
import {
  actualizarAccesoUsuario,
  type AccesoUsuarioState,
} from "./actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/50 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function EditAccessForm({
  usuarioId,
  username,
  email,
}: {
  usuarioId: string;
  username: string;
  email: string | null;
}) {
  const [state, formAction, pending] = useActionState<
    AccesoUsuarioState,
    FormData
  >(actualizarAccesoUsuario, {});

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
            Usuario del sistema *
          </span>
          <input
            name="username"
            required
            minLength={3}
            maxLength={40}
            defaultValue={username}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            placeholder="Ej. admin"
            className={`mt-1 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold text-marino/60">
            Correo (opcional)
          </span>
          <input
            name="email"
            type="email"
            maxLength={160}
            defaultValue={email ?? ""}
            autoComplete="off"
            placeholder="Opcional"
            className={`mt-1 ${inputClass}`}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-marino/15 bg-white px-4 py-2.5 text-xs font-extrabold text-marino transition hover:bg-arena disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <UserCog className="size-3.5" aria-hidden="true" />
        )}
        Guardar acceso
      </button>
    </form>
  );
}
