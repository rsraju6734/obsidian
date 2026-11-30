# OBSIDIAN — premium clothing store with a real-time 3D hero

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Prisma 7 · React Three Fiber · Lenis.

- **Storefront:** 3D product showcase hero, shop with search/filters/sort, collections, product pages, cart drawer, wishlist, and content pages.
- **Ordering without payments or accounts:** the cart becomes an order that is saved server-side and confirmed on WhatsApp (pre-filled), Instagram DM or Messenger (summary copied for the customer to paste).
- **Private admin:** dashboard, orders, products and variants, categories, 3D hero assets, reviews and newsletter list, store settings, admin users with roles, and an audit log.

## Quick start (local)

```bash
cd site
npm install
cp .env.example .env               # then fill APP_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npx prisma migrate dev             # creates prisma/dev.db
npm run db:seed                    # demo catalogue + first owner account
npm run dev                        # http://localhost:3000  ·  admin at /admin
```

The demo store ships with **no messaging channels configured**. Set them under Admin → Store settings → Ordering channels; checkout only offers the channels you fill in.

## Project map

| Path | What it is |
|---|---|
| `src/config/hero.ts` | **3D hero choreography**: camera, lighting, orbit, timing and scroll timeline. No product assets in here. |
| `src/components/hero/*` | Hero runtime. `garment-geometry.ts` turns any transparent garment image into an inflated 3D volume. |
| `prisma/schema.prisma` | Database (products, variants, images, categories, orders, order items, admins, sessions, settings, hero slots, audit log, reviews, subscribers). |
| `src/lib/auth.ts` | Sessions, roles and permissions, CSRF, login throttling. |
| `src/lib/orders.ts` | Server-side order pricing, stock checks and status/stock transitions. |
| `src/lib/media.ts` | Upload validation and optimisation (sharp → WebP, metadata stripped). |
| `src/app/(store)` | Customer pages. |
| `src/app/admin` | Admin pages (`(auth)/login` is public; everything in `(panel)` is gated). |
| `src/app/api` | Route handlers. Every `/api/admin/*` handler calls `requireAdmin()`. |
| `scripts/cutout.py`, `scripts/photo-garments.mjs` | Demo asset pipeline: cut real photos out (OpenCV GrabCut), then recolour them into every colourway (`public/demo/photos`). Sources: `assets-src/photos/CREDITS.md`. |
| `src/lib/fx.ts`, motion section of `src/app/globals.css` | Animation system (see below). |

## Replacing the 3D hero products for a client

The animation and the product images are fully separate:

1. Admin → **3D Hero**. There are six tracks (track 2 is front-centre on the first frame).
2. Upload a **front** (and optionally a **back**) image per track. A transparent PNG or WebP ghost-mannequin/flat-lay cut-out of at least 1200 px works best. The server trims, resizes and converts it to WebP.
3. Optionally link a product. Clicking that garment opens scene 02 with the product's colourways, taken from product images tagged with a colour.
4. Save. The homepage updates immediately; camera, lighting, timing and scroll behaviour stay unchanged.

The 3D shape is generated from the image's transparency, so tees, hoodies, jackets and shirts all work without modelling. To change the choreography for a different brand, edit `src/config/hero.ts` only.

Product photos work the same way: upload them in the product editor and tag each image with a colour so galleries switch with the colour picker.

## Motion system

Ten animation principles, applied deliberately rather than everywhere:

| Principle | Where |
|---|---|
| Squash & stretch | Garments squash softly on landing, click and colour change; buttons squash on press; the bag squashes when an item lands |
| Anticipation | The spotlight garment dips back before swooping forward; button arrows draw back before moving; the add-to-bag image lifts before take-off |
| Staging | A vignette tightens around the spotlight garment; the other garments fade away |
| Pose to pose | Scroll keyframes in `src/config/hero.ts`; the hero text cascades in after the garments land; pages enter from a lowered pose |
| Follow-through | Garments sway like fabric trailing their motion (springs); a lagging shadow on product-card tilt; the photo settles after its frame on image reveals; buttons spring back with overshoot |
| Slow in / slow out | Eased scroll timeline (ease-in-out cubic) and shared easing tokens (`--ease-*`) |
| Arcs | Garments travel on curved paths into and out of the spotlight; the add-to-bag flight; floating bob paths |
| Secondary action | Dust motes, a breathing key light and a slow light sweep in the hero; parallax sections |
| Snappy timing | 150–200 ms press feedback on buttons, dots, sizes and menus |
| Exaggerated feedback | Hover lift and glow on 3D garments, heart pop with ring burst, bag bounce with count pop, a shake for a missing size |

Everything is transform/opacity-only and is switched off for `prefers-reduced-motion`.

## Security overview

- No customer accounts. Admins sign in with bcrypt-hashed passwords (cost 12).
- Sessions: a random 256-bit token in an **HttpOnly, SameSite=Strict, Secure (in production), `__Host-`** cookie. Only its SHA-256 hash is stored. 8 h absolute and 2 h idle expiry. Sessions are revoked when a password, role or active status changes.
- **Authorization runs server-side on every admin API and page** (`requireAdmin` / `getAdmin`). The proxy redirect is only for convenience.
- **CSRF:** all mutations require a same-origin `Origin` header plus a per-session token in the `X-CSRF-Token` header.
- Roles: `owner` (everything, including admins), `manager` (catalogue, orders, settings, hero), `staff` (orders).
- Login throttling is stored in the database: 5 failures per email or 10 per IP in 15 minutes → HTTP 429.
- Every input is validated with zod. Prisma uses parameterised queries. React escapes output, and JSON-LD is escaped.
- Orders: **prices, stock and totals are recalculated from the database**. Client prices are never read. Orders are rate-limited per IP and have a honeypot field.
- Uploads: MIME allow-list, 8 MB limit, the actual bytes are decoded with sharp, SVG is rejected, files are re-encoded to WebP with metadata stripped and given random names, and they're served with `nosniff` and a locked-down CSP.
- Security headers: CSP, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, and HSTS in production.
- An audit log records sign-ins and every admin change. IP addresses are stored only as salted hashes.
- Secrets live only in server environment variables. `.env*` is git-ignored (except `.env.example`).

See **DEPLOYMENT.md** for production setup, PostgreSQL/Supabase, backups and the go-live checklist.
