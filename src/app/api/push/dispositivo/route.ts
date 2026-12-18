import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { PlataformaPush } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

const tokenSchema = z.object({
  token: z.string().min(20).max(512),
  plataforma: z.enum(["ANDROID", "IOS", "WEB"]).optional(),
});

function plataformaDesde(userAgent: string): PlataformaPush {
  if (/android/i.test(userAgent)) return "ANDROID";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "IOS";
  return "WEB";
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sesión requerida." }, { status: 401 });
  }

  let cuerpo: unknown;

  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = tokenSchema.safeParse(cuerpo);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "El token del dispositivo no es válido." },
      { status: 400 },
    );
  }

  const { token } = parsed.data;
  const userAgent = request.headers.get("user-agent") ?? "";
  const plataforma =
    parsed.data.plataforma ?? plataformaDesde(userAgent);

  await prisma.dispositivoPush.upsert({
    where: { token },
    update: {
      usuarioId: user.id,
      plataforma,
      activo: true,
      ultimoUsoEn: new Date(),
    },
    create: {
      usuarioId: user.id,
      token,
      plataforma,
      ultimoUsoEn: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sesión requerida." }, { status: 401 });
  }

  let token: string | null = null;

  try {
    const cuerpo = (await request.json()) as { token?: string };
    token = typeof cuerpo.token === "string" ? cuerpo.token : null;
  } catch {
    token = null;
  }

  if (token) {
    await prisma.dispositivoPush.updateMany({
      where: { token, usuarioId: user.id },
      data: { activo: false },
    });
  }

  return NextResponse.json({ ok: true });
}
