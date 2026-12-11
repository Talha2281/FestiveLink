# FestiveLink — Personalized Animated Greeting Card Platform

FestiveLink is a full-stack web application for creating, managing, and delivering personalized animated greeting cards through unique shareable URLs (`/card/:id`). Initially crafted for Christmas greetings across four curated themes, the template registry is modular so new categories (Birthday, Valentine's Day, Wedding, Anniversary, Eid Mubarak, New Year, Thank You) can be added without rewriting the platform.

---

## Architecture Overview

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Motion, Lucide React, Zod
- **Backend (Dual Mode)**:
  - **Local / Self-Hosted Express + SQLite (`server.ts`)**: Runs out of the box with zero external setup using Node's built-in `node:sqlite`, `scrypt` password hashing, HMAC-SHA256 Bearer tokens, magic-byte file upload validation, and parameterized SQL queries.
  - **Supabase Production Mode (`supabase/migrations/*`)**: Connects directly to Supabase Auth, PostgreSQL with Row Level Security (RLS), `get_public_card_by_slug` RPC, and restricted Storage (`card-photos`) when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are provided.

---

## Project Structure

```text
├── server.ts                          # Express server + Vite dev / production SPA serving
├── server/
│   ├── app.ts                         # Modular API routes, rate limits, upload & Zod validation
│   ├── auth.ts                        # scrypt password hashing, HMAC tokens & auth middleware
│   └── db.ts                          # SQLite schema initialization & seed data
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql     # profiles, themes, packages, orders, cards, payment_records
│       └── 002_rls_and_storage.sql    # RLS policies, public RPC, & 5MB image storage bucket
├── src/
│   ├── animations/FestiveCanvas.tsx   # GPU-accelerated snowfall, twinkling lights & SVG tree/gifts
│   ├── components/                    # Navbar, Footer, AnimatedCardView
│   ├── hooks/                         # useAuth (in-memory session), useReducedMotion
│   ├── pages/                         # LandingPage, GeneratorPage, PublicCardPage, AdminDashboardPage, AdminLoginPage
│   ├── services/                      # supabaseClient.ts, apiClient.ts
│   ├── templates/                     # categories.ts, christmasThemes.ts
│   ├── types/index.ts                 # Shared TypeScript interfaces
│   └── utils/                         # validation.ts (Zod), musicSynthesizer.ts (Web Audio)
├── tests/app.test.ts                  # Automated Vitest security & workflow tests
└── netlify.toml                       # Netlify SPA routing & security headers
```

---

## Local Development Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Create environment file** (optional for local mode):
   ```bash
   cp .env.example .env
   ```
3. **Start the full-stack development server** (port `3000`):
   ```bash
   npm run dev
   ```
4. **Claim your Admin Account**:
   - Visit `/admin`.
   - On first launch (when `ADMIN_PASSCODE` is unset and no admin exists), an inline **Claim Admin Account** form appears to create your administrator email and password.
   - Optionally set `ADMIN_PASSCODE` in `.env` to enforce a server-side shared passcode.

---

## Testing Instructions

Run the automated test suite covering authentication, multi-customer card isolation, editing isolation, expiration/deactivation enforcement, 404 handling, Zod input validation, and binary photo upload validation:

```bash
npm test
```

Type-check and verify the production Vite build:

```bash
npm run lint
npm run build
```

---

## Deployment

FestiveLink has two backends. **Only the Express + SQLite mode is feature complete.** Supabase mode currently covers public card viewing, the packages list and photo upload only. Card creation, bulk generation, the contact form and the whole admin dashboard still call the Express `/api/*` routes, so a static-only host (Netlify, Cloudflare Pages) plus Supabase will **not** support them yet.

### Recommended: run the Express server (works today)

1. Pick a Node 22+ host with a persistent disk (Render, Railway or Fly.io). SQLite data and uploads live in `./data`, so mount a volume there.
2. Build command `npm install && npm run build`, start command `npm start`.
3. Set environment variables: `SESSION_SECRET` (32+ random chars), `OWNER_ADMIN_EMAIL` (your email), `NODE_ENV=production`.
4. Visit `/admin` once to claim the admin account.

### Putting Cloudflare in front (custom domain, CDN, HTTPS)

1. Add your domain to Cloudflare and point a proxied `CNAME` at your Node host.
2. Set SSL/TLS mode to **Full (strict)**.
3. Add a cache rule for `/assets/*` and `/uploads/*`. Do not cache `/api/*`.

### Cloudflare Pages / Workers (not supported yet)

Pages is static only, so it needs the API ported to Supabase (or to Workers + D1 + R2, since `node:sqlite` does not run on Workers). The SQL in `supabase/migrations/` is a starting point for that port.

### Test generated public URLs

Create a card from `/create`, open the `/card/...` link in a private window on desktop and mobile, and confirm the greeting, animation and tap-to-play music work.
