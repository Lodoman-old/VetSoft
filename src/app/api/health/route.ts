import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const inicio = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      app: "vetsoft",
      database: "ok",
      latencyMs: Date.now() - inicio,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[health] Base de datos no disponible:", error);
    return NextResponse.json(
      {
        ok: false,
        app: "vetsoft",
        database: "error",
        latencyMs: Date.now() - inicio,
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
