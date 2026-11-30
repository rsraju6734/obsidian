import { z } from "zod";

export const ORDER_STATUSES = ["pending", "processing", "completed", "cancelled"] as const;
export const CHANNELS = ["whatsapp", "instagram", "messenger"] as const;
export const GENDERS = ["men", "women", "unisex"] as const;

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes");

const text = (max: number) => z.string().trim().max(max);
// Image URLs must be our own media path (uploaded) or a bundled /demo asset.
export const imagePath = z
  .string()
  .trim()
  .max(300)
  .regex(/^\/(media|demo)\/[A-Za-z0-9/_.-]+$/, "Image must be uploaded through the admin");

const hex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Hex colour like #1a1a1a");
const money = z.number().int().min(0).max(100_000_000);

export const variantInput = z.object({
  id: z.string().max(40).optional(),
  size: text(20).min(1),
  color: text(40).min(1),
  colorHex: hex,
  stock: z.number().int().min(0).max(1_000_000),
  priceDelta: z.number().int().min(-10_000_000).max(10_000_000).default(0),
});

export const imageInput = z.object({
  url: imagePath,
  alt: text(200).default(""),
  color: text(40).nullable().optional(),
});

export const productInput = z
  .object({
    name: text(120).min(2),
    slug,
    sku: text(40).min(2).regex(/^[A-Za-z0-9-_]+$/, "Letters, numbers and dashes"),
    description: text(5000).default(""),
    details: text(3000).default(""),
    gender: z.enum(GENDERS).default("unisex"),
    price: money.min(1),
    compareAt: money.nullable().default(null),
    categoryId: z.string().max(40).nullable().default(null),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
    isTrending: z.boolean().default(false),
    isLimited: z.boolean().default(false),
    images: z.array(imageInput).max(12).default([]),
    variants: z.array(variantInput).min(1, "Add at least one size/colour variant").max(120),
  })
  .superRefine((p, ctx) => {
    if (p.compareAt !== null && p.compareAt <= p.price) {
      ctx.addIssue({ code: "custom", path: ["compareAt"], message: "Compare-at price must be higher than the price" });
    }
    const seen = new Set<string>();
    p.variants.forEach((v, i) => {
      const k = `${v.size.toLowerCase()}|${v.color.toLowerCase()}`;
      if (seen.has(k)) ctx.addIssue({ code: "custom", path: ["variants", i], message: "Duplicate size/colour" });
      seen.add(k);
      if (p.price + v.priceDelta < 1) ctx.addIssue({ code: "custom", path: ["variants", i, "priceDelta"], message: "Price would be below 1" });
    });
  });

export const categoryInput = z.object({
  name: text(60).min(2),
  slug,
  description: text(500).default(""),
  image: imagePath.nullable().default(null),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const orderInput = z.object({
  channel: z.enum(CHANNELS),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1).max(40),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(30),
  customer: z
    .object({
      name: text(80).default(""),
      phone: text(30)
        .regex(/^[+\d\s()-]*$/, "Digits, spaces, + ( ) - only")
        .default(""),
      email: z.union([z.literal(""), z.string().trim().email().max(120)]).default(""),
      address: text(300).default(""),
      city: text(80).default(""),
      note: text(500).default(""),
    })
    .default({ name: "", phone: "", email: "", address: "", city: "", note: "" }),
  // Honeypot: real users never fill this.
  website: z.string().max(200).optional(),
});

export const orderStatusInput = z.object({
  status: z.enum(ORDER_STATUSES),
  adminNote: text(1000).optional(),
});

export const heroSlotInput = z.object({
  label: text(60).default(""),
  frontImage: imagePath,
  backImage: imagePath.nullable().default(null),
  productId: z.string().max(40).nullable().default(null),
  tint: hex.default("#ffffff"),
  isActive: z.boolean().default(true),
});

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(200),
});

export const passwordRule = z
  .string()
  .min(12, "At least 12 characters")
  .max(200)
  .refine((v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v), "Use upper and lower case letters and a number");

export const adminUserInput = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  name: text(80).default(""),
  role: z.enum(["owner", "manager", "staff"]),
  password: passwordRule,
});

export const adminUserUpdate = z.object({
  name: text(80).optional(),
  role: z.enum(["owner", "manager", "staff"]).optional(),
  isActive: z.boolean().optional(),
  password: passwordRule.optional(),
});

export const reviewInput = z.object({
  name: text(60).min(2),
  city: text(60).default(""),
  rating: z.number().int().min(1).max(5),
  text: text(600).min(10),
  productName: text(120).default(""),
  isPublished: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const newsletterInput = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  website: z.string().max(200).optional(),
});

export function zodMessage(err: z.ZodError) {
  const first = err.issues[0];
  if (!first) return "Invalid input";
  const path = first.path.join(".");
  return path ? `${path}: ${first.message}` : first.message;
}
