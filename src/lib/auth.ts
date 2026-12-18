import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import type { RolUsuario } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "vetsoft_session";
const SESSION_SECONDS = 60 * 60 * 8; // 8 horas

export type SessionPayload = {
  sub: string;
  nombre: string;
  username: string;
  email: string | null;
  rol: RolUsuario;
};

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET debe existir y tener al menos 32 caracteres.",
    );
  }

  return new TextEncoder().encode(secret);
}

export async function createSession(user: SessionPayload): Promise<void> {
  const token = await new SignJWT({
    nombre: user.nombre,
    username: user.username,
    email: user.email,
    rol: user.rol,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(getSecret());

  const store = await cookies();
  const secure = (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith(
    "https://",
  );

  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());

    if (typeof payload.sub !== "string") return null;

    return {
      sub: payload.sub,
      nombre: typeof payload.nombre === "string" ? payload.nombre : "",
      username: typeof payload.username === "string" ? payload.username : "",
      email: typeof payload.email === "string" ? payload.email : null,
      rol: payload.rol as RolUsuario,
    };
  } catch {
    return null;
  }
}

/**
 * Usuario vigente en base de datos. `cache` evita repetir la consulta
 * en el mismo request (layout + página + metadatos).
 */
export const getCurrentUser = cache(async () => {
  const session = await getSession();

  if (!session) return null;

  const user = await prisma.usuario.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      nombre: true,
      username: true,
      email: true,
      rol: true,
      activo: true,
    },
  });

  return user?.activo ? user : null;
});

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  return user;
}

export async function requireRole(roles: RolUsuario[]) {
  const user = await requireUser();

  if (!roles.includes(user.rol)) redirect("/admin");

  return user;
}
