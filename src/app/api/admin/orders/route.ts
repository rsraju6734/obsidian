import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUSES } from "@/lib/validators";
import { json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "orders:read");
  if (denied) return denied;
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
  const page = Math.max(1, Math.min(1000, Number(url.searchParams.get("page")) || 1));
  const take = 25;
  const where = {
    ...(status && (ORDER_STATUSES as readonly string[]).includes(status) ? { status } : {}),
    ...(q
      ? {
          OR: [
            { code: { contains: q.toUpperCase() } },
            { customerName: { contains: q } },
            { customerPhone: { contains: q } },
          ],
        }
      : {}),
  };
  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
      include: { _count: { select: { items: true } } },
    }),
    db.order.count({ where }),
  ]);
  return json({
    page,
    pages: Math.max(1, Math.ceil(total / take)),
    total,
    orders: orders.map(({ _count, ipHash: _ip, ...o }) => ({ ...o, itemCount: _count.items })),
  });
}
