"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock3,
  Copy,
  Landmark,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import { BANCOS, bancoLabel } from "@/lib/bancos";
import { formatCurrency } from "@/lib/format";
import {
  cancelarSolicitudCliente,
  confirmarSolicitudCheckout,
  crearSolicitudCheckout,
  reenviarAvisoSolicitud,
  type ConfirmarSolicitudResult,
} from "./actions";

type Cuenta = {
  id: number;
  banco: string;
  titular: string;
  clabe: string;
  alias: string | null;
};

type SolicitudPendiente = {
  solicitudId: string;
  folio: string;
  telefono: string;
  expiraEn: string;
  total: number;
};

const SOLICITUD_STORAGE_KEY = "vetsoft_solicitud_v1";

function telefonoLegible(telefono: string): string {
  const digitos = telefono.replace(/\D/g, "").slice(-10);
  return digitos.replace(/(\d{2})(\d{4})(\d{4})/, "$1 $2 $3");
}

export function CheckoutCliente({
  cuentas,
  moneda,
  nombreComercial,
}: {
  cuentas: Cuenta[];
  moneda: string;
  nombreComercial: string;
}) {
  const { items, subtotal, count, hydrated, clear } = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [metodo, setMetodo] = useState<"EFECTIVO" | "TRANSFERENCIA">(
    "EFECTIVO",
  );
  const [bancoOrigen, setBancoOrigen] = useState("");
  const [cep, setCep] = useState("");
  const [notas, setNotas] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] =
    useState<ConfirmarSolicitudResult | null>(null);
  const [copiada, setCopiada] = useState(false);
  const [solicitud, setSolicitud] = useState<SolicitudPendiente | null>(null);
  const [codigo, setCodigo] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalMensaje, setModalMensaje] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [cancelando, setCancelando] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const guardada = window.localStorage.getItem(SOLICITUD_STORAGE_KEY);
        if (!guardada) return;

        const parsed = JSON.parse(guardada) as Partial<SolicitudPendiente>;

        if (
          typeof parsed.solicitudId === "string" &&
          typeof parsed.folio === "string" &&
          typeof parsed.telefono === "string" &&
          typeof parsed.expiraEn === "string" &&
          typeof parsed.total === "number" &&
          new Date(parsed.expiraEn).getTime() > Date.now()
        ) {
          setSolicitud(parsed as SolicitudPendiente);
        } else {
          window.localStorage.removeItem(SOLICITUD_STORAGE_KEY);
        }
      } catch {
        window.localStorage.removeItem(SOLICITUD_STORAGE_KEY);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const destino =
    cuentas.find((cuenta) => cuenta.banco !== bancoOrigen) ??
    cuentas[0] ??
    null;

  const mismoBanco =
    Boolean(bancoOrigen && destino && destino.banco === bancoOrigen);

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!formRef.current) return;

    if (items.length === 0) {
      setError("Tu carrito está vacío.");
      return;
    }

    setEnviando(true);

    const formData = new FormData(formRef.current);
    formData.set(
      "items",
      JSON.stringify(
        items.map((item) => ({
          kind: item.kind,
          refId: item.refId,
          cantidad: item.cantidad,
          servicioId: item.servicioId,
          tamano: item.tamano,
          extras: item.extras,
          fechaHora: item.fechaHora,
          mascotaNombre: item.mascotaNombre,
          especie: item.especie,
          groomerId: item.groomerId,
        })),
      ),
    );

    try {
      const respuesta = await crearSolicitudCheckout(formData);

      if (!respuesta.ok) {
        setError(respuesta.error);
        return;
      }

      const pendiente: SolicitudPendiente = {
        solicitudId: respuesta.solicitudId,
        folio: respuesta.folio,
        telefono: respuesta.telefono,
        expiraEn: respuesta.expiraEn,
        total: respuesta.total,
      };

      setSolicitud(pendiente);
      setResultado(null);
      setCodigo("");
      setModalError(null);
      setModalMensaje(null);
      window.localStorage.setItem(
        SOLICITUD_STORAGE_KEY,
        JSON.stringify(pendiente),
      );
    } catch {
      setError("No pudimos enviar el pedido. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarCodigo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!solicitud) return;

    setModalError(null);
    setModalMensaje(null);
    setConfirmando(true);

    try {
      const respuesta = await confirmarSolicitudCheckout({
        solicitudId: solicitud.solicitudId,
        codigo,
      });

      if (!respuesta.ok) {
        setModalError(respuesta.error);
        return;
      }

      setResultado(respuesta);
      clear();
      window.localStorage.removeItem(SOLICITUD_STORAGE_KEY);
      setSolicitud(null);
    } catch {
      setModalError("No pudimos confirmar el código. Intenta de nuevo.");
    } finally {
      setConfirmando(false);
    }
  }

  async function reenviarAviso() {
    if (!solicitud) return;
    setModalError(null);
    setModalMensaje(null);
    setReenviando(true);

    try {
      const respuesta = await reenviarAvisoSolicitud(solicitud.solicitudId);

      if (!respuesta.ok) {
        setModalError(
          respuesta.error ?? "No pudimos avisar al equipo. Intenta de nuevo.",
        );
        return;
      }

      setModalMensaje(
        "Avisamos al equipo. Te enviarán el código por WhatsApp en cuanto lo vean.",
      );
    } catch {
      setModalError("No pudimos avisar al equipo. Intenta de nuevo.");
    } finally {
      setReenviando(false);
    }
  }

  async function cancelarSolicitud() {
    if (!solicitud) return;
    setModalError(null);
    setModalMensaje(null);
    setCancelando(true);

    try {
      await cancelarSolicitudCliente(solicitud.solicitudId);
      window.localStorage.removeItem(SOLICITUD_STORAGE_KEY);
      setSolicitud(null);
      setCodigo("");
    } catch {
      setModalError("No pudimos cancelar la solicitud. Intenta de nuevo.");
    } finally {
      setCancelando(false);
    }
  }

  async function copiarClabe() {
    if (!destino) return;
    await navigator.clipboard.writeText(destino.clabe);
    setCopiada(true);
    setTimeout(() => setCopiada(false), 2000);
  }

  if (resultado?.ok) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-marino/8 bg-white p-7 text-center shadow-card sm:p-10">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="size-8" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-2xl font-extrabold tracking-tight">
          Pedido recibido
        </h2>
        <p className="mt-2 text-sm leading-6 font-semibold text-marino/60">
          {resultado.mensaje}
        </p>

        <div className="mt-6 space-y-2 rounded-2xl bg-arena p-4 text-left text-sm">
          <div className="flex justify-between gap-3">
            <span className="font-semibold text-marino/60">Folio</span>
            <span className="font-extrabold">{resultado.folio}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="font-semibold text-marino/60">Total</span>
            <span className="font-extrabold">
              {formatCurrency(resultado.total, moneda)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="font-semibold text-marino/60">Estado</span>
            <span className="font-extrabold">
              {resultado.estado === "PAGADA" ? "Pagado" : "Pendiente de pago"}
            </span>
          </div>
        </div>

        <p className="mt-4 text-[11px] leading-5 font-semibold text-marino/65">
          Guarda tu folio. Te contactaremos por WhatsApp para confirmar la
          entrega.
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            href="/tienda"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-6 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
          >
            Seguir comprando
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href={`/mis-pedidos?telefono=${encodeURIComponent(
              telefono,
            )}&folio=${encodeURIComponent(resultado.folio)}`}
            className="inline-flex items-center justify-center rounded-full border border-marino/10 px-6 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
          >
            Consultar mi pedido
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-marino/10 px-6 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="h-96 animate-pulse rounded-3xl bg-white" />
        <div className="h-72 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (items.length === 0 && !solicitud) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-dashed border-marino/15 bg-white px-6 py-14 text-center">
        <ShoppingBag className="size-10 text-marino/25" aria-hidden="true" />
        <h2 className="mt-4 text-xl font-extrabold">No hay nada que cobrar</h2>
        <p className="mt-2 max-w-sm text-sm font-semibold text-marino/60">
          Agrega productos o un servicio antes de finalizar el pedido.
        </p>
        <Link
          href="/tienda"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-rojo px-6 py-3 text-sm font-extrabold text-white"
        >
          Ir a la tienda
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <>
      <form
        ref={formRef}
        onSubmit={enviar}
        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
      >
      <div className="min-w-0 space-y-4">
        <input type="hidden" name="metodo" value={metodo} />
        <section className="rounded-3xl border border-marino/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold">Tus datos</h2>
          <p className="mt-1 text-xs font-semibold text-marino/60">
            Con tu WhatsApp creamos tu cuenta para el historial de compras y
            citas.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Nombre *
              </span>
              <input
                name="nombre"
                required
                minLength={2}
                maxLength={120}
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                placeholder="Ej. María López"
                className="mt-1.5 w-full rounded-xl border border-marino/10 px-3 py-2.5 text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
              />
            </label>

            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                WhatsApp *
              </span>
              <input
                name="telefono"
                type="tel"
                required
                maxLength={15}
                value={telefono}
                onChange={(event) => setTelefono(event.target.value)}
                placeholder="55 1234 5678"
                className="mt-1.5 w-full rounded-xl border border-marino/10 px-3 py-2.5 text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
              />
              <span className="mt-1 block text-[10px] font-semibold text-marino/65">
                Usamos este WhatsApp como identificador. Para pagos en efectivo
                el equipo te enviará un código de verificación manual.
              </span>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-extrabold text-marino/70">
                Notas (opcional)
              </span>
              <textarea
                name="notas"
                rows={2}
                maxLength={500}
                value={notas}
                onChange={(event) => setNotas(event.target.value)}
                placeholder="Horario para recoger, referencia, etc."
                className="mt-1.5 w-full resize-none rounded-xl border border-marino/10 px-3 py-2.5 text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
              />
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-marino/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold">Forma de pago</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMetodo("EFECTIVO")}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                metodo === "EFECTIVO"
                  ? "border-marino bg-cielo-100"
                  : "border-marino/10 hover:border-cielo-300"
              }`}
            >
              <Banknote className="mt-0.5 size-5 text-marino" aria-hidden="true" />
              <span>
                <span className="block text-sm font-extrabold">
                  Efectivo al recoger
                </span>
                <span className="mt-1 block text-[11px] leading-4 font-semibold text-marino/65">
                  Apartamos tu pedido y pagas en tienda.
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMetodo("TRANSFERENCIA")}
              disabled={cuentas.length === 0}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                metodo === "TRANSFERENCIA"
                  ? "border-marino bg-cielo-100"
                  : "border-marino/10 hover:border-cielo-300"
              }`}
            >
              <Landmark className="mt-0.5 size-5 text-marino" aria-hidden="true" />
              <span>
                <span className="block text-sm font-extrabold">
                  Transferencia SPEI
                </span>
                <span className="mt-1 block text-[11px] leading-4 font-semibold text-marino/65">
                  Sube tu comprobante y validamos con Banxico.
                </span>
              </span>
            </button>
          </div>

          {cuentas.length === 0 && (
            <p className="mt-3 rounded-xl bg-arena px-3 py-2 text-[11px] font-semibold text-marino/65">
              La transferencia aún no está disponible. Pide al negocio que
              configure sus cuentas.
            </p>
          )}

          {metodo === "TRANSFERENCIA" && (
            <div className="mt-4 space-y-4 rounded-2xl border border-marino/8 bg-arena/60 p-4">
              <label className="block">
                <span className="text-xs font-extrabold text-marino/70">
                  ¿Desde qué banco transfieres? *
                </span>
                <select
                  name="bancoOrigen"
                  required
                  value={bancoOrigen}
                  onChange={(event) => setBancoOrigen(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
                >
                  <option value="">Selecciona tu banco...</option>
                  {BANCOS.map((banco) => (
                    <option key={banco.value} value={banco.value}>
                      {banco.label}
                    </option>
                  ))}
                </select>
              </label>

              {destino && (
                <div className="rounded-2xl border border-marino/10 bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                        Transfiere a
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold">
                        {bancoLabel(destino.banco)}
                      </p>
                      <p className="text-[11px] font-semibold text-marino/65">
                        {destino.titular}
                      </p>
                    </div>
                    <Landmark className="size-5 text-marino/65" aria-hidden="true" />
                  </div>

                  <button
                    type="button"
                    onClick={copiarClabe}
                    className="mt-3 flex w-full min-w-0 items-center justify-between gap-2 rounded-xl bg-arena px-3 py-2 text-left"
                  >
                    <span>
                      <span className="block text-[9px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                        CLABE
                      </span>
                      <span className="block font-mono text-xs font-bold break-all">
                        {destino.clabe}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rojo-600">
                      <Copy className="size-3" aria-hidden="true" />
                      {copiada ? "Copiada" : "Copiar"}
                    </span>
                  </button>

                  {mismoBanco && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-800">
                      Solo tienes una cuenta de este banco. Para validar mejor,
                      configura una segunda cuenta de otro banco.
                    </p>
                  )}

                  <input type="hidden" name="cuentaId" value={destino.id} />
                </div>
              )}

              <label className="block">
                <span className="text-xs font-extrabold text-marino/70">
                  Clave de rastreo / CEP (opcional)
                </span>
                <input
                  name="cep"
                  maxLength={50}
                  value={cep}
                  onChange={(event) => setCep(event.target.value)}
                  placeholder="Si la capturas validamos directo con Banxico"
                  className="mt-1.5 w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 font-mono text-xs font-semibold outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
                />
              </label>

              <label className="block">
                <span className="text-xs font-extrabold text-marino/70">
                  Comprobante
                </span>
                <input
                  type="file"
                  name="comprobante"
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                  className="mt-1.5 w-full rounded-xl border border-dashed border-marino/20 bg-white px-3 py-3 text-xs font-semibold file:mr-3 file:rounded-full file:border-0 file:bg-marino file:px-3 file:py-1.5 file:text-[10px] file:font-extrabold file:text-white"
                />
                <span className="mt-1 block text-[10px] font-semibold text-marino/65">
                  JPG, PNG, WebP, GIF o PDF. Máximo 1 MB. APICEP valida el
                  comprobante contra Banxico.
                </span>
              </label>
            </div>
          )}
        </section>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-24">
        <div className="rounded-3xl border border-marino/10 bg-white p-5 shadow-card">
          <h2 className="text-base font-extrabold">Resumen</h2>
          <p className="mt-1 text-xs font-semibold text-marino/65">
            {count} {count === 1 ? "artículo" : "artículos"}
          </p>

          <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.key} className="flex justify-between gap-3 text-xs">
                <span className="min-w-0">
                  <span className="block truncate font-bold">{item.nombre}</span>
                  <span className="text-[10px] font-semibold text-marino/65">
                    {item.cantidad} × {formatCurrency(item.precio, moneda)}
                    {item.detalle ? ` · ${item.detalle}` : ""}
                  </span>
                </span>
                <span className="shrink-0 font-extrabold">
                  {formatCurrency(item.precio * item.cantidad, moneda)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-marino/10 pt-3 text-sm">
            <div className="flex justify-between text-marino/60">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal, moneda)}</span>
            </div>
            <div className="flex justify-between text-marino/60">
              <span>Recoger en tienda</span>
              <span className="font-extrabold text-emerald-700">Gratis</span>
            </div>
            <div className="flex items-end justify-between border-t border-marino/10 pt-2">
              <span className="font-extrabold">Total</span>
              <span className="text-2xl font-extrabold">
                {formatCurrency(subtotal, moneda)}
              </span>
            </div>
          </div>

          {error && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando || items.length === 0}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-rojo px-5 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviando ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Lock className="size-4" aria-hidden="true" />
            )}
            Confirmar pedido
          </button>

          <p className="mt-3 flex items-start gap-2 text-[10px] leading-4 font-semibold text-marino/65">
            <Store className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Al confirmar aceptas que te contactemos por WhatsApp para coordinar
            el pago y la entrega.
          </p>
        </div>
      </aside>
      </form>

      {solicitud && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-marino/60 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="otp-checkout-title"
        >
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cielo-100 text-marino">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="otp-checkout-title"
                    className="text-lg font-extrabold tracking-tight"
                  >
                    Confirma tu WhatsApp
                  </h2>
                  <p className="mt-0.5 text-[11px] font-semibold text-marino/60">
                    Pedido {solicitud.folio} ·{" "}
                    {formatCurrency(solicitud.total, moneda)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={cancelarSolicitud}
                disabled={cancelando}
                aria-label="Cancelar solicitud"
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-marino/50 transition hover:bg-arena hover:text-marino disabled:opacity-50"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-5 font-semibold text-marino/70">
              El equipo de <strong>{nombreComercial}</strong> enviará un código
              de 6 dígitos por WhatsApp al{" "}
              <strong>{telefonoLegible(solicitud.telefono)}</strong>. Escríbelo
              aquí para agendar tu cita y apartar tus productos.
            </p>

            <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[10px] leading-4 font-semibold text-amber-900">
              <Clock3 className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              Tu horario está apartado hasta las{" "}
              {new Date(solicitud.expiraEn).toLocaleTimeString("es-MX", {
                hour: "2-digit",
                minute: "2-digit",
              })}
              . El código lo envía una persona del equipo; puede tardar unos
              minutos.
            </p>

            <form onSubmit={confirmarCodigo} className="mt-4 space-y-3">
              <label className="block">
                <span className="text-xs font-extrabold text-marino/70">
                  Código de verificación
                </span>
                <input
                  value={codigo}
                  onChange={(event) =>
                    setCodigo(
                      event.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  className="mt-1.5 w-full rounded-2xl border border-marino/10 bg-white px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.35em] text-marino outline-none transition focus:border-rojo focus:ring-2 focus:ring-rojo/15"
                />
              </label>

              <button
                type="submit"
                disabled={confirmando || codigo.length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rojo px-5 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {confirmando ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="size-4" aria-hidden="true" />
                )}
                Confirmar y agendar
              </button>
            </form>

            {modalError && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {modalError}
              </p>
            )}

            {modalMensaje && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                {modalMensaje}
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2 border-t border-marino/8 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={reenviarAviso}
                disabled={reenviando}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-marino/10 px-3 py-2 text-[10px] font-extrabold text-marino/65 transition hover:bg-cielo-100 disabled:opacity-50"
              >
                {reenviando ? (
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                ) : (
                  <MessageCircle className="size-3" aria-hidden="true" />
                )}
                Reenviar aviso al equipo
              </button>
              <button
                type="button"
                onClick={cancelarSolicitud}
                disabled={cancelando}
                className="text-[10px] font-extrabold text-marino/45 transition hover:text-rojo-600 disabled:opacity-50"
              >
                Cancelar solicitud
              </button>
            </div>

            <p className="mt-3 text-center text-[10px] font-semibold text-marino/45">
              No cierres esta ventana. Si recargas, puedes continuar con el
              mismo código.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
