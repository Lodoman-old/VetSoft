"use client";

import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import { formatCurrency } from "@/lib/format";

export function FloatingCart() {
  const { count, subtotal, hydrated, isOpen, openCart } = useCart();
  const pathname = usePathname();

  const oculto =
    pathname.startsWith("/carrito") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login");

  if (!hydrated || count === 0 || isOpen || oculto) return null;

  return (
    <>
      <div className="h-24" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 px-4 print:hidden">
        <div className="mx-auto flex max-w-[calc(100vw-2rem)] items-center justify-between gap-3 rounded-2xl border border-white/10 bg-marino p-2.5 pl-4 text-white shadow-float sm:max-w-xl">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <ShoppingBag className="size-5" aria-hidden="true" />
              <span className="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-rojo px-1 text-[10px] leading-5 font-extrabold text-white">
                {count > 9 ? "9+" : count}
              </span>
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-[0.12em] text-cielo/75 uppercase">
                {count} {count === 1 ? "artículo" : "artículos"}
              </p>
              <p className="text-sm leading-tight font-extrabold">
                {formatCurrency(subtotal)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCart}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rojo px-3 py-2.5 text-xs font-extrabold text-white shadow-cta transition hover:bg-rojo-600 active:scale-[0.98] sm:px-4 sm:text-sm"
          >
            <span className="hidden min-[380px]:inline">Ver carrito</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}
