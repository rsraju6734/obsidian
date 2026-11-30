"use client";
import { useMemo, useRef, useState } from "react";
import { flyToBag, replayClass } from "@/lib/fx";
import type { ProductDTO } from "@/lib/types";
import { useCart } from "@/components/cart/CartProvider";
import { useStore } from "@/components/StoreProvider";
import { QtyStepper } from "@/components/cart/CartLines";
import { imagesForColor } from "./ProductCard";

/** Colour + size + quantity selection with live stock and add-to-bag. Shared by PDP and Quick View. */
export default function VariantPicker({
  p,
  color,
  onColor,
  compact = false,
  imageRef,
}: {
  imageRef?: React.RefObject<HTMLElement | null>;
  p: ProductDTO;
  color: string | null;
  onColor: (c: string) => void;
  compact?: boolean;
}) {
  const { add } = useCart();
  const { money, isWished, toggleWish } = useStore();
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [warn, setWarn] = useState(false);
  const sizeRow = useRef<HTMLDivElement>(null);

  const variant = useMemo(() => p.variants.find((v) => v.color === color && v.size === size) ?? null, [p, color, size]);
  const stockForSize = (s: string) => p.variants.find((v) => v.color === color && v.size === s)?.stock ?? 0;
  const max = variant ? Math.min(20, variant.stock) : 20;

  const submit = () => {
    if (!variant) {
      setWarn(true);
      replayClass(sizeRow.current, "shake");
      return;
    }
    if (variant.stock === 0) return;
    const img = imagesForColor(p, color)[0];
    add({
      variantId: variant.id,
      productId: p.id,
      slug: p.slug,
      name: p.name,
      sku: p.sku,
      image: img?.url ?? "",
      size: variant.size,
      color: variant.color,
      unitPrice: variant.price,
      quantity: Math.min(qty, variant.stock),
      maxStock: variant.stock,
    }, { open: false });
    const from = imageRef?.current?.querySelector("img")?.getBoundingClientRect() ?? null;
    flyToBag(img?.url ?? "", from);
  };

  return (
    <div className="space-y-7">
      <div>
        <div className="flex items-baseline justify-between">
          <p className="label !mb-0">Colour</p>
          <p className="text-[13px]">{color}</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
          {p.colors.map((c) => (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={color === c.name}
              aria-label={c.name}
              title={c.name}
              onClick={() => {
                onColor(c.name);
                setSize(null);
                setQty(1);
              }}
              className={`grid size-10 place-items-center rounded-full transition ${color === c.name ? "ring-1 ring-ink ring-offset-2 ring-offset-paper" : "hover:scale-105"}`}
            >
              <span className="block size-8 rounded-full border border-black/10" style={{ background: c.hex }} />
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <p className="label !mb-0">Size</p>
          {!compact && (
            <a href="#size-guide" className="text-[12px] text-mute underline underline-offset-4 hover:text-ink">
              Size guide
            </a>
          )}
        </div>
        <div ref={sizeRow} className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Size">
          {p.sizes.map((s) => {
            const st = stockForSize(s);
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                disabled={st === 0}
                onClick={() => {
                  setSize(s);
                  setWarn(false);
                  setQty((q) => Math.min(q, Math.max(1, st)));
                }}
                className={`relative h-11 rounded-xl border text-[13px] transition ${
                  size === s ? "border-ink bg-ink text-paper" : "border-line bg-white hover:border-ink/50"
                } disabled:cursor-not-allowed disabled:bg-transparent disabled:text-mute/40 disabled:line-through`}
              >
                {s}
                {st > 0 && st <= 3 && <span className="absolute -top-1.5 right-1 rounded-full bg-warn px-1 text-[9px] text-white">{st}</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 min-h-5 text-[12px]" aria-live="polite">
          {warn && !size ? (
            <span className="text-accent">Please choose a size.</span>
          ) : variant ? (
            variant.stock === 0 ? (
              <span className="text-accent">Out of stock in this size.</span>
            ) : variant.stock <= 3 ? (
              <span className="text-warn">Only {variant.stock} left in stock.</span>
            ) : (
              <span className="text-ok">In stock — ready to ship.</span>
            )
          ) : p.totalStock === 0 ? (
            <span className="text-accent">Sold out.</span>
          ) : (
            <span className="text-mute">Select a size to see availability.</span>
          )}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <QtyStepper value={qty} max={max} onChange={(n) => setQty(Math.max(1, Math.min(max, n)))} label={p.name} />
        <button type="button" onClick={submit} disabled={p.totalStock === 0 || variant?.stock === 0} className="btn-primary h-12 flex-1">
          Add to bag{variant ? ` — ${money(variant.price * qty)}` : ""}
        </button>
        <button
          type="button"
          onClick={() => toggleWish(p.slug)}
          aria-pressed={isWished(p.slug)}
          aria-label="Wishlist"
          className="grid size-12 shrink-0 place-items-center rounded-full border border-line hover:border-ink"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={isWished(p.slug) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" className={isWished(p.slug) ? "text-accent" : ""} aria-hidden>
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
