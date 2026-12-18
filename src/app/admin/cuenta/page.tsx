import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Mi contraseña" };

const ROL_LABEL: Record<string, string> = {
  ADMIN: "Administrador",
  GROOMER: "Groomer",
  CASHIER: "Cajero",
};

export default async function CuentaPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-marino"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver al panel
        </Link>
        <p className="mt-3 text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Mi cuenta
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <KeyRound className="size-6 text-rojo-600" aria-hidden="true" />
          Cambiar mi contraseña
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          {user.nombre} · @{user.username}
          {user.email ? ` · ${user.email}` : ""} ·{" "}
          {ROL_LABEL[user.rol] ?? user.rol}
        </p>
      </div>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo-100 text-marino">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-extrabold">Seguridad de tu acceso</h2>
            <p className="mt-1 text-xs leading-5 font-semibold text-marino/60">
              Para cambiar tu contraseña necesitas escribir la actual. Si no la
              recuerdas, pide a un administrador que la restablezca desde
              Usuarios.
            </p>
          </div>
        </div>

        <div className="mt-5">
          <PasswordForm />
        </div>
      </section>
    </div>
  );
}
