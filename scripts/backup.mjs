import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const fecha = new Date()
  .toISOString()
  .replace(/[:.]/g, "-")
  .slice(0, 19);
const destino = path.join(root, "backups", fecha);

mkdirSync(destino, { recursive: true });

console.log("Respaldando base de datos...");

const dump = execFileSync(
  "docker",
  [
    "exec",
    "vetsoft-postgres",
    "pg_dump",
    "-U",
    "vetsoft",
    "-d",
    "vetsoft",
  ],
  { encoding: "buffer", maxBuffer: 1024 * 1024 * 1024 },
);

writeFileSync(path.join(destino, "vetsoft.sql"), dump);

const uploads = path.join(root, "public", "uploads");

if (existsSync(uploads)) {
  console.log("Respaldando archivos subidos...");
  cpSync(uploads, path.join(destino, "uploads"), { recursive: true });
}

console.log(`✔ Respaldo creado en ${path.relative(root, destino)}`);
