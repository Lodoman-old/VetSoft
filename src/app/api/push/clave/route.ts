import { NextResponse } from "next/server";
import { getVapidPublicKey, pushConfigurado } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await pushConfigurado())) {
    return NextResponse.json(
      { error: "Las notificaciones push no están configuradas." },
      { status: 503 },
    );
  }

  return NextResponse.json(
    { publicKey: await getVapidPublicKey() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
