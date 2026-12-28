"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { fechaUTCGasto } from "@/lib/gastos";
import { obtenerCajaAbiertaParaGasto } from "@/lib/gastos-server";
import { prisma } from "@/lib/prisma";

export type GastoFormState = {
  error?: string;
};

const gastoSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha no es válida"),
  descripcion: z
    .string()
    .trim()
    .min(1, "La descripción es obligatoria")
    .max(300, "La descripción es demasiado larga"),
  monto: z.coerce
    .number()
    .positive("El monto debe ser mayor a 0")
    .max(10000000, "El monto es demasiado alto"),
  metodoPago: z.enum(["EFECTIVO", "TRANSFERENCIA", "TARJETA", "OTRO"]),
});

function revalidarGastos() {
  revalidatePath("/admin/gastos");
  revalidatePath("/admin/caja");
  revalidatePath("/admin/reportes");
  revalidatePath("/admin");
}

export async function guardarGasto(
  _prevState: GastoFormState,
  formData: FormData,
): Promise<GastoFormState> {
  const user = await requireRole(["ADMIN", "CASHIER"]);

  const id = String(formData.get("id") ?? "").trim();
  const parsed = gastoSchema.safeParse({
    fecha: String(formData.get("fecha") ?? "").trim(),
    descripcion: String(formData.get("descripcion") ?? "").trim(),
    monto: formData.get("monto"),
    metodoPago: formData.get("metodoPago"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos del gasto.",
    };
  }

  const datos = parsed.data;

  const existente = id
    ? await prisma.gasto.findUnique({
        where: { id },
        include: {
          corteCaja: { select: { id: true, estado: true } },
        },
      })
    : null;

  if (id && (!existente || !existente.activo)) {
    return { error: "El gasto ya no está disponible." };
  }

  if (existente?.corteCaja?.estado === "CERRADA") {
    return {
      error:
        "Este gasto pertenece a una caja cerrada y ya no se puede modificar.",
    };
  }

  let corteCajaId: string | null = null;

  if (datos.metodoPago === "EFECTIVO") {
    if (existente?.corteCajaId && existente.corteCaja?.estado === "ABIERTA") {
      corteCajaId = existente.corteCajaId;
    } else {
      const cajaAbierta = await obtenerCajaAbiertaParaGasto(user.id);

      if (!cajaAbierta) {
        return {
          error:
            "No hay ninguna caja abierta. Abre Caja antes de registrar un gasto en efectivo.",
        };
      }

      corteCajaId = cajaAbierta.id;
    }
  }

  const base = {
    fecha: fechaUTCGasto(datos.fecha),
    descripcion: datos.descripcion,
    monto: datos.monto,
    metodoPago: datos.metodoPago,
    corteCajaId,
  };

  try {
    const gasto = existente
      ? await prisma.gasto.update({
          where: { id: existente.id },
          data: base,
        })
      : await prisma.gasto.create({
          data: { ...base, usuarioId: user.id },
        });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: existente ? "gasto_editar" : "gasto_crear",
      entidad: "Gasto",
      entidadId: gasto.id,
      detalle: {
        descripcion: datos.descripcion,
        monto: datos.monto,
        metodoPago: datos.metodoPago,
        fecha: datos.fecha,
        corteCajaId,
      },
    });
  } catch (error) {
    console.error("[gastos] Error al guardar:", error);
    return { error: "No se pudo guardar el gasto. Intenta de nuevo." };
  }

  revalidarGastos();
  redirect("/admin/gastos");
}

export async function eliminarGasto(formData: FormData) {
  const user = await requireRole(["ADMIN", "CASHIER"]);
  const id = String(formData.get("id") ?? "").trim();

  if (!id) return;

  const gasto = await prisma.gasto.findUnique({
    where: { id },
    select: {
      id: true,
      descripcion: true,
      monto: true,
      metodoPago: true,
      activo: true,
      corteCaja: { select: { estado: true } },
    },
  });

  if (!gasto || !gasto.activo) return;

  if (gasto.corteCaja?.estado === "CERRADA") return;

  await prisma.gasto.update({
    where: { id },
    data: { activo: false },
  });

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "gasto_eliminar",
    entidad: "Gasto",
    entidadId: gasto.id,
    detalle: {
      descripcion: gasto.descripcion,
      monto: gasto.monto.toNumber(),
      metodoPago: gasto.metodoPago,
    },
  });

  revalidarGastos();
}
