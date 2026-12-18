"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { registrarAuditoria } from "@/lib/auditoria";
import { requireRole } from "@/lib/auth";
import { validarPasswordSegura } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import {
  normalizarUsername,
  validarUsername,
} from "@/lib/username";

export type ResetPasswordState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  usuarioId: z.string().min(1),
  password: z.string().min(1, "Escribe la nueva contraseña."),
  confirmar: z.string().min(1, "Confirma la nueva contraseña."),
});

export async function restablecerPassword(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const admin = await requireRole(["ADMIN"]);

  const parsed = schema.safeParse({
    usuarioId: formData.get("usuarioId"),
    password: formData.get("password"),
    confirmar: formData.get("confirmar"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos de la contraseña.",
    };
  }

  if (parsed.data.password !== parsed.data.confirmar) {
    return { error: "Las contraseñas no coinciden." };
  }

  const regla = validarPasswordSegura(parsed.data.password);
  if (regla) return { error: regla };

  const usuario = await prisma.usuario.findUnique({
    where: { id: parsed.data.usuarioId },
    select: { id: true, nombre: true, username: true, email: true, rol: true },
  });

  if (!usuario) return { error: "El usuario no existe." };

  try {
    const passwordHash = await hash(parsed.data.password, 10);

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { passwordHash },
    });

    await registrarAuditoria({
      usuarioId: admin.id,
      accion: "usuario_password_restablecer",
      entidad: "Usuario",
      entidadId: usuario.id,
      detalle: {
        usuario: usuario.username,
        email: usuario.email,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    console.error("[usuarios] Error al restablecer contraseña:", error);
    return { error: "No se pudo actualizar la contraseña." };
  }

  revalidatePath("/admin/usuarios");

  return {
    success: `Contraseña de ${usuario.nombre} actualizada.`,
  };
}

export type AccesoUsuarioState = {
  error?: string;
  success?: string;
};

const accesoSchema = z.object({
  usuarioId: z.string().min(1),
  username: z.string().trim().min(1, "El usuario es obligatorio."),
  email: z.string().trim().email("Correo inválido").optional(),
});

export async function actualizarAccesoUsuario(
  _prevState: AccesoUsuarioState,
  formData: FormData,
): Promise<AccesoUsuarioState> {
  const admin = await requireRole(["ADMIN"]);

  const username = normalizarUsername(
    String(formData.get("username") ?? ""),
  );
  const emailTexto = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  const parsed = accesoSchema.safeParse({
    usuarioId: formData.get("usuarioId"),
    username,
    email: emailTexto || undefined,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos del acceso.",
    };
  }

  const regla = validarUsername(parsed.data.username);
  if (regla) return { error: regla };

  const actual = await prisma.usuario.findUnique({
    where: { id: parsed.data.usuarioId },
    select: { id: true, username: true, email: true },
  });

  if (!actual) return { error: "El usuario no existe." };

  const emailNuevo = parsed.data.email ?? null;

  try {
    const existente = await prisma.usuario.findFirst({
      where: {
        id: { not: actual.id },
        OR: [
          { username: parsed.data.username },
          ...(emailNuevo ? [{ email: emailNuevo }] : []),
        ],
      },
      select: { username: true, email: true },
    });

    if (existente) {
      if (existente.username === parsed.data.username) {
        return {
          error: `El usuario "${parsed.data.username}" ya está en uso.`,
        };
      }

      return {
        error: "Ese correo ya está registrado en otro usuario.",
      };
    }

    await prisma.usuario.update({
      where: { id: actual.id },
      data: {
        username: parsed.data.username,
        email: emailNuevo,
      },
    });

    await registrarAuditoria({
      usuarioId: admin.id,
      accion: "usuario_acceso_actualizar",
      entidad: "Usuario",
      entidadId: actual.id,
      detalle: {
        antes: { username: actual.username, email: actual.email },
        despues: { username: parsed.data.username, email: emailNuevo },
      },
    });
  } catch (error) {
    console.error("[usuarios] Error al actualizar acceso:", error);
    return { error: "No se pudo actualizar el acceso del usuario." };
  }

  revalidatePath("/admin/usuarios");
  revalidatePath("/admin");

  return {
    success: "Acceso actualizado. Ya puede entrar con el nuevo usuario o correo.",
  };
}
