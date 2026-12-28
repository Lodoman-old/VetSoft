-- CreateEnum
CREATE TYPE "MetodoPagoGasto" AS ENUM ('EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO');

-- AlterTable
ALTER TABLE "CorteCaja" ADD COLUMN "totalGastosEfectivo" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Gasto" (
    "id" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "descripcion" VARCHAR(300) NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "metodoPago" "MetodoPagoGasto" NOT NULL DEFAULT 'EFECTIVO',
    "usuarioId" TEXT NOT NULL,
    "corteCajaId" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Gasto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Gasto_fecha_idx" ON "Gasto"("fecha");

-- CreateIndex
CREATE INDEX "Gasto_usuarioId_fecha_idx" ON "Gasto"("usuarioId", "fecha");

-- CreateIndex
CREATE INDEX "Gasto_corteCajaId_idx" ON "Gasto"("corteCajaId");

-- CreateIndex
CREATE INDEX "Gasto_metodoPago_fecha_idx" ON "Gasto"("metodoPago", "fecha");

-- AddForeignKey
ALTER TABLE "Gasto" ADD CONSTRAINT "Gasto_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Gasto" ADD CONSTRAINT "Gasto_corteCajaId_fkey" FOREIGN KEY ("corteCajaId") REFERENCES "CorteCaja"("id") ON DELETE SET NULL ON UPDATE CASCADE;
