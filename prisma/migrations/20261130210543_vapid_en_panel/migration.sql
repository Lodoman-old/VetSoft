-- AlterTable
ALTER TABLE "ConfiguracionIntegraciones" ADD COLUMN     "vapidPrivateKeyCifrada" TEXT,
ADD COLUMN     "vapidPublicKey" VARCHAR(300),
ADD COLUMN     "vapidSubject" VARCHAR(200);
