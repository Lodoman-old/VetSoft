"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { calcularTotalesCaja } from "@/lib/caja-totales";
import { prisma } from "@/lib/prisma";

export type CajaState = {
  error?: string;
  success?: string;
};

const abrirSchema = z.object({
  fondoInicial: z.coerce
    .number()
    .min(0, "El fondo no puede ser negativo")
    .max(100000, "El fondo es demasiado alto"),
  notas: z.string().trim().max(500).optional(),
});

const cerrarSchema = z.object({
  efectivoContado: z.coerce
    .number()
    .min(0, "El efectivo contado no puede ser negativo")
    .max(1000000, "El monto es demasiado alto"),
  notas: z.string().trim().max(500).optional(),
});

export async function abrirCaja(
  _prevState: CajaState,
  formData: FormData,
): Promise<CajaState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const parsed = abrirSchema.safeParse({
    fondoInicial: formData.get("fondoInicial"),
    notas: String(formData.get("notas") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa el fondo inicial.",
    };
  }

  const abierta = await prisma.corteCaja.findFirst({
    where: { usuarioId: user.id, estado: "ABIERTA" },
    select: { id: true },
  });

  if (abierta) {
    return { error: "Ya tienes una caja abierta." };
  }

  await prisma.corteCaja.create({
    data: {
      usuarioId: user.id,
      fondoInicial: parsed.data.fondoInicial,
      notasApertura: parsed.data.notas ?? null,
    },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "caja_abrir",
    entidad: "CorteCaja",
    detalle: { fondoInicial: parsed.data.fondoInicial },
  });

  revalidatePath("/admin/caja");
  revalidatePath("/admin/pos");

  return { success: "Caja abierta. Ya puedes cobrar en el POS." };
}

export async function cerrarCaja(
  _prevState: CajaState,
  formData: FormData,
): Promise<CajaState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const parsed = cerrarSchema.safeParse({
    efectivoContado: formData.get("efectivoContado"),
    notas: String(formData.get("notas") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa el efectivo contado.",
    };
  }

  const corte = await prisma.corteCaja.findFirst({
    where: { usuarioId: user.id, estado: "ABIERTA" },
    include: {
      ventas: {
        where: { estado: "PAGADA" },
        include: {
          pagos: true,
          notasCredito: { select: { metodo: true, monto: true } },
        },
      },
      gastos: {
        where: { activo: true, metodoPago: "EFECTIVO" },
        select: { monto: true },
      },
    },
  });

  if (!corte) {
    return { error: "No tienes una caja abierta para cerrar." };
  }

  const totales = calcularTotalesCaja(corte.ventas);
  const totalEfectivo = totales.efectivo;
  const totalTarjeta = totales.tarjeta;
  const totalTransferencia = totales.transferencia;
  const totalPaquetes = totales.paquetes;
  const totalVentas = totales.total;
  const totalGastosEfectivo = corte.gastos.reduce(
    (suma, gasto) => suma + gasto.monto.toNumber(),
    0,
  );

  const esperado =
    corte.fondoInicial.toNumber() + totalEfectivo - totalGastosEfectivo;
  const diferencia = parsed.data.efectivoContado - esperado;

  await prisma.corteCaja.update({
    where: { id: corte.id },
    data: {
      estado: "CERRADA",
      fechaCierre: new Date(),
      totalEfectivo,
      totalTarjeta,
      totalTransferencia,
      totalPaquetes,
      totalVentas,
      totalGastosEfectivo,
      efectivoContado: parsed.data.efectivoContado,
      diferencia,
      notasCierre: parsed.data.notas ?? null,
    },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "caja_cerrar",
    entidad: "CorteCaja",
    entidadId: corte.id,
    detalle: {
      totalVentas,
      totalEfectivo,
      totalGastosEfectivo,
      efectivoContado: parsed.data.efectivoContado,
      diferencia,
    },
  });

  revalidatePath("/admin/caja");
  revalidatePath("/admin/pos");
  revalidatePath("/admin/reportes");

  return {
    success:
      diferencia === 0
        ? "Caja cerrada sin diferencias."
        : `Caja cerrada con una diferencia de ${diferencia.toFixed(2)} MXN.`,
  };
}
