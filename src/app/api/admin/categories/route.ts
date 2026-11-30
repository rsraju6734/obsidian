import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, isUniqueViolation, parseBody } from "@/lib/api";
import { categoryInput } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "products:read");
  if (denied) return denied;
  const cats = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return json(cats.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })));
}

export async function POST(req: Request) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { data, error } = await parseBody(req, categoryInput);
  if (error) return error;
  try {
    const c = await db.category.create({ data });
    await audit(req, admin.user.id, "create", "category", c.id, { name: c.name });
    invalidate("catalog");
    return json(c, 201);
  } catch (e) {
    if (isUniqueViolation(e)) return errorJson("Slug already exists", 409);
    throw e;
  }
}
