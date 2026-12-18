import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const VERSION = "v1";

function clave(): Buffer {
  const secreto = process.env.AUTH_SECRET;

  if (!secreto || secreto.length < 32) {
    throw new Error(
      "AUTH_SECRET debe existir y tener al menos 32 caracteres para cifrar credenciales.",
    );
  }

  return createHash("sha256").update(secreto).digest();
}

export function encriptarSecreto(valor: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, clave(), iv);
  const cifrado = Buffer.concat([
    cipher.update(valor, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("base64"),
    tag.toString("base64"),
    cifrado.toString("base64"),
  ].join(":");
}

export function desencriptarSecreto(
  valor: string | null | undefined,
): string | null {
  if (!valor) return null;

  const partes = valor.split(":");

  if (partes.length !== 4 || partes[0] !== VERSION) {
    return null;
  }

  try {
    const decipher = createDecipheriv(
      ALGORITHM,
      clave(),
      Buffer.from(partes[1], "base64"),
    );
    decipher.setAuthTag(Buffer.from(partes[2], "base64"));

    return Buffer.concat([
      decipher.update(Buffer.from(partes[3], "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch (error) {
    console.error("[secrets] No se pudo descifrar una credencial:", error);
    return null;
  }
}

export function enmascararSecreto(valor: string | null): string | null {
  if (!valor) return null;
  const limpio = valor.trim();

  if (!limpio) return null;
  if (limpio.length <= 4) return "••••";
  return `••••••••${limpio.slice(-4)}`;
}
