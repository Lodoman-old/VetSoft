"use client";

import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eraser,
  Loader2,
  PenLine,
} from "lucide-react";
import {
  registrarCheckin,
  type CheckinState,
} from "./checkin-actions";

const inputClass =
  "w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/60 focus:border-rojo focus:ring-2 focus:ring-rojo/15";

export function CheckinForm({
  citaId,
  tipo,
  nombreInicial,
}: {
  citaId: string;
  tipo: "recepcion" | "entrega";
  nombreInicial?: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    CheckinState,
    FormData
  >(registrarCheckin, {});
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const firmaRef = useRef<HTMLInputElement>(null);
  const dibujandoRef = useRef(false);
  const hayTintaRef = useRef(false);
  const [hayTinta, setHayTinta] = useState(false);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  const esRecepcion = tipo === "recepcion";
  const etiqueta = esRecepcion ? "check-in" : "check-out";

  useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function ajustar() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const ancho = Math.max(1, Math.round(rect.width * dpr));
      const alto = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width === ancho && canvas.height === alto) return;

      canvas.width = ancho;
      canvas.height = alto;

      const ctx = canvas.getContext("2d");
      if (ctx) ctx.scale(dpr, dpr);
    }

    ajustar();
    const observer = new ResizeObserver(ajustar);
    observer.observe(canvas);

    return () => observer.disconnect();
  }, []);

  function punto(evento: React.PointerEvent<HTMLCanvasElement>) {
    const rect = evento.currentTarget.getBoundingClientRect();
    return {
      x: evento.clientX - rect.left,
      y: evento.clientY - rect.top,
    };
  }

  function iniciar(evento: React.PointerEvent<HTMLCanvasElement>) {
    evento.preventDefault();
    const canvas = evento.currentTarget;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    dibujandoRef.current = true;
    canvas.setPointerCapture(evento.pointerId);

    const { x, y } = punto(evento);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function mover(evento: React.PointerEvent<HTMLCanvasElement>) {
    if (!dibujandoRef.current) return;
    evento.preventDefault();

    const canvas = evento.currentTarget;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = punto(evento);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#001952";
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);

    hayTintaRef.current = true;
    setHayTinta(true);
  }

  function terminar(evento: React.PointerEvent<HTMLCanvasElement>) {
    dibujandoRef.current = false;
    evento.currentTarget.releasePointerCapture?.(evento.pointerId);

    if (hayTintaRef.current && firmaRef.current && canvasRef.current) {
      firmaRef.current.value = canvasRef.current.toDataURL("image/png");
    }
  }

  function limpiarFirma() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    hayTintaRef.current = false;
    setHayTinta(false);
    if (firmaRef.current) firmaRef.current.value = "";
  }

  function prepararEnvio() {
    if (!firmaRef.current) return;

    firmaRef.current.value =
      hayTintaRef.current && canvasRef.current
        ? canvasRef.current.toDataURL("image/png")
        : "";
  }

  function cambiarFoto(evento: React.ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    setFotoPreview(archivo ? URL.createObjectURL(archivo) : null);
  }

  const tieneEvidencia = hayTinta || Boolean(fotoPreview);

  return (
    <form
      action={formAction}
      onSubmit={prepararEnvio}
      className="mt-3 space-y-3"
    >
      <input type="hidden" name="citaId" value={citaId} />
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="firma" ref={firmaRef} />

      {state.error && (
        <p className="flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          {state.success}
        </p>
      )}

      <label className="block">
        <span className="text-[10px] font-extrabold text-marino/60">
          {esRecepcion ? "Entrega la mascota" : "Recibe la mascota"} *
        </span>
        <input
          name="nombre"
          required
          minLength={2}
          maxLength={120}
          defaultValue={nombreInicial ?? ""}
          placeholder="Nombre de la persona"
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[10px] font-extrabold text-marino/60">
            <PenLine className="size-3" aria-hidden="true" />
            Firma {esRecepcion ? "de quien entrega" : "de quien recibe"}
          </span>
          <button
            type="button"
            onClick={limpiarFirma}
            className="inline-flex items-center gap-1 rounded-full border border-marino/10 px-2.5 py-1 text-[10px] font-extrabold text-marino/60 transition hover:bg-arena"
          >
            <Eraser className="size-3" aria-hidden="true" />
            Limpiar
          </button>
        </div>
        <canvas
          ref={canvasRef}
          onPointerDown={iniciar}
          onPointerMove={mover}
          onPointerUp={terminar}
          onPointerCancel={terminar}
          className="mt-1 h-32 w-full touch-none rounded-xl border border-dashed border-marino/20 bg-arena/60"
        />
        {!hayTinta && (
          <p className="mt-1 text-[10px] font-semibold text-marino/45">
            Firma aquí con el dedo o el mouse.
          </p>
        )}
      </div>

      <div>
        <span className="flex items-center gap-1.5 text-[10px] font-extrabold text-marino/60">
          <Camera className="size-3" aria-hidden="true" />
          Foto de la mascota (opcional)
        </span>
        <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-marino/20 bg-arena/60 px-3 py-3 text-xs font-extrabold text-marino/60 transition hover:bg-arena">
          <Camera className="size-4" aria-hidden="true" />
          {fotoPreview ? "Cambiar foto" : "Tomar o subir foto"}
          <input
            type="file"
            name="foto"
            accept="image/*"
            capture="environment"
            onChange={cambiarFoto}
            className="sr-only"
          />
        </label>
        {fotoPreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fotoPreview}
            alt="Foto de la mascota"
            className="mt-2 max-h-40 w-full rounded-xl object-cover"
          />
        )}
      </div>

      <p className="text-[10px] font-semibold text-marino/45">
        Captura la firma o una foto para registrar el {etiqueta}.
      </p>

      <button
        type="submit"
        disabled={pending || !tieneEvidencia}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-marino px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
        )}
        Registrar {etiqueta}
      </button>
    </form>
  );
}
