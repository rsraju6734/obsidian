import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { getAllProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "About the atelier", description: "How and why we make fewer, better garments.", alternates: { canonical: "/about" } };

export default async function AboutPage() {
  const [s, products] = await Promise.all([getSettings(), getAllProducts()]);
  const hero = products.slice(0, 3);
  return (
    <div className="pb-28">
      <section className="container-x grid gap-12 pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
        <div>
          <p className="eyebrow text-mute">About</p>
          <h1 className="mt-4 font-display text-[clamp(48px,8vw,128px)] leading-[0.86] tracking-[-0.06em]">
            {s.brandName} <span className="font-serif italic tracking-[-0.03em]">atelier</span>
          </h1>
        </div>
        <p className="max-w-md text-[16px] leading-relaxed text-mute">{s.tagline}. We design heavyweight essentials and numbered drops, produce them in small runs, and talk to every customer personally.</p>
      </section>

      <section className="container-x mt-20">
        <div className="studio relative grid h-[60svh] grid-cols-3 items-center overflow-hidden rounded-[32px] px-[6%]">
          {hero.map((p, i) => (
            <Reveal key={p.id} delay={i * 120} className="h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]?.url} alt={p.name} className="h-full w-full object-contain py-[12%] drop-shadow-[0_40px_34px_rgba(40,34,28,0.2)]" />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x mt-28 grid gap-16 lg:grid-cols-3">
        {[
          ["01", "Fewer, better", "Every piece is developed for months — fabric weights, rib density, shoulder drop — before it is made. If it isn't better than what you already own, we don't release it."],
          ["02", "Small runs", "We produce in limited quantities and number our special drops. Less overstock, less waste, and pieces that stay special."],
          ["03", "A real conversation", "There's no checkout page. You send your order on WhatsApp, Instagram or Messenger and a person confirms size, payment and delivery with you."],
        ].map(([n, t, b], i) => (
          <Reveal key={n} delay={i * 100}>
            <p className="font-serif text-[22px] italic text-mute">{n}</p>
            <h2 className="mt-4 font-display text-[30px] leading-tight tracking-[-0.03em]">{t}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-mute">{b}</p>
          </Reveal>
        ))}
      </section>

      <section className="container-x mt-32">
        <Reveal className="rounded-[32px] bg-ink px-8 py-20 text-center text-paper md:px-20">
          <p className="font-serif text-[clamp(28px,3.6vw,52px)] leading-tight italic">“Made to be worn hard, and kept for years.”</p>
          <Link href="/shop" className="btn-light mt-10">
            Explore the collection
          </Link>
        </Reveal>
      </section>
    </div>
  );
}
