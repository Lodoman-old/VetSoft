import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const release = new URL(request.url).searchParams.get("variant") === "release";
  const filename = release ? "VetSoft-release.apk" : "VetSoft-debug.apk";
  const ruta = path.join(process.cwd(), "dist", filename);

  try {
    const apk = await readFile(ruta);

    return new NextResponse(new Uint8Array(apk), {
      headers: {
        "Content-Type": "application/vnd.android.package-archive",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new NextResponse(
      "APK no encontrado. Ejecuta npm run android:apk o android:release.",
      { status: 404 },
    );
  }
}
