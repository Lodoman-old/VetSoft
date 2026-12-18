import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock3, PawPrint, Sparkles, Store } from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { getBranding } from "@/lib/branding";
import { addDaysISO, getTodayISO, parseISODate } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { AgendarBuilder } from "./agendar-builder";

export const metadata: Metadata = {
  title: "Agendar estética",
  description:
    "Elige el tipo de baño, el tamaño de tu mascota y los extras. Arma tu servicio y agrégalo al carrito.",
};

export default async function AgendarPage() {
  const [branding, servicios, groomers] = await Promise.all([
    getBranding(),
    prisma.servicio.findMany({
      where: { activo: true, requiereCita: true },
      include: { precios: true },
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    }),
    prisma.usuario.findMany({
      where: { rol: "GROOMER", activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, avatarUrl: true },
    }),
  ]);

  const serviciosDTO = servicios.map((servicio) => ({
    id: servicio.id,
    nombre: servicio.nombre,
    slug: servicio.slug,
    descripcion: servicio.descripcion,
    categoria: servicio.categoria,
    especies: servicio.especies,
    precioBase: servicio.precioBase.toNumber(),
    duracionMinutos: servicio.duracionMinutos,
    precios: servicio.precios.map((precio) => ({
      tamano: precio.tamano,
      precio: precio.precio.toNumber(),
      duracionMinutos: precio.duracionMinutos,
    })),
  }));

  const hoyISO = getTodayISO(branding.zonaHoraria);
  const dias = Array.from({ length: 14 }, (_, indice) => {
    const iso = addDaysISO(hoyISO, indice);
    const { year, month, day } = parseISODate(iso);
    const fecha = new Date(Date.UTC(year, month - 1, day, 12));

    const formatear = (opciones: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat("es-MX", {
        timeZone: branding.zonaHoraria,
        ...opciones,
      }).format(fecha);

    return {
      iso,
      diaSemana: formatear({ weekday: "short" }),
      dia: formatear({ day: "numeric" }),
      mes: formatear({ month: "short" }),
      esHoy: indice === 0,
    };
  });

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <div className="bg-marino px-4 py-2 text-center text-[11px] font-bold tracking-[0.12em] text-cielo uppercase sm:text-xs">
        Elige · Combina · Agrega al carrito
      </div>

      <SiteHeader branding={branding} />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-linear-to-b from-cielo-100 via-white to-white">
          <div
            className="pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-marino/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 lg:px-8 lg:pt-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-marino/10 bg-white/80 px-4 py-2 text-xs font-extrabold text-marino shadow-sm">
              <Sparkles className="size-4 text-rojo" aria-hidden="true" />
              Estética a su medida
            </span>

            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              Arma el baño perfecto para{" "}
              <span className="text-rojo">tu mejor amigo.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-marino/70">
              Elige especie, tamaño, tipo de baño y extras. El precio se calcula
              al instante y puedes agregarlo al carrito junto con tus productos.
            </p>

            <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold text-marino/70">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                <Check className="size-3.5 text-emerald-700" aria-hidden="true" />
                Precio por tamaño
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                <Clock3 className="size-3.5 text-marino/60" aria-hidden="true" />
                Duración estimada
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                <Store className="size-3.5 text-marino/60" aria-hidden="true" />
                Pago al recoger
              </span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <AgendarBuilder
            servicios={serviciosDTO}
            dias={dias}
            groomers={groomers}
          />
        </section>

        <section className="px-4 pb-14 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 rounded-3xl bg-arena px-6 py-8 sm:flex-row sm:items-center sm:px-8">
            <div>
              <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
                También necesitas productos
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
                Suma alimento, juguetes o higiene a tu pedido.
              </h2>
            </div>
            <Link
              href="/tienda"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-marino px-6 py-3.5 text-sm font-extrabold text-white transition hover:bg-marino-800"
            >
              Ir a la tienda
              <PawPrint className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-marino/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-xs font-semibold text-marino/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {branding.nombreComercial}. Precios en {branding.moneda}.
          </p>
          <div className="flex gap-4">
            <Link href="/" className="transition hover:text-rojo-600">
              Inicio
            </Link>
            <Link href="/tienda" className="transition hover:text-rojo-600">
              Tienda
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
