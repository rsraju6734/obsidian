"use client";
import gsap from "gsap";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * "Add to bag" feedback: the product image lifts (anticipation), flies along an arc to the
 * bag (slow-in/slow-out, arcs) and shrinks into it; the bag then squashes & stretches.
 * Resolves when the flight lands (immediately for reduced-motion users).
 */
export function flyToBag(src: string, from: DOMRect | null): Promise<void> {
  const target = document.querySelector<HTMLElement>("[data-bag-target]");
  const done = () => window.dispatchEvent(new CustomEvent("bag:bump"));
  if (!from || !target || prefersReducedMotion() || !src) {
    done();
    return Promise.resolve();
  }
  const to = target.getBoundingClientRect();
  const size = Math.min(from.width, from.height, 260);
  const ghost = document.createElement("img");
  ghost.src = src;
  ghost.alt = "";
  ghost.className = "fly-ghost";
  Object.assign(ghost.style, {
    width: `${size}px`,
    height: `${size}px`,
    objectFit: "contain",
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    filter: "drop-shadow(0 20px 24px rgba(40,34,28,.25))",
  });
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  return new Promise((resolve) => {
    const tl = gsap.timeline({
      onComplete: () => {
        ghost.remove();
        done();
        resolve();
      },
    });
    // anticipation: a small lift and swell before take-off
    tl.to(ghost, { y: 14, scale: 1.06, duration: 0.16, ease: "power2.out" })
      // arc: x eases evenly while y rises first then drops into the bag
      .to(ghost, { x: dx, duration: 0.75, ease: "power2.inOut" }, ">")
      .to(ghost, { keyframes: [{ y: Math.min(-80, dy - 120), duration: 0.32, ease: "power2.out" }, { y: dy, duration: 0.43, ease: "power2.in" }] }, "<")
      .to(ghost, { scale: 0.12, rotation: 12, duration: 0.75, ease: "power3.in" }, "<")
      .to(ghost, { opacity: 0, duration: 0.15 }, "-=0.12");
  });
}

/** Restart a CSS feedback animation on an element. */
export function replayClass(el: Element | null, cls: string) {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth; // reflow so the animation restarts
  el.classList.add(cls);
}
