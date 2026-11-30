"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ProductDTO } from "@/lib/types";
import VariantPicker from "./VariantPicker";
import { imagesForColor, Price } from "./ProductCard";

export default function QuickView({ p, initialColor, onClose }: { p: ProductDTO; initialColor: string | null; onClose: () => void }) {
  const [color, setColor] = useState(initialColor ?? p.colors[0]?.name ?? null);
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const imageBox = useRef<HTMLDivElement>(null);
  const imgs = imagesForColor(p, color);

  useEffect(() => {
    requestAnimationFrame(() => setShown(true));
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] grid place-items-center p-4">
      <div className={`absolute inset-0 bg-ink/40 backdrop-blur-sm transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={`Quick view: ${p.name}`}
        tabIndex={-1}
        data-lenis-prevent
        className={`relative grid max-h-[92svh] w-full max-w-4xl overflow-y-auto rounded-[24px] bg-paper outline-none transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:grid-cols-2 ${
          shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-white/80 hover:bg-white">
          <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
        <div ref={imageBox} className="studio relative aspect-[4/5] md:aspect-auto">
          {imgs[idx] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imgs[idx].url} alt={imgs[idx].alt} className="absolute inset-0 h-full w-full object-contain p-10 drop-shadow-[0_30px_26px_rgba(40,34,28,0.18)]" />
          )}
          {imgs.length > 1 && (
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
              {imgs.map((im, i) => (
                <button key={im.url} type="button" onClick={() => setIdx(i)} aria-label={`Image ${i + 1}`} className={`h-1 rounded-full transition-all ${i === idx ? "w-8 bg-ink" : "w-4 bg-ink/25"}`} />
              ))}
            </div>
          )}
        </div>
        <div className="p-7 md:p-9">
          <p className="eyebrow text-mute">{p.category?.name}</p>
          <h2 className="mt-2 font-display text-[28px] leading-tight tracking-tight">{p.name}</h2>
          <Price p={p} className="mt-2 block text-[16px]" />
          <p className="mt-4 line-clamp-3 text-[13px] leading-relaxed text-mute">{p.description}</p>
          <div className="mt-7">
            <VariantPicker
              p={p}
              color={color}
              onColor={(c) => {
                setColor(c);
                setIdx(0);
              }}
              compact
              imageRef={imageBox}
            />
          </div>
          <Link href={`/product/${p.slug}`} className="mt-6 inline-block text-[12px] tracking-[0.14em] uppercase underline underline-offset-4">
            Full details
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
