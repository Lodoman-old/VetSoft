import Link from "next/link";
import {
  MANUAL_ROL_DESCRIPCION,
  MANUAL_ROL_LABEL,
  type ManualRol,
} from "@/lib/manuales";

export function ManualTabs({
  manuales,
  seleccionado,
  basePath,
}: {
  manuales: ManualRol[];
  seleccionado: ManualRol;
  basePath: string;
}) {
  if (manuales.length <= 1) return null;

  return (
    <div
      className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="Manuales disponibles"
    >
      {manuales.map((id) => {
        const activo = id === seleccionado;

        return (
          <Link
            key={id}
            href={`${basePath}?manual=${id}`}
            aria-current={activo ? "page" : undefined}
            className={`rounded-2xl border px-3.5 py-3 transition ${
              activo
                ? "border-marino bg-marino text-white shadow-card"
                : "border-marino/10 bg-white text-marino hover:border-marino/25 hover:bg-arena"
            }`}
          >
            <span
              className={`block text-xs font-extrabold ${
                activo ? "text-white" : "text-marino"
              }`}
            >
              {MANUAL_ROL_LABEL[id]}
            </span>
            <span
              className={`mt-0.5 block text-[10px] leading-snug font-semibold ${
                activo ? "text-cielo/75" : "text-marino/55"
              }`}
            >
              {MANUAL_ROL_DESCRIPCION[id]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
