import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MessageCircle,
  PawPrint,
  ReceiptText,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { getBranding } from "@/lib/branding";
import {
  formatCurrency,
  formatDateShort,
  formatTime,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { normalizarTelefonoMx, telefonoVisible, variantesTelefonoMx } from "@/lib/telefono";
import { whatsappUrl } from "@/lib/whatsapp";
import { CancelarCitaForm } from "./cancelar-cita-form";

export const metadata: Metadata = {
  title: "Mi pedido",
  description: "Consulta el estado de tu pedido y de tu cita.",
};

const ESTADO_LABEL: Record<string, string> = {
  PENDIENTE: "Pendiente de pago",
  PAGADA: "Pagado",
  CANCELADA: "Cancelado",
  REEMBOLSADA: "Reembolsado",
};

const CITA_LABEL: Record<string, string> = {
  AGENDADA: "Agendada",
  EN_RECEPCION: "En recepción",
  EN_PROCESO: "En proceso",
  LISTA_ENTREGA: "Lista para entrega",
  COBRADA: "Cobrada",
  CANCELADA: "Cancelada",
  NO_ASISTIO: "No asistió",
};

export default async function MiPedidoPage({
  searchParams,
}: {
  searchParams: Promise<{ telefono?: string; folio?: string }>;
}) {
  const branding = await getBranding();
  const { telefono: telefonoRaw, folio: folioRaw } = await searchParams;
  const folio = folioRaw?.trim().toUpperCase() ?? "";
  const telefono = telefonoRaw ? normalizarTelefonoMx(telefonoRaw) : null;
  const telefonoInvalido = Boolean(telefonoRaw?.trim()) && !telefono;

  let pedido = null;
  let pedidosTelefono: {
    id: string;
    folio: string;
    fechaVenta: Date;
    estado: string;
    total: number;
    cita: {
      id: string;
      fechaHoraInicio: Date;
      mascota: { nombre: string };
    } | null;
  }[] = [];

  const includePedido = {
    cliente: {
      select: { nombre: true, apellidos: true, telefonoWhatsapp: true },
    },
    cuentaTransferencia: { select: { banco: true } },
    pagos: { orderBy: { createdAt: "asc" as const } },
    verificacion: { select: { estado: true } },
    detalles: { orderBy: { id: "asc" as const } },
    cita: {
      include: {
        mascota: { select: { nombre: true } },
        groomer: { select: { nombre: true } },
        servicios: {
          include: { servicio: { select: { nombre: true } } },
        },
      },
    },
  };

  if (folio && telefono) {
    const venta = await prisma.venta.findFirst({
      where: { folio, canal: "TIENDA" },
      include: includePedido,
    });

    if (venta?.cliente) {
      const variantesPedido = variantesTelefonoMx(
        venta.cliente.telefonoWhatsapp,
      );
      const coincide = variantesTelefonoMx(telefono).some((variante) =>
        variantesPedido.includes(variante),
      );

      if (coincide) pedido = venta;
    }
  } else if (folio) {
    pedido = await prisma.venta.findFirst({
      where: { folio, canal: "TIENDA" },
      include: includePedido,
    });
  } else if (telefono) {
    const ventas = await prisma.venta.findMany({
      where: {
        canal: "TIENDA",
        cliente: {
          is: {
            telefonoWhatsapp: {
              in: variantesTelefonoMx(telefono),
            },
          },
        },
      },
      orderBy: { fechaVenta: "desc" },
      take: 20,
      include: {
        cita: {
          select: {
            id: true,
            fechaHoraInicio: true,
            mascota: { select: { nombre: true } },
          },
        },
      },
    });

    pedidosTelefono = ventas.map((venta) => ({
      id: venta.id,
      folio: venta.folio,
      fechaVenta: venta.fechaVenta,
      estado: venta.estado,
      total: venta.total.toNumber(),
      cita: venta.cita
        ? {
            id: venta.cita.id,
            fechaHoraInicio: venta.cita.fechaHoraInicio,
            mascota: { nombre: venta.cita.mascota.nombre },
          }
        : null,
    }));
  }

  const telefonoCoincide = Boolean(
    telefono &&
      pedido?.cliente &&
      variantesTelefonoMx(telefono).some((variante) =>
        variantesTelefonoMx(pedido.cliente!.telefonoWhatsapp).includes(
          variante,
        ),
      ),
  );

  return (
    <div className="flex min-h-dvh flex-col bg-arena">
      <div className="bg-marino px-4 py-2 text-center text-[11px] font-bold tracking-[0.12em] text-cielo uppercase sm:text-xs">
        Pedido en línea · Consulta segura · {branding.moneda}
      </div>

      <SiteHeader branding={branding} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 transition hover:text-marino"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver al inicio
        </Link>

        <div className="mt-4">
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Seguimiento
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Mi pedido y mi cita
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 font-semibold text-marino/60">
            Busca con tu WhatsApp, tu folio o ambos. El folio es el que
            recibiste al confirmar tu pedido.
          </p>
        </div>

        <form className="mt-6 grid gap-3 rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto]">
          <label className="block">
            <span className="text-[10px] font-extrabold tracking-[0.08em] text-marino/60 uppercase">
              WhatsApp
            </span>
            <input
              name="telefono"
              type="tel"
              defaultValue={telefonoRaw ?? ""}
              placeholder="55 1234 5678"
              className="mt-1 w-full rounded-xl border border-marino/10 px-3 py-2.5 text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
            />
          </label>
          <label className="block">
            <span className="text-[10px] font-extrabold tracking-[0.08em] text-marino/60 uppercase">
              Folio del pedido
            </span>
            <input
              name="folio"
              defaultValue={folioRaw ?? ""}
              placeholder="W-20261201-ABC123"
              className="mt-1 w-full rounded-xl border border-marino/10 px-3 py-2.5 font-mono text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
            />
          </label>
          <button
            type="submit"
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-rojo px-5 py-2.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
          >
            <Search className="size-4" aria-hidden="true" />
            Consultar
          </button>
        </form>

        <p className="mt-2 text-[10px] font-semibold text-marino/45">
          Puedes buscar solo con WhatsApp para ver tus pedidos recientes, o solo
          con el folio para abrir un pedido específico.
        </p>

        {telefonoInvalido && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
            Escribe un WhatsApp mexicano válido de 10 dígitos.
          </div>
        )}

        {pedidosTelefono.length > 0 && !pedido && (
          <section className="mt-5 space-y-2">
            <h2 className="text-sm font-extrabold">
              Pedidos encontrados · {telefonoVisible(telefono!)}
            </h2>
            {pedidosTelefono.map((item) => (
              <Link
                key={item.id}
                href={`/mis-pedidos?telefono=${encodeURIComponent(
                  telefonoRaw ?? "",
                )}&folio=${encodeURIComponent(item.folio)}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-marino/8 bg-white p-4 shadow-sm transition hover:border-cielo-300 hover:shadow-md"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm font-extrabold">
                    {item.folio}
                  </p>
                  <p className="text-[11px] font-semibold text-marino/55">
                    {formatDateShort(
                      item.fechaVenta,
                      branding.zonaHoraria,
                    )}{" "}
                    ·{" "}
                    {ESTADO_LABEL[item.estado] ?? item.estado}
                    {item.cita
                      ? ` · ${item.cita.mascota.nombre}`
                      : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-extrabold">
                  {formatCurrency(item.total)}
                </span>
              </Link>
            ))}
          </section>
        )}

        {(folio || telefonoRaw) &&
          !pedido &&
          pedidosTelefono.length === 0 &&
          !telefonoInvalido && (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              No encontramos pedidos con esos datos. Revisa el folio o el
              WhatsApp, o escríbenos por WhatsApp.
            </div>
          )}

        {pedido && (
          <div className="mt-5 space-y-4">
            <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-extrabold">
                    {pedido.folio}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-marino/60">
                    {pedido.cliente?.nombre}{" "}
                    {pedido.cliente?.apellidos ?? ""} ·{" "}
                    {telefonoVisible(pedido.cliente?.telefonoWhatsapp ?? "")}
                  </p>
                  <p className="text-[11px] font-semibold text-marino/45">
                    {formatDateShort(
                      pedido.fechaVenta,
                      branding.zonaHoraria,
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold ${
                      pedido.estado === "PAGADA"
                        ? "bg-emerald-50 text-emerald-700"
                        : pedido.estado === "CANCELADA"
                          ? "bg-gray-100 text-gray-500"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {ESTADO_LABEL[pedido.estado] ?? pedido.estado}
                  </span>
                  <p className="mt-2 text-xl font-extrabold">
                    {formatCurrency(pedido.total.toNumber())}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl bg-arena p-3">
                  <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/45 uppercase">
                    Pago
                  </p>
                  <p className="mt-1 text-xs font-extrabold">
                    {pedido.pagos[0]?.metodo === "TRANSFERENCIA"
                      ? "Transferencia SPEI"
                      : pedido.cuentaTransferencia
                        ? `Transferencia · ${pedido.cuentaTransferencia.banco}`
                        : "Efectivo al recoger"}
                  </p>
                </div>
                <div className="rounded-xl bg-arena p-3">
                  <p className="text-[9px] font-extrabold tracking-[0.1em] text-marino/45 uppercase">
                    WhatsApp
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-extrabold">
                    {pedido.verificacion?.estado === "VALIDADO" ? (
                      <>
                        <ShieldCheck
                          className="size-3.5 text-emerald-600"
                          aria-hidden="true"
                        />
                        Verificado
                      </>
                    ) : (
                      <>
                        <Clock3
                          className="size-3.5 text-amber-600"
                          aria-hidden="true"
                        />
                        Pendiente de verificación
                      </>
                    )}
                  </p>
                </div>
              </div>
            </section>

            {pedido.cita && (
              <section className="rounded-2xl border border-cielo-300 bg-cielo-100 p-5">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-5 text-marino/70" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold">Tu cita</h2>
                </div>
                <p className="mt-2 text-lg font-extrabold">
                  {pedido.cita.mascota.nombre}
                </p>
                <p className="mt-1 text-sm font-semibold text-marino/65">
                  {formatDateShort(
                    pedido.cita.fechaHoraInicio,
                    branding.zonaHoraria,
                  )}{" "}
                  ·{" "}
                  {formatTime(
                    pedido.cita.fechaHoraInicio,
                    branding.zonaHoraria,
                  )}{" "}
                  –{" "}
                  {formatTime(
                    pedido.cita.fechaHoraFin,
                    branding.zonaHoraria,
                  )}
                </p>
                <p className="mt-1 text-xs font-semibold text-marino/60">
                  {pedido.cita.servicios
                    .map((item) => item.servicio.nombre)
                    .join(" + ")}
                  {pedido.cita.groomer
                    ? ` · ${pedido.cita.groomer.nombre}`
                    : ""}
                </p>
                <span className="mt-3 inline-flex rounded-full bg-white px-3 py-1.5 text-[10px] font-extrabold text-marino/70">
                  {CITA_LABEL[pedido.cita.estado] ?? pedido.cita.estado}
                </span>

                {pedido.cita.estado === "AGENDADA" &&
                  pedido.estado === "PENDIENTE" &&
                  telefonoCoincide && (
                    <>
                      <CancelarCitaForm
                        citaId={pedido.cita.id}
                        telefono={pedido.cliente?.telefonoWhatsapp ?? ""}
                        folio={pedido.folio}
                        tieneProductos={pedido.detalles.some(
                          (detalle) => detalle.tipo === "PRODUCTO",
                        )}
                      />
                      <a
                        href={whatsappUrl(
                          branding.telefonoWhatsapp,
                          `Hola, quiero reagendar la cita de ${pedido.cita.mascota.nombre} del folio ${pedido.folio}.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-marino/10 bg-white px-3 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
                      >
                        <MessageCircle className="size-3" aria-hidden="true" />
                        Reagendar por WhatsApp
                      </a>
                    </>
                  )}

                {pedido.cita.estado === "AGENDADA" &&
                  pedido.estado === "PENDIENTE" &&
                  !telefonoCoincide && (
                    <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-[10px] font-semibold text-marino/60">
                      Para cancelar la cita, vuelve a buscar incluyendo el
                      WhatsApp con el que se hizo el pedido.
                    </p>
                  )}

                {pedido.estado === "PAGADA" && (
                  <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-[10px] font-semibold text-marino/60">
                    Para cancelar o reagendar una cita pagada, escríbenos por
                    WhatsApp. El equipo revisará el reembolso.
                  </p>
                )}
              </section>
            )}

            <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <ReceiptText className="size-4 text-marino/55" aria-hidden="true" />
                <h2 className="text-sm font-extrabold">Productos y servicios</h2>
              </div>
              <ul className="mt-3 divide-y divide-marino/5">
                {pedido.detalles.map((detalle) => (
                  <li
                    key={detalle.id}
                    className="flex items-start justify-between gap-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold">
                        {detalle.descripcion}
                      </p>
                      <p className="text-[10px] font-semibold text-marino/50">
                        {detalle.cantidad} ×{" "}
                        {formatCurrency(detalle.precioUnitario.toNumber())}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs font-extrabold">
                      {formatCurrency(detalle.subtotal.toNumber())}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex flex-wrap gap-2">
              <a
                href={whatsappUrl(
                  branding.telefonoWhatsapp,
                  `Hola, quiero consultar mi pedido ${pedido.folio}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-700"
              >
                <Store className="size-4" aria-hidden="true" />
                Escribir a la tienda
              </a>
              <Link
                href="/tienda"
                className="inline-flex items-center gap-2 rounded-full border border-marino/10 bg-white px-5 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
              >
                Seguir comprando
              </Link>
            </div>
          </div>
        )}

        {!folio && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              {
                icono: ShieldCheck,
                titulo: "Consulta segura",
                texto: "Necesitas el folio y el WhatsApp del pedido.",
              },
              {
                icono: CheckCircle2,
                titulo: "Estado en tiempo real",
                texto: "Pago, verificación y cita en un solo lugar.",
              },
              {
                icono: PawPrint,
                titulo: "Tu mascota",
                texto: "Revisa el servicio y el groomer asignado.",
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
        )}
      </main>
    </div>
  );
}
