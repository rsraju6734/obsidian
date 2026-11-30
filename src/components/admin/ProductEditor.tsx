"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAdmin } from "./AdminContext";
import { Card, PageTitle } from "./AdminShell";
import ImageUpload from "./ImageUpload";
import { inputToMinor, minorToInput, useLoad } from "./useLoad";

type Variant = { id?: string; size: string; color: string; colorHex: string; stock: number; priceDelta: number };
type Img = { url: string; alt: string; color: string | null };
type Form = {
  name: string;
  slug: string;
  sku: string;
  description: string;
  details: string;
  gender: "men" | "women" | "unisex";
  price: string;
  compareAt: string;
  categoryId: string;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isTrending: boolean;
  isLimited: boolean;
  images: Img[];
  variants: Variant[];
};

const EMPTY: Form = {
  name: "",
  slug: "",
  sku: "",
  description: "",
  details: "",
  gender: "unisex",
  price: "",
  compareAt: "",
  categoryId: "",
  isActive: true,
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: true,
  isTrending: false,
  isLimited: false,
  images: [],
  variants: [],
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);

type FlagKey = "isActive" | "isFeatured" | "isBestSeller" | "isNewArrival" | "isTrending" | "isLimited";
function Toggle({ f, set, editable, k, label }: { f: Form; set: <K extends keyof Form>(k: K, v: Form[K]) => void; editable: boolean; k: FlagKey; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-2 text-[13px]">
      {label}
      <input type="checkbox" checked={f[k]} onChange={(e) => set(k, e.target.checked)} className="size-4 accent-ink" disabled={!editable} />
    </label>
  );
}

type ApiProduct = Omit<Form, "price" | "compareAt" | "categoryId"> & { price: number; compareAt: number | null; categoryId: string | null };

