"use client";
import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/money";
import { useAdmin } from "./AdminContext";
import { Card, PageTitle, StatusBadge } from "./AdminShell";
import { useLoad } from "./useLoad";

type Order = {
  id: string;
  code: string;
  channel: string;
  status: string;
  stockApplied: boolean;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  address: string;
  city: string;
  note: string;
  subtotal: number;
  delivery: number;
  total: number;
  currency: string;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
  items: { id: string; productName: string; sku: string; size: string; color: string; unitPrice: number; quantity: number; lineTotal: number; productId: string | null }[];
};

const NEXT: Record<string, { to: string; label: string; tone: string }[]> = {
  pending: [
    { to: "processing", label: "Confirm & mark processing", tone: "btn-primary" },
    { to: "completed", label: "Mark completed", tone: "btn-ghost" },
    { to: "cancelled", label: "Cancel order", tone: "btn-ghost" },
  ],
  processing: [
    { to: "completed", label: "Mark completed", tone: "btn-primary" },
    { to: "cancelled", label: "Cancel & restock", tone: "btn-ghost" },
  ],
  completed: [{ to: "cancelled", label: "Cancel & restock", tone: "btn-ghost" }],
  cancelled: [],
};

export default function OrderDetail({ id }: { id: string }) {
  const { api, toast, can } = useAdmin();
  const { data: o, error, setData } = useLoad<Order>(`/api/admin/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (error) return <p className="text-accent">{error}</p>;
  if (!o) return <div className="skeleton h-96 rounded-2xl" />;
  const m = (n: number) => formatMoney(n, o.currency);

  const update = async (status: string) => {
    if (status === "cancelled" && !confirm(`Cancel order ${o.code}?${o.stockApplied ? " Reserved stock will be returned." : ""}`)) return;
    setBusy(true);
    try {
      const next = await api<Order>(`/api/admin/orders/${o.id}`, { method: "PATCH", body: { status, adminNote: note ?? o.adminNote } });
      setData(next);
      toast(`Order ${o.code} is now ${status}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Update failed", "err");
    } finally {
      setBusy(false);
    }
  };

  const saveNote = async () => {
    setBusy(true);
    try {
      const next = await api<Order>(`/api/admin/orders/${o.id}`, { method: "PATCH", body: { status: o.status, adminNote: note ?? "" } });
      setData(next);
      setNote(null);
      toast("Note saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "err");
    } finally {
      setBusy(false);
    }
  };

  const phoneDigits = o.customerPhone.replace(/\D/g, "");

  return (
    <>
      <Link href="/admin/orders" className="text-[12px] text-mute hover:text-ink">
        ← Orders
      </Link>
      <PageTitle
        title={`Order ${o.code}`}
        sub={`Placed ${new Date(o.createdAt).toLocaleString()} via ${o.channel}`}
        action={<StatusBadge status={o.status} />}
      />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="mb-4 font-medium">Items</h2>
          <table className="w-full text-[13px]">
            <thead className="text-left text-[11px] uppercase tracking-[0.1em] text-mute">
              <tr>
                <th className="pb-2 font-normal">Product</th>
                <th className="pb-2 font-normal">Variant</th>
                <th className="pb-2 text-right font-normal">Qty</th>
                <th className="pb-2 text-right font-normal">Price</th>
                <th className="pb-2 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {o.items.map((it) => (
                <tr key={it.id}>
                  <td className="py-3">
                    {it.productId ? (
                      <Link href={`/admin/products/${it.productId}`} className="hover:underline">
                        {it.productName}
                      </Link>
                    ) : (
                      it.productName
                    )}
                    <p className="text-[11px] text-mute">#{it.sku}</p>
                  </td>
                  <td className="py-3">
                    {it.color} / {it.size}
                  </td>
                  <td className="py-3 text-right tabular-nums">{it.quantity}</td>
                  <td className="py-3 text-right tabular-nums">{m(it.unitPrice)}</td>
                  <td className="py-3 text-right tabular-nums">{m(it.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-5 space-y-1.5 border-t border-line pt-4 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-mute">Subtotal</dt>
              <dd className="tabular-nums">{m(o.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mute">Delivery</dt>
              <dd className="tabular-nums">{o.delivery ? m(o.delivery) : "Free"}</dd>
            </div>
            <div className="flex justify-between text-[15px] font-medium">
              <dt>Total</dt>
              <dd className="tabular-nums">{m(o.total)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[11px] text-mute">
            Prices were calculated on the server from the catalogue at the time of ordering. Stock {o.stockApplied ? "has been deducted for this order" : "is deducted when you confirm (processing/completed)"}.
          </p>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-medium">Customer</h2>
            {[o.customerName, o.customerPhone, o.customerEmail, o.address, o.city].some(Boolean) ? (
              <dl className="space-y-2 text-[13px]">
                {o.customerName && (
                  <div>
                    <dt className="text-[11px] text-mute">Name</dt>
                    <dd>{o.customerName}</dd>
                  </div>
                )}
                {o.customerPhone && (
                  <div>
                    <dt className="text-[11px] text-mute">Phone</dt>
                    <dd className="flex gap-3">
                      <a href={`tel:${phoneDigits}`} className="underline">
                        {o.customerPhone}
                      </a>
                      {phoneDigits.length >= 8 && (
                        <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener noreferrer" className="text-mute underline">
                          WhatsApp ↗
                        </a>
                      )}
                    </dd>
                  </div>
                )}
                {o.customerEmail && (
                  <div>
                    <dt className="text-[11px] text-mute">Email</dt>
                    <dd>{o.customerEmail}</dd>
                  </div>
                )}
                {(o.address || o.city) && (
                  <div>
                    <dt className="text-[11px] text-mute">Address</dt>
                    <dd className="whitespace-pre-line">{[o.address, o.city].filter(Boolean).join(", ")}</dd>
                  </div>
                )}
                {o.note && (
                  <div>
                    <dt className="text-[11px] text-mute">Customer note</dt>
                    <dd className="whitespace-pre-line">{o.note}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-[13px] text-mute">The customer didn&apos;t add contact details — they&apos;ll be in your {o.channel} chat under order {o.code}.</p>
            )}
          </Card>

          {can("orders:write") && (
            <Card>
              <h2 className="mb-3 font-medium">Status</h2>
              <div className="flex flex-col gap-2">
                {NEXT[o.status]?.map((n) => (
                  <button key={n.to} type="button" disabled={busy} onClick={() => update(n.to)} className={`${n.tone} w-full`}>
                    {n.label}
                  </button>
                ))}
                {o.status === "cancelled" && <p className="text-[13px] text-mute">This order is cancelled.</p>}
              </div>
              <label className="label mt-5" htmlFor="adminNote">
                Internal note
              </label>
              <textarea id="adminNote" className="field" rows={3} maxLength={1000} value={note ?? o.adminNote} onChange={(e) => setNote(e.target.value)} />
              {note !== null && note !== o.adminNote && (
                <button type="button" onClick={saveNote} disabled={busy} className="btn-ghost mt-2 h-9">
                  Save note
                </button>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
