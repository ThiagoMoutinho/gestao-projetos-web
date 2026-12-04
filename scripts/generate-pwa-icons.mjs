/**
 * Gera ícones PWA a partir de public/brand/igepps-mark.png.
 * Uso: node scripts/generate-pwa-icons.mjs
 * Requer: sharp (devDependency).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MARK = path.join(root, "public/brand/igepps-mark.png");
const OUT = path.join(root, "public/icons");
const BG = { r: 19, g: 41, b: 79, alpha: 1 }; // #13294f

async function transparentMark() {
  const { data, info } = await sharp(MARK).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r < 36 && g < 36 && b < 36) data[i + 3] = 0;
  }
  return { data, info };
}

async function render(size, padRatio, file) {
  const { data, info } = await transparentMark();
  const content = Math.round(size * (1 - padRatio * 2));
  const markBuf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize(content, content, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: markBuf, gravity: "centre" }])
    .png()
    .toFile(path.join(OUT, file));

  console.log("wrote", file, size);
}

fs.mkdirSync(OUT, { recursive: true });
await render(192, 0.14, "icon-192.png");
await render(512, 0.14, "icon-512.png");
await render(192, 0.22, "icon-maskable-192.png");
await render(512, 0.22, "icon-maskable-512.png");
await render(180, 0.14, "apple-touch-icon.png");
await render(150, 0.16, "icon-150.png");
console.log("done");
