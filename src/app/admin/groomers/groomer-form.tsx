"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Save } from "lucide-react";
import { guardarGroomer, type GroomerFormState } from "./actions";

const DIAS = [
  { value: 0, label: "Domingo" },
  { value: 1, label: "Lunes" },
  { value: 2, label: "Martes" },
  { value: 3, label: "Miércoles" },
  { value: 4, label: "Jueves" },
  { value: 5, label: "Viernes" },
  { value: 6, label: "Sábado" },
];

type Horario = {
  diaSemana: number;
  abre: string;
  cierra: string;
  cerrado: boolean;
  comidaInicio: string | null;
  comidaFin: string | null;
};

type GroomerEditable = {
  id: string;
  nombre: string;
  username: string;
  email: string | null;
  telefono: string | null;
  comision: number;
  citasMaximasDia: number;
  activo: boolean;
  horarios: Horario[];
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function GroomerForm({ groomer }: { groomer?: GroomerEditable }) {
  const [state, formAction, pending] = useActionState<
    GroomerFormState,
    FormData
  >(guardarGroomer, {});

  function horario(dia: number): Horario {
    return (
      groomer?.horarios.find((item) => item.diaSemana === dia) ?? {
        diaSemana: dia,
        abre: "09:00",
        cierra: "19:00",
        cerrado: dia === 0,
        comidaInicio: null,
        comidaFin: null,
      }
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      {groomer && <input type="hidden" name="id" value={groomer.id} />}

      {state.error && (
        <p className="flex items-start gap-2 rounded-2xl border border-rojo/15 bg-rojo-50 px-4 py-3 text-sm font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold">Datos del groomer</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Nombre *
            </span>
            <input
              name="nombre"
              required
              maxLength={120}
              defaultValue={groomer?.nombre}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Usuario del sistema *
            </span>
            <input
              name="username"
              required
              minLength={3}
              maxLength={40}
              defaultValue={groomer?.username}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder="Ej. ana"
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              Letras minúsculas, números, punto, guion o guion bajo. Podrá
              entrar con este usuario o con su correo.
            </span>
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Correo (opcional)
            </span>
            <input
              name="email"
              type="email"
              maxLength={160}
              defaultValue={groomer?.email ?? ""}
              placeholder="Opcional"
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
              defaultValue={groomer?.telefono ?? ""}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Contraseña {groomer ? "(opcional)" : "*"}
            </span>
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={100}
              required={!groomer}
              placeholder={
                groomer
                  ? "Dejar en blanco para conservar"
                  : "Mínimo 8, con letra y número"
              }
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              Mínimo 8 caracteres, con al menos una letra y un número.
            </span>
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Comisión %
            </span>
            <input
              name="comision"
              type="number"
              min="0"
              max="100"
              step="0.01"
              defaultValue={groomer?.comision ?? 0}
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-marino/70">
              Máximo de citas por día
            </span>
            <input
              name="citasMaximasDia"
              type="number"
              min="0"
              max="100"
              step="1"
              defaultValue={groomer?.citasMaximasDia ?? 0}
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1 block text-[10px] font-semibold text-marino/50">
              0 = sin límite. Aplica al agendar, reagendar y asignar citas.
            </span>
          </label>

          <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold text-marino/70">
            <input
              type="checkbox"
              name="activo"
              defaultChecked={groomer?.activo ?? true}
              className="size-4 rounded border-marino/20 text-rojo focus:ring-rojo"
            />
            Groomer activo
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-extrabold">Horario semanal</h2>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            La agenda pública solo ofrecerá horarios dentro de esta
            disponibilidad. Si capturas comida, no se agendarán citas que se
            crucen con ese horario.
          </p>
        </div>

        <div className="mt-4 space-y-2">
          {DIAS.map((dia) => {
            const actual = horario(dia.value);

            return (
              <div
                key={dia.value}
                className="grid gap-2 rounded-xl bg-arena p-3 sm:grid-cols-[110px_1fr_1fr_1fr_1fr_80px] sm:items-center"
              >
                <p className="text-xs font-extrabold">{dia.label}</p>

                <label className="block">
                  <span className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                    Abre
                  </span>
                  <input
                    type="time"
                    name={`abre_${dia.value}`}
                    defaultValue={actual.abre}
                    className={`mt-1 ${inputClass}`}
                  />
                </label>

                <label className="block">
                  <span className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                    Cierra
                  </span>
                  <input
                    type="time"
                    name={`cierra_${dia.value}`}
                    defaultValue={actual.cierra}
                    className={`mt-1 ${inputClass}`}
                  />
                </label>

                <label className="block">
                  <span className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                    Comida desde
                  </span>
                  <input
                    type="time"
                    name={`comidaInicio_${dia.value}`}
                    defaultValue={actual.comidaInicio ?? ""}
                    className={`mt-1 ${inputClass}`}
                  />
                </label>

                <label className="block">
                  <span className="text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                    Comida hasta
                  </span>
                  <input
                    type="time"
                    name={`comidaFin_${dia.value}`}
                    defaultValue={actual.comidaFin ?? ""}
                    className={`mt-1 ${inputClass}`}
                  />
                </label>

                <label className="flex items-center gap-2 text-[10px] font-bold text-marino/60">
                  <input
                    type="checkbox"
                    name={`cerrado_${dia.value}`}
                    defaultChecked={actual.cerrado}
                    className="size-3.5 rounded border-marino/20 text-rojo focus:ring-rojo"
                  />
                  Cerrado
                </label>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/admin/groomers"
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
          Guardar groomer
        </button>
      </div>
    </form>
  );
}
