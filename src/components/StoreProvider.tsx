"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { StoreSettings } from "@/lib/settings-schema";
import { formatMoney } from "@/lib/money";

type PublicStore = Pick<
  StoreSettings,
  | "brandName"
  | "currency"
  | "locale"
  | "deliveryCharge"
  | "freeDeliveryThreshold"
  | "whatsappNumber"
  | "instagramUsername"
  | "messengerUsername"
>;

type StoreCtx = PublicStore & {
  money: (minor: number) => string;
  wishlist: string[];
  toggleWish: (slug: string) => void;
  isWished: (slug: string) => boolean;
};

const Ctx = createContext<StoreCtx | null>(null);
const WISH = "ob-wish-v1";

export function StoreProvider({ settings, children }: { settings: PublicStore; children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(WISH) ?? "[]");
      if (Array.isArray(v)) setWishlist(v.filter((x) => typeof x === "string").slice(0, 100));
    } catch {}
  }, []);
  const toggleWish = useCallback((slug: string) => {
    setWishlist((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      localStorage.setItem(WISH, JSON.stringify(next));
      return next;
    });
  }, []);
  const value = useMemo<StoreCtx>(
    () => ({
      ...settings,
      money: (m: number) => formatMoney(m, settings.currency, settings.locale),
      wishlist,
      toggleWish,
      isWished: (s: string) => wishlist.includes(s),
    }),
    [settings, wishlist, toggleWish],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore must be used inside StoreProvider");
  return c;
}
