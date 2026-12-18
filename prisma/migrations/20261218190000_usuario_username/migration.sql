-- Agrega usuario del sistema y permite que el correo sea opcional.
ALTER TABLE "Usuario" ADD COLUMN "username" VARCHAR(60);

-- Rellena usuarios existentes a partir del correo (parte local) o del id.
UPDATE "Usuario"
SET "username" = left(
  COALESCE(
    NULLIF(
      regexp_replace(lower(split_part("email", '@', 1)), '[^a-z0-9._-]', '', 'g'),
      ''
    ),
    'usuario-' || lower(substr("id", 1, 8))
  ),
  50
)
WHERE "username" IS NULL;

-- Resuelve duplicados agregando un sufijo estable del id.
UPDATE "Usuario" u
SET "username" = left(u."username", 50) || '-' || lower(substr(u."id", 1, 8))
WHERE EXISTS (
  SELECT 1
  FROM "Usuario" u2
  WHERE u2."username" = u."username"
    AND u2."id" < u."id"
);

ALTER TABLE "Usuario" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "Usuario_username_key" ON "Usuario"("username");

-- El correo deja de ser obligatorio.
ALTER TABLE "Usuario" ALTER COLUMN "email" DROP NOT NULL;
