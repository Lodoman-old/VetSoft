import {
  BookOpen,
  CheckCircle2,
  Heart,
  Info,
  Scissors,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Manual, ManualRol } from "@/lib/manuales";

const ICONOS: Record<ManualRol, LucideIcon> = {
  cliente: Heart,
  cajero: Wallet,
  groomer: Scissors,
  admin: ShieldCheck,
};

export function ManualView({ manual }: { manual: Manual }) {
  const Icono = ICONOS[manual.id];

  return (
    <article className="overflow-hidden rounded-3xl border border-marino/10 bg-white shadow-card">
      <header className="relative overflow-hidden bg-marino px-6 py-7 text-white sm:px-8">
        <span
          className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-cielo/10 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/10">
            <Icono className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold tracking-[0.18em] text-cielo/70 uppercase">
              Manual de uso
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
              {manual.titulo}
            </h2>
            <p className="mt-1 max-w-2xl text-sm font-semibold text-cielo/80">
              {manual.resumen}
            </p>
          </div>
        </div>
        <p className="relative mt-4 max-w-2xl text-xs leading-relaxed font-semibold text-cielo/75">
          {manual.intro}
        </p>
      </header>

      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-marino/10 bg-arena p-4">
            <p className="flex items-center gap-2 text-[10px] font-extrabold tracking-[0.14em] text-marino/60 uppercase">
              <BookOpen className="size-3.5" aria-hidden="true" />
              Contenido
            </p>
            <nav className="mt-3 space-y-1">
              {manual.secciones.map((seccion, index) => (
                <a
                  key={seccion.titulo}
                  href={`#${manual.id}-${index + 1}`}
                  className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-[11px] font-bold text-marino/70 transition hover:bg-white hover:text-rojo-600"
                >
                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-marino/10 text-[9px] font-extrabold text-marino/70">
                    {index + 1}
                  </span>
                  {seccion.titulo}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          {manual.secciones.map((seccion, index) => (
            <section
              key={seccion.titulo}
              id={`${manual.id}-${index + 1}`}
              className="scroll-mt-24 rounded-2xl border border-marino/8 bg-white p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-rojo/10 text-xs font-extrabold text-rojo-700">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-marino">
                    {seccion.titulo}
                  </h3>
                  {seccion.descripcion && (
                    <p className="mt-1 text-xs font-semibold text-marino/60">
                      {seccion.descripcion}
                    </p>
                  )}
                </div>
              </div>

              <ol className="mt-4 space-y-2">
                {seccion.pasos.map((paso, pasoIndex) => (
                  <li
                    key={`${seccion.titulo}-${pasoIndex}`}
                    className="flex items-start gap-2.5 text-[13px] leading-relaxed font-semibold text-marino/75"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    {paso}
                  </li>
                ))}
              </ol>

              {seccion.nota && (
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed font-semibold text-amber-900">
                  <Info
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {seccion.nota}
                </p>
              )}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
