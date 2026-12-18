import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PosCliente, type CitaInicialPOS } from "./pos-cliente";

export const metadata: Metadata = { title: "POS" };

export default async function PosPage({
  searchParams,
}: {
  searchParams: Promise<{ citaId?: string }>;
}) {
  const user = await requireUser();
  const { citaId } = await searchParams;

  const [productos, servicios, clientes, cajaAbierta, cita] = await Promise.all([
    prisma.producto.findMany({
      where: { activo: true, esInsumo: false, stock: { gt: 0 } },
      orderBy: { nombre: "asc" },
      include: { categoria: { select: { nombre: true } } },
    }),
    prisma.servicio.findMany({
      where: { activo: true },
      orderBy: [{ categoria: "asc" }, { nombre: "asc" }],
      include: { precios: true },
    }),
    prisma.cliente.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      take: 300,
      select: {
        id: true,
        nombre: true,
        apellidos: true,
        telefonoWhatsapp: true,
      },
    }),
    prisma.corteCaja.findFirst({
      where: { usuarioId: user.id, estado: "ABIERTA" },
      select: { id: true },
    }),
    citaId
      ? prisma.cita.findUnique({
          where: { id: citaId },
          include: {
            cliente: {
              select: {
                nombre: true,
                apellidos: true,
                telefonoWhatsapp: true,
              },
            },
            mascota: { select: { nombre: true, tamano: true } },
            groomer: { select: { nombre: true } },
            servicios: { include: { servicio: { select: { nombre: true } } } },
            venta: { select: { id: true } },
          },
        })
      : Promise.resolve(null),
  ]);

  let citaInicial: CitaInicialPOS | undefined;

  if (
    cita &&
    !cita.venta &&
    !["COBRADA", "CANCELADA", "NO_ASISTIO"].includes(cita.estado)
  ) {
    citaInicial = {
      id: cita.id,
      folio: cita.folio,
      clienteId: cita.clienteId,
      cliente: `${cita.cliente.nombre} ${cita.cliente.apellidos ?? ""}`.trim(),
      telefono: cita.cliente.telefonoWhatsapp,
      mascota: cita.mascota.nombre,
      groomer: cita.groomer?.nombre ?? null,
      lineas: cita.servicios.map((item) => ({
        key: `cita:${item.id}`,
        tipo: "SERVICIO" as const,
        servicioId: item.servicioId,
        tamano: cita.mascota.tamano,
        nombre: item.servicio.nombre,
        detalle: `Cita · ${cita.mascota.tamano}`,
        precio: item.precio.toNumber(),
        cantidad: 1,
      })),
    };
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Mostrador
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Punto de venta
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          Escanea productos, suma servicios y cobra en un solo ticket.
        </p>
      </div>

      <PosCliente
        productos={productos.map((producto) => ({
          id: producto.id,
          nombre: producto.nombre,
          sku: producto.sku,
          codigoBarras: producto.codigoBarras,
          precioVenta: producto.precioVenta.toNumber(),
          stock: producto.stock,
          unidad: producto.unidad,
          categoria: producto.categoria?.nombre ?? "General",
        }))}
        servicios={servicios.map((servicio) => ({
          id: servicio.id,
          nombre: servicio.nombre,
          categoria: servicio.categoria,
          precioBase: servicio.precioBase.toNumber(),
          duracionMinutos: servicio.duracionMinutos,
          precios: servicio.precios.map((precio) => ({
            tamano: precio.tamano,
            precio: precio.precio.toNumber(),
            duracionMinutos: precio.duracionMinutos,
          })),
        }))}
        clientes={clientes}
        cajaAbierta={Boolean(cajaAbierta)}
        citaInicial={citaInicial}
      />
    </div>
  );
}
