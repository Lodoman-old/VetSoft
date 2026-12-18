import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Dog,
  ReceiptText,
  RotateCcw,
  Scissors,
  ShoppingCart,
  XCircle,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { formatCurrency, formatDateLong, formatTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { actualizarEstadoCita, asignarGroomerCita } from "../actions";
import { CheckinForm } from "./checkin-form";
import { ReagendarForm } from "./reagendar-form";
import { ReembolsoServicioForm } from "./reembolso-servicio-form";

export const metadata: Metadata = { title: "Detalle de cita" };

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

const METODO_LABEL: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  TRANSFERENCIA: "Transferencia SPEI",
  PAQUETE_PREPAGADO: "Paquete prepagado",
};

const APICEP_LABEL: Record<string, string> = {
  valid: "Pago validado por Banxico",
  invalid: "Transferencia no encontrada",
  pending: "Validación pendiente",
  error: "Error de validación",
};

export default async function CitaDetallePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const { error: errorAccion } = await searchParams;
  const branding = await getBranding();

  const cita = await prisma.cita.findUnique({
    where: { id },
    include: {
      cliente: true,
      mascota: true,
      groomer: { select: { id: true, nombre: true } },
      servicios: { include: { servicio: true } },
      venta: {
        include: {
          detalles: { orderBy: { id: "asc" } },
          pagos: { orderBy: { createdAt: "asc" } },
          cuentaTransferencia: { select: { banco: true } },
          notasCredito: { select: { id: true } },
        },
      },
    },
  });

  if (!cita) notFound();

  // Las citas creadas desde el checkout web comparten una venta. Solo la
  // primera queda ligada por `citaId`; las demás se localizan por el folio en
  // las notas para que no se puedan cobrar dos veces desde el POS.
  const folioVentaWeb =
    cita.notasInternas?.match(/Pedido web (W-[A-Z0-9-]+)/i)?.[1] ?? null;

  const ventaCita =
    cita.venta ??
    (folioVentaWeb
      ? await prisma.venta.findUnique({
          where: { folio: folioVentaWeb },
          include: {
            detalles: { orderBy: { id: "asc" } },
            pagos: { orderBy: { createdAt: "asc" } },
            cuentaTransferencia: { select: { banco: true } },
            notasCredito: { select: { id: true } },
          },
        })
      : null);

  const groomers = await prisma.usuario.findMany({
    where: { rol: "GROOMER", activo: true },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });

  const fechaISO = new Intl.DateTimeFormat("en-CA", {
    timeZone: branding.zonaHoraria,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(cita.fechaHoraInicio);

  const fechaHora = (fecha: Date) =>
    new Intl.DateTimeFormat("es-MX", {
      timeZone: branding.zonaHoraria,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(fecha);

  const nombreCliente =
    `${cita.cliente.nombre} ${cita.cliente.apellidos ?? ""}`.trim();

  const citaCerrada = ["CANCELADA", "NO_ASISTIO"].includes(cita.estado);

  const puedeCobrar =
    !ventaCita &&
    !["COBRADA", "CANCELADA", "NO_ASISTIO"].includes(cita.estado);

  const notasInternasCriticas =
    cita.notasInternas && !cita.notasInternas.startsWith("Pedido web ");

  const montoServicioVenta =
    ventaCita?.detalles
      .filter((detalle) => detalle.tipo !== "PRODUCTO")
      .reduce((suma, detalle) => suma + detalle.subtotal.toNumber(), 0) ?? 0;
  const conservaProductos =
    ventaCita?.detalles.some((detalle) => detalle.tipo === "PRODUCTO") ?? false;
  const puedeReembolsarServicio =
    Boolean(ventaCita) &&
    ventaCita?.estado === "PAGADA" &&
    ventaCita.notasCredito.length === 0 &&
    montoServicioVenta > 0 &&
    !["CANCELADA", "NO_ASISTIO"].includes(cita.estado);

  const productosTicket =
    ventaCita?.detalles.filter((detalle) => detalle.tipo === "PRODUCTO") ??
    [];
  const metodoPago = ventaCita?.pagos[0]?.metodo;

  const acciones: { estado: string; label: string; tono: string }[] = [];

  if (cita.estado === "AGENDADA") {
    acciones.push(
      { estado: "EN_RECEPCION", label: "Marcar llegada", tono: "primary" },
      { estado: "NO_ASISTIO", label: "No asistió", tono: "neutral" },
      { estado: "CANCELADA", label: "Cancelar", tono: "danger" },
    );
  } else if (cita.estado === "EN_RECEPCION") {
    acciones.push({
      estado: "EN_PROCESO",
      label: "Iniciar servicio",
      tono: "primary",
    });
  } else if (cita.estado === "EN_PROCESO") {
    acciones.push({
      estado: "LISTA_ENTREGA",
      label: "Marcar lista para entrega",
      tono: "primary",
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/admin/agenda?fecha=${fechaISO}${
            cita.groomer ? `&groomerId=${cita.groomer.id}` : ""
          }`}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-marino"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a la agenda
        </Link>
        <span
          className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold ${
            ESTADO_CLASE[cita.estado] ?? "bg-arena text-marino/60"
          }`}
        >
          {ESTADO_LABEL[cita.estado] ?? cita.estado}
        </span>
      </div>

      {errorAccion && (
        <p className="flex items-start gap-2 rounded-2xl border border-rojo/15 bg-rojo-50 px-4 py-3 text-xs font-bold text-rojo-700">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {errorAccion}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
                  Cita
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {cita.mascota.nombre}
                </h1>
                <p className="mt-1 text-sm font-semibold text-marino/60">
                  {cita.cliente.nombre} {cita.cliente.apellidos ?? ""} ·{" "}
                  {cita.cliente.telefonoWhatsapp}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-extrabold">
                  {formatTime(cita.fechaHoraInicio, branding.zonaHoraria)} –{" "}
                  {formatTime(cita.fechaHoraFin, branding.zonaHoraria)}
                </p>
                <p className="text-[11px] font-semibold text-marino/50">
                  {formatDateLong(cita.fechaHoraInicio, branding.zonaHoraria)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-arena p-3">
                <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/45 uppercase">
                  Groomer
                </p>
                <p className="mt-1 text-xs font-extrabold">
                  {cita.groomer?.nombre ?? "Sin asignar"}
                </p>
              </div>
              <div className="rounded-xl bg-arena p-3">
                <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/45 uppercase">
                  Tamaño
                </p>
                <p className="mt-1 text-xs font-extrabold">
                  {cita.mascota.tamano}
                </p>
              </div>
              <div className="rounded-xl bg-arena p-3">
                <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/45 uppercase">
                  Total estimado
                </p>
                <p className="mt-1 text-xs font-extrabold">
                  {formatCurrency(cita.totalFinal?.toNumber() ?? cita.totalEstimado.toNumber())}
                </p>
              </div>
            </div>

            {(cita.mascota.agresivo ||
              cita.mascota.alergias ||
              cita.mascota.condicionesMedicas ||
              notasInternasCriticas) && (
              <div className="mt-4 rounded-xl border border-rojo/15 bg-rojo-50 p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold text-rojo-700">
                  <AlertTriangle className="size-3.5" aria-hidden="true" />
                  Notas críticas
                </p>
                <div className="mt-1.5 space-y-1 text-[11px] font-semibold text-rojo-700/80">
                  {cita.mascota.agresivo && <p>Mascota reactiva: manejo especial.</p>}
                  {cita.mascota.alergias && <p>Alergias: {cita.mascota.alergias}</p>}
                  {cita.mascota.condicionesMedicas && (
                    <p>Condiciones: {cita.mascota.condicionesMedicas}</p>
                  )}
                  {notasInternasCriticas && <p>Notas: {cita.notasInternas}</p>}
                </div>
              </div>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold">Check-in / Recepción</h2>
                {cita.recepcionEn && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[9px] font-extrabold text-emerald-700">
                    Registrado
                  </span>
                )}
              </div>

              {cita.recepcionEn ? (
                <div className="mt-2 space-y-2">
                  <p className="text-[11px] font-semibold text-marino/60">
                    {fechaHora(cita.recepcionEn)}
                    {cita.recepcionNombre
                      ? ` · Entregó: ${cita.recepcionNombre}`
                      : ""}
                  </p>
                  {cita.recepcionFirmaUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cita.recepcionFirmaUrl}
                      alt="Firma de recepción"
                      className="max-h-28 w-full rounded-xl border border-marino/10 bg-white object-contain"
                    />
                  )}
                  {cita.recepcionFotoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cita.recepcionFotoUrl}
                      alt="Foto de recepción"
                      className="max-h-40 w-full rounded-xl border border-marino/10 object-cover"
                    />
                  )}
                </div>
              ) : citaCerrada ? (
                <p className="mt-2 rounded-xl bg-arena px-3 py-2 text-[11px] font-semibold text-marino/55">
                  La cita está cerrada; no se puede registrar recepción.
                </p>
              ) : (
                <CheckinForm
                  citaId={cita.id}
                  tipo="recepcion"
                  nombreInicial={nombreCliente}
                />
              )}
            </div>

            <div className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold">Check-out / Entrega</h2>
                {cita.entregaEn && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[9px] font-extrabold text-emerald-700">
                    Registrado
                  </span>
                )}
              </div>

              {cita.entregaEn ? (
                <div className="mt-2 space-y-2">
                  <p className="text-[11px] font-semibold text-marino/60">
                    {fechaHora(cita.entregaEn)}
                    {cita.entregaNombre
                      ? ` · Recibió: ${cita.entregaNombre}`
                      : ""}
                  </p>
                  {cita.entregaFirmaUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cita.entregaFirmaUrl}
                      alt="Firma de entrega"
                      className="max-h-28 w-full rounded-xl border border-marino/10 bg-white object-contain"
                    />
                  )}
                  {cita.entregaFotoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cita.entregaFotoUrl}
                      alt="Foto de entrega"
                      className="max-h-40 w-full rounded-xl border border-marino/10 object-cover"
                    />
                  )}
                </div>
              ) : citaCerrada ? (
                <p className="mt-2 rounded-xl bg-arena px-3 py-2 text-[11px] font-semibold text-marino/55">
                  La cita está cerrada; no se puede registrar entrega.
                </p>
              ) : (
                <CheckinForm
                  citaId={cita.id}
                  tipo="entrega"
                  nombreInicial={nombreCliente}
                />
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Scissors className="size-4 text-marino/55" aria-hidden="true" />
              <h2 className="text-sm font-extrabold">Servicios</h2>
            </div>
            <ul className="mt-3 divide-y divide-marino/5">
              {cita.servicios.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div>
                    <p className="text-xs font-extrabold">
                      {item.servicio.nombre}
                    </p>
                    <p className="text-[10px] font-semibold text-marino/50">
                      {item.duracionMinutos} min
                    </p>
                  </div>
                  <p className="text-xs font-extrabold">
                    {formatCurrency(item.precio.toNumber())}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ReceiptText className="size-4 text-marino/55" aria-hidden="true" />
                <h2 className="text-sm font-extrabold">Ticket y productos</h2>
              </div>
              {ventaCita && (
                <Link
                  href={`/admin/pos/ticket/${ventaCita.id}`}
                  className="text-[10px] font-extrabold text-rojo-600 hover:underline"
                >
                  Abrir ticket
                </Link>
              )}
            </div>

            {ventaCita ? (
              <>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-arena px-2.5 py-1 text-[10px] font-extrabold text-marino/65">
                    Total {formatCurrency(ventaCita.total.toNumber())}
                  </span>
                  <span className="rounded-full bg-cielo px-2.5 py-1 text-[10px] font-extrabold text-marino/70">
                    Pago:{" "}
                    {metodoPago
                      ? METODO_LABEL[metodoPago] ?? metodoPago
                      : "Sin registrar"}
                  </span>
                  {ventaCita.cuentaTransferencia && (
                    <span className="rounded-full bg-crema px-2.5 py-1 text-[10px] font-extrabold text-[#a8541a]">
                      Transferencia ·{" "}
                      {ventaCita.cuentaTransferencia.banco}
                    </span>
                  )}
                  {ventaCita.apicepStatus && (
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        ventaCita.apicepStatus === "valid"
                          ? "bg-emerald-50 text-emerald-700"
                          : ventaCita.apicepStatus === "invalid"
                            ? "bg-rojo-50 text-rojo-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {APICEP_LABEL[ventaCita.apicepStatus] ??
                        ventaCita.apicepStatus}
                    </span>
                  )}
                  {ventaCita.comprobanteUrl && (
                    <a
                      href={ventaCita.comprobanteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-marino/65 ring-1 ring-marino/10 hover:bg-arena"
                    >
                      Ver comprobante
                    </a>
                  )}
                </div>

                <p className="mt-3 text-[10px] font-extrabold tracking-[0.1em] text-marino/45 uppercase">
                  Productos y servicios del ticket
                </p>
                <ul className="mt-1.5 divide-y divide-marino/5">
                  {ventaCita.detalles.map((detalle) => (
                    <li
                      key={detalle.id}
                      className="flex items-start justify-between gap-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold">
                          {detalle.descripcion}
                        </p>
                        <p className="text-[10px] font-semibold text-marino/50">
                          {detalle.tipo === "PRODUCTO"
                            ? "Producto"
                            : "Servicio"}{" "}
                          · {detalle.cantidad} ×{" "}
                          {formatCurrency(detalle.precioUnitario.toNumber())}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs font-extrabold">
                        {formatCurrency(detalle.subtotal.toNumber())}
                      </p>
                    </li>
                  ))}
                </ul>

                <p className="mt-2 rounded-lg bg-arena px-2.5 py-1.5 text-[10px] font-semibold text-marino/55">
                  {productosTicket.length > 0
                    ? `${productosTicket.length} producto${
                        productosTicket.length === 1 ? "" : "s"
                      } incluido${productosTicket.length === 1 ? "" : "s"} en esta cita.`
                    : "Esta cita no tiene productos adicionales en el ticket."}
                </p>
              </>
            ) : (
              <p className="mt-3 rounded-xl bg-arena px-3 py-3 text-xs font-semibold text-marino/55">
                La cita aún no se ha cobrado. Al abrir el POS se cargan sus
                servicios; puedes agregar shampoo, alimento, collares u otros
                productos antes de generar el ticket.
              </p>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-3">
          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-extrabold">Acciones</h2>

            {puedeCobrar ? (
              <Link
                href={`/admin/pos?citaId=${cita.id}`}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-rojo px-4 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
              >
                <ShoppingCart className="size-4" aria-hidden="true" />
                Cobrar en POS
              </Link>
            ) : ventaCita ? (
              <Link
                href={`/admin/pos/ticket/${ventaCita.id}`}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-marino px-4 py-3 text-sm font-extrabold text-white transition hover:bg-marino-800"
              >
                <ReceiptText className="size-4" aria-hidden="true" />
                Ver ticket {ventaCita.folio}
              </Link>
            ) : (
              <p className="mt-3 rounded-xl bg-arena px-3 py-2 text-xs font-semibold text-marino/60">
                Esta cita no se puede cobrar en su estado actual.
              </p>
            )}

            {acciones.length > 0 && (
              <div className="mt-3 space-y-2">
                {acciones.map((accion) => (
                  <form key={accion.estado} action={actualizarEstadoCita}>
                    <input type="hidden" name="id" value={cita.id} />
                    <input type="hidden" name="estado" value={accion.estado} />
                    <button
                      type="submit"
                      className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
                        accion.tono === "primary"
                          ? "bg-cielo-100 text-marino hover:bg-cielo-200"
                          : accion.tono === "danger"
                            ? "border border-rojo/15 bg-rojo-50 text-rojo-700 hover:bg-rojo-100"
                            : "border border-marino/10 bg-white text-marino/60 hover:bg-arena"
                      }`}
                    >
                      {accion.estado === "CANCELADA" ||
                      accion.estado === "NO_ASISTIO" ? (
                        <XCircle className="size-3.5" aria-hidden="true" />
                      ) : accion.estado === "LISTA_ENTREGA" ? (
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Clock3 className="size-3.5" aria-hidden="true" />
                      )}
                      {accion.label}
                    </button>
                  </form>
                ))}
              </div>
            )}

            {cita.estado === "COBRADA" && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                Cita cobrada. El ticket ya está disponible.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <Scissors className="size-4 text-marino/55" aria-hidden="true" />
              Groomer asignado
            </h2>
            <form action={asignarGroomerCita} className="mt-2 flex gap-2">
              <input type="hidden" name="id" value={cita.id} />
              <select
                name="groomerId"
                defaultValue={cita.groomer?.id ?? ""}
                className="min-w-0 flex-1 rounded-xl border border-marino/10 bg-white px-2.5 py-2 text-xs font-bold outline-none focus:border-rojo"
              >
                <option value="">Sin asignar</option>
                {groomers.map((groomer) => (
                  <option key={groomer.id} value={groomer.id}>
                    {groomer.nombre}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-marino px-3 py-2 text-[10px] font-extrabold text-white transition hover:bg-marino-800"
              >
                Guardar
              </button>
            </form>
            {!cita.groomer && (
              <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-800">
                Esta reserva llegó del portal. Asígnala a un groomer para que
                aparezca en su columna.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <CalendarDays className="size-4 text-marino/55" aria-hidden="true" />
              Reagendar
            </h2>
            <ReagendarForm
              citaId={cita.id}
              fechaISO={fechaISO}
              hora={formatTime(cita.fechaHoraInicio, branding.zonaHoraria)}
              groomerId={cita.groomer?.id ?? null}
              groomers={groomers}
            />
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <RotateCcw className="size-4 text-marino/55" aria-hidden="true" />
              Reembolso del servicio
            </h2>
            {puedeReembolsarServicio ? (
              <ReembolsoServicioForm
                citaId={cita.id}
                montoEstimado={montoServicioVenta}
                conservaProductos={conservaProductos}
              />
            ) : ventaCita?.notasCredito.length ? (
              <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[10px] font-semibold text-amber-900">
                Esta venta ya tiene una nota de crédito registrada.
              </p>
            ) : (
              <p className="mt-2 rounded-xl bg-arena px-3 py-2 text-[10px] font-semibold text-marino/55">
                Disponible cuando la cita tenga una venta pagada.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <Dog className="size-4 text-marino/55" aria-hidden="true" />
              Mascota
            </h2>
            <div className="mt-2 space-y-1 text-[11px] font-semibold text-marino/60">
              <p>{cita.mascota.raza ?? "Sin raza"}</p>
              <p>{cita.mascota.tamano}</p>
              {cita.mascota.pesoKg && <p>{cita.mascota.pesoKg.toNumber()} kg</p>}
              {cita.mascota.notasGrooming && (
                <p className="rounded-lg bg-arena px-2 py-1.5">
                  {cita.mascota.notasGrooming}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <CalendarDays className="size-4 text-marino/55" aria-hidden="true" />
              Agenda
            </h2>
            <p className="mt-2 text-[10px] font-semibold text-marino/50">
              {formatDateLong(cita.fechaHoraInicio, branding.zonaHoraria)}
            </p>
            <p className="text-xs font-extrabold">
              {formatTime(cita.fechaHoraInicio, branding.zonaHoraria)} –{" "}
              {formatTime(cita.fechaHoraFin, branding.zonaHoraria)}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
