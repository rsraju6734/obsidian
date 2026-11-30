import Link from "next/link";
import type { StoreSettings } from "@/lib/settings-schema";
import Newsletter from "@/components/home/Newsletter";

export default function Footer({ settings: s }: { settings: StoreSettings }) {
  const socials = [
    { href: s.instagramUrl || (s.instagramUsername ? `https://instagram.com/${s.instagramUsername}` : ""), label: "Instagram" },
    { href: s.facebookUrl, label: "Facebook" },
    { href: s.tiktokUrl, label: "TikTok" },
    { href: s.youtubeUrl, label: "YouTube" },
    { href: s.xUrl, label: "X" },
  ].filter((x) => x.href);
  const year = 2026;
  return (
    <footer className="mt-0 bg-ink text-paper">
      <div className="container-x grid gap-14 py-20 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <p className="font-display text-[clamp(40px,6vw,88px)] leading-[0.9] tracking-[-0.05em]">{s.brandName}</p>
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-paper/60">{s.tagline}. Heavyweight essentials and numbered drops, made in small runs.</p>
          <div className="mt-8 max-w-md">
            <Newsletter dark />
          </div>
        </div>
        <nav aria-label="Shop">
          <p className="eyebrow text-paper/50">Shop</p>
          <ul className="mt-5 space-y-3 text-[14px]">
            <li><Link className="link-u" href="/shop">All pieces</Link></li>
            <li><Link className="link-u" href="/collections/new-arrivals">New arrivals</Link></li>
            <li><Link className="link-u" href="/collections/best-sellers">Best sellers</Link></li>
            <li><Link className="link-u" href="/collections/men">Men</Link></li>
            <li><Link className="link-u" href="/collections/women">Women</Link></li>
            <li><Link className="link-u" href="/collections/limited-edition">Limited edition</Link></li>
          </ul>
        </nav>
        <nav aria-label="Help">
          <p className="eyebrow text-paper/50">Help</p>
          <ul className="mt-5 space-y-3 text-[14px]">
            <li><Link className="link-u" href="/contact">Contact</Link></li>
            <li><Link className="link-u" href="/shipping-returns">Shipping &amp; returns</Link></li>
            <li><Link className="link-u" href="/privacy">Privacy policy</Link></li>
            <li><Link className="link-u" href="/terms">Terms &amp; conditions</Link></li>
            <li><Link className="link-u" href="/cart">Your bag</Link></li>
          </ul>
        </nav>
        <div>
          <p className="eyebrow text-paper/50">Atelier</p>
          <ul className="mt-5 space-y-3 text-[14px]">
            <li><Link className="link-u" href="/about">Our story</Link></li>
            {s.contactEmail && <li><a className="link-u" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></li>}
            {s.contactPhone && <li><a className="link-u" href={`tel:${s.contactPhone.replace(/\s/g, "")}`}>{s.contactPhone}</a></li>}
            {s.storeAddress && <li className="text-paper/60">{s.storeAddress}</li>}
          </ul>
          {socials.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
              {socials.map((x) => (
                <li key={x.label}>
                  <a href={x.href} target="_blank" rel="noopener noreferrer" className="link-u">{x.label} ↗</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-paper/10">
        <div className="container-x flex flex-wrap items-center justify-between gap-4 py-6 text-[12px] text-paper/50">
          <p>© {year} {s.brandName}. All rights reserved.</p>
          <p>Orders are confirmed personally over WhatsApp, Instagram or Messenger.</p>
        </div>
      </div>
    </footer>
  );
}
