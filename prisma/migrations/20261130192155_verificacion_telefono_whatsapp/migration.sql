-- CreateEnum
CREATE TYPE "EstadoVerificacionTelefono" AS ENUM ('PENDIENTE', 'ENVIADO', 'VALIDADO', 'EXPIRADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "VerificacionTelefono" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "codigo" VARCHAR(6) NOT NULL,
    "estado" "EstadoVerificacionTelefono" NOT NULL DEFAULT 'PENDIENTE',
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "expiraEn" TIMESTAMPTZ(3) NOT NULL,
    "enviadoEn" TIMESTAMPTZ(3),
    "validadoEn" TIMESTAMPTZ(3),
    "validadoPorId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VerificacionTelefono_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VerificacionTelefono_ventaId_key" ON "VerificacionTelefono"("ventaId");

-- CreateIndex
CREATE INDEX "VerificacionTelefono_estado_expiraEn_idx" ON "VerificacionTelefono"("estado", "expiraEn");

-- CreateIndex
CREATE INDEX "VerificacionTelefono_validadoPorId_idx" ON "VerificacionTelefono"("validadoPorId");

-- AddForeignKey
ALTER TABLE "VerificacionTelefono" ADD CONSTRAINT "VerificacionTelefono_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificacionTelefono" ADD CONSTRAINT "VerificacionTelefono_validadoPorId_fkey" FOREIGN KEY ("validadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
