"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import {
  normalizarTelefonoMx,
  variantesTelefonoMx,
} from "@/lib/telefono";

export type ClienteState = {
  error?: string;
  success?: string;
};

export type MascotaState = {
  error?: string;
  success?: string;
};

const clienteSchema = z.object({
  id: z.string().optional(),
  nombre: z.string().trim().min(2, "Escribe el nombre").max(120),
  apellidos: z.string().trim().max(120).optional(),
  telefono: z.string().trim().min(8, "Escribe el WhatsApp").max(30),
  email: z.string().trim().max(160).optional(),
  notas: z.string().trim().max(2000).optional(),
});

const mascotaSchema = z.object({
  id: z.string().optional(),
  clienteId: z.string().min(1),
  nombre: z.string().trim().min(1, "Escribe el nombre de la mascota").max(120),
  especie: z.enum(["PERRO", "GATO", "OTRO"]),
  tamano: z.enum(["CHICO", "MEDIANO", "GRANDE", "GIGANTE"]),
  raza: z.string().trim().max(120).optional(),
  sexo: z.enum(["MACHO", "HEMBRA"]).optional(),
  pesoKg: z.coerce.number().min(0).max(200).optional(),
  alergias: z.string().trim().max(1000).optional(),
  condicionesMedicas: z.string().trim().max(1000).optional(),
  notasGrooming: z.string().trim().max(1000).optional(),
  agresivo: z.enum(["on", ""]).optional(),
});

function opcional(valor: FormDataEntryValue | null): string | undefined {
  const texto = String(valor ?? "").trim();
  return texto || undefined;
}

export async function guardarCliente(
  _prevState: ClienteState,
  formData: FormData,
): Promise<ClienteState> {
  const user = await requireRole(["ADMIN", "CASHIER", "GROOMER"]);

  const parsed = clienteSchema.safeParse({
    id: opcional(formData.get("id")),
    nombre: formData.get("nombre"),
    apellidos: opcional(formData.get("apellidos")),
    telefono: formData.get("telefono"),
    email: opcional(formData.get("email")),
    notas: opcional(formData.get("notas")),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Revisa los datos del cliente.",
    };
  }

  const telefono = normalizarTelefonoMx(parsed.data.telefono);

  if (!telefono) {
    return { error: "Escribe un WhatsApp mexicano válido de 10 dígitos." };
  }

  const existente = await prisma.cliente.findFirst({
    where: {
      telefonoWhatsapp: { in: variantesTelefonoMx(telefono) },
      ...(parsed.data.id ? { id: { not: parsed.data.id } } : {}),
    },
    select: { id: true, nombre: true },
  });

  if (existente) {
    return {
      error: `Ese WhatsApp ya está registrado con ${existente.nombre}.`,
    };
  }

  let clienteId: string | null = null;

  try {
    const cliente = parsed.data.id
      ? await prisma.cliente.update({
          where: { id: parsed.data.id },
          data: {
            nombre: parsed.data.nombre,
            apellidos: parsed.data.apellidos ?? null,
            telefonoWhatsapp: telefono,
            email: parsed.data.email ?? null,
            notas: parsed.data.notas ?? null,
            aceptaPromociones:
              formData.get("aceptaPromociones") === "on",
            activo: true,
          },
          select: { id: true },
        })
      : await prisma.cliente.create({
          data: {
            nombre: parsed.data.nombre,
            apellidos: parsed.data.apellidos ?? null,
            telefonoWhatsapp: telefono,
            email: parsed.data.email ?? null,
            notas: parsed.data.notas ?? null,
            aceptaPromociones:
              formData.get("aceptaPromociones") === "on",
          },
          select: { id: true },
        });

    clienteId = cliente.id;

    revalidatePath("/admin/clientes");
    revalidatePath("/admin/pos");
    revalidatePath(`/admin/clientes/${cliente.id}`);
  } catch (error) {
    console.error("[clientes] Error al guardar:", error);
    return { error: "No se pudo guardar el cliente." };
  }

  if (!parsed.data.id && clienteId) {
    await registrarAuditoria({
      usuarioId: user.id,
      accion: "cliente_crear",
      entidad: "Cliente",
      entidadId: clienteId,
      detalle: { nombre: parsed.data.nombre, telefono },
    });

    redirect(`/admin/clientes/${clienteId}`);
  }

  if (clienteId) {
    await registrarAuditoria({
      usuarioId: user.id,
      accion: "cliente_actualizar",
      entidad: "Cliente",
      entidadId: clienteId,
      detalle: { nombre: parsed.data.nombre, telefono },
    });
  }

  return { success: "Cliente actualizado." };
}

