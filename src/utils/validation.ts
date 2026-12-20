import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const optionalPhotoUrlSchema = z
  .string()
  .trim()
  .max(512)
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/uploads/') || val.startsWith('/src/assets/')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Photo URL must be a valid HTTP(S) or local upload path' }
  )
  .nullable()
  .optional();

export const LAYOUT_STYLE_ENUM = z.enum([
  'atelier-frame',
  'arch-monogram',
  'editorial-split',
  'postage-keepsake',
  'spotlight-poster',
  'ribbon-letter',
  'royal-crest',
  'botanical-border',
  'collage-polaroid',
  'minimal-monolith',
]);

export const FONT_STYLE_ENUM = z.enum([
  'editorial-serif',
  'calligraphy-script',
  'modern-pop',
  'regal-classic',
  'handwritten-note',
  'urdu-nastaliq',
]);

export const ANIMATION_STYLE_ENUM = z.enum([
  'snowfall',
  'twinkle-lights',
  'festive-aurora',
  'confetti-burst',
  'floating-hearts',
  'floral-petals',
  'lantern-glow',
  'golden-embers',
  'fireworks-sparkle',
  '3d-ribbons',
  'calm-minimal',
]);

export const CARD_3D_STYLE_ENUM = z.enum([
  'floating-3d',
  'envelope-open',
  'book-fold',
  'flat',
]);

export const PHOTO_FRAME_ENUM = z.enum([
  'classic-mat',
  'polaroid-stack',
  'mughal-arch',
  'floral-wreath',
  'interlocking-circles',
  'wax-stamp-ribbon',
  'vintage-film',
  'heart-cameo',
  'royal-octagon',
  'scalloped-lace',
  'torn-deckle',
  'floating-prism',
]);

export const cardCustomizationSchema = z.object({
  category: z
    .enum([
      'christmas',
      'birthday',
      'valentine',
      'wedding',
      'anniversary',
      'eid',
      'new_year',
      'thank_you',
    ])
    .default('christmas'),
  themeId: z.string().min(2).max(80),
  cardTitle: z
    .string()
    .trim()
    .min(2, 'Card title must be at least 2 characters')
    .max(100, 'Card title is too long'),
  recipientName: z
    .string()
    .trim()
    .min(1, 'Recipient name is required')
    .max(80, 'Recipient name must be 80 characters or less'),
  senderName: z
    .string()
    .trim()
    .min(1, 'Sender name is required')
    .max(80, 'Sender name must be 80 characters or less'),
  message: z
    .string()
    .trim()
    .min(5, 'Greeting message must be at least 5 characters')
    .max(800, 'Greeting message must be 800 characters or less'),
  backgroundStyle: z.enum(['starry-night', 'velvet-gradient', 'frosted-linen', 'candlelit-bokeh']),
  animationStyle: ANIMATION_STYLE_ENUM,
  musicTrack: z
    .enum([
      'none',
      'silent-night',
      'jingle-chimes',
      'winter-waltz',
      'happy-birthday',
      'bridal-chimes',
      'romantic-serenade',
      'eid-oud-chimes',
    ])
    .default('silent-night'),
  layoutStyle: LAYOUT_STYLE_ENUM.optional(),
  fontStyle: FONT_STYLE_ENUM.optional(),
  card3DStyle: CARD_3D_STYLE_ENUM.optional(),
  language: z.enum(['en', 'ur']).optional(),
  photoMode: z.enum(['single', 'couple']).optional(),
  photoFrame: PHOTO_FRAME_ENUM.optional(),
  photoUrl: optionalPhotoUrlSchema,
  secondaryPhotoUrl: optionalPhotoUrlSchema,
  expirationDays: z.number().int().min(1).max(3650).default(90),
});

export const bulkCardsSchema = cardCustomizationSchema
  .omit({ recipientName: true })
  .extend({
    recipients: z
      .array(
        z
          .string()
          .trim()
          .min(1, 'Guest name cannot be empty')
          .max(80, 'Guest name must be 80 characters or less')
      )
      .min(1, 'Add at least 1 guest name')
      .max(100, 'Maximum 100 guest cards can be generated per batch'),
  });

