import type {
  AdminUser,
  AnimationStyle,
  BackgroundStyle,
  BulkCardResult,
  Card3DStyle,
  CardFontStyle,
  CardLanguage,
  CardLayoutStyle,
  CardRecord,
  CardStatus,
  ContactInquiry,
  DashboardStats,
  MusicTrackId,
  OccasionCategorySlug,
  OrderRecord,
  OrderStatus,
  PackageSlug,
  PackageTier,
  PaymentStatus,
  PhotoFrameStyle,
  PhotoMode,
  PublicCardView,
  TeamCardAccess,
  TeamCardBundle,
  TeamCardNote,
  TeamCardPublic,
  ThemeConfig,
} from '../types';
import { ALL_THEMES } from '../templates/allThemes';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

const OWNER_EMAIL = (
  (import.meta.env.VITE_OWNER_ADMIN_EMAIL as string | undefined) || 'talhajng264@gmail.com'
)
  .trim()
  .toLowerCase();

export interface ServerConfig {
  mode: 'local' | 'supabase';
  hasAdmin: boolean;
  passcodeOverrideActive: boolean;
}

export interface CreateCardInput {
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
  photoUrl?: string | null;
  secondaryPhotoUrl?: string | null;
  expirationDays?: number;
}

export interface BulkCreateCardsInput extends Omit<CreateCardInput, 'recipientName'> {
  recipients: string[];
}

export interface CreateOrderInput extends CreateCardInput {
  orderReference: string;
  marketplaceSource: 'fiverr' | 'upwork' | 'direct';
  customerName: string;
  customerEmail?: string | null;
  packageSlug: PackageSlug;
  deliveryDeadline?: string | null;
  notes: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'FestiveLink');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers, credentials: 'same-origin' });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function getServerConfig(): Promise<ServerConfig> {
  if (isSupabaseConfigured) {
    return { mode: 'supabase', hasAdmin: true, passcodeOverrideActive: false };
  }
  return apiRequest<ServerConfig>('/api/config');
}

export async function setupFirstAdmin(payload: {
  email: string;
  password: string;
  fullName?: string;
}): Promise<{ token: string; user: AdminUser }> {
  return apiRequest<{ token: string; user: AdminUser }>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginAdmin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AdminUser }> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });
    if (error || !data.session || !data.user) {
      throw new Error(error?.message || 'Invalid credentials');
    }
    const { data: profile, error: profError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', data.user.id)
      .single();

    if (
      profError ||
      !profile ||
      profile.role !== 'admin' ||
      String(profile.email).trim().toLowerCase() !== OWNER_EMAIL
    ) {
      await supabase.auth.signOut();
      throw new Error('Access restricted strictly to the platform owner');
    }

    return {
      token: data.session.access_token,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: 'admin',
      },
    };
  }

  return apiRequest<{ token: string; user: AdminUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchPackages(): Promise<PackageTier[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.from('packages').select('*').order('price_usd');
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      audienceLabel: row.audience_label,
      priceUsd: Number(row.price_usd),
      billingLabel: row.billing_label,
      features: Array.isArray(row.features) ? row.features : [],
      allowsPremiumThemes: Boolean(row.allows_premium_themes),
      allowsMusic: Boolean(row.allows_music),
      allowsPhotoUpload: Boolean(row.allows_photo_upload),
      isFeatured: Boolean(row.is_featured),
    }));
  }

  const res = await apiRequest<{ packages: PackageTier[] }>('/api/packages');
  return res.packages;
}

export async function fetchThemes(): Promise<ThemeConfig[]> {
  return ALL_THEMES;
}

export async function fetchPublicCardBySlug(slug: string): Promise<PublicCardView> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc('get_public_card_by_slug', { p_slug: slug });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      const err = new Error('Greeting card not found or expired') as Error & { code?: string };
      err.code = 'NOT_FOUND';
      throw err;
    }
    return {
      slug: row.slug,
      category: row.category,
      themeId: row.theme_id,
      cardTitle: row.card_title,
      recipientName: row.recipient_name,
      senderName: row.sender_name,
      message: row.message,
      backgroundStyle: row.background_style,
      animationStyle: row.animation_style,
      musicTrack: row.music_track,
      layoutStyle: row.layout_style || undefined,
      fontStyle: row.font_style || undefined,
      card3DStyle: row.card_3d_style || undefined,
      language: row.language || undefined,
      photoMode: row.photo_mode || undefined,
      photoFrame: row.photo_frame || undefined,
      photoUrl: row.photo_url,
      secondaryPhotoUrl: row.secondary_photo_url || null,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    };
  }

  const res = await apiRequest<{ card: PublicCardView }>(`/api/cards/public/${encodeURIComponent(slug)}`);
  return res.card;
}

