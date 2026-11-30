"use client";
import { useState } from "react";
import { useAdmin } from "./AdminContext";
import { Card, PageTitle } from "./AdminShell";
import { useLoad } from "./useLoad";

type U = { id: string; email: string; name: string; role: "owner" | "manager" | "staff"; isActive: boolean; lastLoginAt: string | null; createdAt: string };

export default function Users() {
  const { api, toast, me } = useAdmin();
  const { data, reload } = useLoad<U[]>("/api/admin/users");
  const [form, setForm] = useState({ email: "", name: "", role: "staff" as U["role"], password: "" });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/api/admin/users", { body: form });
      toast("Admin created");
      setForm({ email: "", name: "", role: "staff", password: "" });
      reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "err");
    }
  };
  const patch = async (u: U, body: Partial<U> & { password?: string }) => {
    try {
      await api(`/api/admin/users/${u.id}`, { method: "PATCH", body });
      toast("Updated");
      reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "err");
    }
  };
  const remove = async (u: U) => {
    if (!confirm(`Delete admin ${u.email}? They will lose access immediately.`)) return;
    try {
      await api(`/api/admin/users/${u.id}`, { method: "DELETE" });
      toast("Deleted");
      reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "err");
    }
  };
  const resetPw = (u: U) => {
    const pw = prompt(`New password for ${u.email} (12+ chars, upper & lower case and a number):`);
    if (pw) patch(u, { password: pw });
  };

  return (
    <>
      <PageTitle title="Admin users" sub="Owners manage everything incl. admins · Managers manage products, orders and settings · Staff handle orders only." />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[600px] text-[13px]">
            <tbody className="divide-y divide-line">
              {data?.map((u) => (
                <tr key={u.id}>
                  <td className="p-4">
                    <p className="font-medium">
                      {u.name || u.email} {u.id === me.id && <span className="text-mute">(you)</span>}
                    </p>
                    <p className="text-[11px] text-mute">
                      {u.email} · last sign-in {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "never"}
                    </p>
                  </td>
                  <td className="p-4">
                    <select className="field h-9 w-32" value={u.role} onChange={(e) => patch(u, { role: e.target.value as U["role"] })} aria-label="Role">
                      <option value="owner">Owner</option>
                      <option value="manager">Manager</option>
                      <option value="staff">Staff</option>
                    </select>
                  </td>
                  <td className="p-4">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="accent-ink" checked={u.isActive} disabled={u.id === me.id} onChange={(e) => patch(u, { isActive: e.target.checked })} /> Active
                    </label>
                  </td>
                  <td className="space-x-3 p-4 text-right text-[12px]">
                    <button type="button" className="underline" onClick={() => resetPw(u)}>
                      Reset password
                    </button>
                    {u.id !== me.id && (
                      <button type="button" className="text-accent underline" onClick={() => remove(u)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Card>
          <h2 className="mb-4 font-medium">Add admin</h2>
          <form onSubmit={create} className="space-y-3">
            <input className="field" type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label="Email" />
            <input className="field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Name" />
            <select className="field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as U["role"] })} aria-label="Role">
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
              <option value="owner">Owner</option>
            </select>
            <input className="field" type="password" required minLength={12} autoComplete="new-password" placeholder="Temporary password (12+ chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-label="Password" />
            <button type="submit" className="btn-primary h-10 w-full">
              Create admin
            </button>
          </form>
        </Card>
      </div>
    </>
  );
}
