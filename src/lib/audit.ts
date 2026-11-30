import "server-only";
import { db } from "./db";
import { clientIp, hashIp } from "./security";

export async function audit(
  req: Request,
  userId: string | null,
  action: string,
  entity: string,
  entityId = "",
  detail: unknown = "",
) {
  const text = typeof detail === "string" ? detail : JSON.stringify(detail);
  await db.auditLog
    .create({
      data: {
        userId,
        action,
        entity,
        entityId,
        detail: text.slice(0, 2000),
        ipHash: hashIp(clientIp(req)),
      },
    })
    .catch((e) => console.error("audit log failed", e));
}
