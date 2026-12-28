import type { Metadata } from "next";
import Link from "next/link";
import {
  LockKeyhole,
  Pencil,
  Plus,
  ReceiptText,
  Search,
} from "lucide-react";
import { BotonEliminar } from "@/components/admin/boton-eliminar";
import type { MetodoPagoGasto } from "@/generated/prisma/enums";
import { requireRole } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { getTodayISO } from "@/lib/datetime";
import { formatCurrency } from "@/lib/format";
import {
  fechaUTCGasto,
  formatearFechaGasto,
  METODO_GASTO_LABEL,
  METODOS_GASTO,
} from "@/lib/gastos";
import { prisma } from "@/lib/prisma";
import { eliminarGasto } from "./actions";

export const metadata: Metadata = { title: "Gastos" };

const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const METODOS_VALIDOS = new Set<string>(
  METODOS_GASTO.map((metodo) => metodo.value),
);

export default async function GastosPage({
  searchParams,
}: {
  searchParams: Promise<{
    desde?: string;
    hasta?: string;
    metodo?: string;
    q?: string;
  }>;
}) {
  const user = await requireRole(["ADMIN", "CASHIER"]);
  const [branding, parametros] = await Promise.all([
    getBranding(),
    searchParams,
  ]);

  const hoyISO = getTodayISO(branding.zonaHoraria);
  const inicioMes = `${hoyISO.slice(0, 8)}01`;

  const desde =
    parametros.desde && FECHA_REGEX.test(parametros.desde)
      ? parametros.desde
      : inicioMes;
  const hasta =
    parametros.hasta && FECHA_REGEX.test(parametros.hasta)
      ? parametros.hasta
      : hoyISO;
  const metodo =
    parametros.metodo && METODOS_VALIDOS.has(parametros.metodo)
      ? (parametros.metodo as MetodoPagoGasto)
      : undefined;
  const q = (parametros.q ?? "").trim().slice(0, 120);

  const gastos = await prisma.gasto.findMany({
    where: {
      activo: true,
      fecha: {
        gte: fechaUTCGasto(desde),
        lte: fechaUTCGasto(hasta),
      },
      ...(metodo ? { metodoPago: metodo } : {}),
      ...(q
        ? { descripcion: { contains: q, mode: "insensitive" as const } }
        : {}),
    },
    orderBy: [{ fecha: "desc" }, { createdAt: "desc" }],
    include: {
      usuario: { select: { nombre: true } },
      corteCaja: { select: { estado: true } },
    },
  });

  const totales: Record<string, number> = {
    total: 0,
    EFECTIVO: 0,
    TRANSFERENCIA: 0,
    TARJETA: 0,
    OTRO: 0,
  };

  for (const gasto of gastos) {
    const monto = gasto.monto.toNumber();
    totales.total += monto;
    totales[gasto.metodoPago] += monto;
  }

  const resumen = [
    {
      label: "Total del periodo",
      value: totales.total,
      clase: "text-marino",
    },
    {
      label: "Efectivo",
      value: totales.EFECTIVO,
      clase: "text-rojo-700",
    },
    {
      label: "Transferencia",
      value: totales.TRANSFERENCIA,
      clase: "text-marino/75",
    },
    {
      label: "Tarjeta",
      value: totales.TARJETA,
      clase: "text-marino/75",
    },
    {
      label: "Otro",
      value: totales.OTRO,
      clase: "text-marino/75",
    },
  ];

  const inputClass =
    "mt-1 w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-xs font-bold text-marino outline-none transition placeholder:text-marino/45 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Finanzas
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Gastos
          </h1>
          <p className="mt-1 max-w-2xl text-sm font-semibold text-marino/65">
            Registra renta, luz, nómina, facturas y otros pagos. Los gastos en
            efectivo se descuentan de la caja abierta.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user.rol === "ADMIN" && (
            <Link
              href={`/admin/reportes?desde=${desde}&hasta=${hasta}`}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-5 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
            >
              Ver reportes
            </Link>
          )}
          <Link
            href="/admin/gastos/nuevo"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
          >
            <Plus className="size-4" aria-hidden="true" />
            Nuevo gasto
          </Link>
        </div>
      </div>

      <form className="grid gap-3 rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_150px_150px_170px_auto] lg:items-end">
        <label className="relative block">
          <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            Buscar
          </span>
          <Search
            className="pointer-events-none absolute bottom-2.5 left-3 size-3.5 text-marino/50"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Por descripción..."
            className={`${inputClass} pl-9`}
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            Desde
          </span>
          <input
            type="date"
            name="desde"
            defaultValue={desde}
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            Hasta
          </span>
          <input
            type="date"
            name="hasta"
            defaultValue={hasta}
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
            Método
          </span>
          <select name="metodo" defaultValue={metodo ?? ""} className={inputClass}>
            <option value="">Todos</option>
            {METODOS_GASTO.map((opcion) => (
              <option key={opcion.value} value={opcion.value}>
                {opcion.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800"
          >
            Aplicar
          </button>
          <Link
            href="/admin/gastos"
            className="rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-xs font-extrabold text-marino/65 transition hover:bg-arena"
          >
            Limpiar
          </Link>
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {resumen.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
          >
            <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/55 uppercase">
              {item.label}
            </p>
            <p className={`mt-2 text-xl font-extrabold ${item.clase}`}>
              {formatCurrency(item.value, branding.moneda)}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {gastos.map((gasto) => {
          const cerrada = gasto.corteCaja?.estado === "CERRADA";

          return (
            <article
              key={gasto.id}
              className="min-w-0 rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-cielo px-2.5 py-1 text-[10px] font-extrabold text-marino/70">
                      {METODO_GASTO_LABEL[gasto.metodoPago]}
                    </span>
                    <span className="text-[11px] font-semibold text-marino/60">
                      {formatearFechaGasto(gasto.fecha)}
                    </span>
                    {gasto.metodoPago === "EFECTIVO" && !cerrada && (
                      <span className="text-[10px] font-extrabold text-emerald-700">
                        Descontado de caja
                      </span>
                    )}
                    {cerrada && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[9px] font-extrabold text-gray-500">
                        <LockKeyhole className="size-3" aria-hidden="true" />
                        Caja cerrada
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-extrabold break-words">
                    {gasto.descripcion}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold text-marino/50">
                    Registró {gasto.usuario.nombre}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <p className="text-base font-extrabold text-rojo-700">
                    -{formatCurrency(gasto.monto.toNumber(), branding.moneda)}
                  </p>
                  {!cerrada && (
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/admin/gastos/${gasto.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[11px] font-extrabold text-marino/65 transition hover:bg-cielo-100 hover:text-marino"
                      >
                        <Pencil className="size-3" aria-hidden="true" />
                        Editar
                      </Link>
                      <BotonEliminar
                        id={gasto.id}
                        nombre={gasto.descripcion}
                        action={eliminarGasto}
                        mensaje={`¿Eliminar el gasto "${gasto.descripcion}"?\n\nSi es en efectivo, dejará de descontarse de la caja.`}
                      />
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {gastos.length === 0 && (
          <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-12 text-center">
            <ReceiptText
              className="mx-auto size-8 text-marino/25"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-extrabold">
              No hay gastos en este periodo
            </p>
            <p className="mt-1 text-xs font-semibold text-marino/65">
              Registra un gasto o cambia el rango de fechas y filtros.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
