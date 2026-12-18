"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { registrarAuditoria } from "@/lib/auditoria";
import { requireRole } from "@/lib/auth";
import { validarPasswordSegura } from "@/lib/password";
import { prisma } from "@/lib/prisma";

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
    select: { id: true, nombre: true, email: true, rol: true },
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
        usuario: usuario.email,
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
