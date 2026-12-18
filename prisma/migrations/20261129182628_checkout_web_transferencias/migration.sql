-- CreateEnum
CREATE TYPE "CanalVenta" AS ENUM ('POS', 'TIENDA', 'WHATSAPP');

-- AlterTable
ALTER TABLE "Venta" ADD COLUMN     "apicepRespuesta" JSONB,
ADD COLUMN     "apicepStatus" VARCHAR(30),
ADD COLUMN     "apicepValidationId" VARCHAR(100),
ADD COLUMN     "bancoOrigen" VARCHAR(80),
ADD COLUMN     "canal" "CanalVenta" NOT NULL DEFAULT 'POS',
ADD COLUMN     "cep" VARCHAR(50),
ADD COLUMN     "comprobanteUrl" VARCHAR(500),
ADD COLUMN     "cuentaTransferenciaId" INTEGER;

-- CreateTable
CREATE TABLE "CuentaTransferencia" (
    "id" SERIAL NOT NULL,
    "banco" VARCHAR(80) NOT NULL,
    "titular" VARCHAR(160) NOT NULL,
    "clabe" VARCHAR(18) NOT NULL,
    "alias" VARCHAR(80),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CuentaTransferencia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CuentaTransferencia_clabe_key" ON "CuentaTransferencia"("clabe");

-- CreateIndex
CREATE INDEX "Venta_canal_fechaVenta_idx" ON "Venta"("canal", "fechaVenta");

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_cuentaTransferenciaId_fkey" FOREIGN KEY ("cuentaTransferenciaId") REFERENCES "CuentaTransferencia"("id") ON DELETE SET NULL ON UPDATE CASCADE;
