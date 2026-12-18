-- CreateTable
CREATE TABLE "HorarioGroomer" (
    "id" SERIAL NOT NULL,
    "groomerId" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "abre" VARCHAR(5) NOT NULL DEFAULT '09:00',
    "cierra" VARCHAR(5) NOT NULL DEFAULT '19:00',
    "cerrado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "HorarioGroomer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HorarioGroomer_groomerId_idx" ON "HorarioGroomer"("groomerId");

-- CreateIndex
CREATE UNIQUE INDEX "HorarioGroomer_groomerId_diaSemana_key" ON "HorarioGroomer"("groomerId", "diaSemana");

-- AddForeignKey
ALTER TABLE "HorarioGroomer" ADD CONSTRAINT "HorarioGroomer_groomerId_fkey" FOREIGN KEY ("groomerId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
