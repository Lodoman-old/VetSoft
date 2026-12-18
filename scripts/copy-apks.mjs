import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const variants = process.argv.slice(2);
const seleccionados = variants.length > 0 ? variants : ["debug", "release"];

await mkdir(dist, { recursive: true });

for (const variant of seleccionados) {
  const origen = path.join(
    root,
    "android",
    "app",
    "build",
    "outputs",
    "apk",
    variant,
    variant === "debug" ? "app-debug.apk" : "app-release.apk",
  );
  const destino = path.join(
    dist,
    variant === "debug" ? "VetSoft-debug.apk" : "VetSoft-release.apk",
  );

  try {
    await copyFile(origen, destino);
    console.log(`✔ ${path.relative(root, destino)}`);
  } catch {
    console.warn(`⚠ No se encontró el APK ${variant}.`);
  }
}
