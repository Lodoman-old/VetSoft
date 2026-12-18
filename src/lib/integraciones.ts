import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { desencriptarSecreto } from "@/lib/secrets";

export type Integraciones = {
  apicepApiKey: string | null;
  apicepBaseUrl: string;
  apicepConfigurado: boolean;
  vapidPublicKey: string | null;
  vapidPrivateKey: string | null;
  vapidSubject: string;
  vapidConfigurado: boolean;
  firebaseProjectId: string | null;
  firebaseApiKey: string | null;
  firebaseSenderId: string | null;
  firebaseServiceAccountJson: string | null;
  firebaseServiceAccountEmail: string | null;
  googleServicesJson: string | null;
  googleServicesProjectId: string | null;
  googleServicesPackage: string | null;
  r2Activo: boolean;
  r2AccountId: string | null;
  r2AccessKeyId: string | null;
  r2SecretAccessKey: string | null;
  r2Bucket: string | null;
  r2PublicBaseUrl: string | null;
  r2Endpoint: string | null;
  r2Configurado: boolean;
  actualizadoEn: Date | null;
};

function leerArchivoJson(ruta: string): string | null {
  try {
    if (!existsSync(ruta)) return null;
    return readFileSync(ruta, "utf8");
  } catch {
    return null;
  }
}

/**
 * Lee la configuración de integraciones desde la base de datos y usa `.env`
 * como respaldo. Los secretos se descifran solo en el servidor.
 */
export async function getIntegraciones(): Promise<Integraciones> {
  const config = await prisma.configuracionIntegraciones
    .findUnique({ where: { id: 1 } })
    .catch(() => null);

  const apicepApiKey =
    desencriptarSecreto(config?.apicepApiKeyCifrada) ??
    (process.env.APICEP_API_KEY?.trim() || null);

  const apicepBaseUrl =
    config?.apicepBaseUrl?.trim() ||
    process.env.APICEP_BASE_URL ||
    "https://api.apicep.cloud";

  const vapidPublicKey =
    config?.vapidPublicKey?.trim() ||
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    null;
  const vapidPrivateKey =
    desencriptarSecreto(config?.vapidPrivateKeyCifrada) ||
    process.env.VAPID_PRIVATE_KEY ||
    null;
  const vapidSubject =
    config?.vapidSubject?.trim() ||
    process.env.VAPID_SUBJECT ||
    "mailto:contacto@vetsoft.mx";

  let firebaseServiceAccountJson = desencriptarSecreto(
    config?.firebaseServiceAccountCifrada,
  );

  if (!firebaseServiceAccountJson && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    firebaseServiceAccountJson = leerArchivoJson(
      path.resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS),
    );
  }

  const googleServicesRuta = path.join(
    process.cwd(),
    "android",
    "app",
    "google-services.json",
  );
  const googleServicesJson =
    desencriptarSecreto(config?.googleServicesJsonCifrada) ??
    leerArchivoJson(googleServicesRuta);

  const r2AccountId =
    config?.r2AccountId?.trim() || process.env.R2_ACCOUNT_ID?.trim() || null;
  const r2AccessKeyId =
    desencriptarSecreto(config?.r2AccessKeyIdCifrada) ||
    process.env.R2_ACCESS_KEY_ID?.trim() ||
    null;
  const r2SecretAccessKey =
    desencriptarSecreto(config?.r2SecretAccessKeyCifrada) ||
    process.env.R2_SECRET_ACCESS_KEY?.trim() ||
    null;
  const r2Bucket =
    config?.r2Bucket?.trim() || process.env.R2_BUCKET?.trim() || null;
  const r2PublicBaseUrl =
    config?.r2PublicBaseUrl?.trim() ||
    process.env.R2_PUBLIC_BASE_URL?.trim() ||
    null;
  const r2Endpoint =
    config?.r2Endpoint?.trim() || process.env.R2_ENDPOINT?.trim() || null;
  const r2Activo = config
    ? config.r2Activo
    : Boolean((r2AccountId || r2Endpoint) && r2Bucket);
  const r2Configurado = Boolean(
    r2Activo &&
      (r2AccountId || r2Endpoint) &&
      r2AccessKeyId &&
      r2SecretAccessKey &&
      r2Bucket &&
      r2PublicBaseUrl,
  );

  return {
    apicepApiKey,
    apicepBaseUrl,
    apicepConfigurado: Boolean(apicepApiKey),
    vapidPublicKey,
    vapidPrivateKey,
    vapidSubject,
    vapidConfigurado: Boolean(vapidPublicKey && vapidPrivateKey),
    firebaseProjectId:
      config?.firebaseProjectId ??
      process.env.FIREBASE_PROJECT_ID ??
      null,
    firebaseApiKey:
      config?.firebaseApiKey ?? process.env.FIREBASE_API_KEY ?? null,
    firebaseSenderId:
      config?.firebaseSenderId ?? process.env.FIREBASE_SENDER_ID ?? null,
    firebaseServiceAccountJson,
    firebaseServiceAccountEmail:
      config?.firebaseServiceAccountEmail ?? null,
    googleServicesJson,
    googleServicesProjectId:
      config?.googleServicesProjectId ?? null,
    googleServicesPackage: config?.googleServicesPackage ?? null,
    r2Activo,
    r2AccountId,
    r2AccessKeyId,
    r2SecretAccessKey,
    r2Bucket,
    r2PublicBaseUrl,
    r2Endpoint,
    r2Configurado,
    actualizadoEn: config?.updatedAt ?? null,
  };
}
