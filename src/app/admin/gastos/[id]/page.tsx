import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { formatCurrency } from "@/lib/format";
import {
  fechaGastoISO,
  formatearFechaGasto,
  METODO_GASTO_LABEL,
} from "@/lib/gastos";
import { obtenerCajaAbiertaParaGasto } from "@/lib/gastos-server";
import { prisma } from "@/lib/prisma";
import { GastoForm } from "../gasto-form";

export const metadata: Metadata = { title: "Editar gasto" };

export default async function EditarGastoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole(["ADMIN", "CASHIER"]);
  const { id } = await params;

  const [branding, gasto] = await Promise.all([
    getBranding(),
    prisma.gasto.findUnique({
      where: { id },
      include: {
        corteCaja: {
          select: {
            id: true,
            estado: true,
            usuario: { select: { nombre: true } },
          },
        },
      },
    }),
  ]);

  if (!gasto || !gasto.activo) notFound();

  const fecha = fechaGastoISO(gasto.fecha);

  if (gasto.corteCaja?.estado === "CERRADA") {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Finanzas
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Editar gasto
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            {gasto.descripcion}
          </p>
        </div>

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-900">
              <LockKeyhole className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-amber-950">
                Gasto en caja cerrada
              </h2>
              <p className="mt-1 text-xs leading-5 font-semibold text-amber-900/80">
                Este gasto pertenece a una caja que ya fue cerrada, así que no
                se puede modificar ni eliminar.
              </p>
            </div>
          </div>

          <dl className="mt-4 grid gap-3 rounded-xl border border-amber-200 bg-white/70 p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-bold text-marino/55">Fecha</dt>
              <dd className="mt-0.5 font-extrabold">
                {formatearFechaGasto(gasto.fecha)}
              </dd>
            </div>
            <div>
              <dt className="font-bold text-marino/55">Método de pago</dt>
              <dd className="mt-0.5 font-extrabold">
                {METODO_GASTO_LABEL[gasto.metodoPago]}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-bold text-marino/55">Descripción</dt>
              <dd className="mt-0.5 font-extrabold break-words">
                {gasto.descripcion}
              </dd>
            </div>
            <div>
              <dt className="font-bold text-marino/55">Monto</dt>
              <dd className="mt-0.5 font-extrabold text-rojo-700">
                -{formatCurrency(gasto.monto.toNumber(), branding.moneda)}
              </dd>
            </div>
          </dl>

          <Link
            href="/admin/gastos"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-marino/10 bg-white px-5 py-3 text-sm font-extrabold text-marino transition hover:bg-arena"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Volver a gastos
          </Link>
        </section>
      </div>
    );
  }

  let cajaAbiertaInfo: { usuarioNombre: string } | null = null;

  if (
    gasto.metodoPago === "EFECTIVO" &&
    gasto.corteCaja?.estado === "ABIERTA"
  ) {
    cajaAbiertaInfo = { usuarioNombre: gasto.corteCaja.usuario.nombre };
  } else {
    const cajaAbierta = await obtenerCajaAbiertaParaGasto(user.id);
    cajaAbiertaInfo = cajaAbierta
      ? { usuarioNombre: cajaAbierta.usuario.nombre }
      : null;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Finanzas
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Editar gasto
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          {gasto.descripcion}
        </p>
      </div>

      <GastoForm
        fechaHoy={fecha}
        cajaAbierta={cajaAbiertaInfo}
        gasto={{
          id: gasto.id,
          fecha,
          descripcion: gasto.descripcion,
          monto: gasto.monto.toNumber(),
          metodoPago: gasto.metodoPago,
        }}
      />
    </div>
  );
}
