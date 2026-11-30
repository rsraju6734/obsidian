import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, parseBody } from "@/lib/api";
import { reviewInput } from "@/lib/validators";
import { json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "products:read");
  if (denied) return denied;
  const [reviews, subscribers] = await Promise.all([
    db.review.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
    db.subscriber.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
  ]);
  return json({ reviews, subscribers });
}

export async function POST(req: Request) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { data, error } = await parseBody(req, reviewInput, 8_000);
  if (error) return error;
  const r = await db.review.create({ data });
  await audit(req, admin.user.id, "create", "review", r.id, { name: r.name });
  invalidate("catalog");
  return json(r, 201);
}
