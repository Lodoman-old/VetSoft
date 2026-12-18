import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getIntegraciones } from "../src/lib/integraciones";
import { prisma } from "../src/lib/prisma";
import { guardarArchivo } from "../src/lib/storage";

const TIPOS: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

async function migrar(url: string | null): Promise<string | null> {
  if (!url || !url.startsWith("/media/")) return null;

  const archivo = url.slice("/media/".length);
  const ruta = path.join(process.cwd(), "public", "uploads", archivo);
  const contenido = await readFile(ruta).catch(() => null);

  if (!contenido) {
    console.warn(`⚠️  No se encontró el archivo local: ${url}`);
    return null;
  }

  const extension = archivo.split(".").pop()?.toLowerCase() ?? "";

  return guardarArchivo({
    contenido,
    nombre: archivo,
    contentType: TIPOS[extension] ?? "application/octet-stream",
    prefijo: "migrados",
  });
}

async function main() {
  const integraciones = await getIntegraciones();

  if (!integraciones.r2Configurado) {
    throw new Error(
      "Cloudflare R2 no está configurado o está desactivado en el panel.",
    );
  }

  let migrados = 0;

  const config = await prisma.configuracionNegocio.findUnique({
    where: { id: 1 },
    select: { logoUrl: true, faviconUrl: true },
  });

  if (config) {
    const logoUrl = await migrar(config.logoUrl);
    const faviconUrl = await migrar(config.faviconUrl);

    if (logoUrl || faviconUrl) {
      await prisma.configuracionNegocio.update({
        where: { id: 1 },
        data: {
          ...(logoUrl ? { logoUrl } : {}),
          ...(faviconUrl ? { faviconUrl } : {}),
        },
      });
      migrados += Number(Boolean(logoUrl)) + Number(Boolean(faviconUrl));
    }
  }

  const ventas = await prisma.venta.findMany({
    where: { comprobanteUrl: { startsWith: "/media/" } },
    select: { id: true, comprobanteUrl: true },
  });

  for (const venta of ventas) {
    const comprobanteUrl = await migrar(venta.comprobanteUrl);

    if (comprobanteUrl) {
      await prisma.venta.update({
        where: { id: venta.id },
        data: { comprobanteUrl },
      });
      migrados += 1;
    }
  }

  const citas = await prisma.cita.findMany({
    where: {
      OR: [
        { recepcionFirmaUrl: { startsWith: "/media/" } },
        { recepcionFotoUrl: { startsWith: "/media/" } },
        { entregaFirmaUrl: { startsWith: "/media/" } },
        { entregaFotoUrl: { startsWith: "/media/" } },
      ],
    },
    select: {
      id: true,
      recepcionFirmaUrl: true,
      recepcionFotoUrl: true,
      entregaFirmaUrl: true,
      entregaFotoUrl: true,
    },
  });

  for (const cita of citas) {
    const recepcionFirmaUrl = await migrar(cita.recepcionFirmaUrl);
    const recepcionFotoUrl = await migrar(cita.recepcionFotoUrl);
    const entregaFirmaUrl = await migrar(cita.entregaFirmaUrl);
    const entregaFotoUrl = await migrar(cita.entregaFotoUrl);

    if (
      recepcionFirmaUrl ||
      recepcionFotoUrl ||
      entregaFirmaUrl ||
      entregaFotoUrl
    ) {
      await prisma.cita.update({
        where: { id: cita.id },
        data: {
          ...(recepcionFirmaUrl ? { recepcionFirmaUrl } : {}),
          ...(recepcionFotoUrl ? { recepcionFotoUrl } : {}),
          ...(entregaFirmaUrl ? { entregaFirmaUrl } : {}),
          ...(entregaFotoUrl ? { entregaFotoUrl } : {}),
        },
      });
      migrados += [
        recepcionFirmaUrl,
        recepcionFotoUrl,
        entregaFirmaUrl,
        entregaFotoUrl,
      ].filter(Boolean).length;
    }
  }

  const productos = await prisma.producto.findMany({
    where: { imagenUrl: { startsWith: "/media/" } },
    select: { id: true, imagenUrl: true },
  });

  for (const producto of productos) {
    const imagenUrl = await migrar(producto.imagenUrl);

    if (imagenUrl) {
      await prisma.producto.update({
        where: { id: producto.id },
        data: { imagenUrl },
      });
      migrados += 1;
    }
  }

  const banners = await prisma.bannerHome.findMany({
    where: { imagenUrl: { startsWith: "/media/" } },
    select: { id: true, imagenUrl: true },
  });

  for (const banner of banners) {
    const imagenUrl = await migrar(banner.imagenUrl);

    if (imagenUrl) {
      await prisma.bannerHome.update({
        where: { id: banner.id },
        data: { imagenUrl },
      });
      migrados += 1;
    }
  }

  const mascotas = await prisma.mascota.findMany({
    where: { fotoUrl: { startsWith: "/media/" } },
    select: { id: true, fotoUrl: true },
  });

  for (const mascota of mascotas) {
    const fotoUrl = await migrar(mascota.fotoUrl);

    if (fotoUrl) {
      await prisma.mascota.update({
        where: { id: mascota.id },
        data: { fotoUrl },
      });
      migrados += 1;
    }
  }

  const usuarios = await prisma.usuario.findMany({
    where: { avatarUrl: { startsWith: "/media/" } },
    select: { id: true, avatarUrl: true },
  });

  for (const usuario of usuarios) {
    const avatarUrl = await migrar(usuario.avatarUrl);

    if (avatarUrl) {
      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { avatarUrl },
      });
      migrados += 1;
    }
  }

  console.log(`✔ Archivos migrados a R2: ${migrados}`);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
