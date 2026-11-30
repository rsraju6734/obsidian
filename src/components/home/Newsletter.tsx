"use client";
import { useState } from "react";

export default function Newsletter({ dark = false }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website: hp || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setState("ok");
      setMsg("You're on the list. First look at every drop.");
      setEmail("");
    } catch (err) {
      setState("err");
      setMsg(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <form onSubmit={submit} className="w-full">
      <label htmlFor={dark ? "nl-footer" : "nl-main"} className={`eyebrow ${dark ? "text-paper/50" : "text-mute"}`}>
        Early access to drops
      </label>
      <div className={`mt-3 flex items-center gap-2 rounded-full border p-1.5 ${dark ? "border-paper/20" : "border-ink/15 bg-white"}`}>
        <input
          id={dark ? "nl-footer" : "nl-main"}
          type="email"
          required
          maxLength={120}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          autoComplete="email"
          className={`h-10 min-w-0 flex-1 bg-transparent px-4 text-[14px] outline-none ${dark ? "placeholder:text-paper/40" : "placeholder:text-mute"}`}
        />
        <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} />
        <button type="submit" disabled={state === "busy"} className={dark ? "btn-light h-10" : "btn-primary h-10"}>
          {state === "busy" ? "…" : "Join"}
        </button>
      </div>
      <p role="status" className={`mt-3 min-h-5 text-[12px] ${state === "err" ? "text-[#e7a3a3]" : dark ? "text-paper/60" : "text-mute"}`}>
        {msg}
      </p>
    </form>
  );
}
