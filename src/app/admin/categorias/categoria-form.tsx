"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Save } from "lucide-react";
import {
  guardarCategoria,
  type CategoriaFormState,
} from "./actions";

type CategoriaEditable = {
  id: number;
  nombre: string;
  slug: string;
  descripcion: string | null;
  orden: number;
  activo: boolean;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function CategoriaForm({
  categoria,
}: {
  categoria?: CategoriaEditable;
}) {
  const [state, formAction, pending] = useActionState<
    CategoriaFormState,
    FormData
  >(guardarCategoria, {});

  return (
    <form action={formAction} className="space-y-5">
      {categoria && <input type="hidden" name="id" value={categoria.id} />}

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
        <h2 className="text-base font-extrabold">Datos de la categoría</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Nombre *
            </span>
            <input
              name="nombre"
              required
              maxLength={120}
              defaultValue={categoria?.nombre}
              placeholder="Ej. Alimentos"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">Slug</span>
            <input
              name="slug"
              maxLength={140}
              defaultValue={categoria?.slug}
              placeholder="alimentos"
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/60">
              Identificador para la URL de la tienda. Si lo dejas vacío se
              genera con el nombre.
            </span>
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Orden
            </span>
            <input
              name="orden"
              type="number"
              min="0"
              max="9999"
              step="1"
              defaultValue={categoria?.orden ?? 0}
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/60">
              Menor número aparece primero en la tienda y en los selectores.
            </span>
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-extrabold text-marino/70">
              Descripción
            </span>
            <textarea
              name="descripcion"
              rows={2}
              maxLength={2000}
              defaultValue={categoria?.descripcion ?? ""}
              placeholder="Descripción opcional de la categoría"
              className={`mt-1.5 resize-none ${inputClass}`}
            />
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-2 text-sm font-bold text-marino/70">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="activo"
              defaultChecked={categoria?.activo ?? true}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Categoría activa (visible en la tienda y al crear productos)
          </label>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/admin/categorias"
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
          Guardar categoría
        </button>
      </div>
    </form>
  );
}
