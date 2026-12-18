"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  fechaExpiracionVerificacion,
  generarCodigoVerificacion,
  verificacionVigente,
  MINUTOS_VIGENCIA,
} from "@/lib/verificacion";
import { whatsappUrl } from "@/lib/whatsapp";

export type EnvioCodigoResult =
  | {
      ok: true;
      url: string;
      codigo: string;
      expiraEn: string;
      telefono: string;
      mensaje: string;
    }
  | { ok: false; error: string };

export type ValidarCodigoResult =
  | { ok: true; mensaje: string }
  | { ok: false; error: string };

const MAX_INTENTOS = 5;

function revalidarPedidos() {
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin");
}

/**
 * Prepara (o regenera si venció) el código OTP y devuelve el enlace wa.me
 * con el mensaje listo para enviar manualmente desde WhatsApp.
 */
export async function prepararEnvioVerificacion(
  ventaId: string,
): Promise<EnvioCodigoResult> {
  await requireUser();

  const venta = await prisma.venta.findUnique({
    where: { id: ventaId },
    include: {
      cliente: { select: { nombre: true, telefonoWhatsapp: true } },
      verificacion: true,
    },
  });

  if (!venta || venta.canal !== "TIENDA") {
    return { ok: false, error: "El pedido no existe o no es un pedido web." };
  }

  if (!venta.cliente?.telefonoWhatsapp) {
    return { ok: false, error: "El pedido no tiene un WhatsApp registrado." };
  }

  if (venta.verificacion?.estado === "VALIDADO") {
    return { ok: false, error: "Este pedido ya tiene el teléfono verificado." };
  }

  const ahora = new Date();
  const vigente =
    venta.verificacion && verificacionVigente(venta.verificacion.expiraEn);

  const codigo =
    venta.verificacion && vigente
      ? venta.verificacion.codigo
      : generarCodigoVerificacion();
  const expiraEn =
    venta.verificacion && vigente
      ? venta.verificacion.expiraEn
      : fechaExpiracionVerificacion(ahora);

  await prisma.verificacionTelefono.upsert({
    where: { ventaId: venta.id },
    update: {
      codigo,
      estado: "ENVIADO",
      expiraEn,
      enviadoEn: ahora,
      intentos: 0,
    },
    create: {
      ventaId: venta.id,
      codigo,
      estado: "ENVIADO",
      expiraEn,
      enviadoEn: ahora,
    },
  });

  const branding = await getBranding();
  const nombre = venta.cliente.nombre.split(/\s+/)[0] ?? "cliente";
  const mensaje = [
    `Hola ${nombre}, soy del equipo de ${branding.nombreComercial}.`,
    `Para confirmar tu pedido ${venta.folio} por ${formatCurrency(
      venta.total.toNumber(),
      branding.moneda,
    )} necesitamos validar tu WhatsApp.`,
    `Tu código de verificación es *${codigo}*.`,
    `Compártelo con nosotros por este medio. Vence en ${MINUTOS_VIGENCIA} minutos.`,
  ].join(" ");

  revalidarPedidos();

  return {
    ok: true,
    url: whatsappUrl(venta.cliente.telefonoWhatsapp, mensaje),
    codigo,
    expiraEn: expiraEn.toISOString(),
    telefono: venta.cliente.telefonoWhatsapp,
    mensaje,
  };
}

