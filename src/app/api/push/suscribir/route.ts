import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { PlataformaPush } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

const suscripcionSchema = z.object({
  endpoint: z.string().url().max(512),
  keys: z.object({
    p256dh: z.string().min(10).max(255),
    auth: z.string().min(5).max(255),
  }),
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

  const parsed = suscripcionSchema.safeParse(cuerpo);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "La suscripción push no es válida." },
      { status: 400 },
    );
  }

  const { endpoint, keys } = parsed.data;
  const userAgent = request.headers.get("user-agent") ?? "";

  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: {
      usuarioId: user.id,
      clienteId: null,
      p256dh: keys.p256dh,
      auth: keys.auth,
      plataforma: plataformaDesde(userAgent),
      userAgent: userAgent.slice(0, 300) || null,
      activa: true,
      ultimoUsoEn: new Date(),
    },
    create: {
      usuarioId: user.id,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      plataforma: plataformaDesde(userAgent),
      userAgent: userAgent.slice(0, 300) || null,
    },
  });

  return NextResponse.json({ ok: true });
}
