"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useCart } from "@/components/cart/cart-context";

export function CartToast() {
  const { lastAdded, openCart } = useCart();
  const [hiddenKey, setHiddenKey] = useState<number | null>(null);

  useEffect(() => {
    if (!lastAdded) return;

    const timer = setTimeout(() => {
      setHiddenKey(lastAdded.key);
    }, 3200);

    return () => clearTimeout(timer);
  }, [lastAdded]);

  if (!lastAdded || hiddenKey === lastAdded.key) return null;

  return (
    <div className="fixed inset-x-4 bottom-24 z-[95] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-float">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <Check className="size-4" strokeWidth={3} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/55 uppercase">
            Agregado al carrito
          </p>
          <p className="truncate text-xs font-extrabold">{lastAdded.name}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={openCart}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-marino px-3 py-2 text-[10px] font-extrabold text-white transition hover:bg-marino-800"
      >
        Ver
        <ArrowRight className="size-3" aria-hidden="true" />
      </button>
    </div>
  );
}
