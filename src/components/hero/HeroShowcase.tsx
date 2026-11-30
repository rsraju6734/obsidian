"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { HERO } from "@/config/hero";
import type { HeroSlotDTO } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { colorwaysFor, createRuntime, smoothstep, type HeroRuntime } from "./hero-state";
import type { SceneTrack } from "./HeroScene";

const HeroCanvas = dynamic(() => import("./HeroCanvas"), { ssr: false });

type Props = {
  slots: HeroSlotDTO[];
  brandName: string;
  eyebrow: string;
  headline: string;
  subline: string;
  currency: string;
  locale: string;
};

function scrollToY(y: number) {
  const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
  if (lenis) lenis.scrollTo(y, { duration: 1.6 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

export default function HeroShowcase({ slots, brandName, eyebrow, headline, subline, currency, locale }: Props) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const runtime = useRef<HeroRuntime>(createRuntime());
  const [scene, setScene] = useState<1 | 2>(1);
  const [spot, setSpot] = useState(-1);
  const [front, setFront] = useState(1);
  const [colorway, setColorway] = useState(0);
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const clickLock = useRef(false);

  const n = slots.length;

  // ---- scroll → progress (no React re-render per frame; CSS variables drive the overlay) ----
  useEffect(() => {
    const rt = runtime.current;
    rt.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const c = document.createElement("canvas");
      if (!(c.getContext("webgl2") || c.getContext("webgl"))) setWebgl(false);
    } catch {
      setWebgl(false);
    }
    let raf = 0;
    let lastScene = 1;
    let lastFront = -1;
    const update = () => {
      raf = 0;
      const el = section.current;
      const st = stage.current;
      if (!el || !st) return;
      const rect = el.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, span)));
      rt.progress = p;
      const t = smoothstep(HERO.scroll.toSpotlight[0], HERO.scroll.toSpotlight[1], p);
      const e = smoothstep(HERO.scroll.exit[0], HERO.scroll.exit[1], p);
      st.style.setProperty("--t", t.toFixed(4));
      st.style.setProperty("--e", e.toFixed(4));
      st.style.setProperty("--p", p.toFixed(4));
      if (t > 0.001 && rt.spotlight < 0) {
        rt.spotlight = rt.frontIndex;
        setSpot(rt.frontIndex);
      }
      if (t === 0 && !clickLock.current && rt.spotlight >= 0) {
        rt.spotlight = -1;
        rt.colorway = 0;
        setSpot(-1);
        setColorway(0);
      }
      if (t === 0) clickLock.current = false;
      const s = t > 0.55 ? 2 : 1;
      if (s !== lastScene) {
        lastScene = s;
        setScene(s);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // front index is computed inside the WebGL loop; poll it cheaply for the dots.
    const poll = window.setInterval(() => {
      if (rt.frontIndex !== lastFront) {
        lastFront = rt.frontIndex;
        setFront(rt.frontIndex);
      }
    }, 200);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.clearInterval(poll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const goToSpotlight = useCallback((i: number) => {
    const el = section.current;
    if (!el) return;
    const rt = runtime.current;
    clickLock.current = true;
    rt.spotlight = i;
    rt.colorway = 0;
    rt.dragYaw = 0;
    setSpot(i);
    setColorway(0);
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    scrollToY(top + span * (HERO.scroll.toSpotlight[1] + 0.06));
  }, []);

  const onSelect = useCallback(
    (i: number) => {
      if (runtime.current.progress < HERO.scroll.toSpotlight[0]) goToSpotlight(i);
    },
    [goToSpotlight],
  );

  const rotateTo = (i: number) => {
    // bring track i to the front: angle + i*step ≡ 0
    runtime.current.targetAngle = -(i * 360) / n;
  };

  const colorways = useMemo(() => (spot >= 0 && slots[spot] ? colorwaysFor(slots[spot]) : []), [spot, slots]);

  const tracks: SceneTrack[] = useMemo(
    () =>
      slots.map((s, i) => {
        if (i === spot && colorways[colorway]) {
          const c = colorways[colorway];
          return { slot: s.slot, front: c.front, back: c.back };
        }
        return { slot: s.slot, front: s.frontImage, back: s.backImage };
      }),
    [slots, spot, colorway, colorways],
  );

  const pickColor = (i: number, at: number) => {
    runtime.current.colorway = i;
    // feedback: the garment gives a soft squash as the new colourway lands
    // (event.timeStamp shares performance.now()'s clock)
    runtime.current.pulseIndex = spot;
    runtime.current.pulseAt = at;
    setColorway(i);
  };

  // Pose-to-pose entrance: once the garments have risen, the type and UI arrive in a staggered cascade.
  const introReady = ready || !webgl;
  useEffect(() => {
    if (!introReady || !stage.current) return;
    const els = stage.current.querySelectorAll("[data-hero-in]");
    if (runtime.current.reducedMotion) {
      gsap.set(els, { opacity: 1, y: 0 });
      return;
    }
    const tl = gsap.fromTo(
      els,
      { opacity: 0, y: 22 },
      { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.07, delay: 0.55 },
    );
    return () => {
      tl.kill();
    };
  }, [introReady]);

  // ---- drag to turn the spotlight garment (see the back) ----
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  const onDragStart = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, yaw: runtime.current.dragYaw };
    runtime.current.dragging = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    runtime.current.dragYaw = drag.current.yaw + (e.clientX - drag.current.x) * HERO.spotlight.dragSensitivity;
  };
  const onDragEnd = () => {
    drag.current = null;
    runtime.current.dragging = false;
  };

  const spotSlot = spot >= 0 ? slots[spot] : undefined;
  const product = spotSlot?.product;
  const ghost = (product?.category || "Collection").toUpperCase();
  const poster = [slots[0], slots[1], slots[2]].filter(Boolean) as HeroSlotDTO[];

  return (
    <section
      ref={section}
      aria-label={`${brandName} collection showcase`}
      className="relative"
      style={{ height: `${HERO.scroll.scrollLength * 100}svh` }}
    >
      <div
        ref={stage}
        className="hero-stage sticky top-0 h-[100svh] w-full overflow-hidden"
        style={{ "--t": 0, "--e": 0, "--p": 0 } as React.CSSProperties}
      >
        {/* Studio sweep background (reference palette) that dissolves into the store background */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `radial-gradient(120% 90% at 50% 42%, ${HERO.palette.center} 0%, ${HERO.palette.base} 58%, ${HERO.palette.edge} 100%)`,
          }}
        />
        <div aria-hidden className="absolute inset-0 bg-paper" style={{ opacity: "var(--e)" }} />

        {/* Ghost category word behind scene 02 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-end pr-[4vw] font-display leading-[0.8] tracking-[-0.06em] select-none"
          style={{
            opacity: "calc(var(--t) * (1 - var(--e)))",
            transform: "translateX(calc((1 - var(--t)) * 6vw))",
            color: HERO.palette.ghostText,
            fontSize: "clamp(110px, 19vw, 340px)",
          }}
        >
          <span className="max-md:hidden">{ghost}</span>
        </div>

        {/* Secondary action: a soft studio light slowly sweeping the backdrop */}
        <div aria-hidden className="hero-sweep pointer-events-none absolute inset-0" style={{ opacity: "calc(1 - var(--e))" }} />
        {/* Staging: the frame tightens around the spotlight garment in scene 02 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: "calc(var(--t) * (1 - var(--e)))",
            background: "radial-gradient(70% 70% at 30% 52%, transparent 40%, rgba(60,50,40,0.10) 100%)",
          }}
        />

        {/* Poster / no-WebGL fallback: same composition, flat */}
        <div
          aria-hidden={webgl}
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-700"
          style={{ opacity: ready && webgl ? 0 : 1 }}
        >
          <div className="relative flex h-[52svh] w-full max-w-5xl items-center justify-center max-md:h-[38svh]">
            {poster.map((s, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={s.slot}
                src={s.frontImage}
                alt={s.product?.name ?? s.label}
                fetchPriority={i === 1 ? "high" : "auto"}
                className="absolute h-full w-auto object-contain drop-shadow-[0_30px_30px_rgba(40,34,28,0.18)]"
                style={{
                  transform: `translateX(${(i - 1) * 62}%) scale(${i === 1 ? 1 : 0.84})`,
                  zIndex: i === 1 ? 2 : 1,
                }}
              />
            ))}
          </div>
        </div>

        {webgl && (
          <div className="absolute inset-0" style={{ opacity: ready ? 1 : 0, transition: "opacity .8s ease" }}>
            <HeroCanvas
              tracks={tracks}
              runtime={runtime}
              onSelect={onSelect}
              onReady={() => {
                runtime.current.ready = true;
                setReady(true);
              }}
            />
          </div>
        )}

        {/* Drag surface for scene 02 (turn the garment to see the back) */}
        <div
          className="absolute left-0 top-[14%] h-[72%] w-1/2 cursor-grab touch-pan-y active:cursor-grabbing max-md:top-[8%] max-md:h-[52%] max-md:w-full"
          style={{ pointerEvents: scene === 2 ? "auto" : "none" }}
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          aria-hidden
        />

        {/* ---------------- Overlay UI ---------------- */}
        <div className="pointer-events-none absolute inset-0" style={{ opacity: "calc(1 - var(--e) * 1.4)" }}>
          {/* top-left eyebrow (scene 01) */}
          <div
            className="absolute left-[4vw] top-[16svh] max-w-[240px] max-md:top-[13svh]"
            style={{ opacity: "calc(1 - var(--t) * 2)" }}
          >
            <p data-hero-in className="eyebrow">{eyebrow}</p>
          </div>
          <div
            className="absolute right-[4vw] top-[16svh] text-right max-md:hidden"
            style={{ opacity: "calc(1 - var(--t) * 2)" }}
          >
            <p data-hero-in className="eyebrow">Drop {String(n).padStart(2, "0")} pieces</p>
            <p className="eyebrow mt-1 opacity-60">Drag · Scroll · Select</p>
          </div>

          {/* left vertical rail */}
          <p
            aria-hidden
            className="eyebrow absolute left-[1.6vw] top-1/2 origin-left -rotate-90 whitespace-nowrap opacity-50 max-lg:hidden"
          >
            {brandName} — {headline}
          </p>

          {/* headline block bottom-left */}
          <div data-hero-in className="absolute bottom-[5svh] left-[4vw] flex items-end gap-5 max-md:bottom-[4svh]">
            <span className="font-display text-[44px] leading-none tracking-tight tabular-nums max-md:text-[34px]">
              {scene === 1 ? "01" : "02"}
            </span>
            <div className="pb-1">
              <h1 className="text-[13px] font-medium tracking-tight max-md:text-[12px]">
                {scene === 1 ? headline : product?.name ?? headline}
              </h1>
              <p className="eyebrow mt-1 opacity-60">{scene === 1 ? "Collection" : product?.category || "Spotlight"}</p>
            </div>
          </div>

          {/* dots + scroll cue */}
          <div
            className="absolute bottom-[13svh] left-1/2 flex -translate-x-1/2 items-center gap-3 max-md:bottom-[17svh]"
            style={{ opacity: "calc(1 - var(--t) * 2.5)" }}
          >
            {slots.map((s, i) => (
              <button
                key={s.slot}
                type="button"
                aria-label={`Show ${s.product?.name ?? s.label}`}
                onClick={() => rotateTo(i)}
                data-hero-in
                className="dot-btn pointer-events-auto grid size-5 place-items-center"
              >
                <span
                  className={`block rounded-full transition-all duration-500 ${
                    i === front ? "size-[7px] bg-ink" : "size-[5px] bg-ink/30 hover:bg-ink/60"
                  }`}
                />
              </button>
            ))}
          </div>
          <div
            className="absolute bottom-[5svh] left-1/2 flex -translate-x-1/2 items-center gap-2 max-md:hidden"
            style={{ opacity: "calc(1 - var(--t) * 3)" }}
          >
            <span data-hero-in className="scroll-cue" aria-hidden />
            <span data-hero-in className="eyebrow">
              Scroll to explore
            </span>
          </div>

          <p
            className="absolute bottom-[5svh] right-[4vw] max-w-[280px] text-right text-[12px] leading-relaxed text-ink/60 max-md:hidden"
            style={{ opacity: "calc(1 - var(--t) * 2)" }}
          >
            <span data-hero-in className="block">
              {subline}
            </span>
          </p>

          {/* ---- Scene 02 product panel ---- */}
          {product && (
            <div
              className="absolute right-[6vw] top-1/2 w-[min(360px,34vw)] -translate-y-1/2 text-right max-md:bottom-[13svh] max-md:left-0 max-md:right-0 max-md:top-auto max-md:w-full max-md:translate-y-0 max-md:px-6 max-md:text-center"
              style={{
                opacity: "calc((var(--t) - 0.55) * 2.2)",
                transform: "translateY(calc((1 - var(--t)) * 30px))",
                pointerEvents: scene === 2 ? "auto" : "none",
              }}
            >
              <p className="eyebrow opacity-60">{product.category} · New season</p>
              <h2 className="mt-3 font-display text-[clamp(30px,3.4vw,52px)] leading-[1.02] tracking-[-0.02em]">{product.name}</h2>
              <p className="mt-3 text-[13px] leading-relaxed text-ink/60">{product.description}</p>
              {colorways.length > 1 && (
                <div className="mt-6 flex items-center justify-end gap-3 max-md:justify-center" role="radiogroup" aria-label="Colour">
                  {colorways.map((c, i) => (
                    <button
                      key={c.name + i}
                      type="button"
                      role="radio"
                      aria-checked={i === colorway}
                      aria-label={c.name}
                      title={c.name}
                      onClick={(e) => pickColor(i, e.timeStamp)}
                      className={`grid size-7 place-items-center rounded-full transition ${i === colorway ? "ring-1 ring-ink ring-offset-2 ring-offset-transparent" : "hover:scale-110"}`}
                    >
                      <span className="block size-5 rounded-full border border-black/10" style={{ background: c.hex }} />
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-ink/50">{colorways[colorway]?.name}</p>
              <div className="mt-6 flex items-center justify-end gap-5 max-md:justify-center">
                <span className="text-[15px] tabular-nums">
                  {formatMoney(product.price, currency, locale)}
                  {product.compareAt && (
                    <s className="ml-2 text-ink/40">{formatMoney(product.compareAt, currency, locale)}</s>
                  )}
                </span>
                <Link href={`/product/${product.slug}`} className="btn-primary pointer-events-auto">
                  View piece
                </Link>
              </div>
              <p className="mt-4 text-[11px] text-ink/40 max-md:hidden">Drag the garment to see the back</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
