/* Seeds the demo catalogue, hero slots, sample reviews and the first owner account.

   Normal run (npm run db:seed): only creates what is missing. Existing products, settings
   and admins are never overwritten, and the owner password is never changed.

   Refresh run (SEED_REFRESH=1 npm run db:seed): replaces ONLY the demo catalogue —
   products with "OB-" SKUs, the demo categories, hero slots and the sample reviews.
   Admin users, settings, orders and your own products are left untouched. */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }) });

// Client product photography (assets-src/client → scripts/cutout.py → scripts/client-assets.mjs).
const ph = (key: string) => `/demo/client/${key}.webp`;
const detail = (key: string) => `/demo/client/${key}-detail.webp`;

type Colour = { name: string; hex: string; asset: string };
type Seed = {
  sku: string;
  name: string;
  slug: string;
  category: string;
  gender: "men" | "women" | "unisex";
  price: number;
  compareAt?: number;
  sizes: string[];
  colours: Colour[];
  description: string;
  details: string[];
  flags?: Partial<Record<"isFeatured" | "isBestSeller" | "isNewArrival" | "isTrending" | "isLimited", boolean>>;
};

const CATEGORIES = [
  { slug: "t-shirts", name: "T-Shirts", description: "Heavyweight oversized tees with printed and embroidered detail.", image: ph("spider-tee-black"), sortOrder: 1 },
  { slug: "hoodies", name: "Hoodies", description: "Brushed fleece hoodies with a structured double-layer hood.", image: ph("hoodie-grey"), sortOrder: 2 },
  { slug: "jackets", name: "Jackets", description: "Varsity, wool and outer layers built to be lived in.", image: ph("varsity-black"), sortOrder: 3 },
  { slug: "shirts", name: "Shirts", description: "Pressed shirting — pinstripes and clean essentials.", image: ph("pinstripe-shirt"), sortOrder: 4 },
];
// Category slugs used by earlier demo versions; removed on refresh.
const LEGACY_CATEGORY_SLUGS = ["sweatshirts", "denim", "jerseys"];

const STD = ["S", "M", "L", "XL", "XXL"];
const W = ["XS", "S", "M", "L"];

