import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function sha256(input: string) {
  return createHash("sha256").update(input).digest("hex");
}

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function secret() {
  const s = process.env.APP_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("APP_SECRET must be set (32+ chars) in production");
    return "dev-only-insecure-secret-change-me-please-0000";
  }
  return s;
}

export function clientIp(req: Request) {
  const h = req.headers;
  // Behind a trusted proxy (Vercel, Nginx) the left-most X-Forwarded-For entry is the client.
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return h.get("x-real-ip") ?? "local";
}

/** Peppered hash so raw IPs are never stored. */
export function hashIp(ip: string) {
  return sha256(`${secret()}:ip:${ip}`).slice(0, 32);
}

/**
 * Same-origin check for state-changing requests. Browsers always send Origin on
 * cross-origin POST/PUT/PATCH/DELETE, so a mismatch means a forged request.
 */
export function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// ---- Simple fixed-window in-memory limiter for public endpoints. ----
// For multi-instance deployments swap for Redis/Upstash (see DEPLOYMENT.md).
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 10_000) {
      for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    }
    return { ok: true, retryAfter: 0 };
  }
  b.count++;
  if (b.count > limit) return { ok: false, retryAfter: Math.ceil((b.reset - now) / 1000) };
  return { ok: true, retryAfter: 0 };
}

export function json(data: unknown, init?: number | ResponseInit) {
  const base: ResponseInit = typeof init === "number" ? { status: init } : init ?? {};
  return Response.json(data, {
    ...base,
    headers: { "Cache-Control": "no-store", ...(base.headers ?? {}) },
  });
}

export function errorJson(message: string, status: number, extra?: Record<string, unknown>) {
  return json({ error: message, ...extra }, status);
}
