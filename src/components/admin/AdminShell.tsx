"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAdmin } from "./AdminContext";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
  { href: "/admin/orders", label: "Orders", icon: "M6 7h12l-1 13H7L6 7Zm3 0a3 3 0 0 1 6 0" },
  { href: "/admin/products", label: "Products", icon: "M8 4l4 2 4-2 4 3-2 4h-2v9H8v-9H6L4 7l4-3Z" },
  { href: "/admin/categories", label: "Categories", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/admin/hero", label: "3D Hero", icon: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 0v18M4 7.5l8 4.5 8-4.5" },
  { href: "/admin/reviews", label: "Reviews & list", icon: "M4 5h16v11H8l-4 4V5Z" },
  { href: "/admin/settings", label: "Store settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.2-1.3L14.4 3h-4l-.4 2.4a7.6 7.6 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1c.7.5 1.4 1 2.2 1.3l.4 2.4h4l.4-2.4c.8-.3 1.5-.8 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3Z", perm: "settings:write" as const },
  { href: "/admin/users", label: "Admin users", icon: "M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", perm: "admins:manage" as const },
  { href: "/admin/audit", label: "Audit log", icon: "M9 5h10M9 12h10M9 19h10M5 5h.01M5 12h.01M5 19h.01", perm: "audit:read" as const },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { me, api, can } = useAdmin();
  const [open, setOpen] = useState(false);

  const logout = async () => {
    try {
      await api("/api/admin/logout", { method: "POST" });
    } finally {
      // Full reload on auth change so no client state from the previous session survives.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/admin/login";
    }
  };

  const nav = (
    <nav className="flex h-full flex-col">
      <Link href="/admin" className="px-5 py-6 font-display text-[18px] tracking-[-0.03em]">
        Admin<span className="text-mute">/</span>
      </Link>
      <ul className="flex-1 space-y-0.5 px-3">
        {NAV.filter((n) => !n.perm || can(n.perm)).map((n) => {
          const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition ${active ? "bg-ink text-paper" : "text-ink/75 hover:bg-ink/5"}`}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
                  <path d={n.icon} />
                </svg>
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-line p-4 text-[12px]">
        <p className="truncate font-medium">{me.name || me.email}</p>
        <p className="truncate text-mute">
          {me.email} · <span className="capitalize">{me.role}</span>
        </p>
        <div className="mt-3 flex gap-2">
          <Link href="/" target="_blank" className="flex-1 rounded-lg border border-line py-2 text-center hover:border-ink">
            View store ↗
          </Link>
          <button type="button" onClick={logout} className="flex-1 rounded-lg bg-ink py-2 text-paper">
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-svh bg-[#f7f6f3] text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-line bg-paper lg:block">{nav}</aside>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-line px-3 py-1.5 text-[13px]" aria-label="Open admin menu">
          Menu
        </button>
        <span className="font-display tracking-tight">Admin</span>
        <span className="w-14" />
      </div>
      <div className={`fixed inset-0 z-40 lg:hidden ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <div className={`absolute inset-0 bg-ink/30 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <aside className={`absolute inset-y-0 left-0 w-64 bg-paper transition-transform duration-300 ${open ? "translate-x-0" : "-translate-x-full"}`}>{nav}</aside>
      </div>
      <main className="px-4 py-8 lg:ml-60 lg:px-10">{children}</main>
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[30px] tracking-[-0.03em]">{title}</h1>
        {sub && <p className="mt-1 text-[13px] text-mute">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white p-5 ${className}`}>{children}</div>;
}

export const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  processing: "bg-sky-100 text-sky-900",
  completed: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-zinc-200 text-zinc-700",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[status] ?? "bg-zinc-100"}`}>{status}</span>;
}
