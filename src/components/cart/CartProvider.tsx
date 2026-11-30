"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine } from "@/lib/types";

/**
 * Cart lives in localStorage (it contains no sensitive data — only product ids,
 * sizes, colours, quantities). Prices here are display-only; the server
 * recalculates everything from the database when an order is placed.
 */
const KEY = "ob-cart-v1";
const MAX_QTY = 20;

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  open: boolean;
  hydrated: boolean;
  setOpen: (o: boolean) => void;
  add: (line: CartLine, opts?: { open?: boolean }) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  replace: (lines: CartLine[]) => void;
};

const Ctx = createContext<CartCtx | null>(null);

function sanitize(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (l): l is CartLine =>
        !!l &&
        typeof l === "object" &&
        typeof (l as CartLine).variantId === "string" &&
        typeof (l as CartLine).name === "string" &&
        Number.isInteger((l as CartLine).quantity),
    )
    .map((l) => ({ ...l, quantity: Math.max(1, Math.min(MAX_QTY, l.quantity)) }))
    .slice(0, 30);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      setLines(sanitize(JSON.parse(localStorage.getItem(KEY) ?? "[]")));
    } catch {
      /* corrupted storage -> empty cart */
    }
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        try {
          setLines(sanitize(JSON.parse(e.newValue ?? "[]")));
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  const add = useCallback((line: CartLine, opts?: { open?: boolean }) => {
    setLines((prev) => {
      const found = prev.find((l) => l.variantId === line.variantId);
      if (found) {
        const cap = Math.min(MAX_QTY, line.maxStock || MAX_QTY);
        return prev.map((l) =>
          l.variantId === line.variantId ? { ...l, ...line, quantity: Math.min(cap, l.quantity + line.quantity) } : l,
        );
      }
      return [...prev, { ...line, quantity: Math.min(line.quantity, line.maxStock || MAX_QTY, MAX_QTY) }];
    });
    if (opts?.open !== false) setOpen(true);
  }, []);

  const setQty = useCallback((variantId: string, qty: number) => {
    setLines((prev) =>
      prev.map((l) =>
        l.variantId === variantId ? { ...l, quantity: Math.max(1, Math.min(qty, l.maxStock || MAX_QTY, MAX_QTY)) } : l,
      ),
    );
  }, []);

  const remove = useCallback((variantId: string) => setLines((prev) => prev.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setLines([]), []);
  const replace = useCallback((next: CartLine[]) => setLines(sanitize(next)), []);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: lines.reduce((n, l) => n + l.unitPrice * l.quantity, 0),
      open,
      hydrated,
      setOpen,
      add,
      setQty,
      remove,
      clear,
      replace,
    }),
    [lines, open, hydrated, add, setQty, remove, clear, replace],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
