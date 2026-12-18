import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CalendarCheck2,
  CalendarPlus,
  Clock3,
  Contact,
  MessageCircle,
  Package,
  Plus,
  Scissors,
  ShieldAlert,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { getBranding } from "@/lib/branding";
import { getCurrentUser } from "@/lib/auth";
import { getDayRange, getTodayISO } from "@/lib/datetime";
import { limpiarSolicitudesExpiradas } from "@/lib/solicitudes";
import {
  formatCurrency,
  formatDateLong,
  formatDateShort,
  formatTime,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { EstadoCita } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Dashboard" };

const ESTADO_LABEL: Record<string, string> = {
  AGENDADA: "Agendada",
  EN_RECEPCION: "En recepción",
  EN_PROCESO: "En proceso",
  LISTA_ENTREGA: "Lista para entrega",
  COBRADA: "Cobrada",
  CANCELADA: "Cancelada",
  NO_ASISTIO: "No asistió",
};

const ESTADO_CLASE: Record<string, string> = {
  AGENDADA: "bg-cielo text-marino",
  EN_RECEPCION: "bg-amber-100 text-amber-800",
  EN_PROCESO: "bg-blue-100 text-blue-800",
  LISTA_ENTREGA: "bg-emerald-100 text-emerald-800",
  COBRADA: "bg-marino text-white",
  CANCELADA: "bg-gray-100 text-gray-500",
  NO_ASISTIO: "bg-gray-100 text-gray-500",
};

export default async function AdminDashboard() {
  const [user, branding] = await Promise.all([
    getCurrentUser(),
    getBranding(),
  ]);
  const hoyISO = getTodayISO(branding.zonaHoraria);
  const { start, end } = getDayRange(hoyISO, branding.zonaHoraria);

  await limpiarSolicitudesExpiradas();

  const [
    citas,
    ventasHoy,
    productos,
    verificacionesPendientes,
    proximasWeb,
    solicitudesPendientes,
  ] = await Promise.all([
      prisma.cita.findMany({
        where: { fechaHoraInicio: { gte: start, lt: end } },
        orderBy: { fechaHoraInicio: "asc" },
        include: {
          cliente: { select: { nombre: true, apellidos: true } },
          mascota: {
            select: {
              nombre: true,
              raza: true,
              agresivo: true,
              alergias: true,
            },
          },
          groomer: { select: { nombre: true } },
          servicios: {
            include: { servicio: { select: { nombre: true } } },
          },
        },
      }),
      prisma.venta.aggregate({
        where: {
          fechaVenta: { gte: start, lt: end },
          estado: "PAGADA",
        },
        _sum: { total: true },
        _count: true,
      }),
      prisma.producto.findMany({
        where: { activo: true, esInsumo: false },
        select: { id: true, nombre: true, stock: true, stockMinimo: true },
      }),
      prisma.venta.findMany({
        where: {
          canal: "TIENDA",
          estado: "PENDIENTE",
          cuentaTransferenciaId: null,
          OR: [
            { verificacion: { is: null } },
            { verificacion: { estado: { not: "VALIDADO" } } },
          ],
        },
        orderBy: { fechaVenta: "asc" },
        take: 5,
        include: {
          cliente: {
            select: { nombre: true, telefonoWhatsapp: true },
          },
          verificacion: { select: { estado: true } },
        },
      }),
      prisma.cita.findMany({
        where: {
          origen: "PORTAL",
          estado: "AGENDADA",
          fechaHoraInicio: { gte: new Date() },
        },
        orderBy: { fechaHoraInicio: "asc" },
        take: 6,
        include: {
          cliente: { select: { nombre: true, apellidos: true } },
          mascota: { select: { nombre: true } },
          groomer: { select: { nombre: true } },
          servicios: {
            include: { servicio: { select: { nombre: true } } },
          },
        },
      }),
      prisma.solicitudCheckout.findMany({
        where: {
          estado: { in: ["PENDIENTE", "ENVIADA"] },
          expiraEn: { gt: new Date() },
        },
        orderBy: { createdAt: "asc" },
        take: 5,
        include: {
          reservas: {
            orderBy: { fechaHoraInicio: "asc" },
            take: 1,
            select: { fechaHoraInicio: true },
          },
        },
      }),
    ]);

  const enProceso = citas.filter(
    (cita) =>
      cita.estado === EstadoCita.EN_RECEPCION ||
      cita.estado === EstadoCita.EN_PROCESO,
  ).length;
  const listas = citas.filter(
    (cita) => cita.estado === EstadoCita.LISTA_ENTREGA,
  ).length;
  const stockBajo = productos.filter(
    (producto) => producto.stock <= producto.stockMinimo,
  );
  const totalVentas = ventasHoy._sum.total?.toNumber() ?? 0;

  const stats = [
    {
      label: "Citas de hoy",
      value: String(citas.length),
      detalle: `${enProceso} en proceso · ${listas} por entregar`,
      icono: CalendarCheck2,
      fondo: "bg-cielo text-marino",
    },
    {
      label: "Ventas de hoy",
      value: formatCurrency(totalVentas, branding.moneda),
      detalle: `${ventasHoy._count} ticket${ventasHoy._count === 1 ? "" : "s"}`,
      icono: TrendingUp,
      fondo: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Stock bajo",
      value: String(stockBajo.length),
      detalle: "Productos por reabastecer",
      icono: AlertTriangle,
      fondo: "bg-rojo-50 text-rojo-600",
    },
    {
      label: "Clientes",
      value: String(
        new Set(citas.map((cita) => cita.clienteId)).size,
      ),
      detalle: "Con cita hoy",
      icono: Package,
      fondo: "bg-crema text-[#a8541a]",
    },
  ];

  const accesos = [
    { href: "/admin/pos", label: "Nuevo cobro", icono: ShoppingCart, roles: ["ADMIN", "GROOMER", "CASHIER"] },
    { href: "/admin/caja", label: "Caja", icono: Wallet, roles: ["ADMIN", "CASHIER"] },
    { href: "/admin/citas/nueva", label: "Nueva cita", icono: CalendarPlus, roles: ["ADMIN", "CASHIER"] },
    { href: "/admin/clientes", label: "Clientes", icono: Contact, roles: ["ADMIN", "GROOMER", "CASHIER"] },
    { href: "/admin/productos", label: "Productos", icono: Package, roles: ["ADMIN"] },
    { href: "/admin/servicios", label: "Servicios", icono: Scissors, roles: ["ADMIN"] },
    { href: "/admin/inventario", label: "Inventario", icono: Boxes, roles: ["ADMIN", "CASHIER"] },
  ].filter((acceso) => user && acceso.roles.includes(user.rol));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            {formatDateLong(new Date(), branding.zonaHoraria)}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            Hola, {user?.nombre.split(" ")[0] ?? "equipo"}.
          </h1>
          <p className="mt-1 text-sm font-semibold text-marino/60">
            Este es el resumen operativo de {branding.nombreComercial}.
          </p>
        </div>
        <Link
          href="/admin/agenda"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-5 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
        >
          <CalendarCheck2 className="size-4" aria-hidden="true" />
          Ver agenda
        </Link>
        <Link
          href="/admin/pos"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-5 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
        >
          <Plus className="size-4" aria-hidden="true" />
          Cobrar en mostrador
        </Link>
      </div>

      {solicitudesPendientes.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-900">
                <ShieldAlert className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-amber-950">
                  Clientes esperando su código de WhatsApp
                </h2>
                <p className="mt-0.5 text-[11px] font-semibold text-amber-900/80">
                  Ya apartaron horario y productos. Envía el OTP desde Pedidos;
                  el cliente lo captura en su ventana.
                </p>
              </div>
            </div>
            <Link
              href="/admin/pedidos#solicitudes"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-amber-950"
            >
              <MessageCircle className="size-3" aria-hidden="true" />
              Enviar códigos OTP
            </Link>
          </div>

          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {solicitudesPendientes.map((solicitud) => {
              const reserva = solicitud.reservas[0];

              return (
                <li
                  key={solicitud.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white/80 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold">
                      {solicitud.nombre} ·{" "}
                      <span className="font-mono">{solicitud.folio}</span>
                    </p>
                    <p className="text-[10px] font-semibold text-marino/60">
                      {reserva
                        ? `${formatDateShort(
                            reserva.fechaHoraInicio,
                            branding.zonaHoraria,
                          )} · ${formatTime(
                            reserva.fechaHoraInicio,
                            branding.zonaHoraria,
                          )} · `
                        : ""}
                      {solicitud.estado === "ENVIADA"
                        ? "Código enviado, esperando al cliente"
                        : "Falta enviar el código"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-extrabold">
                    {formatCurrency(solicitud.total.toNumber())}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {verificacionesPendientes.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-900">
                <ShieldAlert className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-amber-950">
                  Verificaciones por WhatsApp pendientes
                </h2>
                <p className="mt-0.5 text-[11px] font-semibold text-amber-900/80">
                  Envía el OTP manual y captura el código que responda el
                  cliente para poder cobrar el pedido.
                </p>
              </div>
            </div>
            <Link
              href="/admin/pedidos"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-amber-950"
            >
              <MessageCircle className="size-3" aria-hidden="true" />
              Atender verificaciones
            </Link>
          </div>

          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {verificacionesPendientes.map((pedido) => (
              <li
                key={pedido.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white/80 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold">
                    {pedido.cliente?.nombre ?? "Cliente"} ·{" "}
                    <span className="font-mono">{pedido.folio}</span>
                  </p>
                  <p className="text-[10px] font-semibold text-marino/60">
                    {pedido.verificacion?.estado === "ENVIADO"
                      ? "Código enviado, esperando respuesta"
                      : "Falta enviar el código"}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-extrabold">
                  {formatCurrency(pedido.total.toNumber())}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detalle, icono: Icono, fondo }) => (
          <div
            key={label}
            className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-extrabold">{value}</p>
              </div>
              <span className={`flex size-10 items-center justify-center rounded-xl ${fondo}`}>
                <Icono className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-[11px] font-semibold text-marino/65">
              {detalle}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold">Citas de hoy</h2>
              <p className="text-xs font-semibold text-marino/65">
                Orden cronológico · {branding.zonaHoraria}
              </p>
            </div>
            <span className="rounded-full bg-arena px-3 py-1.5 text-[10px] font-extrabold text-marino/60">
              {citas.length} en total
            </span>
          </div>

          {citas.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-2xl bg-arena px-5 py-10 text-center">
              <CalendarCheck2 className="size-8 text-marino/30" aria-hidden="true" />
              <p className="mt-3 text-sm font-extrabold">Sin citas para hoy</p>
              <p className="mt-1 max-w-xs text-xs font-semibold text-marino/65">
                Cuando se agenden citas aparecerán aquí con sus notas y estado.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-marino/5">
              {citas.map((cita) => {
                const notasCriticas =
                  cita.notasInternas &&
                  !cita.notasInternas.startsWith("Pedido web ");
                const critica =
                  cita.mascota.agresivo ||
                  Boolean(cita.mascota.alergias) ||
                  Boolean(notasCriticas);

                return (
                  <li key={cita.id} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-3">
                        <span className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-arena px-2 py-2">
                          <span className="text-sm font-extrabold">
                            {formatTime(cita.fechaHoraInicio, branding.zonaHoraria)}
                          </span>
                          <span className="text-[9px] font-bold text-marino/65">
                            {formatTime(cita.fechaHoraFin, branding.zonaHoraria)}
                          </span>
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold">
                            {cita.mascota.nombre}
                            <span className="ml-1.5 text-xs font-semibold text-marino/65">
                              · {cita.mascota.raza ?? "Sin raza"}
                            </span>
                          </p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-marino/65">
                            {cita.cliente.nombre} {cita.cliente.apellidos ?? ""}
                            {cita.groomer ? ` · ${cita.groomer.nombre}` : ""}
                          </p>
                          <p className="mt-1 text-[11px] font-semibold text-marino/65">
                            {cita.servicios
                              .map((item) => item.servicio.nombre)
                              .join(" + ")}
                          </p>
                          {critica && (
                            <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-rojo-50 px-2 py-1 text-[10px] font-extrabold text-rojo-700">
                              <AlertTriangle className="size-3" aria-hidden="true" />
                              Revisar notas críticas
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                            ESTADO_CLASE[cita.estado] ?? "bg-arena text-marino/60"
                          }`}
                        >
                          {ESTADO_LABEL[cita.estado] ?? cita.estado}
                        </span>
                        <Link
                          href={`/admin/citas/${cita.id}`}
                          aria-label={`Ver cita de ${cita.mascota.nombre}`}
                          className="flex size-8 items-center justify-center rounded-full border border-marino/10 text-marino/65 transition hover:bg-cielo-100 hover:text-marino"
                        >
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-extrabold">Accesos rápidos</h2>
            <div className="mt-3 space-y-2">
              {accesos.map(({ href, label, icono: Icono }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center justify-between rounded-xl border border-marino/8 px-3 py-2.5 text-sm font-bold text-marino/70 transition hover:border-cielo-300 hover:bg-cielo-100"
                >
                  <span className="flex items-center gap-2">
                    <Icono className="size-4" aria-hidden="true" />
                    {label}
                  </span>
                  <ArrowRight className="size-3.5 text-marino/60" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold">Reservas desde el portal</h2>
              <Link
                href="/admin/agenda"
                className="text-[10px] font-extrabold text-rojo-600 hover:underline"
              >
                Ver agenda
              </Link>
            </div>

            {proximasWeb.length === 0 ? (
              <p className="mt-3 rounded-xl bg-arena px-3 py-2 text-xs font-bold text-marino/60">
                Sin citas web próximas.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {proximasWeb.map((cita) => (
                  <li key={cita.id}>
                    <Link
                      href={`/admin/citas/${cita.id}`}
                      className="block rounded-xl border border-marino/8 px-3 py-2 transition hover:border-cielo-300 hover:bg-cielo-100"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-xs font-extrabold">
                          {cita.mascota.nombre}
                          <span className="ml-1 font-semibold text-marino/55">
                            · {cita.cliente.nombre}
                          </span>
                        </p>
                        <span className="shrink-0 text-[9px] font-extrabold text-marino/60">
                          {formatDateShort(
                            cita.fechaHoraInicio,
                            branding.zonaHoraria,
                          )}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] font-semibold text-marino/60">
                        {formatTime(
                          cita.fechaHoraInicio,
                          branding.zonaHoraria,
                        )}{" "}
                        ·{" "}
                        {cita.groomer
                          ? cita.groomer.nombre
                          : "Sin groomer asignado"}{" "}
                        ·{" "}
                        {cita.servicios
                          .map((item) => item.servicio.nombre)
                          .join(" + ")}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold">Stock bajo</h2>
              <Link
                href="/admin/inventario"
                className="text-[10px] font-extrabold text-rojo-600 hover:underline"
              >
                Ver todo
              </Link>
            </div>
            {stockBajo.length === 0 ? (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                Todo el inventario está por encima del mínimo.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {stockBajo.slice(0, 5).map((producto) => (
                  <li
                    key={producto.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-rojo-50/60 px-3 py-2"
                  >
                    <span className="min-w-0 truncate text-xs font-bold">
                      {producto.nombre}
                    </span>
                    <span className="shrink-0 text-[10px] font-extrabold text-rojo-700">
                      {producto.stock} / {producto.stockMinimo}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl bg-marino p-4 text-white">
            <Clock3 className="size-5 text-cielo/70" aria-hidden="true" />
            <p className="mt-2 text-sm font-extrabold">Sesión de trabajo</p>
            <p className="mt-1 text-[11px] font-semibold text-cielo/60">
              {user?.rol === "ADMIN"
                ? "Tienes acceso completo a catálogos, inventario y reportes."
                : "Tu acceso está limitado a las operaciones de tu rol."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
