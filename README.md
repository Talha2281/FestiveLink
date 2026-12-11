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

## Supabase + GitHub + Netlify Deployment Guide

### 1. Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Copy your **Project URL** (`VITE_SUPABASE_URL`) and **Anon Public Key** (`VITE_SUPABASE_ANON_KEY`) from **Project Settings -> API**.

### 2. Run SQL Migrations
Open the **SQL Editor** in your Supabase dashboard and execute the migration files in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_storage.sql`

### 3. Create the First Admin Account in Supabase
1. In **Authentication -> Users**, click **Add User** and create your administrator email and password.
2. Copy the created user's UUID and insert their admin profile in the SQL Editor:
   ```sql
   insert into public.profiles (id, email, full_name, role)
   values ('<USER_UUID>', 'your-admin@example.com', 'Talha', 'admin');
   ```

### 4. Connect GitHub
1. Ensure `.env` and `data/` are excluded via `.gitignore` (never commit secrets).
2. Push your repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial FestiveLink release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/festivelink.git
   git push -u origin main
   ```

### 5. Deploy to Netlify
1. Log in to [netlify.com](https://netlify.com) and select **Add new site -> Import an existing project -> GitHub**.
2. Choose your `festivelink` repository. Netlify automatically reads `netlify.toml`:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - SPA redirect rule (`/* -> /index.html` with status `200`) ensures `/card/:id` and `/admin` routes work on direct page load.
3. Under **Site Configuration -> Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Trigger **Deploy site**.

### 6. Configure a Custom Domain
1. In Netlify **Domain Management**, click **Add a domain** and enter your domain (e.g., `festivelink.com`).
2. Point your registrar's DNS `A` record / `CNAME` to Netlify and enable automatic HTTPS via Let's Encrypt.

### 7. Test Generated Public URLs
1. Open `https://yourdomain.com/admin`, sign in with your admin account, and create a customer order.
2. Copy the generated URL (e.g., `https://yourdomain.com/card/abc123xyz`).
3. Open it in a private/incognito browser window (without admin login) on desktop and mobile to confirm the personalized greeting, animations, and tap-to-play music work smoothly.
