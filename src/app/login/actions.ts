"use server";

import { compare } from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import { limitar, reiniciarLimite } from "@/lib/rate-limit";

export type LoginState = {
  error?: string;
};

const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});

export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier") ?? formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Ingresa tu usuario o correo y una contraseña válidos." };
  }

  const identificador = parsed.data.identifier;
  const claveLimite = `login:${identificador}`;
  const limite = limitar(claveLimite, 8, 10 * 60_000);

  if (!limite.ok) {
    return {
      error: `Demasiados intentos. Espera ${Math.ceil(
        limite.retryAfterSeconds / 60,
      )} minutos o pide apoyo al administrador.`,
    };
  }

  const usuario = await prisma.usuario.findFirst({
    where: {
      OR: [{ username: identificador }, { email: identificador }],
    },
  });

  const valido =
    usuario &&
    usuario.activo &&
    (await compare(parsed.data.password, usuario.passwordHash));

  if (!valido) {
    await registrarAuditoria({
      accion: "login_fallido",
      entidad: "Usuario",
      detalle: { identificador },
    });

    return { error: "Usuario, correo o contraseña incorrectos." };
  }

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { ultimoAcceso: new Date() },
  });

  await registrarAuditoria({
    usuarioId: usuario.id,
    accion: "login",
    entidad: "Usuario",
    entidadId: usuario.id,
  });

  await createSession({
    sub: usuario.id,
    nombre: usuario.nombre,
    username: usuario.username,
    email: usuario.email,
    rol: usuario.rol,
  });

  reiniciarLimite(claveLimite);

  redirect("/admin");
}
