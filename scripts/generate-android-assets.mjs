import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const assetsDir = path.join(root, "assets");
const source = path.join(root, "public", "brand", "logo-mark.svg");

await mkdir(assetsDir, { recursive: true });

const icon = await sharp(source)
  .resize(1024, 1024)
  .png()
  .toBuffer();

await sharp(icon).toFile(path.join(assetsDir, "icon.png"));

const splashSize = 2732;
const splashIcon = await sharp(source)
  .resize(560, 560)
  .png()
  .toBuffer();

await sharp({
  create: {
    width: splashSize,
    height: splashSize,
    channels: 4,
    background: "#001952",
  },
})
  .composite([
    {
      input: splashIcon,
      top: Math.round((splashSize - 560) / 2),
      left: Math.round((splashSize - 560) / 2),
    },
  ])
  .png()
  .toFile(path.join(assetsDir, "splash.png"));

await sharp({
  create: {
    width: splashSize,
    height: splashSize,
    channels: 4,
    background: "#001952",
  },
})
  .composite([
    {
      input: splashIcon,
      top: Math.round((splashSize - 560) / 2),
      left: Math.round((splashSize - 560) / 2),
    },
  ])
  .png()
  .toFile(path.join(assetsDir, "splash-dark.png"));

console.log("Assets de Android generados en /assets");
