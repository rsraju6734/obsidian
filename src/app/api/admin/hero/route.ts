import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, parseBody } from "@/lib/api";
import { heroSlotInput } from "@/lib/validators";
import { HERO_TRACK_COUNT } from "@/config/hero";
import { errorJson, json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "dashboard:read");
  if (denied) return denied;
  const slots = await db.heroSlot.findMany({ orderBy: { slot: "asc" } });
  return json({ trackCount: HERO_TRACK_COUNT, slots });
}

const putSchema = heroSlotInput.extend({ slot: z.number().int().min(0).max(HERO_TRACK_COUNT - 1) });

export async function PUT(req: Request) {
  const { admin, denied } = await requireAdmin(req, "hero:write");
  if (denied) return denied;
  const { data, error } = await parseBody(req, putSchema, 8_000);
  if (error) return error;
  if (data.productId && !(await db.product.findUnique({ where: { id: data.productId } }))) {
    return errorJson("Linked product not found", 400);
  }
  const { slot, ...fields } = data;
  const row = await db.heroSlot.upsert({ where: { slot }, create: { slot, ...fields }, update: fields });
  await audit(req, admin.user.id, "update", "hero_slot", row.id, { slot, front: fields.frontImage, back: fields.backImage });
  invalidate("hero");
  return json(row);
}
