"use client";
import { useState } from "react";
import { PageTitle } from "./AdminShell";
import { useLoad } from "./useLoad";

type Row = { id: string; action: string; entity: string; entityId: string; detail: string; createdAt: string; user: string };

export default function Audit() {
  const [page, setPage] = useState(1);
  const { data } = useLoad<{ rows: Row[]; pages: number }>(`/api/admin/audit?page=${page}`);
  return (
    <>
      <PageTitle title="Audit log" sub="Every sign-in and administrative change is recorded. IP addresses are stored only as salted hashes." />
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[760px] text-[12px]">
          <thead className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-mute">
            <tr>
              <th className="p-3 font-normal">When</th>
              <th className="p-3 font-normal">Who</th>
              <th className="p-3 font-normal">Action</th>
              <th className="p-3 font-normal">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data?.rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap p-3 text-mute">{new Date(r.createdAt).toLocaleString()}</td>
                <td className="p-3">{r.user}</td>
                <td className="p-3">
                  {r.action} <span className="text-mute">{r.entity}</span>
                </td>
                <td className="max-w-md truncate p-3 font-mono text-[11px] text-mute" title={r.detail}>
                  {r.detail}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && data.pages > 1 && (
        <div className="mt-4 flex justify-end gap-2 text-[13px]">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">
            Previous
          </button>
          <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </>
  );
}
