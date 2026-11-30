import "server-only";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { clientIp, errorJson, hashIp, isSameOrigin, randomToken, safeEqual, sha256 } from "./security";

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-adm" : "adm";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8h absolute
const IDLE_TTL_MS = 1000 * 60 * 60 * 2; // 2h idle
const BCRYPT_COST = 12;

export const ROLES = ["owner", "manager", "staff"] as const;
export type Role = (typeof ROLES)[number];

export type Permission =
  | "dashboard:read"
  | "products:read"
  | "products:write"
  | "orders:read"
  | "orders:write"
  | "settings:write"
  | "hero:write"
  | "audit:read"
  | "admins:manage";

const MATRIX: Record<Role, Permission[]> = {
  owner: [
    "dashboard:read",
    "products:read",
    "products:write",
    "orders:read",
    "orders:write",
    "settings:write",
    "hero:write",
    "audit:read",
    "admins:manage",
  ],
  manager: [
    "dashboard:read",
    "products:read",
    "products:write",
    "orders:read",
    "orders:write",
    "settings:write",
    "hero:write",
    "audit:read",
  ],
  staff: ["dashboard:read", "products:read", "orders:read", "orders:write"],
};

export function can(role: string, perm: Permission) {
  return (MATRIX[role as Role] ?? []).includes(perm);
}

export function hashPassword(pw: string) {
  return bcrypt.hash(pw, BCRYPT_COST);
}

// A real hash used to equalise timing when the email does not exist.
let dummyHash: Promise<string> | null = null;

export async function verifyLogin(email: string, password: string) {
  const user = await db.adminUser.findUnique({ where: { email: email.toLowerCase().trim() } });
  dummyHash ??= bcrypt.hash(randomToken(16), BCRYPT_COST);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !ok || !user.isActive) return null;
  return user;
}

export async function createSession(userId: string, req: Request) {
  const token = randomToken(32);
  const csrfToken = randomToken(24);
  const now = Date.now();
  await db.adminSession.create({
    data: {
      tokenHash: sha256(token),
      csrfToken,
      userId,
      userAgent: (req.headers.get("user-agent") ?? "").slice(0, 200),
      ipHash: hashIp(clientIp(req)),
      expiresAt: new Date(now + SESSION_TTL_MS),
    },
  });
  // Opportunistic cleanup of expired sessions.
  await db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export type AdminContext = {
  sessionId: string;
  csrfToken: string;
  user: { id: string; email: string; name: string; role: Role };
};

/** Reads and validates the session cookie. Returns null if absent/expired/inactive. */
export async function getAdmin(): Promise<AdminContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const session = await db.adminSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt.getTime() < now || session.lastSeenAt.getTime() + IDLE_TTL_MS < now || !session.user.isActive) {
    await db.adminSession.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (now - session.lastSeenAt.getTime() > 60_000) {
    await db.adminSession.update({ where: { id: session.id }, data: { lastSeenAt: new Date(now) } }).catch(() => {});
  }
  return {
    sessionId: session.id,
    csrfToken: session.csrfToken,
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: (ROLES as readonly string[]).includes(session.user.role) ? (session.user.role as Role) : "staff",
    },
  };
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

/**
 * Guard for every admin Route Handler. Enforces, server-side:
 *  - a valid session
 *  - the permission for this role
 *  - for mutations: same Origin + matching CSRF token header
 * Returns either the admin context or a Response to return immediately.
 */
export async function requireAdmin(
  req: Request,
  perm: Permission,
): Promise<{ admin: AdminContext; denied?: never } | { admin?: never; denied: Response }> {
  const mutation = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (mutation && !isSameOrigin(req)) return { denied: errorJson("Invalid origin", 403) };
  const admin = await getAdmin();
  if (!admin) return { denied: errorJson("Not authenticated", 401) };
  if (mutation) {
    const header = req.headers.get("x-csrf-token") ?? "";
    if (!header || !safeEqual(header, admin.csrfToken)) return { denied: errorJson("Invalid CSRF token", 403) };
  }
  if (!can(admin.user.role, perm)) return { denied: errorJson("Forbidden", 403) };
  return { admin };
}

// ---- Login brute-force protection (DB-backed so it survives restarts) ----
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 10;
const MAX_PER_EMAIL = 5;

export async function loginBlocked(ipKey: string, emailKey: string) {
  const since = new Date(Date.now() - WINDOW_MS);
  const [ipFails, emailFails] = await Promise.all([
    db.loginAttempt.count({ where: { key: ipKey, success: false, createdAt: { gte: since } } }),
    db.loginAttempt.count({ where: { key: emailKey, success: false, createdAt: { gte: since } } }),
  ]);
  return ipFails >= MAX_PER_IP || emailFails >= MAX_PER_EMAIL;
}

export async function recordLogin(ipKey: string, emailKey: string, success: boolean) {
  await db.loginAttempt.createMany({
    data: [
      { key: ipKey, success },
      { key: emailKey, success },
    ],
  });
  if (success) {
    await db.loginAttempt.deleteMany({ where: { key: emailKey, success: false } });
  }
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600 * 1000) } } });
}
