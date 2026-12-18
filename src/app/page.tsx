import Image from "next/image";
import {
  ArrowRight,
  BellRing,
  CalendarCheck2,
  Check,
  ChevronRight,
  Clock3,
  Heart,
  LifeBuoy,
  Mail,
  MapPin,
  MessageCircle,
  PawPrint,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  type LucideIcon,
} from "lucide-react";
import { getBranding } from "@/lib/branding";
import { getWeekdayInTimeZone } from "@/lib/datetime";
import { resolverSoporte } from "@/lib/soporte";
import { SiteHeader } from "@/components/public/site-header";

const categorias: {
  titulo: string;
  descripcion: string;
  icono: LucideIcon;
  fondo: string;
  href: string;
}[] = [
  {
    titulo: "Baño y estética",
    descripcion: "Corte, baño y spa",
    icono: Scissors,
    fondo: "bg-cielo text-marino",
    href: "/agendar",
  },
  {
    titulo: "Alimentos",
    descripcion: "Croquetas y snacks",
    icono: ShoppingBag,
    fondo: "bg-crema text-rojo",
    href: "/tienda?categoria=alimentos",
  },
  {
    titulo: "Juguetes",
    descripcion: "Diversión y paseo",
    icono: Heart,
    fondo: "bg-cielo text-marino",
    href: "/tienda?categoria=juguetes",
  },
  {
    titulo: "Accesorios",
    descripcion: "Todo para su día",
    icono: Sparkles,
    fondo: "bg-crema text-rojo",
    href: "/tienda?categoria=accesorios",
  },
];

const beneficios: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: CalendarCheck2,
    titulo: "Agenda en tiempo real",
    texto:
      "El cliente elige servicio y tamaño, y ve solo los horarios realmente libres.",
  },
  {
    icono: BellRing,
    titulo: "Recordatorios automáticos",
    texto:
      "Avisos por Push y WhatsApp antes de cada cita, sin llamadas manuales.",
  },
  {
    icono: Store,
    titulo: "Compra y recoge",
    texto:
      "Tienda en línea con stock real y pago al recoger en sucursal.",
  },
];

