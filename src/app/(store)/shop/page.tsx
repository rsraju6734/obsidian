import type { Metadata } from "next";
import { Suspense } from "react";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { GridSkeleton } from "@/components/shop/GridSkeleton";
import { getAllProducts, getCategories } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Every piece in the current collection — tees, hoodies, jackets, shirts and numbered jerseys.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const [products, categories] = await Promise.all([getAllProducts(), getCategories()]);
  return (
    <div className="container-x pb-28 pt-14">
      <header className="mb-14">
        <p className="eyebrow text-mute">Shop</p>
        <h1 className="mt-4 font-display text-[clamp(48px,8vw,120px)] leading-[0.86] tracking-[-0.06em]">
          All <span className="font-serif italic tracking-[-0.03em]">pieces</span>
        </h1>
      </header>
      <Suspense fallback={<GridSkeleton />}>
        <ShopBrowser products={products} categories={categories} />
      </Suspense>
    </div>
  );
}
