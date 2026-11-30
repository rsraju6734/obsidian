"use client";
import { useState } from "react";
import { useCart } from "./CartProvider";
import { CartLines, CartTotals, EmptyCart } from "./CartLines";
import Checkout from "./Checkout";

export default function CartPageClient() {
  const { lines, hydrated } = useCart();
  const [checkout, setCheckout] = useState(false);
  if (!hydrated) return <div className="skeleton mt-12 h-64 rounded-2xl" aria-busy="true" />;
  if (checkout)
    return (
      <div className="mx-auto mt-12 h-[80svh] max-w-xl overflow-hidden rounded-[24px] border border-line bg-paper">
        <Checkout onBack={() => setCheckout(false)} />
      </div>
    );
  if (lines.length === 0) return <EmptyCart />;
  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_400px]">
      <CartLines />
      <aside className="h-fit rounded-[24px] border border-line bg-white/60 p-7 lg:sticky lg:top-24">
        <CartTotals />
        <button type="button" className="btn-primary mt-6 w-full" onClick={() => setCheckout(true)}>
          Checkout
        </button>
        <p className="mt-4 text-center text-[12px] text-mute">No account needed · Confirm on WhatsApp, Instagram or Messenger</p>
      </aside>
    </div>
  );
}
