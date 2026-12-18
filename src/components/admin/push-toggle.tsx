"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Bell, BellRing, Loader2 } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let indice = 0; indice < rawData.length; indice += 1) {
    outputArray[indice] = rawData.charCodeAt(indice);
  }

  return outputArray;
}

export function PushToggle({ compact = false }: { compact?: boolean }) {
  const [soportado, setSoportado] = useState(false);
  const [nativo, setNativo] = useState(false);
  const [activo, setActivo] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;

    async function revisar() {
      if (Capacitor.isNativePlatform()) {
        if (cancelado) return;
        setNativo(true);
        setSoportado(true);
        try {
          setActivo(
            window.localStorage.getItem("vetsoft_push_nativo") === "1",
          );
        } catch {
          // Sin persistencia local.
        }
        return;
      }

      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        return;
      }

      setSoportado(true);

      try {
        const registro = await navigator.serviceWorker.getRegistration();
        const suscripcion = await registro?.pushManager.getSubscription();

        if (!cancelado) {
          setActivo(Boolean(suscripcion));
        }
      } catch {
        // Sin suscripción previa.
      }
    }

    void revisar();

    return () => {
      cancelado = true;
    };
  }, []);

  async function activarNativo() {
    const { PushNotifications } = await import(
      "@capacitor/push-notifications"
    );

    const permiso = await PushNotifications.requestPermissions();

    if (permiso.receive !== "granted") {
      setError(
        "El teléfono bloqueó las notificaciones. Habilítalas en los ajustes de la app.",
      );
      return;
    }

    if (Capacitor.getPlatform() === "android") {
      await PushNotifications.createChannel({
        id: "vetsoft",
        name: "VetSoft",
        description: "Avisos de pedidos, OTP y citas",
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
      }).catch(() => undefined);
    }

    const token = await new Promise<string>((resolve, reject) => {
      let handleRegistro: { remove: () => Promise<void> } | null = null;
      let handleError: { remove: () => Promise<void> } | null = null;

      const limpiar = async () => {
        await handleRegistro?.remove().catch(() => undefined);
        await handleError?.remove().catch(() => undefined);
      };

      const timeout = window.setTimeout(async () => {
        await limpiar();
        reject(
          new Error(
            "El dispositivo no devolvió un token. Revisa google-services.json.",
          ),
        );
      }, 20_000);

      void PushNotifications.addListener("registration", async (resultado) => {
        window.clearTimeout(timeout);
        await limpiar();
        resolve(resultado.value);
      }).then((handle) => {
        handleRegistro = handle;
      });

      void PushNotifications.addListener(
        "registrationError",
        async (resultado) => {
          window.clearTimeout(timeout);
          await limpiar();
          reject(new Error(resultado.error));
        },
      ).then((handle) => {
        handleError = handle;
      });

      void PushNotifications.register();
    });

    const respuesta = await fetch("/api/push/dispositivo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, plataforma: "ANDROID" }),
    });

    if (!respuesta.ok) {
      throw new Error("No se pudo guardar el token del dispositivo.");
    }

    window.localStorage.setItem("vetsoft_push_nativo", "1");
    window.localStorage.setItem("vetsoft_push_token", token);

    void PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (accion) => {
        const url = accion.notification.data?.url;
        if (url) window.location.href = url;
      },
    ).catch(() => undefined);

    setActivo(true);
  }

  async function activar() {
    setError(null);
    setCargando(true);

    try {
      if (nativo) {
        await activarNativo();
        return;
      }

      if (Notification.permission === "denied") {
        setError("El navegador bloqueó las notificaciones. Habilítalas en los ajustes del sitio.");
        return;
      }

      if (Notification.permission !== "granted") {
        const permiso = await Notification.requestPermission();

        if (permiso !== "granted") {
          setError("Necesitamos permiso para enviarte avisos.");
          return;
        }
      }

      const registro =
        (await navigator.serviceWorker.getRegistration()) ??
        (await navigator.serviceWorker.register("/sw.js"));

      await navigator.serviceWorker.ready;

      const respuestaClave = await fetch("/api/push/clave", {
        cache: "no-store",
      });

      if (!respuestaClave.ok) {
        setError("El servidor no tiene configuradas las notificaciones push.");
        return;
      }

      const { publicKey } = (await respuestaClave.json()) as {
        publicKey?: string;
      };

      if (!publicKey) {
        setError("Falta la clave pública de notificaciones.");
        return;
      }

      const suscripcion =
        (await registro.pushManager.getSubscription()) ??
        (await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        }));

      const respuesta = await fetch("/api/push/suscribir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(suscripcion.toJSON()),
      });

      if (!respuesta.ok) {
        setError("No pudimos guardar la suscripción. Intenta de nuevo.");
        return;
      }

      setActivo(true);
    } catch (error) {
      console.error("[push] Error al activar avisos:", error);
      setError("No se pudieron activar los avisos en este dispositivo.");
    } finally {
      setCargando(false);
    }
  }

  async function desactivar() {
    setCargando(true);
    setError(null);

    try {
      if (nativo) {
        const token = window.localStorage.getItem("vetsoft_push_token");

        if (token) {
          await fetch("/api/push/dispositivo", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
          }).catch(() => undefined);
        }

        const { PushNotifications } = await import(
          "@capacitor/push-notifications"
        );
        await PushNotifications.unregister().catch(() => undefined);
        await PushNotifications.removeAllListeners().catch(() => undefined);

        window.localStorage.removeItem("vetsoft_push_nativo");
        window.localStorage.removeItem("vetsoft_push_token");
        setActivo(false);
        return;
      }

      const registro = await navigator.serviceWorker.getRegistration();
      const suscripcion = await registro?.pushManager.getSubscription();

      if (suscripcion) {
        await fetch("/api/push/desuscribir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: suscripcion.endpoint }),
        });
        await suscripcion.unsubscribe();
      }

      setActivo(false);
    } catch {
      setError("No se pudieron desactivar los avisos.");
    } finally {
      setCargando(false);
    }
  }

  if (!soportado) return null;

  if (compact) {
    return (
      <button
        type="button"
        onClick={activo ? desactivar : activar}
        disabled={cargando}
        title={
          activo
            ? "Avisos push activados. Clic para desactivar."
            : "Activar avisos push en este dispositivo"
        }
        aria-label={activo ? "Desactivar avisos push" : "Activar avisos push"}
        className={`flex size-10 items-center justify-center rounded-full border transition disabled:cursor-wait disabled:opacity-60 ${
          activo
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-marino/10 text-marino/60 hover:bg-arena"
        }`}
      >
        {cargando ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : activo ? (
          <BellRing className="size-4" aria-hidden="true" />
        ) : (
          <Bell className="size-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={activo ? desactivar : activar}
        disabled={cargando}
        className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs font-bold transition disabled:cursor-wait disabled:opacity-60 ${
          activo
            ? "text-emerald-300 hover:bg-white/5"
            : "text-cielo/60 hover:bg-white/5 hover:text-white"
        }`}
      >
        {cargando ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : activo ? (
          <BellRing className="size-3.5" aria-hidden="true" />
        ) : (
          <Bell className="size-3.5" aria-hidden="true" />
        )}
        {activo ? "Avisos activados" : "Activar avisos push"}
      </button>
      {error && (
        <p className="mt-1 rounded-lg bg-rojo/20 px-2 py-1 text-[10px] font-semibold text-rojo-100">
          {error}
        </p>
      )}
    </div>
  );
}
