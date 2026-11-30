"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { flyToBag, replayClass } from "@/lib/fx";
import type { ProductDTO } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";
import { useCart } from "@/components/cart/CartProvider";
import QuickView from "./QuickView";

export function imagesForColor(p: ProductDTO, color: string | null) {
  const own = color ? p.images.filter((i) => i.color === color) : [];
  return own.length ? own : p.images;
}

export function Badges({ p }: { p: ProductDTO }) {
  const off = p.compareAt ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
  const tags: { t: string; c: string }[] = [];
  if (p.totalStock === 0) tags.push({ t: "Sold out", c: "bg-ink text-paper" });
  else if (p.flags.limited) tags.push({ t: "Limited", c: "bg-ink text-paper" });
  if (off > 0) tags.push({ t: `−${off}%`, c: "bg-accent text-paper" });
  if (p.flags.newArrival && tags.length < 2) tags.push({ t: "New", c: "bg-white text-ink" });
  if (!tags.length) return null;
  return (
    <div className="pointer-events-none absolute left-3 top-3 z-10 flex gap-1.5">
      {tags.map((x) => (
        <span key={x.t} className={`rounded-full px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] uppercase ${x.c}`}>
          {x.t}
        </span>
      ))}
    </div>
  );
}

export function Price({ p, className = "" }: { p: Pick<ProductDTO, "price" | "compareAt">; className?: string }) {
  const { money } = useStore();
  return (
    <span className={`tabular-nums ${className}`}>
      {p.compareAt ? <span className="text-accent">{money(p.price)}</span> : money(p.price)}
      {p.compareAt && <s className="ml-2 text-mute">{money(p.compareAt)}</s>}
    </span>
  );
}

