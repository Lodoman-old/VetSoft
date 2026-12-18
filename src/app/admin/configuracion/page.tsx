import type { Metadata } from "next";
import { LifeBuoy } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getIntegraciones } from "@/lib/integraciones";
import { prisma } from "@/lib/prisma";
import { enmascararSecreto } from "@/lib/secrets";
import { ConfiguracionForm } from "./configuracion-form";
import { CuentasForm } from "./cuentas-form";
import { IntegracionesForm } from "./integraciones-form";
import { SoporteForm } from "./soporte-form";

export const metadata: Metadata = { title: "Configuración" };

export default async function ConfiguracionPage() {
  await requireRole(["ADMIN"]);

  const [configuracion, integraciones] = await Promise.all([
    prisma.configuracionNegocio.findUnique({
      where: { id: 1 },
    }),
    getIntegraciones(),
  ]);

  const cuentas = await prisma.cuentaTransferencia.findMany({
    where: { activo: true },
    orderBy: { orden: "asc" },
    take: 2,
  });

  if (!configuracion) {
    return (
      <div className="rounded-2xl border border-marino/8 bg-white p-6">
        <p className="text-sm font-extrabold">Falta la configuración base</p>
        <p className="mt-1 text-xs font-semibold text-marino/65">
          Ejecuta `npm run db:seed` para crear el registro del negocio.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Identidad y contacto
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Configuración
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          Estos datos alimentan el portal, los tickets, la PWA y los mensajes de
          WhatsApp.
        </p>
      </div>

      <ConfiguracionForm
        configuracion={{
          nombreComercial: configuracion.nombreComercial,
          eslogan: configuracion.eslogan,
          razonSocial: configuracion.razonSocial,
          rfc: configuracion.rfc,
          telefonoWhatsapp: configuracion.telefonoWhatsapp,
          telefono: configuracion.telefono,
          email: configuracion.email,
          direccion: configuracion.direccion,
          colonia: configuracion.colonia,
          ciudad: configuracion.ciudad,
          estado: configuracion.estado,
          codigoPostal: configuracion.codigoPostal,
          logoUrl: configuracion.logoUrl,
          leyendaTicket: configuracion.leyendaTicket,
        }}
      />

      <div className="pt-2">
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Ayuda
        </p>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight">
          Soporte
        </h2>
        <p className="mt-1 text-sm font-semibold text-marino/60">
          Datos de contacto que verá el equipo cuando necesite apoyo.
        </p>
      </div>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo-100 text-marino">
            <LifeBuoy className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-extrabold">Contacto de soporte</h2>
            <p className="mt-1 text-xs leading-5 font-semibold text-marino/60">
              Se muestra en el panel, en los manuales y en la página de ayuda
              para clientes. Si lo dejas vacío, se usan el WhatsApp y el correo
              del negocio.
            </p>
          </div>
        </div>

        <div className="mt-4">
          <SoporteForm
            soporte={{
              nombre: configuracion.soporteNombre,
              whatsapp: configuracion.soporteWhatsapp,
              email: configuracion.soporteEmail,
              horario: configuracion.soporteHorario,
            }}
          />
        </div>
      </section>

      <div className="pt-2">
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Integraciones
        </p>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight">
          APIs y notificaciones
        </h2>
        <p className="mt-1 text-sm font-semibold text-marino/60">
          Credenciales de APICEP, Firebase y Cloudflare R2. Los secretos se
          guardan cifrados y no se muestran completos.
        </p>
      </div>

      <IntegracionesForm
        apicepConfigurado={integraciones.apicepConfigurado}
        apicepKeyMask={enmascararSecreto(integraciones.apicepApiKey)}
        apicepBaseUrl={integraciones.apicepBaseUrl}
        vapidConfigurado={integraciones.vapidConfigurado}
        vapidPublicKey={integraciones.vapidPublicKey}
        vapidPrivateKeyMask={enmascararSecreto(
          integraciones.vapidPrivateKey,
        )}
        vapidSubject={integraciones.vapidSubject}
        firebaseProjectId={integraciones.firebaseProjectId}
        firebaseApiKeyMask={enmascararSecreto(integraciones.firebaseApiKey)}
        firebaseSenderId={integraciones.firebaseSenderId}
        firebaseServiceAccountEmail={integraciones.firebaseServiceAccountEmail}
        googleServicesCargado={Boolean(integraciones.googleServicesJson)}
        googleServicesProjectId={integraciones.googleServicesProjectId}
        googleServicesPackage={integraciones.googleServicesPackage}
        r2Configurado={integraciones.r2Configurado}
        r2Activo={integraciones.r2Activo}
        r2AccountId={integraciones.r2AccountId}
        r2AccessKeyMask={enmascararSecreto(integraciones.r2AccessKeyId)}
        r2SecretMask={enmascararSecreto(integraciones.r2SecretAccessKey)}
        r2Bucket={integraciones.r2Bucket}
        r2PublicBaseUrl={integraciones.r2PublicBaseUrl}
        r2Endpoint={integraciones.r2Endpoint}
      />

      <CuentasForm
        cuentas={cuentas.map((cuenta) => ({
          id: cuenta.id,
          banco: cuenta.banco,
          titular: cuenta.titular,
          clabe: cuenta.clabe,
          alias: cuenta.alias,
          activo: cuenta.activo,
        }))}
      />
    </div>
  );
}
