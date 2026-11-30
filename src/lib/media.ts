import "server-only";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { randomToken } from "./security";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export function uploadRoot() {
  return path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "storage", "uploads"));
}

export class UploadError extends Error {}

/**
 * Validates by decoding the actual bytes (never trusts the file name or MIME type),
 * strips metadata, auto-rotates, resizes and re-encodes to WebP (alpha preserved).
 * `purpose: "hero"` additionally trims transparent borders so garments fill their slot.
 */
export async function processUpload(file: File, purpose: "product" | "hero" | "brand" = "product") {
  if (!ALLOWED_MIME.has(file.type)) throw new UploadError("Only JPEG, PNG, WebP or AVIF images are allowed");
  if (file.size === 0) throw new UploadError("Empty file");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Image must be 8 MB or smaller");

  const input = Buffer.from(await file.arrayBuffer());
  let meta;
  try {
    meta = await sharp(input, { limitInputPixels: 60_000_000 }).metadata();
  } catch {
    throw new UploadError("File is not a valid image");
  }
  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) throw new UploadError("Unsupported image format");
  if (!meta.width || !meta.height || meta.width < 200 || meta.height < 200) throw new UploadError("Image must be at least 200×200 px");

  let pipeline = sharp(input, { limitInputPixels: 60_000_000 }).rotate();
  if (purpose === "hero" && meta.hasAlpha) pipeline = pipeline.trim({ threshold: 1 });
  const maxSide = purpose === "brand" ? 800 : 2000;
  const output = await pipeline
    .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84, alphaQuality: 90, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  const now = new Date();
  const rel = path.posix.join(String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, "0"), `${randomToken(12)}.webp`);
  const abs = path.join(/* turbopackIgnore: true */ uploadRoot(), rel);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, output.data, { flag: "wx" });
  return {
    url: `/media/${rel}`,
    width: output.info.width,
    height: output.info.height,
    hasAlpha: !!meta.hasAlpha,
    bytes: output.info.size,
  };
}