export default function ProductCard({ p, priority = false }: { p: ProductDTO; priority?: boolean }) {
  const { isWished, toggleWish } = useStore();
  const { add } = useCart();
  const [color, setColor] = useState<string | null>(p.colors[0]?.name ?? null);
  const [picking, setPicking] = useState(false);
  const [quick, setQuick] = useState(false);
  const imgs = useMemo(() => imagesForColor(p, color), [p, color]);
  const front = imgs[0];
  const back = imgs[1];
  const wished = isWished(p.slug);
  const frame = useRef<HTMLDivElement>(null);
  const heart = useRef<HTMLButtonElement>(null);

  // Depth: subtle pointer tilt (mouse only); the floor shadow lags behind (follow-through).
  const onTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty("--ry", `${px * 6}deg`);
    e.currentTarget.style.setProperty("--rx", `${-py * 6}deg`);
    e.currentTarget.style.setProperty("--sx2", `${-px * 14}px`);
    e.currentTarget.style.setProperty("--sy2", `${-py * 10 + 6}px`);
  };
  const resetTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    for (const k of ["--ry", "--rx", "--sx2", "--sy2"]) e.currentTarget.style.removeProperty(k);
    setPicking(false);
  };

  const quickAdd = (size: string) => {
    const v = p.variants.find((x) => x.size === size && x.color === color);
    if (!v || v.stock === 0) return;
    add({
      variantId: v.id,
      productId: p.id,
      slug: p.slug,
      name: p.name,
      sku: p.sku,
      image: front?.url ?? "",
      size: v.size,
      color: v.color,
      unitPrice: v.price,
      quantity: 1,
      maxStock: v.stock,
    }, { open: false });
    setPicking(false);
    const img = frame.current?.querySelector("img");
    flyToBag(front?.url ?? "", img?.getBoundingClientRect() ?? null);
  };

  return (
    <article className="group relative">
      <div ref={frame} className="tilt studio relative aspect-[4/5] overflow-hidden rounded-[18px]" onPointerMove={onTilt} onPointerLeave={resetTilt}>
        <Badges p={p} />
        <button
          ref={heart}
          type="button"
          onClick={() => {
            toggleWish(p.slug);
            if (!wished) replayClass(heart.current?.querySelector("svg") ?? null, "heart-pop");
          }}
          aria-pressed={wished}
          aria-label={wished ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/70 backdrop-blur transition hover:bg-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill={wished ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" className={wished ? "text-accent" : ""} aria-hidden>
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
          </svg>
        </button>
        <span aria-hidden className="tilt-shadow pointer-events-none absolute inset-x-[18%] bottom-[7%] h-[6%] rounded-[50%] bg-[rgba(40,34,28,0.18)] blur-md" />
        <Link href={`/product/${p.slug}`} className="absolute inset-0 block" aria-label={p.name}>
          {front && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={front.url}
              alt={front.alt}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className={`absolute inset-0 h-full w-full object-contain p-[9%] drop-shadow-[0_24px_22px_rgba(40,34,28,0.16)] transition-all duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] ${back ? "group-hover:opacity-0" : ""}`}
            />
          )}
          {back && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={back.url}
              alt=""
              aria-hidden
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full scale-[0.97] object-contain p-[9%] opacity-0 drop-shadow-[0_24px_22px_rgba(40,34,28,0.16)] transition-all duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02] group-hover:opacity-100"
            />
          )}
        </Link>

        {/* quick actions */}
        <div className="absolute inset-x-3 bottom-3 z-10 translate-y-3 opacity-0 transition-all duration-500 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 max-lg:translate-y-0 max-lg:opacity-100">
          {picking ? (
            <div className="rounded-2xl bg-white/90 p-2 backdrop-blur" role="group" aria-label="Choose a size">
              <div className="flex flex-wrap justify-center gap-1">
                {p.sizes.map((s) => {
                  const v = p.variants.find((x) => x.size === s && x.color === color);
                  const out = !v || v.stock === 0;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={out}
                      onClick={() => quickAdd(s)}
                      className="h-9 min-w-10 rounded-full px-3 text-[12px] hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:text-mute/50 disabled:line-through disabled:hover:bg-transparent"
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPicking(true)}
                disabled={p.totalStock === 0}
                className="h-10 min-w-0 flex-1 rounded-full bg-ink text-[11px] tracking-[0.14em] text-paper uppercase transition hover:bg-[#2c2b29] disabled:opacity-40"
              >
                {p.totalStock === 0 ? (
                  "Sold out"
                ) : (
                  <>
                    <span className="sm:hidden">Add</span>
                    <span className="max-sm:hidden">Add to bag</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setQuick(true)}
                aria-label={`Quick view ${p.name}`}
                className="h-10 shrink-0 rounded-full bg-white/85 px-4 text-[11px] tracking-[0.14em] uppercase backdrop-blur transition hover:bg-white max-sm:px-3"
              >
                <span className="sm:hidden">View</span>
                <span className="max-sm:hidden">Quick view</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[14px] font-medium">
            <Link href={`/product/${p.slug}`} className="link-u">
              {p.name}
            </Link>
          </h3>
          <p className="mt-1 text-[12px] text-mute">
            {p.category?.name}
            {p.sizes.length > 0 && <span> · {p.sizes[0]}–{p.sizes[p.sizes.length - 1]}</span>}
          </p>
        </div>
        <Price p={p} className="shrink-0 text-[14px]" />
      </div>
      {p.colors.length > 1 && (
        <div className="mt-3 flex items-center gap-1.5" role="radiogroup" aria-label={`${p.name} colours`}>
          {p.colors.map((c) => (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={color === c.name}
              aria-label={c.name}
              title={c.name}
              onClick={() => setColor(c.name)}
              onMouseEnter={() => setColor(c.name)}
              className={`grid size-5 place-items-center rounded-full ${color === c.name ? "ring-1 ring-ink ring-offset-1 ring-offset-paper" : ""}`}
            >
              <span className="block size-3.5 rounded-full border border-black/10" style={{ background: c.hex }} />
            </button>
          ))}
        </div>
      )}
      {quick && <QuickView p={p} initialColor={color} onClose={() => setQuick(false)} />}
    </article>
  );
}