const PRODUCTS: Seed[] = [
  {
    sku: "OB-HD-101",
    name: "Oversized Fleece Hoodie",
    slug: "oversized-fleece-hoodie",
    category: "hoodies",
    gender: "unisex",
    price: 3490_00,
    sizes: STD,
    colours: [
      { name: "Stone Grey", hex: "#7d7e80", asset: "hoodie-grey" },
      { name: "Sky Blue", hex: "#7c9fcd", asset: "hoodie-sky" },
      { name: "Cream", hex: "#e9e2d6", asset: "hoodie-cream" },
    ],
    description: "450 gsm brushed fleece with a dropped shoulder, double-layer hood, kangaroo pocket and deep ribbed cuffs and hem.",
    details: ["Fabric: 80% cotton, 20% polyester fleece, 450 gsm", "Fit: Oversized, dropped shoulder", "Hood: Double layer", "Care: Cold wash, tumble low"],
    flags: { isFeatured: true, isBestSeller: true, isTrending: true },
  },
  {
    sku: "OB-JK-201",
    name: "Varsity Letterman Jacket",
    slug: "varsity-letterman-jacket",
    category: "jackets",
    gender: "unisex",
    price: 6990_00,
    compareAt: 7990_00,
    sizes: ["S", "M", "L", "XL"],
    colours: [
      { name: "Black / White", hex: "#1b1b1c", asset: "varsity-black" },
      { name: "Maroon / White", hex: "#7a1f2b", asset: "varsity-maroon" },
    ],
    description: "Wool-blend body with faux-leather sleeves, chenille lettering, striped rib collar, cuffs and hem, and snap-button front.",
    details: ["Body: Wool blend", "Sleeves: Faux leather", "Lettering: Chenille appliqué", "Closure: Snap buttons", "Lining: Quilted"],
    flags: { isFeatured: true, isNewArrival: true, isTrending: true },
  },
  {
    sku: "OB-TS-301",
    name: "Spider Emblem Oversized Tee",
    slug: "spider-emblem-oversized-tee",
    category: "t-shirts",
    gender: "unisex",
    price: 1690_00,
    sizes: ["XS", "S", "M", "L", "XL"],
    colours: [
      { name: "Black / Orange", hex: "#151516", asset: "spider-tee-black" },
      { name: "White / Pink", hex: "#efece6", asset: "spider-tee-white" },
    ],
    description: "Heavyweight oversized tee with a puff-print spider emblem on the chest. Boxy body, dropped shoulder.",
    details: ["Fabric: 100% cotton, 240 gsm", "Print: Puff print", "Fit: Oversized"],
    flags: { isBestSeller: true, isTrending: true },
  },
  {
    sku: "OB-TS-302",
    name: "Heritage Hem Tee",
    slug: "heritage-hem-tee",
    category: "t-shirts",
    gender: "unisex",
    price: 1890_00,
    sizes: STD,
    colours: [{ name: "Black", hex: "#141415", asset: "black-hem-tee" }],
    description: "Oversized black tee with a hand-drawn heritage motif printed around the hem.",
    details: ["Fabric: 100% cotton, 260 gsm", "Print: Hem motif, screen print", "Fit: Oversized"],
    flags: { isFeatured: true, isNewArrival: true },
  },
  {
    sku: "OB-TS-303",
    name: "Motif Studio Tee",
    slug: "motif-studio-tee",
    category: "t-shirts",
    gender: "unisex",
    price: 1890_00,
    sizes: STD,
    colours: [{ name: "White / Maroon", hex: "#f2f0eb", asset: "white-motif-tee" }],
    description: "Off-white oversized tee with a geometric heritage motif on the hem and sleeves, a floral chest print and contrast shoulder taping.",
    details: ["Fabric: 100% cotton, 260 gsm", "Print: Hem, sleeve and chest", "Fit: Oversized"],
    flags: { isNewArrival: true, isLimited: true },
  },
  {
    sku: "OB-TS-304",
    name: "Better Days Tee",
    slug: "better-days-tee",
    category: "t-shirts",
    gender: "unisex",
    price: 1490_00,
    sizes: ["XS", ...STD],
    colours: [{ name: "White", hex: "#f7f7f5", asset: "tee-better-days" }],
    description: "Clean white heavyweight tee with a script chest print. The everyday essential.",
    details: ["Fabric: 100% cotton, 220 gsm", "Print: Chest script", "Fit: Relaxed"],
    flags: { isBestSeller: true },
  },
  {
    sku: "OB-SH-401",
    name: "Pinstripe Oxford Shirt",
    slug: "pinstripe-oxford-shirt",
    category: "shirts",
    gender: "men",
    price: 2790_00,
    sizes: ["S", "M", "L", "XL"],
    colours: [{ name: "Burgundy", hex: "#5f1f2c", asset: "pinstripe-shirt" }],
    description: "Burgundy pinstripe in textured cotton with a button-down collar and a relaxed, slightly cropped fit.",
    details: ["Fabric: 100% cotton, textured weave", "Collar: Button-down", "Fit: Relaxed"],
    flags: { isFeatured: true, isNewArrival: true },
  },
  {
    sku: "OB-SH-402",
    name: "Essential Black Shirt",
    slug: "essential-black-shirt",
    category: "shirts",
    gender: "men",
    price: 2490_00,
    sizes: STD,
    colours: [{ name: "Black", hex: "#111112", asset: "shirt-black" }],
    description: "A pressed black cotton shirt with a chest pocket and rolled-cuff styling. Pairs with everything.",
    details: ["Fabric: 100% cotton poplin", "Pocket: Chest patch pocket", "Fit: Regular"],
    flags: { isBestSeller: true },
  },
  {
    sku: "OB-JK-202",
    name: "Double-Breasted Wool Jacket",
    slug: "double-breasted-wool-jacket",
    category: "jackets",
    gender: "women",
    price: 5490_00,
    compareAt: 6290_00,
    sizes: ["XS", "S", "M", "L"],
    colours: [{ name: "Oat", hex: "#cfc1ad", asset: "wool-jacket" }],
    description: "A cropped, boxy double-breasted jacket in brushed wool blend with notch lapels and welt pockets.",
    details: ["Fabric: Wool blend", "Fit: Cropped, boxy", "Lining: Quilted", "Closure: Double-breasted"],
    flags: { isLimited: true, isFeatured: true },
  },
];

// Deterministic demo stock so the demo looks the same everywhere.
function stockFor(i: number, j: number) {
  const n = (i * 7 + j * 13) % 17;
  return n === 0 ? 0 : n === 1 ? 2 : 4 + n;
}

// Hero line-up mirrors the reference: light tee, statement varsity, blue piece, black tee, shirt, grey hoodie.
const HERO = [
  { slot: 0, label: "Better Days Tee", asset: "tee-better-days", product: "better-days-tee" },
  { slot: 1, label: "Varsity Letterman — Black", asset: "varsity-black", product: "varsity-letterman-jacket" },
  { slot: 2, label: "Oversized Fleece Hoodie — Sky", asset: "hoodie-sky", product: "oversized-fleece-hoodie" },
  { slot: 3, label: "Spider Emblem Tee — Black", asset: "spider-tee-black", product: "spider-emblem-oversized-tee" },
  { slot: 4, label: "Pinstripe Oxford Shirt", asset: "pinstripe-shirt", product: "pinstripe-oxford-shirt" },
  { slot: 5, label: "Oversized Fleece Hoodie — Grey", asset: "hoodie-grey", product: "oversized-fleece-hoodie" },
];

