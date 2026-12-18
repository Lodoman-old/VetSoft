"use server";

import { compare, hash } from "bcryptjs";
import { z } from "zod";
import { registrarAuditoria } from "@/lib/auditoria";
import { requireUser } from "@/lib/auth";
import { validarPasswordSegura } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export type PasswordFormState = {
  error?: string;
  success?: string;
};

const schema = z.object({
  actual: z.string().min(1, "Escribe tu contraseña actual."),
  nueva: z.string().min(1, "Escribe la nueva contraseña."),
  confirmar: z.string().min(1, "Confirma la nueva contraseña."),
});

export async function cambiarPasswordPropia(
  _prevState: PasswordFormState,
  formData: FormData,
): Promise<PasswordFormState> {
  const user = await requireUser();

  const parsed = schema.safeParse({
    actual: formData.get("actual"),
    nueva: formData.get("nueva"),
    confirmar: formData.get("confirmar"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Revisa los datos de la contraseña.",
    };
  }

  const { actual, nueva, confirmar } = parsed.data;

  if (nueva !== confirmar) {
    return { error: "La nueva contraseña y su confirmación no coinciden." };
  }

  const regla = validarPasswordSegura(nueva);
  if (regla) return { error: regla };

  if (nueva === actual) {
    return { error: "La nueva contraseña debe ser diferente a la actual." };
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: user.id },
    select: { passwordHash: true, username: true, email: true },
  });

  if (!usuario) return { error: "No se encontró tu usuario." };

  const coincide = await compare(actual, usuario.passwordHash);

  if (!coincide) {
    return { error: "La contraseña actual no es correcta." };
  }

  try {
    const passwordHash = await hash(nueva, 10);

    await prisma.usuario.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "usuario_password_cambio",
      entidad: "Usuario",
      entidadId: user.id,
      detalle: { username: usuario.username, email: usuario.email },
    });
  } catch (error) {
    console.error("[cuenta] Error al cambiar contraseña:", error);
    return { error: "No se pudo actualizar la contraseña." };
  }

  return {
    success:
      "Contraseña actualizada. Úsala en tu próximo inicio de sesión.",
  };
}
