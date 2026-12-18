import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  gif: "image/gif",
  pdf: "application/pdf",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;

  if (!/^[a-zA-Z0-9._-]+$/.test(file)) {
    return new NextResponse("Archivo inválido", { status: 400 });
  }

  const ruta = path.join(process.cwd(), "public", "uploads", file);
  const extension = file.split(".").pop()?.toLowerCase() ?? "";

  try {
    const contenido = await readFile(ruta);

    return new NextResponse(new Uint8Array(contenido), {
      headers: {
        "Content-Type": MIME[extension] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("No encontrado", { status: 404 });
  }
}
