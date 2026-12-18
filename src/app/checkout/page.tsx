import type { Metadata } from "next";
import Link from "next/link";
import { Check, Lock, Store } from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { getBranding } from "@/lib/branding";
import { prisma } from "@/lib/prisma";
import { CheckoutCliente } from "./checkout-cliente";

export const metadata: Metadata = {
  title: "Finalizar pedido",
  description:
    "Confirma tu pedido, paga en efectivo al recoger o por transferencia SPEI.",
};

export default async function CheckoutPage() {
  const [branding, cuentas] = await Promise.all([
    getBranding(),
    prisma.cuentaTransferencia.findMany({
      where: { activo: true },
      orderBy: { orden: "asc" },
      take: 2,
      select: {
        id: true,
        banco: true,
        titular: true,
        clabe: true,
        alias: true,
      },
    }),
  ]);

  return (
    <div className="flex min-h-dvh flex-col bg-arena">
      <div className="bg-marino px-4 py-2 text-center text-[11px] font-bold tracking-[0.12em] text-cielo uppercase sm:text-xs">
        Pedido en línea · Pago seguro · {branding.moneda}
      </div>

      <SiteHeader branding={branding} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Último paso
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Finalizar pedido
          </h1>
          <p className="max-w-xl text-sm leading-6 font-semibold text-marino/65">
            Confirma tus datos, elige cómo pagar y recoge en tienda. Tu cuenta
            se crea con el número de WhatsApp.
          </p>
        </div>

        <div className="mt-8">
          <CheckoutCliente
            cuentas={cuentas}
            moneda={branding.moneda}
            nombreComercial={branding.nombreComercial}
          />
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            {
              icono: Check,
              titulo: "Cuenta por WhatsApp",
              texto: "Tu historial queda ligado a tu número.",
            },
            {
              icono: Lock,
              titulo: "Pago protegido",
              texto: "Efectivo al recoger o transferencia validada.",
            },
            {
              icono: Store,
              titulo: "Recoge en tienda",
              texto: "Confirmamos disponibilidad por WhatsApp.",
            },
          ].map(({ icono: Icono, titulo, texto }) => (
            <div
              key={titulo}
              className="rounded-2xl border border-marino/8 bg-white p-4"
            >
              <Icono className="size-4 text-rojo" aria-hidden="true" />
              <p className="mt-2 text-xs font-extrabold">{titulo}</p>
              <p className="mt-1 text-[11px] leading-5 font-semibold text-marino/60">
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
          <Link href="/" className="transition hover:text-rojo-600">
            Volver al inicio
          </Link>
        </div>
      </footer>
    </div>
  );
}
