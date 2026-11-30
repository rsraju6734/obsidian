"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { CartLines, CartTotals, EmptyCart } from "./CartLines";
import Checkout from "./Checkout";

export default function CartDrawer() {
  const { open, setOpen, lines, count } = useCart();
  const [step, setStep] = useState<"bag" | "checkout">("bag");
  const panel = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname, setOpen]);
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => setStep("bag"), 500);
      return () => clearTimeout(t);
    }
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
      document.documentElement.style.overflow = "";
      prev?.focus?.();
    };
  }, [open, setOpen]);

  return (
    <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} inert={!open}>
      <div
        className={`absolute inset-0 bg-ink/30 backdrop-blur-[2px] transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => setOpen(false)}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        tabIndex={-1}
        data-lenis-prevent
        className={`absolute right-0 top-0 flex h-full w-full max-w-[460px] flex-col bg-paper shadow-2xl outline-none transition-transform duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-6">
          <p className="eyebrow">
            {step === "bag" ? "Your bag" : "Checkout"} <span className="text-mute">({count})</span>
          </p>
          <button type="button" onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-ink/5" aria-label="Close bag">
            <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </div>
        {step === "checkout" ? (
          <Checkout onBack={() => setStep("bag")} />
        ) : lines.length === 0 ? (
          <div className="flex-1 overflow-y-auto px-6">
            <EmptyCart onNavigate={() => setOpen(false)} />
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6">
              <CartLines key={open ? "open" : "closed"} compact onNavigate={() => setOpen(false)} />
            </div>
            <div className="border-t border-line bg-paper px-6 py-5">
              <CartTotals />
              <div className="mt-5 grid grid-cols-[1fr_2fr] gap-3">
                <Link href="/cart" className="btn-ghost" onClick={() => setOpen(false)}>
                  View bag
                </Link>
                <button type="button" className="btn-primary" onClick={() => setStep("checkout")}>
                  Checkout
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
