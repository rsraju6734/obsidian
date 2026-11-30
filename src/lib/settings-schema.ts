import { z } from "zod";

// Shared (client + server) definition of store settings.
// Every key the admin can change is listed here; unknown keys are rejected.

const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\//i.test(v) || v.startsWith("/"), "Must be an https:// URL or a site path")
  .default("");

const handle = z
  .string()
  .trim()
  .max(60)
  .transform((v) => v.replace(/^@/, ""))
  .refine((v) => v === "" || /^[A-Za-z0-9._-]+$/.test(v), "Letters, numbers, dot, dash or underscore only")
  .default("");

export const settingsSchema = z.object({
  brandName: z.string().trim().min(1).max(40).default("OBSIDIAN"),
  tagline: z.string().trim().max(120).default("Atelier of Modern Form"),
  logoUrl: url,
  currency: z.string().trim().length(3).toUpperCase().default("INR"),
  locale: z.string().trim().min(2).max(10).default("en-IN"),

  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^\d]/g, ""))
    .refine((v) => v === "" || (v.length >= 8 && v.length <= 15), "International format, digits only, e.g. 919876543210")
    .default(""),
  instagramUsername: handle,
  messengerUsername: handle,

  instagramUrl: url,
  facebookUrl: url,
  tiktokUrl: url,
  youtubeUrl: url,
  xUrl: url,

  deliveryCharge: z.number().int().min(0).max(10_000_00).default(150_00),
  freeDeliveryThreshold: z.number().int().min(0).max(100_000_00).default(4_999_00),

  contactEmail: z.union([z.literal(""), z.string().trim().email().max(120)]).default(""),
  contactPhone: z.string().trim().max(30).default(""),
  storeAddress: z.string().trim().max(300).default(""),

  announcement: z.string().trim().max(140).default("Complimentary delivery on orders above ₹4,999"),

  heroEyebrow: z.string().trim().max(60).default("Collection 07 — Weightless"),
  heroHeadline: z.string().trim().max(60).default("Form, Suspended."),
  heroSubline: z.string().trim().max(200).default("Heavyweight essentials cut in Portugal-spun cotton. Designed to move with you."),

  promoEyebrow: z.string().trim().max(60).default("Limited Run"),
  promoTitle: z.string().trim().max(80).default("The Monolith Drop"),
  promoSubtitle: z.string().trim().max(240).default("Three garments. Numbered pieces. Once they are gone, the pattern is retired."),
  promoCtaLabel: z.string().trim().max(30).default("Shop the drop"),
  promoCtaHref: z.string().trim().max(200).default("/collections/limited-edition"),
  promoImage: url,

  featuredCollections: z.array(z.string().trim().max(80)).max(6).default([]),
});

export type StoreSettings = z.infer<typeof settingsSchema>;
export const settingsUpdateSchema = settingsSchema.partial().strict();
export const DEFAULT_SETTINGS: StoreSettings = settingsSchema.parse({});
