"use client";

import { useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";

export function BotonEliminar({
  id,
  nombre,
  action,
  label = "Eliminar",
  mensaje,
}: {
  id: string;
  nombre: string;
  action: (formData: FormData) => Promise<void>;
  label?: string;
  mensaje?: string;
}) {
  const [pending, startTransition] = useTransition();

  function eliminar() {
    const confirmado = window.confirm(
      mensaje ??
        `¿Eliminar "${nombre}"?\n\nDejará de aparecer en la tienda/agenda. El historial se conserva.`,
    );

    if (!confirmado) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.set("id", id);
      await action(formData);
    });
  }

  return (
    <button
      type="button"
      onClick={eliminar}
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-full border border-rojo/15 px-3 py-1.5 text-[11px] font-extrabold text-rojo-700 transition hover:bg-rojo-50 disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
      ) : (
        <Trash2 className="size-3" aria-hidden="true" />
      )}
      {label}
    </button>
  );
}
