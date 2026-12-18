import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { BotonImprimir } from "./boton-imprimir";
import { ReembolsoForm } from "./reembolso-form";
import { ReembolsoParcialForm } from "./reembolso-parcial-form";

export const metadata: Metadata = { title: "Ticket de venta" };

const METODO_LABEL: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  TRANSFERENCIA: "Transferencia",
  PAQUETE_PREPAGADO: "Paquete prepagado",
};

export default async function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const branding = await getBranding();

  const venta = await prisma.venta.findUnique({
    where: { id },
    include: {
      detalles: { orderBy: { id: "asc" } },
      pagos: { orderBy: { createdAt: "asc" } },
      usuario: { select: { nombre: true } },
      cliente: { select: { nombre: true, apellidos: true } },
      notasCredito: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!venta) notFound();

  const fecha = new Intl.DateTimeFormat("es-MX", {
    timeZone: branding.zonaHoraria,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(venta.fechaVenta);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/admin/pos"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/60 hover:text-marino"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver al POS
        </Link>
        <BotonImprimir folio={venta.folio} />
      </div>

      <div className="mx-auto max-w-[340px] rounded-lg border border-marino/10 bg-white p-5 font-mono text-[11px] leading-4 text-black shadow-sm print:max-w-none print:border-0 print:p-0 print:shadow-none">
        <div className="text-center">
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt={branding.nombreComercial}
              className="mx-auto mb-2 max-h-16 w-auto object-contain grayscale"
            />
          ) : null}
          <p className="text-sm font-bold">{branding.nombreComercial}</p>
          {branding.razonSocial && <p>{branding.razonSocial}</p>}
          {branding.rfc && <p>RFC: {branding.rfc}</p>}
          {branding.direccion && (
            <p>
              {[branding.direccion, branding.colonia, branding.ciudad]
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
          {branding.telefono && <p>Tel: {branding.telefono}</p>}
          <p className="mt-2 border-y border-dashed border-black/30 py-1 font-bold">
            TICKET DE VENTA
          </p>
        </div>

        <div className="mt-2 space-y-0.5">
          <p>Folio: {venta.folio}</p>
          <p>Fecha: {fecha}</p>
          <p>Cajero: {venta.usuario.nombre}</p>
          {venta.cliente && (
            <p>
              Cliente: {venta.cliente.nombre} {venta.cliente.apellidos ?? ""}
            </p>
          )}
        </div>

        <div className="mt-2 border-t border-dashed border-black/30 pt-2">
          {venta.detalles.map((detalle) => (
            <div key={detalle.id} className="mb-1.5">
              <p className="font-bold uppercase">{detalle.descripcion}</p>
              <div className="flex justify-between gap-2">
                <span>
                  {detalle.cantidad} x {formatCurrency(detalle.precioUnitario.toNumber())}
                </span>
                <span>{formatCurrency(detalle.subtotal.toNumber())}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-2 space-y-0.5 border-t border-dashed border-black/30 pt-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(venta.subtotal.toNumber())}</span>
          </div>
          {venta.descuento.toNumber() > 0 && (
            <div className="flex justify-between">
              <span>Descuento</span>
              <span>-{formatCurrency(venta.descuento.toNumber())}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-black/20 pt-1 text-sm font-bold">
            <span>TOTAL</span>
            <span>{formatCurrency(venta.total.toNumber())}</span>
          </div>
        </div>

        <div className="mt-2 border-t border-dashed border-black/30 pt-2">
          {venta.pagos.map((pago) => (
            <div key={pago.id} className="flex justify-between">
              <span>Pago: {METODO_LABEL[pago.metodo] ?? pago.metodo}</span>
              <span>{formatCurrency(pago.monto.toNumber())}</span>
            </div>
          ))}
        </div>

        {branding.leyendaTicket && (
          <p className="mt-3 border-t border-dashed border-black/30 pt-2 text-center text-[10px]">
            {branding.leyendaTicket}
          </p>
        )}

        <p className="mt-2 text-center text-[10px] font-bold">
          ¡Gracias por su compra!
        </p>
        <p className="mt-1 text-center text-[9px]">
          {branding.nombreComercial} · {branding.moneda}
        </p>
      </div>

      {venta.estado === "PAGADA" && venta.detalles.length > 0 && (
        <ReembolsoParcialForm
          ventaId={venta.id}
          detalles={venta.detalles.map((detalle) => ({
            id: detalle.id,
            descripcion: detalle.descripcion,
            tipo: detalle.tipo,
            cantidad: detalle.cantidad,
            subtotal: detalle.subtotal.toNumber(),
          }))}
        />
      )}

      {venta.estado === "PAGADA" && (
        <ReembolsoForm
          ventaId={venta.id}
          total={venta.total.toNumber()}
        />
      )}

      {venta.notasCredito.length > 0 && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 print:hidden">
          <p className="text-xs font-extrabold text-amber-900">
            {venta.estado === "REEMBOLSADA"
              ? "Venta reembolsada"
              : "Nota de crédito parcial"}
          </p>
          {venta.notasCredito.map((nota) => (
            <p key={nota.id} className="mt-1 text-[11px] font-semibold text-amber-900/75">
              {nota.tipo === "PARCIAL" ? "Reembolso parcial" : "Reembolso total"}{" "}
              ·{" "}
              {new Intl.DateTimeFormat("es-MX", {
                dateStyle: "short",
                timeStyle: "short",
              }).format(nota.createdAt)}{" "}
              · {nota.motivo} · {formatCurrency(nota.monto.toNumber())} ·
              Nota {nota.id.slice(-6).toUpperCase()}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
