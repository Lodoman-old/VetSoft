"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { esBancoValido } from "@/lib/bancos";
import {
  apicepConfigurado,
  transferenciaConfirmada,
  validarTransferenciaApicep,
  type ApicepResponse,
} from "@/lib/apicep";
import { getBranding } from "@/lib/branding";
import { getDisponibilidad } from "@/lib/agenda";
import { getTodayISO } from "@/lib/datetime";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { enviarPushEquipo } from "@/lib/push";
import { limitar } from "@/lib/rate-limit";
import { guardarArchivo } from "@/lib/storage";
import {
  leerDatosSolicitud,
  limpiarSolicitudesExpiradas,
  type DatosSolicitud,
  type LineaSolicitud,
  type ServicioCitaSolicitud,
} from "@/lib/solicitudes";
import {
  fechaExpiracionVerificacion,
  generarCodigoVerificacion,
  verificacionVigente,
} from "@/lib/verificacion";
import {
  normalizarTelefonoMx,
  variantesTelefonoMx,
} from "@/lib/telefono";

const itemSchema = z.object({
  kind: z.enum(["producto", "servicio"]),
  refId: z.string().min(1),
  cantidad: z.coerce.number().int().min(1).max(99),
  servicioId: z.string().optional(),
  tamano: z.enum(["CHICO", "MEDIANO", "GRANDE", "GIGANTE"]).optional(),
  extras: z.array(z.string()).optional(),
  fechaHora: z.string().optional(),
  mascotaNombre: z.string().trim().max(80).optional(),
  especie: z.enum(["PERRO", "GATO", "OTRO"]).optional(),
  groomerId: z.string().optional(),
});

const pedidoSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(120),
  telefono: z.string().trim().min(8, "Escribe tu WhatsApp"),
  metodo: z.enum(["EFECTIVO", "TRANSFERENCIA"]),
  bancoOrigen: z.string().trim().max(80).optional(),
  cuentaId: z.coerce.number().int().positive().optional(),
  cep: z.string().trim().max(50).optional(),
  notas: z.string().trim().max(500).optional(),
  items: z.array(itemSchema).min(1, "El carrito está vacío"),
});

export type SolicitudResult =
  | {
      ok: true;
      solicitudId: string;
      folio: string;
      telefono: string;
      expiraEn: string;
      total: number;
      mensaje: string;
    }
  | { ok: false; error: string };

export type ConfirmarSolicitudResult =
  | {
      ok: true;
      folio: string;
      estado: string;
      mensaje: string;
      total: number;
      citaId: string | null;
    }
  | { ok: false; error: string };

const TAMANO_LABEL: Record<string, string> = {
  CHICO: "Chico",
  MEDIANO: "Mediano",
  GRANDE: "Grande",
  GIGANTE: "Gigante",
};

