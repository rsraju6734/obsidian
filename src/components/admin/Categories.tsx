"use client";
import { useState } from "react";
import { useAdmin } from "./AdminContext";
import { Card, PageTitle } from "./AdminShell";
import ImageUpload from "./ImageUpload";
import { useLoad } from "./useLoad";

type Cat = { id: string; name: string; slug: string; description: string; image: string | null; sortOrder: number; productCount: number };
const blank = { name: "", slug: "", description: "", image: null as string | null, sortOrder: 0 };

export default function Categories() {
  const { api, toast, can } = useAdmin();
  const { data, reload } = useLoad<Cat[]>("/api/admin/categories");
  const [edit, setEdit] = useState<(typeof blank & { id?: string }) | null>(null);
  const editable = can("products:write");

  const save = async () => {
    if (!edit) return;
    try {
      const { id, ...body } = edit;
      await api(id ? `/api/admin/categories/${id}` : "/api/admin/categories", { method: id ? "PUT" : "POST", body });
      toast("Category saved");
      setEdit(null);
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "err");
    }
  };
  const remove = async (c: Cat) => {
    if (!confirm(`Delete category “${c.name}”? Its ${c.productCount} products stay, without a category.`)) return;
    try {
      await api(`/api/admin/categories/${c.id}`, { method: "DELETE" });
      toast("Category deleted");
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed", "err");
    }
  };

  return (
    <>
      <PageTitle title="Categories" action={editable && <button type="button" className="btn-primary h-10" onClick={() => setEdit({ ...blank })}>+ New category</button>} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <table className="w-full text-[13px]">
            <tbody className="divide-y divide-line">
              {data?.map((c) => (
                <tr key={c.id}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="studio size-11 overflow-hidden rounded-lg">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {c.image && <img src={c.image} alt="" className="h-full w-full object-contain p-1" />}
                      </span>
                      <span>
                        <span className="block font-medium">{c.name}</span>
                        <span className="text-[11px] text-mute">/collections/{c.slug}</span>
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-mute">{c.productCount} products</td>
                  <td className="p-4 text-right">
                    {editable && (
                      <>
                        <button type="button" className="mr-3 underline" onClick={() => setEdit({ id: c.id, name: c.name, slug: c.slug, description: c.description, image: c.image, sortOrder: c.sortOrder })}>
                          Edit
                        </button>
                        <button type="button" className="text-accent underline" onClick={() => remove(c)}>
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {edit && (
          <Card>
            <h2 className="mb-4 font-medium">{edit.id ? "Edit category" : "New category"}</h2>
            <div className="space-y-3">
              <input className="field" placeholder="Name" value={edit.name} maxLength={60} onChange={(e) => setEdit({ ...edit, name: e.target.value, slug: edit.id ? edit.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} aria-label="Name" />
              <input className="field" placeholder="slug" value={edit.slug} maxLength={80} onChange={(e) => setEdit({ ...edit, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} aria-label="Slug" />
              <textarea className="field" rows={2} placeholder="Description" maxLength={500} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} aria-label="Description" />
              <input type="number" className="field" value={edit.sortOrder} min={0} max={999} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value) || 0 })} aria-label="Sort order" />
              {edit.image && (
                <div className="studio relative h-32 overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={edit.image} alt="" className="h-full w-full object-contain p-2" />
                  <button type="button" onClick={() => setEdit({ ...edit, image: null })} className="absolute right-2 top-2 rounded-full bg-white px-2 text-[12px]">
                    Remove
                  </button>
                </div>
              )}
              <ImageUpload label="Category image" onUploaded={(url) => setEdit((x) => (x ? { ...x, image: url } : x))} />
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
      </div>
    </>
  );
}
