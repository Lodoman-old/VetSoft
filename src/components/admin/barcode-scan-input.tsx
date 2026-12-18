"use client";

import { useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Camera, Loader2, ScanBarcode } from "lucide-react";

export function BarcodeScanInput({
  onScan,
  label = "Escanear código",
}: {
  onScan: (codigo: string) => void;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [valor, setValor] = useState("");
  const [escaneando, setEscaneando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const codigo = valor.trim();
    if (!codigo) return;

    onScan(codigo);
    setValor("");
    inputRef.current?.focus();
  }

  async function escanearConCamara() {
    setError(null);

    if (!Capacitor.isNativePlatform()) {
      setError("La cámara está disponible dentro de la app Android.");
      return;
    }

    setEscaneando(true);

    try {
      const { BarcodeScanner, BarcodeFormat } = await import(
        "@capacitor-mlkit/barcode-scanning"
      );

      const soportado = await BarcodeScanner.isSupported();
      if (!soportado.supported) {
        setError("Este dispositivo no tiene una cámara compatible.");
        return;
      }

      if (Capacitor.getPlatform() === "android") {
        const modulo = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
        if (!modulo.available) {
          await BarcodeScanner.installGoogleBarcodeScannerModule();
          setError(
            "El escáner de Google se está instalando. Espera unos segundos y vuelve a intentar.",
          );
          return;
        }
      }

      const { barcodes } = await BarcodeScanner.scan({
        formats: [
          BarcodeFormat.Ean13,
          BarcodeFormat.Ean8,
          BarcodeFormat.Code128,
          BarcodeFormat.UpcA,
          BarcodeFormat.UpcE,
          BarcodeFormat.QrCode,
        ],
        autoZoom: true,
      });

      const codigo = barcodes[0]?.rawValue;
      if (codigo) {
        onScan(codigo);
      } else {
        setError("No se detectó ningún código.");
      }
    } catch (error) {
      console.error("[barcode] Error al escanear:", error);
      setError("No se pudo abrir la cámara. Intenta de nuevo.");
    } finally {
      setEscaneando(false);
    }
  }

  return (
    <div className="w-full space-y-1">
      <form onSubmit={enviar} className="flex w-full gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{label}</span>
          <ScanBarcode
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-marino/40"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            value={valor}
            onChange={(event) => setValor(event.target.value)}
            placeholder="Escanea o escribe el código de barras..."
            className="w-full rounded-xl border border-marino/10 bg-white py-2.5 pr-3 pl-10 text-sm font-semibold text-marino outline-none transition placeholder:text-marino/35 focus:border-rojo focus:ring-2 focus:ring-rojo/15"
          />
        </label>
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-marino px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-marino-800"
        >
          Buscar
        </button>
        <button
          type="button"
          onClick={escanearConCamara}
          disabled={escaneando}
          aria-label="Escanear con cámara"
          title="Escanear con cámara"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-marino/10 bg-white text-marino/65 transition hover:bg-cielo-100 disabled:cursor-wait disabled:opacity-50"
        >
          {escaneando ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Camera className="size-4" aria-hidden="true" />
          )}
        </button>
      </form>
      {error && (
        <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-800">
          {error}
        </p>
      )}
    </div>
  );
}
