import { getDayRange } from "@/lib/datetime";
import { getBranding } from "@/lib/branding";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function escapar(valor: unknown): string {
  const texto = String(valor ?? "");
  if (/[",\n]/.test(texto)) {
    return `"${texto.replaceAll('"', '""')}"`;
  }
  return texto;
}

export async function GET(request: Request) {
  await requireRole(["ADMIN"]);

  const url = new URL(request.url);
  const branding = await getBranding();
  const hoy = new Intl.DateTimeFormat("en-CA", {
    timeZone: branding.zonaHoraria,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const desdeParam = url.searchParams.get("desde");
  const hastaParam = url.searchParams.get("hasta");
  const desde =
    desdeParam && FECHA_REGEX.test(desdeParam)
      ? desdeParam
      : `${hoy.slice(0, 8)}01`;
  const hasta =
    hastaParam && FECHA_REGEX.test(hastaParam) ? hastaParam : hoy;
  const inicio = getDayRange(desde, branding.zonaHoraria).start;
  const fin = getDayRange(hasta, branding.zonaHoraria).end;

  const ventas = await prisma.venta.findMany({
    where: {
      fechaVenta: { gte: inicio, lt: fin },
      estado: { in: ["PAGADA", "REEMBOLSADA"] },
    },
    orderBy: { fechaVenta: "asc" },
    include: {
      cliente: { select: { nombre: true, apellidos: true } },
      pagos: true,
      detalles: true,
    },
  });

  const filas = [
    [
      "Folio",
      "Fecha",
      "Cliente",
      "Canal",
      "Estado",
      "Subtotal",
      "Descuento",
      "Total",
      "Metodos de pago",
      "Conceptos",
    ],
    ...ventas.map((venta) => [
      venta.folio,
      new Intl.DateTimeFormat("es-MX", {
        timeZone: branding.zonaHoraria,
        dateStyle: "short",
        timeStyle: "short",
      }).format(venta.fechaVenta),
      `${venta.cliente?.nombre ?? "Público general"} ${
        venta.cliente?.apellidos ?? ""
      }`.trim(),
      venta.canal,
      venta.estado,
      venta.subtotal.toNumber().toFixed(2),
      venta.descuento.toNumber().toFixed(2),
      venta.total.toNumber().toFixed(2),
      venta.pagos.map((pago) => `${pago.metodo}:${pago.monto.toNumber().toFixed(2)}`).join(" + "),
      venta.detalles
        .map((detalle) => `${detalle.cantidad}x ${detalle.descripcion}`)
        .join(" | "),
    ]),
  ];

  const csv =
    "\uFEFF" +
    filas.map((fila) => fila.map(escapar).join(",")).join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vetsoft-ventas-${desde}-${hasta}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
