"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImageUp,
  Loader2,
  Save,
} from "lucide-react";
import {
  guardarConfiguracion,
  type ConfiguracionState,
} from "./actions";

type Configuracion = {
  nombreComercial: string;
  eslogan: string | null;
  razonSocial: string | null;
  rfc: string | null;
  telefonoWhatsapp: string;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  colonia: string | null;
  ciudad: string | null;
  estado: string | null;
  codigoPostal: string | null;
  logoUrl: string | null;
  leyendaTicket: string | null;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ConfiguracionForm({
  configuracion,
}: {
  configuracion: Configuracion;
}) {
  const [state, formAction, pending] = useActionState<
    ConfiguracionState,
    FormData
  >(guardarConfiguracion, {});
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  function cambiarLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const archivo = event.target.files?.[0];
    setLogoPreview(archivo ? URL.createObjectURL(archivo) : null);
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
        <h2 className="text-base font-extrabold">Identidad</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Nombre comercial *
            </span>
            <input
              name="nombreComercial"
              required
              maxLength={120}
              defaultValue={configuracion.nombreComercial}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Eslogan
            </span>
            <input
              name="eslogan"
              maxLength={160}
              defaultValue={configuracion.eslogan ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Razón social
            </span>
            <input
              name="razonSocial"
              maxLength={180}
              defaultValue={configuracion.razonSocial ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">RFC</span>
            <input
              name="rfc"
              maxLength={13}
              defaultValue={configuracion.rfc ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <div className="rounded-xl bg-arena p-3">
            <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
              Logo actual
            </p>
            <div className="mt-2 flex h-14 items-center">
              {logoPreview || configuracion.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoPreview ?? configuracion.logoUrl ?? ""}
                  alt="Logo del negocio"
                  className="max-h-14 w-auto max-w-40 object-contain"
                />
              ) : (
                <span className="text-xs font-semibold text-marino/65">
                  Sin logo cargado
                </span>
              )}
            </div>
          </div>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Subir logo
            </span>
            <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-dashed border-marino/20 bg-arena px-3 py-3">
              <ImageUp className="size-4 text-marino/65" aria-hidden="true" />
              <input
                type="file"
                name="logo"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={cambiarLogo}
                className="w-full text-xs font-semibold file:mr-3 file:rounded-full file:border-0 file:bg-marino file:px-3 file:py-1.5 file:text-[10px] file:font-extrabold file:text-white"
              />
            </span>
            <span className="mt-1 block text-[10px] font-semibold text-marino/65">
              PNG, JPG, WebP o SVG · máximo 2 MB. El sistema lo ajusta a 512 px
              para que se vea bien en el header, el panel y el ticket.
            </span>
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              URL del logo
            </span>
            <input
              name="logoUrl"
              maxLength={500}
              defaultValue={configuracion.logoUrl ?? ""}
              placeholder="/uploads/logo.png o https://..."
              className={`mt-1.5 ${inputClass}`}
            />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold">Contacto</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              WhatsApp *
            </span>
            <input
              name="telefonoWhatsapp"
              required
              maxLength={30}
              defaultValue={configuracion.telefonoWhatsapp}
              placeholder="+5215512345678"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Teléfono
            </span>
            <input
              name="telefono"
              maxLength={30}
              defaultValue={configuracion.telefono ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Correo
            </span>
            <input
              name="email"
              type="email"
              maxLength={160}
              defaultValue={configuracion.email ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Dirección
            </span>
            <input
              name="direccion"
              maxLength={250}
              defaultValue={configuracion.direccion ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Colonia
            </span>
            <input
              name="colonia"
              maxLength={120}
              defaultValue={configuracion.colonia ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Ciudad
            </span>
            <input
              name="ciudad"
              maxLength={120}
              defaultValue={configuracion.ciudad ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Estado
            </span>
            <input
              name="estado"
              maxLength={120}
              defaultValue={configuracion.estado ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Código postal
            </span>
            <input
              name="codigoPostal"
              maxLength={10}
              defaultValue={configuracion.codigoPostal ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Leyenda del ticket
            </span>
            <textarea
              name="leyendaTicket"
              rows={2}
              maxLength={2000}
              defaultValue={configuracion.leyendaTicket ?? ""}
              className={`mt-1.5 resize-none ${inputClass}`}
            />
          </label>
        </div>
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
          Guardar configuración
        </button>
      </div>
    </form>
  );
}
