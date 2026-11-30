import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, isUniqueViolation, parseBody } from "@/lib/api";
import { productInput } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

type Ctx = RouteContext<"/api/admin/products/[id]">;

export async function GET(req: Request, ctx: Ctx) {
  const { denied } = await requireAdmin(req, "products:read");
  if (denied) return denied;
  const { id } = await ctx.params;
  const p = await db.product.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: [{ color: "asc" }, { size: "asc" }] } },
  });
  if (!p) return errorJson("Not found", 404);
  return json(p);
}

export async function PUT(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { id } = await ctx.params;
  const { data, error } = await parseBody(req, productInput);
  if (error) return error;
  const existing = await db.product.findUnique({ where: { id }, include: { variants: true } });
  if (!existing) return errorJson("Not found", 404);
  if (data.categoryId && !(await db.category.findUnique({ where: { id: data.categoryId } }))) {
    return errorJson("Category not found", 400);
  }

  const { images, variants, ...rest } = data;
  try {
    await db.$transaction(async (tx) => {
      await tx.product.update({ where: { id }, data: rest });
      // Images: replace the ordered list.
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (images.length) {
        await tx.productImage.createMany({
          data: images.map((im, i) => ({ productId: id, url: im.url, alt: im.alt, color: im.color ?? null, sortOrder: i })),
        });
      }
      // Variants: update by id (keeps order history links), create new, delete removed.
      const keepIds = new Set(variants.filter((v) => v.id).map((v) => v.id!));
      const removed = existing.variants.filter((v) => !keepIds.has(v.id)).map((v) => v.id);
      if (removed.length) await tx.productVariant.deleteMany({ where: { id: { in: removed } } });
      for (const v of variants) {
        const fields = { size: v.size, color: v.color, colorHex: v.colorHex, stock: v.stock, priceDelta: v.priceDelta };
        if (v.id && existing.variants.some((e) => e.id === v.id)) {
          await tx.productVariant.update({ where: { id: v.id }, data: fields });
        } else {
          await tx.productVariant.create({ data: { productId: id, ...fields } });
        }
      }
    });
  } catch (e) {
    if (isUniqueViolation(e)) return errorJson("Slug, SKU or a size/colour combination already exists", 409);
    throw e;
  }
  await audit(req, admin.user.id, "update", "product", id, {
    name: data.name,
    price: data.price,
    stock: variants.reduce((n, v) => n + v.stock, 0),
  });
  invalidate("catalog", "hero");
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { id } = await ctx.params;
  const p = await db.product.findUnique({ where: { id } });
  if (!p) return errorJson("Not found", 404);
  // Order items keep their snapshot (name, sku, price) via onDelete: SetNull.
  await db.product.delete({ where: { id } });
  await audit(req, admin.user.id, "delete", "product", id, { name: p.name, sku: p.sku });
  invalidate("catalog", "hero");
  return json({ ok: true });
}
