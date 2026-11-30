"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { CategoryDTO, ProductDTO } from "@/lib/types";
import ProductCard from "@/components/product/ProductCard";
import { useStore } from "@/components/StoreProvider";

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "new", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name A–Z" },
] as const;

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];

export default function ShopBrowser({
  products,
  categories,
  lockCategory,
}: {
  products: ProductDTO[];
  categories: CategoryDTO[];
  lockCategory?: boolean;
}) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { wishlist, money } = useStore();

  const q = (sp.get("q") ?? "").trim().toLowerCase();
  const cat = sp.get("category") ?? "";
  const gender = sp.get("gender") ?? "";
  const sort = sp.get("sort") ?? "featured";
  const sizes = sp.getAll("size");
  const colors = sp.getAll("color");
  const maxPrice = Number(sp.get("max")) || 0;
  const inStock = sp.get("stock") === "1";
  const wishOnly = sp.get("wishlist") === "1";

  const setParam = (mut: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(sp.toString());
    mut(next);
    start(() => router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false }));
  };
  const toggleMulti = (key: string, val: string) =>
    setParam((p) => {
      const cur = p.getAll(key);
      p.delete(key);
      (cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]).forEach((v) => p.append(key, v));
    });

  const allSizes = useMemo(
    () => [...new Set(products.flatMap((p) => p.sizes))].sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b)),
    [products],
  );
  const allColors = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => p.colors.forEach((c) => m.set(c.name, c.hex)));
    return [...m.entries()];
  }, [products]);
  const priceCeil = useMemo(() => Math.max(0, ...products.map((p) => p.price)), [products]);

  const list = useMemo(() => {
    let r = products.filter((p) => {
      if (wishOnly && !wishlist.includes(p.slug)) return false;
      if (q && !`${p.name} ${p.description} ${p.category?.name ?? ""} ${p.sku} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase().includes(q)) return false;
      if (cat && p.category?.slug !== cat) return false;
      if (gender && p.gender !== gender && p.gender !== "unisex") return false;
      if (sizes.length && !p.variants.some((v) => sizes.includes(v.size) && (!inStock || v.stock > 0))) return false;
      if (colors.length && !p.colors.some((c) => colors.includes(c.name))) return false;
      if (maxPrice && p.price > maxPrice) return false;
      if (inStock && p.totalStock === 0) return false;
      return true;
    });
    r = [...r];
    if (sort === "price-asc") r.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") r.sort((a, b) => b.price - a.price);
    else if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "new") r.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else r.sort((a, b) => Number(b.flags.featured) - Number(a.flags.featured));
    return r;
  }, [products, q, cat, gender, sizes, colors, maxPrice, inStock, wishOnly, wishlist, sort]);

  const activeCount = [cat && !lockCategory, gender, maxPrice, inStock, wishOnly].filter(Boolean).length + sizes.length + colors.length + (q ? 1 : 0);

  const Filters = (
    <div className="space-y-9">
      {!lockCategory && (
        <div>
          <p className="label">Category</p>
          <div className="flex flex-wrap gap-2">
            {[{ slug: "", name: "All" }, ...categories].map((c) => (
              <button key={c.slug || "all"} type="button" onClick={() => setParam((p) => (c.slug ? p.set("category", c.slug) : p.delete("category")))} className={`rounded-full border px-4 py-2 text-[12px] transition ${cat === c.slug ? "border-ink bg-ink text-paper" : "border-line hover:border-ink/50"}`}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="label">For</p>
        <div className="flex flex-wrap gap-2">
          {[
            ["", "Everyone"],
            ["men", "Men"],
            ["women", "Women"],
          ].map(([v, l]) => (
            <button key={v} type="button" onClick={() => setParam((p) => (v ? p.set("gender", v) : p.delete("gender")))} className={`rounded-full border px-4 py-2 text-[12px] transition ${gender === v ? "border-ink bg-ink text-paper" : "border-line hover:border-ink/50"}`}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Size</p>
        <div className="grid grid-cols-5 gap-2">
          {allSizes.map((s) => (
            <button key={s} type="button" aria-pressed={sizes.includes(s)} onClick={() => toggleMulti("size", s)} className={`h-10 rounded-lg border text-[12px] transition ${sizes.includes(s) ? "border-ink bg-ink text-paper" : "border-line hover:border-ink/50"}`}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Colour</p>
        <div className="flex flex-wrap gap-2.5">
          {allColors.map(([name, hex]) => (
            <button key={name} type="button" title={name} aria-label={name} aria-pressed={colors.includes(name)} onClick={() => toggleMulti("color", name)} className={`grid size-8 place-items-center rounded-full ${colors.includes(name) ? "ring-1 ring-ink ring-offset-2 ring-offset-paper" : ""}`}>
              <span className="block size-6 rounded-full border border-black/10" style={{ background: hex }} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <p className="label">Max price</p>
          <p className="text-[12px]">{maxPrice ? money(maxPrice) : "Any"}</p>
        </div>
        <input
          type="range"
          min={0}
          max={priceCeil}
          step={10000}
          value={maxPrice || priceCeil}
          onChange={(e) => setParam((p) => (Number(e.target.value) >= priceCeil ? p.delete("max") : p.set("max", e.target.value)))}
          className="w-full accent-ink"
          aria-label="Maximum price"
        />
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-[13px]">
        <input type="checkbox" checked={inStock} onChange={(e) => setParam((p) => (e.target.checked ? p.set("stock", "1") : p.delete("stock")))} className="size-4 accent-ink" />
        In stock only
      </label>
      {activeCount > 0 && (
        <button type="button" onClick={() => setParam((p) => ["q", "gender", "size", "color", "max", "stock", "wishlist", ...(lockCategory ? [] : ["category"])].forEach((k) => p.delete(k)))} className="text-[12px] underline underline-offset-4">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="grid gap-12 lg:grid-cols-[260px_1fr]">
      <aside className="max-lg:hidden">
        <div className="sticky top-24">{Filters}</div>
      </aside>

      <div>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <p className="text-[13px] text-mute" aria-live="polite">
            {pending ? "Updating…" : `${list.length} ${list.length === 1 ? "piece" : "pieces"}`}
            {q && (
              <>
                {" "}
                for “<span className="text-ink">{sp.get("q")}</span>”
              </>
            )}
            {wishOnly && " in your wishlist"}
          </p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setFiltersOpen(true)} className="btn-ghost h-10 lg:hidden">
              Filters {activeCount > 0 && `(${activeCount})`}
            </button>
            <label className="sr-only" htmlFor="sort">
              Sort
            </label>
            <select id="sort" value={sort} onChange={(e) => setParam((p) => (e.target.value === "featured" ? p.delete("sort") : p.set("sort", e.target.value)))} className="field h-10 w-auto rounded-full pr-8 text-[13px]">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-display text-[28px] tracking-tight">{wishOnly ? "Your wishlist is empty" : "Nothing matches — yet"}</p>
            <p className="mt-2 text-[14px] text-mute">{wishOnly ? "Tap the heart on any piece to save it here." : "Try removing a filter or searching for something else."}</p>
            <button type="button" className="btn-primary mt-8" onClick={() => router.replace(pathname)}>
              {wishOnly ? "Browse pieces" : "Reset filters"}
            </button>
          </div>
        ) : (
          <div className={`grid grid-cols-2 gap-x-4 gap-y-12 transition-opacity md:gap-x-5 xl:grid-cols-3 ${pending ? "opacity-60" : ""}`}>
            {list.map((p, i) => (
              <ProductCard key={p.id} p={p} priority={i < 3} />
            ))}
          </div>
        )}
      </div>

      {/* mobile filters sheet */}
      <div className={`fixed inset-0 z-[65] lg:hidden ${filtersOpen ? "" : "pointer-events-none"}`} inert={!filtersOpen}>
        <div className={`absolute inset-0 bg-ink/30 transition-opacity ${filtersOpen ? "opacity-100" : "opacity-0"}`} onClick={() => setFiltersOpen(false)} />
        <div data-lenis-prevent className={`absolute inset-x-0 bottom-0 max-h-[85svh] overflow-y-auto rounded-t-[28px] bg-paper p-6 transition-transform duration-500 ${filtersOpen ? "translate-y-0" : "translate-y-full"}`} role="dialog" aria-label="Filters">
          <div className="mb-6 flex items-center justify-between">
            <p className="eyebrow">Filters</p>
            <button type="button" onClick={() => setFiltersOpen(false)} className="text-[13px] underline">
              Done
            </button>
          </div>
          {Filters}
          <button type="button" onClick={() => setFiltersOpen(false)} className="btn-primary mt-8 w-full">
            Show {list.length} pieces
          </button>
        </div>
      </div>
    </div>
  );
}
