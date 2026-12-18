"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Save } from "lucide-react";
import {
  guardarServicio,
  type ServicioFormState,
} from "./actions";

const TAMANOS = [
  { value: "CHICO", label: "Chico" },
  { value: "MEDIANO", label: "Mediano" },
  { value: "GRANDE", label: "Grande" },
  { value: "GIGANTE", label: "Gigante" },
] as const;

type ServicioEditable = {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  categoria: string;
  precioBase: number;
  duracionMinutos: number;
  especies: string[];
  requiereCita: boolean;
  activo: boolean;
  precios: {
    tamano: string;
    precio: number;
    duracionMinutos: number;
  }[];
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function ServicioForm({
  servicio,
}: {
  servicio?: ServicioEditable;
}) {
  const [state, formAction, pending] = useActionState<
    ServicioFormState,
    FormData
  >(guardarServicio, {});

  function precio(tamano: string) {
    return (
      servicio?.precios.find((item) => item.tamano === tamano)?.precio ?? 0
    );
  }

  function duracion(tamano: string) {
    return (
      servicio?.precios.find((item) => item.tamano === tamano)
        ?.duracionMinutos ?? 60
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      {servicio && <input type="hidden" name="id" value={servicio.id} />}

      {state.error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rojo/15 bg-rojo-50 px-4 py-3 text-sm font-bold text-rojo-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold">Datos del servicio</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Nombre *
            </span>
            <input
              name="nombre"
              required
              maxLength={120}
              defaultValue={servicio?.nombre}
              placeholder="Ej. Baño y corte completo"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">Slug</span>
            <input
              name="slug"
              maxLength={140}
              defaultValue={servicio?.slug}
              placeholder="bano-corte-completo"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Categoría
            </span>
            <select
              name="categoria"
              defaultValue={servicio?.categoria ?? "GROOMING"}
              className={`mt-1.5 ${inputClass}`}
            >
              <option value="GROOMING">Grooming</option>
              <option value="ESTETICA">Estética</option>
              <option value="EXTRA">Extra</option>
              <option value="PAQUETE">Paquete</option>
              <option value="OTRO">Otro</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Precio base
            </span>
            <input
              name="precioBase"
              type="number"
              min="0"
              step="0.01"
              required
              defaultValue={servicio?.precioBase ?? 0}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Duración base (min)
            </span>
            <input
              name="duracionMinutos"
              type="number"
              min="15"
              max="480"
              step="5"
              required
              defaultValue={servicio?.duracionMinutos ?? 60}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Descripción
            </span>
            <textarea
              name="descripcion"
              rows={2}
              maxLength={2000}
              defaultValue={servicio?.descripcion ?? ""}
              className={`mt-1.5 resize-none ${inputClass}`}
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-sm font-bold text-marino/70">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="especie_PERRO"
              defaultChecked={
                servicio ? servicio.especies.includes("PERRO") : true
              }
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Perro
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="especie_GATO"
              defaultChecked={servicio?.especies.includes("GATO") ?? false}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Gato
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="especie_OTRO"
              defaultChecked={servicio?.especies.includes("OTRO") ?? false}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Otro
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-2 text-sm font-bold text-marino/70">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="requiereCita"
              defaultChecked={servicio?.requiereCita ?? true}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Requiere cita / agenda
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="activo"
              defaultChecked={servicio?.activo ?? true}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Servicio activo
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-extrabold">Precios por tamaño</h2>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            Estos precios se usan en el portal, la agenda y el POS.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {TAMANOS.map(({ value, label }) => (
            <div
              key={value}
              className="grid gap-3 rounded-xl bg-arena p-3 sm:grid-cols-[120px_1fr_1fr] sm:items-center"
            >
              <p className="text-sm font-extrabold">{label}</p>
              <label className="block">
                <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                  Precio
                </span>
                <input
                  name={`precio_${value}`}
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  defaultValue={precio(value)}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                  Duración (min)
                </span>
                <input
                  name={`duracion_${value}`}
                  type="number"
                  min="5"
                  max="480"
                  step="5"
                  required
                  defaultValue={duracion(value)}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/admin/servicios"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-5 py-3 text-sm font-extrabold text-marino transition hover:bg-arena"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Cancelar
        </Link>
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
          Guardar servicio
        </button>
      </div>
    </form>
  );
}
