-- CreateEnum
CREATE TYPE "TipoBloqueoAgenda" AS ENUM ('VACACIONES', 'INCAPACIDAD', 'FESTIVO', 'OTRO');

-- AlterTable
ALTER TABLE "Cita" ADD COLUMN     "entregaEn" TIMESTAMPTZ(3),
ADD COLUMN     "entregaFirmaUrl" VARCHAR(500),
ADD COLUMN     "entregaFotoUrl" VARCHAR(500),
ADD COLUMN     "entregaNombre" VARCHAR(120),
ADD COLUMN     "recepcionEn" TIMESTAMPTZ(3),
ADD COLUMN     "recepcionFirmaUrl" VARCHAR(500),
ADD COLUMN     "recepcionFotoUrl" VARCHAR(500),
ADD COLUMN     "recepcionNombre" VARCHAR(120);

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "citasMaximasDia" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "BloqueoAgenda" (
    "id" TEXT NOT NULL,
    "groomerId" TEXT,
    "tipo" "TipoBloqueoAgenda" NOT NULL DEFAULT 'OTRO',
    "fechaInicio" DATE NOT NULL,
    "fechaFin" DATE NOT NULL,
    "todoElDia" BOOLEAN NOT NULL DEFAULT true,
    "horaInicio" VARCHAR(5),
    "horaFin" VARCHAR(5),
    "motivo" VARCHAR(200),
    "creadoPorId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BloqueoAgenda_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BloqueoAgenda_groomerId_fechaInicio_fechaFin_idx" ON "BloqueoAgenda"("groomerId", "fechaInicio", "fechaFin");

-- CreateIndex
CREATE INDEX "BloqueoAgenda_fechaInicio_fechaFin_idx" ON "BloqueoAgenda"("fechaInicio", "fechaFin");

-- AddForeignKey
ALTER TABLE "BloqueoAgenda" ADD CONSTRAINT "BloqueoAgenda_groomerId_fkey" FOREIGN KEY ("groomerId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloqueoAgenda" ADD CONSTRAINT "BloqueoAgenda_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
