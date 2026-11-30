import type { Metadata } from "next";
import CartPageClient from "@/components/cart/CartPageClient";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-x pb-28 pt-14">
      <h1 className="font-display text-[clamp(44px,7vw,100px)] leading-[0.9] tracking-[-0.055em]">
        Your <span className="font-serif italic">bag</span>
      </h1>
      <CartPageClient />
    </div>
  );
}
