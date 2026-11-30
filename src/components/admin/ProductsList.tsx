"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatMoney } from "@/lib/money";
import { useAdmin } from "./AdminContext";
import { PageTitle } from "./AdminShell";
import { useLoad } from "./useLoad";

type Row = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  compareAt: number | null;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  category: string | null;
  image: string | null;
  stock: number;
  variantCount: number;
  lowStock: boolean;
  outOfStock: boolean;
};

export default function ProductsList() {
  const { can, api, toast } = useAdmin();
  const { data, loading, error, reload } = useLoad<Row[]>("/api/admin/products");
  const [q, setQ] = useState("");
  const list = useMemo(
    () => (data ?? []).filter((p) => `${p.name} ${p.sku} ${p.category ?? ""}`.toLowerCase().includes(q.toLowerCase())),
    [data, q],
  );

  const remove = async (p: Row) => {
    if (!confirm(`Delete “${p.name}”? This cannot be undone. Past orders keep their item details.`)) return;
    try {
      await api(`/api/admin/products/${p.id}`, { method: "DELETE" });
      toast("Product deleted");
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed", "err");
    }
  };

  return (
    <>
      <PageTitle
        title="Products"
        sub={data ? `${data.length} products` : undefined}
        action={
          can("products:write") && (
            <Link href="/admin/products/new" className="btn-primary h-10">
              + New product
            </Link>
          )
        }
      />
      <input className="field mb-5 h-10 max-w-sm" placeholder="Search name, SKU or category" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
      {error && <p className="text-accent">{error}</p>}
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-mute">
            <tr>
              <th className="p-4 font-normal">Product</th>
              <th className="p-4 font-normal">Category</th>
              <th className="p-4 font-normal">Price</th>
              <th className="p-4 font-normal">Stock</th>
              <th className="p-4 font-normal">Flags</th>
              <th className="p-4 font-normal">Status</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading && !data
              ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="p-4">
                      <div className="skeleton h-10 rounded" />
                    </td>
                  </tr>
                ))
              : list.map((p) => (
                  <tr key={p.id} className="hover:bg-paper">
                    <td className="p-4">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <span className="studio grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {p.image && <img src={p.image} alt="" className="h-full w-full object-contain p-1" />}
                        </span>
                        <span>
                          <span className="block font-medium">{p.name}</span>
                          <span className="text-[11px] text-mute">#{p.sku}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="p-4">{p.category ?? <span className="text-mute">—</span>}</td>
                    <td className="p-4 tabular-nums">
                      {formatMoney(p.price)}
                      {p.compareAt && <s className="ml-1 text-mute">{formatMoney(p.compareAt)}</s>}
                    </td>
                    <td className="p-4 tabular-nums">
                      <span className={p.outOfStock ? "text-accent" : p.lowStock ? "text-warn" : ""}>{p.stock}</span>
                      <span className="text-mute"> / {p.variantCount} var.</span>
                    </td>
                    <td className="space-x-1 p-4">
                      {p.isFeatured && <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[10px]">Featured</span>}
                      {p.isBestSeller && <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[10px]">Best seller</span>}
                    </td>
                    <td className="p-4">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] ${p.isActive ? "bg-emerald-100 text-emerald-900" : "bg-zinc-200 text-zinc-700"}`}>{p.isActive ? "Live" : "Hidden"}</span>
                    </td>
                    <td className="p-4 text-right">
                      <Link href={`/admin/products/${p.id}`} className="mr-3 underline">
                        {can("products:write") ? "Edit" : "View"}
                      </Link>
                      {can("products:write") && (
                        <button type="button" onClick={() => remove(p)} className="text-accent underline">
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
