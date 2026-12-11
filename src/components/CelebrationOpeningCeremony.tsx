import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Mail, Printer, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import type { PublicCardView } from '../types';
import { getThemeById } from '../templates/allThemes';
import { getCategoryBySlug } from '../templates/categories';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { HolidayMusicPlayer, MUSIC_TRACK_LABELS } from '../utils/musicSynthesizer';
import { AnimatedCardView } from './AnimatedCardView';

interface CelebrationOpeningCeremonyProps {
  card: PublicCardView;
}

export const CelebrationOpeningCeremony: React.FC<CelebrationOpeningCeremonyProps> = ({
  card,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const theme = getThemeById(card.themeId);
  const category = getCategoryBySlug(card.category);
  const isUrdu =
    card.language === 'ur' || card.fontStyle === 'urdu-nastaliq' || theme.language === 'ur';
  const isBookStyle = card.card3DStyle === 'book-fold';
  const hasMusic = card.musicTrack !== 'none';

  const [stage, setStage] = useState<'sealed' | 'opening' | 'revealed'>('sealed');
  const [burstKey, setBurstKey] = useState(0);
  const [burstActive, setBurstActive] = useState(false);
  const [playMusicOnOpen, setPlayMusicOnOpen] = useState(true);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);

  const timersRef = useRef<number[]>([]);
  const playerRef = useRef<HolidayMusicPlayer | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const stopMusic = () => {
    playerRef.current?.stop();
    setIsPlayingMusic(false);
  };

  // Reset ceremony & clean up audio/timers when switching cards or unmounting
  useEffect(() => {
    clearTimers();
    stopMusic();
    setStage('sealed');
    setBurstActive(false);
    setPlayMusicOnOpen(true);
    return () => {
      clearTimers();
      playerRef.current?.stop();
    };
  }, [card.slug]);

  const burstParticles = useMemo(() => {
    const colors = [
      ...theme.palette.lightBulbColors,
      theme.palette.accentText,
      theme.palette.accentColor,
      '#FFFFFF',
    ];
    return Array.from({ length: 52 }, (_, i) => {
      const angle = ((i * 137.5) % 360) * (Math.PI / 180);
      const distance = 110 + (i % 7) * 48;
      const bx = Math.round(Math.cos(angle) * distance);
      const by = Math.round(Math.sin(angle) * distance - 95);
      const rot = (i % 2 === 0 ? 1 : -1) * (180 + (i % 5) * 110);
      const size = 6 + (i % 4) * 3;
      const dur = 1.65 + (i % 5) * 0.28;
      const delay = (i % 8) * 0.04;
      const color = colors[i % colors.length];
      const shape =
        card.category === 'valentine' || card.category === 'anniversary'
          ? i % 3 === 0
            ? 'heart'
            : 'confetti'
          : card.category === 'eid'
          ? i % 2 === 0
            ? 'star'
            : 'confetti'
          : i % 4 === 0
          ? 'star'
          : 'confetti';

      return { id: i, bx, by, rot, size, dur, delay, color, shape };
    });
  }, [card.category, theme.palette.accentColor, theme.palette.accentText, theme.palette.lightBulbColors]);

  const triggerBurst = () => {
    if (prefersReducedMotion) return;
    setBurstKey((k) => k + 1);
    setBurstActive(true);
    const t = window.setTimeout(() => {
      setBurstActive(false);
    }, 3400);
    timersRef.current.push(t);
  };

  const handleToggleMusic = () => {
    if (!hasMusic) return;
    if (!playerRef.current) {
      playerRef.current = new HolidayMusicPlayer();
    }
    if (isPlayingMusic) {
      playerRef.current.stop();
      setIsPlayingMusic(false);
    } else {
      playerRef.current.start(card.musicTrack);
      setIsPlayingMusic(true);
    }
  };

  const handleTriggerOpen = () => {
    if (stage !== 'sealed') return;

    // Start music synchronously inside explicit user click gesture if enabled
    if (hasMusic && playMusicOnOpen) {
      if (!playerRef.current) {
        playerRef.current = new HolidayMusicPlayer();
      }
      playerRef.current.start(card.musicTrack);
      setIsPlayingMusic(true);
    }

    if (prefersReducedMotion) {
      setStage('revealed');
      return;
    }

    clearTimers();
    setStage('opening');
    triggerBurst();

    const t1 = window.setTimeout(() => {
      setStage('revealed');
    }, 950);

    timersRef.current.push(t1);
  };

  const handleReplay = () => {
    clearTimers();
    stopMusic();
    setBurstActive(false);
    setStage('sealed');
  };

  const handleCelebrateAgain = () => {
    clearTimers();
    triggerBurst();
  };

  const handlePrintKeepsake = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const coverTitle =
    card.cardTitle || (isUrdu ? category.urduDefaultTitle : category.defaultTitle);

  return (
    <div className="relative w-full">
      {/* CELEBRATION PARTICLE BURST OVERLAY */}
      {burstActive && !prefersReducedMotion && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="print:hidden pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
        >
          {/* Radiant golden celebration shockwave */}
          <div
            className="animate-celebration-halo absolute h-56 w-56 rounded-full border-4"
            style={{
              borderColor: theme.palette.accentText,
              boxShadow: `0 0 60px 18px ${theme.palette.accentText}55`,
            }}
          />

          {/* 52-piece Confetti, Starburst & Heart Celebration Fountain */}
          {burstParticles.map((p) => {
            if (p.shape === 'star') {
              return (
                <svg
                  key={p.id}
                  viewBox="0 0 24 24"
                  className="animate-celebration-pop absolute"
                  style={
                    {
                      width: `${p.size + 6}px`,
                      height: `${p.size + 6}px`,
                      fill: p.color,
                      '--burst-x': `${p.bx}px`,
                      '--burst-y': `${p.by}px`,
                      '--burst-rot': `${p.rot}deg`,
                      '--burst-dur': `${p.dur}s`,
                      '--burst-delay': `${p.delay}s`,
                    } as React.CSSProperties
                  }
                >
                  <polygon points="12,1 14.5,9.5 23,12 14.5,14.5 12,23 9.5,14.5 1,12 9.5,9.5" />
                </svg>
              );
            }

            if (p.shape === 'heart') {
              return (
                <svg
                  key={p.id}
                  viewBox="0 0 24 24"
                  className="animate-celebration-pop absolute"
                  style={
                    {
                      width: `${p.size + 5}px`,
                      height: `${p.size + 5}px`,
                      fill: p.color,
                      '--burst-x': `${p.bx}px`,
                      '--burst-y': `${p.by}px`,
                      '--burst-rot': `${p.rot}deg`,
                      '--burst-dur': `${p.dur}s`,
                      '--burst-delay': `${p.delay}s`,
                    } as React.CSSProperties
                  }
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              );
            }

            return (
              <span
                key={p.id}
                className="animate-celebration-pop absolute rounded-xs"
                style={
                  {
                    width: `${p.size + 3}px`,
                    height: `${Math.max(4, p.size - 2)}px`,
                    backgroundColor: p.color,
                    '--burst-x': `${p.bx}px`,
                    '--burst-y': `${p.by}px`,
                    '--burst-rot': `${p.rot}deg`,
                    '--burst-dur': `${p.dur}s`,
                    '--burst-delay': `${p.delay}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      )}

      {/* STAGE 1 & 2: SEALED 3D INVITATION COVER / HINGED OPENING ANIMATION */}
      {stage !== 'revealed' ? (
        <div className="card-3d-scene py-3 sm:py-6">
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className={`preserve-3d relative mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border-2 p-7 text-center shadow-2xl transition-all duration-700 sm:p-12 ${
              stage === 'opening' ? '-translate-y-6 scale-105 opacity-0' : ''
            }`}
            style={{
              background: `linear-gradient(155deg, ${theme.palette.cardSurface} 0%, ${theme.palette.canvasBg} 100%)`,
              borderColor: theme.palette.accentText,
              color: theme.palette.headingColor,
              minHeight: '440px',
              boxShadow: `0 28px 70px -15px rgba(0,0,0,0.65), 0 0 44px -10px ${theme.palette.accentColor}44`,
            }}
          >
            {/* Subtle embossed inner border */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 rounded-xl border opacity-30"
              style={{ borderColor: theme.palette.accentText }}
            />

            {/* Ambient shimmering sparkles on sealed envelope */}
            {!prefersReducedMotion && (
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                aria-hidden="true"
              >
                {[12, 24, 38, 65, 78, 88].map((leftPct, i) => (
                  <span
                    key={leftPct}
                    className="animate-twinkle absolute h-2 w-2 rounded-full"
                    style={
                      {
                        left: `${leftPct}%`,
                        top: `${(i * 17 + 12) % 80}%`,
                        backgroundColor: theme.palette.accentText,
                        boxShadow: `0 0 10px 2px ${theme.palette.accentText}`,
                        '--twinkle-delay': `${i * 0.35}s`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {/* Lower diagonal envelope folds */}
            {!isBookStyle && (
              <svg
                viewBox="0 0 600 440"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              >
                <line
                  x1="0"
                  y1="440"
                  x2="235"
                  y2="210"
                  stroke={theme.palette.accentText}
                  strokeWidth="1.5"
                />
                <line
                  x1="600"
                  y1="440"
                  x2="365"
                  y2="210"
                  stroke={theme.palette.accentText}
                  strokeWidth="1.5"
                />
              </svg>
            )}

            {/* Top Hinged 3D Flap for Envelope OR Book Spine for Book Cover */}
            {!isBookStyle ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-44 origin-top transition-transform duration-700"
                style={{
                  transform: stage === 'opening' ? 'rotateX(-170deg)' : 'rotateX(0deg)',
                  transformStyle: 'preserve-3d',
                }}
              >
                <svg
                  viewBox="0 0 600 200"
                  preserveAspectRatio="none"
                  className="h-full w-full opacity-45"
                >
                  <polygon
                    points="0,0 300,190 600,0"
                    fill={theme.palette.accentColor}
                    fillOpacity="0.32"
                    stroke={theme.palette.accentText}
                    strokeWidth="2"
                  />
                </svg>
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-4 rounded-l-xl"
                style={{ backgroundColor: theme.palette.accentColor }}
              />
            )}

            {/* 3D Rising Card Peek during Opening */}
            {stage === 'opening' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-8 h-32 -translate-y-10 rounded-t-xl border border-white/30 bg-white/90 shadow-2xl transition-transform duration-700"
              />
            )}

            {/* Invitation Envelope Content */}
            <div className="relative z-10 flex flex-col items-center">
              <button
                type="button"
                onClick={handleTriggerOpen}
                aria-label={isUrdu ? 'اپنا جشن کارڈ کھولیں' : 'Open your celebration greeting card'}
                className={`relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-full border-2 text-white shadow-2xl transition-transform duration-300 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  stage === 'opening' ? 'scale-150 opacity-0' : 'animate-gift-bob'
                }`}
                style={{
                  backgroundColor: theme.palette.accentColor,
                  borderColor: theme.palette.accentText,
                  boxShadow: `0 0 28px ${theme.palette.accentColor}88`,
                }}
              >
                {isBookStyle ? <BookOpen className="h-8 w-8" /> : <Mail className="h-8 w-8" />}
              </button>

              <p
                className={`mt-6 text-xs font-semibold ${
                  isUrdu ? 'font-card-urdu text-base' : 'tracking-[0.22em] uppercase'
                }`}
                style={{ color: theme.palette.accentText }}
              >
                {category.emoji} {coverTitle}
              </p>

              <h1
                className={`${
                  isUrdu ? 'font-card-urdu text-3xl sm:text-4xl' : 'font-display text-3xl sm:text-4xl'
                } mt-3 font-semibold text-balance`}
              >
                {isUrdu
                  ? `خصوصی تحفہ بنام ${card.recipientName}`
                  : `A Special Greeting for ${card.recipientName}`}
              </h1>

              <p
                className={`mt-3 text-sm opacity-85 ${isUrdu ? 'font-card-urdu text-base' : ''}`}
                style={{ color: theme.palette.bodyColor }}
              >
                {isUrdu ? `منجانب: ${card.senderName}` : `With love from ${card.senderName}`}
              </p>

              <button
                type="button"
                onClick={handleTriggerOpen}
                className="mt-8 inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-semibold whitespace-nowrap shadow-xl transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: theme.palette.isLight
                    ? theme.palette.accentColor
                    : theme.palette.accentText,
                  color: theme.palette.isLight ? '#FFFFFF' : '#0B1310',
                }}
              >
                <Sparkles className="h-4 w-4" />
                <span>{isUrdu ? 'اپنا جشن کارڈ کھولیں' : 'Tap to Open Your Card'}</span>
              </button>

              {hasMusic && (
                <button
                  type="button"
                  onClick={() => setPlayMusicOnOpen((prev) => !prev)}
                  aria-pressed={playMusicOnOpen}
                  className="mt-3 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ color: theme.palette.bodyColor }}
                >
                  {playMusicOnOpen ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" style={{ color: theme.palette.accentText }} />
                      <span>
                        {isUrdu
                          ? `کھلنے پر موسیقی چلے گی (${MUSIC_TRACK_LABELS[card.musicTrack]})`
                          : `Plays ${MUSIC_TRACK_LABELS[card.musicTrack]} on open`}
                      </span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      <span>{isUrdu ? 'خاموشی سے کھولیں' : 'Opening silently (tap to enable music)'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* STAGE 3: GRAND REVEALED ANIMATED CARD (NO SHARE/COPY BUTTONS) */
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 26 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <AnimatedCardView
            category={card.category}
            themeId={card.themeId}
            cardTitle={card.cardTitle}
            recipientName={card.recipientName}
            senderName={card.senderName}
            message={card.message}
            backgroundStyle={card.backgroundStyle}
            animationStyle={card.animationStyle}
            musicTrack={card.musicTrack}
            layoutStyle={card.layoutStyle}
            fontStyle={card.fontStyle}
            card3DStyle={card.card3DStyle}
            language={card.language}
            photoMode={card.photoMode}
            photoFrame={card.photoFrame}
            photoUrl={card.photoUrl}
            secondaryPhotoUrl={card.secondaryPhotoUrl}
            skipInitialCover
            showShareActions={false}
            controlledIsPlaying={hasMusic ? isPlayingMusic : undefined}
            onControlledToggleMusic={hasMusic ? handleToggleMusic : undefined}
          />

          {/* Quiet Recipient Keepsake Actions Below the Card */}
          <div className="print:hidden mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={handleCelebrateAgain}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium whitespace-nowrap text-[#E8C56E] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isUrdu ? 'دوبارہ جشن منائیں' : 'Celebrate'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium whitespace-nowrap text-[#E5E0D5] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isUrdu ? 'دوبارہ کھولیں' : 'Replay Opening'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintKeepsake}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium whitespace-nowrap text-[#E5E0D5] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isUrdu ? 'محفوظ / پرنٹ کریں' : 'Print Keepsake'}</span>
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};
