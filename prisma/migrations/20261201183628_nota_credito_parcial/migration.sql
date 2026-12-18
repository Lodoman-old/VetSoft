-- CreateEnum
CREATE TYPE "TipoNotaCredito" AS ENUM ('TOTAL', 'PARCIAL');

-- CreateEnum
CREATE TYPE "EstadoNotaCredito" AS ENUM ('PENDIENTE', 'APLICADA', 'CANCELADA');

-- AlterTable
ALTER TABLE "NotaCredito" ADD COLUMN     "aplicadaEn" TIMESTAMPTZ(3),
ADD COLUMN     "citaId" TEXT,
ADD COLUMN     "estado" "EstadoNotaCredito" NOT NULL DEFAULT 'APLICADA',
ADD COLUMN     "tipo" "TipoNotaCredito" NOT NULL DEFAULT 'TOTAL';

-- CreateIndex
CREATE INDEX "NotaCredito_citaId_idx" ON "NotaCredito"("citaId");

-- AddForeignKey
ALTER TABLE "NotaCredito" ADD CONSTRAINT "NotaCredito_citaId_fkey" FOREIGN KEY ("citaId") REFERENCES "Cita"("id") ON DELETE SET NULL ON UPDATE CASCADE;
