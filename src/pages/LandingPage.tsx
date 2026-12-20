import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Image as ImageIcon,
  Lock,
  Music,
  PenTool,
  Search,
  Smartphone,
  Users,
} from 'lucide-react';
import type { CardFontStyle, OccasionCategorySlug, PackageTier, ThemeConfig } from '../types';
import { ALL_THEMES, getThemeById, getThemesByCategory } from '../templates/allThemes';
import { ACTIVE_OCCASIONS, getCategoryBySlug } from '../templates/categories';
import { fetchPackages, submitContactInquiry } from '../services/apiClient';
import { contactFormSchema } from '../utils/validation';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { AnimatedCardView, LAYOUT_STYLE_LABELS } from '../components/AnimatedCardView';
import { OccasionCenterpiece } from '../animations/FestiveCanvas';

function getSpecimenFontClass(font: CardFontStyle): string {
  switch (font) {
    case 'urdu-nastaliq':
      return 'font-card-urdu text-lg font-bold leading-relaxed';
    case 'calligraphy-script':
      return 'font-card-script text-2xl font-normal';
    case 'modern-pop':
      return 'font-card-modern text-lg font-bold tracking-tight';
    case 'regal-classic':
      return 'font-card-regal text-base font-semibold tracking-wider';
    case 'handwritten-note':
      return 'font-card-handwritten text-2xl font-bold';
    case 'editorial-serif':
    default:
      return 'font-card-editorial text-lg font-semibold';
  }
}

