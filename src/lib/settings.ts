import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { DEFAULT_SETTINGS, settingsSchema, type StoreSettings } from "./settings-schema";

export const SETTINGS_TAG = "settings";

/** Uncached read, for admin and order processing. */
export async function readSettings(): Promise<StoreSettings> {
  const rows = await db.storeSetting.findMany();
  const raw: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      raw[r.key] = JSON.parse(r.value);
    } catch {
      /* ignore corrupt value, default applies */
    }
  }
  const parsed = settingsSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  // Fall back key by key so one bad value never takes the store down.
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof StoreSettings)[]) {
    const single = settingsSchema.shape[key].safeParse(raw[key]);
    if (single.success) out[key] = single.data;
  }
  return out as StoreSettings;
}

/** Cached read for storefront rendering. Invalidated by tag on admin save. */
export async function getSettings(): Promise<StoreSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);
  return readSettings();
}

export async function writeSettings(patch: Partial<StoreSettings>) {
  await db.$transaction(
    Object.entries(patch).map(([key, value]) =>
      db.storeSetting.upsert({
        where: { key },
        create: { key, value: JSON.stringify(value) },
        update: { value: JSON.stringify(value) },
      }),
    ),
  );
}

/** Settings that are safe to send to the browser. (All of them currently are public store info.) */
export function publicSettings(s: StoreSettings) {
  return s;
}
