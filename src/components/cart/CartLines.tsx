"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { useStore } from "@/components/StoreProvider";
import { deliveryFor } from "@/lib/money";

export function QtyStepper({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-9 items-center rounded-full border border-line" role="group" aria-label={`Quantity for ${label}`}>
      <button type="button" className="grid size-9 place-items-center text-lg disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        −
      </button>
      <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className="grid size-9 place-items-center text-lg disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        +
      </button>
    </div>
  );
}

export function CartLines({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { lines, setQty, remove } = useCart();
  const { money } = useStore();
  return (
    <ul className="stagger-in divide-y divide-line">
      {lines.map((l, i) => (
        <li key={l.variantId} className="flex gap-4 py-5" style={{ "--i": i } as React.CSSProperties}>
          <Link href={`/product/${l.slug}`} onClick={onNavigate} className="studio block aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.image} alt={l.name} className="h-full w-full object-contain p-2" loading="lazy" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/product/${l.slug}`} onClick={onNavigate} className="block truncate text-[14px] font-medium">
                  {l.name}
                </Link>
                <p className="mt-1 text-[12px] text-mute">
                  {l.color} · {l.size}
                  {!compact && <span className="ml-2 opacity-70">#{l.sku}</span>}
                </p>
              </div>
              <span className="shrink-0 text-[14px] tabular-nums">{money(l.unitPrice * l.quantity)}</span>
            </div>
            <div className="mt-auto flex items-center justify-between pt-3">
              <QtyStepper value={l.quantity} max={Math.min(20, l.maxStock || 20)} onChange={(n) => setQty(l.variantId, n)} label={l.name} />
              <button type="button" onClick={() => remove(l.variantId)} className="text-[12px] text-mute underline-offset-4 hover:text-ink hover:underline">
                Remove
              </button>
            </div>
            {l.maxStock > 0 && l.maxStock <= 3 && <p className="mt-2 text-[11px] text-warn">Only {l.maxStock} left</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CartTotals() {
  const { subtotal } = useCart();
  const { money, deliveryCharge, freeDeliveryThreshold } = useStore();
  const delivery = deliveryFor(subtotal, deliveryCharge, freeDeliveryThreshold);
  const remaining = freeDeliveryThreshold > 0 ? freeDeliveryThreshold - subtotal : 0;
  return (
    <div className="space-y-2 text-[14px]">
      {remaining > 0 && (
        <div className="mb-4">
          <p className="text-[12px] text-mute">
            Add <span className="text-ink">{money(remaining)}</span> more for complimentary delivery
          </p>
          <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-ink transition-all duration-700" style={{ width: `${Math.min(100, (subtotal / freeDeliveryThreshold) * 100)}%` }} />
          </div>
        </div>
      )}
      <div className="flex justify-between">
        <span className="text-mute">Subtotal</span>
        <span className="tabular-nums">{money(subtotal)}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-mute">Delivery</span>
        <span className="tabular-nums">{delivery === 0 ? "Free" : money(delivery)}</span>
      </div>
      <div className="flex justify-between border-t border-line pt-3 text-[16px] font-medium">
        <span>Total</span>
        <span className="tabular-nums">{money(subtotal + delivery)}</span>
      </div>
      <p className="pt-1 text-[11px] text-mute">Final prices and stock are confirmed when your order is placed.</p>
    </div>
  );
}

export function EmptyCart({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <div className="studio grid size-24 place-items-center rounded-full">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
          <path d="M6 7h12l-1 13H7L6 7Z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
      </div>
      <p className="mt-6 font-display text-[22px] tracking-tight">Your bag is empty</p>
      <p className="mt-2 max-w-[260px] text-[13px] text-mute">Pieces you add will appear here. Your bag is saved on this device.</p>
      <Link href="/shop" onClick={onNavigate} className="btn-primary mt-8">
        Explore the collection
      </Link>
    </div>
  );
}
