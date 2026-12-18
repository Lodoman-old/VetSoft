"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  FileJson,
  Flame,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  generarVapidKeys,
  guardarIntegraciones,
  type IntegracionesState,
} from "./integraciones-actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

function Estado({ activo, texto }: { activo: boolean; texto: string }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
        activo
          ? "bg-emerald-100 text-emerald-800"
          : "bg-amber-100 text-amber-800"
      }`}
    >
      {texto}
    </span>
  );
}

export function IntegracionesForm({
  apicepConfigurado,
  apicepKeyMask,
  apicepBaseUrl,
  vapidConfigurado,
  vapidPublicKey,
  vapidPrivateKeyMask,
  vapidSubject,
  firebaseProjectId,
  firebaseApiKeyMask,
  firebaseSenderId,
  firebaseServiceAccountEmail,
  googleServicesCargado,
  googleServicesProjectId,
  googleServicesPackage,
  r2Configurado,
  r2Activo,
  r2AccountId,
  r2AccessKeyMask,
  r2SecretMask,
  r2Bucket,
  r2PublicBaseUrl,
  r2Endpoint,
}: {
  apicepConfigurado: boolean;
  apicepKeyMask: string | null;
  apicepBaseUrl: string;
  vapidConfigurado: boolean;
  vapidPublicKey: string | null;
  vapidPrivateKeyMask: string | null;
  vapidSubject: string;
  firebaseProjectId: string | null;
  firebaseApiKeyMask: string | null;
  firebaseSenderId: string | null;
  firebaseServiceAccountEmail: string | null;
  googleServicesCargado: boolean;
  googleServicesProjectId: string | null;
  googleServicesPackage: string | null;
  r2Configurado: boolean;
  r2Activo: boolean;
  r2AccountId: string | null;
  r2AccessKeyMask: string | null;
  r2SecretMask: string | null;
  r2Bucket: string | null;
  r2PublicBaseUrl: string | null;
  r2Endpoint: string | null;
}) {
  const [state, formAction, pending] = useActionState<
    IntegracionesState,
    FormData
  >(guardarIntegraciones, {});
  const router = useRouter();
  const [generando, startTransition] = useTransition();
  const [vapidMensaje, setVapidMensaje] = useState<string | null>(null);

  function generarClaves() {
    if (
      !window.confirm(
        "Se generarán claves VAPID nuevas y se borrarán las suscripciones actuales. El equipo tendrá que volver a activar los avisos. ¿Continuar?",
      )
    ) {
      return;
    }

    setVapidMensaje(null);
    startTransition(async () => {
      const respuesta = await generarVapidKeys();

      if (!respuesta.ok) {
        setVapidMensaje(respuesta.error ?? "No se pudieron generar las claves.");
        return;
      }

      setVapidMensaje(
        "Claves VAPID generadas. El equipo debe pulsar “Activar avisos” de nuevo.",
      );
      router.refresh();
    });
  }

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <p className="flex items-start gap-2 rounded-2xl border border-rojo/15 bg-rojo-50 px-4 py-3 text-sm font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.success}
        </p>
      )}

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cielo-100 text-marino">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">APICEP</h2>
              <p className="text-xs font-semibold text-marino/60">
                Validación SPEI/CEP contra Banxico para transferencias.
              </p>
            </div>
          </div>
          <Estado
            activo={apicepConfigurado}
            texto={apicepConfigurado ? "Configurado" : "Sin configurar"}
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              API key
            </span>
            <input
              name="apicepApiKey"
              type="password"
              autoComplete="off"
              placeholder={
                apicepKeyMask
                  ? `Guardada: ${apicepKeyMask}`
                  : "Pega la API key de APICEP"
              }
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              Déjala vacía para conservar la actual. Se guarda cifrada.
            </span>
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              URL base
            </span>
            <input
              name="apicepBaseUrl"
              defaultValue={apicepBaseUrl}
              placeholder="https://api.apicep.cloud"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>
        </div>

        {apicepConfigurado && (
          <label className="mt-3 flex items-center gap-2 text-[11px] font-bold text-rojo-700">
            <input
              type="checkbox"
              name="borrarApicep"
              className="size-4 rounded border-marino/20"
            />
            Borrar la API key guardada
          </label>
        )}

        <p className="mt-3 rounded-xl bg-arena px-3 py-2 text-[10px] font-semibold text-marino/60">
          Para validar por OCR, la app debe tener una URL pública HTTPS en
          <code className="mx-1 font-mono">NEXT_PUBLIC_APP_URL</code>.
          La cuenta se toma de Configuración → Cuentas de transferencia.
        </p>
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cielo-100 text-marino">
              <KeyRound className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">Web Push (VAPID)</h2>
              <p className="text-xs font-semibold text-marino/60">
                Notificaciones del panel en navegador/PWA.
              </p>
            </div>
          </div>
          <Estado
            activo={vapidConfigurado}
            texto={vapidConfigurado ? "Configurado" : "Sin configurar"}
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Clave pública
            </span>
            <input
              name="vapidPublicKey"
              defaultValue={vapidPublicKey ?? ""}
              maxLength={300}
              placeholder="BJ..."
              className={`mt-1.5 font-mono text-[11px] ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Clave privada
            </span>
            <input
              name="vapidPrivateKey"
              type="password"
              autoComplete="off"
              placeholder={
                vapidPrivateKeyMask
                  ? `Guardada: ${vapidPrivateKeyMask}`
                  : "Pega la clave privada VAPID"
              }
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Subject
            </span>
            <input
              name="vapidSubject"
              defaultValue={vapidSubject}
              maxLength={200}
              placeholder="mailto:contacto@tudominio.mx"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={generarClaves}
            disabled={generando}
            className="inline-flex items-center gap-1.5 rounded-full border border-marino/10 bg-white px-3 py-2 text-[10px] font-extrabold text-marino transition hover:bg-cielo-100 disabled:opacity-60"
          >
            {generando ? (
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="size-3" aria-hidden="true" />
            )}
            Generar claves nuevas
          </button>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800">
            <Sparkles className="size-3" aria-hidden="true" />
            Al generarlas se borran las suscripciones actuales.
          </span>
        </div>

        {vapidConfigurado && (
          <label className="mt-3 flex items-center gap-2 text-[11px] font-bold text-rojo-700">
            <input
              type="checkbox"
              name="borrarVapid"
              className="size-4 rounded border-marino/20"
            />
            Borrar claves VAPID guardadas
          </label>
        )}

        {vapidMensaje && (
          <p className="mt-3 rounded-xl bg-cielo-100 px-3 py-2 text-[10px] font-bold text-marino">
            {vapidMensaje}
          </p>
        )}

        <p className="mt-3 rounded-xl bg-arena px-3 py-2 text-[10px] font-semibold text-marino/60">
          Si cambias las claves, cada integrante del equipo debe entrar al panel
          y pulsar <strong>Activar avisos</strong> otra vez.
        </p>
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Flame className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">Firebase / FCM</h2>
              <p className="text-xs font-semibold text-marino/60">
                Configuración para notificaciones nativas del APK Android.
              </p>
            </div>
          </div>
          <Estado
            activo={Boolean(googleServicesCargado && firebaseServiceAccountEmail)}
            texto={
              googleServicesCargado && firebaseServiceAccountEmail
                ? "Configurado"
                : "Pendiente"
            }
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Project ID
            </span>
            <input
              name="firebaseProjectId"
              defaultValue={firebaseProjectId ?? ""}
              placeholder="vetsoft-app"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              API key
            </span>
            <input
              name="firebaseApiKey"
              type="password"
              autoComplete="off"
              placeholder={
                firebaseApiKeyMask
                  ? `Guardada: ${firebaseApiKeyMask}`
                  : "AIza..."
              }
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Sender ID
            </span>
            <input
              name="firebaseSenderId"
              defaultValue={firebaseSenderId ?? ""}
              placeholder="1234567890"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <div className="rounded-xl bg-arena p-3">
            <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/60 uppercase">
              Cuenta de servicio
            </p>
            <p className="mt-1 text-[11px] font-bold text-marino/70">
              {firebaseServiceAccountEmail
                ? firebaseServiceAccountEmail
                : "Sin cargar"}
            </p>
            <p className="text-[10px] font-semibold text-marino/50">
              Sirve para que el servidor envíe push por FCM.
            </p>
          </div>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Subir cuenta de servicio (JSON)
            </span>
            <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-dashed border-marino/20 bg-arena px-3 py-3">
              <KeyRound className="size-4 shrink-0 text-marino/60" aria-hidden="true" />
              <input
                type="file"
                name="firebaseServiceAccount"
                accept="application/json,.json"
                className="w-full text-xs font-semibold file:mr-3 file:rounded-full file:border-0 file:bg-marino file:px-3 file:py-1.5 file:text-[10px] file:font-extrabold file:text-white"
              />
            </span>
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              Firebase Console → Configuración → Cuentas de servicio → Generar
              nueva clave privada. Se guarda cifrada.
            </span>
          </label>

          {firebaseServiceAccountEmail && (
            <label className="flex items-center gap-2 text-[11px] font-bold text-rojo-700 sm:col-span-2">
              <input
                type="checkbox"
                name="borrarServiceAccount"
                className="size-4 rounded border-marino/20"
              />
              Borrar la cuenta de servicio guardada
            </label>
          )}

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Subir google-services.json
            </span>
            <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-dashed border-marino/20 bg-arena px-3 py-3">
              <FileJson className="size-4 shrink-0 text-marino/60" aria-hidden="true" />
              <input
                type="file"
                name="googleServices"
                accept="application/json,.json"
                className="w-full text-xs font-semibold file:mr-3 file:rounded-full file:border-0 file:bg-marino file:px-3 file:py-1.5 file:text-[10px] file:font-extrabold file:text-white"
              />
            </span>
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              Debe ser del paquete <code className="font-mono">mx.vetsoft.app</code>.
              Se guarda y se escribe en <code className="font-mono">android/app/google-services.json</code>.
            </span>
          </label>

          {googleServicesCargado && (
            <div className="sm:col-span-2">
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-800">
                google-services.json cargado
                {googleServicesProjectId
                  ? ` · Proyecto ${googleServicesProjectId}`
                  : ""}
                {googleServicesPackage
                  ? ` · Paquete ${googleServicesPackage}`
                  : ""}
              </p>
              <label className="mt-2 flex items-center gap-2 text-[11px] font-bold text-rojo-700">
                <input
                  type="checkbox"
                  name="borrarGoogleServices"
                  className="size-4 rounded border-marino/20"
                />
                Borrar google-services.json
              </label>
            </div>
          )}
        </div>

        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[10px] font-semibold text-amber-900">
          Después de cargar o cambiar <code className="font-mono">google-services.json</code>,
          vuelve a compilar el APK para que el teléfono reciba notificaciones
          nativas.
        </p>
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cielo-100 text-marino">
              <Cloud className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">Cloudflare R2</h2>
              <p className="text-xs font-semibold text-marino/60">
                Almacenamiento de logos, comprobantes, firmas y fotos.
              </p>
            </div>
          </div>
          <Estado
            activo={r2Configurado}
            texto={r2Configurado ? "Configurado" : "Almacenamiento local"}
          />
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs font-bold text-marino/70">
          <input
            type="checkbox"
            name="r2Activo"
            defaultChecked={r2Activo}
            className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
          />
          Usar Cloudflare R2 para archivos nuevos
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Account ID
            </span>
            <input
              name="r2AccountId"
              defaultValue={r2AccountId ?? ""}
              placeholder="Cuenta de Cloudflare"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Bucket
            </span>
            <input
              name="r2Bucket"
              defaultValue={r2Bucket ?? ""}
              placeholder="vetsoft-imagenes"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Access Key ID
            </span>
            <input
              name="r2AccessKeyId"
              type="password"
              autoComplete="off"
              placeholder={
                r2AccessKeyMask
                  ? `Guardada: ${r2AccessKeyMask}`
                  : "Access Key ID del token R2"
              }
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Secret Access Key
            </span>
            <input
              name="r2SecretAccessKey"
              type="password"
              autoComplete="off"
              placeholder={
                r2SecretMask
                  ? `Guardada: ${r2SecretMask}`
                  : "Secret Access Key del token R2"
              }
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              URL pública del bucket
            </span>
            <input
              name="r2PublicBaseUrl"
              defaultValue={r2PublicBaseUrl ?? ""}
              placeholder="https://pub-xxxxxxxx.r2.dev"
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              Activa el acceso público en R2 o usa un dominio propio. Aquí se
              construyen las URLs de las imágenes.
            </span>
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Endpoint personalizado (opcional)
            </span>
            <input
              name="r2Endpoint"
              defaultValue={r2Endpoint ?? ""}
              placeholder="https://<account>.r2.cloudflarestorage.com"
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              Solo si usas un endpoint distinto al de Cloudflare.
            </span>
          </label>
        </div>

        {(r2Configurado ||
          r2AccountId ||
          r2Bucket ||
          r2AccessKeyMask) && (
          <label className="mt-3 flex items-center gap-2 text-[11px] font-bold text-rojo-700">
            <input
              type="checkbox"
              name="borrarR2"
              className="size-4 rounded border-marino/20"
            />
            Borrar configuración de R2 y volver a almacenamiento local
          </label>
        )}

        <p className="mt-3 rounded-xl bg-arena px-3 py-2 text-[10px] font-semibold text-marino/60">
          Recomendado: un bucket por proyecto y un token limitado a ese bucket.
          Los archivos existentes en <code className="font-mono">public/uploads</code>{" "}
          siguen funcionando; los nuevos se suben a R2. El bucket debe tener una
          URL pública para mostrar las imágenes.
        </p>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-6 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          Guardar integraciones
        </button>
      </div>
    </form>
  );
}
