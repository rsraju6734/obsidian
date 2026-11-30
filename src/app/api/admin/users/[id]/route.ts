import { hashPassword, requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { parseBody } from "@/lib/api";
import { adminUserUpdate } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

type Ctx = RouteContext<"/api/admin/users/[id]">;

async function ownersLeftExcluding(id: string) {
  return db.adminUser.count({ where: { role: "owner", isActive: true, id: { not: id } } });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "admins:manage");
  if (denied) return denied;
  const { id } = await ctx.params;
  const { data, error } = await parseBody(req, adminUserUpdate, 4_000);
  if (error) return error;
  const target = await db.adminUser.findUnique({ where: { id } });
  if (!target) return errorJson("Not found", 404);
  const demoting = target.role === "owner" && ((data.role && data.role !== "owner") || data.isActive === false);
  if (demoting && (await ownersLeftExcluding(id)) === 0) return errorJson("At least one active owner is required", 409);

  const user = await db.adminUser.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.role ? { role: data.role } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.password ? { passwordHash: await hashPassword(data.password) } : {}),
    },
    select: { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
  });
  // Any role/password/deactivation change invalidates that user's sessions.
  if (data.role || data.password || data.isActive === false) {
    await db.adminSession.deleteMany({ where: { userId: id, ...(id === admin.user.id ? { id: { not: admin.sessionId } } : {}) } });
  }
  await audit(req, admin.user.id, "update", "admin_user", id, {
    email: user.email,
    role: data.role,
    isActive: data.isActive,
    passwordChanged: !!data.password,
  });
  return json(user);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "admins:manage");
  if (denied) return denied;
  const { id } = await ctx.params;
  if (id === admin.user.id) return errorJson("You cannot delete your own account", 409);
  const target = await db.adminUser.findUnique({ where: { id } });
  if (!target) return errorJson("Not found", 404);
  if (target.role === "owner" && (await ownersLeftExcluding(id)) === 0) return errorJson("At least one active owner is required", 409);
  await db.adminUser.delete({ where: { id } });
  await audit(req, admin.user.id, "delete", "admin_user", id, { email: target.email });
  return json({ ok: true });
}
