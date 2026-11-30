"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { useStore } from "@/components/StoreProvider";
import { replayClass } from "@/lib/fx";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/collections/new-arrivals", label: "New" },
  { href: "/collections/men", label: "Men" },
  { href: "/collections/women", label: "Women" },
  { href: "/collections/limited-edition", label: "Limited" },
  { href: "/about", label: "Atelier" },
];

export default function Header({ announcement }: { announcement: string }) {
  const { count, setOpen, hydrated } = useCart();
  const { brandName, wishlist } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const bagRef = useRef<HTMLButtonElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    setMenu(false);
    setSearch(false);
  }, [pathname]);
  useEffect(() => {
    if (search) input.current?.focus();
  }, [search]);
  // Exaggerated feedback when something lands in the bag (fired by flyToBag).
  useEffect(() => {
    const on = () => {
      replayClass(bagRef.current, "bag-bump");
      replayClass(countRef.current, "count-pop");
    };
    window.addEventListener("bag:bump", on);
    return () => window.removeEventListener("bag:bump", on);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim().slice(0, 60);
    router.push(term ? `/shop?q=${encodeURIComponent(term)}` : "/shop");
  };

  return (
    <>
      {announcement && (
        <div className="relative z-50 overflow-hidden bg-ink py-2 text-center text-[11px] tracking-[0.16em] text-paper uppercase">
          {announcement}
        </div>
      )}
      <header
        className={`sticky top-0 z-40 transition-[background-color,backdrop-filter,border-color] duration-500 ${
          scrolled || menu ? "border-b border-line/70 bg-paper/80 backdrop-blur-xl" : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="container-x flex h-16 items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="grid size-9 place-items-center lg:hidden"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              onClick={() => setMenu((m) => !m)}
            >
              <span className="relative block h-3 w-5">
                <span className={`absolute left-0 h-px w-5 bg-ink transition-all duration-500 ${menu ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-px w-5 bg-ink transition-all duration-500 ${menu ? "top-1.5 -rotate-45" : "top-3"}`} />
              </span>
            </button>
            <Link href="/" className="font-display text-[19px] font-semibold tracking-[-0.03em]" aria-label={`${brandName} home`}>
              {brandName}
              <sup className="ml-0.5 text-[9px] font-normal">®</sup>
            </Link>
          </div>

          <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
            <ul className="flex items-center gap-8">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className={`eyebrow link-u pb-0.5 ${pathname.startsWith(n.href) ? "bg-[length:100%_1px]" : ""}`}
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1">
            <button type="button" aria-label="Search" onClick={() => setSearch((s) => !s)} className="grid size-10 place-items-center rounded-full hover:bg-ink/5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </button>
            <Link href="/shop?wishlist=1" aria-label={`Wishlist (${wishlist.length})`} className="relative grid size-10 place-items-center rounded-full hover:bg-ink/5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
              </svg>
              {wishlist.length > 0 && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />}
            </Link>
            <button
              ref={bagRef}
              data-bag-target
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`Open bag, ${count} items`}
              className="ml-1 flex h-10 items-center gap-2 rounded-full border border-ink/15 pl-4 pr-1.5 transition-colors duration-150 hover:border-ink active:scale-95"
            >
              <span className="eyebrow">Bag</span>
              <span ref={countRef} className="grid size-7 place-items-center rounded-full bg-ink text-[11px] font-medium text-paper tabular-nums">
                {hydrated ? count : 0}
              </span>
            </button>
          </div>
        </div>

        {/* search bar */}
        <div className={`overflow-hidden transition-[max-height] duration-500 ease-out ${search ? "max-h-24" : "max-h-0"}`}>
          <form onSubmit={submit} className="container-x flex items-center gap-3 pb-4" role="search">
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tees, hoodies, jackets…"
              aria-label="Search products"
              className="field h-12 flex-1 rounded-full bg-white/70"
              maxLength={60}
            />
            <button className="btn-primary" type="submit">
              Search
            </button>
          </form>
        </div>
      </header>

      {/* mobile menu */}
      <div
        className={`fixed inset-0 top-0 z-30 bg-paper pt-28 transition-[opacity,visibility] duration-500 lg:hidden ${
          menu ? "visible opacity-100" : "invisible opacity-0"
        }`}
        aria-hidden={!menu}
      >
        <nav className="container-x" aria-label="Mobile">
          <ul className="space-y-1">
            {NAV.map((n, i) => (
              <li
                key={n.href}
                className="transition-all duration-700"
                style={{ transitionDelay: menu ? `${80 + i * 50}ms` : "0ms", opacity: menu ? 1 : 0, transform: menu ? "none" : "translateY(16px)" }}
              >
                <Link href={n.href} className="block py-2 font-display text-[40px] leading-tight tracking-[-0.03em]" tabIndex={menu ? 0 : -1}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute">
            <Link href="/contact" tabIndex={menu ? 0 : -1}>Contact</Link>
            <Link href="/shipping-returns" tabIndex={menu ? 0 : -1}>Shipping &amp; Returns</Link>
            <Link href="/cart" tabIndex={menu ? 0 : -1}>Bag</Link>
          </div>
        </nav>
      </div>
    </>
  );
}