function fechaISOEnZona(fecha: Date, zonaHoraria: string): string {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zonaHoraria,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);

  const obtener = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";

  return `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
}

function folioConPrefijo(prefijo: string): string {
  return `${prefijo}-${new Date()
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

class SolicitudError extends Error {}

/**
 * Crea una solicitud temporal con OTP, sin crear todavía la cita, la venta ni
 * descontar stock. El horario y los productos quedan apartados hasta que el
 * cliente confirma el código.
 */
export async function crearSolicitudCheckout(
  formData: FormData,
): Promise<SolicitudResult> {
  let itemsCrudos: unknown;

  try {
    itemsCrudos = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { ok: false, error: "No pudimos leer el carrito." };
  }

  const parsed = pedidoSchema.safeParse({
    nombre: formData.get("nombre"),
    telefono: formData.get("telefono"),
    metodo: formData.get("metodo"),
    bancoOrigen: String(formData.get("bancoOrigen") ?? "").trim() || undefined,
    cuentaId: formData.get("cuentaId") || undefined,
    cep: String(formData.get("cep") ?? "").trim() || undefined,
    notas: String(formData.get("notas") ?? "").trim() || undefined,
    items: itemsCrudos,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos del pedido.",
    };
  }

  const datos = parsed.data;
  const telefono = normalizarTelefonoMx(datos.telefono);

  if (!telefono) {
    return {
      ok: false,
      error: "Escribe un WhatsApp mexicano válido de 10 dígitos.",
    };
  }

  const limiteCheckout = limitar(
    `checkout:${telefono}`,
    10,
    10 * 60_000,
  );

  if (!limiteCheckout.ok) {
    return {
      ok: false,
      error: `Demasiados intentos para este WhatsApp. Espera ${Math.ceil(
        limiteCheckout.retryAfterSeconds / 60,
      )} minutos.`,
    };
  }

  if (
    datos.metodo === "TRANSFERENCIA" &&
    (!datos.bancoOrigen || !esBancoValido(datos.bancoOrigen))
  ) {
    return { ok: false, error: "Selecciona el banco desde el que transfieres." };
  }

  const branding = await getBranding();
  const zonaHoraria = branding.zonaHoraria;

  let cuenta: {
    id: number;
    banco: string;
    clabe: string;
    titular: string;
  } | null = null;

  if (datos.metodo === "TRANSFERENCIA") {
    if (!datos.cuentaId) {
      return { ok: false, error: "No se seleccionó una cuenta destino." };
    }

    cuenta = await prisma.cuentaTransferencia.findFirst({
      where: { id: datos.cuentaId, activo: true },
      select: { id: true, banco: true, clabe: true, titular: true },
    });

    if (!cuenta) {
      return { ok: false, error: "La cuenta destino ya no está disponible." };
    }
  }

  const lineas: LineaSolicitud[] = [];
  const serviciosCita: ServicioCitaSolicitud[] = [];
  const cantidadesProducto = new Map<string, number>();

  for (const item of datos.items) {
    if (item.kind === "producto") {
      cantidadesProducto.set(
        item.refId,
        (cantidadesProducto.get(item.refId) ?? 0) + item.cantidad,
      );
      continue;
    }

    const servicioId = item.servicioId ?? item.refId;
    const servicio = await prisma.servicio.findUnique({
      where: { id: servicioId },
      include: { precios: true },
    });

    if (!servicio || !servicio.activo) {
      return {
        ok: false,
        error: "Uno de los servicios ya no está disponible.",
      };
    }

    if (!item.tamano) {
      return {
        ok: false,
        error: "Falta el tamaño de la mascota en un servicio.",
      };
    }

    const precioTamano = servicio.precios.find(
      (precio) => precio.tamano === item.tamano,
    );
    const precioBase = (precioTamano?.precio ?? servicio.precioBase).toNumber();
    const duracionBase =
      precioTamano?.duracionMinutos ?? servicio.duracionMinutos;

    let precioExtras = 0;
    let duracionExtras = 0;
    const nombresExtras: string[] = [];
    const extrasDetalle: ServicioCitaSolicitud["extras"] = [];

    if (item.extras && item.extras.length > 0) {
      const extras = await prisma.servicio.findMany({
        where: { id: { in: item.extras }, activo: true },
        include: { precios: true },
      });

      for (const extra of extras) {
        const precioExtraTamano = extra.precios.find(
          (precio) => precio.tamano === item.tamano,
        );
        const precioExtra = (
          precioExtraTamano?.precio ?? extra.precioBase
        ).toNumber();
        const duracionExtra =
          precioExtraTamano?.duracionMinutos ?? extra.duracionMinutos;

        precioExtras += precioExtra;
        duracionExtras += duracionExtra;
        nombresExtras.push(extra.nombre);
        extrasDetalle.push({
          servicioId: extra.id,
          precio: precioExtra,
          duracionMinutos: duracionExtra,
        });
      }
    }

    const fechaHora = item.fechaHora ? new Date(item.fechaHora) : null;

    if (fechaHora && Number.isNaN(fechaHora.getTime())) {
      return {
        ok: false,
        error: "La fecha u hora de una cita no es válida.",
      };
    }

    const detalleFecha = fechaHora
      ? new Intl.DateTimeFormat("es-MX", {
          timeZone: zonaHoraria,
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }).format(fechaHora)
      : null;

    lineas.push({
      tipo: "SERVICIO",
      servicioId: servicio.id,
      descripcion: [
        `${servicio.nombre} · ${TAMANO_LABEL[item.tamano]}`,
        detalleFecha,
        nombresExtras.length > 0 ? `+ ${nombresExtras.join(", ")}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      cantidad: item.cantidad,
      precioUnitario: precioBase + precioExtras,
      costoUnitario: 0,
      subtotal: (precioBase + precioExtras) * item.cantidad,
    });

    if (fechaHora) {
      serviciosCita.push({
        servicioId: servicio.id,
        extras: extrasDetalle,
        precioBase,
        duracionBase,
        precio: (precioBase + precioExtras) * item.cantidad,
        duracionMinutos: (duracionBase + duracionExtras) * item.cantidad,
        cantidad: item.cantidad,
        mascotaNombre: item.mascotaNombre?.trim() || "Mi mascota",
        especie: item.especie ?? "PERRO",
        tamano: item.tamano,
        groomerId: item.groomerId ?? null,
        fechaHora: fechaHora.toISOString(),
      });
    }
  }

  const productos = await prisma.producto.findMany({
    where: { id: { in: [...cantidadesProducto.keys()] } },
  });

  const reservasActivas = await prisma.reservaStock.groupBy({
    by: ["productoId"],
    where: {
      productoId: { in: [...cantidadesProducto.keys()] },
      expiraEn: { gt: new Date() },
      solicitud: { estado: { in: ["PENDIENTE", "ENVIADA"] } },
    },
    _sum: { cantidad: true },
  });

  const reservadoPorProducto = new Map(
    reservasActivas.map((reserva) => [
      reserva.productoId,
      reserva._sum.cantidad ?? 0,
    ]),
  );

  for (const [productoId, cantidad] of cantidadesProducto) {
    const producto = productos.find((item) => item.id === productoId);

    if (!producto || !producto.activo) {
      return { ok: false, error: "Uno de los productos ya no está disponible." };
    }

    const disponible =
      producto.stock - (reservadoPorProducto.get(producto.id) ?? 0);

    if (disponible < cantidad) {
      return {
        ok: false,
        error: `Stock insuficiente de ${producto.nombre}. Disponible: ${disponible}.`,
      };
    }

    lineas.push({
      tipo: "PRODUCTO",
      productoId: producto.id,
      descripcion: producto.nombre,
      cantidad,
      precioUnitario: producto.precioVenta.toNumber(),
      costoUnitario: producto.costo.toNumber(),
      subtotal: producto.precioVenta.toNumber() * cantidad,
    });
  }

  if (lineas.length === 0) {
    return { ok: false, error: "El pedido no tiene artículos válidos." };
  }

  const subtotal = lineas.reduce((total, linea) => total + linea.subtotal, 0);
  const total = subtotal;

  // Revalidar horarios: getDisponibilidad ya cuenta los apartados temporales.
  for (const cita of serviciosCita) {
    const inicio = new Date(cita.fechaHora);

    if (inicio.getTime() < Date.now()) {
      return {
        ok: false,
        error:
          "El horario elegido ya pasó. Vuelve a seleccionar fecha y hora.",
      };
    }

    const disponibilidad = await getDisponibilidad(
      fechaISOEnZona(inicio, zonaHoraria),
      cita.duracionMinutos,
      cita.groomerId,
    );

    if (!disponibilidad.abierto) {
      return {
        ok: false,
        error:
          disponibilidad.motivo ??
          "El horario elegido ya no está disponible. Elige otro.",
      };
    }

    const slot = disponibilidad.slots.find(
      (opcion) =>
        Math.abs(new Date(opcion.inicioISO).getTime() - inicio.getTime()) <
        60_000,
    );

    if (!slot || !slot.disponible) {
      return {
        ok: false,
        error:
          "Ese horario se acaba de ocupar. Vuelve a elegir fecha y hora para tu cita.",
      };
    }
  }

  let comprobanteUrl: string | null = null;
  let apicepStatus: string | null = null;
  let apicepValidationId: string | null = null;
  let apicepRespuesta: ApicepResponse | null = null;
  let pagoValidado = false;

  if (datos.metodo === "TRANSFERENCIA") {
    const archivo = formData.get("comprobante");

    if (archivo instanceof File && archivo.size > 0) {
      if (archivo.size > 1024 * 1024) {
        return {
          ok: false,
          error: "El comprobante no puede pesar más de 1 MB.",
        };
      }

      const tiposPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "application/pdf",
      ];

      if (!tiposPermitidos.includes(archivo.type)) {
        return {
          ok: false,
          error: "El comprobante debe ser una imagen o PDF.",
        };
      }

      const extension = archivo.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const extensionFinal = ["jpg", "jpeg", "png", "webp", "gif", "pdf"].includes(
        extension,
      )
        ? extension
        : "jpg";
      const nombreArchivo = `comprobante-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}.${extensionFinal}`;

      comprobanteUrl = await guardarArchivo({
        contenido: Buffer.from(await archivo.arrayBuffer()),
        nombre: nombreArchivo,
        contentType: archivo.type,
        prefijo: "comprobantes",
      });
    }

    if (!comprobanteUrl && !datos.cep) {
      return {
        ok: false,
        error:
          "Sube tu comprobante o captura la clave de rastreo para validar la transferencia.",
      };
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    const imageUrl =
      comprobanteUrl && appUrl.startsWith("https://")
        ? new URL(comprobanteUrl, appUrl).toString()
        : null;

    if (await apicepConfigurado()) {
      apicepRespuesta = await validarTransferenciaApicep({
        clabe: cuenta!.clabe,
        banco: cuenta!.banco,
        monto: total,
        bancoOrigen: datos.bancoOrigen!,
        cep: datos.cep ?? null,
        imageUrl,
        fecha: getTodayISO(zonaHoraria),
      });

      apicepStatus = apicepRespuesta.status ?? "pending";
      apicepValidationId = apicepRespuesta.validationId ?? null;
      pagoValidado = transferenciaConfirmada(apicepRespuesta, {
        monto: total,
        clabe: cuenta!.clabe,
        banco: cuenta!.banco,
      });
    } else {
      apicepStatus = "pending";
    }
  }

  const notas = [
    "Pedido web",
    datos.metodo === "EFECTIVO"
      ? "Pago en efectivo al recoger"
      : `Transferencia desde ${datos.bancoOrigen}`,
    datos.notas,
  ]
    .filter(Boolean)
    .join(" · ");

  const datosSolicitud: DatosSolicitud = {
    lineas,
    serviciosCita,
    notas,
    metodo: datos.metodo,
    bancoOrigen: datos.bancoOrigen ?? null,
    cuentaId: cuenta?.id ?? null,
    cep: datos.cep ?? null,
    comprobanteUrl,
    apicepStatus,
    apicepValidationId,
    apicepRespuesta,
    pagoValidado,
  };

  const folio = folioConPrefijo("S");
  const codigo = generarCodigoVerificacion();
  const expiraEn = fechaExpiracionVerificacion();
  const resumen = lineas
    .map((linea) => `${linea.cantidad}× ${linea.descripcion}`)
    .join(" · ");

  try {
    const solicitud = await prisma.solicitudCheckout.create({
      data: {
        folio,
        nombre: datos.nombre,
        telefono,
        metodo: datos.metodo,
        bancoOrigen: datos.bancoOrigen ?? null,
        cuentaTransferenciaId: cuenta?.id ?? null,
        cep: datos.cep ?? null,
        notas,
        resumen,
        subtotal,
        total,
        datos: JSON.parse(JSON.stringify(datosSolicitud)),
        comprobanteUrl,
        apicepStatus,
        apicepValidationId,
        apicepRespuesta: apicepRespuesta
          ? JSON.parse(JSON.stringify(apicepRespuesta))
          : undefined,
        pagoValidado,
        codigo,
        expiraEn,
        reservas: {
          create: serviciosCita.map((servicio) => {
            const inicio = new Date(servicio.fechaHora);
            return {
              groomerId: servicio.groomerId,
              fechaHoraInicio: inicio,
              fechaHoraFin: new Date(
                inicio.getTime() + servicio.duracionMinutos * 60_000,
              ),
              expiraEn,
            };
          }),
        },
        reservasStock: {
          create: [...cantidadesProducto].map(([productoId, cantidad]) => ({
            productoId,
            cantidad,
            expiraEn,
          })),
        },
      },
      select: { id: true, folio: true, expiraEn: true },
    });

    await enviarPushEquipo({
      title: `Código OTP pendiente · ${solicitud.folio}`,
      body: `${datos.nombre} quiere confirmar un pedido de ${formatCurrency(
        total,
        branding.moneda,
      )}. Envía el código por WhatsApp desde Pedidos.`,
      url: "/admin/pedidos",
      tag: `solicitud-${solicitud.folio}`,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");

    return {
      ok: true,
      solicitudId: solicitud.id,
      folio: solicitud.folio,
      telefono,
      expiraEn: solicitud.expiraEn.toISOString(),
      total,
      mensaje:
        "Solicitud creada. El equipo te enviará un código por WhatsApp para confirmar tu teléfono.",
    };
  } catch (error) {
    console.error("[checkout] Error al crear solicitud:", error);
    return {
      ok: false,
      error: "No se pudo iniciar la confirmación. Intenta de nuevo.",
    };
  }
}

/**
 * Valida el OTP escrito por el cliente. Hasta este punto se crean la cita, la
 * venta y el movimiento de inventario; antes solo existían apartados temporales.
 */
export async function confirmarSolicitudCheckout(input: {
  solicitudId: string;
  codigo: string;
}): Promise<ConfirmarSolicitudResult> {
  await limpiarSolicitudesExpiradas();

  const solicitudId = input.solicitudId.trim();
  const codigo = input.codigo.replace(/\D/g, "").slice(0, 6);

  if (!solicitudId) {
    return { ok: false, error: "No se identificó la solicitud." };
  }

  const limiteCodigo = limitar(
    `codigo:${solicitudId}`,
    12,
    10 * 60_000,
  );

  if (!limiteCodigo.ok) {
    return {
      ok: false,
      error:
        "Demasiados intentos de código. Vuelve a iniciar tu pedido más tarde.",
    };
  }

  if (codigo.length !== 6) {
    return { ok: false, error: "Escribe el código de 6 dígitos." };
  }

  const solicitud = await prisma.solicitudCheckout.findUnique({
    where: { id: solicitudId },
    include: {
      reservas: true,
      reservasStock: true,
      venta: { select: { folio: true, estado: true, total: true } },
    },
  });

  if (!solicitud) {
    return { ok: false, error: "La solicitud no existe o ya expiró." };
  }

  if (solicitud.estado === "CONFIRMADA") {
    return {
      ok: true,
      folio: solicitud.venta?.folio ?? solicitud.folio,
      estado: solicitud.venta?.estado ?? "PENDIENTE",
      mensaje: "Este pedido ya estaba confirmado.",
      total: solicitud.venta?.total.toNumber() ?? solicitud.total.toNumber(),
      citaId: null,
    };
  }

  if (
    solicitud.estado === "EXPIRADA" ||
    solicitud.estado === "CANCELADA"
  ) {
    return {
      ok: false,
      error:
        "La solicitud expiró o fue cancelada. Vuelve a iniciar tu pedido.",
    };
  }

  if (!verificacionVigente(solicitud.expiraEn)) {
    await prisma.$transaction([
      prisma.reservaTemporal.deleteMany({ where: { solicitudId } }),
      prisma.reservaStock.deleteMany({ where: { solicitudId } }),
      prisma.solicitudCheckout.update({
        where: { id: solicitudId },
        data: { estado: "EXPIRADA" },
      }),
    ]);

    return {
      ok: false,
      error: "El código venció. Vuelve a iniciar tu pedido para apartar de nuevo.",
    };
  }

  if (solicitud.codigo !== codigo) {
    const intentos = solicitud.intentos + 1;
    const agotado = intentos >= 5;

    await prisma.$transaction(async (tx) => {
      if (agotado) {
        await tx.reservaTemporal.deleteMany({ where: { solicitudId } });
        await tx.reservaStock.deleteMany({ where: { solicitudId } });
      }

      await tx.solicitudCheckout.update({
        where: { id: solicitudId },
        data: {
          intentos,
          estado: agotado ? "EXPIRADA" : solicitud.estado,
        },
      });
    });

    return {
      ok: false,
      error: agotado
        ? "Demasiados intentos. Vuelve a iniciar tu pedido."
        : `Código incorrecto. Te quedan ${5 - intentos} intentos.`,
    };
  }

  const datos = leerDatosSolicitud(solicitud.datos);
  const telefono = solicitud.telefono;
  const ahora = new Date();
  const folioVenta = folioConPrefijo("W");

  try {
    const resultado = await prisma.$transaction(async (tx) => {
      const actual = await tx.solicitudCheckout.findUnique({
        where: { id: solicitudId },
        include: { reservas: true, reservasStock: true },
      });

      if (
        !actual ||
        (actual.estado !== "PENDIENTE" && actual.estado !== "ENVIADA")
      ) {
        throw new SolicitudError(
          "La solicitud ya fue procesada. Revisa tu pedido o vuelve a intentarlo.",
        );
      }

      if (actual.codigo !== codigo) {
        throw new SolicitudError("El código ya no es válido.");
      }

      if (!verificacionVigente(actual.expiraEn)) {
        throw new SolicitudError(
          "El código venció. Vuelve a iniciar tu pedido.",
        );
      }

      const config = await tx.configuracionNegocio.findUnique({
        where: { id: 1 },
        select: { capacidadSimultanea: true },
      });
      const capacidad = Math.max(1, config?.capacidadSimultanea ?? 2);

      // 1. Revalidar horarios contra citas y otros apartados activos.
      for (const servicio of datos.serviciosCita) {
        const inicio = new Date(servicio.fechaHora);
        const fin = new Date(
          inicio.getTime() + servicio.duracionMinutos * 60_000,
        );
        const filtroBase = {
          fechaHoraInicio: { lt: fin },
          fechaHoraFin: { gt: inicio },
        };

        const citas = await tx.cita.count({
          where: {
            ...filtroBase,
            estado: { notIn: ["CANCELADA", "NO_ASISTIO"] },
            ...(servicio.groomerId
              ? { groomerId: servicio.groomerId }
              : {}),
          },
        });

        const reservas = await tx.reservaTemporal.count({
          where: {
            ...filtroBase,
            expiraEn: { gt: ahora },
            solicitudId: { not: actual.id },
            solicitud: { estado: { in: ["PENDIENTE", "ENVIADA"] } },
            ...(servicio.groomerId
              ? { groomerId: servicio.groomerId }
              : {}),
          },
        });

        const limite = servicio.groomerId ? 1 : capacidad;

        if (citas + reservas >= limite) {
          throw new SolicitudError(
            "El horario se ocupó mientras confirmabas. Vuelve a elegir fecha y hora.",
          );
        }
      }

      // 2. Revalidar stock contra otras reservas activas.
      const cantidadesProducto = new Map<string, number>();
      for (const linea of datos.lineas) {
        if (linea.tipo !== "PRODUCTO" || !linea.productoId) continue;
        cantidadesProducto.set(
          linea.productoId,
          (cantidadesProducto.get(linea.productoId) ?? 0) + linea.cantidad,
        );
      }

      const productos = await tx.producto.findMany({
        where: { id: { in: [...cantidadesProducto.keys()] } },
      });

      for (const [productoId, cantidad] of cantidadesProducto) {
        const producto = productos.find((item) => item.id === productoId);

        if (!producto || !producto.activo) {
          throw new SolicitudError(
            "Uno de los productos ya no está disponible.",
          );
        }

        const reservas = await tx.reservaStock.aggregate({
          where: {
            productoId,
            expiraEn: { gt: ahora },
            solicitudId: { not: actual.id },
            solicitud: { estado: { in: ["PENDIENTE", "ENVIADA"] } },
          },
          _sum: { cantidad: true },
        });

        const disponible =
          producto.stock - (reservas._sum.cantidad ?? 0);

        if (disponible < cantidad) {
          throw new SolicitudError(
            `Stock insuficiente de ${producto.nombre}. Disponible: ${disponible}.`,
          );
        }
      }

      // 3. Cliente y mascotas.
      const existente = await tx.cliente.findFirst({
        where: {
          telefonoWhatsapp: { in: variantesTelefonoMx(telefono) },
        },
      });

      const cliente =
        existente ??
        (await tx.cliente.create({
          data: {
            nombre: actual.nombre,
            telefonoWhatsapp: telefono,
            aceptaPromociones: false,
          },
        }));

      const citas: { id: string }[] = [];

      for (const servicio of datos.serviciosCita) {
        const mascota =
          (await tx.mascota.findFirst({
            where: {
              clienteId: cliente.id,
              nombre: { equals: servicio.mascotaNombre, mode: "insensitive" },
              activo: true,
            },
            select: { id: true },
          })) ??
          (await tx.mascota.create({
            data: {
              clienteId: cliente.id,
              nombre: servicio.mascotaNombre,
              especie: servicio.especie,
              tamano: servicio.tamano,
            },
            select: { id: true },
          }));

        const inicio = new Date(servicio.fechaHora);
        const fin = new Date(
          inicio.getTime() + servicio.duracionMinutos * 60_000,
        );

        const cita = await tx.cita.create({
          data: {
            folio: folioConPrefijo("C"),
            clienteId: cliente.id,
            mascotaId: mascota.id,
            groomerId: servicio.groomerId,
            fechaHoraInicio: inicio,
            fechaHoraFin: fin,
            estado: "AGENDADA",
            origen: "PORTAL",
            notasCliente: datos.notas,
            notasInternas: `Pedido web ${folioVenta}`,
            totalEstimado: servicio.precio,
            servicios: {
              create: [
                {
                  servicioId: servicio.servicioId,
                  precio: servicio.precioBase * servicio.cantidad,
                  duracionMinutos:
                    servicio.duracionBase * servicio.cantidad,
                },
                ...servicio.extras.map((extra) => ({
                  servicioId: extra.servicioId,
                  precio: extra.precio * servicio.cantidad,
                  duracionMinutos:
                    extra.duracionMinutos * servicio.cantidad,
                })),
              ],
            },
          },
          select: { id: true },
        });

        citas.push(cita);
      }

      // 4. Descontar stock.
      const admin = await tx.usuario.findFirst({
        where: { rol: "ADMIN", activo: true },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });

      if (!admin) {
        throw new SolicitudError(
          "No hay un administrador para registrar el pedido.",
        );
      }

      for (const [productoId, cantidad] of cantidadesProducto) {
        const producto = productos.find((item) => item.id === productoId)!;
        const stockNuevo = producto.stock - cantidad;

        await tx.producto.update({
          where: { id: producto.id },
          data: { stock: stockNuevo },
        });

        await tx.movimientoInventario.create({
          data: {
            productoId: producto.id,
            usuarioId: admin.id,
            tipo: "SALIDA",
            cantidad,
            stockAnterior: producto.stock,
            stockNuevo,
            costoUnitario: producto.costo,
            motivo: `Pedido web ${folioVenta}`,
            referencia: folioVenta,
          },
        });
      }

      // 5. Venta definitiva.
      const estado = datos.pagoValidado ? "PAGADA" : "PENDIENTE";

      const venta = await tx.venta.create({
        data: {
          folio: folioVenta,
          clienteId: cliente.id,
          usuarioId: admin.id,
          citaId: citas[0]?.id ?? null,
          canal: "TIENDA",
          estado,
          subtotal: actual.subtotal,
          descuento: 0,
          total: actual.total,
          notas: datos.notas,
          comprobanteUrl: datos.comprobanteUrl,
          cep: datos.cep,
          bancoOrigen: datos.bancoOrigen,
          cuentaTransferenciaId: datos.cuentaId,
          apicepStatus: datos.apicepStatus,
          apicepValidationId: datos.apicepValidationId,
          apicepRespuesta: datos.apicepRespuesta
            ? JSON.parse(JSON.stringify(datos.apicepRespuesta))
            : undefined,
          detalles: {
            create: datos.lineas.map((linea) => ({
              tipo: linea.tipo,
              productoId: linea.productoId,
              servicioId: linea.servicioId,
              descripcion: linea.descripcion,
              cantidad: linea.cantidad,
              precioUnitario: linea.precioUnitario,
              costoUnitario: linea.costoUnitario,
              subtotal: linea.subtotal,
            })),
          },
          pagos:
            estado === "PAGADA"
              ? {
                  create: [
                    {
                      metodo: "TRANSFERENCIA",
                      monto: actual.total,
                      referencia:
                        datos.cep ??
                        datos.apicepValidationId ??
                        "APICEP",
                    },
                  ],
                }
              : undefined,
        },
        select: { id: true, folio: true, estado: true, total: true },
      });

      if (estado === "PAGADA" && citas.length > 0) {
        await tx.cita.updateMany({
          where: { id: { in: citas.map((cita) => cita.id) } },
          data: { estado: "COBRADA" },
        });
      }

      // El OTP ya fue validado por el cliente.
      await tx.verificacionTelefono.create({
        data: {
          ventaId: venta.id,
          codigo: actual.codigo,
          estado: "VALIDADO",
          expiraEn: actual.expiraEn,
          enviadoEn: actual.enviadoEn ?? ahora,
          validadoEn: ahora,
        },
      });

      await tx.solicitudCheckout.update({
        where: { id: actual.id },
        data: {
          estado: "CONFIRMADA",
          ventaId: venta.id,
          validadoEn: ahora,
        },
      });

      await tx.reservaTemporal.deleteMany({
        where: { solicitudId: actual.id },
      });
      await tx.reservaStock.deleteMany({
        where: { solicitudId: actual.id },
      });

      return {
        venta,
        citaId: citas[0]?.id ?? null,
        nombre: actual.nombre,
        folioSolicitud: actual.folio,
      };
    });

    revalidatePath("/admin");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/inventario");
    revalidatePath("/admin/reportes");
    revalidatePath("/tienda");

    await enviarPushEquipo({
      title: `Pedido confirmado · ${resultado.venta.folio}`,
      body: `${resultado.nombre} confirmó su WhatsApp. La cita y los productos ya están reservados.`,
      url: "/admin/pedidos",
      tag: `confirmado-${resultado.venta.folio}`,
    });

    return {
      ok: true,
      folio: resultado.venta.folio,
      estado: resultado.venta.estado,
      mensaje:
        resultado.venta.estado === "PAGADA"
          ? "WhatsApp confirmado y pago validado. Tu cita y productos están listos."
          : "WhatsApp confirmado. Tu cita quedó agendada y tus productos apartados. Paga en efectivo al recoger.",
      total: resultado.venta.total.toNumber(),
      citaId: resultado.citaId,
    };
  } catch (error) {
    if (error instanceof SolicitudError) {
      return { ok: false, error: error.message };
    }

    console.error("[checkout] Error al confirmar solicitud:", error);
    return {
      ok: false,
      error: "No se pudo confirmar el pedido. Intenta de nuevo.",
    };
  }
}

/** El cliente pide que el equipo vuelva a revisar su solicitud. */
export async function reenviarAvisoSolicitud(
  solicitudId: string,
): Promise<{ ok: boolean; error?: string }> {
  const limiteAviso = limitar(
    `aviso:${solicitudId}`,
    3,
    10 * 60_000,
  );

  if (!limiteAviso.ok) {
    return {
      ok: false,
      error: "Ya avisamos al equipo varias veces. Espera unos minutos.",
    };
  }

  const solicitud = await prisma.solicitudCheckout.findUnique({
    where: { id: solicitudId },
    select: {
      folio: true,
      nombre: true,
      estado: true,
      expiraEn: true,
      total: true,
    },
  });

  if (
    !solicitud ||
    (solicitud.estado !== "PENDIENTE" && solicitud.estado !== "ENVIADA") ||
    !verificacionVigente(solicitud.expiraEn)
  ) {
    return {
      ok: false,
      error: "La solicitud ya expiró. Vuelve a iniciar tu pedido.",
    };
  }

  await enviarPushEquipo({
    title: `El cliente espera su código · ${solicitud.folio}`,
    body: `${solicitud.nombre} sigue esperando el OTP. Envíalo desde Pedidos.`,
    url: "/admin/pedidos",
    tag: `solicitud-${solicitud.folio}`,
  });

  return { ok: true };
}

/** Cancela la solicitud desde el modal del cliente y libera sus apartados. */
export async function cancelarSolicitudCliente(
  solicitudId: string,
): Promise<{ ok: boolean; error?: string }> {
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
      error: "La solicitud ya fue confirmada y no se puede cancelar aquí.",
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

  revalidatePath("/admin");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/agenda");

  return { ok: true };
}