/** Valida el código que el cliente respondió por WhatsApp. */
export async function validarCodigoVerificacion(input: {
  ventaId: string;
  codigo: string;
}): Promise<ValidarCodigoResult> {
  const user = await requireUser();
  const ventaId = input.ventaId.trim();
  const codigo = input.codigo.replace(/\D/g, "").slice(0, 6);

  if (!ventaId) {
    return { ok: false, error: "No se identificó el pedido." };
  }

  if (codigo.length !== 6) {
    return { ok: false, error: "Escribe el código de 6 dígitos." };
  }

  const verificacion = await prisma.verificacionTelefono.findUnique({
    where: { ventaId },
  });

  if (!verificacion) {
    return {
      ok: false,
      error: "Primero envía un código por WhatsApp desde este pedido.",
    };
  }

  if (verificacion.estado === "VALIDADO") {
    return { ok: true, mensaje: "Este teléfono ya estaba verificado." };
  }

  if (!verificacionVigente(verificacion.expiraEn)) {
    await prisma.verificacionTelefono.update({
      where: { id: verificacion.id },
      data: { estado: "EXPIRADO" },
    });

    return {
      ok: false,
      error: "El código venció. Genera uno nuevo y vuelve a enviarlo.",
    };
  }

  if (verificacion.codigo !== codigo) {
    const intentos = verificacion.intentos + 1;

    await prisma.verificacionTelefono.update({
      where: { id: verificacion.id },
      data: {
        intentos,
        estado: intentos >= MAX_INTENTOS ? "EXPIRADO" : verificacion.estado,
      },
    });

    if (intentos >= MAX_INTENTOS) {
      return {
        ok: false,
        error: "Demasiados intentos. Genera un código nuevo.",
      };
    }

    return {
      ok: false,
      error: `Código incorrecto. Te quedan ${MAX_INTENTOS - intentos} intentos.`,
    };
  }

  await prisma.verificacionTelefono.update({
    where: { id: verificacion.id },
    data: {
      estado: "VALIDADO",
      validadoEn: new Date(),
      validadoPorId: user.id,
      intentos: 0,
    },
  });

  revalidarPedidos();

  return {
    ok: true,
    mensaje: "Teléfono verificado. Ya puedes confirmar el pago del pedido.",
  };
}

export type EnvioSolicitudResult = EnvioCodigoResult;

/**
 * Prepara el WhatsApp para una solicitud de checkout que espera OTP. El
 * cliente es quien captura el código en el modal; el equipo solo lo envía.
 */
export async function prepararEnvioSolicitud(
  solicitudId: string,
): Promise<EnvioSolicitudResult> {
  await requireUser();

  const solicitud = await prisma.solicitudCheckout.findUnique({
    where: { id: solicitudId },
  });

  if (!solicitud) {
    return { ok: false, error: "La solicitud no existe." };
  }

  if (solicitud.estado === "CONFIRMADA") {
    return { ok: false, error: "Esta solicitud ya fue confirmada." };
  }

  if (
    solicitud.estado === "EXPIRADA" ||
    solicitud.estado === "CANCELADA"
  ) {
    return {
      ok: false,
      error: "La solicitud expiró o fue cancelada. El cliente debe reiniciar.",
    };
  }

  const ahora = new Date();

  if (!verificacionVigente(solicitud.expiraEn)) {
    await prisma.$transaction([
      prisma.reservaTemporal.deleteMany({ where: { solicitudId } }),
      prisma.reservaStock.deleteMany({ where: { solicitudId } }),
      prisma.solicitudCheckout.update({
        where: { id: solicitudId },
        data: { estado: "EXPIRADA" },
      }),
    ]);

    revalidarPedidos();

    return {
      ok: false,
      error: "La solicitud venció. El cliente debe volver a iniciar el pedido.",
    };
  }

  await prisma.solicitudCheckout.update({
    where: { id: solicitudId },
    data: { estado: "ENVIADA", enviadoEn: ahora },
  });

  const branding = await getBranding();
  const nombre = solicitud.nombre.split(/\s+/)[0] ?? "cliente";
  const minutos = Math.max(
    1,
    Math.ceil((solicitud.expiraEn.getTime() - ahora.getTime()) / 60_000),
  );

  const mensaje = [
    `Hola ${nombre}, soy del equipo de ${branding.nombreComercial}.`,
    `Para confirmar tu pedido ${solicitud.folio} por ${formatCurrency(
      solicitud.total.toNumber(),
      branding.moneda,
    )} necesitamos validar tu WhatsApp.`,
    `Tu código de verificación es *${solicitud.codigo}*.`,
    `Escríbelo en la ventana de confirmación. Vence en ${minutos} minutos.`,
  ].join(" ");

  revalidarPedidos();

  return {
    ok: true,
    url: whatsappUrl(solicitud.telefono, mensaje),
    codigo: solicitud.codigo,
    expiraEn: solicitud.expiraEn.toISOString(),
    telefono: solicitud.telefono,
    mensaje,
  };
}

