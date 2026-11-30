import { formatMoney } from "./money";

export type OrderSummaryInput = {
  code: string;
  brandName: string;
  currency: string;
  locale: string;
  items: { productName: string; sku: string; size: string; color: string; quantity: number; unitPrice: number; lineTotal: number }[];
  subtotal: number;
  delivery: number;
  total: number;
  customer: { name: string; phone: string; email: string; address: string; city: string; note: string };
};

/** Plain-text order summary. Same text for WhatsApp prefill and copy/paste on Instagram/Messenger. */
export function buildOrderMessage(o: OrderSummaryInput) {
  const m = (n: number) => formatMoney(n, o.currency, o.locale);
  const lines: string[] = [];
  lines.push(`Hello ${o.brandName}! I'd like to place an order.`);
  lines.push("");
  lines.push(`Order ID: ${o.code}`);
  lines.push("");
  o.items.forEach((it, i) => {
    lines.push(`${i + 1}. ${it.productName}`);
    lines.push(`   Product ID: ${it.sku}`);
    lines.push(`   Size: ${it.size} | Colour: ${it.color}`);
    lines.push(`   Qty: ${it.quantity} x ${m(it.unitPrice)} = ${m(it.lineTotal)}`);
  });
  lines.push("");
  lines.push(`Subtotal: ${m(o.subtotal)}`);
  lines.push(`Delivery: ${o.delivery === 0 ? "Free" : m(o.delivery)}`);
  lines.push(`Grand total: ${m(o.total)}`);
  const c = o.customer;
  const contact = [
    c.name && `Name: ${c.name}`,
    c.phone && `Phone: ${c.phone}`,
    c.email && `Email: ${c.email}`,
    (c.address || c.city) && `Address: ${[c.address, c.city].filter(Boolean).join(", ")}`,
    c.note && `Note: ${c.note}`,
  ].filter(Boolean) as string[];
  if (contact.length) {
    lines.push("");
    lines.push(...contact);
  }
  return lines.join("\n");
}

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
export function instagramLink(username: string) {
  return `https://ig.me/m/${encodeURIComponent(username)}`;
}
export function messengerLink(username: string) {
  return `https://m.me/${encodeURIComponent(username)}`;
}
