-- CreateTable
CREATE TABLE "ConfiguracionIntegraciones" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "apicepApiKeyCifrada" TEXT,
    "apicepBaseUrl" VARCHAR(200),
    "firebaseProjectId" VARCHAR(120),
    "firebaseApiKey" VARCHAR(300),
    "firebaseSenderId" VARCHAR(80),
    "firebaseServiceAccountCifrada" TEXT,
    "firebaseServiceAccountEmail" VARCHAR(220),
    "googleServicesJsonCifrada" TEXT,
    "googleServicesProjectId" VARCHAR(120),
    "googleServicesPackage" VARCHAR(160),
    "actualizadoPorId" VARCHAR(40),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ConfiguracionIntegraciones_pkey" PRIMARY KEY ("id")
);
