import { createSession, loginBlocked, recordLogin, verifyLogin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { loginInput } from "@/lib/validators";
import { clientIp, errorJson, hashIp, isSameOrigin, json, sha256 } from "@/lib/security";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return errorJson("Invalid origin", 403);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson("Invalid request", 400);
  }
  const parsed = loginInput.safeParse(body);
  if (!parsed.success) return errorJson("Invalid email or password", 400);
  const { email, password } = parsed.data;

  const ipKey = `ip:${hashIp(clientIp(req))}`;
  const emailKey = `email:${sha256(email)}`;
  if (await loginBlocked(ipKey, emailKey)) {
    return errorJson("Too many failed attempts. Try again in 15 minutes.", 429);
  }

  const user = await verifyLogin(email, password);
  await recordLogin(ipKey, emailKey, !!user);
  if (!user) return errorJson("Invalid email or password", 401);

  await createSession(user.id, req);
  await db.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(req, user.id, "login", "admin_user", user.id);
  return json({ ok: true });
}
