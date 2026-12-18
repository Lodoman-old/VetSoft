"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/cart-context";

export function CartButton() {
  const { count, openCart } = useCart();

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={
        count > 0 ? `Abrir carrito, ${count} artículos` : "Abrir carrito"
      }
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-marino/10 bg-white text-marino transition hover:border-cielo-300 hover:bg-cielo-100"
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-rojo px-1 text-[10px] leading-5 font-extrabold text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  );
}
