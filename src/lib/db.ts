import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

// For PostgreSQL / Supabase replace the adapter with:
//   import { PrismaPg } from "@prisma/adapter-pg";
//   new PrismaPg({ connectionString: process.env.DATABASE_URL })
function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

const g = globalThis as unknown as { __prisma?: ReturnType<typeof createClient> };
export const db = g.__prisma ?? createClient();
if (process.env.NODE_ENV !== "production") g.__prisma = db;
