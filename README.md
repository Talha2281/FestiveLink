# FestiveLink — Personalized Animated Greeting Card Platform

FestiveLink is a full-stack web application for creating, managing, and delivering personalized animated greeting cards through unique shareable URLs (`/card/:id`). Initially crafted for Christmas greetings across four curated themes, the template registry is modular so new categories (Birthday, Valentine's Day, Wedding, Anniversary, Eid Mubarak, New Year, Thank You) can be added without rewriting the platform.

---

## Architecture Overview

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Motion, Lucide React, Zod
- **Backend**: Hono API (`server/`) on Cloudflare Pages Functions with D1 in production; Node + SQLite (`node:sqlite`) for local development and tests. Auth uses WebCrypto (PBKDF2 password hashing, HMAC-SHA256 tokens), magic-byte image validation, rate limits and Zod validation.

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
   (site on port 3000, API on 8787)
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

## Deployment: Cloudflare Pages + D1 (free)

The whole app (website + API + database + photos) runs on Cloudflare's free plan. There is no separate server to pay for.

1. **Create a free Cloudflare account** at dash.cloudflare.com.
2. **Create the database:** *Storage & Databases → D1 SQL Database → Create* and name it `festivelink`. Tables are created automatically on the first request, so you do not need to run any SQL.
3. **Create the site:** *Workers & Pages → Create → Pages → Connect to Git*, choose this repository, then set:
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable `NODE_VERSION` = `22`
4. **Connect the database:** open the project → *Settings → Bindings → Add → D1 database*. Variable name must be exactly `DB`, database `festivelink`.
5. **Add secrets:** *Settings → Variables and Secrets* (add them as Secrets):
   - `OWNER_ADMIN_EMAIL`: your email (the only email allowed into `/admin`)
   - `ADMIN_PASSCODE`: a long passphrase (16+ characters). This is your admin password.
   - `SESSION_SECRET`: 32+ random characters (`openssl rand -hex 32`)
6. **Redeploy** (*Deployments → Retry deployment*) so the bindings and secrets take effect.
7. **Log in** at `/admin` with `OWNER_ADMIN_EMAIL` and `ADMIN_PASSCODE`.

Every push to `main` redeploys automatically. For a custom domain use *Custom domains* on the Pages project.

### How it fits together
- `functions/[[path]].ts` runs the API for `/api/*` and `/uploads/*` (routes are limited by `public/_routes.json`); everything else is the static React app.
- `server/` holds the API (Hono). The same code runs on Cloudflare D1 in production and on SQLite locally.
- Photos are resized in the browser and stored in the database, so no extra storage service is needed.

### Free-tier limits to know
- Workers free plan: 100,000 requests/day and 10 ms CPU per request. Admin login via `ADMIN_PASSCODE` is cheap; the first-run "claim admin account" form uses password hashing and may exceed the CPU limit, so prefer `ADMIN_PASSCODE`.
- D1 free plan: 5 GB total storage. Photos are about 300 KB each after resizing, so thousands fit.
- Rate limiting is per Cloudflare instance. For stronger protection add a free Cloudflare rate-limiting rule on `/api/*`.

### Self-hosting alternative (Node + SQLite)
`npm run build && NODE_ENV=production npm start` serves the site and API from one process on a machine with a persistent disk. Set `SESSION_SECRET` and `OWNER_ADMIN_EMAIL`.

### Test the live site
Create a card at `/create`, open the `/card/...` link in a private window on desktop and mobile, and confirm the greeting, animation and tap-to-play music work.
