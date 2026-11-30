import "server-only";
import { revalidateTag } from "next/cache";
import type { z } from "zod";
import { errorJson } from "./security";
import { zodMessage } from "./validators";
import { CATALOG_TAG, HERO_TAG } from "./catalog";
import { SETTINGS_TAG } from "./settings";

export async function parseBody<T extends z.ZodType>(
  req: Request,
  schema: T,
  maxBytes = 256_000,
): Promise<{ data: z.infer<T>; error?: never } | { data?: never; error: Response }> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return { error: errorJson("Request too large", 413) };
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { error: errorJson("Invalid JSON", 400) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { error: errorJson(zodMessage(parsed.error), 400) };
  return { data: parsed.data };
}

/** Make storefront reflect admin changes on the very next request. */
export function invalidate(...tags: ("catalog" | "settings" | "hero")[]) {
  const map = { catalog: CATALOG_TAG, settings: SETTINGS_TAG, hero: HERO_TAG };
  for (const t of tags) revalidateTag(map[t], { expire: 0 });
}

export function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002";
}
