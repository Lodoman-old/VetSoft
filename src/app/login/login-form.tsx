"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  ArrowRight,
  Loader2,
  Lock,
  PawPrint,
  User,
} from "lucide-react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({
  nombre,
  logoUrl,
}: {
  nombre: string;
  logoUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    {},
  );

  return (
    <div className="w-full max-w-md">
      <div className="flex items-center gap-3">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={nombre}
            className="max-h-12 w-auto max-w-28 shrink-0 object-contain sm:max-w-40"
          />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-marino text-white shadow-card">
            <PawPrint className="size-6" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm leading-snug font-extrabold break-words">
            {nombre}
          </p>
          <p className="mt-0.5 text-[10px] font-bold tracking-[0.16em] text-marino/55 uppercase">
            Panel administrativo
          </p>
        </div>
      </div>

      <h1 className="mt-8 text-3xl font-extrabold tracking-tight">
        Iniciar sesión
      </h1>
      <p className="mt-2 text-sm leading-6 font-semibold text-marino/65">
        Acceso exclusivo para el equipo. Usa tu usuario o correo y tu
        contraseña.
      </p>

      <form action={formAction} className="mt-7 space-y-4">
        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Usuario o correo
          </span>
          <span className="relative mt-1.5 block">
            <User
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-marino/40"
              aria-hidden="true"
            />
            <input
              type="text"
              name="identifier"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="tu usuario o tu@correo.mx"
              className="w-full rounded-2xl border border-marino/10 bg-white py-3 pr-4 pl-11 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/35 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
            />
          </span>
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Contraseña
          </span>
          <span className="relative mt-1.5 block">
            <Lock
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-marino/40"
              aria-hidden="true"
            />
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-2xl border border-marino/10 bg-white py-3 pr-4 pl-11 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/35 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
            />
          </span>
        </label>

        {state.error && (
          <p
            role="alert"
            className="rounded-2xl border border-rojo/15 bg-rojo-50 px-4 py-3 text-sm font-bold text-rojo-700"
          >
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rojo px-6 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Entrando...
            </>
          ) : (
            <>
              Entrar al panel
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-xs font-semibold text-marino/55">
        ¿No eres parte del equipo?{" "}
        <Link
          href="/"
          className="font-extrabold text-marino/75 underline-offset-4 hover:text-rojo-600 hover:underline"
        >
          Volver al sitio
        </Link>
      </p>
    </div>
  );
}
