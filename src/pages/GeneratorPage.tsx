import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Heart,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  AnimationStyle,
  BackgroundStyle,
  BulkCardResult,
  Card3DStyle,
  CardFontStyle,
  CardLanguage,
  CardLayoutStyle,
  MusicTrackId,
  OccasionCategorySlug,
  PhotoFrameStyle,
  PhotoMode,
} from '../types';
import { getThemeById, getThemesByCategory } from '../templates/allThemes';
import { ACTIVE_OCCASIONS, getCategoryBySlug } from '../templates/categories';
import { bulkCreatePublicCards, createPublicCard, uploadCardPhoto } from '../services/apiClient';
import {
  bulkCardsSchema,
  cardCustomizationSchema,
  validateImageFileClient,
} from '../utils/validation';
import {
  downloadBulkZipPack,
  downloadCsvLinks,
  parseGuestListText,
} from '../utils/bulkDownload';
import { MUSIC_TRACK_LABELS } from '../utils/musicSynthesizer';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import {
  AnimatedCardView,
  FONT_STYLE_LABELS,
  LAYOUT_STYLE_LABELS,
} from '../components/AnimatedCardView';
import { PHOTO_FRAME_LABELS } from '../components/PhotoFrameGallery';
import { CARD_3D_STYLE_LABELS } from '../components/Card3DWrapper';

interface GeneratorPageProps {
  onNavigate: (path: string) => void;
  initialCategory?: OccasionCategorySlug;
  initialThemeId?: string;
  initialMode?: 'single' | 'bulk';
}

export const ANIMATION_LABELS: Record<AnimationStyle, string> = {
  snowfall: 'Snowfall & Lights',
  'confetti-burst': '3D Birthday Confetti',
  'floral-petals': '3D Drifting Petals',
  'floating-hearts': 'Floating Hearts',
  'lantern-glow': 'Swinging Lanterns & Starlight',
  'golden-embers': 'Warm Golden Embers',
  'fireworks-sparkle': 'Starburst Fireworks',
  '3d-ribbons': '3D Celebration Ribbons',
  'twinkle-lights': 'Twinkling Lights Only',
  'festive-aurora': 'Full Festive Aurora',
  'calm-minimal': 'Calm Minimal',
};

const SAMPLE_WEDDING_GUESTS = [
  'Ahmed & Sara Khan',
  'Bilal & Ayesha Siddiqui',
  'Uncle Tariq & Family',
  'Zainab Malik',
  'Usman & Hina Qureshi',
  'Dr. Imran & Mrs. Nadia',
  'Hamza Sheikh',
  'Mrs. Fatima Raza & Family',
].join('\n');

