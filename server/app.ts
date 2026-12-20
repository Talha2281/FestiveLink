import {
  adminLoginSchema,
  bulkCardsSchema,
  cardCustomizationSchema,
  contactFormSchema,
  createOrderSchema,
  packageUpdateSchema,
} from '../src/utils/validation.ts';
import { createAuth, type AuthConfig } from './auth.ts';
import type { BoundStatement, Db } from './db-adapter.ts';
import { ensureSchema } from './schema.ts';
import { createRouter, type Handler } from './router.ts';
import { ALL_THEMES } from '../src/templates/allThemes.ts';
import { getThemeById } from '../src/templates/allThemes.ts';

function generateSecureSlug(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function detectImageExtension(buffer: Uint8Array): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { ext: '.png', mime: 'image/png' };
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...buffer.subarray(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

// D1 rows are limited to ~2 MB, so uploads are stored compressed (the browser resizes before upload).
const MAX_STORED_IMAGE_BYTES = 1_200_000;

export interface CreateAppOptions {
  db: Db;
  auth: AuthConfig;
  disableRateLimit?: boolean;
}

export function createApp(options: CreateAppOptions) {
  const db = options.db;
  const auth = createAuth(options.auth);
  const {
    hasAdminAccount,
    hashPassword,
    isOwnerEmail,
    isPasscodeEnvConfigured,
    issueSessionToken,
    requireAdminMiddleware,
    verifyPasscodeEnv,
    verifyPassword,
  } = auth;

  const router = createRouter();
  const app = router;
  const hono = router.hono;

  // Create tables + seed packages once per isolate/process, before any route runs.
  let schemaReady: Promise<void> | null = null;
  hono.use('*', async (c, next) => {
    await (schemaReady ??= ensureSchema(db).catch((err) => {
      schemaReady = null;
      throw err;
    }));
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    await next();
  });

  // Photos are stored in the database (no file system on Workers).
  hono.get('/uploads/:name', async (c) => {
    const id = c.req.param('name').replace(/\.(jpg|png|webp)$/, '');
    if (!/^[0-9a-f-]{36}$/.test(id)) return c.json({ error: 'Not found' }, 404);
    const row = await await db
      .prepare('SELECT mime, data_base64 FROM uploads WHERE id = ?')
      .get<{ mime: string; data_base64: string }>(id);
    if (!row) return c.json({ error: 'Not found' }, 404);
    const bin = atob(row.data_base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Response(bytes, {
      headers: {
        'Content-Type': row.mime,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  });

  // Simple in-memory rate limiter (per isolate). Add a Cloudflare rate-limiting rule for stronger protection.
  const rateHits = new Map<string, { count: number; resetAt: number }>();
  const rateLimit = (maxRequests: number, windowMs: number): Handler => {
    return (req, res, next) => {
      if (options.disableRateLimit) {
        next();
        return;
      }
      const key = `${req.ip || 'unknown'}:${req.path}`;
      const now = Date.now();
      if (rateHits.size > 5000) {
        for (const [k, v] of rateHits) if (now > v.resetAt) rateHits.delete(k);
      }
      const entry = rateHits.get(key);
      if (!entry || now > entry.resetAt) {
        rateHits.set(key, { count: 1, resetAt: now + windowMs });
        next();
        return;
      }
      if (entry.count >= maxRequests) {
        res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
        return;
      }
      entry.count += 1;
      next();
    };
  };

  // Health & Config
  app.get('/api/health', async (_req, res) => {
    res.json({ status: 'ok', mode: 'local-sqlite' });
  });

  app.get('/api/config', async (_req, res) => {
    res.json({
      mode: 'local',
      hasAdmin: await hasAdminAccount(db),
      passcodeOverrideActive: isPasscodeEnvConfigured(),
    });
  });

  // First-run Owner Admin Setup (strictly locked to OWNER_ADMIN_EMAIL & locks after first claim)
  app.post('/api/auth/setup', rateLimit(10, 60_000), async (req, res) => {
    if (isPasscodeEnvConfigured()) {
      res.status(403).json({
        error: 'Admin setup is disabled because ADMIN_PASSCODE is configured on the server.',
      });
      return;
    }
    if (await hasAdminAccount(db)) {
      res.status(409).json({ error: 'An administrator account has already been claimed.' });
      return;
    }

    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    if (!isOwnerEmail(email)) {
      res.status(403).json({
        error: 'Access restricted strictly to the platform owner.',
      });
      return;
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const fullName = parsed.data.fullName || 'Administrator';
    const passwordHash = await hashPassword(parsed.data.password);

    await db.prepare(`
      INSERT INTO profiles (id, email, full_name, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'admin', ?, ?)
    `).run(id, email, fullName, passwordHash, now, now);

    const token = await issueSessionToken({ id, email, fullName, role: 'admin' });
    res.status(201).json({
      token,
      user: { id, email, fullName, role: 'admin' },
    });
  });

  // Owner-Only Admin Login
  app.post('/api/auth/login', rateLimit(15, 60_000), async (req, res) => {
    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const password = parsed.data.password;

    if (!isOwnerEmail(email)) {
      res.status(403).json({ error: 'Access restricted strictly to the platform owner.' });
      return;
    }

    // If ADMIN_PASSCODE env var is configured, it takes precedence over stored hash
    if (isPasscodeEnvConfigured()) {
      if (!verifyPasscodeEnv(password)) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }
      const existing = await db
        .prepare('SELECT id, email, full_name FROM profiles WHERE email = ?')
        .get(email) as { id: string; email: string; full_name: string } | undefined;

      const id = existing?.id || 'env-admin';
      const fullName = existing?.full_name || 'Administrator';
      const token = await issueSessionToken({ id, email, fullName, role: 'admin' });
      res.json({ token, user: { id, email, fullName, role: 'admin' } });
      return;
    }

    const profile = await db
      .prepare("SELECT id, email, full_name, password_hash, role FROM profiles WHERE email = ? AND role = 'admin'")
      .get(email) as
      | { id: string; email: string; full_name: string; password_hash: string; role: 'admin' }
      | undefined;

    if (!profile || !(await verifyPassword(password, profile.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = await issueSessionToken({
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: 'admin',
    });

    res.json({
      token,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: 'admin',
      },
    });
  });

  app.get('/api/auth/me', requireAdminMiddleware(), (req, res) => {
    res.json({
      user: {
        id: req.adminUser!.sub,
        email: req.adminUser!.email,
        fullName: req.adminUser!.fullName,
        role: req.adminUser!.role,
      },
    });
  });

  // Public Packages & Themes
  app.get('/api/packages', async (_req, res) => {
    const rows = await db
      .prepare('SELECT * FROM packages ORDER BY price_usd ASC')
      .all() as Array<Record<string, unknown>>;

    res.json({
      packages: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        audienceLabel: row.audience_label,
        priceUsd: Number(row.price_usd),
        billingLabel: row.billing_label,
        features: JSON.parse(String(row.features_json || '[]')),
        allowsPremiumThemes: Boolean(row.allows_premium_themes),
        allowsMusic: Boolean(row.allows_music),
        allowsPhotoUpload: Boolean(row.allows_photo_upload),
        isFeatured: Boolean(row.is_featured),
      })),
    });
  });

  app.get('/api/themes', async (_req, res) => {
    res.json({
      themes: ALL_THEMES.map((theme) => ({
        id: theme.id,
        slug: theme.slug,
        category: theme.category,
        name: theme.name,
        subtitle: theme.subtitle,
        description: theme.description,
        isPremium: Boolean(theme.isPremium),
        palette: theme.palette,
      })),
    });
  });

  // Public Card Retrieval by unique slug — exposes ONLY safe public card fields
  app.get('/api/cards/public/:slug', async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(slug)) {
      res.status(404).json({ error: 'Card not found', code: 'NOT_FOUND' });
      return;
    }

    const card = await db
      .prepare(
        `SELECT slug, category, theme_id, card_title, recipient_name, sender_name, message,
                background_style, animation_style, music_track, layout_style, font_style,
                card_3d_style, language, photo_mode, photo_frame,
                photo_url, secondary_photo_url, status, expires_at, created_at
         FROM cards
         WHERE slug = ?`
      )
      .get(slug) as
      | {
          slug: string;
          category: string;
          theme_id: string;
          card_title: string;
          recipient_name: string;
          sender_name: string;
          message: string;
          background_style: string;
          animation_style: string;
          music_track: string;
          layout_style: string | null;
          font_style: string | null;
          card_3d_style: string | null;
          language: string | null;
          photo_mode: string | null;
          photo_frame: string | null;
          photo_url: string | null;
          secondary_photo_url: string | null;
          status: string;
          expires_at: string;
          created_at: string;
        }
      | undefined;

    if (!card) {
      res.status(404).json({ error: 'Greeting card not found', code: 'NOT_FOUND' });
      return;
    }

    const isExpired = card.status === 'expired' || new Date(card.expires_at).getTime() <= Date.now();
    if (isExpired) {
      res.status(410).json({ error: 'This greeting card has expired', code: 'EXPIRED' });
      return;
    }

    if (card.status !== 'active') {
      res.status(410).json({ error: 'This greeting card is currently inactive', code: 'INACTIVE' });
      return;
    }

    await db.prepare('UPDATE cards SET view_count = view_count + 1 WHERE slug = ?').run(slug);

    const themeDefaults = getThemeById(card.theme_id);

    res.json({
      card: {
        slug: card.slug,
        category: card.category,
        themeId: card.theme_id,
        cardTitle: card.card_title,
        recipientName: card.recipient_name,
        senderName: card.sender_name,
        message: card.message,
        backgroundStyle: card.background_style,
        animationStyle: card.animation_style,
        musicTrack: card.music_track,
        layoutStyle: card.layout_style || themeDefaults.defaultLayout,
        fontStyle: card.font_style || themeDefaults.defaultFont,
        card3DStyle: card.card_3d_style || themeDefaults.default3DStyle || 'floating-3d',
        language: card.language || themeDefaults.language || 'en',
        photoMode: card.photo_mode || 'single',
        photoFrame: card.photo_frame || 'classic-mat',
        photoUrl: card.photo_url,
        secondaryPhotoUrl: card.secondary_photo_url,
        expiresAt: card.expires_at,
        createdAt: card.created_at,
      },
    });
  });

  // Public Card Generator creation endpoint (rate-limited + validated)
  app.post('/api/cards/public', rateLimit(20, 60_000), async (req, res) => {
    const parsed = cardCustomizationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid card data' });
      return;
    }

    const data = parsed.data;
    const themeExists = ALL_THEMES.find((t) => t.id === data.themeId);
    if (!themeExists) {
      res.status(400).json({ error: 'Selected theme does not exist' });
      return;
    }

    const themeDefaults = getThemeById(data.themeId);
    const resolvedLayout = data.layoutStyle ?? themeDefaults.defaultLayout;
    const resolvedFont = data.fontStyle ?? themeDefaults.defaultFont;
    const resolved3D = data.card3DStyle ?? themeDefaults.default3DStyle ?? 'floating-3d';
    const resolvedLang = data.language ?? (resolvedFont === 'urdu-nastaliq' ? 'ur' : themeDefaults.language ?? 'en');
    const resolvedPhotoMode = data.photoMode ?? 'single';
    const resolvedPhotoFrame = data.photoFrame ?? 'classic-mat';

    const now = new Date().toISOString();
    const expiresAt = new Date(
      Date.now() + data.expirationDays * 24 * 60 * 60 * 1000
    ).toISOString();
    const id = crypto.randomUUID();
    const slug = generateSecureSlug();

    await db.prepare(`
      INSERT INTO cards (
        id, slug, order_id, category, theme_id, card_title, recipient_name, sender_name,
        message, background_style, animation_style, music_track, layout_style, font_style,
        card_3d_style, language, photo_mode, photo_frame, photo_url, secondary_photo_url,
        status, expires_at, view_count, created_at, updated_at
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?)
    `).run(
      id,
      slug,
      data.category,
      data.themeId,
      data.cardTitle,
      data.recipientName,
      data.senderName,
      data.message,
      data.backgroundStyle,
      data.animationStyle,
      data.musicTrack,
      resolvedLayout,
      resolvedFont,
      resolved3D,
      resolvedLang,
      resolvedPhotoMode,
      resolvedPhotoFrame,
      data.photoUrl ?? null,
      data.secondaryPhotoUrl ?? null,
      expiresAt,
      now,
      now
    );

    res.status(201).json({
      card: {
        slug,
        category: data.category,
        themeId: data.themeId,
        cardTitle: data.cardTitle,
        recipientName: data.recipientName,
        senderName: data.senderName,
        message: data.message,
        backgroundStyle: data.backgroundStyle,
        animationStyle: data.animationStyle,
        musicTrack: data.musicTrack,
        layoutStyle: resolvedLayout,
        fontStyle: resolvedFont,
        card3DStyle: resolved3D,
        language: resolvedLang,
        photoMode: resolvedPhotoMode,
        photoFrame: resolvedPhotoFrame,
        photoUrl: data.photoUrl ?? null,
        secondaryPhotoUrl: data.secondaryPhotoUrl ?? null,
        expiresAt,
        createdAt: now,
      },
      sharePath: `/card/${slug}`,
    });
  });

  // Bulk Public Card Generator endpoint (primarily for Wedding Guest Invitations)
  app.post('/api/cards/public/bulk', rateLimit(10, 60_000), async (req, res) => {
    const parsed = bulkCardsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid bulk card data' });
      return;
    }

    const data = parsed.data;
    const themeExists = ALL_THEMES.find((t) => t.id === data.themeId);
    if (!themeExists) {
      res.status(400).json({ error: 'Selected theme does not exist' });
      return;
    }

    const themeDefaults = getThemeById(data.themeId);
    const resolvedLayout = data.layoutStyle ?? themeDefaults.defaultLayout;
    const resolvedFont = data.fontStyle ?? themeDefaults.defaultFont;
    const resolved3D = data.card3DStyle ?? themeDefaults.default3DStyle ?? 'floating-3d';
    const resolvedLang = data.language ?? (resolvedFont === 'urdu-nastaliq' ? 'ur' : themeDefaults.language ?? 'en');
    const resolvedPhotoMode = data.photoMode ?? 'single';
    const resolvedPhotoFrame = data.photoFrame ?? 'classic-mat';

    const now = new Date().toISOString();
    const expiresAt = new Date(
      Date.now() + data.expirationDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO cards (
        id, slug, order_id, category, theme_id, card_title, recipient_name, sender_name,
        message, background_style, animation_style, music_track, layout_style, font_style,
        card_3d_style, language, photo_mode, photo_frame, photo_url, secondary_photo_url,
        status, expires_at, view_count, created_at, updated_at
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?)
    `);

    const generated: Array<{
      recipientName: string;
      slug: string;
      sharePath: string;
      card: Record<string, unknown>;
    }> = [];

    const statements: BoundStatement[] = [];
    {
      for (const recipientName of data.recipients) {
        const id = crypto.randomUUID();
        const slug = generateSecureSlug();

        statements.push(insertStmt.bind(
          id,
          slug,
          data.category,
          data.themeId,
          data.cardTitle,
          recipientName,
          data.senderName,
          data.message,
          data.backgroundStyle,
          data.animationStyle,
          data.musicTrack,
          resolvedLayout,
          resolvedFont,
          resolved3D,
          resolvedLang,
          resolvedPhotoMode,
          resolvedPhotoFrame,
          data.photoUrl ?? null,
          data.secondaryPhotoUrl ?? null,
          expiresAt,
          now,
          now
        ));

        generated.push({
          recipientName,
          slug,
          sharePath: `/card/${slug}`,
          card: {
            slug,
            category: data.category,
            themeId: data.themeId,
            cardTitle: data.cardTitle,
            recipientName,
            senderName: data.senderName,
            message: data.message,
            backgroundStyle: data.backgroundStyle,
            animationStyle: data.animationStyle,
            musicTrack: data.musicTrack,
            layoutStyle: resolvedLayout,
            fontStyle: resolvedFont,
            card3DStyle: resolved3D,
            language: resolvedLang,
            photoMode: resolvedPhotoMode,
            photoFrame: resolvedPhotoFrame,
            photoUrl: data.photoUrl ?? null,
            secondaryPhotoUrl: data.secondaryPhotoUrl ?? null,
            expiresAt,
            createdAt: now,
          },
        });
      }
    }
    await db.batch(statements);

    res.status(201).json({ cards: generated });
  });

  // Safe Photo Upload endpoint (validates actual binary magic bytes + size <= 5MB + path confinement)
  app.post('/api/uploads', rateLimit(20, 60_000), async (req, res) => {
    const { dataUrl, mimeType } = req.body as { dataUrl?: unknown; mimeType?: unknown };
    if (typeof dataUrl !== 'string' || typeof mimeType !== 'string') {
      res.status(400).json({ error: 'Invalid upload payload' });
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are allowed.' });
      return;
    }

    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Malformed base64 image data.' });
      return;
    }

    const bin = atob(match[2]);
    const buffer = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buffer[i] = bin.charCodeAt(i);
    if (buffer.length === 0 || buffer.length > MAX_STORED_IMAGE_BYTES) {
      res.status(400).json({ error: 'Image is too large. Please choose a smaller photo (max ~1.2 MB after resizing).' });
      return;
    }

    const detected = detectImageExtension(buffer);
    if (!detected || detected.mime !== mimeType) {
      res.status(400).json({ error: 'File contents do not match a valid JPEG, PNG, or WebP image.' });
      return;
    }

    const id = crypto.randomUUID();
    await db
      .prepare('INSERT INTO uploads (id, mime, data_base64, created_at) VALUES (?, ?, ?, ?)')
      .run(id, detected.mime, match[2], new Date().toISOString());
    res.status(201).json({ photoUrl: `/uploads/${id}${detected.ext}` });
  });

  // Public Contact Form
  app.post('/api/contact', rateLimit(10, 60_000), async (req, res) => {
    const parsed = contactFormSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.prepare(`
      INSERT INTO contact_inquiries (id, name, email, occasion, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, parsed.data.name, parsed.data.email, parsed.data.occasion, parsed.data.message, now);

    res.status(201).json({ id, message: 'Thank you! Your inquiry has been received.' });
  });

  // ========================
  // PROTECTED ADMIN ROUTES
  // ========================
  const requireAdmin = requireAdminMiddleware();

  app.get('/api/admin/dashboard', requireAdmin, async (_req, res) => {
    const nowMs = Date.now();

    const ordersRows = await db
      .prepare(
        `SELECT
          o.*,
          c.id as card_id,
          c.slug as card_slug,
          c.category as card_category,
          c.theme_id as card_theme_id,
          c.card_title as card_title,
          c.recipient_name as card_recipient_name,
          c.sender_name as card_sender_name,
          c.message as card_message,
          c.background_style as card_background_style,
          c.animation_style as card_animation_style,
          c.music_track as card_music_track,
          c.layout_style as card_layout_style,
          c.font_style as card_font_style,
          c.card_3d_style as card_3d_style,
          c.language as card_language,
          c.photo_mode as card_photo_mode,
          c.photo_frame as card_photo_frame,
          c.photo_url as card_photo_url,
          c.secondary_photo_url as card_secondary_photo_url,
          c.status as card_status,
          c.expires_at as card_expires_at,
          p.payment_status as payment_status
         FROM orders o
         LEFT JOIN cards c ON c.order_id = o.id
         LEFT JOIN payment_records p ON p.order_id = o.id
         ORDER BY o.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const cardsRows = await db
      .prepare('SELECT * FROM cards ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;

    const inquiriesRows = await db
      .prepare('SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 50')
      .all() as Array<Record<string, unknown>>;

    const mappedCards = cardsRows.map((c) => {
      const expiredByDate = new Date(String(c.expires_at)).getTime() <= nowMs;
      const effectiveStatus =
        c.status === 'active' && expiredByDate ? 'expired' : (String(c.status) as 'active' | 'inactive' | 'expired');
      const themeDefaults = getThemeById(String(c.theme_id));
      return {
        id: String(c.id),
        slug: String(c.slug),
        orderId: c.order_id ? String(c.order_id) : null,
        category: String(c.category),
        themeId: String(c.theme_id),
        cardTitle: String(c.card_title),
        recipientName: String(c.recipient_name),
        senderName: String(c.sender_name),
        message: String(c.message),
        backgroundStyle: String(c.background_style),
        animationStyle: String(c.animation_style),
        musicTrack: String(c.music_track),
        layoutStyle: c.layout_style ? String(c.layout_style) : themeDefaults.defaultLayout,
        fontStyle: c.font_style ? String(c.font_style) : themeDefaults.defaultFont,
        card3DStyle: c.card_3d_style ? String(c.card_3d_style) : themeDefaults.default3DStyle || 'floating-3d',
        language: c.language ? String(c.language) : themeDefaults.language || 'en',
        photoMode: c.photo_mode ? String(c.photo_mode) : 'single',
        photoFrame: c.photo_frame ? String(c.photo_frame) : 'classic-mat',
        photoUrl: c.photo_url ? String(c.photo_url) : null,
        secondaryPhotoUrl: c.secondary_photo_url ? String(c.secondary_photo_url) : null,
        status: effectiveStatus,
        expiresAt: String(c.expires_at),
        viewCount: Number(c.view_count),
        createdAt: String(c.created_at),
        updatedAt: String(c.updated_at),
      };
    });

    const mappedOrders = ordersRows.map((o) => {
      const exp = o.card_expires_at ? String(o.card_expires_at) : null;
      const rawCardStatus = o.card_status ? String(o.card_status) : null;
      const effectiveCardStatus =
        rawCardStatus === 'active' && exp && new Date(exp).getTime() <= nowMs
          ? 'expired'
          : rawCardStatus;

      return {
        id: String(o.id),
        orderReference: String(o.order_reference),
        marketplaceSource: String(o.marketplace_source),
        customerName: String(o.customer_name),
        customerEmail: o.customer_email ? String(o.customer_email) : null,
        recipientName: String(o.card_recipient_name || ''),
        senderName: String(o.card_sender_name || ''),
        message: String(o.card_message || ''),
        cardTitle: String(o.card_title || 'Season’s Greetings'),
        category: String(o.card_category || 'christmas'),
        packageSlug: String(o.package_slug),
        themeId: String(o.card_theme_id || 'classic-christmas'),
        backgroundStyle: String(o.card_background_style || 'velvet-gradient'),
        animationStyle: String(o.card_animation_style || 'snowfall'),
        musicTrack: String(o.card_music_track || 'silent-night'),
        layoutStyle: o.card_layout_style ? String(o.card_layout_style) : undefined,
        fontStyle: o.card_font_style ? String(o.card_font_style) : undefined,
        card3DStyle: o.card_3d_style ? String(o.card_3d_style) : undefined,
        language: o.card_language ? String(o.card_language) : undefined,
        photoMode: o.card_photo_mode ? String(o.card_photo_mode) : undefined,
        photoFrame: o.card_photo_frame ? String(o.card_photo_frame) : undefined,
        photoUrl: o.card_photo_url ? String(o.card_photo_url) : null,
        secondaryPhotoUrl: o.card_secondary_photo_url ? String(o.card_secondary_photo_url) : null,
        deliveryDeadline: o.delivery_deadline ? String(o.delivery_deadline) : null,
        notes: String(o.notes || ''),
        orderStatus: String(o.order_status),
        paymentStatus: String(o.payment_status || 'unpaid'),
        amountUsd: Number(o.amount_usd),
        cardId: o.card_id ? String(o.card_id) : null,
        cardSlug: o.card_slug ? String(o.card_slug) : null,
        cardStatus: effectiveCardStatus,
        cardExpiresAt: exp,
        createdAt: String(o.created_at),
        updatedAt: String(o.updated_at),
      };
    });

    const stats = {
      totalOrders: mappedOrders.length,
      totalCards: mappedCards.length,
      activeCards: mappedCards.filter((c) => c.status === 'active').length,
      expiredCards: mappedCards.filter((c) => c.status === 'expired').length,
      pendingOrders: mappedOrders.filter((o) => o.orderStatus === 'pending' || o.orderStatus === 'in_progress').length,
      completedOrders: mappedOrders.filter((o) => o.orderStatus === 'completed' || o.orderStatus === 'delivered').length,
    };

    res.json({
      stats,
      orders: mappedOrders,
      cards: mappedCards,
      inquiries: inquiriesRows.map((i) => ({
        id: String(i.id),
        name: String(i.name),
        email: String(i.email),
        occasion: String(i.occasion),
        message: String(i.message),
        createdAt: String(i.created_at),
      })),
    });
  });

  // Create manual order + auto-generate unique personalized card
  app.post('/api/admin/orders', requireAdmin, async (req, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order input' });
      return;
    }

    const data = parsed.data;
    const pkg = await db
      .prepare('SELECT price_usd FROM packages WHERE slug = ?')
      .get(data.packageSlug) as { price_usd: number } | undefined;
    if (!pkg) {
      res.status(400).json({ error: 'Invalid package selected' });
      return;
    }

    const themeExists = ALL_THEMES.find((t) => t.id === data.themeId);
    if (!themeExists) {
      res.status(400).json({ error: 'Selected theme does not exist' });
      return;
    }

    const duplicateRef = await db
      .prepare('SELECT id FROM orders WHERE order_reference = ?')
      .get(data.orderReference);
    if (duplicateRef) {
      res.status(409).json({ error: 'An order with this reference already exists' });
      return;
    }

    const now = new Date().toISOString();
    const orderId = crypto.randomUUID();
    const cardId = crypto.randomUUID();
    const paymentId = crypto.randomUUID();
    const slug = generateSecureSlug();
    const expiresAt = new Date(
      Date.now() + data.expirationDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const themeDefaults = getThemeById(data.themeId);
    const resolvedLayout = data.layoutStyle ?? themeDefaults.defaultLayout;
    const resolvedFont = data.fontStyle ?? themeDefaults.defaultFont;
    const resolved3D = data.card3DStyle ?? themeDefaults.default3DStyle ?? 'floating-3d';
    const resolvedLang = data.language ?? (resolvedFont === 'urdu-nastaliq' ? 'ur' : themeDefaults.language ?? 'en');
    const resolvedPhotoMode = data.photoMode ?? 'single';
    const resolvedPhotoFrame = data.photoFrame ?? 'classic-mat';

    await db.batch([
      db.prepare(`
        INSERT INTO orders (id, order_reference, marketplace_source, customer_name, customer_email, package_slug, order_status, delivery_deadline, notes, amount_usd, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        orderId,
        data.orderReference,
        data.marketplaceSource,
        data.customerName,
        data.customerEmail || null,
        data.packageSlug,
        data.orderStatus,
        data.deliveryDeadline || null,
        data.notes,
        pkg.price_usd,
        now,
        now
      ),

      db.prepare(`
        INSERT INTO payment_records (id, order_id, provider, external_transaction_id, amount_usd, currency, payment_status, verified_at, created_at, updated_at)
        VALUES (?, ?, 'manual_marketplace', ?, ?, 'USD', ?, ?, ?, ?)
      `).bind(
        paymentId,
        orderId,
        data.orderReference,
        pkg.price_usd,
        data.paymentStatus,
        data.paymentStatus === 'paid' ? now : null,
        now,
        now
      ),

      db.prepare(`
        INSERT INTO cards (id, slug, order_id, category, theme_id, card_title, recipient_name, sender_name, message, background_style, animation_style, music_track, layout_style, font_style, card_3d_style, language, photo_mode, photo_frame, photo_url, secondary_photo_url, status, expires_at, view_count, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?)
      `).bind(
        cardId,
        slug,
        orderId,
        data.category,
        data.themeId,
        data.cardTitle,
        data.recipientName,
        data.senderName,
        data.message,
        data.backgroundStyle,
        data.animationStyle,
        data.musicTrack,
        resolvedLayout,
        resolvedFont,
        resolved3D,
        resolvedLang,
        resolvedPhotoMode,
        resolvedPhotoFrame,
        data.photoUrl ?? null,
        data.secondaryPhotoUrl ?? null,
        expiresAt,
        now,
        now
      )
    ]);

    res.status(201).json({
      orderId,
      cardId,
      cardSlug: slug,
      sharePath: `/card/${slug}`,
    });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    const existing = await db.prepare('SELECT id FROM orders WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const { orderStatus, paymentStatus, notes, deliveryDeadline } = req.body as {
      orderStatus?: string;
      paymentStatus?: string;
      notes?: string;
      deliveryDeadline?: string | null;
    };

    const now = new Date().toISOString();

    if (orderStatus && ['pending', 'in_progress', 'completed', 'delivered', 'cancelled'].includes(orderStatus)) {
      await db.prepare('UPDATE orders SET order_status = ?, updated_at = ? WHERE id = ?').run(
        orderStatus,
        now,
        id
      );
    }

    if (typeof notes === 'string') {
      await db.prepare('UPDATE orders SET notes = ?, updated_at = ? WHERE id = ?').run(
        notes.slice(0, 1000),
        now,
        id
      );
    }

    if (deliveryDeadline !== undefined) {
      await db.prepare('UPDATE orders SET delivery_deadline = ?, updated_at = ? WHERE id = ?').run(
        deliveryDeadline || null,
        now,
        id
      );
    }

    if (paymentStatus && ['unpaid', 'pending_verification', 'paid', 'refunded'].includes(paymentStatus)) {
      await db.prepare(
        'UPDATE payment_records SET payment_status = ?, verified_at = ?, updated_at = ? WHERE order_id = ?'
      ).run(paymentStatus, paymentStatus === 'paid' ? now : null, now, id);
    }

    res.json({ ok: true });
  });

  // Update a single card by ID (strictly isolated to that card ID)
  app.put('/api/admin/cards/:id', requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    const existing = await db.prepare('SELECT id FROM cards WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }

    const parsed = cardCustomizationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid card input' });
      return;
    }

    const data = parsed.data;
    const themeDefaults = getThemeById(data.themeId);
    const resolvedLayout = data.layoutStyle ?? themeDefaults.defaultLayout;
    const resolvedFont = data.fontStyle ?? themeDefaults.defaultFont;
    const resolved3D = data.card3DStyle ?? themeDefaults.default3DStyle ?? 'floating-3d';
    const resolvedLang = data.language ?? (resolvedFont === 'urdu-nastaliq' ? 'ur' : themeDefaults.language ?? 'en');
    const resolvedPhotoMode = data.photoMode ?? 'single';
    const resolvedPhotoFrame = data.photoFrame ?? 'classic-mat';
    const now = new Date().toISOString();
    await db.prepare(`
      UPDATE cards
      SET category = ?, theme_id = ?, card_title = ?, recipient_name = ?, sender_name = ?,
          message = ?, background_style = ?, animation_style = ?, music_track = ?,
          layout_style = ?, font_style = ?, card_3d_style = ?, language = ?, photo_mode = ?,
          photo_frame = ?, photo_url = ?, secondary_photo_url = ?, updated_at = ?
      WHERE id = ?
    `).run(
      data.category,
      data.themeId,
      data.cardTitle,
      data.recipientName,
      data.senderName,
      data.message,
      data.backgroundStyle,
      data.animationStyle,
      data.musicTrack,
      resolvedLayout,
      resolvedFont,
      resolved3D,
      resolvedLang,
      resolvedPhotoMode,
      resolvedPhotoFrame,
      data.photoUrl ?? null,
      data.secondaryPhotoUrl ?? null,
      now,
      id
    );

    res.json({ ok: true });
  });

  app.patch('/api/admin/cards/:id/status', requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    const { status } = req.body as { status?: string };
    if (!status || !['active', 'inactive', 'expired'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const result = await db
      .prepare('UPDATE cards SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, new Date().toISOString(), id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }

    res.json({ ok: true });
  });

  app.patch('/api/admin/cards/:id/extend', requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    const days = Number((req.body as { days?: unknown })?.days ?? 90);
    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      res.status(400).json({ error: 'Extension days must be between 1 and 3650' });
      return;
    }

    const card = await db
      .prepare('SELECT expires_at FROM cards WHERE id = ?')
      .get(id) as { expires_at: string } | undefined;
    if (!card) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }

    const baseTime = Math.max(Date.now(), new Date(card.expires_at).getTime());
    const nextExpires = new Date(baseTime + days * 24 * 60 * 60 * 1000).toISOString();

    await db.prepare("UPDATE cards SET expires_at = ?, status = 'active', updated_at = ? WHERE id = ?").run(
      nextExpires,
      new Date().toISOString(),
      id
    );

    res.json({ expiresAt: nextExpires });
  });

  app.delete('/api/admin/cards/:id', requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    const result = await db.prepare('DELETE FROM cards WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    const existing = await db.prepare('SELECT id FROM orders WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    await db.batch([
      db.prepare('DELETE FROM cards WHERE order_id = ?').bind(id),
      db.prepare('DELETE FROM orders WHERE id = ?').bind(id),
    ]);
    res.json({ ok: true });
  });

  app.put('/api/admin/packages/:slug', requireAdmin, async (req, res) => {
    const slug = String(req.params.slug);
    const parsed = packageUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid package input' });
      return;
    }

    const now = new Date().toISOString();
    const result = await db
      .prepare(
        `UPDATE packages
         SET price_usd = ?, features_json = ?, audience_label = COALESCE(?, audience_label), updated_at = ?
         WHERE slug = ?`
      )
      .run(
        parsed.data.priceUsd,
        JSON.stringify(parsed.data.features),
        parsed.data.audienceLabel ?? null,
        now,
        slug
      );

    if (result.changes === 0) {
      res.status(404).json({ error: 'Package not found' });
      return;
    }
    res.json({ ok: true });
  });

  return { app: hono, db };
}
