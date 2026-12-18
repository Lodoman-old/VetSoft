import { getIntegraciones } from "@/lib/integraciones";

export type ApicepExtracted = {
  senderBank?: string;
  receiverBank?: string;
  trackingKey?: string;
  referenceNumber?: string;
  amount?: number;
  date?: string;
  senderName?: string;
  beneficiaryName?: string;
  paymentConcept?: string;
};

export type ApicepResponse = {
  validationId?: string;
  status?: "valid" | "invalid" | "pending" | "error";
  confidence?: number;
  extracted?: ApicepExtracted;
  validation?: {
    banxicoConfirmed?: boolean;
    cepStatus?: string;
    cepPreviouslyValidated?: boolean | null;
    cepDetails?: {
      beneficiaryAccount?: string;
      receiverBank?: string;
      amount?: number;
      trackingKey?: string;
    };
  };
  downloads?: {
    cepXml?: string;
    cepPdf?: string;
    originalImage?: string;
  };
  error?: string;
  missingFields?: string[];
};

export type ApicepInput = {
  clabe: string;
  banco: string;
  monto: number;
  bancoOrigen: string;
  cep?: string | null;
  imageUrl?: string | null;
  fecha?: string;
};

export async function apicepConfigurado(): Promise<boolean> {
  const { apicepApiKey } = await getIntegraciones();
  return Boolean(apicepApiKey);
}

/**
 * Valida una transferencia SPEI contra Banxico a través de APICEP.
 *
 * - Si se captura clave de rastreo, usa el modo directo (sin OCR).
 * - Si solo hay comprobante, usa OCR; requiere una URL pública HTTPS.
 */
export async function validarTransferenciaApicep(
  input: ApicepInput,
): Promise<ApicepResponse> {
  const { apicepApiKey: apiKey, apicepBaseUrl: baseUrl } =
    await getIntegraciones();

  if (!apiKey) {
    return {
      status: "pending",
      error:
        "APICEP no está configurado. El comprobante quedará en revisión manual.",
    };
  }

  const body: Record<string, unknown> = {
    system: "SPEI",
    beneficiary: {
      clabe: input.clabe,
      bank: input.banco,
    },
  };

  if (input.cep) {
    body.sender = {
      date: input.fecha ?? new Date().toISOString().slice(0, 10),
      amount: input.monto,
      bank: input.bancoOrigen,
      trackingKey: input.cep,
    };
  } else if (input.imageUrl) {
    body.imageUrl = input.imageUrl;
  } else {
    return {
      status: "error",
      error:
        "Captura la clave de rastreo o sube un comprobante para validar.",
    };
  }

  try {
    const respuesta = await fetch(`${baseUrl}/validate-transfer`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });

    const json = (await respuesta.json()) as ApicepResponse;

    if (!respuesta.ok) {
      return {
        status: "error",
        error:
          json.error ??
          `APICEP respondió ${respuesta.status}. Intenta de nuevo.`,
      };
    }

    return json;
  } catch (error) {
    console.error("[apicep] Error de validación:", error);
    return {
      status: "error",
      error:
        "No pudimos conectar con APICEP. El pedido quedará en revisión manual.",
    };
  }
}

export function transferenciaConfirmada(
  resultado: ApicepResponse,
  esperado: { monto: number; clabe: string; banco: string },
): boolean {
  if (resultado.status !== "valid") return false;
  if (resultado.validation?.banxicoConfirmed !== true) return false;

  const monto = resultado.extracted?.amount;
  if (typeof monto === "number" && monto + 0.01 < esperado.monto) {
    return false;
  }

  const bancoRecibido =
    resultado.extracted?.receiverBank ??
    resultado.validation?.cepDetails?.receiverBank;
  const cuentaRecibida = resultado.validation?.cepDetails?.beneficiaryAccount;

  if (cuentaRecibida && cuentaRecibida !== esperado.clabe) return false;
  if (
    bancoRecibido &&
    bancoRecibido.toUpperCase() !== esperado.banco.toUpperCase()
  ) {
    return false;
  }

  return true;
}
