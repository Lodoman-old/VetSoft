-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ADMIN', 'GROOMER', 'CASHIER');

-- CreateEnum
CREATE TYPE "Especie" AS ENUM ('PERRO', 'GATO', 'OTRO');

-- CreateEnum
CREATE TYPE "TamanoMascota" AS ENUM ('CHICO', 'MEDIANO', 'GRANDE', 'GIGANTE');

-- CreateEnum
CREATE TYPE "SexoMascota" AS ENUM ('MACHO', 'HEMBRA');

-- CreateEnum
CREATE TYPE "CategoriaServicio" AS ENUM ('GROOMING', 'ESTETICA', 'EXTRA', 'PAQUETE', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoCita" AS ENUM ('AGENDADA', 'EN_RECEPCION', 'EN_PROCESO', 'LISTA_ENTREGA', 'COBRADA', 'CANCELADA', 'NO_ASISTIO');

-- CreateEnum
CREATE TYPE "OrigenCita" AS ENUM ('PORTAL', 'ADMIN', 'POS', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "EstadoVenta" AS ENUM ('PAGADA', 'PENDIENTE', 'CANCELADA', 'REEMBOLSADA');

-- CreateEnum
CREATE TYPE "TipoLineaVenta" AS ENUM ('SERVICIO', 'PRODUCTO', 'EXTRA', 'PAQUETE');

-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'PAQUETE_PREPAGADO');

-- CreateEnum
CREATE TYPE "EstadoCorteCaja" AS ENUM ('ABIERTA', 'CERRADA');

-- CreateEnum
CREATE TYPE "TipoMovimientoInventario" AS ENUM ('ENTRADA', 'SALIDA', 'AJUSTE', 'VENTA', 'CONSUMO_INTERNO', 'DEVOLUCION');

-- CreateEnum
CREATE TYPE "PlataformaPush" AS ENUM ('WEB', 'IOS', 'ANDROID');

-- CreateTable
CREATE TABLE "ConfiguracionNegocio" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nombreComercial" VARCHAR(120) NOT NULL,
    "eslogan" VARCHAR(160),
    "descripcion" TEXT,
    "razonSocial" VARCHAR(180),
    "rfc" VARCHAR(13),
    "regimenFiscal" VARCHAR(120),
    "logoUrl" VARCHAR(500),
    "faviconUrl" VARCHAR(500),
    "telefono" VARCHAR(30),
    "telefonoWhatsapp" VARCHAR(30) NOT NULL,
    "email" VARCHAR(160),
    "sitioWeb" VARCHAR(200),
    "direccion" VARCHAR(250),
    "colonia" VARCHAR(120),
    "ciudad" VARCHAR(120),
    "estado" VARCHAR(120),
    "codigoPostal" VARCHAR(10),
    "pais" VARCHAR(80) NOT NULL DEFAULT 'México',
    "moneda" VARCHAR(3) NOT NULL DEFAULT 'MXN',
    "zonaHoraria" VARCHAR(64) NOT NULL DEFAULT 'America/Mexico_City',
    "leyendaTicket" TEXT,
    "politicaCancelacion" TEXT,
    "redesSociales" JSONB,
    "capacidadSimultanea" INTEGER NOT NULL DEFAULT 2,
    "duracionBloqueMinutos" INTEGER NOT NULL DEFAULT 30,
    "anticipacionMinimaMinutos" INTEGER NOT NULL DEFAULT 60,
    "diasMaximosReserva" INTEGER NOT NULL DEFAULT 60,
    "pushActivo" BOOLEAN NOT NULL DEFAULT true,
    "horasRecordatorioPush" INTEGER[] DEFAULT ARRAY[24, 2]::INTEGER[],
    "whatsappRecordatorioActivo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ConfiguracionNegocio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioAtencion" (
    "id" SERIAL NOT NULL,
    "configuracionId" INTEGER NOT NULL DEFAULT 1,
    "diaSemana" INTEGER NOT NULL,
    "abre" VARCHAR(5) NOT NULL DEFAULT '09:00',
    "cierra" VARCHAR(5) NOT NULL DEFAULT '19:00',
    "cerrado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "HorarioAtencion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiaCerrado" (
    "id" SERIAL NOT NULL,
    "configuracionId" INTEGER NOT NULL DEFAULT 1,
    "fecha" DATE NOT NULL,
    "motivo" VARCHAR(200),

    CONSTRAINT "DiaCerrado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BannerHome" (
    "id" SERIAL NOT NULL,
    "configuracionId" INTEGER NOT NULL DEFAULT 1,
    "titulo" VARCHAR(120) NOT NULL,
    "subtitulo" VARCHAR(200),
    "imagenUrl" VARCHAR(500) NOT NULL,
    "enlace" VARCHAR(300),
    "textoBoton" VARCHAR(60),
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "vigenciaDesde" DATE,
    "vigenciaHasta" DATE,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BannerHome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "telefono" VARCHAR(30),
    "passwordHash" VARCHAR(255) NOT NULL,
    "pinHash" VARCHAR(255),
    "rol" "RolUsuario" NOT NULL DEFAULT 'CASHIER',
    "avatarUrl" VARCHAR(500),
    "comisionPorcentaje" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimoAcceso" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "apellidos" VARCHAR(120),
    "telefonoWhatsapp" VARCHAR(30) NOT NULL,
    "email" VARCHAR(160),
    "fechaNacimiento" DATE,
    "aceptaPromociones" BOOLEAN NOT NULL DEFAULT false,
    "comoNosConocio" VARCHAR(120),
    "notas" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mascota" (
    "id" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "especie" "Especie" NOT NULL DEFAULT 'PERRO',
    "raza" VARCHAR(120),
    "tamano" "TamanoMascota" NOT NULL DEFAULT 'MEDIANO',
    "sexo" "SexoMascota",
    "fechaNacimiento" DATE,
    "pesoKg" DECIMAL(5,2),
    "color" VARCHAR(80),
    "fotoUrl" VARCHAR(500),
    "alergias" TEXT,
    "condicionesMedicas" TEXT,
    "agresivo" BOOLEAN NOT NULL DEFAULT false,
    "notasGrooming" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Mascota_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Servicio" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "descripcion" TEXT,
    "categoria" "CategoriaServicio" NOT NULL DEFAULT 'GROOMING',
    "precioBase" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "duracionMinutos" INTEGER NOT NULL DEFAULT 60,
    "especies" "Especie"[] DEFAULT ARRAY['PERRO']::"Especie"[],
    "requiereCita" BOOLEAN NOT NULL DEFAULT true,
    "imagenUrl" VARCHAR(500),
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Servicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServicioPrecioTamano" (
    "id" SERIAL NOT NULL,
    "servicioId" TEXT NOT NULL,
    "tamano" "TamanoMascota" NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,
    "duracionMinutos" INTEGER NOT NULL,

    CONSTRAINT "ServicioPrecioTamano_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CategoriaProducto" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "descripcion" TEXT,
    "imagenUrl" VARCHAR(500),
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CategoriaProducto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Producto" (
    "id" TEXT NOT NULL,
    "categoriaId" INTEGER,
    "sku" VARCHAR(60) NOT NULL,
    "codigoBarras" VARCHAR(80),
    "nombre" VARCHAR(160) NOT NULL,
    "descripcion" TEXT,
    "precioVenta" DECIMAL(10,2) NOT NULL,
    "precioComparativo" DECIMAL(10,2),
    "costo" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "stockMinimo" INTEGER NOT NULL DEFAULT 5,
    "unidad" VARCHAR(30) NOT NULL DEFAULT 'pieza',
    "imagenUrl" VARCHAR(500),
    "esInsumo" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cita" (
    "id" TEXT NOT NULL,
    "folio" VARCHAR(24) NOT NULL,
    "clienteId" TEXT NOT NULL,
    "mascotaId" TEXT NOT NULL,
    "groomerId" TEXT,
    "fechaHoraInicio" TIMESTAMPTZ(3) NOT NULL,
    "fechaHoraFin" TIMESTAMPTZ(3) NOT NULL,
    "estado" "EstadoCita" NOT NULL DEFAULT 'AGENDADA',
    "origen" "OrigenCita" NOT NULL DEFAULT 'PORTAL',
    "notasCliente" TEXT,
    "notasInternas" TEXT,
    "totalEstimado" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalFinal" DECIMAL(10,2),
    "recordatorioInicialEnviado" BOOLEAN NOT NULL DEFAULT false,
    "recordatorioFinalEnviado" BOOLEAN NOT NULL DEFAULT false,
    "motivoCancelacion" VARCHAR(250),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Cita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CitaServicio" (
    "id" TEXT NOT NULL,
    "citaId" TEXT NOT NULL,
    "servicioId" TEXT NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,
    "duracionMinutos" INTEGER NOT NULL,
    "completado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CitaServicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Venta" (
    "id" TEXT NOT NULL,
    "folio" VARCHAR(24) NOT NULL,
    "clienteId" TEXT,
    "citaId" TEXT,
    "usuarioId" TEXT NOT NULL,
    "corteCajaId" TEXT,
    "estado" "EstadoVenta" NOT NULL DEFAULT 'PAGADA',
    "subtotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "descuento" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "impuesto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "notas" TEXT,
    "fechaVenta" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Venta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VentaDetalle" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "tipo" "TipoLineaVenta" NOT NULL,
    "servicioId" TEXT,
    "productoId" TEXT,
    "descripcion" VARCHAR(200) NOT NULL,
    "cantidad" INTEGER NOT NULL DEFAULT 1,
    "precioUnitario" DECIMAL(10,2) NOT NULL,
    "costoUnitario" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "descuento" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "subtotal" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "VentaDetalle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PagoVenta" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "metodo" "MetodoPago" NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "referencia" VARCHAR(120),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PagoVenta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CorteCaja" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "estado" "EstadoCorteCaja" NOT NULL DEFAULT 'ABIERTA',
    "fechaApertura" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaCierre" TIMESTAMPTZ(3),
    "fondoInicial" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalEfectivo" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalTarjeta" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalTransferencia" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalPaquetes" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalVentas" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "efectivoContado" DECIMAL(10,2),
    "diferencia" DECIMAL(10,2),
    "notasApertura" TEXT,
    "notasCierre" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CorteCaja_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovimientoInventario" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "usuarioId" TEXT,
    "tipo" "TipoMovimientoInventario" NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "stockAnterior" INTEGER NOT NULL,
    "stockNuevo" INTEGER NOT NULL,
    "costoUnitario" DECIMAL(10,2),
    "motivo" VARCHAR(200),
    "referencia" VARCHAR(120),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MovimientoInventario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "clienteId" TEXT,
    "usuarioId" TEXT,
    "endpoint" VARCHAR(512) NOT NULL,
    "p256dh" VARCHAR(255) NOT NULL,
    "auth" VARCHAR(255) NOT NULL,
    "plataforma" "PlataformaPush" NOT NULL DEFAULT 'WEB',
    "userAgent" VARCHAR(300),
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "ultimoUsoEn" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HorarioAtencion_configuracionId_diaSemana_key" ON "HorarioAtencion"("configuracionId", "diaSemana");

-- CreateIndex
CREATE UNIQUE INDEX "DiaCerrado_configuracionId_fecha_key" ON "DiaCerrado"("configuracionId", "fecha");

-- CreateIndex
CREATE INDEX "BannerHome_configuracionId_activo_orden_idx" ON "BannerHome"("configuracionId", "activo", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "Usuario_rol_activo_idx" ON "Usuario"("rol", "activo");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_telefonoWhatsapp_key" ON "Cliente"("telefonoWhatsapp");

-- CreateIndex
CREATE INDEX "Cliente_nombre_idx" ON "Cliente"("nombre");

-- CreateIndex
CREATE INDEX "Mascota_clienteId_idx" ON "Mascota"("clienteId");

-- CreateIndex
CREATE INDEX "Mascota_nombre_idx" ON "Mascota"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Servicio_slug_key" ON "Servicio"("slug");

-- CreateIndex
CREATE INDEX "Servicio_categoria_activo_orden_idx" ON "Servicio"("categoria", "activo", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "ServicioPrecioTamano_servicioId_tamano_key" ON "ServicioPrecioTamano"("servicioId", "tamano");

-- CreateIndex
CREATE UNIQUE INDEX "CategoriaProducto_slug_key" ON "CategoriaProducto"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Producto_sku_key" ON "Producto"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "Producto_codigoBarras_key" ON "Producto"("codigoBarras");

-- CreateIndex
CREATE INDEX "Producto_categoriaId_activo_idx" ON "Producto"("categoriaId", "activo");

-- CreateIndex
CREATE INDEX "Producto_nombre_idx" ON "Producto"("nombre");

-- CreateIndex
CREATE INDEX "Producto_stock_stockMinimo_idx" ON "Producto"("stock", "stockMinimo");

-- CreateIndex
CREATE UNIQUE INDEX "Cita_folio_key" ON "Cita"("folio");

-- CreateIndex
CREATE INDEX "Cita_fechaHoraInicio_estado_idx" ON "Cita"("fechaHoraInicio", "estado");

-- CreateIndex
CREATE INDEX "Cita_groomerId_fechaHoraInicio_idx" ON "Cita"("groomerId", "fechaHoraInicio");

-- CreateIndex
CREATE INDEX "Cita_clienteId_fechaHoraInicio_idx" ON "Cita"("clienteId", "fechaHoraInicio");

-- CreateIndex
CREATE INDEX "Cita_mascotaId_idx" ON "Cita"("mascotaId");

-- CreateIndex
CREATE INDEX "CitaServicio_citaId_idx" ON "CitaServicio"("citaId");

-- CreateIndex
CREATE INDEX "CitaServicio_servicioId_idx" ON "CitaServicio"("servicioId");

-- CreateIndex
CREATE UNIQUE INDEX "Venta_folio_key" ON "Venta"("folio");

-- CreateIndex
CREATE UNIQUE INDEX "Venta_citaId_key" ON "Venta"("citaId");

-- CreateIndex
CREATE INDEX "Venta_fechaVenta_idx" ON "Venta"("fechaVenta");

-- CreateIndex
CREATE INDEX "Venta_usuarioId_fechaVenta_idx" ON "Venta"("usuarioId", "fechaVenta");

-- CreateIndex
CREATE INDEX "Venta_corteCajaId_idx" ON "Venta"("corteCajaId");

-- CreateIndex
CREATE INDEX "Venta_clienteId_idx" ON "Venta"("clienteId");

-- CreateIndex
CREATE INDEX "VentaDetalle_ventaId_idx" ON "VentaDetalle"("ventaId");

-- CreateIndex
CREATE INDEX "VentaDetalle_productoId_idx" ON "VentaDetalle"("productoId");

-- CreateIndex
CREATE INDEX "VentaDetalle_servicioId_idx" ON "VentaDetalle"("servicioId");

-- CreateIndex
CREATE INDEX "PagoVenta_ventaId_idx" ON "PagoVenta"("ventaId");

-- CreateIndex
CREATE INDEX "PagoVenta_metodo_createdAt_idx" ON "PagoVenta"("metodo", "createdAt");

-- CreateIndex
CREATE INDEX "CorteCaja_usuarioId_estado_idx" ON "CorteCaja"("usuarioId", "estado");

-- CreateIndex
CREATE INDEX "CorteCaja_fechaApertura_idx" ON "CorteCaja"("fechaApertura");

-- CreateIndex
CREATE INDEX "MovimientoInventario_productoId_createdAt_idx" ON "MovimientoInventario"("productoId", "createdAt");

-- CreateIndex
CREATE INDEX "MovimientoInventario_tipo_createdAt_idx" ON "MovimientoInventario"("tipo", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_clienteId_activa_idx" ON "PushSubscription"("clienteId", "activa");

-- CreateIndex
CREATE INDEX "PushSubscription_usuarioId_activa_idx" ON "PushSubscription"("usuarioId", "activa");

-- AddForeignKey
ALTER TABLE "HorarioAtencion" ADD CONSTRAINT "HorarioAtencion_configuracionId_fkey" FOREIGN KEY ("configuracionId") REFERENCES "ConfiguracionNegocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaCerrado" ADD CONSTRAINT "DiaCerrado_configuracionId_fkey" FOREIGN KEY ("configuracionId") REFERENCES "ConfiguracionNegocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BannerHome" ADD CONSTRAINT "BannerHome_configuracionId_fkey" FOREIGN KEY ("configuracionId") REFERENCES "ConfiguracionNegocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mascota" ADD CONSTRAINT "Mascota_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicioPrecioTamano" ADD CONSTRAINT "ServicioPrecioTamano_servicioId_fkey" FOREIGN KEY ("servicioId") REFERENCES "Servicio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "CategoriaProducto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_mascotaId_fkey" FOREIGN KEY ("mascotaId") REFERENCES "Mascota"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_groomerId_fkey" FOREIGN KEY ("groomerId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CitaServicio" ADD CONSTRAINT "CitaServicio_citaId_fkey" FOREIGN KEY ("citaId") REFERENCES "Cita"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CitaServicio" ADD CONSTRAINT "CitaServicio_servicioId_fkey" FOREIGN KEY ("servicioId") REFERENCES "Servicio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_citaId_fkey" FOREIGN KEY ("citaId") REFERENCES "Cita"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_corteCajaId_fkey" FOREIGN KEY ("corteCajaId") REFERENCES "CorteCaja"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VentaDetalle" ADD CONSTRAINT "VentaDetalle_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VentaDetalle" ADD CONSTRAINT "VentaDetalle_servicioId_fkey" FOREIGN KEY ("servicioId") REFERENCES "Servicio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VentaDetalle" ADD CONSTRAINT "VentaDetalle_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PagoVenta" ADD CONSTRAINT "PagoVenta_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CorteCaja" ADD CONSTRAINT "CorteCaja_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
