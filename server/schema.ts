import type { Db } from './db-adapter.ts';

// One statement per entry (D1 batch friendly). All statements are idempotent.
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'customer')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS packages (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL CHECK (slug IN ('basic', 'standard', 'premium')),
    name TEXT NOT NULL,
    audience_label TEXT NOT NULL,
    price_usd REAL NOT NULL,
    billing_label TEXT NOT NULL,
    features_json TEXT NOT NULL,
    allows_premium_themes INTEGER NOT NULL DEFAULT 0,
    allows_music INTEGER NOT NULL DEFAULT 0,
    allows_photo_upload INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_reference TEXT UNIQUE NOT NULL,
    marketplace_source TEXT NOT NULL DEFAULT 'fiverr' CHECK (marketplace_source IN ('fiverr', 'upwork', 'direct')),
    customer_name TEXT NOT NULL,
    customer_email TEXT,
    package_slug TEXT NOT NULL REFERENCES packages(slug),
    order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'in_progress', 'completed', 'delivered', 'cancelled')),
    delivery_deadline TEXT,
    notes TEXT NOT NULL DEFAULT '',
    amount_usd REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  // theme_id has no foreign key: themes live in code (src/templates), not in the database.
  `CREATE TABLE IF NOT EXISTS cards (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
    category TEXT NOT NULL DEFAULT 'christmas',
    theme_id TEXT NOT NULL,
    card_title TEXT NOT NULL,
    recipient_name TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    message TEXT NOT NULL,
    background_style TEXT NOT NULL DEFAULT 'velvet-gradient',
    animation_style TEXT NOT NULL DEFAULT 'snowfall',
    music_track TEXT NOT NULL DEFAULT 'silent-night',
    layout_style TEXT,
    font_style TEXT,
    card_3d_style TEXT,
    language TEXT,
    photo_mode TEXT,
    photo_frame TEXT,
    photo_url TEXT,
    secondary_photo_url TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'expired')),
    expires_at TEXT NOT NULL,
    view_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS payment_records (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    provider TEXT NOT NULL DEFAULT 'manual_marketplace',
    external_transaction_id TEXT,
    amount_usd REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending_verification', 'paid', 'refunded')),
    verified_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS contact_inquiries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    occasion TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  // Uploaded photos are stored in the database (base64) so no file system or R2 is needed.
  `CREATE TABLE IF NOT EXISTS uploads (
    id TEXT PRIMARY KEY,
    mime TEXT NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_cards_slug ON cards(slug)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status)`,
  `INSERT OR IGNORE INTO packages (id, slug, name, audience_label, price_usd, billing_label, features_json, allows_premium_themes, allows_music, allows_photo_upload, is_featured, created_at, updated_at) VALUES ('pkg-basic', 'basic', 'Basic', 'For quick personal greetings', 5, 'per personalized card', '["One personalized animated card", "Classic or Winter Wonderland theme", "Recipient name & message customization", "Unique shareable URL (90 days active)"]', 0, 0, 0, 0, datetime('now'), datetime('now'))`,
  `INSERT OR IGNORE INTO packages (id, slug, name, audience_label, price_usd, billing_label, features_json, allows_premium_themes, allows_music, allows_photo_upload, is_featured, created_at, updated_at) VALUES ('pkg-standard', 'standard', 'Standard', 'For memorable family & client gifting', 10, 'per personalized card', '["Everything in Basic", "All 4 themes including Luxury & Cute", "Snowfall & glowing light animations", "Interactive background music toggle"]', 1, 1, 0, 1, datetime('now'), datetime('now'))`,
  `INSERT OR IGNORE INTO packages (id, slug, name, audience_label, price_usd, billing_label, features_json, allows_premium_themes, allows_music, allows_photo_upload, is_featured, created_at, updated_at) VALUES ('pkg-premium', 'premium', 'Premium', 'For bespoke keepsake celebrations', 20, 'per personalized card', '["Everything in Standard", "Optional portrait photo upload frame", "Extended 365-day link availability", "Priority marketplace fulfillment"]', 1, 1, 1, 0, datetime('now'), datetime('now'))`,
];

let ensured = new WeakSet<object>();

/** Creates tables and seeds packages once per database instance (per isolate on Workers). */
export async function ensureSchema(db: Db): Promise<void> {
  if (ensured.has(db)) return;
  await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql).bind()));
  ensured.add(db);
}
