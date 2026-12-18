"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { confirmarSolicitudCheckout } from "@/app/checkout/actions";
import {
  cancelarSolicitudAdmin,
  prepararEnvioSolicitud,
} from "./actions";

export function SolicitudOtpAdmin({
  solicitudId,
  folio,
  nombre,
  telefono,
  total,
  estado,
  codigo,
  expiraEn,
  resumen,
}: {
  solicitudId: string;
  folio: string;
  nombre: string;
  telefono: string;
  total: string;
  estado: string;
  codigo: string;
  expiraEn: string;
  resumen: string;
}) {
  const router = useRouter();
  const [url, setUrl] = useState<string | null>(null);
  const [codigoActual, setCodigoActual] = useState(codigo);
  const [entrada, setEntrada] = useState("");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [validando, setValidando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  async function enviarCodigo() {
    setError(null);
    setMensaje(null);
    setEnviando(true);

    try {
      const respuesta = await prepararEnvioSolicitud(solicitudId);

      if (!respuesta.ok) {
        setError(respuesta.error);
        return;
      }

      setCodigoActual(respuesta.codigo);
      setUrl(respuesta.url);
      setMensaje(
        "Código listo. Envíalo por WhatsApp; el cliente lo escribirá en su modal.",
      );

      try {
        window.open(respuesta.url, "_blank", "noopener,noreferrer");
      } catch {
        // Si el navegador bloquea la pestaña, queda el enlace visible.
      }

      router.refresh();
    } catch {
      setError("No pudimos preparar el mensaje. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  async function validar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMensaje(null);
    setValidando(true);

    try {
      const respuesta = await confirmarSolicitudCheckout({
        solicitudId,
        codigo: entrada,
      });

      if (!respuesta.ok) {
        setError(respuesta.error);
        return;
      }

      setMensaje(
        `Pedido ${respuesta.folio} confirmado. La cita ya está en la agenda.`,
      );
      setEntrada("");
      router.refresh();
    } catch {
      setError("No pudimos validar el código. Intenta de nuevo.");
    } finally {
      setValidando(false);
    }
  }

  async function cancelar() {
    setError(null);
    setMensaje(null);
    setCancelando(true);

    try {
      const respuesta = await cancelarSolicitudAdmin(solicitudId);

      if (!respuesta.ok) {
        setError(respuesta.error ?? "No pudimos cancelar la solicitud.");
        return;
      }

      setMensaje("Solicitud cancelada y apartados liberados.");
      router.refresh();
    } catch {
      setError("No pudimos cancelar la solicitud.");
    } finally {
      setCancelando(false);
    }
  }

  async function copiarCodigo() {
    await navigator.clipboard.writeText(codigoActual);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  }

  return (
    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-marino">
          <ShieldAlert className="size-3.5 text-amber-700" aria-hidden="true" />
          OTP de checkout · {folio}
        </p>
        <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[9px] font-extrabold text-amber-900">
          {estado === "ENVIADA"
            ? "Código enviado, esperando al cliente"
            : "Falta enviar el código"}
        </span>
      </div>

      <p className="mt-1 text-[10px] leading-4 font-semibold text-amber-900/80">
        {nombre} · {telefono} · {total}
      </p>
      <p className="mt-0.5 line-clamp-2 text-[9px] font-semibold text-marino/50">
        {resumen}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-mono text-base font-extrabold tracking-[0.25em] text-marino">
          {codigoActual}
        </span>
        <button
          type="button"
          onClick={copiarCodigo}
          className="inline-flex items-center gap-1 rounded-full border border-marino/10 bg-white px-2.5 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
        >
          <Copy className="size-3" aria-hidden="true" />
          {copiado ? "Copiado" : "Copiar"}
        </button>
        <span className="text-[10px] font-semibold text-amber-900/70">
          Vence{" "}
          {new Intl.DateTimeFormat("es-MX", {
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(expiraEn))}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={enviarCodigo}
          disabled={enviando}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
        >
          {enviando ? (
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
          ) : (
            <MessageCircle className="size-3" aria-hidden="true" />
          )}
          {estado === "ENVIADA" ? "Reenviar por WhatsApp" : "Enviar código por WhatsApp"}
        </button>

        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-[10px] font-extrabold text-emerald-800 transition hover:bg-emerald-50"
          >
            <MessageCircle className="size-3" aria-hidden="true" />
            Abrir WhatsApp
          </a>
        )}

        <button
          type="button"
          onClick={cancelar}
          disabled={cancelando}
          className="inline-flex items-center gap-1 rounded-full border border-rojo/15 bg-white px-3 py-1.5 text-[10px] font-extrabold text-rojo-700 transition hover:bg-rojo-50 disabled:opacity-60"
        >
          {cancelando ? (
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
          ) : (
            <XCircle className="size-3" aria-hidden="true" />
          )}
          Cancelar solicitud
        </button>
      </div>

      <form onSubmit={validar} className="mt-2 flex flex-wrap gap-2">
        <input
          value={entrada}
          onChange={(event) =>
            setEntrada(event.target.value.replace(/\D/g, "").slice(0, 6))
          }
          inputMode="numeric"
          placeholder="Validar manualmente (opcional)"
          maxLength={6}
          className="min-w-0 flex-1 rounded-xl border border-marino/10 bg-white px-3 py-2 font-mono text-xs font-bold tracking-[0.2em] text-marino outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
        />
        <button
          type="submit"
          disabled={validando || entrada.length !== 6}
          className="inline-flex items-center gap-1.5 rounded-xl bg-marino px-3 py-2 text-[10px] font-extrabold text-white transition hover:bg-marino-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {validando ? (
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-3" aria-hidden="true" />
          )}
          Confirmar aquí
        </button>
      </form>

      {mensaje && (
        <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800">
          <CheckCircle2 className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          {mensaje}
        </p>
      )}
      {error && (
        <p className="mt-2 rounded-lg bg-rojo-50 px-2.5 py-1.5 text-[10px] font-bold text-rojo-700">
          {error}
        </p>
      )}
    </div>
  );
}
