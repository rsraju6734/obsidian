"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";

type Me = { id: string; email: string; name: string; role: "owner" | "manager" | "staff" };
type Toast = { id: number; text: string; tone: "ok" | "err" };

type Ctx = {
  me: Me;
  csrf: string;
  api: <T = unknown>(path: string, init?: { method?: string; body?: unknown; form?: FormData }) => Promise<T>;
  toast: (text: string, tone?: "ok" | "err") => void;
  can: (perm: "products:write" | "orders:write" | "settings:write" | "hero:write" | "admins:manage" | "audit:read") => boolean;
};

const C = createContext<Ctx | null>(null);

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const PERMS: Record<Me["role"], string[]> = {
  owner: ["products:write", "orders:write", "settings:write", "hero:write", "admins:manage", "audit:read"],
  manager: ["products:write", "orders:write", "settings:write", "hero:write", "audit:read"],
  staff: ["orders:write"],
};

export function AdminProvider({ me, csrf, children }: { me: Me; csrf: string; children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((text: string, tone: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const api = useCallback(
    async <T,>(path: string, init?: { method?: string; body?: unknown; form?: FormData }): Promise<T> => {
      const method = init?.method ?? (init?.body || init?.form ? "POST" : "GET");
      const res = await fetch(path, {
        method,
        credentials: "same-origin",
        headers: {
          ...(init?.body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(method !== "GET" ? { "X-CSRF-Token": csrf } : {}),
        },
        body: init?.form ?? (init?.body !== undefined ? JSON.stringify(init.body) : undefined),
        cache: "no-store",
      });
      if (res.status === 401) {
        // Full reload on auth change so no client state from the previous session survives.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/admin/login";
        throw new ApiError("Session expired", 401);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new ApiError((data as { error?: string }).error ?? `Request failed (${res.status})`, res.status);
      return data as T;
    },
    [csrf],
  );

  const value = useMemo<Ctx>(() => ({ me, csrf, api, toast, can: (p) => PERMS[me.role].includes(p) }), [me, csrf, api, toast]);

  return (
    <C.Provider value={value}>
      {children}
      <div className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-xl px-4 py-3 text-[13px] shadow-lg ${t.tone === "ok" ? "bg-ink text-paper" : "bg-accent text-white"}`}>
            {t.text}
          </div>
        ))}
      </div>
    </C.Provider>
  );
}

export function useAdmin() {
  const c = useContext(C);
  if (!c) throw new Error("useAdmin outside AdminProvider");
  return c;
}
