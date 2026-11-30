import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "audit:read");
  if (denied) return denied;
  const page = Math.max(1, Math.min(1000, Number(new URL(req.url).searchParams.get("page")) || 1));
  const take = 50;
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
      include: { user: { select: { email: true, name: true } } },
    }),
    db.auditLog.count(),
  ]);
  return json({
    page,
    pages: Math.max(1, Math.ceil(total / take)),
    rows: rows.map(({ ipHash: _ip, user, ...r }) => ({ ...r, user: user?.name || user?.email || "system" })),
  });
}
