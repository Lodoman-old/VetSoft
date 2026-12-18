"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Minus,
  Plus,
  Scissors,
  ShoppingBag,
  Store,
  Trash2,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import type { Branding } from "@/lib/branding";
import { formatCurrency } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";

export function CarritoCliente({ branding }: { branding: Branding }) {
  const {
    items,
    count,
    subtotal,
    hydrated,
    removeItem,
    setCantidad,
    clear,
  } = useCart();
  const [nombre, setNombre] = useState("");
  const [notas, setNotas] = useState("");

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-3xl bg-white"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-marino/15 bg-white px-6 py-16 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-cielo text-marino">
          <ShoppingBag className="size-9" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-extrabold">Todavía no hay nada aquí</h2>
        <p className="mt-2 max-w-md text-sm leading-6 font-semibold text-marino/60">
          Agrega productos de la tienda o arma un baño para tu mascota. Tu
          carrito se guarda en este dispositivo.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link
            href="/tienda"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-6 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
          >
            Ir a la tienda
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/agendar"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-6 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
          >
            Elegir un baño
          </Link>
        </div>
      </div>
    );
  }

  const lineas = items.map((item) => {
    const detalle = item.detalle ? ` (${item.detalle})` : "";
    return `• ${item.cantidad}× ${item.nombre}${detalle} — ${formatCurrency(
      item.precio * item.cantidad,
    )}`;
  });

  const mensaje = [
    `Hola ${branding.nombreComercial}, quiero hacer este pedido:`,
    "",
    ...lineas,
    "",
    `Subtotal: ${formatCurrency(subtotal)}`,
    `Nombre: ${nombre.trim() || "Por confirmar"}`,
    `Notas: ${notas.trim() || "Sin notas"}`,
    "Pago al recoger en tienda.",
  ].join("\n");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-col gap-3 rounded-3xl border border-dashed border-cielo-300 bg-cielo-100/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-marino">
              <ShoppingBag className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-extrabold">¿Quieres agregar algo más?</p>
              <p className="text-[11px] font-semibold text-marino/60">
                Juguetes, shampoo, alimento o accesorios para tu mascota.
              </p>
            </div>
          </div>
          <Link
            href="/tienda"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-marino px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-marino-800"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Agregar artículos de tienda
          </Link>
        </div>

        {items.map((item) => (
          <article
            key={item.key}
            className="rounded-3xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex gap-4">
              <span
                className={`flex size-16 shrink-0 items-center justify-center rounded-2xl ${
                  item.kind === "servicio"
                    ? "bg-cielo text-marino"
                    : "bg-crema text-rojo"
                }`}
              >
                {item.kind === "servicio" ? (
                  <Scissors className="size-7" aria-hidden="true" />
                ) : (
                  <ShoppingBag className="size-7" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold tracking-[0.14em] text-marino/65 uppercase">
                      {item.kind === "servicio" ? "Servicio" : "Producto"}
                    </p>
                    <h2 className="mt-0.5 text-sm font-extrabold sm:text-base">
                      {item.nombre}
                    </h2>
                    {item.detalle && (
                      <p className="mt-1 text-xs leading-5 font-semibold text-marino/60">
                        {item.detalle}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    aria-label={`Quitar ${item.nombre}`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full text-marino/65 transition hover:bg-rojo-50 hover:text-rojo"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-full border border-marino/10">
                    <button
                      type="button"
                      onClick={() => setCantidad(item.key, item.cantidad - 1)}
                      aria-label="Disminuir cantidad"
                      className="flex size-9 items-center justify-center rounded-full text-marino/70 transition hover:bg-arena"
                    >
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-extrabold">
                      {item.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCantidad(item.key, item.cantidad + 1)}
                      disabled={
                        item.stock !== undefined && item.cantidad >= item.stock
                      }
                      aria-label="Aumentar cantidad"
                      className="flex size-9 items-center justify-center rounded-full text-marino/70 transition hover:bg-arena disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] font-semibold text-marino/65">
                      {formatCurrency(item.precio)} c/u
                    </p>
                    <p className="text-base font-extrabold">
                      {formatCurrency(item.precio * item.cantidad)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
          <Link
            href="/tienda"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-marino/65 transition hover:text-rojo-600"
          >
            ← Agregar más productos
          </Link>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("¿Vaciar todo el carrito?")) clear();
            }}
            className="text-xs font-bold text-marino/65 underline-offset-4 transition hover:text-rojo hover:underline"
          >
            Vaciar carrito
          </button>
        </div>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-24">
        <div className="rounded-3xl border border-marino/10 bg-white p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-extrabold tracking-tight">
            Resumen del pedido
          </h2>
          <p className="mt-1 text-xs font-semibold text-marino/60">
            {count} {count === 1 ? "artículo" : "artículos"} en total
          </p>

          <div className="mt-5 space-y-2 border-b border-marino/10 pb-4 text-sm font-semibold text-marino/70">
            <div className="flex justify-between gap-3">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Recoger en tienda</span>
              <span className="font-extrabold text-emerald-700">Gratis</span>
            </div>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <span className="text-sm font-extrabold">Total</span>
            <span className="text-2xl font-extrabold">
              {formatCurrency(subtotal)}
            </span>
          </div>

          <div className="mt-5 space-y-3">
            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Tu nombre <span className="font-semibold">(opcional)</span>
              </span>
              <input
                type="text"
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                maxLength={60}
                placeholder="Ej. María López"
                className="mt-1.5 w-full rounded-2xl border border-marino/10 px-4 py-2.5 text-sm font-semibold outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
              />
            </label>

            <label className="block">
              <span className="text-xs font-extrabold text-marino/70">
                Notas <span className="font-semibold">(opcional)</span>
              </span>
              <textarea
                value={notas}
                onChange={(event) => setNotas(event.target.value)}
                maxLength={240}
                rows={2}
                placeholder="Ej. paso mañana por la tarde"
                className="mt-1.5 w-full resize-none rounded-2xl border border-marino/10 px-4 py-2.5 text-sm font-semibold outline-none transition placeholder:text-marino/40 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
              />
            </label>
          </div>

          <Link
            href="/checkout"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-rojo px-5 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.98]"
          >
            Finalizar compra
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>

          <a
            href={whatsappUrl(branding.telefonoWhatsapp, mensaje)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-marino/10 bg-white px-5 py-3 text-xs font-extrabold text-marino transition hover:bg-cielo-100"
          >
            O enviar pedido por WhatsApp
          </a>

          <p className="mt-3 flex items-start gap-2 rounded-xl bg-arena px-3 py-2.5 text-[11px] leading-4 font-semibold text-marino/65">
            <Store className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Confirmamos stock y horario por WhatsApp. El pago se realiza al
            recoger en tienda.
          </p>
        </div>
      </aside>
    </div>
  );
}
