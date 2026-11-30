"use client";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { Card, PageTitle, StatusBadge } from "./AdminShell";
import { useLoad } from "./useLoad";

type Stats = {
  products: number;
  activeProducts: number;
  orders: number;
  pending: number;
  processing: number;
  completed: number;
  cancelled: number;
  revenue: number;
  currency: string;
  locale: string;
  stock: { totalUnits: number; variants: number; lowCount: number; outCount: number; low: { product: string; productId: string; size: string; color: string; stock: number }[] };
  channels: { whatsapp: boolean; instagram: boolean; messenger: boolean };
  recentOrders: { id: string; code: string; status: string; total: number; currency: string; channel: string; customerName: string; createdAt: string }[];
  activity: { id: string; action: string; entity: string; detail: string; createdAt: string; user: string }[];
};

export default function Dashboard() {
  const { data: s, error, loading } = useLoad<Stats>("/api/admin/stats");
  if (error) return <p className="text-accent">{error}</p>;
  if (loading || !s) return <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}</div>;
  const m = (n: number) => formatMoney(n, s.currency, s.locale);
  const NAMES: Record<string, string> = { whatsapp: "WhatsApp", instagram: "Instagram", messenger: "Messenger" };
  const missing = Object.entries(s.channels).filter(([, v]) => !v).map(([k]) => NAMES[k] ?? k);

  const tiles = [
    { label: "Total products", value: s.products, sub: `${s.activeProducts} live`, href: "/admin/products" },
    { label: "Total orders", value: s.orders, sub: `${s.cancelled} cancelled`, href: "/admin/orders" },
    { label: "Pending", value: s.pending, sub: "awaiting confirmation", href: "/admin/orders?status=pending" },
    { label: "Processing", value: s.processing, sub: "confirmed, stock reserved", href: "/admin/orders?status=processing" },
    { label: "Completed", value: s.completed, sub: `${m(s.revenue)} delivered`, href: "/admin/orders?status=completed" },
    { label: "Units in stock", value: s.stock.totalUnits, sub: `${s.stock.variants} variants`, href: "/admin/products" },
    { label: "Low stock", value: s.stock.lowCount, sub: "≤ 3 left", href: "/admin/products" },
    { label: "Sold out", value: s.stock.outCount, sub: "variants at 0", href: "/admin/products" },
  ];

  return (
    <>
      <PageTitle title="Dashboard" sub="Live figures from your store database." />
      {missing.length > 0 && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-[13px] text-amber-900">
          Ordering via <strong>{missing.join(", ")}</strong> is hidden from customers until configured.{" "}
          <Link href="/admin/settings" className="underline">
            Set up messaging channels →
          </Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-2xl border border-line bg-white p-5 transition hover:border-ink/40">
            <p className="text-[12px] text-mute">{t.label}</p>
            <p className="mt-2 font-display text-[34px] leading-none tracking-tight tabular-nums">{t.value}</p>
            <p className="mt-2 text-[12px] text-mute">{t.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Recent orders</h2>
            <Link href="/admin/orders" className="text-[12px] underline">
              All orders
            </Link>
          </div>
          {s.recentOrders.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-mute">No orders yet. They appear here as soon as a customer sends one.</p>
          ) : (
            <table className="w-full text-[13px]">
              <tbody className="divide-y divide-line">
                {s.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-medium underline-offset-4 hover:underline">
                        {o.code}
                      </Link>
                      <p className="text-[11px] text-mute">{o.customerName || "—"} · {o.channel}</p>
                    </td>
                    <td className="py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="py-3 text-right tabular-nums">{formatMoney(o.total, o.currency, s.locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-medium">Stock alerts</h2>
            {s.stock.low.length === 0 ? (
              <p className="text-[13px] text-mute">No low-stock variants.</p>
            ) : (
              <ul className="space-y-2 text-[13px]">
                {s.stock.low.map((l, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <Link href={`/admin/products/${l.productId}`} className="truncate hover:underline">
                      {l.product} <span className="text-mute">· {l.color} / {l.size}</span>
                    </Link>
                    <span className="shrink-0 text-warn tabular-nums">{l.stock} left</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <h2 className="mb-3 font-medium">Recent activity</h2>
            <ul className="space-y-2.5 text-[12px]">
              {s.activity.map((a) => (
                <li key={a.id} className="flex justify-between gap-3">
                  <span className="truncate">
                    <span className="font-medium">{a.user}</span> {a.action} {a.entity.replace("_", " ")}
                  </span>
                  <time className="shrink-0 text-mute" dateTime={a.createdAt}>
                    {new Date(a.createdAt).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}
                  </time>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