const REVIEWS = [
  { name: "Aarav M.", city: "Mumbai", rating: 5, productName: "Oversized Fleece Hoodie", text: "Heavy, soft and the colour is exactly like the photos. The hood keeps its shape.", sortOrder: 1 },
  { name: "Zara K.", city: "Bengaluru", rating: 5, productName: "Spider Emblem Oversized Tee", text: "Ordered on WhatsApp, they confirmed my size in minutes. Perfect length.", sortOrder: 2 },
  { name: "Kabir S.", city: "Delhi", rating: 4, productName: "Varsity Letterman Jacket", text: "The chenille letters and leather sleeves feel premium. Runs slightly roomy — size down if between sizes.", sortOrder: 3 },
  { name: "Meera P.", city: "Pune", rating: 5, productName: "Heritage Hem Tee", text: "The hem print is even better in person. Holds its shape after every wash.", sortOrder: 4 },
];

async function refreshDemo() {
  const demo = await db.product.findMany({ where: { sku: { startsWith: "OB-" } }, select: { id: true } });
  // Order history keeps its own snapshot (name/sku/price), so deleting demo products is safe.
  await db.product.deleteMany({ where: { id: { in: demo.map((p) => p.id) } } });
  await db.category.deleteMany({ where: { slug: { in: [...CATEGORIES.map((c) => c.slug), ...LEGACY_CATEGORY_SLUGS] }, products: { none: {} } } });
  await db.heroSlot.deleteMany({});
  await db.review.deleteMany({ where: { name: { in: ["Aarav M.", "Zara K.", "Kabir S.", "Meera P."] } } });
  console.log(`Refresh: removed ${demo.length} demo products, demo categories, hero slots and sample reviews.`);
}

async function main() {
  if (process.env.SEED_REFRESH === "1") await refreshDemo();

  const cats: Record<string, string> = {};
  for (const c of CATEGORIES) {
    const row = await db.category.upsert({ where: { slug: c.slug }, create: c, update: {} });
    cats[c.slug] = row.id;
  }

  const ids: Record<string, string> = {};
  for (const [i, p] of PRODUCTS.entries()) {
    const existing = await db.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      ids[p.slug] = existing.id;
      continue; // never clobber admin edits on a normal re-seed
    }
    const row = await db.product.create({
      data: {
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        description: p.description,
        details: p.details.join("\n"),
        gender: p.gender,
        price: p.price,
        compareAt: p.compareAt ?? null,
        categoryId: cats[p.category],
        isFeatured: !!p.flags?.isFeatured,
        isBestSeller: !!p.flags?.isBestSeller,
        isNewArrival: !!p.flags?.isNewArrival,
        isTrending: !!p.flags?.isTrending,
        isLimited: !!p.flags?.isLimited,
        images: {
          create: p.colours.flatMap((c, k) => [
            { url: ph(c.asset), alt: `${p.name} in ${c.name}, front`, color: c.name, sortOrder: k * 2 },
            { url: detail(c.asset), alt: `${p.name} in ${c.name}, detail`, color: c.name, sortOrder: k * 2 + 1 },
          ]),
        },
        variants: {
          create: p.colours.flatMap((c, k) => p.sizes.map((s, j) => ({ size: s, color: c.name, colorHex: c.hex, stock: stockFor(i + k, j) }))),
        },
      },
    });
    ids[p.slug] = row.id;
  }

  for (const h of HERO) {
    const exists = await db.heroSlot.findUnique({ where: { slot: h.slot } });
    if (!exists) {
      // No back photos for the demo set: the 3D hero shades the reverse automatically.
      await db.heroSlot.create({ data: { slot: h.slot, label: h.label, frontImage: ph(h.asset), backImage: null, productId: ids[h.product] ?? null } });
    }
  }

  // Sample reviews so the section isn't empty in a demo. Replace them in Admin → Reviews before launch.
  if ((await db.review.count()) === 0) await db.review.createMany({ data: REVIEWS });

  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const found = await db.adminUser.findUnique({ where: { email } });
    if (!found) {
      if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
      await db.adminUser.create({ data: { email, name: "Store Owner", role: "owner", passwordHash: await bcrypt.hash(password, 12) } });
      console.log(`Owner account created for ${email}`);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin created. Run `npm run admin:create` later.");
  }
  console.log(`Seeded ${CATEGORIES.length} categories, ${PRODUCTS.length} products, ${HERO.length} hero slots.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
