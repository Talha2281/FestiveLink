import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ALL_THEMES } from '../src/templates/allThemes.ts';

export function initDatabase(dbFilePath?: string): DatabaseSync {
  const resolvedPath =
    dbFilePath ?? path.resolve(process.cwd(), 'data', 'festivelink.sqlite');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'customer')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS themes (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL DEFAULT 'christmas',
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      is_premium INTEGER NOT NULL DEFAULT 0,
      palette_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS packages (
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
    );

    CREATE TABLE IF NOT EXISTS orders (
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
    );

    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      category TEXT NOT NULL DEFAULT 'christmas',
      theme_id text NOT NULL REFERENCES themes(id),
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
    );

    CREATE TABLE IF NOT EXISTS payment_records (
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
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      occasion TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS team_cards (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      occasion TEXT NOT NULL DEFAULT 'birthday',
      card_title TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      host_name TEXT NOT NULL,
      subtitle_message TEXT NOT NULL DEFAULT '',
      page_count INTEGER NOT NULL DEFAULT 6,
      contributor_key TEXT NOT NULL,
      owner_key_hash TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS team_card_notes (
      id TEXT PRIMARY KEY,
      team_card_id TEXT NOT NULL REFERENCES team_cards(id) ON DELETE CASCADE,
      page_index INTEGER NOT NULL DEFAULT 0,
      note_type TEXT NOT NULL CHECK (note_type IN ('text', 'drawing')),
      author_name TEXT NOT NULL,
      author_session_id TEXT NOT NULL,
      text_content TEXT NOT NULL DEFAULT '',
      drawing_strokes_json TEXT NOT NULL DEFAULT '[]',
      font_family TEXT NOT NULL DEFAULT 'Caveat',
      ink_color TEXT NOT NULL DEFAULT '#1E293B',
      is_metallic INTEGER NOT NULL DEFAULT 0,
      pos_x REAL NOT NULL DEFAULT 0.5,
      pos_y REAL NOT NULL DEFAULT 0.5,
      scale REAL NOT NULL DEFAULT 1.0,
      rotation REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_cards_slug ON cards(slug);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
    CREATE INDEX IF NOT EXISTS idx_team_cards_slug ON team_cards(slug);
    CREATE INDEX IF NOT EXISTS idx_team_notes_card ON team_card_notes(team_card_id, page_index);
  `);

  // Safe migrations for pre-existing local SQLite databases
  const cardColumns = db.prepare('PRAGMA table_info(cards)').all() as Array<{ name: string }>;
  const columnNames = new Set(cardColumns.map((col) => col.name));
  const optionalColumns: Array<[string, string]> = [
    ['layout_style', 'TEXT'],
    ['font_style', 'TEXT'],
    ['card_3d_style', 'TEXT'],
    ['language', 'TEXT'],
    ['photo_mode', 'TEXT'],
    ['photo_frame', 'TEXT'],
    ['secondary_photo_url', 'TEXT'],
  ];
  for (const [col, colType] of optionalColumns) {
    if (!columnNames.has(col)) {
      db.exec(`ALTER TABLE cards ADD COLUMN ${col} ${colType};`);
    }
  }

  seedInitialData(db);
  return db;
}

function seedInitialData(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // Transactional upsert for 300+ themes across Christmas, Birthday, Wedding, Anniversary, Valentine's, and Eid Mubarak
  const upsertTheme = db.prepare(`
    INSERT INTO themes (id, slug, category, name, subtitle, description, is_premium, palette_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      category = excluded.category,
      name = excluded.name,
      subtitle = excluded.subtitle,
      description = excluded.description,
      is_premium = excluded.is_premium,
      palette_json = excluded.palette_json,
      updated_at = excluded.updated_at
  `);

  db.exec('BEGIN');
  try {
    for (const theme of ALL_THEMES) {
      upsertTheme.run(
        theme.id,
        theme.slug,
        theme.category,
        theme.name,
        theme.subtitle,
        theme.description,
        theme.isPremium ? 1 : 0,
        JSON.stringify(theme.palette),
        now,
        now
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  // Seed 3 configurable pricing packages
  const pkgCount = db.prepare('SELECT COUNT(*) as count FROM packages').get() as { count: number };
  if (pkgCount.count === 0) {
    const insertPkg = db.prepare(`
      INSERT INTO packages (id, slug, name, audience_label, price_usd, billing_label, features_json, allows_premium_themes, allows_music, allows_photo_upload, is_featured, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPkg.run(
      'pkg-basic',
      'basic',
      'Basic',
      'For quick personal greetings',
      5,
      'per personalized card',
      JSON.stringify([
        'One personalized animated card',
        'Classic or Winter Wonderland theme',
        'Recipient name & message customization',
        'Unique shareable URL (90 days active)',
      ]),
      0,
      0,
      0,
      0,
      now,
      now
    );

    insertPkg.run(
      'pkg-standard',
      'standard',
      'Standard',
      'For memorable family & client gifting',
      10,
      'per personalized card',
      JSON.stringify([
        'Everything in Basic',
        'All 4 themes including Luxury & Cute',
        'Snowfall & glowing light animations',
        'Interactive background music toggle',
      ]),
      1,
      1,
      0,
      1,
      now,
      now
    );

    insertPkg.run(
      'pkg-premium',
      'premium',
      'Premium',
      'For bespoke keepsake celebrations',
      20,
      'per personalized card',
      JSON.stringify([
        'Everything in Standard',
        'Optional portrait photo upload frame',
        'Extended 365-day link availability',
        'Priority marketplace fulfillment',
      ]),
      1,
      1,
      1,
      0,
      now,
      now
    );
  }

  // Seed sample showcase orders & cards only if cards table is completely empty
  const cardCount = db.prepare('SELECT COUNT(*) as count FROM cards').get() as { count: number };
  if (cardCount.count === 0) {
    const ninetyDays = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    const oneYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

    const insertOrder = db.prepare(`
      INSERT INTO orders (id, order_reference, marketplace_source, customer_name, customer_email, package_slug, order_status, delivery_deadline, notes, amount_usd, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertPayment = db.prepare(`
      INSERT INTO payment_records (id, order_id, provider, external_transaction_id, amount_usd, currency, payment_status, verified_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?)
    `);

    const insertCard = db.prepare(`
      INSERT INTO cards (id, slug, order_id, category, theme_id, card_title, recipient_name, sender_name, message, background_style, animation_style, music_track, photo_url, status, expires_at, view_count, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertOrder.run(
      'ord-demo-1',
      'FIV-849201',
      'fiverr',
      'Talha K.',
      null,
      'standard',
      'delivered',
      '2026-12-22',
      'Requested warm traditional Christmas greeting for Emma.',
      10,
      now,
      now
    );
    insertPayment.run('pay-demo-1', 'ord-demo-1', 'manual_marketplace', 'FIV-849201', 10, 'paid', now, now, now);
    insertCard.run(
      'card-demo-1',
      'emma-winter-wish',
      'ord-demo-1',
      'christmas',
      'classic-christmas',
      'Season’s Greetings',
      'Emma',
      'Talha',
      'May your Christmas be filled with happiness, love, and beautiful memories that linger long after the snow settles.',
      'velvet-gradient',
      'snowfall',
      'silent-night',
      null,
      'active',
      ninetyDays,
      14,
      now,
      now
    );

    insertOrder.run(
      'ord-demo-2',
      'UPW-331940',
      'upwork',
      'Clara Vance',
      null,
      'premium',
      'completed',
      '2026-12-23',
      'Executive client holiday card in Luxury black & gold theme.',
      20,
      now,
      now
    );
    insertPayment.run('pay-demo-2', 'ord-demo-2', 'manual_marketplace', 'UPW-331940', 20, 'paid', now, now, now);
    insertCard.run(
      'card-demo-2',
      'vance-gold-eve',
      'ord-demo-2',
      'christmas',
      'luxury-christmas',
      'Warmest Holiday Wishes',
      'Daniel & Hannah',
      'Clara Vance',
      'Thank you for an unforgettable year together. Wishing your home warmth, peace, and radiant celebration this holiday season.',
      'candlelit-bokeh',
      'twinkle-lights',
      'winter-waltz',
      null,
      'active',
      oneYear,
      8,
      now,
      now
    );
  }

  // Seed one interactive Demo Signable 3D Team Card if team_cards is empty
  const teamCount = db.prepare('SELECT COUNT(*) as count FROM team_cards').get() as { count: number };
  if (teamCount.count === 0) {
    const demoCardId = 'team-card-demo-birthday';
    db.prepare(`
      INSERT INTO team_cards (
        id, slug, occasion, card_title, recipient_name, host_name, subtitle_message,
        page_count, contributor_key, owner_key_hash, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 6, ?, ?, 1, ?, ?)
    `).run(
      demoCardId,
      'demo-team-birthday',
      'birthday',
      'Happy Birthday, Sarah!',
      'Sarah Chen',
      'Design & Product Team',
      'Flip through our team pages, hover any note to see who wrote it, or click Sign the card to add your own wish.',
      'demo-team-open-key',
      'demo-owner-locked',
      now,
      now
    );

    const insertNote = db.prepare(`
      INSERT INTO team_card_notes (
        id, team_card_id, page_index, note_type, author_name, author_session_id,
        text_content, drawing_strokes_json, font_family, ink_color, is_metallic,
        pos_x, pos_y, scale, rotation, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertNote.run(
      'demo-note-1',
      demoCardId,
      0,
      'text',
      'Maya Patel',
      'seed-maya',
      'Happy Birthday Sarah! Thank you for bringing clarity, warmth, and endless kindness to every sprint.',
      '[]',
      'Caveat',
      '#1E3A8A',
      0,
      0.5,
      0.34,
      1.05,
      -4,
      now,
      now
    );

    insertNote.run(
      'demo-note-2',
      demoCardId,
      0,
      'text',
      'David Kim',
      'seed-david',
      'Wishing you an unforgettable year ahead — cheers to more launch celebrations!',
      '[]',
      'Dancing Script',
      '#D4AF37',
      1,
      0.52,
      0.72,
      1.0,
      3,
      now,
      now
    );

    insertNote.run(
      'demo-note-3',
      demoCardId,
      1,
      'text',
      'Elena Rostova',
      'seed-elena',
      'So grateful to build alongside you every day. Have the sweetest celebration!',
      '[]',
      'Satisfy',
      '#9F1239',
      0,
      0.48,
      0.38,
      0.98,
      2,
      now,
      now
    );

    // Sample drawn star doodle on page 1
    insertNote.run(
      'demo-note-4',
      demoCardId,
      1,
      'drawing',
      'Liam Brooks',
      'seed-liam',
      '',
      JSON.stringify([
        {
          points: [
            [0.5, 0.14],
            [0.6, 0.42],
            [0.88, 0.42],
            [0.65, 0.6],
            [0.74, 0.86],
            [0.5, 0.7],
            [0.26, 0.86],
            [0.35, 0.6],
            [0.12, 0.42],
            [0.4, 0.42],
            [0.5, 0.14],
          ],
          width: 4.5,
        },
      ]),
      'Caveat',
      '#D4AF37',
      1,
      0.52,
      0.74,
      0.92,
      -6,
      now,
      now
    );

    insertNote.run(
      'demo-note-5',
      demoCardId,
      2,
      'text',
      'Amina Tariq',
      'seed-amina',
      'Here is to another bright chapter — happy birthday from the whole engineering crew!',
      '[]',
      'Patrick Hand',
      '#14532D',
      0,
      0.5,
      0.46,
      1.0,
      -2,
      now,
      now
    );
  }
}
