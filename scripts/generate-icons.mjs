import { copyFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const brandDir = path.join(root, "public", "brand");
const appDir = path.join(root, "src", "app");
const source = await readFile(path.join(brandDir, "logo-mark.svg"));

await mkdir(brandDir, { recursive: true });

await sharp(source)
  .resize(192, 192)
  .png()
  .toFile(path.join(brandDir, "icon-192.png"));

await sharp(source)
  .resize(512, 512)
  .png()
  .toFile(path.join(brandDir, "icon-512.png"));

// Maskable: fondo completo y zona segura alrededor del isotipo.
await sharp(source)
  .resize(360, 360)
  .extend({
    top: 76,
    right: 76,
    bottom: 76,
    left: 76,
    background: "#001952",
  })
  .png()
  .toFile(path.join(brandDir, "maskable-512.png"));

await sharp(source)
  .resize(180, 180)
  .png()
  .toFile(path.join(brandDir, "apple-touch-icon.png"));

await copyFile(
  path.join(brandDir, "icon-192.png"),
  path.join(appDir, "icon.png"),
);

await copyFile(
  path.join(brandDir, "apple-touch-icon.png"),
  path.join(appDir, "apple-icon.png"),
);

console.log("Iconos PWA generados en public/brand y src/app");
