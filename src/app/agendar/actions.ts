"use server";

import { z } from "zod";
import { getDisponibilidad, type Disponibilidad } from "@/lib/agenda";

const solicitudSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duracion: z.coerce.number().int().min(15).max(480),
  groomerId: z.string().nullish(),
});

export type RespuestaDisponibilidad =
  | Disponibilidad
  | { error: string };

export async function consultarDisponibilidad(input: {
  fecha: string;
  duracion: number;
  groomerId?: string | null;
}): Promise<RespuestaDisponibilidad> {
  const parsed = solicitudSchema.safeParse(input);

  if (!parsed.success) {
    return { error: "No pudimos interpretar la fecha o la duración." };
  }

  try {
    return await getDisponibilidad(
      parsed.data.fecha,
      parsed.data.duracion,
      parsed.data.groomerId,
    );
  } catch (error) {
    console.error("[agenda] Error al calcular disponibilidad:", error);
    return {
      error:
        "No pudimos consultar la disponibilidad. Intenta de nuevo en un momento.",
    };
  }
}
