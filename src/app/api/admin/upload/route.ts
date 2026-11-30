import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { MAX_UPLOAD_BYTES, processUpload, UploadError } from "@/lib/media";
import { errorJson, json, rateLimit } from "@/lib/security";

export async function POST(req: Request) {
  const purposeParam = new URL(req.url).searchParams.get("purpose");
  const purpose = purposeParam === "hero" ? "hero" : purposeParam === "brand" ? "brand" : "product";
  const { admin, denied } = await requireAdmin(req, purpose === "hero" ? "hero:write" : purpose === "brand" ? "settings:write" : "products:write");
  if (denied) return denied;

  const rl = rateLimit(`upload:${admin.user.id}`, 60, 10 * 60 * 1000);
  if (!rl.ok) return errorJson("Upload limit reached, try again shortly", 429);

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_UPLOAD_BYTES + 64_000) return errorJson("Image must be 8 MB or smaller", 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return errorJson("Invalid upload", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) return errorJson("No file provided", 400);
  try {
    const result = await processUpload(file, purpose);
    await audit(req, admin.user.id, "upload", "media", result.url, { purpose, bytes: result.bytes });
    return json(result, 201);
  } catch (e) {
    if (e instanceof UploadError) return errorJson(e.message, 400);
    console.error("upload failed", e);
    return errorJson("Upload failed", 500);
  }
}