export default async function Home() {
  const branding = await getBranding();
  const soporte = resolverSoporte(branding);
  const hoy = getWeekdayInTimeZone(branding.zonaHoraria);
  const horarioHoy = branding.horarios.find(
    (horario) => horario.diaSemana === hoy,
  );
  const direccionCompleta =
    [
      branding.direccion,
      branding.colonia,
      branding.ciudad,
      branding.estado,
      branding.codigoPostal,
    ]
      .filter(Boolean)
      .join(", ") || null;
  const horarioTexto = horarioHoy
    ? horarioHoy.cerrado
      ? "Cerrado hoy"
      : `${horarioHoy.abre} – ${horarioHoy.cierra}`
    : "Consulta horarios";

  return (
    <div className="flex flex-1 flex-col">
      <div className="bg-marino px-4 py-2 text-center text-[11px] font-bold tracking-[0.12em] text-cielo uppercase sm:text-xs">
        Agenda en línea · {branding.moneda} · {branding.ciudad ?? "México"}
      </div>

      <SiteHeader branding={branding} />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-linear-to-b from-cielo-100 via-white to-white">
          <div
            className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-rojo/10 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute top-40 -left-32 size-80 rounded-full bg-marino/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto grid max-w-7xl gap-14 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:px-8 lg:pt-20 lg:pb-28">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-marino/10 bg-white/80 px-4 py-2 text-xs font-extrabold text-marino shadow-sm">
                <Sparkles className="size-4 text-rojo" aria-hidden="true" />
                Cuidado profesional, trato de familia
              </span>

              <h1 className="mt-6 max-w-2xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Cuidamos a tu mejor amigo,{" "}
                <span className="text-rojo">como en casa.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-7 text-marino/70 sm:text-lg">
                {branding.descripcion ??
                  "Estética canina, alimentos y todo lo que necesita tu mascota en un solo lugar. Agenda en línea, llega a tu cita y nosotros nos encargamos del resto."}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="/agendar"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-7 py-4 text-base font-extrabold text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.98]"
                >
                  Agendar cita
                  <ArrowRight className="size-5" aria-hidden="true" />
                </a>
                <a
                  href="/agendar"
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-marino/10 bg-white px-7 py-4 text-base font-extrabold text-marino transition hover:border-marino/25 hover:bg-cielo-100"
                >
                  Ver servicios
                  <ChevronRight className="size-5" aria-hidden="true" />
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold text-marino/70">
                {[
                  "Horarios reales",
                  "Recordatorios Push",
                  "Pago en tienda",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="flex size-5 items-center justify-center rounded-full bg-cielo text-marino">
                      <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div id="agenda" className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div
                className="absolute -inset-4 -z-10 rotate-2 rounded-[2.5rem] bg-cielo"
                aria-hidden="true"
              />
              <div className="rounded-[2rem] border border-marino/10 bg-white p-6 shadow-float sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-extrabold tracking-[0.18em] text-marino/65 uppercase">
                      Disponibilidad
                    </p>
                    <h2 className="mt-1 text-2xl font-extrabold tracking-tight">
                      Hoy
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-cielo px-3 py-1.5 text-[11px] font-extrabold text-marino">
                    <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                    En vivo
                  </span>
                </div>

                <div className="mt-6 space-y-3">
                  {[
                    { hora: "9:00", estado: "3 lugares", tono: "text-emerald-700" },
                    { hora: "11:30", estado: "1 lugar", tono: "text-amber-700" },
                    { hora: "13:00", estado: "Disponible", tono: "text-emerald-700" },
                  ].map((slot) => (
                    <div
                      key={slot.hora}
                      className="flex items-center justify-between rounded-2xl border border-marino/5 bg-arena px-4 py-3.5"
                    >
                      <span className="flex items-center gap-3 text-sm font-extrabold">
                        <Clock3 className="size-4 text-marino/60" aria-hidden="true" />
                        {slot.hora} h
                      </span>
                      <span className={`text-xs font-extrabold ${slot.tono}`}>
                        {slot.estado}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  {["Chico", "Mediano", "Grande"].map((tamano, indice) => (
                    <span
                      key={tamano}
                      className={`rounded-xl px-2 py-2 text-center text-[11px] font-extrabold ${
                        indice === 1
                          ? "bg-marino text-white"
                          : "border border-marino/10 bg-white text-marino/60"
                      }`}
                    >
                      {tamano}
                    </span>
                  ))}
                </div>

                <a
                  href="/agendar"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-rojo px-5 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
                >
                  Elegir horario
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>

                <p className="mt-3 text-center text-[11px] font-semibold text-marino/60">
                  Los horarios se calculan según groomers y estaciones activas.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="servicios"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="flex flex-col gap-4 text-center sm:items-center">
            <span className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
              Para perros y gatos
            </span>
            <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
              Todo lo que tu mascota necesita, en un solo lugar
            </h2>
            <p className="max-w-xl text-base leading-7 text-marino/60">
              Servicios de estética y una tienda con stock real, pensada para
              consentirlos todos los días.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {categorias.map(({ titulo, descripcion, icono: Icono, fondo, href }) => (
              <a
                key={titulo}
                href={href}
                className="group flex flex-col items-center rounded-3xl border border-marino/5 bg-white p-6 text-center transition hover:-translate-y-1 hover:border-cielo-300 hover:shadow-card"
              >
                <span
                  className={`flex size-24 items-center justify-center rounded-full transition group-hover:scale-105 ${fondo}`}
                >
                  <Icono className="size-10" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-base font-extrabold">{titulo}</h3>
                <p className="mt-1 text-sm font-semibold text-marino/65">
                  {descripcion}
                </p>
              </a>
            ))}
          </div>
        </section>

        <section id="beneficios" className="bg-arena py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <span className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
                  Así funciona
                </span>
                <h2 className="mt-4 max-w-md text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                  Menos espera. Más tiempo juntos.
                </h2>
                <p className="mt-4 max-w-md text-base leading-7 text-marino/60">
                  Un sistema conectado para que el cliente agenda sin fricción y
                  el equipo trabaja con información clara en todo momento.
                </p>
                <div className="mt-8 flex items-center gap-3 rounded-2xl border border-marino/5 bg-white p-4 shadow-sm">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cielo text-marino">
                    <ShieldCheck className="size-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-bold text-marino/70">
                    Identificación por WhatsApp, sin contraseñas para el cliente.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {beneficios.map(({ icono: Icono, titulo, texto }) => (
                  <article
                    key={titulo}
                    className="rounded-3xl border border-marino/5 bg-white p-6 shadow-sm"
                  >
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-cielo text-marino">
                      <Icono className="size-6" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-base font-extrabold">{titulo}</h3>
                    <p className="mt-2 text-sm leading-6 font-semibold text-marino/65">
                      {texto}
                    </p>
                  </article>
                ))}
                <article className="rounded-3xl bg-marino p-6 text-white shadow-card">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-cielo">
                    <Smartphone className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-base font-extrabold">
                    Web, iOS y Android
                  </h3>
                  <p className="mt-2 text-sm leading-6 font-semibold text-cielo/70">
                    Instálalo como app y recibe avisos aunque no tengas la página
                    abierta.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section
          id="galeria"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
                Galería
              </span>
              <h2 className="mt-4 max-w-xl text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                Así cuidamos a tu mejor amigo
              </h2>
              <p className="mt-3 max-w-lg text-base leading-7 text-marino/60">
                Baños relajantes, cortes a su medida y mucho cariño. Un espacio
                limpio y tranquilo para que salgan felices.
              </p>
            </div>
            <a
              href="/agendar"
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-rojo px-6 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
            >
              Reservar una cita
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <figure className="group relative aspect-[16/10] overflow-hidden rounded-3xl sm:col-span-2">
              <Image
                src="/images/grooming-bath.webp"
                alt="Groomer bañando con cuidado a un perro blanco en una tina moderna"
                fill
                sizes="(max-width: 768px) 100vw, 1200px"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-marino/85 via-marino/30 to-transparent p-6 text-white">
                <p className="text-[10px] font-extrabold tracking-[0.18em] text-cielo/80 uppercase">
                  Baño relajante
                </p>
                <p className="mt-1 text-lg font-extrabold sm:text-xl">
                  Agua tibia, productos suaves y paciencia.
                </p>
              </figcaption>
            </figure>

            <figure className="group relative aspect-square overflow-hidden rounded-3xl">
              <Image
                src="/images/grooming-haircut.webp"
                alt="Groomer cortando el pelo a un perro mediano con tijeras"
                fill
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-marino/85 via-marino/25 to-transparent p-5 text-white">
                <p className="text-[10px] font-extrabold tracking-[0.18em] text-cielo/80 uppercase">
                  Corte a su medida
                </p>
                <p className="mt-1 text-base font-extrabold">
                  Tijera, máquina y mucho detalle.
                </p>
              </figcaption>
            </figure>

            <figure className="group relative aspect-square overflow-hidden rounded-3xl">
              <Image
                src="/images/grooming-pets.webp"
                alt="Perro golden retriever y gato recién bañados en la estética"
                fill
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-marino/85 via-marino/25 to-transparent p-5 text-white">
                <p className="text-[10px] font-extrabold tracking-[0.18em] text-cielo/80 uppercase">
                  Salen felices
                </p>
                <p className="mt-1 text-base font-extrabold">
                  Consentidos de pies a cabeza.
                </p>
              </figcaption>
            </figure>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="flex items-start gap-3 rounded-2xl border border-marino/8 bg-white p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo text-marino">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.16em] text-marino/60 uppercase">
                  Visítanos
                </p>
                <p className="mt-1 text-xs leading-5 font-bold text-marino/75">
                  {direccionCompleta ?? "Configura tu dirección en el panel"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-marino/8 bg-white p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo text-marino">
                <LifeBuoy className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold tracking-[0.16em] text-marino/60 uppercase">
                  Atención al cliente
                </p>
                <p className="mt-1 text-xs leading-5 font-bold text-marino/75">
                  {soporte.horario ?? "Escríbenos por WhatsApp o correo."}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {soporte.whatsappUrl && (
                    <a
                      href={soporte.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Atención al cliente por WhatsApp"
                      className="inline-flex items-center gap-1.5 rounded-full bg-rojo px-3.5 py-2 text-[11px] font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
                    >
                      <MessageCircle className="size-3.5" aria-hidden="true" />
                      Atención al cliente
                    </a>
                  )}
                  {soporte.email && (
                    <a
                      href={`mailto:${soporte.email}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 bg-white px-3.5 py-2 text-[11px] font-extrabold text-marino/70 transition hover:bg-cielo-100"
                    >
                      <Mail className="size-3.5" aria-hidden="true" />
                      Correo
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-marino/8 bg-white p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo text-marino">
                <Clock3 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.16em] text-marino/60 uppercase">
                  Horario de hoy
                </p>
                <p className="mt-1 text-xs font-bold text-marino/75">
                  {horarioTexto}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-marino px-6 py-12 text-white sm:px-10 lg:px-14 lg:py-16">
            <div
              className="pointer-events-none absolute -top-20 -right-10 size-72 rounded-full bg-rojo/20 blur-3xl"
              aria-hidden="true"
            />
            <PawPrint
              className="pointer-events-none absolute -right-8 -bottom-10 size-56 rotate-12 text-white/5"
              aria-hidden="true"
            />

            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <p className="text-xs font-extrabold tracking-[0.18em] text-cielo/75 uppercase">
                  Agenda hoy mismo
                </p>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                  Tu mascota merece consentirse.
                </h2>
                <p className="mt-3 text-base leading-7 font-semibold text-cielo/70">
                  Elige servicio, tamaño y horario. Nosotros confirmamos y te
                  recordamos por WhatsApp y Push.
                </p>
              </div>
              <a
                href="/agendar"
                className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-rojo px-8 py-4 text-base font-extrabold whitespace-nowrap text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.98] lg:self-center"
              >
                Agendar cita
                <ArrowRight className="size-5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-marino/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              {branding.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={branding.logoUrl}
                  alt={branding.nombreComercial}
                  className="max-h-10 w-auto max-w-32 object-contain"
                />
              ) : (
                <span className="flex size-10 items-center justify-center rounded-xl bg-marino text-white">
                  <PawPrint className="size-5" aria-hidden="true" />
                </span>
              )}
              <div>
                <p className="text-sm font-extrabold">
                  {branding.nombreComercial}
                </p>
                <p className="text-xs font-semibold text-marino/60">
                  {branding.eslogan ?? "Estética canina & Pet Shop"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold text-marino/65">
              {(soporte.whatsappUrl || soporte.email) && (
                <a
                  href={soporte.whatsappUrl ?? `mailto:${soporte.email}`}
                  target={soporte.whatsappUrl ? "_blank" : undefined}
                  rel={soporte.whatsappUrl ? "noopener noreferrer" : undefined}
                  className="flex items-center gap-1.5 font-extrabold text-rojo-600 transition hover:text-rojo-700"
                >
                  <LifeBuoy className="size-3.5" aria-hidden="true" />
                  Atención al cliente
                </a>
              )}
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden="true" />
                {direccionCompleta ?? "Dirección por configurar"}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 className="size-3.5" aria-hidden="true" />
                {branding.zonaHoraria}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-marino/5 pt-6 text-[11px] font-semibold text-marino/60 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {branding.nombreComercial}. Precios en {branding.moneda}.
            </p>
            <p className="flex flex-wrap items-center gap-2">
              <a
                href="/manual"
                className="font-extrabold text-marino/75 underline-offset-4 transition hover:text-rojo-600 hover:underline"
              >
                Manual para clientes
              </a>
              <span aria-hidden="true" className="text-marino/30">
                ·
              </span>
              <a
                href="/login"
                className="font-extrabold text-marino/75 underline-offset-4 transition hover:text-rojo-600 hover:underline"
              >
                Acceso equipo
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