export async function guardarMascota(
  _prevState: MascotaState,
  formData: FormData,
): Promise<MascotaState> {
  const user = await requireRole(["ADMIN", "CASHIER", "GROOMER"]);

  const parsed = mascotaSchema.safeParse({
    id: opcional(formData.get("id")),
    clienteId: formData.get("clienteId"),
    nombre: formData.get("nombre"),
    especie: formData.get("especie"),
    tamano: formData.get("tamano"),
    raza: opcional(formData.get("raza")),
    sexo: opcional(formData.get("sexo")),
    pesoKg: opcional(formData.get("pesoKg")),
    alergias: opcional(formData.get("alergias")),
    condicionesMedicas: opcional(formData.get("condicionesMedicas")),
    notasGrooming: opcional(formData.get("notasGrooming")),
    agresivo: opcional(formData.get("agresivo")),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos de la mascota.",
    };
  }

  const datos = parsed.data;

  try {
    if (datos.id) {
      await prisma.mascota.update({
        where: { id: datos.id },
        data: {
          nombre: datos.nombre,
          especie: datos.especie,
          tamano: datos.tamano,
          raza: datos.raza ?? null,
          sexo: datos.sexo ?? null,
          pesoKg: datos.pesoKg ?? null,
          alergias: datos.alergias ?? null,
          condicionesMedicas: datos.condicionesMedicas ?? null,
          notasGrooming: datos.notasGrooming ?? null,
          agresivo: datos.agresivo === "on",
          activo: true,
        },
      });
    } else {
      await prisma.mascota.create({
        data: {
          clienteId: datos.clienteId,
          nombre: datos.nombre,
          especie: datos.especie,
          tamano: datos.tamano,
          raza: datos.raza ?? null,
          sexo: datos.sexo ?? null,
          pesoKg: datos.pesoKg ?? null,
          alergias: datos.alergias ?? null,
          condicionesMedicas: datos.condicionesMedicas ?? null,
          notasGrooming: datos.notasGrooming ?? null,
          agresivo: datos.agresivo === "on",
        },
      });
    }

    revalidatePath(`/admin/clientes/${datos.clienteId}`);
    revalidatePath("/admin/pos");

    await registrarAuditoria({
      usuarioId: user.id,
      accion: datos.id ? "mascota_actualizar" : "mascota_crear",
      entidad: "Mascota",
      entidadId: datos.id ?? null,
      detalle: {
        nombre: datos.nombre,
        clienteId: datos.clienteId,
      },
    });

    return {
      success: datos.id ? "Mascota actualizada." : "Mascota agregada.",
    };
  } catch (error) {
    console.error("[clientes] Error al guardar mascota:", error);
    return { error: "No se pudo guardar la mascota." };
  }
}

export async function desactivarMascota(formData: FormData) {
  await requireRole(["ADMIN", "CASHIER", "GROOMER"]);
  const id = String(formData.get("id") ?? "");
  const clienteId = String(formData.get("clienteId") ?? "");
  if (!id) return;

  await prisma.mascota.update({
    where: { id },
    data: { activo: false },
  });

  revalidatePath(`/admin/clientes/${clienteId}`);
  revalidatePath("/admin/pos");
}
