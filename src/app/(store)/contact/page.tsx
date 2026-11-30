import type { Metadata } from "next";
import Prose from "@/components/layout/Prose";
import { getSettings } from "@/lib/settings";
import { instagramLink, messengerLink } from "@/lib/order-message";

export const metadata: Metadata = { title: "Contact", description: "Talk to us on WhatsApp, Instagram, Messenger or email.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const s = await getSettings();
  const channels = [
    s.whatsappNumber && { label: "WhatsApp", value: `+${s.whatsappNumber}`, href: `https://wa.me/${s.whatsappNumber}?text=${encodeURIComponent(`Hello ${s.brandName}!`)}` },
    s.instagramUsername && { label: "Instagram", value: `@${s.instagramUsername}`, href: instagramLink(s.instagramUsername) },
    s.messengerUsername && { label: "Messenger", value: `m.me/${s.messengerUsername}`, href: messengerLink(s.messengerUsername) },
    s.contactEmail && { label: "Email", value: s.contactEmail, href: `mailto:${s.contactEmail}` },
    s.contactPhone && { label: "Phone", value: s.contactPhone, href: `tel:${s.contactPhone.replace(/\s/g, "")}` },
  ].filter(Boolean) as { label: string; value: string; href: string }[];

  return (
    <Prose eyebrow="Contact" title="Let's" italic="talk">
      <p>Questions about sizing, an order, or a restock? Message us directly — a real person replies, usually within a few hours.</p>
      {channels.length === 0 ? (
        <p className="rounded-2xl border border-line p-6 text-mute">Our contact channels are being set up. Please check back soon.</p>
      ) : (
        <ul className="!mt-10 !space-y-0 divide-y divide-line border-y border-line">
          {channels.map((c) => (
            <li key={c.label} className="!ml-0 !list-none">
              <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="group flex items-center justify-between py-6">
                <span className="eyebrow text-mute">{c.label}</span>
                <span className="font-display text-[clamp(18px,2.4vw,28px)] tracking-tight group-hover:underline">{c.value} ↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {s.storeAddress && (
        <>
          <h2>Studio</h2>
          <p>{s.storeAddress}</p>
        </>
      )}
    </Prose>
  );
}
