import { destroySession, getAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorJson, isSameOrigin, json } from "@/lib/security";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return errorJson("Invalid origin", 403);
  const admin = await getAdmin();
  await destroySession();
  if (admin) await audit(req, admin.user.id, "logout", "admin_user", admin.user.id);
  return json({ ok: true });
}
