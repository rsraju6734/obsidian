"use client";
import { useEffect, useState } from "react";
import type { StoreSettings } from "@/lib/settings-schema";
import { useAdmin } from "./AdminContext";
import { Card, PageTitle } from "./AdminShell";
import ImageUpload from "./ImageUpload";
import { inputToMinor, minorToInput, useLoad } from "./useLoad";

type Field = { k: keyof StoreSettings; label: string; hint?: string; type?: "text" | "money" | "textarea"; placeholder?: string };

const GROUPS: { title: string; desc?: string; fields: Field[] }[] = [
  {
    title: "Ordering channels",
    desc: "Customers can only choose channels you fill in here. WhatsApp receives a pre-written order; Instagram and Messenger receive a copied summary the customer pastes.",
    fields: [
      { k: "whatsappNumber", label: "WhatsApp number", hint: "International format, digits only — e.g. 919876543210", placeholder: "919876543210" },
      { k: "instagramUsername", label: "Instagram username", hint: "Opens ig.me/m/<username>", placeholder: "yourbrand" },
      { k: "messengerUsername", label: "Facebook Page username", hint: "Opens m.me/<username>", placeholder: "yourbrand" },
    ],
  },
  {
    title: "Brand",
    fields: [
      { k: "brandName", label: "Brand name" },
      { k: "tagline", label: "Tagline" },
      { k: "announcement", label: "Announcement bar", hint: "Leave empty to hide" },
    ],
  },
  {
    title: "Delivery & currency",
    fields: [
      { k: "deliveryCharge", label: "Delivery charge", type: "money" },
      { k: "freeDeliveryThreshold", label: "Free delivery from", type: "money", hint: "0 = never free" },
      { k: "currency", label: "Currency code", hint: "ISO code, e.g. INR, USD, AED" },
      { k: "locale", label: "Number format locale", hint: "e.g. en-IN, en-US" },
    ],
  },
  {
    title: "Homepage hero",
    fields: [
      { k: "heroEyebrow", label: "Eyebrow" },
      { k: "heroHeadline", label: "Headline" },
      { k: "heroSubline", label: "Sub-line", type: "textarea" },
    ],
  },
  {
    title: "Campaign banner",
    fields: [
      { k: "promoEyebrow", label: "Eyebrow" },
      { k: "promoTitle", label: "Title" },
      { k: "promoSubtitle", label: "Text", type: "textarea" },
      { k: "promoCtaLabel", label: "Button label" },
      { k: "promoCtaHref", label: "Button link", hint: "e.g. /collections/limited-edition" },
    ],
  },
  {
    title: "Contact & social",
    fields: [
      { k: "contactEmail", label: "Contact email" },
      { k: "contactPhone", label: "Contact phone" },
      { k: "storeAddress", label: "Studio address", type: "textarea" },
      { k: "instagramUrl", label: "Instagram URL", placeholder: "https://instagram.com/…" },
      { k: "facebookUrl", label: "Facebook URL", placeholder: "https://facebook.com/…" },
      { k: "tiktokUrl", label: "TikTok URL" },
      { k: "youtubeUrl", label: "YouTube URL" },
      { k: "xUrl", label: "X URL" },
    ],
  },
];

export default function SettingsForm() {
  const { api, toast } = useAdmin();
  const { data } = useLoad<StoreSettings>("/api/admin/settings");
  const { data: cats } = useLoad<{ slug: string; name: string }[]>("/api/admin/categories");
  const [s, setS] = useState<StoreSettings | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data) setS(data);
  }, [data]);
  if (!s) return <div className="skeleton h-[70svh] rounded-2xl" />;

  const save = async () => {
    setBusy(true);
    try {
      const next = await api<StoreSettings>("/api/admin/settings", { method: "PUT", body: s });
      setS(next);
      toast("Settings saved — live on the store");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "err");
    } finally {
      setBusy(false);
    }
  };

  const input = (f: Field) => {
    const v = s[f.k];
    const id = `s-${f.k}`;
    const common = { id, className: "field", placeholder: f.placeholder };
    if (f.type === "money")
      return <input {...common} inputMode="decimal" value={minorToInput(v as number)} onChange={(e) => setS({ ...s, [f.k]: inputToMinor(e.target.value) })} />;
    if (f.type === "textarea") return <textarea {...common} rows={3} value={v as string} onChange={(e) => setS({ ...s, [f.k]: e.target.value })} />;
    return <input {...common} value={v as string} onChange={(e) => setS({ ...s, [f.k]: e.target.value })} />;
  };

  return (
    <>
      <PageTitle
        title="Store settings"
        action={
          <button type="button" onClick={save} disabled={busy} className="btn-primary h-10">
            {busy ? "Saving…" : "Save settings"}
          </button>
        }
      />
      <div className="grid gap-6 xl:grid-cols-2">
        {GROUPS.map((g) => (
          <Card key={g.title}>
            <h2 className="font-medium">{g.title}</h2>
            {g.desc && <p className="mt-1 text-[12px] text-mute">{g.desc}</p>}
            <div className="mt-4 space-y-4">
              {g.fields.map((f) => (
                <div key={f.k}>
                  <label className="label" htmlFor={`s-${f.k}`}>
                    {f.label}
                  </label>
                  {input(f)}
                  {f.hint && <p className="mt-1 text-[11px] text-mute">{f.hint}</p>}
                </div>
              ))}
            </div>
          </Card>
        ))}
        <Card>
          <h2 className="font-medium">Images</h2>
          <div className="mt-4 grid grid-cols-2 gap-4">
            {(["logoUrl", "promoImage"] as const).map((k) => (
              <div key={k}>
                <p className="label">{k === "logoUrl" ? "Logo (optional)" : "Campaign banner image"}</p>
                {s[k] ? (
                  <div className="studio relative h-28 overflow-hidden rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s[k]} alt="" className="h-full w-full object-contain p-2" />
                    <button type="button" onClick={() => setS({ ...s, [k]: "" })} className="absolute right-1.5 top-1.5 rounded-full bg-white px-2 text-[11px]">
                      Remove
                    </button>
                  </div>
                ) : (
                  <ImageUpload compact purpose={k === "logoUrl" ? "brand" : "product"} label="Upload" onUploaded={(url) => setS((x) => (x ? { ...x, [k]: url } : x))} />
                )}
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-medium">Featured collections</h2>
          <p className="mt-1 text-[12px] text-mute">Choose and order the categories shown on the homepage (empty = all).</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {cats?.map((c) => {
              const on = s.featuredCollections.includes(c.slug);
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setS({ ...s, featuredCollections: on ? s.featuredCollections.filter((x) => x !== c.slug) : [...s.featuredCollections, c.slug].slice(0, 6) })}
                  className={`rounded-full border px-3 py-1.5 text-[12px] ${on ? "border-ink bg-ink text-paper" : "border-line"}`}
                >
                  {on && `${s.featuredCollections.indexOf(c.slug) + 1}. `}
                  {c.name}
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}
