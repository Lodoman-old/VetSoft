"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Landmark, Loader2, Save } from "lucide-react";
import { BANCOS } from "@/lib/bancos";
import { guardarCuentas, type CuentasState } from "./cuentas-actions";

type Cuenta = {
  id: number;
  banco: string;
  titular: string;
  clabe: string;
  alias: string | null;
  activo: boolean;
};

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function CuentasForm({
  cuentas,
}: {
  cuentas: Cuenta[];
}) {
  const [state, formAction, pending] = useActionState<CuentasState, FormData>(
    guardarCuentas,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="rounded-2xl border border-marino/8 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo text-marino">
            <Landmark className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-extrabold">
              Cuentas para transferencia
            </h2>
            <p className="mt-1 text-xs leading-5 font-semibold text-marino/60">
              Configura hasta dos cuentas. Al cliente se le mostrará una cuenta
              de un banco distinto al suyo cuando sea posible, para facilitar la
              validación SPEI.
            </p>
          </div>
        </div>

        {state.error && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {state.success}
          </p>
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {[0, 1].map((indice) => {
            const cuenta = cuentas[indice];

            return (
              <div
                key={indice}
                className="rounded-2xl border border-marino/8 bg-arena/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold">Cuenta {indice + 1}</p>
                  <label className="flex items-center gap-1.5 text-[10px] font-bold text-marino/60">
                    <input
                      type="checkbox"
                      name={`activo_${indice}`}
                      defaultChecked={cuenta?.activo ?? true}
                      className="size-3.5 rounded border-marino/20 text-rojo focus:ring-rojo"
                    />
                    Activa
                  </label>
                </div>

                {cuenta && (
                  <input type="hidden" name={`id_${indice}`} value={cuenta.id} />
                )}

                <div className="mt-3 space-y-3">
                  <label className="block">
                    <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                      Banco
                    </span>
                    <select
                      name={`banco_${indice}`}
                      defaultValue={cuenta?.banco ?? ""}
                      className={`mt-1 ${inputClass}`}
                    >
                      <option value="">Selecciona banco...</option>
                      {BANCOS.map((banco) => (
                        <option key={banco.value} value={banco.value}>
                          {banco.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                      Titular
                    </span>
                    <input
                      name={`titular_${indice}`}
                      maxLength={160}
                      defaultValue={cuenta?.titular ?? ""}
                      placeholder="Nombre o razón social"
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>

                  <label className="block">
                    <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                      CLABE
                    </span>
                    <input
                      name={`clabe_${indice}`}
                      inputMode="numeric"
                      maxLength={18}
                      defaultValue={cuenta?.clabe ?? ""}
                      placeholder="18 dígitos"
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>

                  <label className="block">
                    <span className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                      Alias
                    </span>
                    <input
                      name={`alias_${indice}`}
                      maxLength={80}
                      defaultValue={cuenta?.alias ?? ""}
                      placeholder="Ej. Cuenta principal"
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-full bg-marino px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            Guardar cuentas
          </button>
        </div>
      </div>
    </form>
  );
}
