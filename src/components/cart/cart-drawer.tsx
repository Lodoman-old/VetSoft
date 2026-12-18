"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  ArrowRight,
  Minus,
  Plus,
  Scissors,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import { formatCurrency } from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    count,
    subtotal,
    isOpen,
    closeCart,
    removeItem,
    setCantidad,
    clear,
  } = useCart();
  const pathname = usePathname();

  useEffect(() => {
    closeCart();
  }, [pathname, closeCart]);

  useEffect(() => {
    if (!isOpen) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const alPresionar = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };

    document.addEventListener("keydown", alPresionar);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", alPresionar);
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <button
        type="button"
        aria-label="Cerrar carrito"
        onClick={closeCart}
        className="absolute inset-0 h-full w-full bg-marino/45 backdrop-blur-sm"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        className="absolute top-0 right-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 border-b border-marino/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">
              Tu carrito
            </h2>
            <p className="text-xs font-bold text-marino/60">
              {count === 0
                ? "Sin productos todavía"
                : `${count} ${count === 1 ? "artículo" : "artículos"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Cerrar carrito"
            className="flex size-10 items-center justify-center rounded-full border border-marino/10 text-marino/70 transition hover:bg-arena"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-cielo text-marino">
              <ShoppingBag className="size-9" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-lg font-extrabold">Tu carrito está vacío</h3>
            <p className="mt-2 max-w-xs text-sm leading-6 font-semibold text-marino/60">
              Explora la tienda o arma un servicio de estética para tu mascota.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                href="/tienda"
                onClick={closeCart}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-rojo px-6 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
              >
                Ir a la tienda
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/agendar"
                onClick={closeCart}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/10 px-6 py-3 text-sm font-extrabold text-marino transition hover:bg-cielo-100"
              >
                Elegir un baño
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.key}
                    className="rounded-2xl border border-marino/8 bg-white p-3"
                  >
                    <div className="flex gap-3">
                      <span
                        className={`flex size-14 shrink-0 items-center justify-center rounded-xl ${
                          item.kind === "servicio"
                            ? "bg-cielo text-marino"
                            : "bg-crema text-rojo"
                        }`}
                      >
                        {item.kind === "servicio" ? (
                          <Scissors className="size-6" aria-hidden="true" />
                        ) : (
                          <ShoppingBag className="size-6" aria-hidden="true" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold">
                              {item.nombre}
                            </p>
                            {item.detalle && (
                              <p className="mt-0.5 text-xs leading-4 font-semibold text-marino/60">
                                {item.detalle}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label={`Quitar ${item.nombre}`}
                            className="flex size-8 shrink-0 items-center justify-center rounded-full text-marino/65 transition hover:bg-rojo-50 hover:text-rojo"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-full border border-marino/10">
                            <button
                              type="button"
                              onClick={() =>
                                setCantidad(item.key, item.cantidad - 1)
                              }
                              aria-label="Disminuir cantidad"
                              className="flex size-8 items-center justify-center rounded-full text-marino/70 transition hover:bg-arena"
                            >
                              <Minus className="size-3.5" aria-hidden="true" />
                            </button>
                            <span className="min-w-6 text-center text-sm font-extrabold">
                              {item.cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setCantidad(item.key, item.cantidad + 1)
                              }
                              disabled={
                                item.stock !== undefined &&
                                item.cantidad >= item.stock
                              }
                              aria-label="Aumentar cantidad"
                              className="flex size-8 items-center justify-center rounded-full text-marino/70 transition hover:bg-arena disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Plus className="size-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <p className="text-sm font-extrabold">
                            {formatCurrency(item.precio * item.cantidad)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={clear}
                className="mt-4 text-xs font-bold text-marino/65 underline-offset-4 transition hover:text-rojo hover:underline"
              >
                Vaciar carrito
              </button>
            </div>

            <footer className="border-t border-marino/10 bg-arena px-5 py-5">
              <div className="flex items-center justify-between text-sm font-bold text-marino/70">
                <span>Subtotal</span>
                <span className="text-base font-extrabold text-marino">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3 py-2.5 text-[11px] leading-4 font-semibold text-marino/65">
                <Store className="mt-0.5 size-4 shrink-0 text-marino/60" aria-hidden="true" />
                Pago al recoger en tienda. Confirmamos disponibilidad por
                WhatsApp.
              </div>

              <Link
                href="/carrito"
                onClick={closeCart}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-rojo px-6 py-3.5 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600"
              >
                Revisar pedido
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>

              <Link
                href="/tienda"
                onClick={closeCart}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-marino/10 bg-white px-5 py-2.5 text-xs font-extrabold text-marino/65 transition hover:bg-cielo-100"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Agregar productos de tienda
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
