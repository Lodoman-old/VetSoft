import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  ReceiptText,
  Search,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { bancoLabel } from "@/lib/bancos";
import { formatCurrency, formatDateShort, formatTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { limpiarSolicitudesExpiradas } from "@/lib/solicitudes";
import { telefonoVisible } from "@/lib/telefono";
import type { Prisma } from "@/generated/prisma/client";
import { marcarPedidoPagado, cancelarPedido } from "./actions";
import { SolicitudOtpAdmin } from "./solicitud-otp";
import { VerificacionPedido } from "./verificacion-pedido";

export const metadata: Metadata = { title: "Pedidos web" };

const ESTADO_CLASE: Record<string, string> = {
  PAGADA: "bg-emerald-50 text-emerald-700",
  PENDIENTE: "bg-amber-100 text-amber-800",
  CANCELADA: "bg-gray-100 text-gray-500",
  REEMBOLSADA: "bg-rojo-50 text-rojo-700",
};

const APICEP_CLASE: Record<string, string> = {
  valid: "bg-emerald-50 text-emerald-700",
  invalid: "bg-rojo-50 text-rojo-700",
  pending: "bg-amber-100 text-amber-800",
  error: "bg-gray-100 text-gray-600",
};

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const puedeGestionarPago =
    user.rol === "ADMIN" || user.rol === "CASHIER";
  const { q } = await searchParams;
  const termino = q?.trim() ?? "";
  const digitos = termino.replace(/\D/g, "");

  await limpiarSolicitudesExpiradas();

  const filtroPedidos: Prisma.VentaWhereInput = { canal: "TIENDA" };
  const filtroSolicitudes: Prisma.SolicitudCheckoutWhereInput = {
    estado: { in: ["PENDIENTE", "ENVIADA"] },
    expiraEn: { gt: new Date() },
  };

  if (termino) {
    const orCliente: Prisma.ClienteWhereInput[] = [
      { nombre: { contains: termino, mode: "insensitive" } },
      { apellidos: { contains: termino, mode: "insensitive" } },
    ];

    if (digitos.length >= 4) {
      orCliente.push({ telefonoWhatsapp: { contains: digitos } });
    }

    filtroPedidos.OR = [
      { folio: { contains: termino, mode: "insensitive" } },
      { cliente: { is: { OR: orCliente } } },
    ];

    const orSolicitud: Prisma.SolicitudCheckoutWhereInput[] = [
      { folio: { contains: termino, mode: "insensitive" } },
      { nombre: { contains: termino, mode: "insensitive" } },
    ];

    if (digitos.length >= 4) {
      orSolicitud.push({ telefono: { contains: digitos } });
    }

    filtroSolicitudes.OR = orSolicitud;
  }

  const [pedidos, solicitudes] = await Promise.all([
    prisma.venta.findMany({
      where: filtroPedidos,
      orderBy: { fechaVenta: "desc" },
      take: 50,
      include: {
        cliente: { select: { nombre: true, apellidos: true, telefonoWhatsapp: true } },
        cuentaTransferencia: { select: { banco: true } },
        pagos: { select: { metodo: true } },
        detalles: { select: { descripcion: true, cantidad: true, tipo: true } },
        verificacion: {
          select: {
            codigo: true,
            estado: true,
            intentos: true,
            expiraEn: true,
            validadoEn: true,
          },
        },
        cita: {
          select: {
            id: true,
            fechaHoraInicio: true,
            estado: true,
            mascota: { select: { nombre: true } },
          },
        },
        _count: { select: { detalles: true } },
      },
    }),
    prisma.solicitudCheckout.findMany({
      where: filtroSolicitudes,
      orderBy: { createdAt: "asc" },
      take: 20,
      select: {
        id: true,
        folio: true,
        nombre: true,
        telefono: true,
        total: true,
        resumen: true,
        estado: true,
        codigo: true,
        expiraEn: true,
      },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Tienda en línea
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Pedidos web
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          Pedidos con pago en efectivo al recoger o transferencia SPEI.
        </p>
      </div>

      <form className="flex flex-wrap items-center gap-2 rounded-2xl border border-marino/8 bg-white p-3 shadow-sm">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Buscar pedido</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-marino/40"
            aria-hidden="true"
          />
          <input
            name="q"
            defaultValue={termino}
            placeholder="Buscar por folio W-…, S-… o WhatsApp…"
            className="w-full rounded-xl border border-marino/10 bg-white py-2.5 pr-3 pl-10 text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
          />
        </label>
        <button
          type="submit"
          className="rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800"
        >
          Buscar
        </button>
        {termino && (
          <Link
            href="/admin/pedidos"
            className="rounded-xl border border-marino/10 px-3 py-2.5 text-xs font-extrabold text-marino/60 transition hover:bg-arena"
          >
            Limpiar
          </Link>
        )}
      </form>

      {termino && (
        <p className="text-xs font-semibold text-marino/55">
          Resultados para <strong>{termino}</strong>: {pedidos.length} pedidos y{" "}
          {solicitudes.length} solicitudes pendientes.
        </p>
      )}

      {solicitudes.length > 0 && (
        <section id="solicitudes" className="space-y-3">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-amber-950">
                  Solicitudes esperando código OTP
                </h2>
                <p className="text-[11px] font-semibold text-amber-900/80">
                  El cliente ya apartó su horario y productos. Envía el código
                  por WhatsApp; él lo escribirá en su ventana para confirmar.
                </p>
              </div>
              <span className="rounded-full bg-amber-200 px-2.5 py-1 text-[10px] font-extrabold text-amber-900">
                {solicitudes.length}{" "}
                {solicitudes.length === 1 ? "solicitud" : "solicitudes"}
              </span>
            </div>
          </div>

          {solicitudes.map((solicitud) => (
            <article
              key={solicitud.id}
              className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-extrabold">
                    {solicitud.folio}
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {solicitud.nombre} ·{" "}
                    {telefonoVisible(solicitud.telefono)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-marino/60">
                    {solicitud.resumen}
                  </p>
                </div>
                <p className="text-lg font-extrabold">
                  {formatCurrency(solicitud.total.toNumber())}
                </p>
              </div>

              <SolicitudOtpAdmin
                solicitudId={solicitud.id}
                folio={solicitud.folio}
                nombre={solicitud.nombre}
                telefono={telefonoVisible(solicitud.telefono)}
                total={formatCurrency(solicitud.total.toNumber())}
                estado={solicitud.estado}
                codigo={solicitud.codigo}
                expiraEn={solicitud.expiraEn.toISOString()}
                resumen={solicitud.resumen}
              />
            </article>
          ))}
        </section>
      )}

      {pedidos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-14 text-center">
          <ReceiptText className="mx-auto size-8 text-marino/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-extrabold">Aún no hay pedidos web</p>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            Cuando un cliente finalice una compra aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pedidos.map((pedido) => {
            const metodo = pedido.cuentaTransferencia
              ? `Transferencia · ${bancoLabel(pedido.cuentaTransferencia.banco)}`
              : "Efectivo al recoger";
            const esEfectivo = !pedido.cuentaTransferencia;
            const puedeCobrar =
              !esEfectivo || pedido.verificacion?.estado === "VALIDADO";

            return (
              <article
                key={pedido.id}
                className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-extrabold">
                        {pedido.folio}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                          ESTADO_CLASE[pedido.estado] ?? "bg-arena text-marino/60"
                        }`}
                      >
                        {pedido.estado === "PAGADA" ? "Pagado" : "Pendiente"}
                      </span>
                      {pedido.apicepStatus && (
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                            APICEP_CLASE[pedido.apicepStatus] ??
                            "bg-arena text-marino/60"
                          }`}
                        >
                          APICEP: {pedido.apicepStatus}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-bold">
                      {pedido.cliente?.nombre} {pedido.cliente?.apellidos ?? ""}
                      {pedido.cliente
                        ? ` · ${telefonoVisible(pedido.cliente.telefonoWhatsapp)}`
                        : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-marino/65">
                      {formatDateShort(pedido.fechaVenta, "America/Mexico_City")}
                      {" · "}
                      {pedido._count.detalles} líneas · {metodo}
                      {pedido.pagos[0]
                        ? ` · Pagado con ${pedido.pagos[0].metodo.toLowerCase()}`
                        : ""}
                    </p>
                    {pedido.cita && (
                      <p className="mt-0.5 text-[10px] font-extrabold text-marino/70">
                        Cita {formatTime(pedido.cita.fechaHoraInicio, "America/Mexico_City")}
                        {" · "}
                        {pedido.cita.mascota.nombre}
                        {" · "}
                        <Link
                          href={`/admin/citas/${pedido.cita.id}`}
                          className="text-rojo-600 hover:underline"
                        >
                          ver en agenda
                        </Link>
                      </p>
                    )}
                    <p className="mt-1 line-clamp-2 text-[10px] font-semibold text-marino/45">
                      {pedido.detalles
                        .map(
                          (detalle) =>
                            `${detalle.cantidad}× ${detalle.descripcion}`,
                        )
                        .join(" · ")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <p className="mr-2 text-lg font-extrabold">
                      {formatCurrency(pedido.total.toNumber())}
                    </p>

                    {pedido.comprobanteUrl && (
                      <a
                        href={pedido.comprobanteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
                      >
                        <FileText className="size-3" aria-hidden="true" />
                        Comprobante
                        <ExternalLink className="size-2.5" aria-hidden="true" />
                      </a>
                    )}

                    <Link
                      href={`/admin/pos/ticket/${pedido.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 px-3 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
                    >
                      <ReceiptText className="size-3" aria-hidden="true" />
                      Ticket
                    </Link>

                    {pedido.estado === "PENDIENTE" && puedeGestionarPago && (
                      <>
                        {puedeCobrar ? (
                          <form action={marcarPedidoPagado}>
                            <input type="hidden" name="id" value={pedido.id} />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="size-3" aria-hidden="true" />
                              Marcar pagado
                            </button>
                          </form>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-3 py-1.5 text-[10px] font-extrabold text-amber-800">
                            Verifica el WhatsApp para cobrar
                          </span>
                        )}
                        <form action={cancelarPedido}>
                          <input type="hidden" name="id" value={pedido.id} />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-full border border-rojo/15 px-3 py-1.5 text-[10px] font-extrabold text-rojo-700 transition hover:bg-rojo-50"
                          >
                            Cancelar
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </div>

                {pedido.cep && (
                  <p className="mt-2 truncate font-mono text-[10px] font-semibold text-marino/65">
                    CEP: {pedido.cep}
                  </p>
                )}

                {esEfectivo && pedido.estado === "PENDIENTE" && (
                  <VerificacionPedido
                    ventaId={pedido.id}
                    folio={pedido.folio}
                    verificacion={
                      pedido.verificacion
                        ? {
                            codigo: pedido.verificacion.codigo,
                            estado: pedido.verificacion.estado,
                            intentos: pedido.verificacion.intentos,
                            expiraEn:
                              pedido.verificacion.expiraEn.toISOString(),
                            validadoEn:
                              pedido.verificacion.validadoEn?.toISOString() ??
                              null,
                          }
                        : null
                    }
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
