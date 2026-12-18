import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Check, Clock3, PawPrint, ShieldCheck } from "lucide-react";
import { getBranding } from "@/lib/branding";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Acceso al panel administrativo de VetSoft.",
};

export default async function LoginPage() {
  const usuario = await getCurrentUser();

  if (usuario) redirect("/admin");

  const branding = await getBranding();

  return (
    <div className="flex min-h-dvh flex-col bg-white lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-marino p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-rojo/20 blur-3xl"
          aria-hidden="true"
        />
        <PawPrint
          className="pointer-events-none absolute -right-10 -bottom-8 size-72 rotate-12 text-white/5"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-white">
            <PawPrint className="size-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-extrabold">{branding.nombreComercial}</p>
            <p className="text-[10px] font-bold tracking-[0.18em] text-cielo/70 uppercase">
              {branding.eslogan ?? "Estética canina & Pet Shop"}
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-extrabold text-cielo/80">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Acceso para personal autorizado
          </p>
          <h2 className="mt-5 text-4xl leading-tight font-extrabold tracking-tight">
            El control de tu negocio, en un solo lugar.
          </h2>
          <p className="mt-4 text-sm leading-6 font-semibold text-cielo/70">
            Agenda, punto de venta, inventario, catálogos y reportes con la
            identidad de tu negocio.
          </p>

          <ul className="mt-7 space-y-3">
            {[
              "Próximas citas y estados operativos",
              "Cobro en mostrador con lector de códigos",
              "Inventario y reportes financieros",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 text-sm font-bold text-cielo/80"
              >
                <span className="flex size-5 items-center justify-center rounded-full bg-white/10">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] font-semibold text-cielo/45">
          <Clock3 className="size-3.5" aria-hidden="true" />
          {branding.zonaHoraria} · {branding.moneda}
        </div>
      </section>

      <section className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-marino/5 px-5 py-4 lg:items-center lg:justify-end">
          <span className="min-w-0 text-xs leading-snug font-extrabold break-words text-marino/60 lg:hidden">
            {branding.nombreComercial}
          </span>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-marino/65 transition hover:text-rojo-600"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Volver al sitio
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <LoginForm
            nombre={branding.nombreComercial}
            logoUrl={branding.logoUrl}
          />
        </div>

        <div className="border-t border-marino/5 px-5 py-4 text-center text-[10px] font-semibold text-marino/45">
          © {branding.nombreComercial}. Acceso restringido.
        </div>
      </section>
    </div>
  );
}
