"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { esBancoValido } from "@/lib/bancos";
import { prisma } from "@/lib/prisma";

export type CuentasState = {
  error?: string;
  success?: string;
};

type FilaCuenta = {
  id?: number;
  banco: string;
  titular: string;
  clabe: string;
  alias: string;
  activo: boolean;
};

function leerFila(formData: FormData, indice: number): FilaCuenta {
  const idTexto = String(formData.get(`id_${indice}`) ?? "").trim();

  return {
    id: idTexto ? Number(idTexto) : undefined,
    banco: String(formData.get(`banco_${indice}`) ?? "").trim(),
    titular: String(formData.get(`titular_${indice}`) ?? "").trim(),
    clabe: String(formData.get(`clabe_${indice}`) ?? "").replace(/\D/g, ""),
    alias: String(formData.get(`alias_${indice}`) ?? "").trim(),
    activo: formData.get(`activo_${indice}`) === "on",
  };
}

export async function guardarCuentas(
  _prevState: CuentasState,
  formData: FormData,
): Promise<CuentasState> {
  await requireRole(["ADMIN"]);

  const filas = [leerFila(formData, 0), leerFila(formData, 1)];

  for (const fila of filas) {
    const vacia = !fila.banco && !fila.titular && !fila.clabe;

    if (vacia) continue;

    if (!esBancoValido(fila.banco)) {
      return { error: "Selecciona un banco válido para cada cuenta." };
    }

    if (!fila.titular) {
      return { error: "Cada cuenta necesita un titular." };
    }

    if (!/^\d{18}$/.test(fila.clabe)) {
      return { error: "La CLABE debe tener exactamente 18 dígitos." };
    }
  }

  const clabes = filas
    .map((fila) => fila.clabe)
    .filter((clabe) => clabe.length > 0);

  if (new Set(clabes).size !== clabes.length) {
    return { error: "No puedes repetir la misma CLABE en las dos cuentas." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const [indice, fila] of filas.entries()) {
        const vacia = !fila.banco && !fila.titular && !fila.clabe;

        if (vacia) {
          if (fila.id) {
            await tx.cuentaTransferencia.update({
              where: { id: fila.id },
              data: { activo: false, orden: indice },
            });
          }
          continue;
        }

        const existente = await tx.cuentaTransferencia.findUnique({
          where: { clabe: fila.clabe },
        });

        if (existente && existente.id !== fila.id) {
          throw new Error("CLABE duplicada");
        }

        if (fila.id) {
          await tx.cuentaTransferencia.update({
            where: { id: fila.id },
            data: {
              banco: fila.banco,
              titular: fila.titular,
              clabe: fila.clabe,
              alias: fila.alias || null,
              activo: fila.activo,
              orden: indice,
            },
          });
        } else {
          await tx.cuentaTransferencia.create({
            data: {
              banco: fila.banco,
              titular: fila.titular,
              clabe: fila.clabe,
              alias: fila.alias || null,
              activo: fila.activo,
              orden: indice,
            },
          });
        }
      }
    });
  } catch (error) {
    console.error("[cuentas] Error al guardar:", error);
    return {
      error:
        error instanceof Error && error.message === "CLABE duplicada"
          ? "La CLABE ya está registrada en otra cuenta."
          : "No se pudieron guardar las cuentas.",
    };
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/checkout");

  return { success: "Cuentas de transferencia actualizadas." };
}
