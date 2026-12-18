import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sesión requerida." }, { status: 401 });
  }

  let endpoint: string | null = null;

  try {
    const cuerpo = (await request.json()) as { endpoint?: string };
    endpoint = typeof cuerpo.endpoint === "string" ? cuerpo.endpoint : null;
  } catch {
    endpoint = null;
  }

  if (endpoint) {
    await prisma.pushSubscription.updateMany({
      where: { endpoint, usuarioId: user.id },
      data: { activa: false },
    });
  }

  return NextResponse.json({ ok: true });
}
