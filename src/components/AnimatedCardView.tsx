import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Share2, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import type {
  AnimationStyle,
  BackgroundStyle,
  Card3DStyle,
  CardFontStyle,
  CardLanguage,
  CardLayoutStyle,
  CardPatternType,
  MusicTrackId,
  OccasionCategorySlug,
  PhotoFrameStyle,
  PhotoMode,
} from '../types';
import { getThemeById } from '../templates/allThemes';
import { getCategoryBySlug } from '../templates/categories';
import { FestiveCanvas, OccasionCenterpiece } from '../animations/FestiveCanvas';
import { HolidayMusicPlayer, MUSIC_TRACK_LABELS } from '../utils/musicSynthesizer';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { PhotoFrameGallery } from './PhotoFrameGallery';
import { Card3DWrapper } from './Card3DWrapper';

export interface AnimatedCardViewProps {
  category?: OccasionCategorySlug;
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
  shareUrl?: string;
  compact?: boolean;
  skipInitialCover?: boolean;
  showShareActions?: boolean;
  controlledIsPlaying?: boolean;
  onControlledToggleMusic?: () => void;
}

export const LAYOUT_STYLE_LABELS: Record<CardLayoutStyle, string> = {
  'atelier-frame': 'Atelier Double Frame',
  'arch-monogram': 'Architectural Arch',
  'editorial-split': 'Editorial Split',
  'postage-keepsake': 'Postcard Keepsake',
  'spotlight-poster': 'Spotlight Poster',
  'ribbon-letter': 'Satin Ribbon Letter',
  'royal-crest': 'Royal Mughal Crest',
  'botanical-border': 'Botanical Garland',
  'collage-polaroid': 'Collage Keepsake',
  'minimal-monolith': 'Museum Minimalist',
};

export const FONT_STYLE_LABELS: Record<CardFontStyle, string> = {
  'editorial-serif': 'Editorial Serif (Playfair)',
  'calligraphy-script': 'Calligraphy Script (Great Vibes)',
  'modern-pop': 'Modern Display (Bricolage)',
  'regal-classic': 'Regal Engraved (Cinzel)',
  'handwritten-note': 'Handwritten Ink (Caveat)',
  'urdu-nastaliq': 'Urdu Nastaliq (اردو نستعلیق)',
};

function getBackgroundGradient(
  bgStyle: BackgroundStyle,
  canvasBg: string,
  accent: string,
  isLight = false
): string {
  if (isLight) {
    switch (bgStyle) {
      case 'starry-night':
        return `radial-gradient(circle at 20% 20%, ${accent}18, transparent 48%), radial-gradient(circle at 80% 75%, ${accent}12, transparent 52%), ${canvasBg}`;
      case 'frosted-linen':
        return `linear-gradient(155deg, ${canvasBg} 0%, #FFFFFF 52%, ${canvasBg} 100%)`;
      case 'candlelit-bokeh':
        return `radial-gradient(circle at 75% 22%, rgba(232,197,110,0.22), transparent 48%), radial-gradient(circle at 20% 80%, ${accent}16, transparent 50%), ${canvasBg}`;
      case 'velvet-gradient':
      default:
        return `linear-gradient(160deg, ${canvasBg} 0%, ${accent}14 55%, ${canvasBg} 100%)`;
    }
  }

  switch (bgStyle) {
    case 'starry-night':
      return `radial-gradient(circle at 20% 20%, rgba(255,255,255,0.09), transparent 45%), radial-gradient(circle at 80% 75%, ${accent}25, transparent 50%), ${canvasBg}`;
    case 'frosted-linen':
      return `linear-gradient(155deg, ${canvasBg} 0%, #1C2736 52%, ${canvasBg} 100%)`;
    case 'candlelit-bokeh':
      return `radial-gradient(circle at 75% 22%, rgba(232,197,110,0.16), transparent 45%), radial-gradient(circle at 20% 80%, ${accent}28, transparent 48%), ${canvasBg}`;
    case 'velvet-gradient':
    default:
      return `linear-gradient(160deg, ${canvasBg} 0%, ${accent}22 55%, ${canvasBg} 100%)`;
  }
}

