"use client";
import { useState } from "react";
import { useCart } from "./CartProvider";
import { useStore } from "@/components/StoreProvider";

type Channel = "whatsapp" | "instagram" | "messenger";
type Result = { code: string; message: string; link: string; total: number; prefilled: boolean; channel: Channel };

const CHANNELS: { id: Channel; label: string; note: string; icon: React.ReactNode }[] = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    note: "Opens a chat with your order already written",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z" />
      </svg>
    ),
  },
  {
    id: "instagram",
    label: "Instagram DM",
    note: "We copy your order — paste it in the chat",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "messenger",
    label: "Messenger",
    note: "We copy your order — paste it in the chat",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
        <path d="M12 2C6.4 2 2 6.1 2 11.6c0 2.9 1.2 5.4 3.2 7.1V22l3-1.7c1.1.3 2.3.5 3.8.5 5.6 0 10-4.1 10-9.6S17.6 2 12 2Zm1 12.9-2.6-2.7-5 2.7 5.5-5.8 2.6 2.7 4.9-2.7-5.4 5.8Z" />
      </svg>
    ),
  },
];

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export default function Checkout({ onBack }: { onBack: () => void }) {
  const { lines, clear, replace } = useCart();
  const store = useStore();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", city: "", note: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  const available: Record<Channel, boolean> = {
    whatsapp: !!store.whatsappNumber,
    instagram: !!store.instagramUsername,
    messenger: !!store.messengerUsername,
  };
  const anyChannel = Object.values(available).some(Boolean);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const place = async () => {
    if (!channel || busy) return;
    setBusy(true);
    setError(null);
    // Open the tab synchronously (inside the click) so pop-up blockers allow it; we point it at the chat after the order saves.
    const win = channel === "whatsapp" ? window.open("about:blank", "_blank") : null;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
          customer: { name: form.name, phone: form.phone, email: form.email, address: form.address, city: form.city, note: form.note },
          website: form.website || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        win?.close();
        if (res.status === 409 && Array.isArray(data.problems)) {
          // Reconcile the bag with live stock.
          const problems = data.problems as { variantId: string; reason: string; available?: number }[];
          replace(
            lines
              .filter((l) => !problems.some((p) => p.variantId === l.variantId && (p.reason === "unavailable" || p.available === 0)))
              .map((l) => {
                const p = problems.find((x) => x.variantId === l.variantId && typeof x.available === "number");
                return p ? { ...l, quantity: Math.max(1, p.available!), maxStock: p.available! } : l;
              }),
          );
        }
        setError(data.error ?? "We couldn't place your order. Please try again.");
        return;
      }
      const r: Result = { ...data, channel };
      setResult(r);
      clear();
      if (channel === "whatsapp") {
        if (win) win.location.href = r.link;
        else window.location.href = r.link;
      } else {
        setCopied(await copy(r.message));
      }
    } catch {
      win?.close();
      setError("Network error. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    const ch = CHANNELS.find((c) => c.id === result.channel)!;
    return (
      <div className="flex h-full flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <p className="eyebrow text-ok">Order saved</p>
          <h3 className="mt-3 font-display text-[28px] leading-tight tracking-tight">Order {result.code}</h3>
          {result.prefilled ? (
            <p className="mt-3 text-[14px] text-mute">
              WhatsApp should have opened with your order. Press send to confirm it with us. If it didn&apos;t open, use the button below.
            </p>
          ) : (
            <p className="mt-3 text-[14px] text-mute">
              {copied ? "Your order summary is copied. Open " : "Copy your order summary below, open "}
              {ch.label}, paste it into the chat with <strong className="text-ink">@{result.channel === "instagram" ? store.instagramUsername : store.messengerUsername}</strong> and send. {ch.label} doesn&apos;t allow websites to pre-fill messages.
            </p>
          )}
          <pre className="mt-6 max-h-[38svh] overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-white p-4 font-sans text-[12px] leading-relaxed">{result.message}</pre>
        </div>
        <div className="space-y-3 border-t border-line px-6 py-5">
          <a href={result.link} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
            {ch.icon} Open {ch.label}
          </a>
          <div className="flex gap-3">
            <button
              type="button"
              className="btn-ghost flex-1"
              onClick={async () => {
                setCopied(await copy(result.message));
              }}
            >
              {copied ? "Copied ✓" : "Copy summary"}
            </button>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                type="button"
                className="btn-ghost flex-1"
                onClick={() => navigator.share({ title: `Order ${result.code}`, text: result.message }).catch(() => {})}
              >
                Share
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <button type="button" onClick={onBack} className="eyebrow text-mute hover:text-ink">
          ← Back to bag
        </button>
        <h3 className="mt-5 font-display text-[26px] tracking-tight">Place your order</h3>
        <p className="mt-2 text-[13px] text-mute">No account or online payment needed. Choose how you&apos;d like to confirm with us — we&apos;ll arrange payment and delivery in the chat.</p>

        <fieldset className="mt-7">
          <legend className="label">Your details (optional, speeds things up)</legend>
          <div className="grid grid-cols-2 gap-3">
            <input className="field col-span-2" placeholder="Full name" value={form.name} onChange={set("name")} maxLength={80} autoComplete="name" aria-label="Full name" />
            <input className="field" placeholder="Phone" value={form.phone} onChange={set("phone")} maxLength={30} inputMode="tel" autoComplete="tel" aria-label="Phone" />
            <input className="field" placeholder="City" value={form.city} onChange={set("city")} maxLength={80} autoComplete="address-level2" aria-label="City" />
            <input className="field col-span-2" placeholder="Delivery address" value={form.address} onChange={set("address")} maxLength={300} autoComplete="street-address" aria-label="Delivery address" />
            <textarea className="field col-span-2" rows={2} placeholder="Note (optional)" value={form.note} onChange={set("note")} maxLength={500} aria-label="Order note" />
            {/* honeypot */}
            <input tabIndex={-1} autoComplete="off" className="hidden" value={form.website} onChange={set("website")} aria-hidden />
          </div>
        </fieldset>

        <fieldset className="mt-7">
          <legend className="label">Confirm via</legend>
          {!anyChannel && <p className="rounded-xl border border-warn/30 bg-warn/5 p-4 text-[13px] text-warn">Ordering is being set up. Please check back shortly or use the contact page.</p>}
          <div className="space-y-2.5" role="radiogroup">
            {CHANNELS.filter((c) => available[c.id]).map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={channel === c.id}
                onClick={() => setChannel(c.id)}
                className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                  channel === c.id ? "border-ink bg-white shadow-[0_8px_30px_-12px_rgba(0,0,0,0.25)]" : "border-line hover:border-ink/40"
                }`}
              >
                <span className={`grid size-10 place-items-center rounded-full ${channel === c.id ? "bg-ink text-paper" : "bg-paper-2"}`}>{c.icon}</span>
                <span className="flex-1">
                  <span className="block text-[14px] font-medium">{c.label}</span>
                  <span className="block text-[12px] text-mute">{c.note}</span>
                </span>
                <span className={`size-4 rounded-full border ${channel === c.id ? "border-[5px] border-ink" : "border-line"}`} />
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-accent/5 p-3 text-[13px] text-accent">
            {error}
          </p>
        )}
      </div>
      <div className="border-t border-line px-6 py-5">
        <button type="button" className="btn-primary w-full" disabled={!channel || busy || lines.length === 0} onClick={place}>
          {busy ? "Saving order…" : channel ? `Send order via ${CHANNELS.find((c) => c.id === channel)!.label}` : "Choose a channel"}
        </button>
      </div>
    </div>
  );
}
