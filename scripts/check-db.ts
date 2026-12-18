import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL no está definida.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(connectionString),
});

async function main() {
  const [config, citas, conteos] = await Promise.all([
    prisma.configuracionNegocio.findUnique({ where: { id: 1 } }),
    prisma.cita.findMany({
      orderBy: { fechaHoraInicio: "asc" },
      select: {
        folio: true,
        fechaHoraInicio: true,
        estado: true,
        totalEstimado: true,
        mascota: { select: { nombre: true } },
        cliente: { select: { nombre: true } },
      },
    }),
    Promise.all([
      prisma.servicio.count(),
      prisma.producto.count(),
      prisma.cliente.count(),
      prisma.mascota.count(),
      prisma.usuario.count(),
    ]),
  ]);

  console.log({
    negocio: config?.nombreComercial,
    whatsapp: config?.telefonoWhatsapp,
    zonaHoraria: config?.zonaHoraria,
    citas: citas.map((cita) => ({
      ...cita,
      totalEstimado: cita.totalEstimado.toString(),
    })),
    conteos: {
      servicios: conteos[0],
      productos: conteos[1],
      clientes: conteos[2],
      mascotas: conteos[3],
      usuarios: conteos[4],
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
