import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, PawPrint, Store, Truck } from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { getBranding } from "@/lib/branding";
import { prisma } from "@/lib/prisma";
import { Catalogo } from "./catalogo";

export const metadata: Metadata = {
  title: "Tienda",
  description:
    "Alimentos, juguetes, accesorios e higiene para perros y gatos. Compra en línea y paga al recoger.",
};

type PageProps = {
  searchParams: Promise<{ categoria?: string }>;
};

export default async function TiendaPage({ searchParams }: PageProps) {
  const { categoria } = await searchParams;

  const [branding, categorias, productos] = await Promise.all([
    getBranding(),
    prisma.categoriaProducto.findMany({
      where: { activo: true },
      orderBy: { orden: "asc" },
      select: { id: true, nombre: true, slug: true },
    }),
    prisma.producto.findMany({
      where: { activo: true, esInsumo: false },
      orderBy: [{ nombre: "asc" }],
      include: { categoria: { select: { nombre: true, slug: true } } },
    }),
  ]);

  const productosDTO = productos.map((producto) => ({
    id: producto.id,
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    precioVenta: producto.precioVenta.toNumber(),
    precioComparativo: producto.precioComparativo?.toNumber() ?? null,
    stock: producto.stock,
    stockMinimo: producto.stockMinimo,
    categoria: producto.categoria?.nombre ?? "General",
    categoriaSlug: producto.categoria?.slug ?? "general",
  }));

  const categoriaInicial = categorias.some(
    (categoriaItem) => categoriaItem.slug === categoria,
  )
    ? (categoria as string)
    : "todos";

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <div className="bg-marino px-4 py-2 text-center text-[11px] font-bold tracking-[0.12em] text-cielo uppercase sm:text-xs">
        Stock real · Pago al recoger · {branding.moneda}
      </div>

      <SiteHeader branding={branding} />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-linear-to-b from-cielo-100 via-white to-white">
          <div
            className="pointer-events-none absolute -top-20 -right-20 size-80 rounded-full bg-rojo/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 lg:px-8 lg:pt-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-marino/10 bg-white/80 px-4 py-2 text-xs font-extrabold text-marino shadow-sm">
              <PawPrint className="size-4 text-rojo" aria-hidden="true" />
              Tienda para consentirlos
            </span>

            <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
                  Todo para tu mascota,{" "}
                  <span className="text-rojo">listo para llevar.</span>
                </h1>
                <p className="mt-4 max-w-xl text-base leading-7 text-marino/70">
                  Elige tus productos, agrégalos al carrito y recógelos en
                  tienda. También puedes sumarlos a tu próxima cita.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-bold text-marino/70">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                  <Check className="size-3.5 text-emerald-700" aria-hidden="true" />
                  Stock actualizado
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                  <Store className="size-3.5 text-marino/60" aria-hidden="true" />
                  Pago al recoger
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                  <Truck className="size-3.5 text-marino/60" aria-hidden="true" />
                  Recoge en sucursal
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <Catalogo
            productos={productosDTO}
            categorias={categorias}
            categoriaInicial={categoriaInicial}
          />
        </section>

        <section className="px-4 pb-14 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 rounded-3xl bg-marino px-6 py-8 text-white sm:flex-row sm:items-center sm:px-8">
            <div>
              <p className="text-xs font-extrabold tracking-[0.18em] text-cielo/75 uppercase">
                ¿Ya tienes cita?
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
                Suma tus productos al servicio de estética.
              </h2>
            </div>
            <Link
              href="/agendar"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-rojo px-6 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
            >
              Armar un servicio
              <ArrowRight className="size-4" aria-hidden="true" />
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
            <Link href="/agendar" className="transition hover:text-rojo-600">
              Agendar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
