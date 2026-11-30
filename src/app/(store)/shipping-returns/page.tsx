import type { Metadata } from "next";
import Prose from "@/components/layout/Prose";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Shipping & returns", alternates: { canonical: "/shipping-returns" } };

export default async function ShippingPage() {
  const s = await getSettings();
  const m = (n: number) => formatMoney(n, s.currency, s.locale);
  return (
    <Prose eyebrow="Help" title="Shipping &" italic="returns">
      <h2>Delivery charges</h2>
      <ul>
        <li>Standard delivery: {s.deliveryCharge === 0 ? "free" : m(s.deliveryCharge)} per order.</li>
        {s.freeDeliveryThreshold > 0 && <li>Complimentary delivery on orders of {m(s.freeDeliveryThreshold)} or more.</li>}
        <li>The exact delivery charge is always shown in your bag and in your order summary.</li>
      </ul>
      <h2>Delivery times</h2>
      <p>Orders are dispatched within 1–2 working days of confirmation and usually arrive within 3–6 working days. We share tracking details in the same chat you ordered from.</p>
      <h2>Exchanges &amp; returns</h2>
      <ul>
        <li>Unworn, unwashed pieces with tags attached can be exchanged or returned within 7 days of delivery.</li>
        <li>Message us with your order ID to start an exchange or return.</li>
        <li>Numbered limited-edition pieces can be exchanged for size only, subject to availability.</li>
      </ul>
      <h2>Damaged or wrong item?</h2>
      <p>Send us a photo within 48 hours of delivery and we&apos;ll replace it at no cost.</p>
    </Prose>
  );
}
