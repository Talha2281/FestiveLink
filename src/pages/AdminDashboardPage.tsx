import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Inbox,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  Power,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AnimationStyle,
  BackgroundStyle,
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
} from '../types';
import { ALL_THEMES, getThemeById, getThemesByCategory } from '../templates/allThemes';
import { ACTIVE_OCCASIONS, getCategoryBySlug } from '../templates/categories';
import {
  createAdminOrder,
  deleteAdminCard,
  deleteAdminOrder,
  extendAdminCardExpiration,
  fetchAdminDashboard,
  fetchPackages,
  setAdminCardStatus,
  updateAdminCard,
  updateAdminOrder,
  updatePackageTier,
  uploadCardPhoto,
} from '../services/apiClient';
import { MUSIC_TRACK_LABELS } from '../utils/musicSynthesizer';
import { validateImageFileClient } from '../utils/validation';
import { useAuth } from '../hooks/useAuth';
import {
  AnimatedCardView,
  FONT_STYLE_LABELS,
  LAYOUT_STYLE_LABELS,
} from '../components/AnimatedCardView';
import { PHOTO_FRAME_LABELS } from '../components/PhotoFrameGallery';
import { CARD_3D_STYLE_LABELS } from '../components/Card3DWrapper';

interface AdminDashboardPageProps {
  onNavigate: (path: string) => void;
}

