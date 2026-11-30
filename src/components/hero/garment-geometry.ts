"use client";
import * as THREE from "three";

/**
 * Builds a soft, inflated garment volume from ANY transparent product image.
 *
 * The image's alpha channel is turned into a distance field (how far each pixel
 * is from the garment's outline). A dense plane is then pushed forward by that
 * distance, so the cut-out gets a rounded, pillowy body that catches light like
 * fabric. Because the shape is derived from the image itself, a client's real
 * T-shirt / hoodie / jacket photo works without any modelling.
 */

const cache = new Map<string, Promise<GarmentShape>>();

export type GarmentShape = {
  texture: THREE.Texture;
  aspect: number; // width / height
  field: Float32Array; // normalised 0..1 distance field
  fw: number;
  fh: number;
};

const FIELD = 128;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${url}`));
    img.src = url;
  });
}

/** Two-pass chamfer distance transform (fast, good enough for shading). */
function distanceField(alpha: Uint8ClampedArray, w: number, h: number) {
  const INF = 1e6;
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = alpha[i]! > 127 ? INF : 0;
  const a = 1,
    b = Math.SQRT2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (d[i] === 0) continue;
      let v = d[i]!;
      if (x > 0) v = Math.min(v, d[i - 1]! + a);
      else v = Math.min(v, a);
      if (y > 0) {
        v = Math.min(v, d[i - w]! + a);
        if (x > 0) v = Math.min(v, d[i - w - 1]! + b);
        if (x < w - 1) v = Math.min(v, d[i - w + 1]! + b);
      } else v = Math.min(v, a);
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (d[i] === 0) continue;
      let v = d[i]!;
      if (x < w - 1) v = Math.min(v, d[i + 1]! + a);
      else v = Math.min(v, a);
      if (y < h - 1) {
        v = Math.min(v, d[i + w]! + a);
        if (x < w - 1) v = Math.min(v, d[i + w + 1]! + b);
        if (x > 0) v = Math.min(v, d[i + w - 1]! + b);
      } else v = Math.min(v, a);
      d[i] = v;
    }
  let max = 1;
  for (let i = 0; i < d.length; i++) if (d[i]! > max) max = d[i]!;
  for (let i = 0; i < d.length; i++) d[i] = d[i]! / max;
  return d;
}

export function loadGarment(url: string): Promise<GarmentShape> {
  const hit = cache.get(url);
  if (hit) return hit;
  const p = (async () => {
    const img = await loadImage(url);
    const aspect = img.naturalWidth / img.naturalHeight;
    const fw = aspect >= 1 ? FIELD : Math.max(16, Math.round(FIELD * aspect));
    const fh = aspect >= 1 ? Math.max(16, Math.round(FIELD / aspect)) : FIELD;
    const c = document.createElement("canvas");
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, fw, fh);
    const data = ctx.getImageData(0, 0, fw, fh).data;
    const alpha = new Uint8ClampedArray(fw * fh);
    for (let i = 0; i < fw * fh; i++) alpha[i] = data[i * 4 + 3]!;
    const field = distanceField(alpha, fw, fh);

    const texture = new THREE.Texture(img);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.needsUpdate = true;
    return { texture, aspect, field, fw, fh };
  })();
  cache.set(url, p);
  p.catch(() => cache.delete(url));
  return p;
}

function sampleField(s: GarmentShape, u: number, v: number) {
  // bilinear sample, v=0 bottom in UV space -> flip to image rows
  const x = Math.min(s.fw - 1.001, Math.max(0, u * (s.fw - 1)));
  const y = Math.min(s.fh - 1.001, Math.max(0, (1 - v) * (s.fh - 1)));
  const x0 = Math.floor(x),
    y0 = Math.floor(y);
  const tx = x - x0,
    ty = y - y0;
  const i = y0 * s.fw + x0;
  const a = s.field[i]!,
    b = s.field[i + 1]!,
    c = s.field[i + s.fw]!,
    d = s.field[i + s.fw + 1]!;
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

/**
 * Plane of the garment's aspect, height 1, centred, displaced by the distance field.
 * `sign` = 1 for the front shell, -1 for the back shell.
 */
export function buildShell(shape: GarmentShape, segments: number, depth: number, sign: 1 | -1) {
  const w = shape.aspect;
  const segX = Math.max(8, Math.round(segments * Math.min(1, w)));
  const segY = Math.max(8, Math.round(segments / Math.max(1, w)));
  const geo = new THREE.PlaneGeometry(w, 1, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const f = sampleField(shape, uv.getX(i), uv.getY(i));
    // sqrt profile = rounded "pillow" edge, flat-ish centre like a filled garment
    const z = Math.sqrt(f) * depth * sign;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}
