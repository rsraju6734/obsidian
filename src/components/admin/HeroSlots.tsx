"use client";
import { useState } from "react";
import { useAdmin } from "./AdminContext";
import { Card, PageTitle } from "./AdminShell";
import ImageUpload from "./ImageUpload";
import { useLoad } from "./useLoad";

type Slot = { id: string; slot: number; label: string; frontImage: string; backImage: string | null; productId: string | null; tint: string; isActive: boolean };
type Prod = { id: string; name: string };

const TRACK_NAMES = ["Track 1 · front-left", "Track 2 · front-centre (first frame)", "Track 3 · front-right", "Track 4 · back-right", "Track 5 · back-centre", "Track 6 · back-left"];

export default function HeroSlots() {
  const { api, toast, can } = useAdmin();
  const { data, reload } = useLoad<{ trackCount: number; slots: Slot[] }>("/api/admin/hero");
  const { data: products } = useLoad<Prod[]>("/api/admin/products");
  const [drafts, setDrafts] = useState<Record<number, Partial<Slot>>>({});
  const editable = can("hero:write");

  if (!data) return <div className="skeleton h-96 rounded-2xl" />;

  const slotData = (i: number): Slot | null => {
    const base = data.slots.find((s) => s.slot === i) ?? null;
    const d = drafts[i];
    if (!base && !d) return null;
    return { id: "", slot: i, label: "", frontImage: "", backImage: null, productId: null, tint: "#ffffff", isActive: true, ...base, ...d } as Slot;
  };
  const patch = (i: number, p: Partial<Slot>) => setDrafts((d) => ({ ...d, [i]: { ...d[i], ...p } }));

  const save = async (i: number) => {
    const s = slotData(i);
    if (!s?.frontImage) return toast("Upload a front image first", "err");
    try {
      await api("/api/admin/hero", {
        method: "PUT",
        body: { slot: i, label: s.label, frontImage: s.frontImage, backImage: s.backImage, productId: s.productId, tint: s.tint, isActive: s.isActive },
      });
      setDrafts((d) => {
        const n = { ...d };
        delete n[i];
        return n;
      });
      toast(`Track ${i + 1} saved — live on the homepage`);
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "err");
    }
  };

  return (
    <>
      <PageTitle
        title="3D Hero showcase"
        sub="Replace the garments shown in the homepage 3D hero. Camera, lighting, choreography and timing stay exactly the same — only the product images change."
      />
      <Card className="mb-6 text-[13px] leading-relaxed text-mute">
        <p>
          <strong className="text-ink">Best results:</strong> a transparent PNG or WebP cut-out of the garment (ghost-mannequin or flat-lay), front and back, at least 1200&nbsp;px tall. The 3D volume is generated from the image&apos;s transparency automatically, so tees, hoodies, jackets and shirts all work. Uploads are re-encoded to WebP and trimmed to the garment.
          Link a product so visitors can click through and pick its colourways in scene&nbsp;02.
        </p>
      </Card>
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: data.trackCount }).map((_, i) => {
          const s = slotData(i);
          const dirty = !!drafts[i];
          return (
            <Card key={i}>
              <div className="mb-3 flex items-center justify-between">
                <p className="font-medium">{TRACK_NAMES[i] ?? `Track ${i + 1}`}</p>
                {s && (
                  <label className="flex items-center gap-2 text-[12px]">
                    <input type="checkbox" className="accent-ink" checked={s.isActive} onChange={(e) => patch(i, { isActive: e.target.checked })} disabled={!editable} /> Visible
                  </label>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(["frontImage", "backImage"] as const).map((k) => (
                  <div key={k}>
                    <p className="label">{k === "frontImage" ? "Front" : "Back (optional)"}</p>
                    <div className="studio relative aspect-square overflow-hidden rounded-xl">
                      {s?.[k] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s[k]!} alt="" className="h-full w-full object-contain p-3" />
                      ) : (
                        <span className="grid h-full place-items-center text-[11px] text-mute">No image</span>
                      )}
                      {k === "backImage" && s?.backImage && editable && (
                        <button type="button" className="absolute right-1.5 top-1.5 rounded-full bg-white px-2 text-[11px]" onClick={() => patch(i, { backImage: null })}>
                          Remove
                        </button>
                      )}
                    </div>
                    {editable && (
                      <div className="mt-2">
                        <ImageUpload compact purpose="hero" label={s?.[k] ? "Replace" : "Upload"} onUploaded={(url) => patch(i, { [k]: url } as Partial<Slot>)} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                <input className="field h-10" placeholder="Label (e.g. Sand Hoodie)" value={s?.label ?? ""} maxLength={60} onChange={(e) => patch(i, { label: e.target.value })} disabled={!editable} aria-label="Label" />
                <select className="field h-10" value={s?.productId ?? ""} onChange={(e) => patch(i, { productId: e.target.value || null })} disabled={!editable} aria-label="Linked product">
                  <option value="">No linked product</option>
                  {products?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {editable && (
                <button type="button" onClick={() => save(i)} disabled={!dirty} className="btn-primary mt-4 h-10 w-full">
                  {dirty ? "Save track" : "Saved"}
                </button>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
