# Hesma Collection — E-commerce Website

A full storefront + admin panel for **Hesma Collection**, built with Next.js (App Router), React, and Tailwind CSS v4.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000

For a production build:
```bash
npm run build
npm run start
```

## What's included

**Storefront**
- Home — hero, bundle offers, shop-by-collection, Buy 1 Get 2, new arrivals, every product category rail, testimonials
- Shop — search, category filter, price filter, sorting
- Product detail — gallery, qty selector, add to cart, buy now, wishlist, related products
- Cart — quantity edit, coupon codes, free-shipping threshold
- Checkout — shipping form, Cash on Delivery or Online Payment, order placement
- Order success + Track Order (by order ID + email)
- Account — login/register, order history, saved addresses, profile
- Wishlist
- About, Contact (working enquiry form), Privacy Policy, Terms & Conditions, Refund Policy

## Data layer

The app can run in two modes:

**Local demo mode (default, no setup needed)** — if no Supabase environment variables are set, all data (products, cart, wishlist, accounts, orders, coupons, settings) lives in the browser via a Zustand store persisted to `localStorage`. Great for trying the site out immediately with `npm run dev`.

**Connected to Supabase (recommended for real use)** — once you add your Supabase keys (see below), the store automatically hydrates products, coupons, settings, and orders from your database, and admin writes go through server-side API routes instead of `localStorage`. Customer accounts (login/register) and the cart/wishlist stay client-side for simplicity — see "What's not migrated" below.

### Setting up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run `db/schema.sql` from this repo — it creates the `products`, `coupons`, `orders`, `settings`, and `messages` tables with Row Level Security policies already configured.
3. Copy `.env.local.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Project Settings → API. Safe for the browser.
   - `SUPABASE_SERVICE_ROLE_KEY` — also from Project Settings → API. **Keep this secret** — it's only read by server-side API routes (`app/api/admin/*`) and must never be prefixed with `NEXT_PUBLIC_`.
   - `ADMIN_PASSWORD` — the password for `/admin/login`. Read only on the server; never stored in the database or shipped to the browser.
4. Restart the dev server. The homepage/shop will now read live product data from Supabase, and admin CRUD (products, coupons, settings) and order status updates will persist there too.
5. To seed your Supabase `products` table with the built-in demo catalog, you can temporarily add a product from the Admin → Products screen, or bulk-insert rows using `lib/seed.js` as a reference for the shape.

### What's not migrated to Supabase
- **Customer accounts** (login/register) are still local-only (`localStorage`), not Supabase Auth — this keeps the demo simple. Orders are private: only the server can read them. Track Order needs the order number and the checkout email, and My Orders shows orders from the current visit.
- **Cart and wishlist** stay in `localStorage` per device/browser, which is standard for most storefronts.

## Admin panel

`/admin/login` — password comes from the `ADMIN_PASSWORD` environment variable (required on a live site: with none set, admin login is switched off). On successful login the server sets an httpOnly session cookie; all admin write operations (`/api/admin/*`) re-verify that cookie server-side before touching the database, so the password itself is never exposed to the browser or stored in Supabase.

- Dashboard — revenue, order count, active coupons
- Products — full CRUD (name, category, price, MRP, stock, images, flags)
- Orders — view details, update fulfillment status
- Coupons — create/edit/delete percent or flat discounts with minimum order rules
- Settings — store info, shipping fees/threshold, toggle COD on/off (+ optional handling fee), toggle online payments on/off, see whether Razorpay is connected

## Email (Hostinger)

Customers get an email when an order is placed and when its status changes. The admin gets one for every new order and contact message.

1. Run `db/add-order-emails.sql` in the Supabase SQL Editor (new projects: already in `schema.sql`).
2. Set `SMTP_USER`, `SMTP_PASS`, `ADMIN_EMAIL` and `SITE_URL` in the hosting environment (see `.env.local.example`), then redeploy.
3. Admin → Settings → Send test email.

Sending is in `lib/email.js`, the wording in `lib/emailTemplates.js`.

## Online payments (Razorpay)

1. Run `db/add-razorpay.sql` in Supabase, then deploy.
2. In Vercel set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`, then redeploy.
3. In Razorpay add a webhook to `https://<your site>/api/payments/webhook` with that secret and the events `payment.authorized`, `payment.captured` and `order.paid`. Test and live mode each need their own.
4. Place a test order, then run `db/lock-orders.sql`.

How it works: `app/api/orders` prices the order from the database and creates it at Razorpay. The browser opens Razorpay's window. `app/api/payments/verify` and the webhook both end in `confirmPayment` (`lib/orders.js`), which checks the payment with Razorpay before marking the order paid. Refunds are made in the Razorpay dashboard.

## Tech stack
- Next.js 16 (App Router), React 19
- Tailwind CSS v4
- Supabase (Postgres + Row Level Security) for products, coupons, orders, settings, and contact messages
- Zustand (client state, with `localStorage` fallback when Supabase isn't configured)
- lucide-react (icons)

## Design
- Palette: festive jewel colours — royal violet (`#4A0D6B`), rani pink (`#D4145A`) and marigold gold (`#FFC548`) on blush white. All tokens are at the top of `app/globals.css`; add the class `on-dark` to a section to flip them
- Type: Yeseva One (display) + Outfit (body), self-hosted in `app/fonts`
- Motion: everything hangs from or strings onto one beaded chain. `components/HeroPendant.js` (hero necklace), `components/Hang.js` + `lib/sway.js` (anything that swings), `lib/motion.js` (fly-to-bag). All of it respects the visitor's reduced-motion setting
- Hero photo: `HERO_PHOTO` in `app/page.js`. Collection photos: `CATEGORIES` in `lib/seed.js`. Social links: `SOCIALS` in `components/Footer.js`
- Mobile navigation: an app-style bottom tab bar (Home / Shop / Saved / Bag / Account), matching native app conventions on small screens
