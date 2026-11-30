"use client";
import { useRef, useState } from "react";
import type { ProductDTO } from "@/lib/types";
import VariantPicker from "./VariantPicker";
import { imagesForColor, Price } from "./ProductCard";

function Gallery({ p, color }: { p: ProductDTO; color: string | null }) {
  const imgs = imagesForColor(p, color);
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const cur = imgs[Math.min(idx, imgs.length - 1)];
  return (
    <div className="grid gap-3 md:grid-cols-[84px_1fr]">
      <div className="no-scrollbar flex gap-3 overflow-x-auto max-md:order-2 md:flex-col" role="tablist" aria-label="Product images">
        {imgs.map((im, i) => (
          <button
            key={im.url}
            type="button"
            role="tab"
            aria-selected={i === idx}
            aria-label={`Image ${i + 1}`}
            onClick={() => setIdx(i)}
            className={`studio relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-xl border transition md:w-full ${i === idx ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.url} alt="" className="absolute inset-0 h-full w-full object-contain p-2" loading="lazy" />
          </button>
        ))}
      </div>
      <div
        className="studio relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-[24px]"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        {cur && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={cur.url}
            src={cur.url}
            alt={cur.alt}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full animate-[fadein_.6s_ease] object-contain p-[8%] drop-shadow-[0_40px_34px_rgba(40,34,28,0.2)] transition-transform duration-300"
            style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        )}
        {imgs.length > 1 && (
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2 md:hidden">
            {imgs.map((im, i) => (
              <span key={im.url} className={`h-1 rounded-full ${i === idx ? "w-8 bg-ink" : "w-4 bg-ink/25"}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductDetail({ p }: { p: ProductDTO }) {
  const gallery = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState<string | null>(p.colors[0]?.name ?? null);
  const [open, setOpen] = useState<string | null>("details");

  return (
    <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <div ref={gallery}>
        <Gallery key={color ?? "all"} p={p} color={color} />
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="eyebrow text-mute">
          {p.category?.name} · <span className="tabular-nums">#{p.sku}</span>
        </p>
        <h1 className="mt-3 font-display text-[clamp(34px,4vw,56px)] leading-[0.98] tracking-[-0.04em]">{p.name}</h1>
        <Price p={p} className="mt-4 block text-[18px]" />
        <p className="mt-6 text-[15px] leading-relaxed text-mute">{p.description}</p>
        <div className="mt-9">
          <VariantPicker p={p} color={color} onColor={setColor} imageRef={gallery} />
        </div>

        <div className="mt-10 divide-y divide-line border-y border-line">
          {[
            {
              id: "details",
              title: "Specifications",
              body: (
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[13px]">
                  {p.details.map((d) => {
                    const [k, ...v] = d.split(":");
                    return v.length ? (
                      <div key={d} className="contents">
                        <dt className="text-mute">{k}</dt>
                        <dd>{v.join(":").trim()}</dd>
                      </div>
                    ) : (
                      <dd key={d} className="col-span-2">
                        {d}
                      </dd>
                    );
                  })}
                  <dt className="text-mute">Product ID</dt>
                  <dd className="tabular-nums">{p.sku}</dd>
                </dl>
              ),
            },
            {
              id: "size-guide",
              title: "Size guide",
              body: (
                <div className="overflow-x-auto" id="size-guide">
                  <table className="w-full text-left text-[13px]">
                    <thead className="text-mute">
                      <tr>
                        <th className="py-1 pr-4 font-normal">Size</th>
                        <th className="py-1 pr-4 font-normal">Chest (cm)</th>
                        <th className="py-1 font-normal">Length (cm)</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {[
                        ["XS", "104", "66"],
                        ["S", "110", "68"],
                        ["M", "116", "70"],
                        ["L", "122", "72"],
                        ["XL", "128", "74"],
                        ["XXL", "134", "76"],
                      ]
                        .filter(([s]) => p.sizes.includes(s!))
                        .map(([s, c, l]) => (
                          <tr key={s} className="border-t border-line">
                            <td className="py-2 pr-4">{s}</td>
                            <td className="py-2 pr-4">{c}</td>
                            <td className="py-2">{l}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <p className="mt-3 text-[12px] text-mute">Garment measurements, laid flat. Between sizes? Message us when you order and we&apos;ll advise.</p>
                </div>
              ),
            },
            {
              id: "delivery",
              title: "Delivery & returns",
              body: (
                <p className="text-[13px] leading-relaxed text-mute">
                  Orders are confirmed personally over WhatsApp, Instagram or Messenger. Delivery usually takes 3–6 working days. Unworn pieces can be exchanged within 7 days — see Shipping &amp; Returns.
                </p>
              ),
            },
          ].map((s) => (
            <div key={s.id}>
              <button type="button" onClick={() => setOpen(open === s.id ? null : s.id)} aria-expanded={open === s.id} className="flex w-full items-center justify-between py-5 text-left text-[14px]">
                {s.title}
                <span className={`transition-transform duration-300 ${open === s.id ? "rotate-45" : ""}`} aria-hidden>
                  +
                </span>
              </button>
              <div className={`grid transition-[grid-template-rows] duration-500 ${open === s.id ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <div className="pb-6">{s.body}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