export default function ProductEditor({ id }: { id: string | null }) {
  const router = useRouter();
  const { api, toast, can } = useAdmin();
  const editable = can("products:write");
  const { data: cats } = useLoad<{ id: string; name: string }[]>("/api/admin/categories");
  const { data: existing, error } = useLoad<ApiProduct>(id ? `/api/admin/products/${id}` : null);
  const [f, setF] = useState<Form>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sizesInput, setSizesInput] = useState("S, M, L, XL");
  const [colorRows, setColorRows] = useState<{ name: string; hex: string }[]>([{ name: "Black", hex: "#1d1d1f" }]);

  useEffect(() => {
    if (!existing) return;
    setF({
      ...EMPTY,
      ...existing,
      price: minorToInput(existing.price),
      compareAt: minorToInput(existing.compareAt),
      categoryId: existing.categoryId ?? "",
      images: existing.images.map((i) => ({ url: i.url, alt: i.alt, color: i.color })),
      variants: existing.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, colorHex: v.colorHex, stock: v.stock, priceDelta: v.priceDelta })),
    });
    const sizes = [...new Set(existing.variants.map((v) => v.size))];
    const colors = new Map<string, string>();
    existing.variants.forEach((v) => colors.set(v.color, v.colorHex));
    if (sizes.length) setSizesInput(sizes.join(", "));
    if (colors.size) setColorRows([...colors.entries()].map(([name, hex]) => ({ name, hex })));
  }, [existing]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const colorsInUse = useMemo(() => [...new Set(f.variants.map((v) => v.color))], [f.variants]);

  const generate = () => {
    const sizes = sizesInput
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const next: Variant[] = [];
    for (const c of colorRows.filter((c) => c.name.trim())) {
      for (const s of sizes) {
        const old = f.variants.find((v) => v.size === s && v.color.toLowerCase() === c.name.trim().toLowerCase());
        next.push(old ? { ...old, colorHex: c.hex } : { size: s, color: c.name.trim(), colorHex: c.hex, stock: 0, priceDelta: 0 });
      }
    }
    set("variants", next);
  };

  const save = async () => {
    setBusy(true);
    setErr(null);
    const body = {
      name: f.name,
      slug: f.slug,
      sku: f.sku,
      description: f.description,
      details: f.details,
      gender: f.gender,
      price: inputToMinor(f.price),
      compareAt: f.compareAt.trim() ? inputToMinor(f.compareAt) : null,
      categoryId: f.categoryId || null,
      isActive: f.isActive,
      isFeatured: f.isFeatured,
      isBestSeller: f.isBestSeller,
      isNewArrival: f.isNewArrival,
      isTrending: f.isTrending,
      isLimited: f.isLimited,
      images: f.images,
      variants: f.variants,
    };
    try {
      if (id) {
        await api(`/api/admin/products/${id}`, { method: "PUT", body });
        toast("Product saved");
        router.refresh();
      } else {
        const r = await api<{ id: string }>("/api/admin/products", { body });
        toast("Product created");
        router.replace(`/admin/products/${r.id}`);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const move = (i: number, d: -1 | 1) => {
    const imgs = [...f.images];
    const j = i + d;
    if (j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j]!, imgs[i]!];
    set("images", imgs);
  };

  if (error) return <p className="text-accent">{error}</p>;
  if (id && !existing) return <div className="skeleton h-[70svh] rounded-2xl" />;

  return (
    <>
      <Link href="/admin/products" className="text-[12px] text-mute hover:text-ink">
        ← Products
      </Link>
      <PageTitle
        title={id ? f.name || "Edit product" : "New product"}
        action={
          <div className="flex gap-2">
            {id && f.slug && (
              <Link href={`/product/${f.slug}`} target="_blank" className="btn-ghost h-10">
                View ↗
              </Link>
            )}
            {editable && (
              <button type="button" onClick={save} disabled={busy} className="btn-primary h-10">
                {busy ? "Saving…" : "Save product"}
              </button>
            )}
          </div>
        }
      />
      {err && (
        <p role="alert" className="mb-5 rounded-xl bg-accent/5 p-3 text-[13px] text-accent">
          {err}
        </p>
      )}
      <fieldset disabled={!editable} className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="label" htmlFor="name">
                  Name
                </label>
                <input
                  id="name"
                  className="field"
                  value={f.name}
                  maxLength={120}
                  onChange={(e) => {
                    set("name", e.target.value);
                    if (!slugTouched) set("slug", slugify(e.target.value));
                  }}
                />
              </div>
              <div>
                <label className="label" htmlFor="slug">
                  URL slug
                </label>
                <input
                  id="slug"
                  className="field"
                  value={f.slug}
                  maxLength={80}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", slugify(e.target.value));
                  }}
                />
              </div>
              <div>
                <label className="label" htmlFor="sku">
                  Product ID / SKU
                </label>
                <input id="sku" className="field" value={f.sku} maxLength={40} onChange={(e) => set("sku", e.target.value.toUpperCase().replace(/[^A-Z0-9-_]/g, ""))} />
              </div>
              <div className="md:col-span-2">
                <label className="label" htmlFor="desc">
                  Description
                </label>
                <textarea id="desc" className="field" rows={4} maxLength={5000} value={f.description} onChange={(e) => set("description", e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="label" htmlFor="details">
                  Specifications (one per line, “Label: value”)
                </label>
                <textarea id="details" className="field font-mono text-[12px]" rows={5} maxLength={3000} value={f.details} onChange={(e) => set("details", e.target.value)} placeholder={"Fabric: 100% cotton, 260 gsm\nFit: Boxy"} />
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="mb-1 font-medium">Images</h2>
            <p className="mb-4 text-[12px] text-mute">First image is the main one. Tag images with a colour so the gallery switches with the colour picker. Transparent PNG/WebP cut-outs look best.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {f.images.map((im, i) => (
                <div key={im.url + i} className="rounded-xl border border-line p-2">
                  <div className="studio relative aspect-square overflow-hidden rounded-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.url} alt={im.alt} className="h-full w-full object-contain p-2" />
                    {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] text-paper">Main</span>}
                  </div>
                  <select
                    className="field mt-2 h-8 px-2 text-[12px]"
                    value={im.color ?? ""}
                    onChange={(e) => set("images", f.images.map((x, j) => (j === i ? { ...x, color: e.target.value || null } : x)))}
                    aria-label="Image colour"
                  >
                    <option value="">All colours</option>
                    {colorsInUse.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input className="field mt-1.5 h-8 px-2 text-[12px]" placeholder="Alt text" value={im.alt} maxLength={200} onChange={(e) => set("images", f.images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
                  <div className="mt-1.5 flex justify-between text-[12px]">
                    <span className="space-x-2">
                      <button type="button" onClick={() => move(i, -1)} aria-label="Move left">
                        ←
                      </button>
                      <button type="button" onClick={() => move(i, 1)} aria-label="Move right">
                        →
                      </button>
                    </span>
                    <button type="button" className="text-accent" onClick={() => set("images", f.images.filter((_, j) => j !== i))}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              {f.images.length < 12 && editable && (
                <ImageUpload compact multiple label="+ Add images" onUploaded={(url) => setF((x) => ({ ...x, images: [...x.images, { url, alt: x.name, color: null }] }))} />
              )}
            </div>
          </Card>

          <Card>
            <h2 className="mb-1 font-medium">Sizes, colours &amp; stock</h2>
            <p className="mb-4 text-[12px] text-mute">Define sizes and colours, generate the matrix, then set stock per variant. Existing stock is kept when you regenerate.</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label" htmlFor="sizes">
                  Sizes (comma separated)
                </label>
                <input id="sizes" className="field" value={sizesInput} onChange={(e) => setSizesInput(e.target.value)} />
              </div>
              <div>
                <p className="label">Colours</p>
                <div className="space-y-2">
                  {colorRows.map((c, i) => (
                    <div key={i} className="flex gap-2">
                      <input type="color" value={c.hex} onChange={(e) => setColorRows(colorRows.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="h-10 w-12 rounded-lg border border-line" aria-label="Colour swatch" />
                      <input className="field h-10" value={c.name} maxLength={40} placeholder="Colour name" onChange={(e) => setColorRows(colorRows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      <button type="button" className="px-2 text-accent" onClick={() => setColorRows(colorRows.filter((_, j) => j !== i))} aria-label="Remove colour">
                        ×
                      </button>
                    </div>
                  ))}
                  <button type="button" className="text-[12px] underline" onClick={() => setColorRows([...colorRows, { name: "", hex: "#888888" }])}>
                    + Add colour
                  </button>
                </div>
              </div>
            </div>
            <button type="button" className="btn-ghost mt-4 h-10" onClick={generate}>
              Generate variants
            </button>
            {f.variants.length > 0 && (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[520px] text-[13px]">
                  <thead className="text-left text-[11px] uppercase tracking-[0.1em] text-mute">
                    <tr>
                      <th className="pb-2 font-normal">Colour</th>
                      <th className="pb-2 font-normal">Size</th>
                      <th className="pb-2 font-normal">Stock</th>
                      <th className="pb-2 font-normal">Price adj. (±)</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {f.variants.map((v, i) => (
                      <tr key={`${v.color}-${v.size}`}>
                        <td className="py-2">
                          <span className="mr-2 inline-block size-3 rounded-full border border-black/10 align-middle" style={{ background: v.colorHex }} />
                          {v.color}
                        </td>
                        <td className="py-2">{v.size}</td>
                        <td className="py-2">
                          <input
                            type="number"
                            min={0}
                            max={1000000}
                            className="field h-9 w-24"
                            value={v.stock}
                            onChange={(e) => set("variants", f.variants.map((x, j) => (j === i ? { ...x, stock: Math.max(0, Math.floor(Number(e.target.value) || 0)) } : x)))}
                            aria-label={`Stock for ${v.color} ${v.size}`}
                          />
                        </td>
                        <td className="py-2">
                          <input
                            className="field h-9 w-28"
                            value={minorToInput(v.priceDelta)}
                            onChange={(e) => {
                              const neg = e.target.value.trim().startsWith("-");
                              const val = inputToMinor(e.target.value);
                              set("variants", f.variants.map((x, j) => (j === i ? { ...x, priceDelta: neg ? -val : val } : x)));
                            }}
                            aria-label={`Price adjustment for ${v.color} ${v.size}`}
                          />
                        </td>
                        <td className="py-2 text-right">
                          <button type="button" className="text-accent" onClick={() => set("variants", f.variants.filter((_, j) => j !== i))} aria-label="Remove variant">
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-[12px] text-mute">Total units: {f.variants.reduce((n, v) => n + v.stock, 0)}</p>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-medium">Pricing</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="price">
                  Price
                </label>
                <input id="price" inputMode="decimal" className="field" value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="1890" />
              </div>
              <div>
                <label className="label" htmlFor="compare">
                  Compare-at (discount)
                </label>
                <input id="compare" inputMode="decimal" className="field" value={f.compareAt} onChange={(e) => set("compareAt", e.target.value)} placeholder="optional" />
              </div>
            </div>
            {f.compareAt && inputToMinor(f.compareAt) > inputToMinor(f.price) && (
              <p className="mt-2 text-[12px] text-ok">Shows as {Math.round((1 - inputToMinor(f.price) / inputToMinor(f.compareAt)) * 100)}% off</p>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-medium">Organisation</h2>
            <label className="label" htmlFor="cat">
              Category
            </label>
            <select id="cat" className="field" value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">— None —</option>
              {cats?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <label className="label mt-4" htmlFor="gender">
              Department
            </label>
            <select id="gender" className="field" value={f.gender} onChange={(e) => set("gender", e.target.value as Form["gender"])}>
              <option value="unisex">Unisex</option>
              <option value="men">Men</option>
              <option value="women">Women</option>
            </select>
          </Card>
          <Card>
            <h2 className="mb-2 font-medium">Visibility &amp; merchandising</h2>
            <div className="divide-y divide-line">
              <Toggle f={f} set={set} editable={editable} k="isActive" label="Live on store" />
              <Toggle f={f} set={set} editable={editable} k="isFeatured" label="Featured" />
              <Toggle f={f} set={set} editable={editable} k="isBestSeller" label="Best seller" />
              <Toggle f={f} set={set} editable={editable} k="isNewArrival" label="New arrival" />
              <Toggle f={f} set={set} editable={editable} k="isTrending" label="Trending" />
              <Toggle f={f} set={set} editable={editable} k="isLimited" label="Limited edition" />
            </div>
          </Card>
        </div>
      </fieldset>
    </>
  );
}
