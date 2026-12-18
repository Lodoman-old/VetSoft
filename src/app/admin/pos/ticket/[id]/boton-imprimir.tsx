"use client";

import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Loader2, Printer } from "lucide-react";

export function BotonImprimir({ folio }: { folio: string }) {
  const [imprimiendo, setImprimiendo] = useState(false);

  async function imprimir() {
    setImprimiendo(true);

    try {
      if (!Capacitor.isNativePlatform()) {
        window.print();
        return;
      }

      const { Printer: NativePrinter } = await import(
        "@capgo/capacitor-printer"
      );

      await NativePrinter.printWebView({
        name: `Ticket ${folio}`,
      });
    } catch (error) {
      console.error("[print] No se pudo imprimir con el plugin nativo:", error);
      window.print();
    } finally {
      setImprimiendo(false);
    }
  }

  return (
    <button
      type="button"
      onClick={imprimir}
      disabled={imprimiendo}
      className="inline-flex items-center gap-2 rounded-full bg-rojo px-5 py-2.5 text-xs font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-wait disabled:opacity-70"
    >
      {imprimiendo ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Printer className="size-4" aria-hidden="true" />
      )}
      Imprimir ticket
    </button>
  );
}