const ThemeSpecimenPreview: React.FC<{ theme: ThemeConfig }> = ({ theme }) => {
  const fontClass = getSpecimenFontClass(theme.defaultFont);
  const isUrdu = theme.language === 'ur' || theme.defaultFont === 'urdu-nastaliq';
  const cat = getCategoryBySlug(theme.category);

  const sampleTitle = isUrdu
    ? cat.urduDefaultTitle
    : theme.category === 'christmas'
    ? 'Merry Christmas'
    : theme.category === 'birthday'
    ? 'Happy Birthday'
    : theme.category === 'wedding'
    ? 'Just Married'
    : theme.category === 'anniversary'
    ? 'Happy Anniversary'
    : theme.category === 'valentine'
    ? 'Be My Valentine'
    : 'Eid Mubarak';

  return (
    <div
      className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden p-3.5"
      style={{ backgroundColor: theme.palette.canvasBg }}
    >
      {theme.palette.patternType === 'dots' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(${theme.palette.accentColor}26 1.25px, transparent 1.25px)`,
            backgroundSize: '14px 14px',
          }}
        />
      )}
      {theme.palette.patternType === 'stripes' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `repeating-linear-gradient(135deg, ${theme.palette.accentColor}16 0px, ${theme.palette.accentColor}16 8px, transparent 8px, transparent 18px)`,
          }}
        />
      )}
      {theme.palette.patternType === 'grid' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${theme.palette.accentColor}12 1px, transparent 1px), linear-gradient(to bottom, ${theme.palette.accentColor}12 1px, transparent 1px)`,
            backgroundSize: '18px 18px',
          }}
        />
      )}
      {theme.palette.patternType === 'lattice' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `repeating-linear-gradient(45deg, ${theme.palette.accentColor}14 0 1px, transparent 1px 14px), repeating-linear-gradient(-45deg, ${theme.palette.accentColor}14 0 1px, transparent 1px 14px)`,
          }}
        />
      )}

      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className={`relative z-10 flex h-full w-full flex-col items-center justify-center overflow-hidden border px-3 py-2 text-center shadow-md ${
          theme.defaultLayout === 'arch-monogram'
            ? 'rounded-t-[80px] rounded-b-lg'
            : theme.defaultLayout === 'postage-keepsake'
            ? 'rounded-lg border-2 border-dashed'
            : theme.defaultLayout === 'royal-crest'
            ? 'rounded-2xl border-2'
            : 'rounded-lg'
        }`}
        style={{
          backgroundColor: theme.palette.cardSurface,
          borderColor:
            theme.defaultLayout === 'postage-keepsake' || theme.defaultLayout === 'royal-crest'
              ? theme.palette.accentColor
              : theme.palette.cardBorder,
        }}
      >
        {theme.defaultLayout === 'ribbon-letter' && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1.5"
            style={{ backgroundColor: theme.palette.accentColor }}
          />
        )}
        {theme.defaultLayout === 'spotlight-poster' && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2"
            style={{ backgroundColor: theme.palette.accentColor }}
          />
        )}
        {theme.defaultLayout === 'postage-keepsake' && (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 rounded-sm border border-dotted px-1.5 py-0.5 font-mono text-[8px] font-bold"
            style={{
              borderColor: theme.palette.accentColor,
              color: theme.palette.accentText,
            }}
          >
            2026
          </span>
        )}
        {theme.defaultLayout === 'editorial-split' ? (
          <div className="grid h-full w-full grid-cols-12 items-center gap-2">
            <div className="col-span-5 flex items-center justify-center">
              <div className="scale-[0.48]">
                <OccasionCenterpiece
                  category={theme.category}
                  palette={theme.palette}
                  compact
                />
              </div>
            </div>
            <div
              className="col-span-7 border-s ps-2 text-start"
              style={{ borderColor: theme.palette.cardBorder }}
            >
              <p className={fontClass} style={{ color: theme.palette.headingColor }}>
                {sampleTitle}
              </p>
              <p className="mt-1 text-[10px]" style={{ color: theme.palette.accentText }}>
                {isUrdu ? 'دعاگو، طلحہ' : 'With love, Talha'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="scale-[0.48] -my-5">
              <OccasionCenterpiece
                category={theme.category}
                palette={theme.palette}
                compact
              />
            </div>
            <p
              className={`mt-1 leading-tight ${fontClass}`}
              style={{ color: theme.palette.headingColor }}
            >
              {sampleTitle}
            </p>
            <p className="mt-0.5 text-[10px]" style={{ color: theme.palette.accentText }}>
              {isUrdu ? 'اردو 3D' : theme.palette.isLight ? 'Light Paper' : 'Rich Dark'} ·{' '}
              {LAYOUT_STYLE_LABELS[theme.defaultLayout].split(' ')[0]}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

const FAQ_ITEMS = [
  {
    q: 'How does each customer receive their personalized greeting card?',
    a: 'Every generated card gets a unique, hard-to-guess URL (for example /card/emma-winter-wish). You simply copy that single link and send it via WhatsApp, Fiverr, Upwork, or email—no separate hosting or deployment required.',
  },
  {
    q: 'Can we generate Wedding invitations for all guests together and download in bulk?',
    a: 'Yes! Open Create a Card → Bulk Wedding Invites, paste or upload your entire guest list (up to 100 guests per batch), and click Generate All Wedding Cards Together. You can download a single ZIP pack containing offline printable HTML cards for every guest plus a ready-to-share CSV with personalized WhatsApp links.',
  },
  {
    q: 'Do you support Pakistani Urdu themes, couple photos, and 3D card reveals?',
    a: 'Yes! FestiveLink includes over 300 handcrafted themes (50+ per festival), authentic Nastaliq RTL Urdu designs for Shaadi, Walima, Mehndi, Nikah, and Eid Mubarak, 3D Envelope & Book Fold animations, and 12 decorative frames for single or couple portraits.',
  },
  {
    q: 'Does background music start automatically when the recipient opens the link?',
    a: 'No. Out of respect for accessibility and browser audio guidelines, music is paused by default and plays only when the recipient taps the Play Music toggle.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [previewOccasion, setPreviewOccasion] = useState<OccasionCategorySlug>('christmas');
  const [previewThemeId, setPreviewThemeId] = useState<string>('classic-christmas');
  const [themeCatalogFilter, setThemeCatalogFilter] = useState<'all' | OccasionCategorySlug>('all');
  const [languageFilter, setLanguageFilter] = useState<'all' | 'ur'>('all');
  const [themeSearchQuery, setThemeSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  const [packages, setPackages] = useState<PackageTier[]>([]);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOccasion, setContactOccasion] = useState('Christmas');
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [contactFeedback, setContactFeedback] = useState('');

  useEffect(() => {
    fetchPackages()
      .then(setPackages)
      .catch(() => {
        // Fallback if unreachable
      });
  }, []);

  const previewCategory = getCategoryBySlug(previewOccasion);

  // Curated hero preview pills: top 5 flagship + 1 Urdu edition
  const heroQuickThemes = useMemo(() => {
    const allForCat = getThemesByCategory(previewOccasion);
    const englishSlice = allForCat.filter((t) => t.language !== 'ur').slice(0, 5);
    const urduSample = allForCat.find((t) => t.language === 'ur');
    return urduSample ? [...englishSlice, urduSample] : englishSlice;
  }, [previewOccasion]);

  const previewTheme = useMemo(() => {
    const t = getThemeById(previewThemeId);
    return t.category === previewOccasion ? t : getThemeById(previewCategory.defaultThemeId);
  }, [previewThemeId, previewOccasion, previewCategory.defaultThemeId]);

  const previewIsUrdu = previewTheme.language === 'ur' || previewTheme.defaultFont === 'urdu-nastaliq';

  const handleSelectPreviewOccasion = (slug: OccasionCategorySlug) => {
    setPreviewOccasion(slug);
    setPreviewThemeId(getCategoryBySlug(slug).defaultThemeId);
  };

  const filteredCatalogThemes = useMemo(() => {
    const q = themeSearchQuery.trim().toLowerCase();
    return ALL_THEMES.filter((t) => {
      if (themeCatalogFilter !== 'all' && t.category !== themeCatalogFilter) return false;
      if (languageFilter === 'ur' && t.language !== 'ur') return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [themeCatalogFilter, languageFilter, themeSearchQuery]);

  const displayedCatalogThemes = useMemo(
    () => filteredCatalogThemes.slice(0, visibleCount),
    [filteredCatalogThemes, visibleCount]
  );

  const handleFilterTabChange = (next: 'all' | OccasionCategorySlug) => {
    setThemeCatalogFilter(next);
    setVisibleCount(12);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactFormSchema.safeParse({
      name: contactName,
      email: contactEmail,
      occasion: contactOccasion,
      message: contactMessage,
    });
    if (!parsed.success) {
      setContactStatus('error');
      setContactFeedback(parsed.error.issues[0]?.message || 'Please check your form entries.');
      return;
    }

    setContactStatus('submitting');
    setContactFeedback('');
    try {
      const res = await submitContactInquiry(parsed.data);
      setContactStatus('success');
      setContactFeedback(res.message);
      setContactName('');
      setContactEmail('');
      setContactMessage('');
    } catch (err) {
      setContactStatus('error');
      setContactFeedback(err instanceof Error ? err.message : 'Unable to send message right now.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1310] text-[#F7F4EC]">
      <Navbar currentPath="/" onNavigate={onNavigate} variant="dark" />

      <main>
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden border-b border-[#C9A24D]/15">
          <div className="pointer-events-none absolute inset-0 opacity-25">
            {!heroImgFailed && (
              <img
                src="/src/assets/images/hero_christmas_atelier_1796900977842.jpg"
                alt="Warm festive greeting studio backdrop with glowing lights and wrapped gifts"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B1310]/70 via-[#0B1310]/85 to-[#0B1310]" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-6">
              <p className="text-xs font-medium tracking-[0.2em] text-[#E8C56E] uppercase">
                Personalized 3D Animated Greeting Studio
              </p>
              <h1
                className="font-display mt-4 font-semibold tracking-tight text-balance text-[#FAF6EC]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', lineHeight: 1.08 }}
              >
                Make Someone's Christmas Magical
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#D8D3C5] sm:text-lg">
                Create 3D animated greeting cards in English &amp; Urdu (اردو) for Christmas,
                Birthdays, Weddings, Anniversaries, Valentine’s Day, and Eid — including single or
                couple photo frames and instant bulk Wedding guest invites.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(`/create?category=${previewOccasion}&theme=${previewTheme.id}`)
                  }
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#C9A24D] px-6 py-3 text-sm font-semibold text-[#0B1310] whitespace-nowrap transition-colors hover:bg-[#D9B664] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24D]"
                >
                  <span>Create a Card</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/create?category=wedding&mode=bulk')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-3 text-sm font-medium text-[#F7F4EC] whitespace-nowrap transition-colors hover:bg-white/10"
                >
                  <Users className="h-4 w-4 text-[#E8C56E]" />
                  <span>Wedding Bulk Invites</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/team-card/demo-team-birthday')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#C9A24D]/45 bg-[#121D18] px-5 py-3 text-sm font-medium text-[#FAF6EC] whitespace-nowrap transition-colors hover:bg-[#192821]"
                >
                  <PenTool className="h-4 w-4 text-[#E8C56E]" />
                  <span>3D Signable Team Card</span>
                </button>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#BDB7A7]">
                <span>{ALL_THEMES.length}+ Themes</span>
                <span aria-hidden="true">·</span>
                <span>10 Card Layouts</span>
                <span aria-hidden="true">·</span>
                <span>12 Photo Frames</span>
                <span aria-hidden="true">·</span>
                <span>3D Reveals &amp; Urdu (اردو)</span>
              </div>
            </div>

            {/* Live Interactive Multi-Event 3D Card Preview */}
            <div className="lg:col-span-6">
              <AnimatedCardView
                category={previewOccasion}
                themeId={previewTheme.id}
                cardTitle={previewIsUrdu ? previewCategory.urduDefaultTitle : previewCategory.defaultTitle}
                recipientName={
                  previewIsUrdu
                    ? previewOccasion === 'wedding'
                      ? 'سارہ اور عامر'
                      : 'عائشہ'
                    : previewOccasion === 'wedding'
                    ? 'Sarah & Amir'
                    : 'Emma'
                }
                senderName={previewIsUrdu ? 'طلحہ' : 'Talha'}
                message={previewIsUrdu ? previewCategory.urduDefaultMessage : previewCategory.defaultMessage}
                backgroundStyle={previewTheme.defaultBackground}
                animationStyle={previewTheme.defaultAnimation}
                musicTrack={previewTheme.defaultMusic}
                layoutStyle={previewTheme.defaultLayout}
                fontStyle={previewTheme.defaultFont}
                card3DStyle={previewTheme.default3DStyle || 'floating-3d'}
                language={previewIsUrdu ? 'ur' : 'en'}
                compact
                showShareActions={false}
              />

              {/* Live Occasion Switcher */}
              <div
                role="tablist"
                aria-label="Preview celebration occasion"
                className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6"
              >
                {ACTIVE_OCCASIONS.map((cat) => {
                  const active = previewOccasion === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => handleSelectPreviewOccasion(cat.slug)}
                      className={`rounded-lg border px-2 py-2 text-xs font-medium whitespace-nowrap truncate transition-colors ${
                        active
                          ? 'border-[#C9A24D] bg-[#C9A24D]/15 text-[#FAF6EC]'
                          : 'border-white/10 bg-white/5 text-[#BDB7A7] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {cat.emoji} {cat.name}
                    </button>
                  );
                })}
              </div>

              {/* Curated Theme Switcher (including Urdu edition) */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {heroQuickThemes.map((t) => {
                  const active = previewTheme.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPreviewThemeId(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#C9A24D] bg-[#C9A24D] text-[#0B1310]'
                          : 'border-white/10 bg-white/5 text-[#CFC9B9] hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/20"
                        style={{ backgroundColor: t.palette.cardSurface }}
                      />
                      <span>{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 2. OCCASIONS SHOWCASE */}
        <section id="occasions" className="bg-[#F6F3EC] py-20 text-[#121D18]">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#8E1B22] uppercase">
                Six Celebrations · 50+ Themes Per Festival
              </p>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Every festival has its own 3D reveals, Urdu calligraphy &amp; frames
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {ACTIVE_OCCASIONS.map((cat) => {
                const defaultTheme = getThemeById(cat.defaultThemeId);
                const count = ALL_THEMES.filter((t) => t.category === cat.slug).length;
                return (
                  <div
                    key={cat.slug}
                    className="group flex flex-col items-start rounded-xl border border-slate-300 bg-white p-6 text-left transition-colors hover:border-[#0F241B]"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-2xl" aria-hidden="true">
                        {cat.emoji}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {count} themes · اردو &amp; EN
                      </span>
                    </div>
                    <h3 className="font-display mt-4 text-xl font-semibold text-slate-900">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">
                      {cat.description}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/create?category=${cat.slug}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                        style={{ color: defaultTheme.palette.accentColor }}
                      >
                        <span>Create {cat.name} Card</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>

                      {cat.slug === 'wedding' && (
                        <button
                          type="button"
                          onClick={() => onNavigate('/create?category=wedding&mode=bulk')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F241B] hover:underline"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span>Bulk Guest Invites</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS */}
        <section id="how-it-works" className="border-t border-slate-300 bg-[#F6F3EC] py-16 text-[#121D18]">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#8E1B22] uppercase">
                How It Works
              </p>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-balance">
                Single cards or 100 Wedding invites in one click
              </h2>
            </div>

            <div className="mt-10 grid gap-8 border-t border-black/10 pt-8 md:grid-cols-3">
              <div>
                <p className="font-mono text-xs font-semibold text-[#8E1B22]">01. Design &amp; Frame</p>
                <h3 className="font-display mt-2 text-xl font-semibold">
                  300+ Themes, 3D &amp; Couple Photos
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Pick English or Urdu Nastaliq themes, choose a 3D Envelope or Folding Book reveal,
                  and add single or couple portraits in 12 frames.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs font-semibold text-[#8E1B22]">02. Single or Bulk</p>
                <h3 className="font-display mt-2 text-xl font-semibold">
                  Generate 1 Card or Full Guest List
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Create one personal card or paste your Wedding guest list to mint isolated
                  personalized <span className="font-mono text-xs text-slate-800">/card/slug</span>{' '}
                  links for every invitee simultaneously.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs font-semibold text-[#8E1B22]">03. Share &amp; Export</p>
                <h3 className="font-display mt-2 text-xl font-semibold">
                  Send or Download Full ZIP Pack
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Share directly via WhatsApp or download a full ZIP archive with standalone HTML
                  invitation cards plus a guest CSV sheet.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. AVAILABLE CARD THEMES (300+ Themes across 6 Events with Instant Filter & Search) */}
        <section id="themes" className="bg-[#0B1310] py-20 text-[#F7F4EC]">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#E8C56E] uppercase">
                  Theme Collection
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  {ALL_THEMES.length} Distinct Designs · 50+ Per Festival
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/create')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#E8C56E] hover:underline underline-offset-4 whitespace-nowrap"
              >
                <span>Open Interactive Studio</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Functional Filter + Language + Search Bar */}
            <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="Filter themes by event"
                className="flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={themeCatalogFilter === 'all'}
                  onClick={() => handleFilterTabChange('all')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    themeCatalogFilter === 'all'
                      ? 'bg-[#C9A24D] text-[#0B1310]'
                      : 'border border-white/15 bg-white/5 text-[#D8D3C5] hover:bg-white/10'
                  }`}
                >
                  All Events ({ALL_THEMES.length})
                </button>
                {ACTIVE_OCCASIONS.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={themeCatalogFilter === cat.slug}
                    onClick={() => handleFilterTabChange(cat.slug)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      themeCatalogFilter === cat.slug
                        ? 'bg-[#C9A24D] text-[#0B1310]'
                        : 'border border-white/15 bg-white/5 text-[#D8D3C5] hover:bg-white/10'
                    }`}
                  >
                    {cat.emoji} {cat.name}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLanguageFilter((prev) => (prev === 'ur' ? 'all' : 'ur'));
                    setVisibleCount(12);
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    languageFilter === 'ur'
                      ? 'border-[#C9A24D] bg-[#C9A24D] text-[#0B1310]'
                      : 'border-white/15 bg-white/5 text-[#E8C56E] hover:bg-white/10'
                  }`}
                >
                  {languageFilter === 'ur' ? 'Showing Urdu (اردو) ✓' : 'Urdu Editions (اردو)'}
                </button>

                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A59F90]" />
                  <input
                    type="search"
                    value={themeSearchQuery}
                    onChange={(e) => {
                      setThemeSearchQuery(e.target.value);
                      setVisibleCount(12);
                    }}
                    placeholder="Search Lahore, Royal, Pastel..."
                    aria-label="Search themes"
                    className="w-52 rounded-lg border border-white/15 bg-[#111C18] py-2 pr-3 pl-8 text-xs text-white placeholder:text-[#7D7869] focus:border-[#C9A24D] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {displayedCatalogThemes.map((theme) => {
                const catInfo = getCategoryBySlug(theme.category);
                return (
                  <article
                    key={theme.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#111C18] transition-all duration-200 hover:-translate-y-1 hover:border-[#C9A24D]/45"
                  >
                    <ThemeSpecimenPreview theme={theme} />
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs text-[#E8C56E]">
                        {catInfo.name} · {theme.subtitle}
                      </p>
                      <h3 className="font-display mt-1 text-xl font-semibold text-[#FAF6EC]">
                        {theme.name}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#BDB7A7]">
                        {theme.description}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/create?category=${theme.category}&theme=${theme.id}`)
                        }
                        className="mt-5 inline-flex w-full items-center justify-center rounded-lg border border-[#C9A24D]/40 bg-[#C9A24D]/10 px-4 py-2 text-xs font-semibold text-[#FAF6EC] transition-colors hover:bg-[#C9A24D] hover:text-[#0B1310]"
                      >
                        Customize Theme
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredCatalogThemes.length === 0 && (
              <p className="mt-8 text-center text-sm text-[#A59F90]">
                No themes matched your filter. Try clearing the search box.
              </p>
            )}

            {visibleCount < filteredCatalogThemes.length && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 16)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#C9A24D]/45 bg-[#C9A24D]/10 px-6 py-3 text-xs font-semibold text-[#FAF6EC] transition-colors hover:bg-[#C9A24D] hover:text-[#0B1310]"
                >
                  <span>
                    Show More Themes ({filteredCatalogThemes.length - visibleCount} remaining)
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 5. PRICING PACKAGES */}
        <section id="pricing" className="bg-[#F6F3EC] py-20 text-[#121D18]">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#8E1B22] uppercase">
                Transparent Packages
              </p>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Simple tiers for personal cards and marketplace orders
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Choose the package that fits your celebration—from quick greeting links to custom
                couple photo keepsakes and bulk Wedding suites.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {packages.map((pkg) => (
                <div
                  key={pkg.slug}
                  className={`flex flex-col rounded-xl border p-7 ${
                    pkg.isFeatured
                      ? 'border-[#0F241B] bg-[#0F241B] text-[#F7F4EC]'
                      : 'border-slate-300 bg-white text-[#121D18]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <h3 className="font-display text-2xl font-semibold">{pkg.name}</h3>
                      <p
                        className={`mt-1 text-xs ${
                          pkg.isFeatured ? 'text-[#C9A24D]' : 'text-slate-500'
                        }`}
                      >
                        {pkg.audienceLabel}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-3xl font-semibold tabular-nums">
                        ${pkg.priceUsd}
                      </span>
                    </div>
                  </div>

                  <ul
                    className={`mt-6 flex-1 space-y-3 border-t pt-6 text-sm ${
                      pkg.isFeatured
                        ? 'border-white/15 text-[#E4DFD3]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="leading-snug">
                        {feat}
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => onNavigate(`/create?package=${pkg.slug}`)}
                    className={`mt-8 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                      pkg.isFeatured
                        ? 'bg-[#C9A24D] text-[#0B1310] hover:bg-[#D9B664]'
                        : 'bg-[#0F241B] text-[#F7F4EC] hover:bg-[#193A2C]'
                    }`}
                  >
                    Start with {pkg.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FEATURES & BENEFITS */}
        <section className="bg-[#0B1310] py-20 text-[#F7F4EC]">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#E8C56E] uppercase">
                Built for Real Celebrations
              </p>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Crafted for 3D delight, Pakistani Urdu cards &amp; bulk weddings
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#111C18] p-6 md:col-span-2">
                <Globe className="h-5 w-5 text-[#E8C56E]" />
                <h3 className="font-display mt-4 text-xl font-semibold">
                  Bulk Wedding Invites &amp; Isolated Guest URLs
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#BDB7A7]">
                  Invite 100 guests in seconds. Paste names or import a CSV, mint unique links
                  together, and download a ZIP pack containing ready-to-share links and offline
                  printable invitation cards.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#111C18] p-6">
                <Music className="h-5 w-5 text-[#E8C56E]" />
                <h3 className="font-display mt-4 text-xl font-semibold">Occasion Melodies</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#BDB7A7]">
                  Seven gentle synthesized chimes tailored to Christmas, Birthdays, Weddings,
                  Romance, and Eid—playing strictly on recipient tap.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#111C18] p-6">
                <ImageIcon className="h-5 w-5 text-[#E8C56E]" />
                <h3 className="font-display mt-4 text-xl font-semibold">12 Single &amp; Couple Frames</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#BDB7A7]">
                  Upload 1 or 2 photos and choose from Mughal Arch, Interlocking Couple Circles,
                  Polaroid Stack, Floral Wreath, Filmstrip, Prism Glass, and more.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#111C18] p-6">
                <Smartphone className="h-5 w-5 text-[#E8C56E]" />
                <h3 className="font-display mt-4 text-xl font-semibold">3D Reveals &amp; Urdu RTL</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#BDB7A7]">
                  Interactive 3D Envelopes, Folding Book Cards, and pointer parallax motion
                  paired with authentic Nastaliq Urdu typography.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#111C18] p-6">
                <Lock className="h-5 w-5 text-[#E8C56E]" />
                <h3 className="font-display mt-4 text-xl font-semibold">Expiration &amp; Status Control</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#BDB7A7]">
                  Every greeting link is private by slug and automatically enforces expiration and
                  activation status.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ + CONTACT SECTION */}
        <section className="bg-[#F6F3EC] py-20 text-[#121D18]">
          <div className="mx-auto grid max-w-6xl gap-14 px-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#8E1B22] uppercase">
                Frequently Asked Questions
              </p>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight">
                Answers for senders &amp; clients
              </h2>

              <div className="mt-8 divide-y divide-slate-300 border-t border-b border-slate-300">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={idx} className="py-4">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div id="contact" className="lg:col-span-6">
              <div className="rounded-xl border border-slate-300 bg-white p-7 sm:p-8">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#8E1B22] uppercase">
                  Contact &amp; Custom Orders
                </p>
                <h2 className="font-display mt-2 text-2xl font-semibold">
                  Need a custom wedding suite or event card batch?
                </h2>

                <form onSubmit={handleContactSubmit} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700">
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Emma Vance"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-occasion" className="block text-xs font-semibold text-slate-700">
                      Occasion
                    </label>
                    <select
                      id="contact-occasion"
                      value={contactOccasion}
                      onChange={(e) => setContactOccasion(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                    >
                      {ACTIVE_OCCASIONS.map((cat) => (
                        <option key={cat.slug} value={cat.name}>
                          {cat.emoji} {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us about your greeting card request..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                    />
                  </div>

                  {contactFeedback && (
                    <p
                      role="status"
                      className={`text-xs font-medium ${
                        contactStatus === 'error' ? 'text-red-700' : 'text-emerald-800'
                      }`}
                    >
                      {contactFeedback}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={contactStatus === 'submitting'}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-[#0F241B] px-5 py-3 text-sm font-semibold text-[#F7F4EC] transition-colors hover:bg-[#193A2C] disabled:opacity-60"
                  >
                    {contactStatus === 'submitting' ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="border-t border-[#C9A24D]/15 bg-[#0F241B] py-16 text-center text-[#F7F4EC]">
          <div className="mx-auto max-w-2xl px-6">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Ready to send a card they will remember?
            </h2>
            <p className="mt-3 text-sm text-[#D8D3C5]">
              Customize every celebration detail in real time, or generate Wedding cards for your
              entire guest list at once.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/create')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C9A24D] px-6 py-3 text-sm font-semibold text-[#0B1310] transition-colors hover:bg-[#D9B664]"
              >
                <span>Create a Card</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/create?category=wedding&mode=bulk')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-medium text-[#FAF6EC] hover:bg-white/10"
              >
                <Users className="h-4 w-4 text-[#E8C56E]" />
                <span>Bulk Wedding Invites</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
};