export const GeneratorPage: React.FC<GeneratorPageProps> = ({
  onNavigate,
  initialCategory,
  initialThemeId,
  initialMode,
}) => {
  const effectiveStartCat = initialMode === 'bulk' && !initialCategory ? 'wedding' : initialCategory;
  const startTheme = initialThemeId
    ? getThemeById(initialThemeId)
    : getThemeById(getCategoryBySlug(effectiveStartCat || 'christmas').defaultThemeId);
  const startCategorySlug = effectiveStartCat || startTheme.category || 'christmas';
  const startCategory = getCategoryBySlug(startCategorySlug);
  const startIsUrdu = startTheme.language === 'ur' || startTheme.defaultFont === 'urdu-nastaliq';

  const [mode, setMode] = useState<'single' | 'bulk'>(initialMode || 'single');
  const [category, setCategory] = useState<OccasionCategorySlug>(startCategorySlug);
  const [themeId, setThemeId] = useState<string>(startTheme.id);
  const [language, setLanguage] = useState<CardLanguage>(startIsUrdu ? 'ur' : 'en');
  const [cardTitle, setCardTitle] = useState(
    startIsUrdu ? startCategory.urduDefaultTitle : startCategory.defaultTitle
  );
  const [recipientName, setRecipientName] = useState(
    startIsUrdu
      ? startCategorySlug === 'wedding'
        ? 'سارہ اور عامر'
        : 'عائشہ'
      : startCategorySlug === 'wedding'
      ? 'Sarah & Amir'
      : 'Emma'
  );
  const [senderName, setSenderName] = useState(startIsUrdu ? 'طلحہ' : 'Talha');
  const [message, setMessage] = useState(
    startIsUrdu ? startCategory.urduDefaultMessage : startCategory.defaultMessage
  );
  const [backgroundStyle, setBackgroundStyle] = useState<BackgroundStyle>(
    startTheme.defaultBackground
  );
  const [animationStyle, setAnimationStyle] = useState<AnimationStyle>(
    startTheme.defaultAnimation
  );
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>(startTheme.defaultMusic);
  const [layoutStyle, setLayoutStyle] = useState<CardLayoutStyle>(startTheme.defaultLayout);
  const [fontStyle, setFontStyle] = useState<CardFontStyle>(startTheme.defaultFont);
  const [card3DStyle, setCard3DStyle] = useState<Card3DStyle>(
    startTheme.default3DStyle || 'floating-3d'
  );

  // Photo studio (Single or Couple + 12 frames)
  const [photoMode, setPhotoMode] = useState<PhotoMode>('single');
  const [photoFrame, setPhotoFrame] = useState<PhotoFrameStyle>(
    startCategorySlug === 'wedding' ? 'interlocking-circles' : 'classic-mat'
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [secondaryPhotoUrl, setSecondaryPhotoUrl] = useState<string | null>(null);

  // Theme catalog filtering inside studio (cleanly manages 52+ themes per festival)
  const [themeSearch, setThemeSearch] = useState('');
  const [themeToneFilter, setThemeToneFilter] = useState<'all' | 'urdu' | 'light' | 'dark'>('all');

  // Bulk wedding guest list state
  const [guestListText, setGuestListText] = useState(SAMPLE_WEDDING_GUESTS);
  const [bulkResults, setBulkResults] = useState<BulkCardResult[]>([]);
  const [copiedAllBulk, setCopiedAllBulk] = useState(false);

  const [uploadingPhoto, setUploadingPhoto] = useState<'primary' | 'secondary' | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [generatedPath, setGeneratedPath] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedBulkSlug, setCopiedBulkSlug] = useState<string | null>(null);

  const categoryThemes = useMemo(() => getThemesByCategory(category), [category]);

  const filteredCategoryThemes = useMemo(() => {
    const q = themeSearch.trim().toLowerCase();
    return categoryThemes.filter((t) => {
      if (themeToneFilter === 'urdu' && t.language !== 'ur') return false;
      if (themeToneFilter === 'light' && !t.palette.isLight) return false;
      if (themeToneFilter === 'dark' && t.palette.isLight) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [categoryThemes, themeSearch, themeToneFilter]);

  const parsedGuests = useMemo(() => parseGuestListText(guestListText), [guestListText]);

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
    if (initialThemeId) {
      const t = getThemeById(initialThemeId);
      const cat = getCategoryBySlug(t.category);
      const isUr = t.language === 'ur' || t.defaultFont === 'urdu-nastaliq';
      setCategory(t.category);
      setThemeId(t.id);
      setLanguage(isUr ? 'ur' : 'en');
      setCardTitle(isUr ? cat.urduDefaultTitle : cat.defaultTitle);
      setMessage(isUr ? cat.urduDefaultMessage : cat.defaultMessage);
      setBackgroundStyle(t.defaultBackground);
      setAnimationStyle(t.defaultAnimation);
      setMusicTrack(t.defaultMusic);
      setLayoutStyle(t.defaultLayout);
      setFontStyle(t.defaultFont);
      setCard3DStyle(t.default3DStyle || 'floating-3d');
    } else if (initialCategory || initialMode === 'bulk') {
      const targetSlug = initialCategory || 'wedding';
      const cat = getCategoryBySlug(targetSlug);
      const t = getThemeById(cat.defaultThemeId);
      setCategory(cat.slug);
      setThemeId(t.id);
      setLanguage('en');
      setCardTitle(cat.defaultTitle);
      setMessage(cat.defaultMessage);
      setBackgroundStyle(t.defaultBackground);
      setAnimationStyle(t.defaultAnimation);
      setMusicTrack(t.defaultMusic);
      setLayoutStyle(t.defaultLayout);
      setFontStyle(t.defaultFont);
      setCard3DStyle(t.default3DStyle || 'floating-3d');
      if (targetSlug === 'wedding') {
        setPhotoFrame('interlocking-circles');
      }
    }
  }, [initialCategory, initialThemeId, initialMode]);

  const handleOccasionChange = (nextCategory: OccasionCategorySlug) => {
    const cat = getCategoryBySlug(nextCategory);
    const defaultTheme = getThemeById(cat.defaultThemeId);
    const isUr = language === 'ur';
    setCategory(nextCategory);
    setThemeId(defaultTheme.id);
    setCardTitle(isUr ? cat.urduDefaultTitle : cat.defaultTitle);
    setMessage(isUr ? cat.urduDefaultMessage : cat.defaultMessage);
    setRecipientName(
      isUr
        ? nextCategory === 'wedding'
          ? 'سارہ اور عامر'
          : 'عائشہ'
        : nextCategory === 'wedding'
        ? 'Sarah & Amir'
        : 'Emma'
    );
    setBackgroundStyle(defaultTheme.defaultBackground);
    setAnimationStyle(defaultTheme.defaultAnimation);
    setMusicTrack(defaultTheme.defaultMusic);
    setLayoutStyle(defaultTheme.defaultLayout);
    setFontStyle(isUr ? 'urdu-nastaliq' : defaultTheme.defaultFont);
    setCard3DStyle(defaultTheme.default3DStyle || 'floating-3d');
    if (nextCategory === 'wedding') {
      setPhotoFrame('interlocking-circles');
    }
    setThemeSearch('');
    setThemeToneFilter('all');
    setBulkResults([]);
  };

  const handleLanguageSwitch = (nextLang: CardLanguage) => {
    setLanguage(nextLang);
    const cat = getCategoryBySlug(category);
    const t = getThemeById(themeId);
    if (nextLang === 'ur') {
      setCardTitle(cat.urduDefaultTitle);
      setMessage(cat.urduDefaultMessage);
      setFontStyle('urdu-nastaliq');
      if (recipientName === 'Emma' || recipientName === 'Sarah & Amir') {
        setRecipientName(category === 'wedding' ? 'سارہ اور عامر' : 'عائشہ');
      }
      if (senderName === 'Talha') {
        setSenderName('طلحہ');
      }
    } else {
      setCardTitle(cat.defaultTitle);
      setMessage(cat.defaultMessage);
      setFontStyle(t.defaultFont === 'urdu-nastaliq' ? 'editorial-serif' : t.defaultFont);
      if (recipientName === 'عائشہ' || recipientName === 'سارہ اور عامر') {
        setRecipientName(category === 'wedding' ? 'Sarah & Amir' : 'Emma');
      }
      if (senderName === 'طلحہ') {
        setSenderName('Talha');
      }
    }
  };

  const handleThemeSelect = (nextThemeId: string) => {
    const theme = getThemeById(nextThemeId);
    const themeIsUr = theme.language === 'ur' || theme.defaultFont === 'urdu-nastaliq';
    const cat = getCategoryBySlug(category);
    setThemeId(theme.id);
    setBackgroundStyle(theme.defaultBackground);
    setAnimationStyle(theme.defaultAnimation);
    setMusicTrack(theme.defaultMusic);
    setLayoutStyle(theme.defaultLayout);
    setFontStyle(theme.defaultFont);
    setCard3DStyle(theme.default3DStyle || 'floating-3d');

    if (themeIsUr && language !== 'ur') {
      setLanguage('ur');
      setCardTitle(cat.urduDefaultTitle);
      setMessage(cat.urduDefaultMessage);
    } else if (!themeIsUr && language === 'ur' && theme.language !== 'ur') {
      setLanguage('en');
      setCardTitle(cat.defaultTitle);
      setMessage(cat.defaultMessage);
    }
  };

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 'primary' | 'secondary'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    const check = validateImageFileClient(file);
    if (!check.valid) {
      setPhotoError(check.error || 'Invalid image file.');
      return;
    }

    setUploadingPhoto(slot);
    try {
      const uploadedUrl = await uploadCardPhoto(file);
      if (slot === 'primary') {
        setPhotoUrl(uploadedUrl);
      } else {
        setSecondaryPhotoUrl(uploadedUrl);
      }
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingPhoto(null);
    }
  };

  const handleGuestFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const guests = parseGuestListText(text);
    if (guests.length > 0) {
      setGuestListText(guests.join('\n'));
    }
  };

  const handleReset = () => {
    const cat = getCategoryBySlug(category);
    const defaultTheme = getThemeById(cat.defaultThemeId);
    setThemeId(defaultTheme.id);
    setLanguage('en');
    setCardTitle(cat.defaultTitle);
    setRecipientName(category === 'wedding' ? 'Sarah & Amir' : 'Emma');
    setSenderName('Talha');
    setMessage(cat.defaultMessage);
    setBackgroundStyle(defaultTheme.defaultBackground);
    setAnimationStyle(defaultTheme.defaultAnimation);
    setMusicTrack(defaultTheme.defaultMusic);
    setLayoutStyle(defaultTheme.defaultLayout);
    setFontStyle(defaultTheme.defaultFont);
    setCard3DStyle(defaultTheme.default3DStyle || 'floating-3d');
    setPhotoMode('single');
    setPhotoFrame(category === 'wedding' ? 'interlocking-circles' : 'classic-mat');
    setPhotoUrl(null);
    setSecondaryPhotoUrl(null);
    setPhotoError(null);
    setFormError(null);
    setGeneratedUrl(null);
    setGeneratedPath(null);
    setBulkResults([]);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (mode === 'bulk') {
      setBulkResults([]);
      if (parsedGuests.length === 0) {
        setFormError('Please add at least one guest name to generate invitations.');
        return;
      }
      if (parsedGuests.length > 100) {
        setFormError('Maximum 100 guests can be generated per batch. Split into two batches if needed.');
        return;
      }

      const parsed = bulkCardsSchema.safeParse({
        category,
        themeId,
        cardTitle,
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
        expirationDays: 90,
        recipients: parsedGuests,
      });

      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message || 'Please check your invitation details.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await bulkCreatePublicCards(parsed.data);
        setBulkResults(res.cards);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Failed to generate bulk cards.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Single Card Generation
    setGeneratedUrl(null);
    const parsed = cardCustomizationSchema.safeParse({
      category,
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
      expirationDays: 90,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please check your card inputs.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createPublicCard(parsed.data);
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      setGeneratedPath(res.sharePath);
      setGeneratedUrl(`${origin}${res.sharePath}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to generate card.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyGenerated = async () => {
    if (!generatedUrl) return;
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignored
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://festivelink.studio';
  const activeTheme = getThemeById(themeId);
  const previewRecipientName =
    mode === 'bulk' ? parsedGuests[0] || recipientName || 'Respected Guest' : recipientName;

  const handleCopyAllBulk = async () => {
    if (bulkResults.length === 0) return;
    const text = bulkResults
      .map((item) => `${item.recipientName}: ${origin}${item.sharePath}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAllBulk(true);
      setTimeout(() => setCopiedAllBulk(false), 2200);
    } catch {
      // Ignored
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1310] text-[#F7F4EC]">
      <Navbar currentPath="/create" onNavigate={onNavigate} variant="dark" />

      <main className="mx-auto max-w-6xl px-6 py-10 lg:py-14">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#E8C56E] uppercase">
              Interactive 3D Card Studio · 300+ Themes
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl">
              {mode === 'bulk'
                ? 'Bulk Wedding Guest Invitations'
                : `Customize Your ${getCategoryBySlug(category).name} Card`}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-lg border border-white/15 bg-[#111C18] p-1">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'single'
                    ? 'bg-[#C9A24D] text-[#0B1310]'
                    : 'text-[#CFC9B9] hover:text-white'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Single Card</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('bulk');
                  if (category !== 'wedding') {
                    handleOccasionChange('wedding');
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'bulk'
                    ? 'bg-[#C9A24D] text-[#0B1310]'
                    : 'text-[#CFC9B9] hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Bulk Wedding Invites</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPreviewModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F7F4EC] whitespace-nowrap hover:bg-white/10"
            >
              <Eye className="h-4 w-4" />
              <span>Preview Card</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#BDB7A7] whitespace-nowrap hover:border-white/30 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-12">
          {/* LEFT: Customization Form */}
          <form
            onSubmit={handleGenerate}
            className="space-y-6 rounded-xl border border-white/10 bg-[#111C18] p-6 sm:p-7 lg:col-span-5"
          >
            {/* Event / Occasion Selector */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold tracking-wide text-[#E8C56E] uppercase">
                  Celebration Event
                </label>
                {/* English / Urdu Switch */}
                <div className="inline-flex rounded-md border border-white/15 bg-black/25 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleLanguageSwitch('en')}
                    className={`rounded px-2 py-0.5 font-semibold ${
                      language === 'en' ? 'bg-[#C9A24D] text-[#0B1310]' : 'text-[#CFC9B9]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageSwitch('ur')}
                    className={`rounded px-2 py-0.5 font-semibold ${
                      language === 'ur' ? 'bg-[#C9A24D] text-[#0B1310]' : 'text-[#CFC9B9]'
                    }`}
                  >
                    اردو (Urdu)
                  </button>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ACTIVE_OCCASIONS.map((cat) => {
                  const selected = category === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => handleOccasionChange(cat.slug)}
                      className={`rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#C9A24D] bg-[#C9A24D]/15 text-white'
                          : 'border-white/10 bg-black/20 text-[#CFC9B9] hover:border-white/25'
                      }`}
                    >
                      <span className="mr-1.5" aria-hidden="true">
                        {cat.emoji}
                      </span>
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Searchable Theme Picker (52 themes per festival) */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold tracking-wide text-[#E8C56E] uppercase">
                  {getCategoryBySlug(category).name} Themes ({categoryThemes.length})
                </label>
                <span className="text-[11px] text-[#A59F90]">
                  Active: {activeTheme.name}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[140px]">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#A59F90]" />
                  <input
                    type="search"
                    value={themeSearch}
                    onChange={(e) => setThemeSearch(e.target.value)}
                    placeholder={`Search ${categoryThemes.length} themes...`}
                    aria-label="Search themes"
                    className="w-full rounded-lg border border-white/15 bg-[#0A110E] py-1.5 pr-2.5 pl-8 text-xs text-white placeholder:text-[#7D7869] focus:border-[#C9A24D] focus:outline-none"
                  />
                </div>
                <div className="flex gap-1 text-[11px]">
                  {(
                    [
                      ['all', 'All'],
                      ['urdu', 'اردو'],
                      ['light', 'Light'],
                      ['dark', 'Dark'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setThemeToneFilter(val)}
                      className={`rounded-md border px-2 py-1 font-medium transition-colors ${
                        themeToneFilter === val
                          ? 'border-[#C9A24D] bg-[#C9A24D] text-[#0B1310]'
                          : 'border-white/10 bg-black/20 text-[#CFC9B9]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredCategoryThemes.map((t) => {
                  const selected = themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleThemeSelect(t.id)}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[#C9A24D] bg-[#C9A24D]/15 text-white'
                          : 'border-white/10 bg-black/20 text-[#CFC9B9] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold">{t.name}</p>
                        <div className="flex shrink-0 items-center gap-1">
                          <span
                            className="h-3 w-3 rounded-full border border-white/25"
                            style={{ backgroundColor: t.palette.cardSurface }}
                          />
                          <span
                            className="h-3 w-3 rounded-full border border-white/25"
                            style={{ backgroundColor: t.palette.accentColor }}
                          />
                        </div>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#A59F90]">{t.subtitle}</p>
                    </button>
                  );
                })}
                {filteredCategoryThemes.length === 0 && (
                  <p className="col-span-2 py-4 text-center text-xs text-[#A59F90]">
                    No themes match this filter.
                  </p>
                )}
              </div>
            </div>

            {/* BULK GUEST LIST OR SINGLE RECIPIENT */}
            {mode === 'bulk' ? (
              <div className="rounded-xl border border-[#C9A24D]/35 bg-[#0A110E] p-4">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="guest-list-input" className="text-xs font-semibold text-[#E8C56E]">
                    Invited Wedding Guests List ({parsedGuests.length}/100)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGuestListText(SAMPLE_WEDDING_GUESTS)}
                      className="text-[11px] font-medium text-[#CFC9B9] underline hover:text-white"
                    >
                      Load 8 Sample Guests
                    </button>
                    <label className="cursor-pointer rounded border border-white/20 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/10">
                      Import CSV/TXT
                      <input
                        type="file"
                        accept=".csv,.txt"
                        onChange={handleGuestFileImport}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <textarea
                  id="guest-list-input"
                  rows={5}
                  value={guestListText}
                  onChange={(e) => setGuestListText(e.target.value)}
                  placeholder={'Enter one guest or family per line, e.g.\nAhmed & Sara Khan\nUncle Tariq & Family\nDr. Imran & Mrs. Nadia'}
                  className="mt-2 w-full rounded-lg border border-white/15 bg-[#111C18] px-3 py-2 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-[#A59F90]">
                  Separate names with new lines or commas. Each guest receives a private personalized
                  URL + downloadable HTML card.
                </p>
              </div>
            ) : null}

            {/* Card Title */}
            <div>
              <label htmlFor="card-title" className="block text-xs font-semibold text-[#E4DFD3]">
                Card Title
              </label>
              <input
                id="card-title"
                type="text"
                required
                dir={language === 'ur' ? 'rtl' : 'ltr'}
                maxLength={100}
                value={cardTitle}
                onChange={(e) => setCardTitle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
              />
            </div>

            {/* Recipient & Sender */}
            <div className={`grid gap-4 ${mode === 'bulk' ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
              {mode === 'single' && (
                <div>
                  <label
                    htmlFor="recipient-name"
                    className="block text-xs font-semibold text-[#E4DFD3]"
                  >
                    Recipient’s Name
                  </label>
                  <input
                    id="recipient-name"
                    type="text"
                    required
                    dir={language === 'ur' ? 'rtl' : 'ltr'}
                    maxLength={80}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="sender-name" className="block text-xs font-semibold text-[#E4DFD3]">
                  Sender / Family Name
                </label>
                <input
                  id="sender-name"
                  type="text"
                  required
                  dir={language === 'ur' ? 'rtl' : 'ltr'}
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                />
              </div>
            </div>

            {/* Personal Message */}
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="greeting-message" className="text-xs font-semibold text-[#E4DFD3]">
                  Personal Greeting Message
                </label>
                <span className="font-mono text-[11px] text-[#9D9788] tabular-nums">
                  {message.length}/800
                </span>
              </div>
              <textarea
                id="greeting-message"
                required
                rows={4}
                dir={language === 'ur' ? 'rtl' : 'ltr'}
                maxLength={800}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
              />
            </div>

            {/* 3D Experience & Layout */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="card-3d-style" className="block text-xs font-semibold text-[#E4DFD3]">
                  3D Card Experience
                </label>
                <select
                  id="card-3d-style"
                  value={card3DStyle}
                  onChange={(e) => setCard3DStyle(e.target.value as Card3DStyle)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                >
                  {(Object.keys(CARD_3D_STYLE_LABELS) as Card3DStyle[]).map((key) => (
                    <option key={key} value={key}>
                      {CARD_3D_STYLE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="layout-style" className="block text-xs font-semibold text-[#E4DFD3]">
                  Card Design Layout (10)
                </label>
                <select
                  id="layout-style"
                  value={layoutStyle}
                  onChange={(e) => setLayoutStyle(e.target.value as CardLayoutStyle)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                >
                  {(Object.keys(LAYOUT_STYLE_LABELS) as CardLayoutStyle[]).map((key) => (
                    <option key={key} value={key}>
                      {LAYOUT_STYLE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Typography & Background */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="font-style" className="block text-xs font-semibold text-[#E4DFD3]">
                  Typography Style
                </label>
                <select
                  id="font-style"
                  value={fontStyle}
                  onChange={(e) => setFontStyle(e.target.value as CardFontStyle)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                >
                  {(Object.keys(FONT_STYLE_LABELS) as CardFontStyle[]).map((key) => (
                    <option key={key} value={key}>
                      {FONT_STYLE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bg-style" className="block text-xs font-semibold text-[#E4DFD3]">
                  Background Finish
                </label>
                <select
                  id="bg-style"
                  value={backgroundStyle}
                  onChange={(e) => setBackgroundStyle(e.target.value as BackgroundStyle)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                >
                  <option value="velvet-gradient">Velvet Satin</option>
                  <option value="starry-night">Starry Night</option>
                  <option value="frosted-linen">Frosted Pearl</option>
                  <option value="candlelit-bokeh">Candlelit Bokeh</option>
                </select>
              </div>
            </div>

            {/* Animation & Music */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="anim-style" className="block text-xs font-semibold text-[#E4DFD3]">
                  Animation Style
                </label>
                <select
                  id="anim-style"
                  value={animationStyle}
                  onChange={(e) => setAnimationStyle(e.target.value as AnimationStyle)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                >
                  {(Object.keys(ANIMATION_LABELS) as AnimationStyle[]).map((key) => (
                    <option key={key} value={key}>
                      {ANIMATION_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="music-track" className="block text-xs font-semibold text-[#E4DFD3]">
                  Background Music
                </label>
                <select
                  id="music-track"
                  value={musicTrack}
                  onChange={(e) => setMusicTrack(e.target.value as MusicTrackId)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0A110E] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                >
                  {(Object.keys(MUSIC_TRACK_LABELS) as MusicTrackId[]).map((trackKey) => (
                    <option key={trackKey} value={trackKey}>
                      {MUSIC_TRACK_LABELS[trackKey]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Photo Upload: Single or Couple + 12 Frames */}
            <div className="rounded-xl border border-white/10 bg-[#0A110E] p-4">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold tracking-wide text-[#E8C56E] uppercase">
                  Photos &amp; 12 Decorative Frames
                </label>
                <div className="inline-flex rounded-md border border-white/15 bg-black/40 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPhotoMode('single')}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                      photoMode === 'single' ? 'bg-[#C9A24D] text-[#0B1310]' : 'text-[#CFC9B9]'
                    }`}
                  >
                    <User className="h-3 w-3" />
                    <span>1 Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoMode('couple')}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                      photoMode === 'couple' ? 'bg-[#C9A24D] text-[#0B1310]' : 'text-[#CFC9B9]'
                    }`}
                  >
                    <Heart className="h-3 w-3" />
                    <span>Couple (2)</span>
                  </button>
                </div>
              </div>

              <div className="mt-3">
                <label htmlFor="photo-frame" className="block text-xs font-medium text-[#CFC9B9]">
                  Photo Frame Style (12 Designs)
                </label>
                <select
                  id="photo-frame"
                  value={photoFrame}
                  onChange={(e) => setPhotoFrame(e.target.value as PhotoFrameStyle)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111C18] px-3 py-2 text-xs text-white focus:border-[#C9A24D] focus:outline-none"
                >
                  {(Object.keys(PHOTO_FRAME_LABELS) as PhotoFrameStyle[]).map((fk) => (
                    <option key={fk} value={fk}>
                      {PHOTO_FRAME_LABELS[fk]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F7F4EC] hover:bg-white/10">
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {uploadingPhoto === 'primary'
                      ? 'Uploading...'
                      : photoMode === 'couple'
                      ? 'Upload Photo 1'
                      : 'Upload Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handlePhotoUpload(e, 'primary')}
                    disabled={Boolean(uploadingPhoto)}
                    className="sr-only"
                  />
                </label>

                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 px-2.5 py-2 text-xs text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove #1</span>
                  </button>
                )}

                {photoMode === 'couple' && (
                  <>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F7F4EC] hover:bg-white/10">
                      <Upload className="h-3.5 w-3.5" />
                      <span>
                        {uploadingPhoto === 'secondary' ? 'Uploading...' : 'Upload Photo 2'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handlePhotoUpload(e, 'secondary')}
                        disabled={Boolean(uploadingPhoto)}
                        className="sr-only"
                      />
                    </label>

                    {secondaryPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setSecondaryPhotoUrl(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 px-2.5 py-2 text-xs text-red-300 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove #2</span>
                      </button>
                    )}
                  </>
                )}
              </div>
              {photoError && <p className="mt-2 text-xs text-red-400">{photoError}</p>}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-red-400/30 bg-red-950/40 p-3 text-xs text-red-200"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || Boolean(uploadingPhoto)}
              className="inline-flex w-full items-center justify-center rounded-lg bg-[#C9A24D] px-5 py-3 text-sm font-semibold text-[#0B1310] transition-colors hover:bg-[#D9B664] disabled:opacity-60"
            >
              {submitting
                ? mode === 'bulk'
                  ? `Generating ${parsedGuests.length} Guest Cards...`
                  : 'Generating Unique Card URL...'
                : mode === 'bulk'
                ? `Generate ${parsedGuests.length} Cards Together`
                : 'Generate Card'}
            </button>

            {/* Single Card Success Output */}
            {mode === 'single' && generatedUrl && generatedPath && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/35 p-4">
                <p className="text-xs font-semibold text-emerald-300">
                  Your personalized card link is ready
                </p>
                <p className="mt-1.5 font-mono text-xs break-all text-white">{generatedUrl}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyGenerated}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy URL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(generatedPath)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Card</span>
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* RIGHT: Real-time Card Preview + Bulk Results Panel */}
          <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-7">
            <div className="flex items-center justify-between text-xs text-[#A59F90]">
              <span>
                {mode === 'bulk'
                  ? `Live Preview (Sample Guest: ${previewRecipientName})`
                  : 'Live 3D Card Preview'}
              </span>
              <span>
                {getCategoryBySlug(category).name} · {CARD_3D_STYLE_LABELS[card3DStyle]}
              </span>
            </div>

            <AnimatedCardView
              category={category}
              themeId={themeId}
              cardTitle={cardTitle}
              recipientName={previewRecipientName}
              senderName={senderName}
              message={message}
              backgroundStyle={backgroundStyle}
              animationStyle={animationStyle}
              musicTrack={musicTrack}
              layoutStyle={layoutStyle}
              fontStyle={fontStyle}
              card3DStyle={card3DStyle}
              language={language}
              photoMode={photoMode}
              photoFrame={photoFrame}
              photoUrl={photoUrl}
              secondaryPhotoUrl={secondaryPhotoUrl}
              shareUrl={generatedUrl || undefined}
              showShareActions={Boolean(generatedUrl)}
            />

            {/* BULK GENERATED RESULTS & ONE-CLICK BULK DOWNLOAD */}
            {mode === 'bulk' && bulkResults.length > 0 && (
              <div className="rounded-xl border border-emerald-500/35 bg-[#111C18] p-5 shadow-xl">
                <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-emerald-300">
                      {bulkResults.length} Wedding Invitation Cards Ready
                    </p>
                    <p className="mt-0.5 text-xs text-[#A59F90]">
                      Download all cards together as a ZIP pack or export the guest WhatsApp CSV.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadBulkZipPack(bulkResults, activeTheme, origin, language, cardTitle)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A24D] px-3.5 py-2 text-xs font-semibold text-[#0B1310] hover:bg-[#D9B664]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download All Cards (.zip)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadCsvLinks(bulkResults, origin, cardTitle)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Export Links (.csv)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyAllBulk}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold text-[#CFC9B9] hover:bg-white/10"
                    >
                      {copiedAllBulk ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedAllBulk ? 'All Copied' : 'Copy All Links'}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 max-h-80 divide-y divide-white/10 overflow-y-auto pr-1">
                  {bulkResults.map((item) => {
                    const fullUrl = `${origin}${item.sharePath}`;
                    const waUrl = `https://wa.me/?text=${encodeURIComponent(
                      `Dear ${item.recipientName}, you are warmly invited! Open your invitation: ${fullUrl}`
                    )}`;
                    return (
                      <div
                        key={item.slug}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-white truncate">{item.recipientName}</p>
                          <p className="font-mono text-[11px] text-[#A59F90] truncate">
                            {item.sharePath}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(fullUrl).catch(() => {});
                              setCopiedBulkSlug(item.slug);
                              setTimeout(() => setCopiedBulkSlug(null), 1800);
                            }}
                            className="rounded border border-white/15 px-2 py-1 text-[11px] text-[#E4DFD3] hover:bg-white/10"
                          >
                            {copiedBulkSlug === item.slug ? 'Copied' : 'Copy'}
                          </button>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                          >
                            <Send className="h-3 w-3" />
                            <span>WhatsApp</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => onNavigate(item.sharePath)}
                            className="rounded bg-white/10 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                          >
                            Open
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Fullscreen Preview Modal */}
      {previewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full card preview"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 p-4"
        >
          <div className="relative w-full max-w-2xl">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#111C18] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" />
                <span>Close Preview</span>
              </button>
            </div>
            <AnimatedCardView
              category={category}
              themeId={themeId}
              cardTitle={cardTitle}
              recipientName={previewRecipientName}
              senderName={senderName}
              message={message}
              backgroundStyle={backgroundStyle}
              animationStyle={animationStyle}
              musicTrack={musicTrack}
              layoutStyle={layoutStyle}
              fontStyle={fontStyle}
              card3DStyle={card3DStyle}
              language={language}
              photoMode={photoMode}
              photoFrame={photoFrame}
              photoUrl={photoUrl}
              secondaryPhotoUrl={secondaryPhotoUrl}
              showShareActions={false}
            />
          </div>
        </div>
      )}

      <Footer onNavigate={onNavigate} />
    </div>
  );
};
