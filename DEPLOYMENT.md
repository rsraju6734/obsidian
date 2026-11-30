# Deployment guide

## 1. Choose where to run it

The app uses local disk for SQLite (development) and for uploaded images (`UPLOAD_DIR`). Pick one:

**A. A single Node server (VPS, Railway, Render, Fly.io, DigitalOcean)**: simplest, and works with SQLite or PostgreSQL.
**B. Serverless (Vercel, Netlify)**: requires PostgreSQL **and** object storage for uploads, because the filesystem there is temporary.

## 2. Environment variables

| Name | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | `file:./prisma/prod.db` (SQLite) or a `postgresql://…` URL |
| `APP_SECRET` | yes | 64 random hex chars: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. The app refuses to start in production without it. |
| `NEXT_PUBLIC_SITE_URL` | yes | e.g. `https://yourbrand.com` (used for sitemap, Open Graph and canonical URLs) |
| `UPLOAD_DIR` | recommended | Absolute path to a **persistent** volume for uploaded images |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | first deploy only | Used once by the seed to create the owner. Remove them afterwards. |

Never commit `.env`. Set these in your host's secret manager.

## 3. Option A: Node server with SQLite

```bash
cd site
npm ci
npx prisma migrate deploy
npm run db:seed            # first time only (creates demo catalogue + owner)
npm run build
NODE_ENV=production npm start   # port 3000; put it behind Nginx/Caddy with HTTPS
```

- Put `prisma/prod.db` and `UPLOAD_DIR` on a persistent disk.
- Run a single instance: the order and upload rate limiters are in-memory. Login throttling is in the database and safe across instances.
- The reverse proxy must forward `Host`, `X-Forwarded-For` and `X-Forwarded-Proto`, and terminate HTTPS (the `__Host-` cookie needs it).

## 4. Option B: PostgreSQL / Supabase

1. In `prisma/schema.prisma` set `provider = "postgresql"`.
2. Install the adapter, `npm i @prisma/adapter-pg pg`, and in `src/lib/db.ts` replace the SQLite adapter:
   ```ts
   import { PrismaPg } from "@prisma/adapter-pg";
   return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
   ```
   Make the same change in `prisma/seed.ts` and `scripts/create-admin.ts`.
3. Delete `prisma/migrations` (they are SQLite-specific), then `npx prisma migrate dev --name init` against an empty Postgres to create Postgres migrations, and commit them.
4. Deploy with `npx prisma migrate deploy && npm run build`.
5. **Supabase:** use the pooled connection string for the app and the direct one for migrations. The app talks to Postgres only from the server. If you use Supabase's REST API anywhere, enable Row Level Security on every table and grant the `anon` role **no** access; this app doesn't need it.
6. **Uploads on serverless:** point `processUpload()` in `src/lib/media.ts` at S3, Cloudflare R2 or Supabase Storage (write the WebP buffer there and return its public URL), and add that origin to `img-src` in the CSP in `next.config.ts`. Keep all the validation in place.
7. For more than one instance, replace the in-memory `rateLimit()` in `src/lib/security.ts` with Redis/Upstash.

## 5. Go-live checklist

- [ ] `APP_SECRET` set; `ADMIN_*` removed after the first seed
- [ ] Signed in at `/admin` and changed the owner password (Admin users → Reset password)
- [ ] Store settings: brand, **WhatsApp number (international digits)**, **Instagram username**, **Facebook Page username**, delivery charges, currency
- [ ] Replaced the demo garments: Admin → 3D Hero and Admin → Products
- [ ] Deleted or replaced the sample reviews (Admin → Reviews)
- [ ] Placed a test order on each channel and checked it in Admin → Orders
- [ ] HTTPS active; `NEXT_PUBLIC_SITE_URL` correct; `/sitemap.xml` and `/robots.txt` load
- [ ] Backups scheduled (below)

## 6. Backups and recovery

- **SQLite:** schedule `sqlite3 prisma/prod.db ".backup '/backups/db-$(date +%F).db'"` daily (safe while the app is running). Keep 14 days and copy them off the server.
- **PostgreSQL / Supabase:** enable point-in-time recovery (Supabase Pro) or a nightly `pg_dump --format=custom`.
- **Images:** sync `UPLOAD_DIR` (or your bucket) to a second location nightly (`rclone sync`).
- **Restore:** stop the app, copy the backup database into place (or `pg_restore`), restore `UPLOAD_DIR`, start the app. Sessions don't need restoring; admins just sign in again.
- **Lost owner access:** on the server, run `npm run admin:create -- owner@brand.com "New-Strong-Passw0rd" owner`.

## 7. Operations

- **Order lifecycle:** `pending` (customer sent it) → `processing` (you confirmed in chat; **stock is deducted**) → `completed`. Cancelling a processing or completed order returns its stock.
- Storefront pages are cached and refresh immediately whenever an admin saves a change.
- Demo assets: `npm run assets:cutout` (needs Python + `pip install opencv-python-headless numpy`) then `npm run assets:photos`. Load them into an existing database with `SEED_REFRESH=1 npm run db:seed`, which replaces only the demo catalogue.
