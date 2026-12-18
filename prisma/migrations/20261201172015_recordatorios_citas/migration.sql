-- CreateEnum
CREATE TYPE "TipoRecordatorio" AS ENUM ('INICIAL', 'FINAL');

-- CreateEnum
CREATE TYPE "EstadoRecordatorio" AS ENUM ('PENDIENTE', 'ENVIADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "RecordatorioCita" (
    "id" TEXT NOT NULL,
    "citaId" TEXT NOT NULL,
    "tipo" "TipoRecordatorio" NOT NULL,
    "estado" "EstadoRecordatorio" NOT NULL DEFAULT 'PENDIENTE',
    "programadoPara" TIMESTAMPTZ(3) NOT NULL,
    "enviadoEn" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecordatorioCita_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecordatorioCita_estado_programadoPara_idx" ON "RecordatorioCita"("estado", "programadoPara");

-- CreateIndex
CREATE INDEX "RecordatorioCita_citaId_idx" ON "RecordatorioCita"("citaId");

-- CreateIndex
CREATE UNIQUE INDEX "RecordatorioCita_citaId_tipo_key" ON "RecordatorioCita"("citaId", "tipo");

-- AddForeignKey
ALTER TABLE "RecordatorioCita" ADD CONSTRAINT "RecordatorioCita_citaId_fkey" FOREIGN KEY ("citaId") REFERENCES "Cita"("id") ON DELETE CASCADE ON UPDATE CASCADE;
