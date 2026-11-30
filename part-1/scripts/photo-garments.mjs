// Real-photo demo garments.
// Recolours garments cut out (scripts/cutout.py) of free-licence studio photos (Unsplash licence: free for commercial use,
// see assets-src/photos/CREDITS.md), then derives every colourway from the photo's own fabric
// shading so folds, seams and texture stay real.
//
//   node scripts/photo-garments.mjs            -> public/demo/photos/*.webp
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const CUT = path.resolve("assets-src/cutouts"); // produced by: python -P -E scripts/cutout.py assets-src/photos assets-src/cutouts
const OUT = path.resolve("public/demo/photos");
const WORK = 1800; // processing size (long edge)

// ---------- helpers ----------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Load a GrabCut cut-out (made by scripts/cutout.py) as separate RGB + alpha buffers. */
async function cutout(name) {
  const { data, info } = await sharp(path.join(CUT, `${name}.png`))
    .resize(WORK, WORK, { fit: "inside" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const rgb = Buffer.alloc(w * h * 3);
  const alpha = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) {
    rgb[i * 3] = data[i * 4];
    rgb[i * 3 + 1] = data[i * 4 + 1];
    rgb[i * 3 + 2] = data[i * 4 + 2];
    alpha[i] = data[i * 4 + 3];
  }
  return { rgb, alpha, w, h };
}

/**
 * Recolour using the photo's own shading: each pixel keeps its luminance deviation from the
 * garment's median, applied around the target colour. Prints (mask fn) get their own colour.
 */
function recolour({ rgb, alpha, w, h }, target, { strength = 1, print } = {}) {
  const vals = [];
  for (let i = 0; i < w * h; i += 7) if (alpha[i] > 200) vals.push(lum(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]));
  vals.sort((a, b) => a - b);
  const med = vals[(vals.length / 2) | 0] || 128;
  const spread = Math.max(18, vals[(vals.length * 0.9) | 0] - vals[(vals.length * 0.1) | 0]);
  const out = Buffer.alloc(w * h * 4);
  const base = target ? hex(target) : null;
  for (let i = 0; i < w * h; i++) {
    const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
    let col;
    const pc = print?.(i % w, (i / w) | 0, w, h);
    const tgt = pc ? hex(pc) : base;
    if (!tgt) col = [r, g, b];
    else {
      const s = ((lum(r, g, b) - med) / spread) * strength; // ~ -1..1
      const tl = lum(...tgt) / 255;
      col = tgt.map((t) => {
        // darker targets need additive light, lighter targets multiplicative shadow
        const mult = t * (1 + s * 0.42);
        const add = s * 255 * (0.1 + 0.16 * (1 - tl));
        return Math.max(0, Math.min(255, mult + add));
      });
    }
    out[i * 4] = col[0];
    out[i * 4 + 1] = col[1];
    out[i * 4 + 2] = col[2];
    out[i * 4 + 3] = alpha[i];
  }
  return out;
}

async function save(buf, w, h, name) {
  const img = sharp(buf, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 });
  const trimmed = await img.png().toBuffer({ resolveWithObject: true });
  await sharp(trimmed.data)
    .extend({ top: 20, bottom: 20, left: 20, right: 20, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 86, alphaQuality: 95 })
    .toFile(path.join(OUT, `${name}.webp`));
  // Close-up detail (collar/chest) for the product gallery.
  const tw = trimmed.info.width, th = trimmed.info.height;
  const cw = Math.round(tw * 0.56), ch = Math.round(Math.min(th * 0.5, cw * 0.95));
  await sharp(trimmed.data)
    .extract({ left: Math.round((tw - cw) / 2), top: 0, width: cw, height: ch })
    .resize({ width: 1000, withoutEnlargement: false })
    .webp({ quality: 86, alphaQuality: 95 })
    .toFile(path.join(OUT, `${name}-detail.webp`));
}

// Jersey print: sleeve stripes + varsity number rendered as SVG, then painted into the fabric
// shading by recolour() so it follows the folds like a real print.
async function jerseyPrint(cut, number, stripe) {
  let x0 = cut.w, x1 = 0, y0 = cut.h, y1 = 0;
  for (let y = 0; y < cut.h; y++)
    for (let x = 0; x < cut.w; x++)
      if (cut.alpha[y * cut.w + x] > 128) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  const bw = x1 - x0, bh = y1 - y0;
  const fs = Math.round(bh * 0.34);
  const cx = x0 + bw / 2, ty = y0 + bh * 0.6;
  const sw = bw * 0.2, sh = bh * 0.028;
  const stripes = (sx) =>
    [0.205, 0.255].map((fy) => `<rect x="${sx}" y="${y0 + bh * fy}" width="${sw}" height="${sh}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cut.w}" height="${cut.h}">
    <g fill="#fff">
      <text x="${cx}" y="${ty}" text-anchor="middle" font-family="Arial Black, Impact, Arial" font-weight="900" font-size="${fs}" letter-spacing="${-fs * 0.04}">${number}</text>
      ${stripes(x0 - sw * 0.1)}${stripes(x1 - sw * 0.9)}
    </g></svg>`;
  const mask = await sharp(Buffer.from(svg)).extractChannel(3).raw().toBuffer();
  return (x, y) => (mask[y * cut.w + x] > 110 ? stripe : null);
}

const PLAN = {
  tee: {
    colours: { white: null, cream: "#e9e3d6", sand: "#cbbfa8", olive: "#5e5f45", black: "#232325", rose: "#d7b4ad", stone: "#a9a397", navy: "#2b3446" },
    jerseys: [
      { name: "jersey-maroon", base: "#6e1f27", stripe: "#efe6d6", number: "07" },
      { name: "jersey-navy", base: "#1f2a44", stripe: "#e8e1d2", number: "07" },
      { name: "jersey-black", base: "#18181a", stripe: "#c9a96a", number: "00" },
    ],
  },
  crew: {
    colours: { white: null, sand: "#a39d94", cream: "#ddd6c3", maroon: "#7a1c26", blue: "#3f6f8f", oat: "#cdbfa5", sage: "#8e9a84", black: "#232325", olive: "#5b5d3f" },
  },
  bomber: {
    colours: { navy: null, black: "#2a2b2e", sage: "#7f8a74", oat: "#b9ab90" },
  },
  denim: {
    colours: { light: null, indigo: "#2f4468", black: "#2c2d31" },
  },
};

async function main() {
  await mkdir(OUT, { recursive: true });
  const only = process.argv[2];
  for (const [key, p] of Object.entries(PLAN)) {
    if (only && only !== key) continue;
    const cut = await cutout(key);
    for (const [c, tgt] of Object.entries(p.colours)) {
      await save(recolour(cut, tgt), cut.w, cut.h, `${key}-${c}`);
      process.stdout.write(`${key}-${c} `);
    }
    for (const j of p.jerseys ?? []) {
      await save(recolour(cut, j.base, { print: await jerseyPrint(cut, j.number, j.stripe) }), cut.w, cut.h, j.name);
      process.stdout.write(`${j.name} `);
    }
  }
  console.log("\ndone");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
