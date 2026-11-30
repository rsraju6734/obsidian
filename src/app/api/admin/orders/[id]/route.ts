import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, parseBody } from "@/lib/api";
import { changeOrderStatus, OrderError } from "@/lib/orders";
import { orderStatusInput } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

type Ctx = RouteContext<"/api/admin/orders/[id]">;

export async function GET(req: Request, ctx: Ctx) {
  const { denied } = await requireAdmin(req, "orders:read");
  if (denied) return denied;
  const { id } = await ctx.params;
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) return errorJson("Not found", 404);
  const { ipHash: _ip, ...rest } = order;
  return json(rest);
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "orders:write");
  if (denied) return denied;
  const { id } = await ctx.params;
  const { data, error } = await parseBody(req, orderStatusInput, 8_000);
  if (error) return error;
  try {
    const before = await db.order.findUnique({ where: { id }, select: { status: true, code: true } });
    if (!before) return errorJson("Not found", 404);
    const order = await changeOrderStatus(id, data.status, data.adminNote);
    await audit(req, admin.user.id, "status", "order", id, { code: before.code, from: before.status, to: data.status });
    invalidate("catalog"); // stock may have changed
    const { ipHash: _ip, ...rest } = order;
    return json(rest);
  } catch (e) {
    if (e instanceof OrderError) return errorJson(e.message, e.status);
    throw e;
  }
}
