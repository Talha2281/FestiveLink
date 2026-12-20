export type OccasionCategorySlug =
  | 'christmas'
  | 'birthday'
  | 'valentine'
  | 'wedding'
  | 'anniversary'
  | 'eid'
  | 'new_year'
  | 'thank_you';

export type BackgroundStyle =
  | 'starry-night'
  | 'velvet-gradient'
  | 'frosted-linen'
  | 'candlelit-bokeh';

export type AnimationStyle =
  | 'snowfall'
  | 'twinkle-lights'
  | 'festive-aurora'
  | 'confetti-burst'
  | 'floating-hearts'
  | 'floral-petals'
  | 'lantern-glow'
  | 'golden-embers'
  | 'fireworks-sparkle'
  | '3d-ribbons'
  | 'calm-minimal';

export type MusicTrackId =
  | 'none'
  | 'silent-night'
  | 'jingle-chimes'
  | 'winter-waltz'
  | 'happy-birthday'
  | 'bridal-chimes'
  | 'romantic-serenade'
  | 'eid-oud-chimes';

export type CardLayoutStyle =
  | 'atelier-frame'
  | 'arch-monogram'
  | 'editorial-split'
  | 'postage-keepsake'
  | 'spotlight-poster'
  | 'ribbon-letter'
  | 'royal-crest'
  | 'botanical-border'
  | 'collage-polaroid'
  | 'minimal-monolith';

export type CardFontStyle =
  | 'editorial-serif'
  | 'calligraphy-script'
  | 'modern-pop'
  | 'regal-classic'
  | 'handwritten-note'
  | 'urdu-nastaliq';

export type Card3DStyle =
  | 'floating-3d'
  | 'envelope-open'
  | 'book-fold'
  | 'flat';

export type CardLanguage = 'en' | 'ur';

export type PhotoMode = 'single' | 'couple';

export type PhotoFrameStyle =
  | 'classic-mat'
  | 'polaroid-stack'
  | 'mughal-arch'
  | 'floral-wreath'
  | 'interlocking-circles'
  | 'wax-stamp-ribbon'
  | 'vintage-film'
  | 'heart-cameo'
  | 'royal-octagon'
  | 'scalloped-lace'
  | 'torn-deckle'
  | 'floating-prism';

export type CardPatternType =
  | 'none'
  | 'stripes'
  | 'dots'
  | 'grid'
  | 'arch-halo'
  | 'lattice'
  | 'diagonal-foil';

export type CardStatus = 'active' | 'inactive' | 'expired';

export type OrderStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'refunded';

export type PackageSlug = 'basic' | 'standard' | 'premium';

export interface ThemePalette {
  canvasBg: string;
  cardSurface: string;
  cardBorder: string;
  headingColor: string;
  bodyColor: string;
  accentColor: string;
  accentText: string;
  lightBulbColors: string[];
  snowColor: string;
  isLight?: boolean;
  patternType?: CardPatternType;
}

export interface ThemeConfig {
  id: string;
  slug: string;
  category: OccasionCategorySlug;
  name: string;
  subtitle: string;
  description: string;
  previewImageUrl?: string;
  language?: CardLanguage;
  defaultBackground: BackgroundStyle;
  defaultAnimation: AnimationStyle;
  defaultMusic: MusicTrackId;
  defaultLayout: CardLayoutStyle;
  defaultFont: CardFontStyle;
  default3DStyle?: Card3DStyle;
  isPremium: boolean;
  palette: ThemePalette;
}

export interface OccasionCategory {
  slug: OccasionCategorySlug;
  name: string;
  urduName: string;
  emoji: string;
  headlineTemplate: string;
  urduHeadlineTemplate: string;
  defaultTitle: string;
  urduDefaultTitle: string;
  defaultMessage: string;
  urduDefaultMessage: string;
  defaultThemeId: string;
  available: boolean;
  description: string;
}

