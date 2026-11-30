import { hashPassword, requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { isUniqueViolation, parseBody } from "@/lib/api";
import { adminUserInput } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

const publicFields = { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true } as const;

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "admins:manage");
  if (denied) return denied;
  return json(await db.adminUser.findMany({ select: publicFields, orderBy: { createdAt: "asc" } }));
}

export async function POST(req: Request) {
  const { admin, denied } = await requireAdmin(req, "admins:manage");
  if (denied) return denied;
  const { data, error } = await parseBody(req, adminUserInput, 4_000);
  if (error) return error;
  try {
    const user = await db.adminUser.create({
      data: { email: data.email, name: data.name, role: data.role, passwordHash: await hashPassword(data.password) },
      select: publicFields,
    });
    await audit(req, admin.user.id, "create", "admin_user", user.id, { email: user.email, role: user.role });
    return json(user, 201);
  } catch (e) {
    if (isUniqueViolation(e)) return errorJson("An admin with this email already exists", 409);
    throw e;
  }
}
