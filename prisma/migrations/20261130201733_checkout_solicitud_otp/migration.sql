-- CreateEnum
CREATE TYPE "MetodoCheckout" AS ENUM ('EFECTIVO', 'TRANSFERENCIA');

-- CreateEnum
CREATE TYPE "EstadoSolicitudCheckout" AS ENUM ('PENDIENTE', 'ENVIADA', 'CONFIRMADA', 'EXPIRADA', 'CANCELADA');

-- CreateTable
CREATE TABLE "SolicitudCheckout" (
    "id" TEXT NOT NULL,
    "folio" VARCHAR(24) NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "telefono" VARCHAR(30) NOT NULL,
    "metodo" "MetodoCheckout" NOT NULL,
    "bancoOrigen" VARCHAR(80),
    "cuentaTransferenciaId" INTEGER,
    "cep" VARCHAR(50),
    "notas" TEXT,
    "resumen" TEXT NOT NULL,
    "subtotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "datos" JSONB NOT NULL,
    "comprobanteUrl" VARCHAR(500),
    "apicepStatus" VARCHAR(30),
    "apicepValidationId" VARCHAR(100),
    "apicepRespuesta" JSONB,
    "pagoValidado" BOOLEAN NOT NULL DEFAULT false,
    "estado" "EstadoSolicitudCheckout" NOT NULL DEFAULT 'PENDIENTE',
    "codigo" VARCHAR(6) NOT NULL,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "expiraEn" TIMESTAMPTZ(3) NOT NULL,
    "enviadoEn" TIMESTAMPTZ(3),
    "validadoEn" TIMESTAMPTZ(3),
    "ventaId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "SolicitudCheckout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReservaTemporal" (
    "id" TEXT NOT NULL,
    "solicitudId" TEXT NOT NULL,
    "groomerId" TEXT,
    "fechaHoraInicio" TIMESTAMPTZ(3) NOT NULL,
    "fechaHoraFin" TIMESTAMPTZ(3) NOT NULL,
    "expiraEn" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReservaTemporal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReservaStock" (
    "id" TEXT NOT NULL,
    "solicitudId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "expiraEn" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReservaStock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SolicitudCheckout_folio_key" ON "SolicitudCheckout"("folio");

-- CreateIndex
CREATE UNIQUE INDEX "SolicitudCheckout_ventaId_key" ON "SolicitudCheckout"("ventaId");

-- CreateIndex
CREATE INDEX "SolicitudCheckout_estado_expiraEn_idx" ON "SolicitudCheckout"("estado", "expiraEn");

-- CreateIndex
CREATE INDEX "SolicitudCheckout_telefono_idx" ON "SolicitudCheckout"("telefono");

-- CreateIndex
CREATE INDEX "SolicitudCheckout_createdAt_idx" ON "SolicitudCheckout"("createdAt");

-- CreateIndex
CREATE INDEX "ReservaTemporal_solicitudId_idx" ON "ReservaTemporal"("solicitudId");

-- CreateIndex
CREATE INDEX "ReservaTemporal_expiraEn_idx" ON "ReservaTemporal"("expiraEn");

-- CreateIndex
CREATE INDEX "ReservaTemporal_groomerId_fechaHoraInicio_fechaHoraFin_idx" ON "ReservaTemporal"("groomerId", "fechaHoraInicio", "fechaHoraFin");

-- CreateIndex
CREATE INDEX "ReservaStock_productoId_idx" ON "ReservaStock"("productoId");

-- CreateIndex
CREATE INDEX "ReservaStock_expiraEn_idx" ON "ReservaStock"("expiraEn");

-- CreateIndex
CREATE UNIQUE INDEX "ReservaStock_solicitudId_productoId_key" ON "ReservaStock"("solicitudId", "productoId");

-- AddForeignKey
ALTER TABLE "SolicitudCheckout" ADD CONSTRAINT "SolicitudCheckout_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SolicitudCheckout" ADD CONSTRAINT "SolicitudCheckout_cuentaTransferenciaId_fkey" FOREIGN KEY ("cuentaTransferenciaId") REFERENCES "CuentaTransferencia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservaTemporal" ADD CONSTRAINT "ReservaTemporal_solicitudId_fkey" FOREIGN KEY ("solicitudId") REFERENCES "SolicitudCheckout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservaTemporal" ADD CONSTRAINT "ReservaTemporal_groomerId_fkey" FOREIGN KEY ("groomerId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservaStock" ADD CONSTRAINT "ReservaStock_solicitudId_fkey" FOREIGN KEY ("solicitudId") REFERENCES "SolicitudCheckout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservaStock" ADD CONSTRAINT "ReservaStock_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
