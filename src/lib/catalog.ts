import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import path from "node:path";
import sharp from "sharp";
import { db } from "./db";
import { uploadRoot } from "./media";
import type { ProductDTO, CategoryDTO, HeroSlotDTO } from "./types";

export const CATALOG_TAG = "catalog";
export const HERO_TAG = "hero";

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "OS"];

const productInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
  variants: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] },
  category: true,
};

type ProductRow = NonNullable<Awaited<ReturnType<typeof loadOne>>>;
function loadOne(slug: string) {
  return db.product.findUnique({ where: { slug }, include: productInclude });
}

export function toDTO(p: ProductRow): ProductDTO {
  // Colour order = the order the admin created them in (first colour is the default).
  const colorOrder: string[] = [];
  for (const v of p.variants) if (!colorOrder.includes(v.color)) colorOrder.push(v.color);
  const variants = p.variants
    .map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      stock: v.stock,
      price: p.price + v.priceDelta,
    }))
    .sort((a, b) => {
      const ai = SIZE_ORDER.indexOf(a.size.toUpperCase());
      const bi = SIZE_ORDER.indexOf(b.size.toUpperCase());
      return colorOrder.indexOf(a.color) - colorOrder.indexOf(b.color) || (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  const colors: { name: string; hex: string }[] = [];
  for (const v of variants) if (!colors.some((c) => c.name === v.color)) colors.push({ name: v.color, hex: v.colorHex });
  const sizes = [...new Set(variants.map((v) => v.size))];
  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    name: p.name,
    description: p.description,
    details: p.details
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
    gender: p.gender,
    price: p.price,
    compareAt: p.compareAt,
    category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
    images: p.images.map((i) => ({ url: i.url, alt: i.alt || p.name, color: i.color })),
    variants,
    colors,
    sizes,
    totalStock: variants.reduce((n, v) => n + v.stock, 0),
    flags: {
      featured: p.isFeatured,
      bestSeller: p.isBestSeller,
      newArrival: p.isNewArrival,
      trending: p.isTrending,
      limited: p.isLimited,
    },
    createdAt: p.createdAt.toISOString(),
  };
}

export async function getAllProducts(): Promise<ProductDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const rows = await db.product.findMany({
    where: { isActive: true },
    include: productInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toDTO);
}

export async function getProduct(slug: string): Promise<ProductDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const row = await loadOne(slug);
  if (!row || !row.isActive) return null;
  return toDTO(row);
}

export async function getCategories(): Promise<CategoryDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const rows = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image,
    productCount: c._count.products,
  }));
}

export async function getHeroSlots(): Promise<HeroSlotDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(HERO_TAG);
  const rows = await db.heroSlot.findMany({ where: { isActive: true }, orderBy: { slot: "asc" } });
  const productIds = rows.map((r) => r.productId).filter((x): x is string => !!x);
  const products = productIds.length
    ? await db.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        include: { images: { orderBy: { sortOrder: "asc" } }, variants: true, category: true },
      })
    : [];
  return Promise.all(rows.map(async (r) => {
    const p = products.find((x) => x.id === r.productId);
    let product: HeroSlotDTO["product"] = null;
    if (p) {
      const seen = new Map<string, string>();
      for (const v of p.variants) if (!seen.has(v.color)) seen.set(v.color, v.colorHex);
      const candidates = [...seen.entries()]
        .map(([name, hex]) => {
          const imgs = p.images.filter((i) => i.color === name);
          if (!imgs.length) return null;
          const front = imgs.find((i) => /front/i.test(i.alt)) ?? imgs[0]!;
          // only an image labelled as the back is used for the garment's reverse (never a detail crop)
          const back = imgs.find((i) => i !== front && /back/i.test(i.alt)) ?? null;
          return { name, hex, front: front.url, back: back?.url ?? null };
        })
        .filter((x): x is NonNullable<typeof x> => !!x);
      // The 3D hero needs transparent cut-outs; photos with a background stay in the shop only.
      const colorways = [];
      for (const c of candidates) if (await hasTransparency(c.front)) colorways.push(c);
      product = {
        slug: p.slug,
        name: p.name,
        category: p.category?.name ?? "",
        description: p.description.split(". ")[0]?.replace(/\.$/, "") + ".",
        price: p.price,
        compareAt: p.compareAt,
        colorways,
      };
    }
    return { slot: r.slot, label: r.label, frontImage: r.frontImage, backImage: r.backImage, tint: r.tint, product };
  }));
}

export async function getReviews() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  return db.review.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: 12,
    select: { id: true, name: true, city: true, rating: true, text: true, productName: true },
  });
}

/** True if a site image (/demo/... or /media/...) has an alpha channel with real transparency. */
async function hasTransparency(url: string) {
  try {
    const file = url.startsWith("/media/")
      ? path.join(/* turbopackIgnore: true */ uploadRoot(), url.slice("/media/".length))
      : path.join(/* turbopackIgnore: true */ process.cwd(), "public", url);
    const img = sharp(file);
    const meta = await img.metadata();
    if (!meta.hasAlpha) return false;
    const { channels } = await img.stats();
    return (channels[3]?.min ?? 255) < 250;
  } catch {
    return false;
  }
}
