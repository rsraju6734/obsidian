"use client";
import { useRef } from "react";
import type { ProductDTO } from "@/lib/types";
import ProductCard from "@/components/product/ProductCard";
import { Reveal } from "@/components/Reveal";

export default function ProductRail({ products }: { products: ProductDTO[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar -mx-[clamp(20px,4vw,56px)] flex snap-x snap-mandatory scroll-px-[clamp(20px,4vw,56px)] gap-5 overflow-x-auto px-[clamp(20px,4vw,56px)] pb-2">
        {products.map((p, i) => (
          <Reveal key={p.id} delay={i * 70} className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-[calc((100%-3*20px)/4)] xl:w-[23%]">
            <ProductCard p={p} />
          </Reveal>
        ))}
      </div>
      <div className="mt-8 flex justify-end gap-2 max-sm:hidden">
        <button type="button" aria-label="Previous" onClick={() => scroll(-1)} className="grid size-11 place-items-center rounded-full border border-line transition hover:border-ink">
          ←
        </button>
        <button type="button" aria-label="Next" onClick={() => scroll(1)} className="grid size-11 place-items-center rounded-full border border-line transition hover:border-ink">
          →
        </button>
      </div>
    </div>
  );
}
