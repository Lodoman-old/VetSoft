import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getIntegraciones } from "@/lib/integraciones";

type ConfigR2 = Awaited<ReturnType<typeof getIntegraciones>>;

export type ArchivoParaGuardar = {
  contenido: Buffer;
  nombre: string;
  contentType: string;
  prefijo?: string;
};

function clienteR2(config: ConfigR2): S3Client {
  const endpointOriginal =
    config.r2Endpoint?.trim() ||
    `https://${config.r2AccountId}.r2.cloudflarestorage.com`;
  const endpoint = /^https?:\/\//i.test(endpointOriginal)
    ? endpointOriginal
    : `https://${endpointOriginal}`;

  return new S3Client({
    region: "auto",
    endpoint: endpoint.replace(/\/+$/, ""),
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.r2AccessKeyId!,
      secretAccessKey: config.r2SecretAccessKey!,
    },
  });
}

function basePublica(config: ConfigR2): string {
  const baseOriginal = config.r2PublicBaseUrl!.trim().replace(/\/+$/, "");

  return /^https?:\/\//i.test(baseOriginal)
    ? baseOriginal
    : `https://${baseOriginal}`;
}

function urlPublica(config: ConfigR2, key: string): string {
  const base = basePublica(config);
  const keyCodificada = key
    .split("/")
    .map((parte) => encodeURIComponent(parte))
    .join("/");

  return `${base}/${keyCodificada}`;
}

function limpiarNombre(nombre: string): string {
  return nombre.replace(/[^a-zA-Z0-9._-]/g, "-");
}

function limpiarPrefijo(prefijo: string): string {
  return prefijo
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/^\/+|\/+$/g, "");
}

/**
 * Guarda un archivo en Cloudflare R2 si está configurado.
 * Si R2 no está activo, usa `public/uploads` como respaldo local.
 */
export async function guardarArchivo({
  contenido,
  nombre,
  contentType,
  prefijo = "general",
}: ArchivoParaGuardar): Promise<string> {
  const config = await getIntegraciones();
  const nombreSeguro = limpiarNombre(nombre);

  if (config.r2Configurado && config.r2Activo) {
    const prefijoSeguro = limpiarPrefijo(prefijo) || "general";
    const key = `${prefijoSeguro}/${new Date()
      .toISOString()
      .slice(0, 10)}/${nombreSeguro}`;

    await clienteR2(config).send(
      new PutObjectCommand({
        Bucket: config.r2Bucket!,
        Key: key,
        Body: contenido,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    return urlPublica(config, key);
  }

  const directorio = path.join(process.cwd(), "public", "uploads");

  await mkdir(directorio, { recursive: true });
  await writeFile(path.join(directorio, nombreSeguro), contenido);

  return `/media/${nombreSeguro}`;
}

/** Elimina un archivo local o de R2 a partir de su URL guardada. */
export async function eliminarArchivo(
  url: string | null | undefined,
): Promise<void> {
  if (!url) return;

  if (url.startsWith("/media/")) {
    const archivo = url.slice("/media/".length);

    if (!/^[a-zA-Z0-9._-]+$/.test(archivo)) return;

    await unlink(path.join(process.cwd(), "public", "uploads", archivo)).catch(
      () => null,
    );
    return;
  }

  const config = await getIntegraciones();

  if (!config.r2Configurado || !config.r2PublicBaseUrl) return;

  const base = basePublica(config);

  if (!url.startsWith(`${base}/`)) return;

  const key = decodeURIComponent(url.slice(base.length + 1));

  await clienteR2(config)
    .send(
      new DeleteObjectCommand({
        Bucket: config.r2Bucket!,
        Key: key,
      }),
    )
    .catch(() => null);
}
