import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, parseBody } from "@/lib/api";
import { reviewInput } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

type Ctx = RouteContext<"/api/admin/reviews/[id]">;

export async function PUT(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { id } = await ctx.params;
  const { data, error } = await parseBody(req, reviewInput, 8_000);
  if (error) return error;
  if (!(await db.review.findUnique({ where: { id } }))) return errorJson("Not found", 404);
  const r = await db.review.update({ where: { id }, data });
  await audit(req, admin.user.id, "update", "review", id, { name: r.name, published: r.isPublished });
  invalidate("catalog");
  return json(r);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { id } = await ctx.params;
  const r = await db.review.findUnique({ where: { id } });
  if (!r) return errorJson("Not found", 404);
  await db.review.delete({ where: { id } });
  await audit(req, admin.user.id, "delete", "review", id, { name: r.name });
  invalidate("catalog");
  return json({ ok: true });
}