export async function cancelarSolicitudAdmin(
  solicitudId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireUser();

  const solicitud = await prisma.solicitudCheckout.findUnique({
    where: { id: solicitudId },
    select: { id: true, estado: true },
  });

  if (!solicitud) {
    return { ok: true };
  }

  if (solicitud.estado === "CONFIRMADA") {
    return {
      ok: false,
      error: "La solicitud ya fue confirmada; cancela el pedido desde su ficha.",
    };
  }

  await prisma.$transaction([
    prisma.reservaTemporal.deleteMany({ where: { solicitudId } }),
    prisma.reservaStock.deleteMany({ where: { solicitudId } }),
    prisma.solicitudCheckout.update({
      where: { id: solicitudId },
      data: { estado: "CANCELADA" },
    }),
  ]);

  revalidarPedidos();
  revalidatePath("/admin/agenda");

  return { ok: true };
}

export async function marcarPedidoPagado(formData: FormData) {
  await requireRole(["ADMIN", "CASHIER"]);

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const venta = await prisma.venta.findUnique({
    where: { id },
    select: {
      id: true,
      folio: true,
      estado: true,
      total: true,
      canal: true,
      citaId: true,
      cuentaTransferenciaId: true,
      verificacion: { select: { estado: true } },
    },
  });

  if (
    !venta ||
    venta.canal !== "TIENDA" ||
    venta.estado !== "PENDIENTE"
  ) {
    return;
  }

  if (venta.verificacion && venta.verificacion.estado !== "VALIDADO") {
    return;
  }

  if (!venta.cuentaTransferenciaId && venta.verificacion?.estado !== "VALIDADO") {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.venta.update({
      where: { id: venta.id },
      data: { estado: "PAGADA" },
    });

    await tx.pagoVenta.create({
      data: {
        ventaId: venta.id,
        metodo: venta.cuentaTransferenciaId
          ? "TRANSFERENCIA"
          : "EFECTIVO",
        monto: venta.total,
        referencia: "Confirmado desde pedidos web",
      },
    });

    const citas = await tx.cita.findMany({
      where: {
        OR: [
          ...(venta.citaId ? [{ id: venta.citaId }] : []),
          { notasInternas: { contains: venta.folio } },
        ],
      },
      select: { id: true },
    });

    if (citas.length > 0) {
      await tx.cita.updateMany({
        where: { id: { in: citas.map((cita) => cita.id) } },
        data: { estado: "COBRADA" },
      });
    }
  });

  revalidatePath("/admin/pedidos");
  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  revalidatePath("/admin/reportes");

  if (venta.citaId) {
    revalidatePath(`/admin/citas/${venta.citaId}`);
  }
}

export async function cancelarPedido(formData: FormData) {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const venta = await prisma.venta.findUnique({
    where: { id },
    include: { detalles: true },
  });

  if (!venta || venta.canal !== "TIENDA" || venta.estado !== "PENDIENTE") {
    return;
  }

  await prisma.$transaction(async (tx) => {
    for (const detalle of venta.detalles) {
      if (!detalle.productoId) continue;

      const producto = await tx.producto.findUnique({
        where: { id: detalle.productoId },
        select: { id: true, stock: true, costo: true },
      });

      if (!producto) continue;

      const stockNuevo = producto.stock + detalle.cantidad;

      await tx.producto.update({
        where: { id: producto.id },
        data: { stock: stockNuevo },
      });

      await tx.movimientoInventario.create({
        data: {
          productoId: producto.id,
          usuarioId: user.id,
          tipo: "DEVOLUCION",
          cantidad: detalle.cantidad,
          stockAnterior: producto.stock,
          stockNuevo,
          costoUnitario: producto.costo,
          motivo: `Cancelación pedido web ${venta.folio}`,
          referencia: venta.folio,
        },
      });
    }

    await tx.venta.update({
      where: { id: venta.id },
      data: { estado: "CANCELADA" },
    });

    await tx.verificacionTelefono.updateMany({
      where: { ventaId: venta.id },
      data: { estado: "CANCELADO" },
    });

    const citas = await tx.cita.findMany({
      where: {
        OR: [
          ...(venta.citaId ? [{ id: venta.citaId }] : []),
          { notasInternas: { contains: venta.folio } },
        ],
      },
      select: { id: true },
    });

    if (citas.length > 0) {
      await tx.cita.updateMany({
        where: { id: { in: citas.map((cita) => cita.id) } },
        data: {
          estado: "CANCELADA",
          motivoCancelacion: "Pedido web cancelado",
        },
      });
    }
  });

  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/inventario");
  revalidatePath("/admin/reportes");
  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  revalidatePath("/tienda");
}
