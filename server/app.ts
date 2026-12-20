import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Express, type Request, type Response } from 'express';
import {
  adminLoginSchema,
  bulkCardsSchema,
  cardCustomizationSchema,
  contactFormSchema,
  createOrderSchema,
  MAX_IMAGE_SIZE_BYTES,
  packageUpdateSchema,
  teamCardCreateSchema,
  teamCardNoteSchema,
  teamCardUpdateSchema,
} from '../src/utils/validation.ts';
import {
  hasAdminAccount,
  hashPassword,
  isOwnerEmail,
  isPasscodeEnvConfigured,
  issueSessionToken,
  requireAdminMiddleware,
  sha256Hex,
  signScopedId,
  timingSafeHexMatch,
  verifyPasscodeEnv,
  verifyPassword,
  verifyScopedId,
  verifySessionToken,
  type AuthenticatedRequest,
} from './auth.ts';
import { initDatabase } from './db.ts';
import { getThemeById } from '../src/templates/allThemes.ts';

interface CreateAppOptions {
  dbPath?: string;
  uploadsDir?: string;
  disableRateLimit?: boolean;
}

function generateSecureSlug(): string {
  return crypto.randomBytes(8).toString('base64url');
}

function detectImageExtension(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

export function createApp(options: CreateAppOptions = {}): {
  app: Express;
  db: ReturnType<typeof initDatabase>;
  uploadsDir: string;
} {
  const db = initDatabase(options.dbPath);
  const uploadsDir = path.resolve(
    options.uploadsDir ?? path.join(process.cwd(), 'data', 'uploads')
  );
  fs.mkdirSync(uploadsDir, { recursive: true });

  const app = express();
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '8mb' }));

  // Serve uploaded photos safely (no SVG, strict nosniff)
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      fallthrough: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );

  // Simple sliding-window rate limiter for auth & public mutation endpoints
  const rateHits = new Map<string, { count: number; resetAt: number }>();
  const rateLimit = (maxRequests: number, windowMs: number) => {
    return (req: Request, res: Response, next: express.NextFunction): void => {
      if (options.disableRateLimit) {
        next();
        return;
      }
      const key = `${req.ip || 'unknown'}:${req.path}`;
      const now = Date.now();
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
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', mode: 'local-sqlite' });
  });

  app.get('/api/config', (_req, res) => {
    res.json({
      mode: 'local',
      hasAdmin: hasAdminAccount(db),
      passcodeOverrideActive: isPasscodeEnvConfigured(),
    });
  });

  // First-run Owner Admin Setup (strictly locked to OWNER_ADMIN_EMAIL & locks after first claim)
  app.post('/api/auth/setup', rateLimit(10, 60_000), (req, res) => {
    if (isPasscodeEnvConfigured()) {
      res.status(403).json({
        error: 'Admin setup is disabled because ADMIN_PASSCODE is configured on the server.',
      });
      return;
    }
    if (hasAdminAccount(db)) {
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
    const passwordHash = hashPassword(parsed.data.password);

    db.prepare(`
      INSERT INTO profiles (id, email, full_name, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'admin', ?, ?)
    `).run(id, email, fullName, passwordHash, now, now);

    const token = issueSessionToken({ id, email, fullName, role: 'admin' });
    res.status(201).json({
      token,
      user: { id, email, fullName, role: 'admin' },
    });
  });

  // Owner-Only Admin Login
  app.post('/api/auth/login', rateLimit(15, 60_000), (req, res) => {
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
      const existing = db
        .prepare('SELECT id, email, full_name FROM profiles WHERE email = ?')
        .get(email) as { id: string; email: string; full_name: string } | undefined;

      const id = existing?.id || 'env-admin';
      const fullName = existing?.full_name || 'Administrator';
      const token = issueSessionToken({ id, email, fullName, role: 'admin' });
      res.json({ token, user: { id, email, fullName, role: 'admin' } });
      return;
    }

    const profile = db
      .prepare("SELECT id, email, full_name, password_hash, role FROM profiles WHERE email = ? AND role = 'admin'")
      .get(email) as
      | { id: string; email: string; full_name: string; password_hash: string; role: 'admin' }
      | undefined;

    if (!profile || !verifyPassword(password, profile.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = issueSessionToken({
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

  app.get('/api/auth/me', requireAdminMiddleware(), (req: AuthenticatedRequest, res) => {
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
  app.get('/api/packages', (_req, res) => {
    const rows = db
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

  app.get('/api/themes', (_req, res) => {
    const rows = db.prepare('SELECT * FROM themes').all() as Array<Record<string, unknown>>;
    res.json({
      themes: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        category: row.category,
        name: row.name,
        subtitle: row.subtitle,
        description: row.description,
        isPremium: Boolean(row.is_premium),
        palette: JSON.parse(String(row.palette_json)),
      })),
    });
  });

  // Public Card Retrieval by unique slug — exposes ONLY safe public card fields
  app.get('/api/cards/public/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(slug)) {
      res.status(404).json({ error: 'Card not found', code: 'NOT_FOUND' });
      return;
    }

    const card = db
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

    db.prepare('UPDATE cards SET view_count = view_count + 1 WHERE slug = ?').run(slug);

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
  app.post('/api/cards/public', rateLimit(20, 60_000), (req, res) => {
    const parsed = cardCustomizationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid card data' });
      return;
    }

    const data = parsed.data;
    const themeExists = db.prepare('SELECT id FROM themes WHERE id = ?').get(data.themeId);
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

    db.prepare(`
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
  app.post('/api/cards/public/bulk', rateLimit(10, 60_000), (req, res) => {
    const parsed = bulkCardsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid bulk card data' });
      return;
    }

    const data = parsed.data;
    const themeExists = db.prepare('SELECT id FROM themes WHERE id = ?').get(data.themeId);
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

    db.exec('BEGIN');
    try {
      for (const recipientName of data.recipients) {
        const id = crypto.randomUUID();
        const slug = generateSecureSlug();

        insertStmt.run(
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
        );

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
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.status(201).json({ cards: generated });
  });

  // Safe Photo Upload endpoint (validates actual binary magic bytes + size <= 5MB + path confinement)
  app.post('/api/uploads', rateLimit(20, 60_000), (req, res) => {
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

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_SIZE_BYTES) {
      res.status(400).json({ error: 'Image must be between 1 byte and 5 MB.' });
      return;
    }

    const detected = detectImageExtension(buffer);
    if (!detected || detected.mime !== mimeType) {
      res.status(400).json({ error: 'File contents do not match a valid JPEG, PNG, or WebP image.' });
      return;
    }

    const filename = `${crypto.randomUUID()}${detected.ext}`;
    const targetPath = path.resolve(uploadsDir, filename);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid file destination.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ photoUrl: `/uploads/${filename}` });
  });

  // Public Contact Form
  app.post('/api/contact', rateLimit(10, 60_000), (req, res) => {
    const parsed = contactFormSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO contact_inquiries (id, name, email, occasion, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, parsed.data.name, parsed.data.email, parsed.data.occasion, parsed.data.message, now);

    res.status(201).json({ id, message: 'Thank you! Your inquiry has been received.' });
  });

  // ========================
  // PROTECTED ADMIN ROUTES
  // ========================
  const requireAdmin = requireAdminMiddleware();

  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const nowMs = Date.now();

    const ordersRows = db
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

    const cardsRows = db
      .prepare('SELECT * FROM cards ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;

    const inquiriesRows = db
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
  app.post('/api/admin/orders', requireAdmin, (req, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order input' });
      return;
    }

    const data = parsed.data;
    const pkg = db
      .prepare('SELECT price_usd FROM packages WHERE slug = ?')
      .get(data.packageSlug) as { price_usd: number } | undefined;
    if (!pkg) {
      res.status(400).json({ error: 'Invalid package selected' });
      return;
    }

    const themeExists = db.prepare('SELECT id FROM themes WHERE id = ?').get(data.themeId);
    if (!themeExists) {
      res.status(400).json({ error: 'Selected theme does not exist' });
      return;
    }

    const duplicateRef = db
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

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO orders (id, order_reference, marketplace_source, customer_name, customer_email, package_slug, order_status, delivery_deadline, notes, amount_usd, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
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
      );

      db.prepare(`
        INSERT INTO payment_records (id, order_id, provider, external_transaction_id, amount_usd, currency, payment_status, verified_at, created_at, updated_at)
        VALUES (?, ?, 'manual_marketplace', ?, ?, 'USD', ?, ?, ?, ?)
      `).run(
        paymentId,
        orderId,
        data.orderReference,
        pkg.price_usd,
        data.paymentStatus,
        data.paymentStatus === 'paid' ? now : null,
        now,
        now
      );

      const themeDefaults = getThemeById(data.themeId);
      const resolvedLayout = data.layoutStyle ?? themeDefaults.defaultLayout;
      const resolvedFont = data.fontStyle ?? themeDefaults.defaultFont;
      const resolved3D = data.card3DStyle ?? themeDefaults.default3DStyle ?? 'floating-3d';
      const resolvedLang = data.language ?? (resolvedFont === 'urdu-nastaliq' ? 'ur' : themeDefaults.language ?? 'en');
      const resolvedPhotoMode = data.photoMode ?? 'single';
      const resolvedPhotoFrame = data.photoFrame ?? 'classic-mat';

      db.prepare(`
        INSERT INTO cards (id, slug, order_id, category, theme_id, card_title, recipient_name, sender_name, message, background_style, animation_style, music_track, layout_style, font_style, card_3d_style, language, photo_mode, photo_frame, photo_url, secondary_photo_url, status, expires_at, view_count, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?)
      `).run(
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
      );

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.status(201).json({
      orderId,
      cardId,
      cardSlug: slug,
      sharePath: `/card/${slug}`,
    });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const existing = db.prepare('SELECT id FROM orders WHERE id = ?').get(id);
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
      db.prepare('UPDATE orders SET order_status = ?, updated_at = ? WHERE id = ?').run(
        orderStatus,
        now,
        id
      );
    }

    if (typeof notes === 'string') {
      db.prepare('UPDATE orders SET notes = ?, updated_at = ? WHERE id = ?').run(
        notes.slice(0, 1000),
        now,
        id
      );
    }

    if (deliveryDeadline !== undefined) {
      db.prepare('UPDATE orders SET delivery_deadline = ?, updated_at = ? WHERE id = ?').run(
        deliveryDeadline || null,
        now,
        id
      );
    }

    if (paymentStatus && ['unpaid', 'pending_verification', 'paid', 'refunded'].includes(paymentStatus)) {
      db.prepare(
        'UPDATE payment_records SET payment_status = ?, verified_at = ?, updated_at = ? WHERE order_id = ?'
      ).run(paymentStatus, paymentStatus === 'paid' ? now : null, now, id);
    }

    res.json({ ok: true });
  });

  // Update a single card by ID (strictly isolated to that card ID)
  app.put('/api/admin/cards/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const existing = db.prepare('SELECT id FROM cards WHERE id = ?').get(id);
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
    db.prepare(`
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

  app.patch('/api/admin/cards/:id/status', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const { status } = req.body as { status?: string };
    if (!status || !['active', 'inactive', 'expired'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const result = db
      .prepare('UPDATE cards SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, new Date().toISOString(), id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }

    res.json({ ok: true });
  });

  app.patch('/api/admin/cards/:id/extend', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const days = Number((req.body as { days?: unknown })?.days ?? 90);
    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      res.status(400).json({ error: 'Extension days must be between 1 and 3650' });
      return;
    }

    const card = db
      .prepare('SELECT expires_at FROM cards WHERE id = ?')
      .get(id) as { expires_at: string } | undefined;
    if (!card) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }

    const baseTime = Math.max(Date.now(), new Date(card.expires_at).getTime());
    const nextExpires = new Date(baseTime + days * 24 * 60 * 60 * 1000).toISOString();

    db.prepare("UPDATE cards SET expires_at = ?, status = 'active', updated_at = ? WHERE id = ?").run(
      nextExpires,
      new Date().toISOString(),
      id
    );

    res.json({ expiresAt: nextExpires });
  });

  app.delete('/api/admin/cards/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM cards WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM cards WHERE order_id = ?').run(id);
      const result = db.prepare('DELETE FROM orders WHERE id = ?').run(id);
      if (result.changes === 0) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    res.json({ ok: true });
  });

  app.put('/api/admin/packages/:slug', requireAdmin, (req, res) => {
    const slug = String(req.params.slug);
    const parsed = packageUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid package input' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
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

  // =============================================
  // COLLABORATIVE 3D SIGNABLE TEAM E-CARD ROUTES
  // =============================================
  const parseCookies = (req: Request): Record<string, string> => {
    const raw = req.headers.cookie;
    if (!raw) return {};
    const out: Record<string, string> = {};
    for (const part of raw.split(';')) {
      const idx = part.indexOf('=');
      if (idx <= 0) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
    return out;
  };

  const setScopedCookie = (res: Response, req: Request, name: string, value: string): void => {
    const isHttps =
      req.secure ||
      String(req.headers['x-forwarded-proto'] || '')
        .toLowerCase()
        .includes('https');
    const cookieParts = [
      `${name}=${encodeURIComponent(value)}`,
      'Path=/',
      `Max-Age=${90 * 24 * 60 * 60}`,
      'HttpOnly',
    ];
    if (isHttps) {
      cookieParts.push('Secure', 'SameSite=None', 'Partitioned');
    } else {
      cookieParts.push('SameSite=Lax');
    }
    res.append('Set-Cookie', cookieParts.join('; '));
  };

  const verifyCsrfOrigin = (req: Request): boolean => {
    if (req.headers['x-requested-with'] === 'FestiveLink') return true;
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
    if (!origin) return true;
    try {
      const parsed = new URL(origin);
      return Boolean(host && parsed.host === host.split(',')[0].trim());
    } catch {
      return false;
    }
  };

  const getCallerSignerSid = (req: Request): string | null => {
    const headerTok = String(req.headers['x-signer-token'] || '').trim();
    if (headerTok) {
      const verified = verifyScopedId(headerTok);
      if (verified) return verified;
    }
    const cookies = parseCookies(req);
    const cookieTok = cookies['fl_signer_sid'];
    if (cookieTok) {
      return verifyScopedId(cookieTok);
    }
    return null;
  };

  const resolveTeamCardAccess = (
    req: Request,
    cardRow: {
      slug: string;
      contributor_key: string;
      owner_key_hash: string;
      is_demo: number;
    }
  ): { isOwner: boolean; canSign: boolean; accessMatchedFromQuery: boolean } => {
    const cookies = parseCookies(req);

    // 1. Platform Admin Bearer token grants owner rights
    let isOwner = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const session = verifySessionToken(authHeader.slice('Bearer '.length).trim());
      if (session) isOwner = true;
    }

    // 2. Card Owner Key header or verified HttpOnly owner cookie
    if (!isOwner) {
      const headerOwnerKey = String(req.headers['x-owner-key'] || '').trim();
      if (headerOwnerKey && timingSafeHexMatch(headerOwnerKey, cardRow.owner_key_hash)) {
        isOwner = true;
      }
    }
    if (!isOwner) {
      const ownerCookie = cookies[`fl_to_${cardRow.slug}`];
      const verifiedOwnerSlug = ownerCookie ? verifyScopedId(ownerCookie) : null;
      if (verifiedOwnerSlug === cardRow.slug) {
        isOwner = true;
      }
    }

    // 3. Contributor access via query/header/cookie, Owner, or Demo card
    const providedAccess = String(
      req.query.access || req.headers['x-contributor-key'] || ''
    ).trim();
    const contribMatch =
      Boolean(providedAccess) &&
      providedAccess.length === cardRow.contributor_key.length &&
      crypto.timingSafeEqual(
        Buffer.from(providedAccess, 'utf8'),
        Buffer.from(cardRow.contributor_key, 'utf8')
      );

    const contribCookie = cookies[`fl_tc_${cardRow.slug}`];
    const verifiedContribSlug = contribCookie ? verifyScopedId(contribCookie) : null;

    const canSign =
      isOwner ||
      Boolean(cardRow.is_demo) ||
      contribMatch ||
      verifiedContribSlug === cardRow.slug;

    return { isOwner, canSign, accessMatchedFromQuery: contribMatch };
  };

  const mapNoteRow = (row: Record<string, unknown>, callerSid: string | null) => ({
    id: String(row.id),
    pageIndex: Number(row.page_index),
    noteType: String(row.note_type) as 'text' | 'drawing',
    authorName: String(row.author_name),
    textContent: String(row.text_content || ''),
    drawingStrokes: JSON.parse(String(row.drawing_strokes_json || '[]')),
    fontFamily: String(row.font_family),
    inkColor: String(row.ink_color),
    isMetallic: Boolean(row.is_metallic),
    x: Number(row.pos_x),
    y: Number(row.pos_y),
    scale: Number(row.scale),
    rotation: Number(row.rotation),
    isMine: Boolean(callerSid && String(row.author_session_id) === callerSid),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  });

  app.get('/api/team-cards/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[A-Za-z0-9_-]{4,80}$/.test(slug)) {
      res.status(404).json({ error: 'Signable card not found' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM team_cards WHERE slug = ?')
      .get(slug) as
      | {
          id: string;
          slug: string;
          occasion: string;
          card_title: string;
          recipient_name: string;
          host_name: string;
          subtitle_message: string;
          page_count: number;
          contributor_key: string;
          owner_key_hash: string;
          is_demo: number;
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Signable card not found' });
      return;
    }

    const { isOwner, canSign, accessMatchedFromQuery } = resolveTeamCardAccess(req, row);
    if (accessMatchedFromQuery) {
      setScopedCookie(res, req, `fl_tc_${row.slug}`, signScopedId(row.slug));
    }

    let callerSid = getCallerSignerSid(req);
    let signerToken: string | undefined;
    if (!callerSid) {
      callerSid = crypto.randomUUID();
      signerToken = signScopedId(callerSid);
      setScopedCookie(res, req, 'fl_signer_sid', signerToken);
    }

    const noteRows = db
      .prepare('SELECT * FROM team_card_notes WHERE team_card_id = ? ORDER BY created_at ASC')
      .all(row.id) as Array<Record<string, unknown>>;

    res.json({
      card: {
        slug: row.slug,
        occasion: row.occasion,
        cardTitle: row.card_title,
        recipientName: row.recipient_name,
        hostName: row.host_name,
        subtitleMessage: row.subtitle_message,
        pageCount: Number(row.page_count),
        isDemo: Boolean(row.is_demo),
        createdAt: row.created_at,
      },
      notes: noteRows.map((n) => mapNoteRow(n, callerSid)),
      access: { isOwner, canSign },
      ...(isOwner ? { contributorKey: row.contributor_key } : {}),
      ...(signerToken ? { signerToken } : {}),
    });
  });

  app.post('/api/team-cards', rateLimit(15, 60_000), (req, res) => {
    const parsed = teamCardCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid team card input' });
      return;
    }

    const id = crypto.randomUUID();
    const slug = `team-${generateSecureSlug().toLowerCase()}`;
    const contributorKey = crypto.randomBytes(12).toString('base64url');
    const ownerKey = crypto.randomBytes(16).toString('base64url');
    const ownerKeyHash = sha256Hex(ownerKey);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO team_cards (
        id, slug, occasion, card_title, recipient_name, host_name, subtitle_message,
        page_count, contributor_key, owner_key_hash, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 6, ?, ?, 0, ?, ?)
    `).run(
      id,
      slug,
      parsed.data.occasion,
      parsed.data.cardTitle,
      parsed.data.recipientName,
      parsed.data.hostName,
      parsed.data.subtitleMessage,
      contributorKey,
      ownerKeyHash,
      now,
      now
    );

    setScopedCookie(res, req, `fl_to_${slug}`, signScopedId(slug));
    setScopedCookie(res, req, `fl_tc_${slug}`, signScopedId(slug));

    res.status(201).json({
      card: {
        slug,
        occasion: parsed.data.occasion,
        cardTitle: parsed.data.cardTitle,
        recipientName: parsed.data.recipientName,
        hostName: parsed.data.hostName,
        subtitleMessage: parsed.data.subtitleMessage,
        pageCount: 6,
        isDemo: false,
        createdAt: now,
      },
      access: { isOwner: true, canSign: true },
      contributorKey,
      ownerKey,
      sharePath: `/team-card/${slug}`,
      contributorPath: `/team-card/${slug}?access=${encodeURIComponent(contributorKey)}`,
    });
  });

  app.post('/api/team-cards/:slug/claim-owner', rateLimit(15, 60_000), (req, res) => {
    const slug = String(req.params.slug || '').trim();
    const row = db
      .prepare('SELECT slug, contributor_key, owner_key_hash FROM team_cards WHERE slug = ?')
      .get(slug) as
      | { slug: string; contributor_key: string; owner_key_hash: string }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Signable card not found' });
      return;
    }

    const { ownerKey } = req.body as { ownerKey?: unknown };
    let authorized = false;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      if (verifySessionToken(authHeader.slice('Bearer '.length).trim())) {
        authorized = true;
      }
    }
    if (!authorized && typeof ownerKey === 'string' && ownerKey.trim()) {
      authorized = timingSafeHexMatch(ownerKey.trim(), row.owner_key_hash);
    }

    if (!authorized) {
      res.status(403).json({ error: 'Invalid owner key' });
      return;
    }

    setScopedCookie(res, req, `fl_to_${row.slug}`, signScopedId(row.slug));
    setScopedCookie(res, req, `fl_tc_${row.slug}`, signScopedId(row.slug));

    res.json({ ok: true, contributorKey: row.contributor_key });
  });

  app.patch('/api/team-cards/:slug', rateLimit(20, 60_000), (req, res) => {
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Invalid origin' });
      return;
    }

    const slug = String(req.params.slug || '').trim();
    const row = db
      .prepare('SELECT * FROM team_cards WHERE slug = ?')
      .get(slug) as
      | {
          id: string;
          slug: string;
          occasion: string;
          card_title: string;
          recipient_name: string;
          host_name: string;
          subtitle_message: string;
          page_count: number;
          contributor_key: string;
          owner_key_hash: string;
          is_demo: number;
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Signable card not found' });
      return;
    }

    const { isOwner } = resolveTeamCardAccess(req, row);
    if (!isOwner) {
      res.status(403).json({ error: 'Only the card owner can change the occasion or card details.' });
      return;
    }

    const parsed = teamCardUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update' });
      return;
    }

    const now = new Date().toISOString();
    const nextOccasion = parsed.data.occasion ?? row.occasion;
    const nextTitle = parsed.data.cardTitle ?? row.card_title;
    const nextRecipient = parsed.data.recipientName ?? row.recipient_name;
    const nextSubtitle = parsed.data.subtitleMessage ?? row.subtitle_message;

    db.prepare(`
      UPDATE team_cards
      SET occasion = ?, card_title = ?, recipient_name = ?, subtitle_message = ?, updated_at = ?
      WHERE id = ?
    `).run(nextOccasion, nextTitle, nextRecipient, nextSubtitle, now, row.id);

    res.json({
      card: {
        slug: row.slug,
        occasion: nextOccasion,
        cardTitle: nextTitle,
        recipientName: nextRecipient,
        hostName: row.host_name,
        subtitleMessage: nextSubtitle,
        pageCount: Number(row.page_count),
        isDemo: Boolean(row.is_demo),
        createdAt: row.created_at,
      },
    });
  });

  app.post('/api/team-cards/:slug/notes', rateLimit(40, 60_000), (req, res) => {
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Invalid origin' });
      return;
    }

    const slug = String(req.params.slug || '').trim();
    const row = db
      .prepare('SELECT id, slug, contributor_key, owner_key_hash, is_demo FROM team_cards WHERE slug = ?')
      .get(slug) as
      | {
          id: string;
          slug: string;
          contributor_key: string;
          owner_key_hash: string;
          is_demo: number;
        }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Signable card not found' });
      return;
    }

    const { canSign } = resolveTeamCardAccess(req, row);
    if (!canSign) {
      res.status(403).json({ error: 'Contributor access is required to sign this card.' });
      return;
    }

    const parsed = teamCardNoteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid note input' });
      return;
    }

    let callerSid = getCallerSignerSid(req);
    let signerToken: string | undefined;
    if (!callerSid) {
      callerSid = crypto.randomUUID();
      signerToken = signScopedId(callerSid);
      setScopedCookie(res, req, 'fl_signer_sid', signerToken);
    }

    const noteId = crypto.randomUUID();
    const now = new Date().toISOString();
    const d = parsed.data;

    db.prepare(`
      INSERT INTO team_card_notes (
        id, team_card_id, page_index, note_type, author_name, author_session_id,
        text_content, drawing_strokes_json, font_family, ink_color, is_metallic,
        pos_x, pos_y, scale, rotation, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      noteId,
      row.id,
      d.pageIndex,
      d.noteType,
      d.authorName,
      callerSid,
      d.textContent,
      JSON.stringify(d.drawingStrokes),
      d.fontFamily,
      d.inkColor,
      d.isMetallic ? 1 : 0,
      d.x,
      d.y,
      d.scale,
      d.rotation,
      now,
      now
    );

    const saved = db
      .prepare('SELECT * FROM team_card_notes WHERE id = ?')
      .get(noteId) as Record<string, unknown>;

    res.status(201).json({
      note: mapNoteRow(saved, callerSid),
      ...(signerToken ? { signerToken } : {}),
    });
  });

  app.put('/api/team-cards/:slug/notes/:noteId', rateLimit(60, 60_000), (req, res) => {
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Invalid origin' });
      return;
    }

    const slug = String(req.params.slug || '').trim();
    const noteId = String(req.params.noteId || '').trim();

    const cardRow = db
      .prepare('SELECT id, slug, contributor_key, owner_key_hash, is_demo FROM team_cards WHERE slug = ?')
      .get(slug) as
      | {
          id: string;
          slug: string;
          contributor_key: string;
          owner_key_hash: string;
          is_demo: number;
        }
      | undefined;

    if (!cardRow) {
      res.status(404).json({ error: 'Signable card not found' });
      return;
    }

    const noteRow = db
      .prepare('SELECT * FROM team_card_notes WHERE id = ? AND team_card_id = ?')
      .get(noteId, cardRow.id) as Record<string, unknown> | undefined;

    if (!noteRow) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }

    const { isOwner, canSign } = resolveTeamCardAccess(req, cardRow);
    const callerSid = getCallerSignerSid(req);
    const isAuthor = Boolean(callerSid && String(noteRow.author_session_id) === callerSid);

    if (!isOwner && !(canSign && isAuthor)) {
      res.status(403).json({ error: 'You can only edit your own signed notes.' });
      return;
    }

    const parsed = teamCardNoteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid note update' });
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE team_card_notes
      SET page_index = ?, note_type = ?, author_name = ?, text_content = ?,
          drawing_strokes_json = ?, font_family = ?, ink_color = ?, is_metallic = ?,
          pos_x = ?, pos_y = ?, scale = ?, rotation = ?, updated_at = ?
      WHERE id = ? AND team_card_id = ?
    `).run(
      d.pageIndex,
      d.noteType,
      d.authorName,
      d.textContent,
      JSON.stringify(d.drawingStrokes),
      d.fontFamily,
      d.inkColor,
      d.isMetallic ? 1 : 0,
      d.x,
      d.y,
      d.scale,
      d.rotation,
      now,
      noteId,
      cardRow.id
    );

    const updated = db
      .prepare('SELECT * FROM team_card_notes WHERE id = ?')
      .get(noteId) as Record<string, unknown>;

    res.json({ note: mapNoteRow(updated, callerSid) });
  });

  app.delete('/api/team-cards/:slug/notes/:noteId', rateLimit(40, 60_000), (req, res) => {
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Invalid origin' });
      return;
    }

    const slug = String(req.params.slug || '').trim();
    const noteId = String(req.params.noteId || '').trim();

    const cardRow = db
      .prepare('SELECT id, slug, contributor_key, owner_key_hash, is_demo FROM team_cards WHERE slug = ?')
      .get(slug) as
      | {
          id: string;
          slug: string;
          contributor_key: string;
          owner_key_hash: string;
          is_demo: number;
        }
      | undefined;

    if (!cardRow) {
      res.status(404).json({ error: 'Signable card not found' });
      return;
    }

    const noteRow = db
      .prepare('SELECT id, author_session_id FROM team_card_notes WHERE id = ? AND team_card_id = ?')
      .get(noteId, cardRow.id) as { id: string; author_session_id: string } | undefined;

    if (!noteRow) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }

    const { isOwner, canSign } = resolveTeamCardAccess(req, cardRow);
    const callerSid = getCallerSignerSid(req);
    const isAuthor = Boolean(callerSid && noteRow.author_session_id === callerSid);

    if (!isOwner && !(canSign && isAuthor)) {
      res.status(403).json({ error: 'Only the card owner or note author can delete this note.' });
      return;
    }

    db.prepare('DELETE FROM team_card_notes WHERE id = ? AND team_card_id = ?').run(noteId, cardRow.id);
    res.json({ ok: true });
  });

  return { app, db, uploadsDir };
}
