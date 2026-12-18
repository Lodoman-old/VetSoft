import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GroomerForm } from "../groomer-form";

export const metadata: Metadata = { title: "Editar groomer" };

export default async function EditarGroomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["ADMIN"]);

  const { id } = await params;
  const groomer = await prisma.usuario.findFirst({
    where: { id, rol: "GROOMER" },
    include: { horariosGroomer: true },
  });

  if (!groomer) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
          Equipo
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Editar groomer
        </h1>
        <p className="mt-1 text-sm font-semibold text-marino/65">
          {groomer.nombre}
        </p>
      </div>

      <GroomerForm
        groomer={{
          id: groomer.id,
          nombre: groomer.nombre,
          username: groomer.username,
          email: groomer.email,
          telefono: groomer.telefono,
          comision: groomer.comisionPorcentaje.toNumber(),
          citasMaximasDia: groomer.citasMaximasDia,
          activo: groomer.activo,
          horarios: groomer.horariosGroomer.map((horario) => ({
            diaSemana: horario.diaSemana,
            abre: horario.abre,
            cierra: horario.cierra,
            cerrado: horario.cerrado,
            comidaInicio: horario.comidaInicio,
            comidaFin: horario.comidaFin,
          })),
        }}
      />
    </div>
  );
}
