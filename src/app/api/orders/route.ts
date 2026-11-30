import { orderInput, zodMessage } from "@/lib/validators";
import { placeOrder, OrderError } from "@/lib/orders";
import { clientIp, errorJson, hashIp, isSameOrigin, json, rateLimit } from "@/lib/security";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return errorJson("Invalid origin", 403);
  const ip = clientIp(req);
  const rl = rateLimit(`order:${ip}`, 8, 10 * 60 * 1000);
  if (!rl.ok) return errorJson("Too many orders. Please wait a few minutes.", 429, { retryAfter: rl.retryAfter });

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 32_000) return errorJson("Request too large", 413);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson("Invalid JSON", 400);
  }
  const parsed = orderInput.safeParse(body);
  if (!parsed.success) return errorJson(zodMessage(parsed.error), 400);
  if (parsed.data.website) return errorJson("Rejected", 400); // honeypot

  try {
    const result = await placeOrder(parsed.data, hashIp(ip));
    return json(result, 201);
  } catch (e) {
    if (e instanceof OrderError) return errorJson(e.message, e.status, e.detail ? { problems: e.detail } : undefined);
    console.error("order failed", e);
    return errorJson("Something went wrong. Please try again.", 500);
  }
}