export interface PackageTier {
  id: string;
  slug: PackageSlug;
  name: string;
  audienceLabel: string;
  priceUsd: number;
  billingLabel: string;
  features: string[];
  allowsPremiumThemes: boolean;
  allowsMusic: boolean;
  allowsPhotoUpload: boolean;
  isFeatured: boolean;
}

export interface CardRecord {
  id: string;
  slug: string;
  orderId: string | null;
  category: OccasionCategorySlug;
  themeId: string;
  cardTitle: string;
  recipientName: string;
  senderName: string;
  message: string;
  backgroundStyle: BackgroundStyle;
  animationStyle: AnimationStyle;
  musicTrack: MusicTrackId;
  layoutStyle?: CardLayoutStyle;
  fontStyle?: CardFontStyle;
  card3DStyle?: Card3DStyle;
  language?: CardLanguage;
  photoMode?: PhotoMode;
  photoFrame?: PhotoFrameStyle;
  photoUrl: string | null;
  secondaryPhotoUrl?: string | null;
  status: CardStatus;
  expiresAt: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicCardView {
  slug: string;
  category: OccasionCategorySlug;
  themeId: string;
  cardTitle: string;
  recipientName: string;
  senderName: string;
  message: string;
  backgroundStyle: BackgroundStyle;
  animationStyle: AnimationStyle;
  musicTrack: MusicTrackId;
  layoutStyle?: CardLayoutStyle;
  fontStyle?: CardFontStyle;
  card3DStyle?: Card3DStyle;
  language?: CardLanguage;
  photoMode?: PhotoMode;
  photoFrame?: PhotoFrameStyle;
  photoUrl: string | null;
  secondaryPhotoUrl?: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface BulkCardResult {
  recipientName: string;
  slug: string;
  sharePath: string;
  card: PublicCardView;
}

export interface OrderRecord {
  id: string;
  orderReference: string;
  marketplaceSource: 'fiverr' | 'upwork' | 'direct';
  customerName: string;
  customerEmail: string | null;
  recipientName: string;
  senderName: string;
  message: string;
  cardTitle: string;
  category: OccasionCategorySlug;
  packageSlug: PackageSlug;
  themeId: string;
  backgroundStyle: BackgroundStyle;
  animationStyle: AnimationStyle;
  musicTrack: MusicTrackId;
  layoutStyle?: CardLayoutStyle;
  fontStyle?: CardFontStyle;
  card3DStyle?: Card3DStyle;
  language?: CardLanguage;
  photoMode?: PhotoMode;
  photoFrame?: PhotoFrameStyle;
  photoUrl: string | null;
  secondaryPhotoUrl?: string | null;
  deliveryDeadline: string | null;
  notes: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  amountUsd: number;
  cardId: string | null;
  cardSlug: string | null;
  cardStatus: CardStatus | null;
  cardExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalOrders: number;
  totalCards: number;
  activeCards: number;
  expiredCards: number;
  pendingOrders: number;
  completedOrders: number;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'admin';
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  occasion: string;
  message: string;
  createdAt: string;
}

export type SignableFontFamily =
  | 'Caveat'
  | 'Dancing Script'
  | 'Great Vibes'
  | 'Satisfy'
  | 'Patrick Hand'
  | 'Indie Flower';

export interface DrawingStroke {
  points: Array<[number, number]>;
  width: number;
}

export interface TeamCardNote {
  id: string;
  pageIndex: number;
  noteType: 'text' | 'drawing';
  authorName: string;
  textContent: string;
  drawingStrokes: DrawingStroke[];
  fontFamily: SignableFontFamily;
  inkColor: string;
  isMetallic: boolean;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  isMine: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeamCardPublic {
  slug: string;
  occasion: OccasionCategorySlug;
  cardTitle: string;
  recipientName: string;
  hostName: string;
  subtitleMessage: string;
  pageCount: number;
  isDemo: boolean;
  createdAt: string;
}

export interface TeamCardAccess {
  isOwner: boolean;
  canSign: boolean;
}

export interface TeamCardBundle {
  card: TeamCardPublic;
  notes: TeamCardNote[];
  access: TeamCardAccess;
}