export const createOrderSchema = cardCustomizationSchema.extend({
  orderReference: z.string().trim().min(2, 'Order reference is required').max(64),
  marketplaceSource: z.enum(['fiverr', 'upwork', 'direct']).default('fiverr'),
  customerName: z.string().trim().min(2, 'Customer name is required').max(80),
  customerEmail: z
    .string()
    .trim()
    .email('Invalid customer email')
    .or(z.literal(''))
    .nullable()
    .optional(),
  packageSlug: z.enum(['basic', 'standard', 'premium']),
  deliveryDeadline: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(1000).default(''),
  orderStatus: z
    .enum(['pending', 'in_progress', 'completed', 'delivered', 'cancelled'])
    .default('in_progress'),
  paymentStatus: z
    .enum(['unpaid', 'pending_verification', 'paid', 'refunded'])
    .default('pending_verification'),
});

export const packageUpdateSchema = z.object({
  priceUsd: z.number().min(1).max(5000),
  features: z.array(z.string().trim().min(2).max(120)).min(1).max(10),
  audienceLabel: z.string().trim().min(2).max(100).optional(),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  fullName: z.string().trim().min(2).max(80).optional(),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  email: z.string().trim().email('Please enter a valid email address').max(120),
  occasion: z.string().trim().min(2).max(60),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(1000),
});

export function validateImageFileClient(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Only JPEG, PNG, and WebP images are permitted. SVG and executable files are blocked.',
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 5 MB upload limit. Please compress or choose a smaller file.',
    };
  }
  const lower = file.name.toLowerCase();
  if (
    lower.endsWith('.svg') ||
    lower.endsWith('.exe') ||
    lower.endsWith('.html') ||
    lower.endsWith('.js')
  ) {
    return {
      valid: false,
      error: 'Unsupported file extension detected.',
    };
  }
  return { valid: true };
}

export function sanitizeDisplayUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const SIGNABLE_FONT_ENUM = z.enum([
  'Caveat',
  'Dancing Script',
  'Great Vibes',
  'Satisfy',
  'Patrick Hand',
  'Indie Flower',
]);

export const OCCASION_ENUM = z.enum([
  'christmas',
  'birthday',
  'valentine',
  'wedding',
  'anniversary',
  'eid',
  'new_year',
  'thank_you',
]);

export const teamCardCreateSchema = z.object({
  occasion: OCCASION_ENUM.default('birthday'),
  cardTitle: z.string().trim().min(2, 'Card title must be at least 2 characters').max(80),
  recipientName: z.string().trim().min(1, 'Recipient name is required').max(60),
  hostName: z.string().trim().min(1, 'Organizer name is required').max(60),
  subtitleMessage: z.string().trim().max(240).default(''),
});

export const teamCardUpdateSchema = z.object({
  occasion: OCCASION_ENUM.optional(),
  cardTitle: z.string().trim().min(2).max(80).optional(),
  recipientName: z.string().trim().min(1).max(60).optional(),
  subtitleMessage: z.string().trim().max(240).optional(),
});

const drawingStrokeSchema = z.object({
  points: z
    .array(z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]))
    .min(1)
    .max(500),
  width: z.number().min(1).max(24),
});

export const teamCardNoteSchema = z
  .object({
    pageIndex: z.number().int().min(0).max(5),
    noteType: z.enum(['text', 'drawing']),
    authorName: z.string().trim().min(1, 'Your name is required').max(48),
    textContent: z.string().trim().max(320).default(''),
    drawingStrokes: z.array(drawingStrokeSchema).max(120).default([]),
    fontFamily: SIGNABLE_FONT_ENUM.default('Caveat'),
    inkColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid ink color'),
    isMetallic: z.boolean().default(false),
    x: z.number().min(0.1).max(0.9).default(0.5),
    y: z.number().min(0.12).max(0.88).default(0.5),
    scale: z.number().min(0.45).max(2.0).default(1.0),
    rotation: z.number().min(-45).max(45).default(0),
  })
  .refine(
    (val) => {
      if (val.noteType === 'text') return val.textContent.trim().length >= 1;
      return val.drawingStrokes.length >= 1;
    },
    { message: 'Please write a message or draw a signature before saving.' }
  );

