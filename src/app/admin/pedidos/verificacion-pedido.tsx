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
} from "lucide-react";
import { prepararEnvioVerificacion, validarCodigoVerificacion } from "./actions";

type Verificacion = {
  codigo: string;
  estado: string;
  intentos: number;
  expiraEn: string;
  validadoEn: string | null;
} | null;

const ESTADO_LABEL: Record<string, string> = {
  PENDIENTE: "Sin enviar",
  ENVIADO: "Enviado, esperando respuesta",
  VALIDADO: "Verificado",
  EXPIRADO: "Código vencido",
  CANCELADO: "Cancelado",
};

export function VerificacionPedido({
  ventaId,
  folio,
  verificacion,
}: {
  ventaId: string;
  folio: string;
  verificacion: Verificacion;
}) {
  const router = useRouter();
  const [codigo, setCodigo] = useState(verificacion?.codigo ?? "");
  const [estado, setEstado] = useState(verificacion?.estado ?? "PENDIENTE");
  const [expiraEn, setExpiraEn] = useState(verificacion?.expiraEn ?? null);
  const [validadoEn, setValidadoEn] = useState(verificacion?.validadoEn ?? null);
  const [url, setUrl] = useState<string | null>(null);
  const [entrada, setEntrada] = useState("");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [validando, setValidando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const verificado = estado === "VALIDADO";

  async function enviarCodigo() {
    setError(null);
    setMensaje(null);
    setEnviando(true);

    try {
      const respuesta = await prepararEnvioVerificacion(ventaId);

      if (!respuesta.ok) {
        setError(respuesta.error);
        return;
      }

      setCodigo(respuesta.codigo);
      setExpiraEn(respuesta.expiraEn);
      setEstado("ENVIADO");
      setUrl(respuesta.url);

      try {
        window.open(respuesta.url, "_blank", "noopener,noreferrer");
      } catch {
        // Si el navegador bloquea la pestaña, el enlace queda visible abajo.
      }

      setMensaje("Código listo. Envíalo por WhatsApp y captura la respuesta.");
      router.refresh();
    } catch {
      setError("No pudimos preparar el código. Intenta de nuevo.");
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
      const respuesta = await validarCodigoVerificacion({
        ventaId,
        codigo: entrada,
      });

      if (!respuesta.ok) {
        setError(respuesta.error);
        return;
      }

      setEstado("VALIDADO");
      setValidadoEn(new Date().toISOString());
      setEntrada("");
      setMensaje(respuesta.mensaje);
      router.refresh();
    } catch {
      setError("No pudimos validar el código. Intenta de nuevo.");
    } finally {
      setValidando(false);
    }
  }

  async function copiarCodigo() {
    if (!codigo) return;
    await navigator.clipboard.writeText(codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  }

  return (
    <div
      className={`mt-3 rounded-xl border p-3 ${
        verificado
          ? "border-emerald-200 bg-emerald-50"
          : "border-amber-200 bg-amber-50/70"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-marino">
          {verificado ? (
            <ShieldCheck className="size-3.5 text-emerald-700" aria-hidden="true" />
          ) : (
            <ShieldAlert className="size-3.5 text-amber-700" aria-hidden="true" />
          )}
          Verificación de WhatsApp · {folio}
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
            verificado
              ? "bg-emerald-200 text-emerald-900"
              : estado === "EXPIRADO"
                ? "bg-gray-200 text-gray-700"
                : "bg-amber-200 text-amber-900"
          }`}
        >
          {ESTADO_LABEL[estado] ?? estado}
        </span>
      </div>

      {verificado ? (
        <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-emerald-800">
          <CheckCircle2 className="size-3" aria-hidden="true" />
          Teléfono confirmado
          {validadoEn
            ? ` el ${new Intl.DateTimeFormat("es-MX", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              }).format(new Date(validadoEn))}`
            : ""}
          . Ya puedes marcar el pedido como pagado.
        </p>
      ) : (
        <>
          <p className="mt-1 text-[10px] leading-4 font-semibold text-amber-900/80">
            Envía el código manualmente por WhatsApp. Sin proveedor externo: el
            equipo copia el código del mensaje y captura lo que responda el
            cliente.
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-mono text-base font-extrabold tracking-[0.25em] text-marino">
              {codigo || "------"}
            </span>
            {codigo && (
              <button
                type="button"
                onClick={copiarCodigo}
                className="inline-flex items-center gap-1 rounded-full border border-marino/10 bg-white px-2.5 py-1.5 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100"
              >
                <Copy className="size-3" aria-hidden="true" />
                {copiado ? "Copiado" : "Copiar"}
              </button>
            )}
            {expiraEn && (
              <span className="text-[10px] font-semibold text-amber-900/70">
                Vence{" "}
                {new Intl.DateTimeFormat("es-MX", {
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(expiraEn))}
              </span>
            )}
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
              {codigo ? "Reenviar por WhatsApp" : "Enviar código por WhatsApp"}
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
          </div>

          <form onSubmit={validar} className="mt-2 flex flex-wrap gap-2">
            <input
              value={entrada}
              onChange={(event) =>
                setEntrada(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Código de 6 dígitos"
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
              Validar código
            </button>
          </form>
        </>
      )}

      {mensaje && (
        <p className="mt-2 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800">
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
