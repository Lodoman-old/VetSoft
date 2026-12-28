import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  CalendarClock,
  Package,
  ReceiptText,
  Scissors,
  TrendingUp,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import {
  diferenciaEnDias,
  getDayRange,
  getTodayISO,
  restarDias,
} from "@/lib/datetime";
import { formatCurrency, formatDateShort } from "@/lib/format";
import {
  fechaUTCGasto,
  formatearFechaGasto,
  METODO_GASTO_LABEL,
} from "@/lib/gastos";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Reportes" };

const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; hasta?: string }>;
}) {
  await requireRole(["ADMIN"]);
  const branding = await getBranding();
  const parametros = await searchParams;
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

  const inicio = getDayRange(desde, branding.zonaHoraria).start;
  const fin = getDayRange(hasta, branding.zonaHoraria).end;
  const ahora = new Date();
  const hace45 = restarDias(ahora, 45);

  const [ventas, productos, mascotas, citasCobradas, gastos] =
    await Promise.all([
    prisma.venta.findMany({
      where: {
        fechaVenta: { gte: inicio, lt: fin },
        estado: "PAGADA",
      },
      include: { detalles: true, pagos: true },
      orderBy: { fechaVenta: "desc" },
    }),
    prisma.producto.findMany({
      where: { activo: true, esInsumo: false },
      select: {
        id: true,
        nombre: true,
        stock: true,
        stockMinimo: true,
        unidad: true,
      },
    }),
    prisma.mascota.findMany({
      where: {
        activo: true,
        citas: { none: { fechaHoraInicio: { gte: hace45 } } },
      },
      include: {
        cliente: { select: { nombre: true, apellidos: true } },
        citas: {
          orderBy: { fechaHoraInicio: "desc" },
          take: 1,
          select: { fechaHoraInicio: true },
        },
      },
      take: 30,
    }),
    prisma.cita.findMany({
      where: {
        estado: "COBRADA",
        fechaHoraInicio: { gte: inicio, lt: fin },
      },
      select: {
        totalFinal: true,
        totalEstimado: true,
        groomer: {
          select: {
            nombre: true,
            comisionPorcentaje: true,
          },
        },
      },
    }),
    prisma.gasto.findMany({
      where: {
        activo: true,
        fecha: {
          gte: fechaUTCGasto(desde),
          lte: fechaUTCGasto(hasta),
        },
      },
      orderBy: [{ fecha: "desc" }, { createdAt: "desc" }],
      include: { usuario: { select: { nombre: true } } },
    }),
  ]);

  const stockBajo = productos.filter(
    (producto) => producto.stock <= producto.stockMinimo,
  );

  let ingresosServicios = 0;
  let ingresosProductos = 0;
  let costo = 0;
  let descuentos = 0;
  let totalCobrado = 0;

  const topProductos = new Map<
    string,
    { nombre: string; cantidad: number; ingresos: number }
  >();

  for (const venta of ventas) {
    descuentos += venta.descuento.toNumber();
    totalCobrado += venta.total.toNumber();

    for (const detalle of venta.detalles) {
      const subtotal = detalle.subtotal.toNumber();
      costo += detalle.costoUnitario.toNumber() * detalle.cantidad;

      if (detalle.tipo === "PRODUCTO") {
        ingresosProductos += subtotal;
        const key = detalle.productoId ?? detalle.descripcion;
        const actual = topProductos.get(key) ?? {
          nombre: detalle.descripcion,
          cantidad: 0,
          ingresos: 0,
        };
        topProductos.set(key, {
          ...actual,
          cantidad: actual.cantidad + detalle.cantidad,
          ingresos: actual.ingresos + subtotal,
        });
      } else {
        ingresosServicios += subtotal;
      }
    }
  }

  const totalLineas = ingresosServicios + ingresosProductos;
  const utilidad = totalCobrado - costo;
  const totalGastos = gastos.reduce(
    (suma, gasto) => suma + gasto.monto.toNumber(),
    0,
  );
  const utilidadNeta = utilidad - totalGastos;
  const ticketPromedio = ventas.length > 0 ? totalCobrado / ventas.length : 0;
  const porcentajeServicios =
    totalLineas > 0 ? (ingresosServicios / totalLineas) * 100 : 0;
  const porcentajeProductos = 100 - porcentajeServicios;

  const top = [...topProductos.values()]
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 8);

  const productividad = new Map<
    string,
    {
      nombre: string;
      citas: number;
      ingresos: number;
      porcentaje: number;
      comision: number;
    }
  >();

  for (const cita of citasCobradas) {
    const nombre = cita.groomer?.nombre ?? "Sin asignar";
    const porcentaje = cita.groomer?.comisionPorcentaje.toNumber() ?? 0;
    const actual = productividad.get(nombre) ?? {
      nombre,
      citas: 0,
      ingresos: 0,
      porcentaje,
      comision: 0,
    };
    const ingresos =
      actual.ingresos +
      (cita.totalFinal?.toNumber() ?? cita.totalEstimado.toNumber());

    productividad.set(nombre, {
      ...actual,
      citas: actual.citas + 1,
      ingresos,
      porcentaje,
      comision: ingresos * (porcentaje / 100),
    });
  }

  const groomers = [...productividad.values()].sort(
    (a, b) => b.ingresos - a.ingresos,
  );

  const stats = [
    {
      label: "Total cobrado",
      value: formatCurrency(totalCobrado),
      detalle: `${ventas.length} tickets`,
      icono: TrendingUp,
      fondo: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Servicios",
      value: formatCurrency(ingresosServicios),
      detalle: `${porcentajeServicios.toFixed(0)}% de las líneas`,
      icono: Scissors,
      fondo: "bg-cielo text-marino",
    },
    {
      label: "Productos",
      value: formatCurrency(ingresosProductos),
      detalle: `${porcentajeProductos.toFixed(0)}% de las líneas`,
      icono: Package,
      fondo: "bg-crema text-[#a8541a]",
    },
    {
      label: "Gastos del periodo",
      value: formatCurrency(totalGastos),
      detalle: `${gastos.length} ${gastos.length === 1 ? "gasto" : "gastos"}`,
      icono: ReceiptText,
      fondo: "bg-rojo-50 text-rojo-700",
    },
    {
      label: "Utilidad neta",
      value: formatCurrency(utilidadNeta),
      detalle: `Bruta: ${formatCurrency(utilidad)} · Costo: ${formatCurrency(costo)}`,
      icono: BarChart3,
      fondo: "bg-marino text-white",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Finanzas y operación
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Reportes
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/65">
            Del {formatDateShort(inicio, branding.zonaHoraria)} al{" "}
            {formatDateShort(new Date(fin.getTime() - 1), branding.zonaHoraria)}
          </p>
        </div>

        <form className="flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
              Desde
            </span>
            <input
              type="date"
              name="desde"
              defaultValue={desde}
              className="mt-1 rounded-xl border border-marino/10 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-rojo"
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
              className="mt-1 rounded-xl border border-marino/10 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-rojo"
            />
          </label>
          <button
            type="submit"
            className="rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800"
          >
            Aplicar
          </button>
          <a
            href={`/api/reportes/export?desde=${desde}&hasta=${hasta}`}
            className="rounded-xl border border-marino/10 bg-white px-4 py-2.5 text-xs font-extrabold text-marino/70 transition hover:bg-cielo-100"
          >
            Descargar CSV
          </a>
        </form>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(({ label, value, detalle, icono: Icono, fondo }) => (
          <div
            key={label}
            className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                  {label}
                </p>
                <p className="mt-2 text-xl font-extrabold">{value}</p>
              </div>
              <span className={`flex size-9 items-center justify-center rounded-xl ${fondo}`}>
                <Icono className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-[11px] font-semibold text-marino/65">
              {detalle}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold">Mezcla de ingresos</h2>
            <span className="text-[10px] font-bold text-marino/65">
              Antes de descuentos
            </span>
          </div>

          <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-arena">
            <div
              className="bg-marino"
              style={{ width: `${porcentajeServicios}%` }}
            />
            <div
              className="bg-rojo"
              style={{ width: `${porcentajeProductos}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-bold text-marino/65">
            <span>Servicios {porcentajeServicios.toFixed(0)}%</span>
            <span>Productos {porcentajeProductos.toFixed(0)}%</span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-arena p-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                Ticket promedio
              </p>
              <p className="mt-1 text-sm font-extrabold">
                {formatCurrency(ticketPromedio)}
              </p>
            </div>
            <div className="rounded-xl bg-arena p-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                Descuentos
              </p>
              <p className="mt-1 text-sm font-extrabold">
                {formatCurrency(descuentos)}
              </p>
            </div>
            <div className="rounded-xl bg-arena p-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                Costo de ventas
              </p>
              <p className="mt-1 text-sm font-extrabold">
                {formatCurrency(costo)}
              </p>
            </div>
            <div className="rounded-xl bg-arena p-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                Gastos del periodo
              </p>
              <p className="mt-1 text-sm font-extrabold text-rojo-700">
                {formatCurrency(totalGastos)}
              </p>
            </div>
          </div>

          {ventas.length === 0 && (
            <p className="mt-4 rounded-xl bg-arena px-3 py-4 text-xs font-semibold text-marino/65">
              No hay ventas en este periodo. Cobra en el POS para empezar a
              llenar los reportes.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold">Stock bajo</h2>
            <Link
              href="/admin/inventario"
              className="text-[10px] font-extrabold text-rojo-600 hover:underline"
            >
              Inventario
            </Link>
          </div>
          {stockBajo.length === 0 ? (
            <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              Sin alertas de stock.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {stockBajo.slice(0, 6).map((producto) => (
                <li
                  key={producto.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-rojo-50/60 px-3 py-2"
                >
                  <span className="min-w-0 truncate text-xs font-bold">
                    {producto.nombre}
                  </span>
                  <span className="shrink-0 text-[10px] font-extrabold text-rojo-700">
                    {producto.stock}/{producto.stockMinimo}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold">Productos más vendidos</h2>
            <Package className="size-4 text-marino/60" aria-hidden="true" />
          </div>
          {top.length === 0 ? (
            <p className="mt-3 rounded-xl bg-arena px-3 py-4 text-xs font-semibold text-marino/65">
              Aún no hay productos vendidos en el periodo.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-marino/5">
              {top.map((producto, indice) => (
                <li
                  key={producto.nombre}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-arena text-[10px] font-extrabold text-marino/65">
                      {indice + 1}
                    </span>
                    <span className="truncate text-xs font-bold">
                      {producto.nombre}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-extrabold">
                      {producto.cantidad} pzas
                    </p>
                    <p className="text-[10px] font-semibold text-marino/65">
                      {formatCurrency(producto.ingresos)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold">Productividad por groomer</h2>
            <Users className="size-4 text-marino/60" aria-hidden="true" />
          </div>
          {groomers.length === 0 ? (
            <p className="mt-3 rounded-xl bg-arena px-3 py-4 text-xs font-semibold text-marino/65">
              No hay citas cobradas en el periodo.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {groomers.map((groomer) => (
                <div
                  key={groomer.nombre}
                  className="flex items-center justify-between gap-3 rounded-xl bg-arena px-3 py-2"
                >
                  <div>
                    <p className="text-xs font-extrabold">{groomer.nombre}</p>
                    <p className="text-[10px] font-semibold text-marino/65">
                      {groomer.citas} servicios
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-extrabold">
                      {formatCurrency(groomer.ingresos)}
                    </p>
                    {groomer.porcentaje > 0 && (
                      <p className="text-[10px] font-semibold text-marino/55">
                        Comisión {groomer.porcentaje}% ·{" "}
                        {formatCurrency(groomer.comision)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold">Gastos del periodo</h2>
            <p className="text-[10px] font-semibold text-marino/65">
              {gastos.length === 0
                ? "Sin gastos registrados"
                : `${gastos.length} ${gastos.length === 1 ? "gasto" : "gastos"} · ${formatCurrency(totalGastos)}`}
            </p>
          </div>
          <Link
            href={`/admin/gastos?desde=${desde}&hasta=${hasta}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
          >
            Ver gastos
          </Link>
        </div>

        {gastos.length === 0 ? (
          <p className="mt-3 rounded-xl bg-arena px-3 py-4 text-xs font-semibold text-marino/65">
            No hay gastos registrados en este periodo.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-marino/5">
            {gastos.slice(0, 12).map((gasto) => (
              <li
                key={gasto.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold break-words">
                    {gasto.descripcion}
                  </p>
                  <p className="text-[10px] font-semibold text-marino/55">
                    {formatearFechaGasto(gasto.fecha)} ·{" "}
                    {METODO_GASTO_LABEL[gasto.metodoPago]} · Registró{" "}
                    {gasto.usuario.nombre}
                  </p>
                </div>
                <p className="shrink-0 text-xs font-extrabold text-rojo-700">
                  -{formatCurrency(gasto.monto.toNumber())}
                </p>
              </li>
            ))}
            {gastos.length > 12 && (
              <li className="pt-2.5 text-[10px] font-semibold text-marino/55">
                Y {gastos.length - 12} gastos más en el periodo.{" "}
                <Link
                  href={`/admin/gastos?desde=${desde}&hasta=${hasta}`}
                  className="font-extrabold text-rojo-600 hover:underline"
                >
                  Ver todos
                </Link>
              </li>
            )}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold">
              Retención · sin volver en 45 días
            </h2>
            <p className="text-[10px] font-semibold text-marino/65">
              Mascotas activas sin una cita reciente.
            </p>
          </div>
          <CalendarClock className="size-4 text-marino/60" aria-hidden="true" />
        </div>

        {mascotas.length === 0 ? (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            Todas las mascotas tienen actividad reciente.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                <tr>
                  <th className="py-2">Mascota</th>
                  <th className="py-2">Cliente</th>
                  <th className="py-2">Última cita</th>
                  <th className="py-2 text-right">Días sin volver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-marino/5">
                {mascotas.map((mascota) => {
                  const ultima = mascota.citas[0]?.fechaHoraInicio;
                  const dias = ultima
                    ? diferenciaEnDias(ultima, ahora)
                    : null;

                  return (
                    <tr key={mascota.id}>
                      <td className="py-2 font-extrabold">{mascota.nombre}</td>
                      <td className="py-2 font-semibold text-marino/60">
                        {mascota.cliente.nombre} {mascota.cliente.apellidos ?? ""}
                      </td>
                      <td className="py-2 font-semibold text-marino/60">
                        {ultima
                          ? formatDateShort(ultima, branding.zonaHoraria)
                          : "Sin citas"}
                      </td>
                      <td className="py-2 text-right font-extrabold text-rojo-600">
                        {dias === null ? "—" : `${dias} días`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
