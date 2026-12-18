import { getBranding } from "@/lib/branding";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { limpiarSolicitudesExpiradas } from "@/lib/solicitudes";
import { resolverSoporte } from "@/lib/soporte";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  await limpiarSolicitudesExpiradas();

  const ahora = new Date();

  const [
    branding,
    solicitudes,
    verificaciones,
    pedidosPendientes,
    citasWeb,
    recordatorios,
    citasSinAsignar,
    productos,
    cajaAbierta,
  ] = await Promise.all([
    getBranding(),
    prisma.solicitudCheckout.count({
      where: {
        estado: { in: ["PENDIENTE", "ENVIADA"] },
        expiraEn: { gt: ahora },
      },
    }),
    prisma.venta.count({
      where: {
        canal: "TIENDA",
        estado: "PENDIENTE",
        cuentaTransferenciaId: null,
        OR: [
          { verificacion: { is: null } },
          { verificacion: { estado: { not: "VALIDADO" } } },
        ],
      },
    }),
    prisma.venta.count({
      where: { canal: "TIENDA", estado: "PENDIENTE" },
    }),
    prisma.cita.count({
      where: {
        origen: "PORTAL",
        estado: "AGENDADA",
        fechaHoraInicio: { gte: ahora },
      },
    }),
    prisma.recordatorioCita.count({
      where: { estado: "PENDIENTE", programadoPara: { lte: ahora } },
    }),
    prisma.cita.count({
      where: {
        groomerId: null,
        estado: "AGENDADA",
        fechaHoraInicio: { gte: ahora },
      },
    }),
    prisma.producto.findMany({
      where: { activo: true, esInsumo: false },
      select: { stock: true, stockMinimo: true },
    }),
    prisma.corteCaja.findFirst({
      where: { usuarioId: user.id, estado: "ABIERTA" },
      select: { id: true },
    }),
  ]);

  const stockBajo = productos.filter(
    (producto) => producto.stock <= producto.stockMinimo,
  ).length;

  return (
    <AdminShell
      user={{
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      }}
      brandName={branding.nombreComercial}
      logoUrl={branding.logoUrl}
      soporte={resolverSoporte(branding)}
      alertas={{
        solicitudes,
        verificaciones,
        pedidosPendientes,
        citasWeb,
        recordatorios,
        citasSinAsignar,
        stockBajo,
        cajaAbierta: Boolean(cajaAbierta),
      }}
    >
      {children}
    </AdminShell>
  );
}
