"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { prisma } from "@/lib/prisma";
import { encriptarSecreto } from "@/lib/secrets";

export type IntegracionesState = {
  error?: string;
  success?: string;
};

const integracionesSchema = z.object({
  apicepApiKey: z.string().trim().max(500).optional(),
  apicepBaseUrl: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((valor) => valor || "https://api.apicep.cloud"),
  vapidPublicKey: z.string().trim().max(300).optional(),
  vapidPrivateKey: z.string().trim().max(300).optional(),
  vapidSubject: z.string().trim().max(200).optional(),
  firebaseProjectId: z.string().trim().max(120).optional(),
  firebaseApiKey: z.string().trim().max(300).optional(),
  firebaseSenderId: z.string().trim().max(80).optional(),
  r2AccountId: z.string().trim().max(80).optional(),
  r2AccessKeyId: z.string().trim().max(500).optional(),
  r2SecretAccessKey: z.string().trim().max(500).optional(),
  r2Bucket: z.string().trim().max(120).optional(),
  r2PublicBaseUrl: z.string().trim().max(300).optional(),
  r2Endpoint: z.string().trim().max(200).optional(),
});

function textoOpcional(valor: FormDataEntryValue | null): string | undefined {
  const texto = String(valor ?? "").trim();
  return texto || undefined;
}

function leerJson(archivo: File): Promise<unknown> {
  return archivo.text().then((texto) => JSON.parse(texto) as unknown);
}

