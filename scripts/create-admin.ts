/* Create or reset an admin account from the command line (server access required).
   Usage: npm run admin:create -- owner@brand.com "A-Strong-Passw0rd" owner
   Roles: owner | manager | staff */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }) });

async function main() {
  const [emailArg, password, role = "owner"] = process.argv.slice(2);
  const email = emailArg?.toLowerCase().trim();
  if (!email || !password) throw new Error('Usage: npm run admin:create -- email@x.com "password" [owner|manager|staff]');
  if (!["owner", "manager", "staff"].includes(role)) throw new Error("Invalid role");
  if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    throw new Error("Password needs 12+ characters with upper, lower case and a number");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await db.adminUser.upsert({
    where: { email },
    create: { email, role, passwordHash, name: email.split("@")[0] },
    update: { role, passwordHash, isActive: true },
  });
  await db.adminSession.deleteMany({ where: { userId: user.id } });
  console.log(`Admin ${email} (${role}) is ready.`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
