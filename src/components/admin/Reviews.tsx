"use client";
import { useState } from "react";
import { useAdmin } from "./AdminContext";
import { Card, PageTitle } from "./AdminShell";
import { useLoad } from "./useLoad";

type Review = { id: string; name: string; city: string; rating: number; text: string; productName: string; isPublished: boolean; sortOrder: number };
const blank = { name: "", city: "", rating: 5, text: "", productName: "", isPublished: true, sortOrder: 0 };

export default function Reviews() {
  const { api, toast, can } = useAdmin();
  const { data, reload } = useLoad<{ reviews: Review[]; subscribers: { id: string; email: string; createdAt: string }[] }>("/api/admin/reviews");
  const [edit, setEdit] = useState<(typeof blank & { id?: string }) | null>(null);
  const editable = can("products:write");

  const save = async () => {
    if (!edit) return;
    try {
      const { id, ...body } = edit;
      await api(id ? `/api/admin/reviews/${id}` : "/api/admin/reviews", { method: id ? "PUT" : "POST", body });
      toast("Review saved");
      setEdit(null);
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "err");
    }
  };
  const remove = async (r: Review) => {
    if (!confirm(`Delete review by ${r.name}?`)) return;
    await api(`/api/admin/reviews/${r.id}`, { method: "DELETE" }).then(
      () => (toast("Review deleted"), reload()),
      (e) => toast(e.message, "err"),
    );
  };
  const exportCsv = () => {
    if (!data) return;
    const csv = "email,joined\n" + data.subscribers.map((s) => `${s.email},${s.createdAt}`).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "subscribers.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <PageTitle title="Reviews & newsletter" sub="Publish customer reviews you've received (e.g. in chat). The seeded reviews are sample content — replace them before launch." action={editable && <button type="button" className="btn-primary h-10" onClick={() => setEdit({ ...blank })}>+ Add review</button>} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          {data?.reviews.map((r) => (
            <Card key={r.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[13px] text-accent">{"★".repeat(r.rating)}</p>
                  <p className="mt-2 text-[14px]">“{r.text}”</p>
                  <p className="mt-2 text-[12px] text-mute">
                    {r.name}
                    {r.city && ` · ${r.city}`}
                    {r.productName && ` · ${r.productName}`} · {r.isPublished ? "Published" : "Hidden"}
                  </p>
                </div>
                {editable && (
                  <div className="shrink-0 space-x-3 text-[12px]">
                    <button type="button" className="underline" onClick={() => setEdit({ ...r })}>
                      Edit
                    </button>
                    <button type="button" className="text-accent underline" onClick={() => remove(r)}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
        <div className="space-y-6">
          {edit && (
            <Card>
              <h2 className="mb-4 font-medium">{edit.id ? "Edit review" : "New review"}</h2>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <input className="field" placeholder="Customer name" value={edit.name} maxLength={60} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Customer name" />
                  <input className="field" placeholder="City" value={edit.city} maxLength={60} onChange={(e) => setEdit({ ...edit, city: e.target.value })} aria-label="City" />
                </div>
                <input className="field" placeholder="Product (optional)" value={edit.productName} maxLength={120} onChange={(e) => setEdit({ ...edit, productName: e.target.value })} aria-label="Product" />
                <select className="field" value={edit.rating} onChange={(e) => setEdit({ ...edit, rating: Number(e.target.value) })} aria-label="Rating">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} stars
                    </option>
                  ))}
                </select>
                <textarea className="field" rows={4} placeholder="Review text" maxLength={600} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} aria-label="Review text" />
                <label className="flex items-center gap-2 text-[13px]">
                  <input type="checkbox" className="accent-ink" checked={edit.isPublished} onChange={(e) => setEdit({ ...edit, isPublished: e.target.checked })} /> Published
                </label>
                <div className="flex gap-2">
                  <button type="button" className="btn-primary h-10 flex-1" onClick={save}>
                    Save
                  </button>
                  <button type="button" className="btn-ghost h-10" onClick={() => setEdit(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            </Card>
          )}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-medium">Newsletter subscribers ({data?.subscribers.length ?? 0})</h2>
              {!!data?.subscribers.length && (
                <button type="button" className="text-[12px] underline" onClick={exportCsv}>
                  Export CSV
                </button>
              )}
            </div>
            <ul className="max-h-80 space-y-1.5 overflow-y-auto text-[13px]">
              {data?.subscribers.map((s) => (
                <li key={s.id} className="flex justify-between gap-3">
                  <span className="truncate">{s.email}</span>
                  <span className="shrink-0 text-mute">{new Date(s.createdAt).toLocaleDateString()}</span>
                </li>
              ))}
              {data?.subscribers.length === 0 && <li className="text-mute">No subscribers yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
