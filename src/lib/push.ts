import { sendNotification, setVapidDetails } from "web-push";
import { enviarPushDispositivos } from "@/lib/fcm";
import { getIntegraciones } from "@/lib/integraciones";
import { prisma } from "@/lib/prisma";

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

export async function pushConfigurado(): Promise<boolean> {
  const { vapidConfigurado } = await getIntegraciones();
  return vapidConfigurado;
}

export async function getVapidPublicKey(): Promise<string | null> {
  const { vapidPublicKey } = await getIntegraciones();
  return vapidPublicKey ?? null;
}

async function enviarPushWeb(payload: PushPayload) {
  const { vapidPublicKey, vapidPrivateKey, vapidSubject, vapidConfigurado } =
    await getIntegraciones();

  if (!vapidConfigurado || !vapidPublicKey || !vapidPrivateKey) {
    return { enviados: 0, eliminadas: 0, omitido: true };
  }

  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  try {
    const suscripciones = await prisma.pushSubscription.findMany({
      where: { activa: true, usuarioId: { not: null } },
      select: { id: true, endpoint: true, p256dh: true, auth: true },
    });

    if (suscripciones.length === 0) {
      return { enviados: 0, eliminadas: 0, omitido: false };
    }

    const cuerpo = JSON.stringify(payload);
    const vencidas: string[] = [];
    let enviados = 0;

    await Promise.allSettled(
      suscripciones.map(async (suscripcion) => {
        try {
          await sendNotification(
            {
              endpoint: suscripcion.endpoint,
              keys: {
                p256dh: suscripcion.p256dh,
                auth: suscripcion.auth,
              },
            },
            cuerpo,
            { TTL: 60 * 60, urgency: "high" },
          );

          enviados += 1;

          await prisma.pushSubscription
            .update({
              where: { id: suscripcion.id },
              data: { ultimoUsoEn: new Date() },
            })
            .catch(() => undefined);
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode;

          if (statusCode === 404 || statusCode === 410) {
            vencidas.push(suscripcion.id);
          }
        }
      }),
    );

    if (vencidas.length > 0) {
      await prisma.pushSubscription.updateMany({
        where: { id: { in: vencidas } },
        data: { activa: false },
      });
    }

    return { enviados, eliminadas: vencidas.length, omitido: false };
  } catch (error) {
    console.error("[push] No se pudieron enviar las notificaciones web:", error);
    return { enviados: 0, eliminadas: 0, omitido: false };
  }
}

/**
 * Envía la notificación por Web Push (navegador/PWA) y por FCM (APK Android).
 * No lanza errores: si falla, el flujo principal del pedido continúa.
 */
export async function enviarPushEquipo(payload: PushPayload) {
  const [web, nativo] = await Promise.allSettled([
    enviarPushWeb(payload),
    enviarPushDispositivos(payload),
  ]);

  const resultadoWeb =
    web.status === "fulfilled"
      ? web.value
      : { enviados: 0, eliminadas: 0, omitido: false };
  const resultadoNativo =
    nativo.status === "fulfilled"
      ? nativo.value
      : { enviados: 0, eliminadas: 0, omitido: false };

  return {
    web: resultadoWeb,
    nativo: resultadoNativo,
    enviados: resultadoWeb.enviados + resultadoNativo.enviados,
    eliminadas: resultadoWeb.eliminadas + resultadoNativo.eliminadas,
  };
}
