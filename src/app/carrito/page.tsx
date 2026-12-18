import type { Metadata } from "next";
import Link from "next/link";
import { Check, Lock, PawPrint, UserRound } from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { getBranding } from "@/lib/branding";
import { CarritoCliente } from "./carrito-cliente";

export const metadata: Metadata = {
  title: "Carrito",
  description:
    "Revisa tu pedido, ajusta cantidades y confirma por WhatsApp. Pago al recoger en tienda.",
};

export default async function CarritoPage() {
  const branding = await getBranding();

  return (
    <div className="flex min-h-dvh flex-col bg-arena">
      <div className="bg-marino px-4 py-2 text-center text-[11px] font-bold tracking-[0.12em] text-cielo uppercase sm:text-xs">
        Pedido en línea · Pago al recoger · {branding.moneda}
      </div>

      <SiteHeader branding={branding} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Casi listo
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Tu carrito
          </h1>
          <p className="max-w-xl text-sm leading-6 font-semibold text-marino/65">
            Revisa productos y servicios, ajusta cantidades y envía tu pedido por
            WhatsApp. Lo pagas al recoger en tienda.
          </p>
          <p className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border border-marino/10 bg-white px-3 py-2 text-xs font-bold text-marino/70">
            <UserRound className="size-3.5 text-marino/60" aria-hidden="true" />
            Compra como invitado: no necesitas crear una cuenta.
          </p>
        </div>

        <div className="mt-8">
          <CarritoCliente branding={branding} />
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          {[
            {
              icono: Check,
              titulo: "Confirmación por WhatsApp",
              texto: "Revisamos stock y horario antes de confirmar.",
            },
            {
              icono: Lock,
              titulo: "Sin pagos en línea",
              texto: "Pagas al recoger con efectivo, tarjeta o transferencia.",
            },
            {
              icono: PawPrint,
              titulo: "Atención personal",
              texto: "Cualquier duda, escríbenos directamente.",
            },
          ].map(({ icono: Icono, titulo, texto }) => (
            <div
              key={titulo}
              className="rounded-2xl border border-marino/8 bg-white p-4"
            >
              <Icono className="size-5 text-rojo" aria-hidden="true" />
              <p className="mt-2 text-sm font-extrabold">{titulo}</p>
              <p className="mt-1 text-xs leading-5 font-semibold text-marino/60">
                {texto}
              </p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-marino/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-xs font-semibold text-marino/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {branding.nombreComercial}. Precios en {branding.moneda}.
          </p>
          <div className="flex gap-4">
            <Link href="/tienda" className="transition hover:text-rojo-600">
              Tienda
            </Link>
            <Link href="/agendar" className="transition hover:text-rojo-600">
              Agendar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
