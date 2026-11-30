// Builds web-ready product images from the client's garment photos.
//   1. python -P -E scripts/cutout.py assets-src/client assets-src/cutouts-client client
//   2. node scripts/client-assets.mjs     -> public/demo/client/*.webp
// Cut-outs (transparent) feed the 3D hero and product cards. Photos listed in AS_SHOT are used
// with their original background (when a clean cut-out isn't possible).
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const CUT = path.resolve("assets-src/cutouts-client");
const SRC = path.resolve("assets-src/client");
const OUT = path.resolve("public/demo/client");
const TARGET = 1500; // long edge of the hero/product image

const CUTOUTS = [
  "black-hem-tee", "white-motif-tee", "spider-tee-white", "spider-tee-black", "pinstripe-shirt", "wool-jacket",
  "hoodie-sky", "hoodie-cream", "hoodie-grey", "shirt-black", "tee-better-days", "varsity-black",
];
// Shown as photographed: the white sleeves sit on a near-white wall, so no clean cut-out.
const AS_SHOT = { "varsity-maroon": { crop: [0.0, 0.04, 1.0, 0.92] } };

async function cutout(name) {
  const src = sharp(path.join(CUT, `${name}.png`)).trim({ threshold: 2 });
  const { data, info } = await src.png().toBuffer({ resolveWithObject: true });
  const scale = TARGET / Math.max(info.width, info.height);
  const main = await sharp(data)
    .resize({ width: Math.round(info.width * scale), height: Math.round(info.height * scale), kernel: "lanczos3" })
    // gentle sharpening after upscaling so fabric texture and prints stay crisp
    .sharpen({ sigma: scale > 1.4 ? 1.1 : 0.7, m1: 0.6, m2: 1.4 })
    .extend({ top: 24, bottom: 24, left: 24, right: 24, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 95, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
  await sharp(main.data).toFile(path.join(OUT, `${name}.webp`));
  // detail crop: collar / chest print
  const w = main.info.width, h = main.info.height;
  const cw = Math.round(w * 0.58), ch = Math.round(Math.min(h * 0.55, cw));
  await sharp(main.data)
    .extract({ left: Math.round((w - cw) / 2), top: Math.round(h * 0.03), width: cw, height: ch })
    .resize({ width: 1100, kernel: "lanczos3" })
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(path.join(OUT, `${name}-detail.webp`));
}

async function asShot(name, { crop }) {
  const file = path.join(SRC, `${name}.jpg`);
  const m = await sharp(file).metadata();
  const img = sharp(file).extract({
    left: Math.round(crop[0] * m.width),
    top: Math.round(crop[1] * m.height),
    width: Math.round(crop[2] * m.width),
    height: Math.round(crop[3] * m.height),
  });
  await img.clone().resize({ height: TARGET, kernel: "lanczos3" }).sharpen({ sigma: 0.7 }).webp({ quality: 86 }).toFile(path.join(OUT, `${name}.webp`));
  const s2 = await sharp(file).metadata();
  await sharp(file)
    .extract({ left: Math.round(s2.width * 0.25), top: Math.round(s2.height * 0.08), width: Math.round(s2.width * 0.5), height: Math.round(s2.height * 0.45) })
    .resize({ width: 1100, kernel: "lanczos3" })
    .webp({ quality: 86 })
    .toFile(path.join(OUT, `${name}-detail.webp`));
}

await mkdir(OUT, { recursive: true });
for (const n of CUTOUTS) {
  if (!existsSync(path.join(CUT, `${n}.png`))) throw new Error(`missing cut-out ${n}.png — run scripts/cutout.py first`);
  await cutout(n);
  process.stdout.write(`${n} `);
}
for (const [n, o] of Object.entries(AS_SHOT)) {
  await asShot(n, o);
  process.stdout.write(`${n} `);
}
console.log("\ndone");
