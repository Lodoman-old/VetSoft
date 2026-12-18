"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, PawPrint, Save } from "lucide-react";
import { guardarMascota, type MascotaState } from "./actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

type Mascota = {
  id: string;
  nombre: string;
  especie: "PERRO" | "GATO" | "OTRO";
  tamano: "CHICO" | "MEDIANO" | "GRANDE" | "GIGANTE";
  raza: string | null;
  sexo: "MACHO" | "HEMBRA" | null;
  pesoKg: number | null;
  alergias: string | null;
  condicionesMedicas: string | null;
  notasGrooming: string | null;
  agresivo: boolean;
};

export function MascotaForm({
  clienteId,
  mascota,
  compacto = false,
}: {
  clienteId: string;
  mascota?: Mascota;
  compacto?: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    MascotaState,
    FormData
  >(guardarMascota, {});

  return (
    <form
      action={formAction}
      className={
        compacto
          ? "rounded-xl border border-marino/8 bg-arena/50 p-3"
          : "rounded-2xl border border-marino/8 bg-white p-5 shadow-sm"
      }
    >
      <input type="hidden" name="clienteId" value={clienteId} />
      {mascota && <input type="hidden" name="id" value={mascota.id} />}

      {state.error && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.success}
        </p>
      )}

      {!compacto && (
        <div className="flex items-center gap-2">
          <PawPrint className="size-4 text-rojo" aria-hidden="true" />
          <h2 className="text-base font-extrabold">Nueva mascota</h2>
        </div>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Nombre *
          </span>
          <input
            name="nombre"
            required
            maxLength={120}
            defaultValue={mascota?.nombre ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Especie
          </span>
          <select
            name="especie"
            defaultValue={mascota?.especie ?? "PERRO"}
            className={`mt-1.5 ${inputClass}`}
          >
            <option value="PERRO">Perro</option>
            <option value="GATO">Gato</option>
            <option value="OTRO">Otro</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Tamaño
          </span>
          <select
            name="tamano"
            defaultValue={mascota?.tamano ?? "MEDIANO"}
            className={`mt-1.5 ${inputClass}`}
          >
            <option value="CHICO">Chico</option>
            <option value="MEDIANO">Mediano</option>
            <option value="GRANDE">Grande</option>
            <option value="GIGANTE">Gigante</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">Raza</span>
          <input
            name="raza"
            maxLength={120}
            defaultValue={mascota?.raza ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">Sexo</span>
          <select
            name="sexo"
            defaultValue={mascota?.sexo ?? ""}
            className={`mt-1.5 ${inputClass}`}
          >
            <option value="">Sin especificar</option>
            <option value="MACHO">Macho</option>
            <option value="HEMBRA">Hembra</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-extrabold text-marino/70">
            Peso (kg)
          </span>
          <input
            name="pesoKg"
            type="number"
            min="0"
            step="0.01"
            defaultValue={mascota?.pesoKg ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-extrabold text-marino/70">
            Alergias
          </span>
          <input
            name="alergias"
            maxLength={1000}
            defaultValue={mascota?.alergias ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-extrabold text-marino/70">
            Condiciones médicas
          </span>
          <input
            name="condicionesMedicas"
            maxLength={1000}
            defaultValue={mascota?.condicionesMedicas ?? ""}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-extrabold text-marino/70">
            Notas de grooming
          </span>
          <textarea
            name="notasGrooming"
            rows={2}
            maxLength={1000}
            defaultValue={mascota?.notasGrooming ?? ""}
            className={`mt-1.5 resize-none ${inputClass}`}
          />
        </label>

        <label className="flex items-center gap-2 text-xs font-bold text-rojo-700 sm:col-span-2">
          <input
            type="checkbox"
            name="agresivo"
            defaultChecked={mascota?.agresivo ?? false}
            className="size-4 rounded border-marino/20"
          />
          Mascota reactiva / requiere manejo especial
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-3 inline-flex items-center gap-2 rounded-full bg-marino px-4 py-2 text-xs font-extrabold text-white transition hover:bg-marino-800 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="size-3.5" aria-hidden="true" />
        )}
        {mascota ? "Guardar mascota" : "Agregar mascota"}
      </button>
    </form>
  );
}
