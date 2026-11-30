import Link from "next/link";
import HeroShowcase from "@/components/hero/HeroShowcase";
import ProductRail from "@/components/home/ProductRail";
import SectionHead from "@/components/home/SectionHead";
import Newsletter from "@/components/home/Newsletter";
import ProductCard from "@/components/product/ProductCard";
import Parallax from "@/components/Parallax";
import { Reveal } from "@/components/Reveal";
import { getAllProducts, getCategories, getHeroSlots, getReviews } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import type { ProductDTO } from "@/lib/types";
import { formatMoney } from "@/lib/money";

const pick = (list: ProductDTO[], f: (p: ProductDTO) => boolean, n: number) => list.filter(f).slice(0, n);

export default async function HomePage() {
  const [settings, slots, products, categories, reviews] = await Promise.all([
    getSettings(),
    getHeroSlots(),
    getAllProducts(),
    getCategories(),
    getReviews(),
  ]);

  const newArrivals = pick(products, (p) => p.flags.newArrival, 8);
  const bestSellers = pick(products, (p) => p.flags.bestSeller, 4);
  const trending = pick(products, (p) => p.flags.trending, 8);
  const limited = pick(products, (p) => p.flags.limited, 3);
  const men = pick(products, (p) => p.gender === "men" || p.gender === "unisex", 4);
  const women = pick(products, (p) => p.gender === "women" || p.gender === "unisex", 4);
  const featuredCats = settings.featuredCollections.length
    ? settings.featuredCollections.map((s) => categories.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => !!c)
    : categories;
  const gallery = products.flatMap((p) => p.images.filter((_, i) => i % 2 === 0).slice(0, 1)).slice(0, 6);
  const lookbook = products.filter((p) => p.images.length > 2).slice(0, 5);
  const marquee = [
    "Heavyweight cotton",
    "Numbered drops",
    "Order by message",
    "Made in small runs",
    settings.freeDeliveryThreshold > 0 ? `Free delivery over ${formatMoney(settings.freeDeliveryThreshold, settings.currency, settings.locale)}` : "Delivered to your door",
    "Designed to move",
  ];
  const igHref = settings.instagramUrl || (settings.instagramUsername ? `https://instagram.com/${settings.instagramUsername}` : "");

  return (
    <>
      <div className="-mt-16">
        {slots.length > 0 ? (
          <HeroShowcase
            slots={slots}
            brandName={settings.brandName}
            eyebrow={settings.heroEyebrow}
            headline={settings.heroHeadline}
            subline={settings.heroSubline}
            currency={settings.currency}
            locale={settings.locale}
          />
        ) : (
          <section className="grid h-[80svh] place-items-center text-center">
            <h1 className="font-display text-6xl tracking-tight">{settings.heroHeadline}</h1>
          </section>
        )}
      </div>

      {/* Everything after the hero rises over the pinned stage like a curtain (see HERO.scroll). */}
      <div className={`relative z-10 bg-paper ${slots.length > 0 ? "-mt-[100svh] shadow-[0_-40px_80px_-40px_rgba(40,34,28,0.12)]" : ""}`}>
      {/* Manifesto strip — first section after the hero, same paper background so the hand-off is seamless */}
      <section className="relative overflow-hidden border-y border-line py-6" aria-label="Brand values">
        <div className="marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-12 pr-12" aria-hidden={k === 1}>
              {marquee.map((t) => (
                <span key={t} className="flex items-center gap-12 font-display text-[clamp(22px,3vw,40px)] tracking-[-0.03em] whitespace-nowrap">
                  {t} <span className="font-serif text-accent italic">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 01 Featured collections */}
      <section className="container-x py-24 md:py-32" aria-labelledby="collections">
        <SectionHead index="01" eyebrow="Featured collections" title="Built in" italic="categories" href="/shop" cta="Shop all" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-6 md:gap-5">
          {featuredCats.slice(0, 5).map((c, i) => (
            <Reveal key={c.id} delay={i * 80} className={i < 2 ? "col-span-2 md:col-span-3" : "col-span-1 md:col-span-2"}>
              <Link href={`/collections/${c.slug}`} className="group studio relative block overflow-hidden rounded-[22px]" style={{ aspectRatio: i < 2 ? "16/11" : "4/5" }}>
                {c.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain p-[12%] drop-shadow-[0_30px_30px_rgba(40,34,28,0.2)] transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] group-hover:-rotate-2" />
                )}
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 md:p-7">
                  <div>
                    <p className="font-display text-[clamp(20px,2.4vw,34px)] tracking-[-0.03em]">{c.name}</p>
                    <p className="text-[12px] text-mute">{c.productCount} pieces</p>
                  </div>
                  <span className="grid size-10 place-items-center rounded-full bg-ink text-paper transition-transform duration-500 group-hover:rotate-[-45deg]">→</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 02 New arrivals */}
      {newArrivals.length > 0 && (
        <section className="container-x pb-24 md:pb-32" aria-label="New arrivals">
          <SectionHead index="02" eyebrow="New arrivals" title="Just" italic="landed" href="/collections/new-arrivals" />
          <ProductRail products={newArrivals} />
        </section>
      )}

      {/* 03 Best sellers */}
      {bestSellers.length > 0 && (
        <section className="bg-paper-2 py-24 md:py-32" aria-label="Best sellers">
          <div className="container-x">
            <SectionHead index="03" eyebrow="Best sellers" title="The" italic="essentials" href="/collections/best-sellers" />
            <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
              {bestSellers.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}>
                  <ProductCard p={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 04 Promotional campaign */}
      <section className="relative overflow-hidden bg-ink text-paper" aria-label={settings.promoTitle}>
        <div className="container-x grid min-h-[86svh] items-center gap-12 py-24 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow text-paper/50">{settings.promoEyebrow}</p>
            <h2 className="mt-6 font-display text-[clamp(48px,8vw,128px)] leading-[0.86] tracking-[-0.055em]">
              {settings.promoTitle.split(" ").slice(0, -1).join(" ")}{" "}
              <span className="font-serif italic tracking-[-0.02em] text-[#d9c39a]">{settings.promoTitle.split(" ").slice(-1)}</span>
            </h2>
            <p className="mt-8 max-w-md text-[15px] leading-relaxed text-paper/65">{settings.promoSubtitle}</p>
            <Link href={settings.promoCtaHref || "/shop"} className="btn-light mt-10">
              {settings.promoCtaLabel} <span aria-hidden>→</span>
            </Link>
          </Reveal>
          <div className="relative h-[56svh] max-lg:h-[46svh]">
            {settings.promoImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.promoImage} alt="" className="absolute inset-0 h-full w-full rounded-[28px] object-cover" loading="lazy" />
            ) : (
              <>
                <div aria-hidden className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(217,195,154,0.22),transparent_65%)]" />
                {limited.slice(0, 3).map((p, i) => (
                  <Parallax key={p.id} speed={[0.06, 0.16, 0.1][i]!} className="absolute inset-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.images[0]?.url}
                      alt={p.name}
                      loading="lazy"
                      className="absolute h-[72%] w-auto object-contain drop-shadow-[0_40px_40px_rgba(0,0,0,0.5)]"
                      style={{ left: `${[2, 34, 58][i]}%`, top: `${[22, 4, 26][i]}%`, transform: `rotate(${[-8, 3, 9][i]}deg)`, zIndex: i === 1 ? 2 : 1 }}
                    />
                  </Parallax>
                ))}
              </>
            )}
          </div>
        </div>
      </section>

      {/* 05 Trending */}
      {trending.length > 0 && (
        <section className="container-x py-24 md:py-32" aria-label="Trending now">
          <SectionHead index="04" eyebrow="Trending now" title="Most" italic="wanted" href="/collections/trending" />
          <ProductRail products={trending} />
        </section>
      )}

      {/* 06 Men / Women */}
      <section className="container-x pb-24 md:pb-32" aria-label="Men and women">
        <div className="grid gap-5 lg:grid-cols-2">
          {[
            { title: "Men", href: "/collections/men", list: men, tone: "bg-[#e3ded4]" },
            { title: "Women", href: "/collections/women", list: women, tone: "bg-[#ece4dd]" },
          ].map((g, gi) => (
            <Reveal key={g.title} delay={gi * 120}>
              <Link href={g.href} className={`group relative block overflow-hidden rounded-[28px] ${g.tone}`} style={{ aspectRatio: "5/6" }}>
                <div className="absolute inset-0 grid grid-cols-2 gap-2 p-[10%]">
                  {g.list.slice(0, 4).map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={p.id}
                      src={p.images[0]?.url}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-contain drop-shadow-[0_20px_18px_rgba(40,34,28,0.18)] transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                      style={{ transitionDelay: `${i * 60}ms` }}
                    />
                  ))}
                </div>
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-7 md:p-10">
                  <h3 className="font-display text-[clamp(48px,7vw,104px)] leading-[0.85] tracking-[-0.06em]">{g.title}</h3>
                  <span className="btn-primary">Shop {g.title.toLowerCase()}</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 07 Limited edition */}
      {limited.length > 0 && (
        <section className="bg-[#1b1a18] py-24 text-paper md:py-32" aria-label="Limited edition">
          <div className="container-x">
            <SectionHead index="05" eyebrow="Limited edition" title="Numbered," italic="never repeated" href="/collections/limited-edition" dark />
            <div className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 [&_.text-mute]:text-paper/50 [&_.studio]:bg-[radial-gradient(110%_80%_at_50%_40%,#2b2a27_0%,#211f1d_70%,#1b1a18_100%)]">
              {limited.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}>
                  <ProductCard p={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 08 Brand story */}
      <section className="container-x grid gap-16 py-28 md:py-40 lg:grid-cols-[0.9fr_1.1fr]" aria-label="Brand story">
        <Reveal>
          <p className="eyebrow text-mute">06 — The atelier</p>
          <p className="mt-6 font-serif text-[clamp(22px,2.2vw,30px)] leading-snug italic text-mute">“A garment should feel finished before you wear it, and better after.”</p>
        </Reveal>
        <Reveal delay={120}>
          <h2 className="font-display text-[clamp(30px,3.6vw,56px)] leading-[1.04] tracking-[-0.035em]">
            We make fewer things, more carefully. Heavyweight cotton, considered cuts and numbered drops — designed in-house, produced in small runs, and{" "}
            <span className="font-serif italic">confirmed with you personally</span> in a chat, never a checkout page.
          </h2>
          <div className="mt-12 grid max-w-xl grid-cols-3 gap-6 border-t border-line pt-8 text-[13px]">
            <div>
              <p className="font-display text-[32px] tracking-tight">260–450</p>
              <p className="mt-1 text-mute">gsm fabric weights</p>
            </div>
            <div>
              <p className="font-display text-[32px] tracking-tight">{products.length}</p>
              <p className="mt-1 text-mute">pieces this season</p>
            </div>
            <div>
              <p className="font-display text-[32px] tracking-tight">{categories.length}</p>
              <p className="mt-1 text-mute">core categories</p>
            </div>
          </div>
          <Link href="/about" className="btn-ghost mt-10">
            Read our story
          </Link>
        </Reveal>
      </section>

      {/* 09 Lookbook */}
      {lookbook.length >= 3 && (
        <section className="bg-paper-2 py-24 md:py-32" aria-label="Lookbook">
          <div className="container-x">
            <SectionHead index="07" eyebrow="Lookbook · Season 07" title="Weightless," italic="in motion" href="/shop" cta="Shop the look" />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-12 md:gap-5">
              {lookbook.slice(0, 5).map((p, i) => {
                const layout = ["md:col-span-7 aspect-[4/3]", "md:col-span-5 aspect-[4/5]", "md:col-span-4 aspect-[4/5]", "md:col-span-4 aspect-[4/5] md:mt-16", "md:col-span-4 aspect-[4/5]"][i];
                const img = p.images[(i * 2 + 2) % p.images.length] ?? p.images[0];
                return (
                  <Reveal key={p.id} delay={(i % 3) * 100} className={`col-span-2 ${i > 1 ? "max-md:col-span-1" : ""} ${layout}`}>
                    <Link href={`/product/${p.slug}`} className="group relative block h-full overflow-hidden rounded-[22px] bg-[radial-gradient(90%_70%_at_50%_45%,#fbfaf7_0%,#e7e2d9_100%)]">
                      <Parallax speed={0.06} className="absolute inset-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img?.url} alt={img?.alt ?? p.name} loading="lazy" className="absolute inset-0 h-full w-full object-contain p-[12%] drop-shadow-[0_34px_30px_rgba(40,34,28,0.22)] transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
                      </Parallax>
                      <div className="absolute left-5 top-5 font-serif text-[18px] italic text-mute">No. {String(i + 1).padStart(2, "0")}</div>
                      <div className="absolute inset-x-5 bottom-5 flex items-center justify-between text-[13px]">
                        <span className="font-medium">{p.name}</span>
                        <span className="text-mute">{img?.color}</span>
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 10 Reviews */}
      {reviews.length > 0 && (
        <section className="container-x py-24 md:py-32" aria-label="Customer reviews">
          <SectionHead index="08" eyebrow="From our customers" title="Worn," italic="and reviewed" />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {reviews.slice(0, 4).map((r, i) => (
              <Reveal key={r.id} delay={i * 90} as="article" className="flex flex-col rounded-[22px] border border-line bg-white/60 p-7">
                <p className="text-[13px] tracking-[0.2em] text-accent" aria-label={`${r.rating} out of 5 stars`}>
                  {"★".repeat(r.rating)}
                  <span className="text-line">{"★".repeat(5 - r.rating)}</span>
                </p>
                <blockquote className="mt-5 flex-1 font-serif text-[21px] leading-snug">“{r.text}”</blockquote>
                <footer className="mt-7 border-t border-line pt-5 text-[13px]">
                  <p className="font-medium">{r.name}</p>
                  <p className="text-mute">
                    {[r.city, r.productName].filter(Boolean).join(" · ")}
                  </p>
                </footer>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 11 Instagram gallery */}
      {gallery.length > 0 && (
        <section className="pb-24 md:pb-32" aria-label="Instagram gallery">
          <div className="container-x">
            <SectionHead index="09" eyebrow={settings.instagramUsername ? `@${settings.instagramUsername}` : "Instagram"} title="On the" italic="feed" href={igHref || undefined} cta="Follow us" />
          </div>
          <div className="grid grid-cols-3 gap-1 md:grid-cols-6">
            {gallery.map((img, i) => {
              const inner = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.alt} loading="lazy" className="absolute inset-0 h-full w-full object-contain p-[14%] transition-transform duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 grid place-items-center bg-ink/0 text-paper opacity-0 transition group-hover:bg-ink/40 group-hover:opacity-100">
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  </span>
                </>
              );
              const cls = `group relative aspect-square overflow-hidden ${["bg-[#e6e1d8]", "bg-[#ddd6ca]", "bg-[#ece8e1]"][i % 3]}`;
              return igHref ? (
                <a key={img.url} href={igHref} target="_blank" rel="noopener noreferrer" className={cls} aria-label="Open our Instagram">
                  {inner}
                </a>
              ) : (
                <div key={img.url} className={cls}>
                  {inner}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 12 Newsletter */}
      <section className="container-x pb-28" aria-label="Newsletter">
        <Reveal className="studio grid items-center gap-10 rounded-[32px] p-8 md:grid-cols-2 md:p-16">
          <div>
            <p className="eyebrow text-mute">Newsletter</p>
            <h2 className="mt-4 font-display text-[clamp(34px,4.6vw,64px)] leading-[0.95] tracking-[-0.045em]">
              First to know, <span className="font-serif italic">first to wear.</span>
            </h2>
            <p className="mt-4 max-w-sm text-[14px] text-mute">Drop dates, restocks and limited runs — one email a month, no noise.</p>
          </div>
          <Newsletter />
        </Reveal>
      </section>
      </div>
    </>
  );
}
