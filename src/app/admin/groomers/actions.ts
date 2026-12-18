"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { validarPasswordSegura } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { USERNAME_REGEX } from "@/lib/username";
import { Prisma } from "@/generated/prisma/client";

export type GroomerFormState = {
  error?: string;
};

const groomerSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(120),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "El usuario debe tener al menos 3 caracteres")
    .max(40, "El usuario no puede tener más de 40 caracteres")
    .regex(
      USERNAME_REGEX,
      "El usuario solo permite letras minúsculas, números, punto, guion y guion bajo.",
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Correo inválido")
    .max(160)
    .optional(),
  telefono: z.string().trim().max(30).optional(),
  password: z.string().max(100).optional(),
  comision: z.coerce.number().min(0).max(100),
  citasMaximasDia: z.coerce.number().int().min(0).max(100).default(0),
  activo: z.boolean(),
  horarios: z.array(
    z.object({
      diaSemana: z.coerce.number().int().min(0).max(6),
      abre: z.string().regex(/^\d{2}:\d{2}$/),
      cierra: z.string().regex(/^\d{2}:\d{2}$/),
      cerrado: z.boolean(),
      comidaInicio: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      comidaFin: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    }),
  ),
});

export async function guardarGroomer(
  _prevState: GroomerFormState,
  formData: FormData,
): Promise<GroomerFormState> {
  await requireRole(["ADMIN"]);

  const id = String(formData.get("id") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();

  const horarios = Array.from({ length: 7 }, (_, diaSemana) => ({
    diaSemana,
    abre: String(formData.get(`abre_${diaSemana}`) ?? "09:00"),
    cierra: String(formData.get(`cierra_${diaSemana}`) ?? "19:00"),
    cerrado: formData.get(`cerrado_${diaSemana}`) === "on",
    comidaInicio:
      String(formData.get(`comidaInicio_${diaSemana}`) ?? "").trim() ||
      undefined,
    comidaFin:
      String(formData.get(`comidaFin_${diaSemana}`) ?? "").trim() || undefined,
  }));

  const parsed = groomerSchema.safeParse({
    nombre: formData.get("nombre"),
    username: formData.get("username"),
    email: String(formData.get("email") ?? "").trim().toLowerCase() || undefined,
    telefono: String(formData.get("telefono") ?? "").trim() || undefined,
    password: password || undefined,
    comision: formData.get("comision") ?? 0,
    citasMaximasDia: formData.get("citasMaximasDia") ?? 0,
    activo: formData.get("activo") === "on",
    horarios,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Revisa los datos del groomer.",
    };
  }

  for (const horario of parsed.data.horarios) {
    if (horario.cerrado) continue;

    const tieneInicio = Boolean(horario.comidaInicio);
    const tieneFin = Boolean(horario.comidaFin);

    if (tieneInicio !== tieneFin) {
      return {
        error:
          "Para el horario de comida debes capturar la hora de inicio y la de fin.",
      };
    }

    if (
      horario.comidaInicio &&
      horario.comidaFin &&
      horario.comidaInicio >= horario.comidaFin
    ) {
      return {
        error:
          "La hora de fin de comida debe ser mayor que la hora de inicio.",
      };
    }

    if (
      horario.comidaInicio &&
      horario.comidaFin &&
      (horario.comidaInicio < horario.abre ||
        horario.comidaFin > horario.cierra)
    ) {
      return {
        error:
          "El horario de comida debe estar dentro del horario de atención de ese día.",
      };
    }
  }

  if (!id && !parsed.data.password) {
    return { error: "La contraseña inicial es obligatoria." };
  }

  if (parsed.data.password) {
    const regla = validarPasswordSegura(parsed.data.password);
    if (regla) return { error: regla };
  }

  try {
    const duplicado = await prisma.usuario.findFirst({
      where: {
        ...(id ? { id: { not: id } } : {}),
        OR: [
          { username: parsed.data.username },
          ...(parsed.data.email ? [{ email: parsed.data.email }] : []),
        ],
      },
      select: { username: true, email: true },
    });

    if (duplicado) {
      return {
        error:
          duplicado.username === parsed.data.username
            ? "Ese usuario ya está en uso."
            : "Ese correo ya está registrado.",
      };
    }

    const passwordHash = parsed.data.password
      ? await hash(parsed.data.password, 10)
      : undefined;

    await prisma.$transaction(async (tx) => {
      const groomer = id
        ? await tx.usuario.update({
            where: { id },
            data: {
              nombre: parsed.data.nombre,
              username: parsed.data.username,
              email: parsed.data.email ?? null,
              telefono: parsed.data.telefono ?? null,
              comisionPorcentaje: parsed.data.comision,
              citasMaximasDia: parsed.data.citasMaximasDia,
              activo: parsed.data.activo,
              ...(passwordHash ? { passwordHash } : {}),
            },
          })
        : await tx.usuario.create({
            data: {
              nombre: parsed.data.nombre,
              username: parsed.data.username,
              email: parsed.data.email ?? null,
              telefono: parsed.data.telefono ?? null,
              rol: "GROOMER",
              passwordHash: passwordHash!,
              comisionPorcentaje: parsed.data.comision,
              citasMaximasDia: parsed.data.citasMaximasDia,
              activo: parsed.data.activo,
            },
          });

      for (const horario of parsed.data.horarios) {
        await tx.horarioGroomer.upsert({
          where: {
            groomerId_diaSemana: {
              groomerId: groomer.id,
              diaSemana: horario.diaSemana,
            },
          },
          update: {
            abre: horario.abre,
            cierra: horario.cierra,
            cerrado: horario.cerrado,
            comidaInicio: horario.comidaInicio ?? null,
            comidaFin: horario.comidaFin ?? null,
          },
          create: {
            groomerId: groomer.id,
            diaSemana: horario.diaSemana,
            abre: horario.abre,
            cierra: horario.cierra,
            cerrado: horario.cerrado,
            comidaInicio: horario.comidaInicio ?? null,
            comidaFin: horario.comidaFin ?? null,
          },
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Ese usuario o correo ya está registrado." };
    }

    console.error("[groomers] Error al guardar:", error);
    return { error: "No se pudo guardar el groomer." };
  }

  revalidatePath("/admin/groomers");
  revalidatePath("/admin/agenda");
  revalidatePath("/agendar");

  redirect("/admin/groomers");
}
