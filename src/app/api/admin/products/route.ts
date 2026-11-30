import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { invalidate, isUniqueViolation, parseBody } from "@/lib/api";
import { productInput } from "@/lib/validators";
import { errorJson, json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "products:read");
  if (denied) return denied;
  const products = await db.product.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { select: { stock: true } },
      category: { select: { name: true } },
    },
  });
  return json(
    products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      price: p.price,
      compareAt: p.compareAt,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      category: p.category?.name ?? null,
      image: p.images[0]?.url ?? null,
      stock: p.variants.reduce((n, v) => n + v.stock, 0),
      variantCount: p.variants.length,
      lowStock: p.variants.some((v) => v.stock > 0 && v.stock <= 3),
      outOfStock: p.variants.every((v) => v.stock === 0),
    })),
  );
}

export async function POST(req: Request) {
  const { admin, denied } = await requireAdmin(req, "products:write");
  if (denied) return denied;
  const { data, error } = await parseBody(req, productInput);
  if (error) return error;
  if (data.categoryId && !(await db.category.findUnique({ where: { id: data.categoryId } }))) {
    return errorJson("Category not found", 400);
  }
  try {
    const { images, variants, ...rest } = data;
    const product = await db.product.create({
      data: {
        ...rest,
        images: { create: images.map((im, i) => ({ url: im.url, alt: im.alt, color: im.color ?? null, sortOrder: i })) },
        variants: {
          create: variants.map((v) => ({ size: v.size, color: v.color, colorHex: v.colorHex, stock: v.stock, priceDelta: v.priceDelta })),
        },
      },
    });
    await audit(req, admin.user.id, "create", "product", product.id, { name: product.name, sku: product.sku });
    invalidate("catalog");
    return json({ id: product.id }, 201);
  } catch (e) {
    if (isUniqueViolation(e)) return errorJson("Slug or SKU already exists", 409);
    throw e;
  }
}
