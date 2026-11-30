import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, isUniqueViolation, parseBody } from "@/lib/api";
import { categoryInput } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

type Ctx = RouteContext<"/api/admin/categories/[id]">;

export async function PUT(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { id } = await ctx.params;
  const { data, error } = await parseBody(req, categoryInput);
  if (error) return error;
  try {
    const c = await db.category.update({ where: { id }, data });
    await audit(req, admin.user.id, "update", "category", id, { name: c.name });
    invalidate("catalog");
    return json(c);
  } catch (e) {
    if (isUniqueViolation(e)) return errorJson("Slug already exists", 409);
    if (typeof e === "object" && e && "code" in e && e.code === "P2025") return errorJson("Not found", 404);
    throw e;
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { id } = await ctx.params;
  const c = await db.category.findUnique({ where: { id } });
  if (!c) return errorJson("Not found", 404);
  await db.category.delete({ where: { id } }); // products keep existing, category set to null
  await audit(req, admin.user.id, "delete", "category", id, { name: c.name });
  invalidate("catalog");
  return json({ ok: true });
}
