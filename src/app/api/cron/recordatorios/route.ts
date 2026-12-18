import { NextResponse } from "next/server";
import { prepararRecordatorios } from "@/lib/recordatorios";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET?.trim();
  const autorizacion = request.headers.get("authorization") ?? "";
  const query = new URL(request.url).searchParams.get("secret") ?? "";

  if (
    !secreto ||
    (autorizacion !== `Bearer ${secreto}` && query !== secreto)
  ) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const resultado = await prepararRecordatorios();
    return NextResponse.json({ ok: true, ...resultado });
  } catch (error) {
    console.error("[cron] Error en recordatorios:", error);
    return NextResponse.json(
      { ok: false, error: "No se pudieron preparar los recordatorios." },
      { status: 500 },
    );
  }
}