function getPatternOverlay(
  patternType: CardPatternType | undefined,
  accentColor: string,
  isLight = false
): React.CSSProperties | undefined {
  const alphaStrong = isLight ? '18' : '20';
  const alphaSoft = isLight ? '10' : '12';
  switch (patternType) {
    case 'stripes':
      return {
        backgroundImage: `repeating-linear-gradient(135deg, ${accentColor}${alphaSoft} 0px, ${accentColor}${alphaSoft} 12px, transparent 12px, transparent 26px)`,
      };
    case 'dots':
      return {
        backgroundImage: `radial-gradient(${accentColor}${alphaStrong} 1.35px, transparent 1.35px)`,
        backgroundSize: '18px 18px',
      };
    case 'grid':
      return {
        backgroundImage: `linear-gradient(to right, ${accentColor}${alphaSoft} 1px, transparent 1px), linear-gradient(to bottom, ${accentColor}${alphaSoft} 1px, transparent 1px)`,
        backgroundSize: '26px 26px',
      };
    case 'arch-halo':
      return {
        backgroundImage: `radial-gradient(ellipse at 50% 34%, ${accentColor}26 0%, transparent 64%)`,
      };
    case 'lattice':
      return {
        backgroundImage: `repeating-linear-gradient(45deg, ${accentColor}${alphaSoft} 0 1px, transparent 1px 18px), repeating-linear-gradient(-45deg, ${accentColor}${alphaSoft} 0 1px, transparent 1px 18px)`,
      };
    case 'diagonal-foil':
      return {
        backgroundImage: `linear-gradient(125deg, transparent 35%, ${accentColor}16 50%, transparent 65%)`,
      };
    case 'none':
    default:
      return undefined;
  }
}

function getHeadlineFontClasses(fontStyle: CardFontStyle, compact: boolean): string {
  switch (fontStyle) {
    case 'urdu-nastaliq':
      return `font-card-urdu font-bold tracking-normal leading-[1.75] ${
        compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
      }`;
    case 'calligraphy-script':
      return `font-card-script font-normal tracking-normal leading-[1.12] ${
        compact ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl'
      }`;
    case 'modern-pop':
      return `font-card-modern font-bold tracking-tight leading-[1.08] ${
        compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
      }`;
    case 'regal-classic':
      return `font-card-regal font-semibold tracking-[0.04em] leading-[1.16] ${
        compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
      }`;
    case 'handwritten-note':
      return `font-card-handwritten font-bold tracking-normal leading-[1.1] ${
        compact ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl'
      }`;
    case 'editorial-serif':
    default:
      return `font-card-editorial font-semibold tracking-tight leading-[1.12] ${
        compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
      }`;
  }
}

