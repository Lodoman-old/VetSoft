import { prisma } from "@/lib/prisma";

export type AuditoriaInput = {
  usuarioId?: string | null;
  accion: string;
  entidad: string;
  entidadId?: string | null;
  detalle?: Record<string, unknown> | null;
};

/**
 * Registra una acción sensible. No lanza errores para no interrumpir el flujo
 * principal si la bitácora falla.
 */
export async function registrarAuditoria(input: AuditoriaInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        usuarioId: input.usuarioId ?? null,
        accion: input.accion,
        entidad: input.entidad,
        entidadId: input.entidadId ?? null,
        detalle: input.detalle
          ? JSON.parse(JSON.stringify(input.detalle))
          : undefined,
      },
    });
  } catch (error) {
    console.error("[auditoria] No se pudo registrar el evento:", error);
  }
}
