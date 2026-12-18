import {
  cert,
  deleteApp,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { getIntegraciones } from "@/lib/integraciones";
import { prisma } from "@/lib/prisma";

type FcmPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

const APP_NAME = "vetsoft-fcm";
let cachedJson: string | null = null;
let cachedApp: App | null = null;

async function obtenerApp(serviceAccountJson: string): Promise<App> {
  if (cachedApp && cachedJson === serviceAccountJson) {
    return cachedApp;
  }

  const existente = getApps().find((app) => app.name === APP_NAME);
  if (existente) {
    await deleteApp(existente).catch(() => undefined);
  }

  const serviceAccount = JSON.parse(serviceAccountJson) as ServiceAccount;
  const app = initializeApp(
    { credential: cert(serviceAccount) },
    APP_NAME,
  );

  cachedApp = app;
  cachedJson = serviceAccountJson;
  return app;
}

/**
 * Envía una notificación a los tokens FCM registrados por el APK.
 * Requiere la cuenta de servicio configurada en Integraciones.
 */
export async function enviarPushDispositivos(payload: FcmPayload) {
  const integraciones = await getIntegraciones();

  if (!integraciones.firebaseServiceAccountJson) {
    return { enviados: 0, eliminadas: 0, omitido: true };
  }

  const dispositivos = await prisma.dispositivoPush.findMany({
    where: { activo: true },
    select: { id: true, token: true },
  });

  if (dispositivos.length === 0) {
    return { enviados: 0, eliminadas: 0, omitido: false };
  }

  try {
    const app = await obtenerApp(integraciones.firebaseServiceAccountJson);
    const messaging = getMessaging(app);
    const data: Record<string, string> = {
      url: payload.url ?? "/admin/pedidos",
    };

    if (payload.tag) data.tag = payload.tag;

    let enviados = 0;
    const invalidos: string[] = [];

    for (let inicio = 0; inicio < dispositivos.length; inicio += 500) {
      const lote = dispositivos.slice(inicio, inicio + 500);
      const respuesta = await messaging.sendEachForMulticast({
        tokens: lote.map((dispositivo) => dispositivo.token),
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data,
        android: {
          priority: "high",
          notification: {
            channelId: "vetsoft",
            sound: "default",
          },
        },
      });

      enviados += respuesta.successCount;

      respuesta.responses.forEach((resultado, indice) => {
        if (resultado.success) return;

        const codigo = resultado.error?.code ?? "";

        if (
          codigo.includes("registration-token-not-registered") ||
          codigo.includes("invalid-registration-token") ||
          codigo.includes("invalid-argument")
        ) {
          invalidos.push(lote[indice].id);
        }
      });
    }

    if (invalidos.length > 0) {
      await prisma.dispositivoPush.updateMany({
        where: { id: { in: invalidos } },
        data: { activo: false },
      });
    }

    return {
      enviados,
      eliminadas: invalidos.length,
      omitido: false,
    };
  } catch (error) {
    console.error("[fcm] No se pudieron enviar las notificaciones:", error);
    return { enviados: 0, eliminadas: 0, omitido: false };
  }
}
