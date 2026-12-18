import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Auditoría" };

const ACCION_LABEL: Record<string, string> = {
  login: "Inicio de sesión",
  login_fallido: "Login fallido",
  caja_abrir: "Apertura de caja",
  caja_cerrar: "Cierre de caja",
  cliente_crear: "Cliente creado",
  cliente_actualizar: "Cliente actualizado",
  mascota_crear: "Mascota creada",
  mascota_actualizar: "Mascota actualizada",
  cita_crear: "Cita creada",
  cita_estado: "Cambio de estado de cita",
  cita_groomer: "Groomer de cita",
  cita_reagendar: "Cita reagendada",
  pos_venta: "Venta en POS",
  integraciones_guardar: "Integraciones guardadas",
  vapid_generar: "Claves VAPID generadas",
};

export default async function AuditoriaPage() {
  await requireRole(["ADMIN"]);

  const eventos = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      usuario: { select: { nombre: true, username: true, email: true, rol: true } },
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Seguridad
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Auditoría
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/60">
          Últimos 200 eventos sensibles: accesos, caja, clientes, citas y ventas.
        </p>
      </div>

      {eventos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-14 text-center">
          <p className="text-sm font-extrabold">Sin eventos todavía</p>
          <p className="mt-1 text-xs font-semibold text-marino/60">
            Las acciones sensibles aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-marino/8 bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="bg-arena text-[10px] font-extrabold tracking-[0.08em] text-marino/55 uppercase">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Acción</th>
                <th className="px-4 py-3">Entidad</th>
                <th className="px-4 py-3">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-marino/5">
              {eventos.map((evento) => (
                <tr key={evento.id} className="align-top">
                  <td className="px-4 py-3 font-semibold whitespace-nowrap text-marino/60">
                    {new Intl.DateTimeFormat("es-MX", {
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(evento.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-extrabold">
                      {evento.usuario?.nombre ?? "Sistema"}
                    </p>
                    <p className="text-[10px] font-semibold text-marino/45">
                      {evento.usuario
                        ? `@${evento.usuario.username}${
                            evento.usuario.email
                              ? ` · ${evento.usuario.email}`
                              : ""
                          }`
                        : "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-bold text-marino/75">
                    {ACCION_LABEL[evento.accion] ?? evento.accion}
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] text-marino/55">
                    {evento.entidad}
                    {evento.entidadId ? ` · ${evento.entidadId}` : ""}
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <p className="line-clamp-3 font-mono text-[9px] text-marino/45">
                      {evento.detalle
                        ? JSON.stringify(evento.detalle)
                        : "—"}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
