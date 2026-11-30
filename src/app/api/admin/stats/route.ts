import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { readSettings } from "@/lib/settings";
import { json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "dashboard:read");
  if (denied) return denied;
  const [products, activeProducts, orders, pending, processing, completed, cancelled, revenue, variants, recentOrders, activity, settings] =
    await Promise.all([
      db.product.count(),
      db.product.count({ where: { isActive: true } }),
      db.order.count(),
      db.order.count({ where: { status: "pending" } }),
      db.order.count({ where: { status: "processing" } }),
      db.order.count({ where: { status: "completed" } }),
      db.order.count({ where: { status: "cancelled" } }),
      db.order.aggregate({ _sum: { total: true }, where: { status: "completed" } }),
      db.productVariant.findMany({
        select: { stock: true, size: true, color: true, product: { select: { id: true, name: true } } },
      }),
      db.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, code: true, status: true, total: true, currency: true, channel: true, customerName: true, createdAt: true },
      }),
      db.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { user: { select: { email: true, name: true } } },
      }),
      readSettings(),
    ]);
  const totalUnits = variants.reduce((n, v) => n + v.stock, 0);
  const low = variants.filter((v) => v.stock > 0 && v.stock <= 3);
  const out = variants.filter((v) => v.stock === 0);
  return json({
    products,
    activeProducts,
    orders,
    pending,
    processing,
    completed,
    cancelled,
    revenue: revenue._sum.total ?? 0,
    currency: settings.currency,
    locale: settings.locale,
    stock: {
      totalUnits,
      variants: variants.length,
      low: low.slice(0, 8).map((v) => ({ product: v.product.name, productId: v.product.id, size: v.size, color: v.color, stock: v.stock })),
      lowCount: low.length,
      outCount: out.length,
    },
    channels: {
      whatsapp: !!settings.whatsappNumber,
      instagram: !!settings.instagramUsername,
      messenger: !!settings.messengerUsername,
    },
    recentOrders,
    activity: activity.map((a) => ({
      id: a.id,
      action: a.action,
      entity: a.entity,
      detail: a.detail,
      createdAt: a.createdAt,
      user: a.user?.name || a.user?.email || "system",
    })),
  });
}