export async function createPublicCard(
  input: CreateCardInput
): Promise<{ card: PublicCardView; sharePath: string }> {
  return apiRequest<{ card: PublicCardView; sharePath: string }>('/api/cards/public', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function bulkCreatePublicCards(
  input: BulkCreateCardsInput
): Promise<{ cards: BulkCardResult[] }> {
  return apiRequest<{ cards: BulkCardResult[] }>('/api/cards/public/bulk', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function uploadCardPhoto(file: File): Promise<string> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const filePath = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('card-photos').upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('card-photos').getPublicUrl(filePath);
    return data.publicUrl;
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const res = await apiRequest<{ photoUrl: string }>('/api/uploads', {
    method: 'POST',
    body: JSON.stringify({ dataUrl, mimeType: file.type }),
  });
  return res.photoUrl;
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  occasion: string;
  message: string;
}): Promise<{ id: string; message: string }> {
  return apiRequest<{ id: string; message: string }>('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ========================
// ADMIN ENDPOINTS
// ========================

export async function fetchAdminDashboard(token: string): Promise<{
  stats: DashboardStats;
  orders: OrderRecord[];
  cards: CardRecord[];
  inquiries: ContactInquiry[];
}> {
  return apiRequest('/api/admin/dashboard', { method: 'GET' }, token);
}

export async function createAdminOrder(
  token: string,
  payload: CreateOrderInput
): Promise<{ orderId: string; cardId: string; cardSlug: string; sharePath: string }> {
  return apiRequest(
    '/api/admin/orders',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export async function updateAdminOrder(
  token: string,
  orderId: string,
  payload: {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
    notes?: string;
    deliveryDeadline?: string | null;
  }
): Promise<void> {
  await apiRequest(
    `/api/admin/orders/${encodeURIComponent(orderId)}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    token
  );
}

export async function updateAdminCard(
  token: string,
  cardId: string,
  payload: CreateCardInput
): Promise<void> {
  await apiRequest(
    `/api/admin/cards/${encodeURIComponent(cardId)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );
}

export async function setAdminCardStatus(
  token: string,
  cardId: string,
  status: CardStatus
): Promise<void> {
  await apiRequest(
    `/api/admin/cards/${encodeURIComponent(cardId)}/status`,
    { method: 'PATCH', body: JSON.stringify({ status }) },
    token
  );
}

export async function extendAdminCardExpiration(
  token: string,
  cardId: string,
  days = 90
): Promise<{ expiresAt: string }> {
  return apiRequest(
    `/api/admin/cards/${encodeURIComponent(cardId)}/extend`,
    { method: 'PATCH', body: JSON.stringify({ days }) },
    token
  );
}

export async function deleteAdminCard(token: string, cardId: string): Promise<void> {
  await apiRequest(
    `/api/admin/cards/${encodeURIComponent(cardId)}`,
    { method: 'DELETE' },
    token
  );
}

export async function deleteAdminOrder(token: string, orderId: string): Promise<void> {
  await apiRequest(
    `/api/admin/orders/${encodeURIComponent(orderId)}`,
    { method: 'DELETE' },
    token
  );
}

export async function updatePackageTier(
  token: string,
  slug: PackageSlug,
  payload: { priceUsd: number; features: string[]; audienceLabel?: string }
): Promise<void> {
  await apiRequest(
    `/api/admin/packages/${encodeURIComponent(slug)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );
}

// =====================================
// COLLABORATIVE 3D SIGNABLE TEAM E-CARD
// =====================================

export interface TeamCardFetchResult extends TeamCardBundle {
  contributorKey?: string;
  signerToken?: string;
}

export interface TeamCardCreateResponse {
  card: TeamCardPublic;
  access: TeamCardAccess;
  contributorKey: string;
  ownerKey: string;
  sharePath: string;
  contributorPath: string;
}

export interface TeamCardNoteInput {
  pageIndex: number;
  noteType: 'text' | 'drawing';
  authorName: string;
  textContent: string;
  drawingStrokes: Array<{ points: Array<[number, number]>; width: number }>;
  fontFamily: TeamCardNote['fontFamily'];
  inkColor: string;
  isMetallic: boolean;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

function buildTeamHeaders(opts?: {
  adminToken?: string | null;
  ownerKey?: string | null;
  contributorKey?: string | null;
  signerToken?: string | null;
}): Record<string, string> {
  const h: Record<string, string> = {};
  if (opts?.ownerKey) h['X-Owner-Key'] = opts.ownerKey;
  if (opts?.contributorKey) h['X-Contributor-Key'] = opts.contributorKey;
  if (opts?.signerToken) h['X-Signer-Token'] = opts.signerToken;
  return h;
}

export async function fetchTeamCard(
  slug: string,
  opts?: {
    accessKey?: string | null;
    adminToken?: string | null;
    ownerKey?: string | null;
    signerToken?: string | null;
  }
): Promise<TeamCardFetchResult> {
  const qs = opts?.accessKey ? `?access=${encodeURIComponent(opts.accessKey)}` : '';
  return apiRequest<TeamCardFetchResult>(
    `/api/team-cards/${encodeURIComponent(slug)}${qs}`,
    {
      method: 'GET',
      headers: buildTeamHeaders({
        ownerKey: opts?.ownerKey,
        contributorKey: opts?.accessKey,
        signerToken: opts?.signerToken,
      }),
    },
    opts?.adminToken
  );
}

export async function createTeamCard(payload: {
  occasion: OccasionCategorySlug;
  cardTitle: string;
  recipientName: string;
  hostName: string;
  subtitleMessage?: string;
}): Promise<TeamCardCreateResponse> {
  return apiRequest<TeamCardCreateResponse>('/api/team-cards', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function claimTeamCardOwner(
  slug: string,
  ownerKey: string,
  adminToken?: string | null
): Promise<{ ok: boolean; contributorKey: string }> {
  return apiRequest(
    `/api/team-cards/${encodeURIComponent(slug)}/claim-owner`,
    {
      method: 'POST',
      body: JSON.stringify({ ownerKey }),
    },
    adminToken
  );
}

export async function updateTeamCardSettings(
  slug: string,
  payload: {
    occasion?: OccasionCategorySlug;
    cardTitle?: string;
    recipientName?: string;
    subtitleMessage?: string;
  },
  opts?: { adminToken?: string | null; ownerKey?: string | null }
): Promise<{ card: TeamCardPublic }> {
  return apiRequest(
    `/api/team-cards/${encodeURIComponent(slug)}`,
    {
      method: 'PATCH',
      headers: buildTeamHeaders({ ownerKey: opts?.ownerKey }),
      body: JSON.stringify(payload),
    },
    opts?.adminToken
  );
}

export async function createTeamCardNote(
  slug: string,
  payload: TeamCardNoteInput,
  opts?: {
    adminToken?: string | null;
    ownerKey?: string | null;
    contributorKey?: string | null;
    signerToken?: string | null;
  }
): Promise<{ note: TeamCardNote; signerToken?: string }> {
  return apiRequest(
    `/api/team-cards/${encodeURIComponent(slug)}/notes`,
    {
      method: 'POST',
      headers: buildTeamHeaders(opts),
      body: JSON.stringify(payload),
    },
    opts?.adminToken
  );
}

export async function updateTeamCardNote(
  slug: string,
  noteId: string,
  payload: TeamCardNoteInput,
  opts?: {
    adminToken?: string | null;
    ownerKey?: string | null;
    contributorKey?: string | null;
    signerToken?: string | null;
  }
): Promise<{ note: TeamCardNote }> {
  return apiRequest(
    `/api/team-cards/${encodeURIComponent(slug)}/notes/${encodeURIComponent(noteId)}`,
    {
      method: 'PUT',
      headers: buildTeamHeaders(opts),
      body: JSON.stringify(payload),
    },
    opts?.adminToken
  );
}

export async function deleteTeamCardNote(
  slug: string,
  noteId: string,
  opts?: {
    adminToken?: string | null;
    ownerKey?: string | null;
    contributorKey?: string | null;
    signerToken?: string | null;
  }
): Promise<void> {
  await apiRequest(
    `/api/team-cards/${encodeURIComponent(slug)}/notes/${encodeURIComponent(noteId)}`,
    {
      method: 'DELETE',
      headers: buildTeamHeaders(opts),
    },
    opts?.adminToken
  );
}

