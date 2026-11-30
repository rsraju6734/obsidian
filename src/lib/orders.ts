import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "./db";
import { deliveryFor } from "./money";
import { readSettings } from "./settings";
import { buildOrderMessage, instagramLink, messengerLink, whatsappLink } from "./order-message";
import type { z } from "zod";
import type { orderInput } from "./validators";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function orderCode(prefix: string) {
  const b = randomBytes(6);
  let s = "";
  for (const x of b) s += ALPHABET[x % ALPHABET.length];
  return `${prefix}-${s}`;
}

export class OrderError extends Error {
  constructor(
    message: string,
    public status = 400,
    public detail?: unknown,
  ) {
    super(message);
  }
}

/**
 * Creates an order using ONLY trusted database values for price, stock and totals.
 * Client-supplied prices are never read.
 */
export async function placeOrder(input: z.infer<typeof orderInput>, ipHash: string) {
  const settings = await readSettings();
  const channelReady =
    (input.channel === "whatsapp" && settings.whatsappNumber) ||
    (input.channel === "instagram" && settings.instagramUsername) ||
    (input.channel === "messenger" && settings.messengerUsername);
  if (!channelReady) throw new OrderError("This ordering channel is not available right now.", 409);

  // Merge duplicate lines for the same variant.
  const qty = new Map<string, number>();
  for (const it of input.items) qty.set(it.variantId, (qty.get(it.variantId) ?? 0) + it.quantity);

  const variants = await db.productVariant.findMany({
    where: { id: { in: [...qty.keys()] } },
    include: { product: true },
  });

  const problems: { variantId: string; reason: string; available?: number }[] = [];
  const items = [...qty.entries()].map(([variantId, quantity]) => {
    const v = variants.find((x) => x.id === variantId);
    if (!v || !v.product.isActive) {
      problems.push({ variantId, reason: "unavailable" });
      return null;
    }
    if (quantity > 20) problems.push({ variantId, reason: "max_quantity" });
    if (v.stock < quantity) problems.push({ variantId, reason: "insufficient_stock", available: v.stock });
    const unitPrice = v.product.price + v.priceDelta;
    return {
      productId: v.productId,
      variantId: v.id,
      productName: v.product.name,
      sku: v.product.sku,
      size: v.size,
      color: v.color,
      unitPrice,
      quantity,
      lineTotal: unitPrice * quantity,
    };
  });
  if (problems.length) throw new OrderError("Some items in your bag changed. Please review it.", 409, problems);

  const clean = items.filter((x): x is NonNullable<typeof x> => !!x);
  const subtotal = clean.reduce((n, i) => n + i.lineTotal, 0);
  const delivery = deliveryFor(subtotal, settings.deliveryCharge, settings.freeDeliveryThreshold);
  const total = subtotal + delivery;
  const prefix = (settings.brandName.replace(/[^A-Za-z]/g, "").slice(0, 3) || "ORD").toUpperCase();

  let order;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      order = await db.order.create({
        data: {
          code: orderCode(prefix),
          channel: input.channel,
          customerName: input.customer.name,
          customerPhone: input.customer.phone,
          customerEmail: input.customer.email,
          address: input.customer.address,
          city: input.customer.city,
          note: input.customer.note,
          subtotal,
          delivery,
          total,
          currency: settings.currency,
          ipHash,
          items: { create: clean },
        },
      });
      break;
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  if (!order) throw new OrderError("Could not create order", 500);

  const message = buildOrderMessage({
    code: order.code,
    brandName: settings.brandName,
    currency: settings.currency,
    locale: settings.locale,
    items: clean,
    subtotal,
    delivery,
    total,
    customer: input.customer,
  });

  const link =
    input.channel === "whatsapp"
      ? whatsappLink(settings.whatsappNumber, message)
      : input.channel === "instagram"
        ? instagramLink(settings.instagramUsername)
        : messengerLink(settings.messengerUsername);

  return { code: order.code, message, link, subtotal, delivery, total, prefilled: input.channel === "whatsapp" };
}

/**
 * Status transitions + stock accounting. Stock is deducted when an order is
 * confirmed (moved to processing/completed) and returned if it is cancelled after that.
 * Unconfirmed messaging orders therefore never lock inventory.
 */
export async function changeOrderStatus(orderId: string, status: string, adminNote?: string) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new OrderError("Order not found", 404);
    if (order.status === "cancelled" && status !== "cancelled") throw new OrderError("Cancelled orders cannot be reopened", 409);
    if (order.status === "completed" && status === "pending") throw new OrderError("Completed orders cannot go back to pending", 409);

    let stockApplied = order.stockApplied;
    const confirming = (status === "processing" || status === "completed") && !order.stockApplied;
    const releasing = status === "cancelled" && order.stockApplied;

    if (confirming) {
      for (const it of order.items) {
        if (!it.variantId) continue;
        const res = await tx.productVariant.updateMany({
          where: { id: it.variantId, stock: { gte: it.quantity } },
          data: { stock: { decrement: it.quantity } },
        });
        if (res.count === 0) throw new OrderError(`Not enough stock for ${it.productName} (${it.size}/${it.color})`, 409);
      }
      stockApplied = true;
    }
    if (releasing) {
      for (const it of order.items) {
        if (!it.variantId) continue;
        await tx.productVariant.updateMany({ where: { id: it.variantId }, data: { stock: { increment: it.quantity } } });
      }
      stockApplied = false;
    }
    return tx.order.update({
      where: { id: orderId },
      data: { status, stockApplied, ...(adminNote !== undefined ? { adminNote } : {}) },
      include: { items: true },
    });
  });
}
