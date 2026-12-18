-- AlterTable
ALTER TABLE "ConfiguracionIntegraciones" ADD COLUMN     "r2AccessKeyIdCifrada" TEXT,
ADD COLUMN     "r2AccountId" VARCHAR(80),
ADD COLUMN     "r2Activo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "r2Bucket" VARCHAR(120),
ADD COLUMN     "r2Endpoint" VARCHAR(200),
ADD COLUMN     "r2PublicBaseUrl" VARCHAR(300),
ADD COLUMN     "r2SecretAccessKeyCifrada" TEXT;