export const AnimatedCardView: React.FC<AnimatedCardViewProps> = ({
  category = 'christmas',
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
  photoMode = 'single',
  photoFrame = 'classic-mat',
  photoUrl,
  secondaryPhotoUrl,
  shareUrl,
  compact = false,
  skipInitialCover = false,
  showShareActions = true,
  controlledIsPlaying,
  onControlledToggleMusic,
}) => {
  const theme = getThemeById(themeId);
  const effectiveCategory = category || theme.category;
  const categoryConfig = getCategoryBySlug(effectiveCategory);
  const activeLayout = layoutStyle || theme.defaultLayout || 'atelier-frame';
  const activeFont = fontStyle || theme.defaultFont || 'editorial-serif';
  const active3DStyle = card3DStyle || theme.default3DStyle || 'floating-3d';
  const activeLanguage: CardLanguage =
    language || (activeFont === 'urdu-nastaliq' ? 'ur' : theme.language || 'en');
  const isRtl = activeLanguage === 'ur' || activeFont === 'urdu-nastaliq';

  const prefersReducedMotion = useReducedMotion();

  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const playerRef = useRef<HolidayMusicPlayer | null>(null);

  useEffect(() => {
    return () => {
      playerRef.current?.stop();
    };
  }, []);

  const isControlledMusic =
    typeof controlledIsPlaying === 'boolean' && typeof onControlledToggleMusic === 'function';
  const effectiveIsPlayingMusic = isControlledMusic ? controlledIsPlaying : isPlayingMusic;

  useEffect(() => {
    if (isControlledMusic) return;
    if (musicTrack === 'none' && isPlayingMusic) {
      playerRef.current?.stop();
      setIsPlayingMusic(false);
    } else if (isPlayingMusic && musicTrack !== 'none') {
      playerRef.current?.start(musicTrack);
    }
  }, [isControlledMusic, musicTrack, isPlayingMusic]);

  const toggleMusic = () => {
    if (musicTrack === 'none') return;
    if (isControlledMusic && onControlledToggleMusic) {
      onControlledToggleMusic();
      return;
    }
    if (!playerRef.current) {
      playerRef.current = new HolidayMusicPlayer();
    }
    if (isPlayingMusic) {
      playerRef.current.stop();
      setIsPlayingMusic(false);
    } else {
      playerRef.current.start(musicTrack);
      setIsPlayingMusic(true);
    }
  };

  const resolvedShareUrl =
    shareUrl || (typeof window !== 'undefined' ? window.location.href : 'https://festivelink.studio');

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(resolvedShareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setShareFeedback('Copy link from your browser address bar');
      setTimeout(() => setShareFeedback(null), 2600);
    }
  };

  const handleShare = async () => {
    const title = `${cardTitle} — For ${recipientName}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `A personalized ${categoryConfig.name} greeting card for ${recipientName}.`,
          url: resolvedShareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyUrl();
  };

  const safeRecipient = recipientName.trim() || (isRtl ? 'دوست' : 'Friend');
  const safeSender = senderName.trim() || (isRtl ? 'مخلص' : 'Someone Special');
  const headline = (
    isRtl ? categoryConfig.urduHeadlineTemplate : categoryConfig.headlineTemplate
  ).replace('{recipient}', safeRecipient);

  const signatureLine = isRtl ? `دعاگو، ${safeSender}` : `With love, ${safeSender}`;
  const bodyFontClass = isRtl ? 'font-card-urdu leading-[2]' : 'leading-relaxed';

  const isLight = Boolean(theme.palette.isLight);
  const bgStyleCss = getBackgroundGradient(
    backgroundStyle,
    theme.palette.canvasBg,
    theme.palette.accentColor,
    isLight
  );
  const patternOverlayStyle = getPatternOverlay(
    theme.palette.patternType,
    theme.palette.accentColor,
    isLight
  );
  const headlineClasses = getHeadlineFontClasses(activeFont, compact);

  const primaryBtnBg = isLight ? theme.palette.accentColor : theme.palette.accentText;
  const primaryBtnText = isLight ? '#FFFFFF' : '#0B1310';

  const renderPhoto = (fallbackFrame?: PhotoFrameStyle) => (
    <PhotoFrameGallery
      photoUrl={photoUrl}
      secondaryPhotoUrl={secondaryPhotoUrl}
      photoMode={photoMode}
      photoFrame={photoFrame || fallbackFrame || 'classic-mat'}
      recipientName={safeRecipient}
      palette={theme.palette}
      compact={compact}
      isRtl={isRtl}
    />
  );

  const renderActionButtons = (align: 'center' | 'start' = 'center') => {
    const hasMusicControl = musicTrack !== 'none';
    if (!hasMusicControl && !showShareActions) {
      return null;
    }

    return (
      <div
        className={`print:hidden mt-6 flex flex-wrap items-center gap-2.5 ${
          align === 'center' ? 'justify-center' : 'justify-start'
        }`}
      >
        {hasMusicControl && (
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={effectiveIsPlayingMusic}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              borderColor: theme.palette.cardBorder,
              backgroundColor: effectiveIsPlayingMusic
                ? theme.palette.accentColor
                : theme.palette.cardSurface,
              color: effectiveIsPlayingMusic ? '#FFFFFF' : theme.palette.headingColor,
            }}
          >
            {effectiveIsPlayingMusic ? (
              <>
                <Volume2 className="h-4 w-4" />
                <span>Pause {MUSIC_TRACK_LABELS[musicTrack]}</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4" />
                <span>Play {MUSIC_TRACK_LABELS[musicTrack]}</span>
              </>
            )}
          </button>
        )}

        {showShareActions && (
          <>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: theme.palette.cardSurface,
                color: theme.palette.headingColor,
              }}
            >
              <Share2 className="h-4 w-4" />
              <span>{isRtl ? 'شیئر کریں' : 'Share Card'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: primaryBtnBg,
                color: primaryBtnText,
              }}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{isRtl ? 'لنک کاپی ہوگیا' : 'URL Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>{isRtl ? 'لنک کاپی کریں' : 'Copy URL'}</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <Card3DWrapper
      card3DStyle={active3DStyle}
      palette={theme.palette}
      category={effectiveCategory}
      recipientName={safeRecipient}
      senderName={safeSender}
      cardTitle={cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
      compact={compact}
      skipInitialCover={skipInitialCover}
      isRtl={isRtl}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`relative overflow-hidden rounded-2xl border shadow-2xl ${
          compact ? 'p-4 sm:p-6' : 'p-5 sm:p-8 md:p-10'
        }`}
        style={{
          background: bgStyleCss,
          borderColor: theme.palette.cardBorder,
          color: theme.palette.bodyColor,
        }}
      >
        {patternOverlayStyle && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={patternOverlayStyle}
          />
        )}

        <FestiveCanvas
          category={effectiveCategory}
          palette={theme.palette}
          animationStyle={animationStyle}
          density={compact ? 'compact' : 'full'}
        />

        {/* LAYOUT 1: ATELIER DOUBLE FRAME */}
        {activeLayout === 'atelier-frame' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl"
          >
            <div
              className={`relative rounded-xl border ${compact ? 'p-4 sm:p-6' : 'p-6 sm:p-9'}`}
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: isLight ? 'rgba(255,255,255,0.72)' : 'rgba(10,16,14,0.36)',
                backdropFilter: 'blur(6px)',
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 border-t-2 border-l-2"
                style={{ borderColor: theme.palette.accentText }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 h-3.5 w-3.5 border-t-2 border-r-2"
                style={{ borderColor: theme.palette.accentText }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 h-3.5 w-3.5 border-b-2 border-l-2"
                style={{ borderColor: theme.palette.accentText }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 bottom-2 h-3.5 w-3.5 border-r-2 border-b-2"
                style={{ borderColor: theme.palette.accentText }}
              />

              <div className="flex flex-col items-center text-center">
                <p
                  className={`mt-4 text-xs font-semibold ${
                    isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.2em] uppercase'
                  }`}
                  style={{ color: theme.palette.accentText }}
                >
                  {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
                </p>

                <div className="mt-3">
                  <OccasionCenterpiece
                    category={effectiveCategory}
                    palette={theme.palette}
                    compact={compact}
                  />
                </div>

                {renderPhoto('classic-mat')}

                <h2
                  className={`mt-4 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <div
                  aria-hidden="true"
                  className="my-4 h-px w-16"
                  style={{ backgroundColor: theme.palette.cardBorder }}
                />

                <p
                  className={`max-w-md whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-cormorant text-lg font-semibold italic sm:text-xl'
                  } mt-5`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('center')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 2: ARCHITECTURAL ARCH MONOGRAM */}
        {activeLayout === 'arch-monogram' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-lg"
          >
            <div
              className={`relative flex flex-col items-center rounded-t-[170px] rounded-b-2xl border text-center shadow-inner ${
                compact ? 'px-5 pt-10 pb-6 sm:px-7' : 'px-7 pt-14 pb-9 sm:px-10'
              }`}
              style={{
                borderColor: theme.palette.accentText,
                background: isLight
                  ? `linear-gradient(180deg, #FFFFFF 0%, ${theme.palette.cardSurface} 100%)`
                  : `linear-gradient(180deg, ${theme.palette.cardSurface}EE 0%, ${theme.palette.canvasBg}DD 100%)`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 rounded-t-[160px] rounded-b-xl border opacity-45"
                style={{ borderColor: theme.palette.cardBorder }}
              />

              <p
                className={`relative z-10 text-xs font-semibold ${
                  isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.24em] uppercase text-[11px]'
                }`}
                style={{ color: theme.palette.accentText }}
              >
                {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
              </p>

              <div className="relative z-10 mt-3">
                <OccasionCenterpiece
                  category={effectiveCategory}
                  palette={theme.palette}
                  compact={compact}
                />
              </div>

              <div className="relative z-10">{renderPhoto('mughal-arch')}</div>

              <h2
                className={`relative z-10 mt-4 text-balance ${headlineClasses}`}
                style={{ color: theme.palette.headingColor }}
              >
                {headline}
              </h2>

              <p
                className={`relative z-10 mt-3.5 max-w-sm whitespace-pre-line ${bodyFontClass} ${
                  compact ? 'text-sm' : 'text-base sm:text-lg'
                }`}
                style={{ color: theme.palette.bodyColor }}
              >
                {message}
              </p>

              <div className="relative z-10 mt-5 flex items-center gap-3">
                <span className="h-px w-8 opacity-50" style={{ backgroundColor: theme.palette.accentText }} />
                <p
                  className={isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-cormorant text-lg font-semibold italic'}
                  style={{ color: theme.palette.accentText }}
                >
                  {safeSender}
                </p>
                <span className="h-px w-8 opacity-50" style={{ backgroundColor: theme.palette.accentText }} />
              </div>

              <div className="relative z-10">{renderActionButtons('center')}</div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 3: EDITORIAL SPLIT MAGAZINE */}
        {activeLayout === 'editorial-split' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-3xl pt-4"
          >
            <div
              className="grid items-stretch overflow-hidden rounded-xl border md:grid-cols-12"
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              <div
                className="flex flex-col items-center justify-center border-b p-5 text-center md:col-span-5 md:border-e md:border-b-0"
                style={{
                  borderColor: theme.palette.cardBorder,
                  background: `linear-gradient(170deg, ${theme.palette.accentColor}24 0%, transparent 80%)`,
                }}
              >
                <span
                  className={`text-[11px] font-semibold ${
                    isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.22em] uppercase'
                  }`}
                  style={{ color: theme.palette.accentText }}
                >
                  {isRtl ? categoryConfig.urduName : categoryConfig.name}
                </span>
                <div className="my-3">
                  <OccasionCenterpiece category={effectiveCategory} palette={theme.palette} compact />
                </div>
                {renderPhoto('classic-mat')}
              </div>

              <div
                className={`flex flex-col justify-center md:col-span-7 ${
                  isRtl ? 'text-right' : 'text-left'
                } ${compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'}`}
              >
                <p
                  className={`text-xs font-semibold ${
                    isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.18em] uppercase'
                  }`}
                  style={{ color: theme.palette.accentText }}
                >
                  {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
                </p>

                <h2
                  className={`mt-2.5 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <p
                  className={`mt-4 whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-cormorant text-lg font-semibold italic'
                  } mt-5`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('start')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 4: POSTAGE KEEPSAKE POSTCARD */}
        {activeLayout === 'postage-keepsake' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl pt-3"
          >
            <div
              className={`relative rounded-xl border-2 border-dashed shadow-lg ${
                compact ? 'p-5 sm:p-6' : 'p-6 sm:p-9'
              }`}
              style={{
                borderColor: theme.palette.accentColor,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className={isRtl ? 'text-right' : 'text-left'}>
                  <p
                    className="font-mono text-[11px] font-semibold tracking-[0.2em] uppercase"
                    style={{ color: theme.palette.accentText }}
                  >
                    KEEPSAKE · {categoryConfig.name.toUpperCase()}
                  </p>
                  <p
                    className={`mt-0.5 text-xs font-medium opacity-80 ${isRtl ? 'font-card-urdu' : ''}`}
                    style={{ color: theme.palette.bodyColor }}
                  >
                    {cardTitle || categoryConfig.defaultTitle}
                  </p>
                </div>

                <div
                  className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-sm border-2 border-dotted text-center"
                  style={{
                    borderColor: theme.palette.accentColor,
                    backgroundColor: isLight ? theme.palette.canvasBg : 'rgba(255,255,255,0.06)',
                  }}
                >
                  <span className="text-lg leading-none" aria-hidden="true">
                    {categoryConfig.emoji}
                  </span>
                  <span className="font-mono mt-1 text-[9px] font-bold" style={{ color: theme.palette.accentText }}>
                    2026
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-center text-center">
                <div className="scale-90">
                  <OccasionCenterpiece
                    category={effectiveCategory}
                    palette={theme.palette}
                    compact={compact}
                  />
                </div>

                {renderPhoto('polaroid-stack')}

                <h2
                  className={`mt-4 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <p
                  className={`mt-3 max-w-md whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-handwritten text-2xl font-bold'
                  } mt-4`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('center')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 5: SPOTLIGHT POSTER */}
        {activeLayout === 'spotlight-poster' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl"
          >
            <div
              className="overflow-hidden rounded-2xl border shadow-xl"
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              <div
                className={`flex items-center justify-between px-5 py-2.5 text-[11px] font-bold ${
                  isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.2em] uppercase'
                }`}
                style={{
                  backgroundColor: theme.palette.accentColor,
                  color: '#FFFFFF',
                }}
              >
                <span>{cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}</span>
                <span aria-hidden="true">{categoryConfig.emoji}</span>
              </div>

              <div className={`flex flex-col items-center text-center ${compact ? 'p-5 sm:p-6' : 'p-7 sm:p-9'}`}>
                <div
                  className="flex items-center justify-center rounded-full border p-4"
                  style={{
                    borderColor: theme.palette.cardBorder,
                    background: `radial-gradient(circle, ${theme.palette.accentColor}26 0%, transparent 72%)`,
                  }}
                >
                  <OccasionCenterpiece category={effectiveCategory} palette={theme.palette} compact />
                </div>

                {renderPhoto('classic-mat')}

                <h2
                  className={`mt-5 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <p
                  className={`mt-3.5 max-w-md whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-base font-bold' : 'text-sm font-semibold tracking-wide uppercase'
                  } mt-5`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('center')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 6: SATIN RIBBON LETTER */}
        {activeLayout === 'ribbon-letter' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl pt-3"
          >
            <div
              className="relative overflow-hidden rounded-xl border shadow-lg"
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              <div
                aria-hidden="true"
                className="h-2.5 w-full"
                style={{
                  background: `linear-gradient(90deg, ${theme.palette.accentColor}, ${theme.palette.accentText}, ${theme.palette.accentColor})`,
                }}
              />

              <div className={`${isRtl ? 'text-right' : 'text-left'} ${compact ? 'p-5 sm:p-6' : 'p-6 sm:p-9'}`}>
                <div
                  className="flex items-center justify-between gap-4 border-b pb-4"
                  style={{ borderColor: theme.palette.cardBorder }}
                >
                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.2em] uppercase'
                      }`}
                      style={{ color: theme.palette.accentText }}
                    >
                      {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
                    </p>
                    <p className="mt-0.5 text-xs opacity-75" style={{ color: theme.palette.bodyColor }}>
                      {isRtl ? categoryConfig.urduName : `${categoryConfig.name} Keepsake Letter`}
                    </p>
                  </div>
                  <div className="scale-75">
                    <OccasionCenterpiece category={effectiveCategory} palette={theme.palette} compact />
                  </div>
                </div>

                <div className="flex justify-center">{renderPhoto('wax-stamp-ribbon')}</div>

                <h2
                  className={`mt-5 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <p
                  className={`mt-4 whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <div className="mt-6 border-t pt-4" style={{ borderColor: theme.palette.cardBorder }}>
                  <p
                    className={
                      isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-cormorant text-lg font-semibold italic'
                    }
                    style={{ color: theme.palette.accentText }}
                  >
                    {signatureLine}
                  </p>
                </div>

                {renderActionButtons('start')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 7: ROYAL MUGHAL CREST */}
        {activeLayout === 'royal-crest' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl"
          >
            <div
              className={`relative rounded-3xl border-2 text-center shadow-2xl ${
                compact ? 'p-5 sm:p-6' : 'p-7 sm:p-10'
              }`}
              style={{
                borderColor: theme.palette.accentText,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              {/* Inner Octagonal Crest Divider */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-2xl border border-dotted opacity-65"
                style={{ borderColor: theme.palette.accentColor }}
              />

              <div className="relative z-10 flex flex-col items-center">
                <div
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-semibold"
                  style={{
                    borderColor: theme.palette.accentText,
                    color: theme.palette.accentText,
                  }}
                >
                  <span>✦</span>
                  <span className={isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.18em] uppercase'}>
                    {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
                  </span>
                  <span>✦</span>
                </div>

                <div className="mt-4">
                  <OccasionCenterpiece
                    category={effectiveCategory}
                    palette={theme.palette}
                    compact={compact}
                  />
                </div>

                {renderPhoto('royal-octagon')}

                <h2
                  className={`mt-4 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <div className="my-3 flex items-center gap-2" aria-hidden="true">
                  <span className="h-px w-10" style={{ backgroundColor: theme.palette.accentText }} />
                  <span className="text-xs" style={{ color: theme.palette.accentText }}>❖</span>
                  <span className="h-px w-10" style={{ backgroundColor: theme.palette.accentText }} />
                </div>

                <p
                  className={`max-w-md whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-regal text-sm font-semibold tracking-widest uppercase'
                  } mt-6`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('center')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 8: BOTANICAL GARLAND BORDER */}
        {activeLayout === 'botanical-border' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl"
          >
            <div
              className={`relative overflow-hidden rounded-2xl border text-center shadow-xl ${
                compact ? 'p-5 sm:p-6' : 'p-7 sm:p-10'
              }`}
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              {/* Delicate Botanical Corner Flourishes */}
              <svg
                viewBox="0 0 80 80"
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 h-12 w-12 opacity-60"
              >
                <path
                  d="M6 68 Q12 20 68 6 M18 46 C26 36 36 30 48 18"
                  fill="none"
                  stroke={theme.palette.accentText}
                  strokeWidth="1.8"
                />
                <circle cx="24" cy="24" r="3.5" fill={theme.palette.accentColor} />
                <circle cx="40" cy="14" r="2.5" fill={theme.palette.accentText} />
              </svg>
              <svg
                viewBox="0 0 80 80"
                aria-hidden="true"
                className="pointer-events-none absolute right-2 bottom-2 h-12 w-12 rotate-180 opacity-60"
              >
                <path
                  d="M6 68 Q12 20 68 6 M18 46 C26 36 36 30 48 18"
                  fill="none"
                  stroke={theme.palette.accentText}
                  strokeWidth="1.8"
                />
                <circle cx="24" cy="24" r="3.5" fill={theme.palette.accentColor} />
                <circle cx="40" cy="14" r="2.5" fill={theme.palette.accentText} />
              </svg>

              <div className="relative z-10 flex flex-col items-center">
                <p
                  className={`text-xs font-semibold ${
                    isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.2em] uppercase'
                  }`}
                  style={{ color: theme.palette.accentText }}
                >
                  {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
                </p>

                <div className="mt-3">
                  <OccasionCenterpiece
                    category={effectiveCategory}
                    palette={theme.palette}
                    compact={compact}
                  />
                </div>

                {renderPhoto('floral-wreath')}

                <h2
                  className={`mt-4 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <p
                  className={`mt-3.5 max-w-md whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-script text-3xl'
                  } mt-5`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('center')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 9: COLLAGE POLAROID KEEPSAKE */}
        {activeLayout === 'collage-polaroid' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl pt-2"
          >
            <div
              className={`relative rounded-xl border text-center shadow-2xl ${
                compact ? 'p-5 sm:p-6' : 'p-6 sm:p-9'
              }`}
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: theme.palette.accentText }}>
                  <span>{categoryConfig.emoji}</span>
                  <span className={isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.18em] uppercase'}>
                    {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
                  </span>
                </div>

                {renderPhoto('polaroid-stack')}

                <div className="mt-2 scale-90">
                  <OccasionCenterpiece
                    category={effectiveCategory}
                    palette={theme.palette}
                    compact={compact}
                  />
                </div>

                <h2
                  className={`mt-3 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <p
                  className={`mt-3 max-w-md whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-lg font-bold' : 'font-card-handwritten text-2xl font-bold'
                  } mt-4`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('center')}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAYOUT 10: MUSEUM MINIMAL MONOLITH */}
        {activeLayout === 'minimal-monolith' && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-xl"
          >
            <div
              className={`rounded-2xl border text-center shadow-lg ${
                compact ? 'p-6 sm:p-7' : 'p-8 sm:p-12'
              }`}
              style={{
                borderColor: theme.palette.cardBorder,
                backgroundColor: theme.palette.cardSurface,
              }}
            >
              <div className="flex flex-col items-center">
                <span
                  className="text-xl"
                  aria-hidden="true"
                >
                  {categoryConfig.emoji}
                </span>

                <p
                  className={`mt-2 text-xs font-medium ${
                    isRtl ? 'font-card-urdu text-sm' : 'tracking-[0.26em] uppercase'
                  }`}
                  style={{ color: theme.palette.accentText }}
                >
                  {cardTitle || (isRtl ? categoryConfig.urduDefaultTitle : categoryConfig.defaultTitle)}
                </p>

                {renderPhoto('floating-prism')}

                <h2
                  className={`mt-6 text-balance ${headlineClasses}`}
                  style={{ color: theme.palette.headingColor }}
                >
                  {headline}
                </h2>

                <div
                  aria-hidden="true"
                  className="my-5 h-px w-12"
                  style={{ backgroundColor: theme.palette.accentColor }}
                />

                <p
                  className={`max-w-md whitespace-pre-line ${bodyFontClass} ${
                    compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                  style={{ color: theme.palette.bodyColor }}
                >
                  {message}
                </p>

                <div className="mt-6 flex items-center gap-3 opacity-90">
                  <OccasionCenterpiece
                    category={effectiveCategory}
                    palette={theme.palette}
                    compact
                  />
                </div>

                <p
                  className={`${
                    isRtl ? 'font-card-urdu text-base font-bold' : 'text-xs font-semibold tracking-[0.2em] uppercase'
                  } mt-4`}
                  style={{ color: theme.palette.accentText }}
                >
                  {signatureLine}
                </p>

                {renderActionButtons('center')}
              </div>
            </div>
          </motion.div>
        )}

        {shareFeedback && (
          <p
            className="relative z-10 mt-4 text-center text-xs font-medium"
            style={{ color: theme.palette.accentText }}
          >
            {shareFeedback}
          </p>
        )}
      </div>
    </Card3DWrapper>
  );
};
