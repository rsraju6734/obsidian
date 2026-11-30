"use client";
import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "./AdminContext";

export function useLoad<T>(path: string | null) {
  const { api } = useAdmin();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [api, path]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, loading, reload, setData };
}

export function minorToInput(n: number | null | undefined) {
  return n === null || n === undefined ? "" : (n / 100).toString();
}
export function inputToMinor(s: string) {
  const v = Number(String(s).replace(/[^\d.]/g, ""));
  return Number.isFinite(v) ? Math.round(v * 100) : 0;
}
