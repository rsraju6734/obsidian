"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { formatMoney } from "@/lib/money";
import { PageTitle, StatusBadge } from "./AdminShell";
import { useLoad } from "./useLoad";

type Row = { id: string; code: string; status: string; channel: string; customerName: string; customerPhone: string; total: number; currency: string; itemCount: number; createdAt: string };

const TABS = ["", "pending", "processing", "completed", "cancelled"];

export default function OrdersList() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const status = sp.get("status") ?? "";
  const page = Number(sp.get("page")) || 1;
  const q = sp.get("q") ?? "";
  const [term, setTerm] = useState(q);
  const qs = new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(page) });
  const { data, loading, error } = useLoad<{ orders: Row[]; pages: number; total: number }>(`/api/admin/orders?${qs}`);
  const go = (p: Record<string, string>) => {
    const n = new URLSearchParams(sp.toString());
    Object.entries(p).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    router.replace(`${pathname}?${n}`);
  };

  return (
    <>
      <PageTitle title="Orders" sub="Orders arrive here the moment a customer sends one. Confirm in the chat, then update the status." />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-full border border-line bg-white p-1">
          {TABS.map((t) => (
            <button key={t || "all"} type="button" onClick={() => go({ status: t, page: "" })} className={`rounded-full px-4 py-1.5 text-[12px] capitalize ${status === t ? "bg-ink text-paper" : "hover:bg-ink/5"}`}>
              {t || "All"}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: term.trim(), page: "" });
          }}
          className="flex gap-2"
        >
          <input className="field h-10 w-64" placeholder="Order ID, name or phone" value={term} onChange={(e) => setTerm(e.target.value)} maxLength={60} aria-label="Search orders" />
          <button className="btn-primary h-10" type="submit">
            Search
          </button>
        </form>
      </div>
      {error && <p className="text-accent">{error}</p>}
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-mute">
            <tr>
              <th className="p-4 font-normal">Order</th>
              <th className="p-4 font-normal">Customer</th>
              <th className="p-4 font-normal">Channel</th>
              <th className="p-4 font-normal">Items</th>
              <th className="p-4 font-normal">Status</th>
              <th className="p-4 text-right font-normal">Total</th>
              <th className="p-4 text-right font-normal">Placed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading && !data
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="p-4">
                      <div className="skeleton h-5 rounded" />
                    </td>
                  </tr>
                ))
              : data?.orders.map((o) => (
                  <tr key={o.id} className="cursor-pointer hover:bg-paper" onClick={() => router.push(`/admin/orders/${o.id}`)}>
                    <td className="p-4 font-medium">
                      <Link href={`/admin/orders/${o.id}`} onClick={(e) => e.stopPropagation()}>
                        {o.code}
                      </Link>
                    </td>
                    <td className="p-4">
                      {o.customerName || <span className="text-mute">—</span>}
                      {o.customerPhone && <p className="text-[11px] text-mute">{o.customerPhone}</p>}
                    </td>
                    <td className="p-4 capitalize">{o.channel}</td>
                    <td className="p-4 tabular-nums">{o.itemCount}</td>
                    <td className="p-4">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="p-4 text-right tabular-nums">{formatMoney(o.total, o.currency)}</td>
                    <td className="p-4 text-right text-mute">{new Date(o.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</td>
                  </tr>
                ))}
            {data && data.orders.length === 0 && (
              <tr>
                <td colSpan={7} className="p-12 text-center text-mute">
                  No orders {status && `with status “${status}”`} yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {data && data.pages > 1 && (
        <div className="mt-5 flex items-center justify-end gap-2 text-[13px]">
          <button type="button" disabled={page <= 1} onClick={() => go({ page: String(page - 1) })} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">
            Previous
          </button>
          <span className="text-mute">
            Page {page} of {data.pages}
          </span>
          <button type="button" disabled={page >= data.pages} onClick={() => go({ page: String(page + 1) })} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </>
  );
}
