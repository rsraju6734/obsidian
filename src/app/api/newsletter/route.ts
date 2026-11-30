import { db } from "@/lib/db";
import { newsletterInput } from "@/lib/validators";
import { clientIp, errorJson, isSameOrigin, json, rateLimit } from "@/lib/security";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return errorJson("Invalid origin", 403);
  const rl = rateLimit(`nl:${clientIp(req)}`, 5, 10 * 60 * 1000);
  if (!rl.ok) return errorJson("Too many attempts, try again later.", 429);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson("Invalid request", 400);
  }
  const parsed = newsletterInput.safeParse(body);
  if (!parsed.success) return errorJson("Please enter a valid email address.", 400);
  if (parsed.data.website) return json({ ok: true }); // honeypot: pretend success
  await db.subscriber.upsert({ where: { email: parsed.data.email }, create: { email: parsed.data.email }, update: {} });
  // Same response whether new or existing, so the endpoint can't be used to probe the list.
  return json({ ok: true });
}