type AdminTab = 'orders' | 'create' | 'packages' | 'inquiries';

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  pending_verification: 'Pending Verification',
  paid: 'Paid (Verified)',
  refunded: 'Refunded',
};

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate }) => {
  const { user, token, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    totalCards: 0,
    activeCards: 0,
    expiredCards: 0,
    pendingOrders: 0,
    completedOrders: 0,
  });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [cards, setCards] = useState<CardRecord[]>([]);
  const [packages, setPackages] = useState<PackageTier[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [themeFilter, setThemeFilter] = useState<string>('all');

  // Action feedback & modals
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<OrderRecord | null>(null);
  const [editingCard, setEditingCard] = useState<CardRecord | null>(null);
  const [previewCard, setPreviewCard] = useState<CardRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'card' | 'order';
    id: string;
    label: string;
  } | null>(null);

  // Create Order + Card Form State
  const [orderRef, setOrderRef] = useState(`FIV-${Math.floor(100000 + Math.random() * 899999)}`);
  const [marketplaceSource, setMarketplaceSource] = useState<'fiverr' | 'upwork' | 'direct'>('fiverr');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [packageSlug, setPackageSlug] = useState<PackageSlug>('standard');
  const [deliveryDeadline, setDeliveryDeadline] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('in_progress');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending_verification');

  const [cardCategory, setCardCategory] = useState<OccasionCategorySlug>('christmas');
  const [cardTitle, setCardTitle] = useState('Season’s Greetings');
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');
  const [themeId, setThemeId] = useState('classic-christmas');
  const [backgroundStyle, setBackgroundStyle] = useState<BackgroundStyle>('velvet-gradient');
  const [animationStyle, setAnimationStyle] = useState<AnimationStyle>('snowfall');
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>('silent-night');
  const [layoutStyle, setLayoutStyle] = useState<CardLayoutStyle>('atelier-frame');
  const [fontStyle, setFontStyle] = useState<CardFontStyle>('editorial-serif');
  const [card3DStyle, setCard3DStyle] = useState<Card3DStyle>('floating-3d');
  const [language, setLanguage] = useState<CardLanguage>('en');
  const [photoMode, setPhotoMode] = useState<PhotoMode>('single');
  const [photoFrame, setPhotoFrame] = useState<PhotoFrameStyle>('classic-mat');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [secondaryPhotoUrl, setSecondaryPhotoUrl] = useState<string | null>(null);
  const [expirationDays, setExpirationDays] = useState(90);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    shareUrl?: string;
  } | null>(null);

  // Package editor state
  const [editingPkgSlug, setEditingPkgSlug] = useState<PackageSlug | null>(null);
  const [pkgPriceInput, setPkgPriceInput] = useState('');
  const [pkgFeaturesInput, setPkgFeaturesInput] = useState('');
  const [pkgSaveMsg, setPkgSaveMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [dash, pkgs] = await Promise.all([fetchAdminDashboard(token), fetchPackages()]);
      setStats(dash.stats);
      setOrders(dash.orders);
      setCards(dash.cards);
      setInquiries(dash.inquiries);
      setPackages(pkgs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.orderStatus !== statusFilter) return false;
      if (themeFilter !== 'all' && order.themeId !== themeFilter) return false;
      if (!q) return true;
      return (
        order.orderReference.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.recipientName.toLowerCase().includes(q) ||
        (order.cardSlug && order.cardSlug.toLowerCase().includes(q))
      );
    });
  }, [orders, searchQuery, statusFilter, themeFilter]);

  const standaloneCards = useMemo(
    () => cards.filter((c) => !c.orderId),
    [cards]
  );

  const handleCopyCardUrl = async (slug: string) => {
    const url = `${window.location.origin}/card/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleUploadPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'create' | 'edit'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validateImageFileClient(file);
    if (!check.valid) {
      setCreateFeedback({ type: 'error', text: check.error || 'Invalid image' });
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await uploadCardPhoto(file);
      if (target === 'create') {
        setPhotoUrl(url);
      } else if (editingCard) {
        setEditingCard({ ...editingCard, photoUrl: url });
      }
    } catch (err) {
      setCreateFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Photo upload failed',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreateFeedback(null);

    try {
      const res = await createAdminOrder(token, {
        orderReference: orderRef,
        marketplaceSource,
        customerName,
        customerEmail: customerEmail || null,
        packageSlug,
        deliveryDeadline: deliveryDeadline || null,
        notes: orderNotes,
        orderStatus,
        paymentStatus,
        category: cardCategory,
        themeId,
        cardTitle,
        recipientName,
        senderName,
        message,
        backgroundStyle,
        animationStyle,
        musicTrack,
        layoutStyle,
        fontStyle,
        card3DStyle,
        language,
        photoMode,
        photoFrame,
        photoUrl,
        secondaryPhotoUrl,
        expirationDays,
      });

      const fullUrl = `${window.location.origin}${res.sharePath}`;
      setCreateFeedback({
        type: 'success',
        text: `Order ${orderRef} created with unique customer card link.`,
        shareUrl: fullUrl,
      });

      setOrderRef(`FIV-${Math.floor(100000 + Math.random() * 899999)}`);
      setCustomerName('');
      setCustomerEmail('');
      setRecipientName('');
      setSenderName('');
      setMessage('');
      setOrderNotes('');
      setPhotoUrl(null);
      setSecondaryPhotoUrl(null);
      await loadDashboard();
    } catch (err) {
      setCreateFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to create order',
      });
    }
  };

  const handleToggleCardStatus = async (cardId: string, currentStatus: CardStatus) => {
    if (!token) return;
    const nextStatus: CardStatus = currentStatus === 'active' ? 'inactive' : 'active';
    await setAdminCardStatus(token, cardId, nextStatus);
    await loadDashboard();
  };

  const handleExtendCard = async (cardId: string) => {
    if (!token) return;
    await extendAdminCardExpiration(token, cardId, 90);
    await loadDashboard();
  };

  const handleConfirmDelete = async () => {
    if (!token || !deleteTarget) return;
    if (deleteTarget.type === 'card') {
      await deleteAdminCard(token, deleteTarget.id);
    } else {
      await deleteAdminOrder(token, deleteTarget.id);
    }
    setDeleteTarget(null);
    await loadDashboard();
  };

  const handleSaveEditedCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingCard) return;
    await updateAdminCard(token, editingCard.id, {
      category: editingCard.category,
      themeId: editingCard.themeId,
      cardTitle: editingCard.cardTitle,
      recipientName: editingCard.recipientName,
      senderName: editingCard.senderName,
      message: editingCard.message,
      backgroundStyle: editingCard.backgroundStyle,
      animationStyle: editingCard.animationStyle,
      musicTrack: editingCard.musicTrack,
      layoutStyle: editingCard.layoutStyle,
      fontStyle: editingCard.fontStyle,
      card3DStyle: editingCard.card3DStyle,
      language: editingCard.language,
      photoMode: editingCard.photoMode,
      photoFrame: editingCard.photoFrame,
      photoUrl: editingCard.photoUrl,
      secondaryPhotoUrl: editingCard.secondaryPhotoUrl,
    });
    setEditingCard(null);
    await loadDashboard();
  };

  const handleSaveOrderDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !detailOrder) return;
    await updateAdminOrder(token, detailOrder.id, {
      orderStatus: detailOrder.orderStatus,
      paymentStatus: detailOrder.paymentStatus,
      notes: detailOrder.notes,
      deliveryDeadline: detailOrder.deliveryDeadline,
    });
    setDetailOrder(null);
    await loadDashboard();
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingPkgSlug) return;
    const priceNum = Number(pkgPriceInput);
    const features = pkgFeaturesInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    await updatePackageTier(token, editingPkgSlug, { priceUsd: priceNum, features });
    setEditingPkgSlug(null);
    setPkgSaveMsg(`Updated ${editingPkgSlug.toUpperCase()} package pricing.`);
    setTimeout(() => setPkgSaveMsg(null), 2600);
    await loadDashboard();
  };

  const handleLogout = async () => {
    await logout();
    onNavigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="w-full border-b border-slate-200 bg-white lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="font-display text-lg font-semibold text-[#0F241B]"
            >
              FestiveLink
            </button>
            <span className="text-xs font-medium text-slate-500">Admin</span>
          </div>

          <nav aria-label="Dashboard sections" className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'orders'
                  ? 'bg-[#0F241B] text-[#F7F4EC]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Orders & Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'create'
                  ? 'bg-[#0F241B] text-[#F7F4EC]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Plus className="h-4 w-4" />
              <span>New Order & Card</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('packages')}
              className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'packages'
                  ? 'bg-[#0F241B] text-[#F7F4EC]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Package className="h-4 w-4" />
              <span>Packages</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'inquiries'
                  ? 'bg-[#0F241B] text-[#F7F4EC]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Inbox className="h-4 w-4" />
              <span>Inquiries</span>
            </button>
          </nav>

          <div className="hidden border-t border-slate-200 p-4 lg:mt-auto lg:block">
            <p className="truncate text-xs font-semibold text-slate-800">{user?.fullName}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1">
          <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
            <div className="text-sm text-slate-500">
              <span>Admin Studio</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-900">
                {activeTab === 'orders' && 'Orders & Generated Cards'}
                {activeTab === 'create' && 'Create Marketplace Order'}
                {activeTab === 'packages' && 'Package Pricing'}
                {activeTab === 'inquiries' && 'Customer Inquiries'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F241B] px-3.5 py-2 text-xs font-semibold text-[#F7F4EC] whitespace-nowrap hover:bg-[#193A2C]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create Order</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          <main className="mx-auto max-w-6xl p-6">
            {error && (
              <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* KPI Overview Strip */}
            <section aria-label="Dashboard overview metrics" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: 'Total Orders', value: stats.totalOrders },
                { label: 'Generated Cards', value: stats.totalCards },
                { label: 'Active Cards', value: stats.activeCards },
                { label: 'Expired Cards', value: stats.expiredCards },
                { label: 'Pending Orders', value: stats.pendingOrders },
                { label: 'Completed Orders', value: stats.completedOrders },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-3.5"
                >
                  <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                  <p className="font-mono mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </section>

            {/* TAB 1: ORDERS & CARDS */}
            {activeTab === 'orders' && (
              <div className="mt-8 space-y-8">
                {/* Search & Filters */}
                <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search order reference, customer, recipient, or card ID..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Filter by order status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  <select
                    aria-label="Filter by theme"
                    value={themeFilter}
                    onChange={(e) => setThemeFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    <option value="all">All Themes</option>
                    {ALL_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {getCategoryBySlug(t.category).name} · {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Orders Table */}
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Order ID</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Recipient</th>
                          <th className="px-4 py-3">Theme</th>
                          <th className="px-4 py-3">Order Status</th>
                          <th className="px-4 py-3">Created</th>
                          <th className="px-4 py-3">Card URL</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {loading ? (
                          <tr>
                            <td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-500">
                              Loading orders...
                            </td>
                          </tr>
                        ) : filteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                              No matching orders found. Create your first Fiverr or Upwork order to
                              generate a customer card URL.
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.map((order) => {
                            const theme = getThemeById(order.themeId);
                            const linkedCard = cards.find((c) => c.id === order.cardId);
                            return (
                              <tr key={order.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                                  <button
                                    type="button"
                                    onClick={() => setDetailOrder(order)}
                                    className="hover:underline"
                                  >
                                    {order.orderReference}
                                  </button>
                                  <div className="text-[11px] font-normal text-slate-500">
                                    {order.marketplaceSource.toUpperCase()} · ${order.amountUsd}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-slate-800">{order.customerName}</td>
                                <td className="px-4 py-3 font-medium text-slate-900">
                                  {order.recipientName}
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-600">
                                  <div>{theme.name}</div>
                                  <div className="text-[11px] text-slate-400">
                                    {getCategoryBySlug(order.category).name}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-xs">
                                  <span
                                    className={`font-semibold ${
                                      order.orderStatus === 'completed' ||
                                      order.orderStatus === 'delivered'
                                        ? 'text-emerald-700'
                                        : order.orderStatus === 'cancelled'
                                        ? 'text-red-700'
                                        : 'text-amber-700'
                                    }`}
                                  >
                                    {ORDER_STATUS_LABELS[order.orderStatus]}
                                  </span>
                                  <div className="text-[11px] text-slate-500">
                                    {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                                  {new Date(order.createdAt).toLocaleDateString()}
                                </td>
                                <td className="px-4 py-3">
                                  {order.cardSlug ? (
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleCopyCardUrl(order.cardSlug!)}
                                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 font-mono text-xs text-slate-700 hover:bg-slate-100"
                                        title="Copy shareable card URL"
                                      >
                                        {copiedSlug === order.cardSlug ? (
                                          <>
                                            <Check className="h-3 w-3 text-emerald-600" />
                                            <span>Copied</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-3 w-3" />
                                            <span>/card/{order.cardSlug}</span>
                                          </>
                                        )}
                                      </button>
                                      <span
                                        className={`text-[11px] font-medium ${
                                          order.cardStatus === 'active'
                                            ? 'text-emerald-700'
                                            : 'text-red-700'
                                        }`}
                                      >
                                        {order.cardStatus}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-slate-400">No card</span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    {linkedCard && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => setPreviewCard(linkedCard)}
                                          title="Preview card"
                                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                        >
                                          <Eye className="h-4 w-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingCard(linkedCard)}
                                          title="Edit card"
                                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                        >
                                          <Edit3 className="h-4 w-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleToggleCardStatus(linkedCard.id, linkedCard.status)
                                          }
                                          title={
                                            linkedCard.status === 'active'
                                              ? 'Deactivate card'
                                              : 'Activate card'
                                          }
                                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                        >
                                          <Power className="h-4 w-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleExtendCard(linkedCard.id)}
                                          title="Extend expiration +90 days"
                                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                        >
                                          <CalendarPlus className="h-4 w-4" />
                                        </button>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget({
                                          type: 'order',
                                          id: order.id,
                                          label: `Order ${order.orderReference} and its linked card`,
                                        })
                                      }
                                      title="Delete order"
                                      className="rounded p-1.5 text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Standalone Publicly Generated Cards */}
                {standaloneCards.length > 0 && (
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Direct Studio Cards ({standaloneCards.length})
                    </h2>
                    <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <tr>
                              <th className="px-4 py-3">Recipient</th>
                              <th className="px-4 py-3">Sender</th>
                              <th className="px-4 py-3">Theme</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3">Share URL</th>
                              <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {standaloneCards.map((card) => (
                              <tr key={card.id}>
                                <td className="px-4 py-3 font-medium">{card.recipientName}</td>
                                <td className="px-4 py-3 text-slate-600">{card.senderName}</td>
                                <td className="px-4 py-3 text-xs text-slate-600">
                                  {getThemeById(card.themeId).name}
                                </td>
                                <td className="px-4 py-3 text-xs font-semibold">
                                  <span
                                    className={
                                      card.status === 'active'
                                        ? 'text-emerald-700'
                                        : 'text-red-700'
                                    }
                                  >
                                    {card.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCardUrl(card.slug)}
                                    className="font-mono text-xs text-slate-700 hover:underline"
                                  >
                                    /card/{card.slug}
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewCard(card)}
                                      className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCard(card)}
                                      className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                                    >
                                      <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleCardStatus(card.id, card.status)}
                                      className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                                    >
                                      <Power className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget({
                                          type: 'card',
                                          id: card.id,
                                          label: `Card for ${card.recipientName}`,
                                        })
                                      }
                                      className="rounded p-1.5 text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CREATE ORDER + CARD */}
            {activeTab === 'create' && (
              <div className="mt-8 rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  Create Marketplace Order & Personalized Card
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter Fiverr, Upwork, or direct customer order details to automatically generate a
                  unique shareable card link.
                </p>

                <form onSubmit={handleCreateOrderSubmit} className="mt-6 space-y-6">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Order Reference
                      </label>
                      <input
                        type="text"
                        required
                        value={orderRef}
                        onChange={(e) => setOrderRef(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Marketplace Source
                      </label>
                      <select
                        value={marketplaceSource}
                        onChange={(e) =>
                          setMarketplaceSource(e.target.value as 'fiverr' | 'upwork' | 'direct')
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="fiverr">Fiverr</option>
                        <option value="upwork">Upwork</option>
                        <option value="direct">Direct Client</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Package</label>
                      <select
                        value={packageSlug}
                        onChange={(e) => setPackageSlug(e.target.value as PackageSlug)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {packages.map((p) => (
                          <option key={p.slug} value={p.slug}>
                            {p.name} (${p.priceUsd})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Customer Name
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Client username or name"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Customer Email (Optional)
                      </label>
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="Optional"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Delivery Deadline
                      </label>
                      <input
                        type="date"
                        value={deliveryDeadline}
                        onChange={(e) => setDeliveryDeadline(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Order Status
                      </label>
                      <select
                        value={orderStatus}
                        onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="delivered">Delivered</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Payment Status (Manual / Future Integration)
                      </label>
                      <select
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="pending_verification">Pending Verification</option>
                        <option value="paid">Paid (Verified)</option>
                        <option value="unpaid">Unpaid</option>
                      </select>
                    </div>
                  </div>

                  <hr className="border-slate-200" />

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Card Title
                      </label>
                      <input
                        type="text"
                        required
                        value={cardTitle}
                        onChange={(e) => setCardTitle(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Recipient Name
                      </label>
                      <input
                        type="text"
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Emma"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Sender Name
                      </label>
                      <input
                        type="text"
                        required
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Talha"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Greeting Message
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="May your Christmas be filled with happiness, love and beautiful memories."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Event</label>
                      <select
                        value={cardCategory}
                        onChange={(e) => {
                          const nextCat = e.target.value as OccasionCategorySlug;
                          const cat = getCategoryBySlug(nextCat);
                          const defTheme = getThemeById(cat.defaultThemeId);
                          setCardCategory(nextCat);
                          setThemeId(defTheme.id);
                          setCardTitle(cat.defaultTitle);
                          setBackgroundStyle(defTheme.defaultBackground);
                          setAnimationStyle(defTheme.defaultAnimation);
                          setMusicTrack(defTheme.defaultMusic);
                          setLayoutStyle(defTheme.defaultLayout);
                          setFontStyle(defTheme.defaultFont);
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {ACTIVE_OCCASIONS.map((cat) => (
                          <option key={cat.slug} value={cat.slug}>
                            {cat.emoji} {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Theme</label>
                      <select
                        value={themeId}
                        onChange={(e) => {
                          const nextTheme = getThemeById(e.target.value);
                          setThemeId(nextTheme.id);
                          setBackgroundStyle(nextTheme.defaultBackground);
                          setAnimationStyle(nextTheme.defaultAnimation);
                          setMusicTrack(nextTheme.defaultMusic);
                          setLayoutStyle(nextTheme.defaultLayout);
                          setFontStyle(nextTheme.defaultFont);
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {getThemesByCategory(cardCategory).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Animation
                      </label>
                      <select
                        value={animationStyle}
                        onChange={(e) => setAnimationStyle(e.target.value as AnimationStyle)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="snowfall">Snowfall &amp; Lights</option>
                        <option value="confetti-burst">3D Birthday Confetti</option>
                        <option value="floral-petals">3D Drifting Petals</option>
                        <option value="floating-hearts">Floating Hearts</option>
                        <option value="lantern-glow">Swinging Lanterns</option>
                        <option value="golden-embers">Golden Embers</option>
                        <option value="fireworks-sparkle">Starburst Fireworks</option>
                        <option value="3d-ribbons">3D Ribbons</option>
                        <option value="twinkle-lights">Twinkle Lights</option>
                        <option value="festive-aurora">Festive Aurora</option>
                        <option value="calm-minimal">Calm Minimal</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Music</label>
                      <select
                        value={musicTrack}
                        onChange={(e) => setMusicTrack(e.target.value as MusicTrackId)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {(Object.keys(MUSIC_TRACK_LABELS) as MusicTrackId[]).map((k) => (
                          <option key={k} value={k}>
                            {MUSIC_TRACK_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Card Design Layout
                      </label>
                      <select
                        value={layoutStyle}
                        onChange={(e) => setLayoutStyle(e.target.value as CardLayoutStyle)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {(Object.keys(LAYOUT_STYLE_LABELS) as CardLayoutStyle[]).map((k) => (
                          <option key={k} value={k}>
                            {LAYOUT_STYLE_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Typography Style
                      </label>
                      <select
                        value={fontStyle}
                        onChange={(e) => setFontStyle(e.target.value as CardFontStyle)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {(Object.keys(FONT_STYLE_LABELS) as CardFontStyle[]).map((k) => (
                          <option key={k} value={k}>
                            {FONT_STYLE_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        3D Card Experience
                      </label>
                      <select
                        value={card3DStyle}
                        onChange={(e) => setCard3DStyle(e.target.value as Card3DStyle)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {(Object.keys(CARD_3D_STYLE_LABELS) as Card3DStyle[]).map((k) => (
                          <option key={k} value={k}>
                            {CARD_3D_STYLE_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Photo Frame &amp; Language
                      </label>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        <select
                          value={photoFrame}
                          onChange={(e) => setPhotoFrame(e.target.value as PhotoFrameStyle)}
                          className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                        >
                          {(Object.keys(PHOTO_FRAME_LABELS) as PhotoFrameStyle[]).map((fk) => (
                            <option key={fk} value={fk}>
                              {PHOTO_FRAME_LABELS[fk]}
                            </option>
                          ))}
                        </select>
                        <select
                          value={language}
                          onChange={(e) => setLanguage(e.target.value as CardLanguage)}
                          className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                        >
                          <option value="en">English</option>
                          <option value="ur">Urdu (اردو)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Link Validity (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={3650}
                        value={expirationDays}
                        onChange={(e) => setExpirationDays(Number(e.target.value) || 90)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Optional Customer Photo (JPEG/PNG/WebP, max 5 MB)
                      </label>
                      <div className="mt-1 flex items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                          <Upload className="h-4 w-4" />
                          <span>{uploadingPhoto ? 'Uploading...' : 'Upload Image'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => handleUploadPhoto(e, 'create')}
                            className="sr-only"
                          />
                        </label>
                        {photoUrl && (
                          <span className="text-xs text-emerald-700">Photo attached</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Internal Order Notes
                    </label>
                    <textarea
                      rows={2}
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Marketplace chat notes, revision requests..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  {createFeedback && (
                    <div
                      className={`rounded-lg border p-4 text-sm ${
                        createFeedback.type === 'success'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      <p className="font-medium">{createFeedback.text}</p>
                      {createFeedback.shareUrl && (
                        <p className="mt-1 font-mono text-xs break-all">{createFeedback.shareUrl}</p>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={uploadingPhoto}
                    className="rounded-lg bg-[#0F241B] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC] hover:bg-[#193A2C]"
                  >
                    Create Order & Generate Unique Card URL
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: PACKAGES EDITOR */}
            {activeTab === 'packages' && (
              <div className="mt-8 space-y-4">
                {pkgSaveMsg && (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                    {pkgSaveMsg}
                  </p>
                )}
                <div className="grid gap-6 lg:grid-cols-3">
                  {packages.map((pkg) => (
                    <div key={pkg.slug} className="rounded-lg border border-slate-200 bg-white p-6">
                      <div className="flex items-baseline justify-between">
                        <h3 className="font-display text-xl font-semibold">{pkg.name}</h3>
                        <span className="font-mono text-2xl font-semibold tabular-nums">
                          ${pkg.priceUsd}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{pkg.audienceLabel}</p>
                      <ul className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-700">
                        {pkg.features.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPkgSlug(pkg.slug);
                          setPkgPriceInput(String(pkg.priceUsd));
                          setPkgFeaturesInput(pkg.features.join('\n'));
                        }}
                        className="mt-5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Edit Price & Features
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: INQUIRIES */}
            {activeTab === 'inquiries' && (
              <div className="mt-8 rounded-lg border border-slate-200 bg-white">
                {inquiries.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No customer inquiries submitted yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {inquiries.map((inq) => (
                      <div key={inq.id} className="p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">
                            {inq.name} · {inq.email}
                          </span>
                          <span>
                            {inq.occasion} · {new Date(inq.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-700">{inq.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Order Details Modal */}
      {detailOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleSaveOrderDetails}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-semibold">
                Order {detailOrder.orderReference}
              </h3>
              <button type="button" onClick={() => setDetailOrder(null)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-sm">
              <p className="text-slate-600">
                Customer: <strong className="text-slate-900">{detailOrder.customerName}</strong> ·
                Package: <strong className="text-slate-900">{detailOrder.packageSlug}</strong>
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Order Status</label>
                  <select
                    value={detailOrder.orderStatus}
                    onChange={(e) =>
                      setDetailOrder({
                        ...detailOrder,
                        orderStatus: e.target.value as OrderStatus,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Payment Status
                  </label>
                  <select
                    value={detailOrder.paymentStatus}
                    onChange={(e) =>
                      setDetailOrder({
                        ...detailOrder,
                        paymentStatus: e.target.value as PaymentStatus,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="unpaid">Unpaid</option>
                    <option value="pending_verification">Pending Verification</option>
                    <option value="paid">Paid (Verified)</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Notes</label>
                <textarea
                  rows={3}
                  value={detailOrder.notes}
                  onChange={(e) => setDetailOrder({ ...detailOrder, notes: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0F241B] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Order Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Card Modal */}
      {editingCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
        >
          <form
            onSubmit={handleSaveEditedCard}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-semibold">
                Edit Card /card/{editingCard.slug}
              </h3>
              <button type="button" onClick={() => setEditingCard(null)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Card Title</label>
                <input
                  type="text"
                  required
                  value={editingCard.cardTitle}
                  onChange={(e) => setEditingCard({ ...editingCard, cardTitle: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Recipient</label>
                  <input
                    type="text"
                    required
                    value={editingCard.recipientName}
                    onChange={(e) =>
                      setEditingCard({ ...editingCard, recipientName: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Sender</label>
                  <input
                    type="text"
                    required
                    value={editingCard.senderName}
                    onChange={(e) => setEditingCard({ ...editingCard, senderName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Message</label>
                <textarea
                  rows={3}
                  required
                  value={editingCard.message}
                  onChange={(e) => setEditingCard({ ...editingCard, message: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Event</label>
                  <select
                    value={editingCard.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as OccasionCategorySlug;
                      const defTheme = getThemesByCategory(nextCat)[0];
                      setEditingCard({
                        ...editingCard,
                        category: nextCat,
                        themeId: defTheme.id,
                        animationStyle: defTheme.defaultAnimation,
                        musicTrack: defTheme.defaultMusic,
                        layoutStyle: defTheme.defaultLayout,
                        fontStyle: defTheme.defaultFont,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {ACTIVE_OCCASIONS.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.emoji} {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Theme</label>
                  <select
                    value={editingCard.themeId}
                    onChange={(e) => {
                      const nextTheme = getThemeById(e.target.value);
                      setEditingCard({
                        ...editingCard,
                        themeId: nextTheme.id,
                        layoutStyle: nextTheme.defaultLayout,
                        fontStyle: nextTheme.defaultFont,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {getThemesByCategory(editingCard.category).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Layout</label>
                  <select
                    value={editingCard.layoutStyle || getThemeById(editingCard.themeId).defaultLayout}
                    onChange={(e) =>
                      setEditingCard({
                        ...editingCard,
                        layoutStyle: e.target.value as CardLayoutStyle,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {(Object.keys(LAYOUT_STYLE_LABELS) as CardLayoutStyle[]).map((k) => (
                      <option key={k} value={k}>
                        {LAYOUT_STYLE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Font Style</label>
                  <select
                    value={editingCard.fontStyle || getThemeById(editingCard.themeId).defaultFont}
                    onChange={(e) =>
                      setEditingCard({
                        ...editingCard,
                        fontStyle: e.target.value as CardFontStyle,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {(Object.keys(FONT_STYLE_LABELS) as CardFontStyle[]).map((k) => (
                      <option key={k} value={k}>
                        {FONT_STYLE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Music</label>
                  <select
                    value={editingCard.musicTrack}
                    onChange={(e) =>
                      setEditingCard({
                        ...editingCard,
                        musicTrack: e.target.value as MusicTrackId,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {(Object.keys(MUSIC_TRACK_LABELS) as MusicTrackId[]).map((k) => (
                      <option key={k} value={k}>
                        {MUSIC_TRACK_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0F241B] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Card
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Preview Card Modal */}
      {previewCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4"
        >
          <div className="w-full max-w-2xl">
            <div className="mb-3 flex items-center justify-between text-white">
              <button
                type="button"
                onClick={() => {
                  const target = `/card/${previewCard.slug}`;
                  setPreviewCard(null);
                  onNavigate(target);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Public URL (/card/{previewCard.slug})</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                className="rounded-lg border border-white/25 px-3 py-1 text-xs"
              >
                Close
              </button>
            </div>
            <AnimatedCardView
              category={previewCard.category}
              themeId={previewCard.themeId}
              cardTitle={previewCard.cardTitle}
              recipientName={previewCard.recipientName}
              senderName={previewCard.senderName}
              message={previewCard.message}
              backgroundStyle={previewCard.backgroundStyle}
              animationStyle={previewCard.animationStyle}
              musicTrack={previewCard.musicTrack}
              layoutStyle={previewCard.layoutStyle}
              fontStyle={previewCard.fontStyle}
              card3DStyle={previewCard.card3DStyle}
              language={previewCard.language}
              photoMode={previewCard.photoMode}
              photoFrame={previewCard.photoFrame}
              photoUrl={previewCard.photoUrl}
              secondaryPhotoUrl={previewCard.secondaryPhotoUrl}
              shareUrl={`${window.location.origin}/card/${previewCard.slug}`}
            />
          </div>
        </div>
      )}

      {/* Package Edit Modal */}
      {editingPkgSlug && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form onSubmit={handleSavePackage} className="w-full max-w-md rounded-xl bg-white p-6">
            <h3 className="font-display text-lg font-semibold">
              Edit {editingPkgSlug.toUpperCase()} Package
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Price (USD)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={pkgPriceInput}
                  onChange={(e) => setPkgPriceInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Features (one per line)
                </label>
                <textarea
                  rows={5}
                  required
                  value={pkgFeaturesInput}
                  onChange={(e) => setPkgFeaturesInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPkgSlug(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0F241B] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Package
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-slate-900">Confirm Deletion</h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to permanently delete <strong>{deleteTarget.label}</strong>?
              This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