export async function guardarIntegraciones(
  _prevState: IntegracionesState,
  formData: FormData,
): Promise<IntegracionesState> {
  const user = await requireRole(["ADMIN"]);

  const parsed = integracionesSchema.safeParse({
    apicepApiKey: textoOpcional(formData.get("apicepApiKey")),
    apicepBaseUrl: textoOpcional(formData.get("apicepBaseUrl")),
    vapidPublicKey: textoOpcional(formData.get("vapidPublicKey")),
    vapidPrivateKey: textoOpcional(formData.get("vapidPrivateKey")),
    vapidSubject: textoOpcional(formData.get("vapidSubject")),
    firebaseProjectId: textoOpcional(formData.get("firebaseProjectId")),
    firebaseApiKey: textoOpcional(formData.get("firebaseApiKey")),
    firebaseSenderId: textoOpcional(formData.get("firebaseSenderId")),
    r2AccountId: textoOpcional(formData.get("r2AccountId")),
    r2AccessKeyId: textoOpcional(formData.get("r2AccessKeyId")),
    r2SecretAccessKey: textoOpcional(formData.get("r2SecretAccessKey")),
    r2Bucket: textoOpcional(formData.get("r2Bucket")),
    r2PublicBaseUrl: textoOpcional(formData.get("r2PublicBaseUrl")),
    r2Endpoint: textoOpcional(formData.get("r2Endpoint")),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Revisa los datos de las integraciones.",
    };
  }

  const datos = parsed.data;
  const actual = await prisma.configuracionIntegraciones.findUnique({
    where: { id: 1 },
  });

  const borrarApicep = formData.get("borrarApicep") === "on";
  const borrarServiceAccount =
    formData.get("borrarServiceAccount") === "on";
  const borrarGoogleServices =
    formData.get("borrarGoogleServices") === "on";

  let apicepApiKeyCifrada = actual?.apicepApiKeyCifrada ?? null;

  if (borrarApicep) {
    apicepApiKeyCifrada = null;
  } else if (datos.apicepApiKey) {
    apicepApiKeyCifrada = encriptarSecreto(datos.apicepApiKey);
  }

  const borrarVapid = formData.get("borrarVapid") === "on";
  let vapidPublicKey = actual?.vapidPublicKey ?? null;
  let vapidPrivateKeyCifrada = actual?.vapidPrivateKeyCifrada ?? null;
  let vapidSubject = actual?.vapidSubject ?? null;
  let cambiaVapid = false;

  if (borrarVapid) {
    vapidPublicKey = null;
    vapidPrivateKeyCifrada = null;
    vapidSubject = null;
    cambiaVapid = true;
  } else {
    if (datos.vapidPublicKey) {
      vapidPublicKey = datos.vapidPublicKey;
      cambiaVapid = true;
    }

    if (datos.vapidPrivateKey) {
      vapidPrivateKeyCifrada = encriptarSecreto(datos.vapidPrivateKey);
      cambiaVapid = true;
    }

    if (datos.vapidSubject) {
      vapidSubject = datos.vapidSubject;
    }
  }

  let firebaseServiceAccountCifrada =
    actual?.firebaseServiceAccountCifrada ?? null;
  let firebaseServiceAccountEmail =
    actual?.firebaseServiceAccountEmail ?? null;

  if (borrarServiceAccount) {
    firebaseServiceAccountCifrada = null;
    firebaseServiceAccountEmail = null;
  }

  let googleServicesJsonCifrada = actual?.googleServicesJsonCifrada ?? null;
  let googleServicesProjectId = actual?.googleServicesProjectId ?? null;
  let googleServicesPackage = actual?.googleServicesPackage ?? null;
  let googleServicesParaEscribir: string | null = null;

  if (borrarGoogleServices) {
    googleServicesJsonCifrada = null;
    googleServicesProjectId = null;
    googleServicesPackage = null;

    await unlink(
      path.join(process.cwd(), "android", "app", "google-services.json"),
    ).catch(() => undefined);
  }

  const archivoServiceAccount = formData.get("firebaseServiceAccount");

  if (archivoServiceAccount instanceof File && archivoServiceAccount.size > 0) {
    if (archivoServiceAccount.size > 2 * 1024 * 1024) {
      return {
        error: "La cuenta de servicio de Firebase no puede pesar más de 2 MB.",
      };
    }

    let json: {
      type?: string;
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };

    try {
      json = (await leerJson(archivoServiceAccount)) as typeof json;
    } catch {
      return { error: "El archivo de cuenta de servicio no es un JSON válido." };
    }

    if (
      json.type !== "service_account" ||
      !json.project_id ||
      !json.client_email ||
      !json.private_key
    ) {
      return {
        error:
          "El JSON no parece una cuenta de servicio de Firebase válida.",
      };
    }

    firebaseServiceAccountCifrada = encriptarSecreto(
      JSON.stringify(json),
    );
    firebaseServiceAccountEmail = json.client_email;
  }

  const archivoGoogleServices = formData.get("googleServices");

  if (archivoGoogleServices instanceof File && archivoGoogleServices.size > 0) {
    if (archivoGoogleServices.size > 2 * 1024 * 1024) {
      return {
        error: "El google-services.json no puede pesar más de 2 MB.",
      };
    }

    let json: {
      project_info?: { project_id?: string };
      client?: Array<{
        client_info?: {
          android_client_info?: { package_name?: string };
        };
      }>;
    };

    try {
      json = (await leerJson(archivoGoogleServices)) as typeof json;
    } catch {
      return { error: "El google-services.json no es un JSON válido." };
    }

    const projectId = json.project_info?.project_id;
    const paquete =
      json.client?.[0]?.client_info?.android_client_info?.package_name;

    if (!projectId || !paquete) {
      return {
        error:
          "El google-services.json no contiene project_id o package_name.",
      };
    }

    if (paquete !== "mx.vetsoft.app") {
      return {
        error: `El google-services.json es para el paquete "${paquete}". Debe ser mx.vetsoft.app.`,
      };
    }

    const contenido = JSON.stringify(json, null, 2);
    googleServicesJsonCifrada = encriptarSecreto(contenido);
    googleServicesProjectId = projectId;
    googleServicesPackage = paquete;
    googleServicesParaEscribir = contenido;
  }

  const borrarR2 = formData.get("borrarR2") === "on";
  let r2Activo = formData.get("r2Activo") === "on";
  let r2AccountId = actual?.r2AccountId ?? null;
  let r2AccessKeyIdCifrada = actual?.r2AccessKeyIdCifrada ?? null;
  let r2SecretAccessKeyCifrada =
    actual?.r2SecretAccessKeyCifrada ?? null;
  let r2Bucket = actual?.r2Bucket ?? null;
  let r2PublicBaseUrl = actual?.r2PublicBaseUrl ?? null;
  let r2Endpoint = actual?.r2Endpoint ?? null;

  if (borrarR2) {
    r2Activo = false;
    r2AccountId = null;
    r2AccessKeyIdCifrada = null;
    r2SecretAccessKeyCifrada = null;
    r2Bucket = null;
    r2PublicBaseUrl = null;
    r2Endpoint = null;
  } else {
    if (datos.r2AccountId) r2AccountId = datos.r2AccountId;

    if (datos.r2AccessKeyId) {
      r2AccessKeyIdCifrada = encriptarSecreto(datos.r2AccessKeyId);
    }

    if (datos.r2SecretAccessKey) {
      r2SecretAccessKeyCifrada = encriptarSecreto(
        datos.r2SecretAccessKey,
      );
    }

    if (datos.r2Bucket) r2Bucket = datos.r2Bucket;
    if (datos.r2PublicBaseUrl) r2PublicBaseUrl = datos.r2PublicBaseUrl;

    r2Endpoint = datos.r2Endpoint ?? null;
  }

  if (r2Activo) {
    if (!r2AccountId && !r2Endpoint) {
      return {
        error:
          "R2: captura el Account ID o un endpoint S3 personalizado.",
      };
    }

    if (!r2AccessKeyIdCifrada || !r2SecretAccessKeyCifrada) {
      return {
        error: "R2: captura el Access Key ID y el Secret Access Key.",
      };
    }

    if (!r2Bucket) {
      return { error: "R2: captura el nombre del bucket." };
    }

    if (
      !r2PublicBaseUrl ||
      !/^https?:\/\//i.test(r2PublicBaseUrl)
    ) {
      return {
        error:
          "R2: la URL pública debe iniciar con http:// o https://",
      };
    }
  }

  const r2Configurado = Boolean(
    r2Activo &&
      (r2AccountId || r2Endpoint) &&
      r2AccessKeyIdCifrada &&
      r2SecretAccessKeyCifrada &&
      r2Bucket &&
      r2PublicBaseUrl,
  );

  try {
    await prisma.configuracionIntegraciones.upsert({
      where: { id: 1 },
      update: {
        apicepApiKeyCifrada,
        apicepBaseUrl: datos.apicepBaseUrl ?? "https://api.apicep.cloud",
        vapidPublicKey,
        vapidPrivateKeyCifrada,
        vapidSubject,
        firebaseProjectId:
          datos.firebaseProjectId ?? actual?.firebaseProjectId ?? null,
        firebaseApiKey:
          datos.firebaseApiKey ?? actual?.firebaseApiKey ?? null,
        firebaseSenderId:
          datos.firebaseSenderId ?? actual?.firebaseSenderId ?? null,
        firebaseServiceAccountCifrada,
        firebaseServiceAccountEmail,
        googleServicesJsonCifrada,
        googleServicesProjectId,
        googleServicesPackage,
        r2Activo,
        r2AccountId,
        r2AccessKeyIdCifrada,
        r2SecretAccessKeyCifrada,
        r2Bucket,
        r2PublicBaseUrl,
        r2Endpoint,
        actualizadoPorId: user.id,
      },
      create: {
        id: 1,
        apicepApiKeyCifrada,
        apicepBaseUrl: datos.apicepBaseUrl ?? "https://api.apicep.cloud",
        vapidPublicKey,
        vapidPrivateKeyCifrada,
        vapidSubject,
        firebaseProjectId: datos.firebaseProjectId ?? null,
        firebaseApiKey: datos.firebaseApiKey ?? null,
        firebaseSenderId: datos.firebaseSenderId ?? null,
        firebaseServiceAccountCifrada,
        firebaseServiceAccountEmail,
        googleServicesJsonCifrada,
        googleServicesProjectId,
        googleServicesPackage,
        r2Activo,
        r2AccountId,
        r2AccessKeyIdCifrada,
        r2SecretAccessKeyCifrada,
        r2Bucket,
        r2PublicBaseUrl,
        r2Endpoint,
        actualizadoPorId: user.id,
      },
    });

    if (cambiaVapid) {
      await prisma.pushSubscription.deleteMany({});
    }

    if (googleServicesParaEscribir) {
      const ruta = path.join(
        process.cwd(),
        "android",
        "app",
        "google-services.json",
      );

      await mkdir(path.dirname(ruta), { recursive: true });
      await writeFile(ruta, googleServicesParaEscribir, "utf8");
    }

    await registrarAuditoria({
      usuarioId: user.id,
      accion: "integraciones_guardar",
      entidad: "ConfiguracionIntegraciones",
      entidadId: "1",
      detalle: {
        apicep: Boolean(apicepApiKeyCifrada),
        vapid: Boolean(vapidPublicKey && vapidPrivateKeyCifrada),
        firebaseServiceAccount: Boolean(firebaseServiceAccountCifrada),
        googleServices: Boolean(googleServicesJsonCifrada),
        r2: r2Configurado,
      },
    });
  } catch (error) {
    console.error("[integraciones] Error al guardar:", error);
    return {
      error:
        "No se pudieron guardar las credenciales. Revisa AUTH_SECRET y la base de datos.",
    };
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/checkout");
  revalidatePath("/api/push/clave");

  return {
    success:
      "Integraciones guardadas. APICEP queda activo de inmediato. Para Firebase nativo, vuelve a compilar el APK si cambiaste google-services.json.",
  };
}

/**
 * Genera un par VAPID nuevo y reemplaza el actual. Al cambiar las claves, las
 * suscripciones Web Push existentes dejan de ser válidas y se eliminan para que
 * el equipo vuelva a activar sus avisos.
 */
export async function generarVapidKeys(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const user = await requireRole(["ADMIN"]);

  try {
    const { generateVAPIDKeys } = await import("web-push");
    const claves = generateVAPIDKeys();
    const actual = await prisma.configuracionIntegraciones.findUnique({
      where: { id: 1 },
    });

    await prisma.$transaction([
      prisma.configuracionIntegraciones.upsert({
        where: { id: 1 },
        update: {
          vapidPublicKey: claves.publicKey,
          vapidPrivateKeyCifrada: encriptarSecreto(claves.privateKey),
          vapidSubject:
            actual?.vapidSubject ??
            process.env.VAPID_SUBJECT ??
            "mailto:contacto@vetsoft.mx",
          actualizadoPorId: user.id,
        },
        create: {
          id: 1,
          vapidPublicKey: claves.publicKey,
          vapidPrivateKeyCifrada: encriptarSecreto(claves.privateKey),
          vapidSubject:
            process.env.VAPID_SUBJECT ?? "mailto:contacto@vetsoft.mx",
          actualizadoPorId: user.id,
        },
      }),
      prisma.pushSubscription.deleteMany({}),
    ]);
  } catch (error) {
    console.error("[integraciones] Error al generar VAPID:", error);
    return {
      ok: false,
      error: "No se pudieron generar las claves VAPID.",
    };
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/api/push/clave");

  await registrarAuditoria({
    usuarioId: user.id,
    accion: "vapid_generar",
    entidad: "ConfiguracionIntegraciones",
    entidadId: "1",
  });

  return { ok: true };
}
