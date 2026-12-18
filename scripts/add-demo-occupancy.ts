import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import {
  addDaysISO,
  getTodayISO,
  parseISODate,
  zonedDateTimeToUtc,
} from "../src/lib/datetime";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL no está definida.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(connectionString),
});

const ZONA = "America/Mexico_City";
const fecha = addDaysISO(getTodayISO(ZONA), 1);

function aLas(hora: number, minuto: number): Date {
  return zonedDateTimeToUtc(
    { ...parseISODate(fecha), hour: hora, minute: minuto },
    ZONA,
  );
}

function sumarMinutos(fechaBase: Date, minutos: number): Date {
  return new Date(fechaBase.getTime() + minutos * 60_000);
}

async function main() {
  const [clienteCarlos, clienteAna, groomer, secado, banoGato] =
    await Promise.all([
      prisma.cliente.findUnique({
        where: { telefonoWhatsapp: "+5215522222222" },
      }),
      prisma.cliente.findUnique({
        where: { telefonoWhatsapp: "+5215533333333" },
      }),
      prisma.usuario.findUnique({
        where: { email: "groomer@vetsoft.mx" },
      }),
      prisma.servicio.findUnique({
        where: { slug: "bano-secado" },
        include: { precios: true },
      }),
      prisma.servicio.findUnique({
        where: { slug: "bano-gato" },
        include: { precios: true },
      }),
    ]);

  if (!clienteCarlos || !clienteAna || !groomer || !secado || !banoGato) {
    console.warn(
      "Faltan datos demo. Ejecuta primero `npm run db:seed`.",
    );
    return;
  }

  const max = await prisma.mascota.findFirst({
    where: { clienteId: clienteCarlos.id, nombre: "Max" },
  });
  const kira = await prisma.mascota.findFirst({
    where: { clienteId: clienteAna.id, nombre: "Kira" },
  });

  if (!max || !kira) {
    console.warn("Faltan mascotas demo (Max/Kira).");
    return;
  }

  const citas = [
    {
      folio: "DEMO-0004",
      clienteId: clienteCarlos.id,
      mascotaId: max.id,
      servicio: secado,
      tamano: "GRANDE" as const,
      inicio: aLas(10, 30),
      notas: "Cita demo para mostrar ocupación simultánea.",
    },
    {
      folio: "DEMO-0005",
      clienteId: clienteAna.id,
      mascotaId: kira.id,
      servicio: banoGato,
      tamano: "CHICO" as const,
      inicio: aLas(12, 45),
      notas: "Cita demo para mostrar ocupación simultánea.",
    },
  ];

  for (const cita of citas) {
    const precio =
      cita.servicio.precios.find((item) => item.tamano === cita.tamano)
        ?.precio ?? cita.servicio.precioBase;
    const duracion =
      cita.servicio.precios.find((item) => item.tamano === cita.tamano)
        ?.duracionMinutos ?? cita.servicio.duracionMinutos;

    await prisma.cita.upsert({
      where: { folio: cita.folio },
      update: {},
      create: {
        folio: cita.folio,
        clienteId: cita.clienteId,
        mascotaId: cita.mascotaId,
        groomerId: groomer.id,
        fechaHoraInicio: cita.inicio,
        fechaHoraFin: sumarMinutos(cita.inicio, duracion),
        estado: "AGENDADA",
        origen: "ADMIN",
        notasCliente: cita.notas,
        notasInternas: cita.notas,
        totalEstimado: precio,
        servicios: {
          create: [
            {
              servicioId: cita.servicio.id,
              precio,
              duracionMinutos: duracion,
            },
          ],
        },
      },
    });
  }

  console.log(`✔ Citas demo de ocupación listas para ${fecha}`);
}

main()
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
