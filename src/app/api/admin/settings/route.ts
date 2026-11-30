import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { invalidate, parseBody } from "@/lib/api";
import { readSettings, writeSettings } from "@/lib/settings";
import { settingsUpdateSchema } from "@/lib/settings-schema";
import { json } from "@/lib/security";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req, "dashboard:read");
  if (denied) return denied;
  return json(await readSettings());
}

export async function PUT(req: Request) {
  const { admin, denied } = await requireAdmin(req, "settings:write");
  if (denied) return denied;
  const { data, error } = await parseBody(req, settingsUpdateSchema, 32_000);
  if (error) return error;
  await writeSettings(data);
  await audit(req, admin.user.id, "update", "settings", "", { keys: Object.keys(data) });
  invalidate("settings");
  return json(await readSettings());
}
