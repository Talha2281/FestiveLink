import React, { useEffect, useState } from 'react';
import { BookOpen, Mail, Rotate3d } from 'lucide-react';
import type { Card3DStyle, OccasionCategorySlug, ThemePalette } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

export const CARD_3D_STYLE_LABELS: Record<Card3DStyle, string> = {
  'floating-3d': '3D Floating Stage',
  'envelope-open': '3D Envelope Reveal',
  'book-fold': '3D Folding Book Card',
  flat: 'Classic Flat Card',
};

interface Card3DWrapperProps {
  card3DStyle?: Card3DStyle;
  palette: ThemePalette;
  category: OccasionCategorySlug;
  recipientName: string;
  senderName: string;
  cardTitle: string;
  compact?: boolean;
  skipInitialCover?: boolean;
  isRtl?: boolean;
  children: React.ReactNode;
}

export const Card3DWrapper: React.FC<Card3DWrapperProps> = ({
  card3DStyle = 'floating-3d',
  palette,
  recipientName,
  senderName,
  cardTitle,
  compact = false,
  skipInitialCover = false,
  isRtl = false,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [isOpened, setIsOpened] = useState<boolean>(
    skipInitialCover || compact || card3DStyle === 'floating-3d' || card3DStyle === 'flat'
  );

  useEffect(() => {
    if (skipInitialCover || card3DStyle === 'floating-3d' || card3DStyle === 'flat') {
      setIsOpened(true);
    } else if (compact) {
      // Compact previews show the card content directly while keeping the toggle available
      setIsOpened(true);
    } else {
      setIsOpened(false);
    }
  }, [card3DStyle, compact, skipInitialCover]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || card3DStyle === 'flat') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    const maxTilt = card3DStyle === 'floating-3d' ? 8 : 5;
    const ry = (xPct - 0.5) * maxTilt * 2;
    const rx = (0.5 - yPct) * maxTilt * 2;
    setTilt({
      rx: Number(rx.toFixed(2)),
      ry: Number(ry.toFixed(2)),
      gx: Math.round(xPct * 100),
      gy: Math.round(yPct * 100),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  // Classic Flat mode
  if (card3DStyle === 'flat') {
    return <div className="relative">{children}</div>;
  }

  // Interactive 3D Envelope Reveal
  if (card3DStyle === 'envelope-open' && !isOpened) {
    return (
      <div className="card-3d-scene py-4">
        <div
          className="relative mx-auto flex max-w-xl cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border p-8 text-center shadow-2xl transition-transform duration-500 hover:scale-[1.015] sm:p-12"
          style={{
            background: `linear-gradient(155deg, ${palette.cardSurface} 0%, ${palette.canvasBg} 100%)`,
            borderColor: palette.accentText,
            color: palette.headingColor,
            minHeight: compact ? '280px' : '360px',
          }}
          onClick={() => setIsOpened(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpened(true);
            }
          }}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Envelope diagonal folds */}
          <svg
            viewBox="0 0 600 360"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
          >
            <polygon
              points="0,0 300,190 600,0"
              fill={palette.accentColor}
              fillOpacity="0.24"
              stroke={palette.accentText}
              strokeWidth="1.5"
            />
            <line x1="0" y1="360" x2="225" y2="145" stroke={palette.accentText} strokeWidth="1" />
            <line x1="600" y1="360" x2="375" y2="145" stroke={palette.accentText} strokeWidth="1" />
          </svg>

          {/* Wax Seal */}
          <div
            className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 text-2xl text-white shadow-xl"
            style={{
              backgroundColor: palette.accentColor,
              borderColor: palette.accentText,
            }}
          >
            <Mail className="h-7 w-7" />
          </div>

          <p
            className="relative z-10 mt-5 text-xs font-semibold tracking-[0.2em] uppercase"
            style={{ color: palette.accentText }}
          >
            {cardTitle}
          </p>
          <h3 className="font-display relative z-10 mt-2 text-2xl font-semibold sm:text-3xl">
            {isRtl ? `بنام: ${recipientName}` : `Special Delivery for ${recipientName}`}
          </h3>
          <p className="relative z-10 mt-2 text-sm opacity-80" style={{ color: palette.bodyColor }}>
            {isRtl ? `منجانب: ${senderName}` : `From ${senderName}`}
          </p>

          <span
            className="relative z-10 mt-7 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold shadow-md"
            style={{
              backgroundColor: palette.isLight ? palette.accentColor : palette.accentText,
              color: palette.isLight ? '#FFFFFF' : '#0B1310',
            }}
          >
            {isRtl ? 'کارڈ کھولنے کے لیے کلک کریں' : 'Tap to Open 3D Envelope'}
          </span>
        </div>
      </div>
    );
  }

  // Interactive 3D Folding Book Card cover
  if (card3DStyle === 'book-fold' && !isOpened) {
    return (
      <div className="card-3d-scene py-4">
        <div
          className="relative mx-auto flex max-w-md cursor-pointer flex-col items-center justify-center overflow-hidden rounded-r-2xl rounded-l-md border-2 p-8 text-center shadow-2xl transition-transform duration-500 hover:-rotate-y-6 sm:p-12"
          style={{
            background: `linear-gradient(145deg, ${palette.cardSurface} 0%, ${palette.canvasBg} 100%)`,
            borderColor: palette.accentText,
            color: palette.headingColor,
            minHeight: compact ? '300px' : '390px',
            boxShadow: `inset 12px 0 24px rgba(0,0,0,0.22), 18px 22px 45px rgba(0,0,0,0.45)`,
          }}
          onClick={() => setIsOpened(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpened(true);
            }
          }}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-3"
            style={{ backgroundColor: palette.accentColor }}
          />
          <BookOpen className="h-9 w-9" style={{ color: palette.accentText }} />
          <p
            className="mt-4 text-xs font-semibold tracking-[0.22em] uppercase"
            style={{ color: palette.accentText }}
          >
            {cardTitle}
          </p>
          <h3 className="font-display mt-3 text-3xl font-semibold">
            {recipientName}
          </h3>
          <div className="my-4 h-px w-16 opacity-60" style={{ backgroundColor: palette.accentText }} />
          <p className="text-sm opacity-80" style={{ color: palette.bodyColor }}>
            {isRtl ? `منجانب: ${senderName}` : `With wishes from ${senderName}`}
          </p>
          <span
            className="mt-7 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold shadow-md"
            style={{
              backgroundColor: palette.isLight ? palette.accentColor : palette.accentText,
              color: palette.isLight ? '#FFFFFF' : '#0B1310',
            }}
          >
            {isRtl ? 'کتابچہ کارڈ کھولیں' : 'Open 3D Folding Card'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="card-3d-scene relative">
      {!skipInitialCover && (card3DStyle === 'envelope-open' || card3DStyle === 'book-fold') && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => setIsOpened(false)}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-black/35 px-2.5 py-1 text-[11px] font-medium text-[#F7F4EC] backdrop-blur-xs hover:bg-black/55"
          >
            <Rotate3d className="h-3.5 w-3.5" />
            <span>{card3DStyle === 'envelope-open' ? 'Seal 3D Envelope' : 'Close 3D Cover'}</span>
          </button>
        </div>
      )}

      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="preserve-3d relative transition-transform duration-200 ease-out"
        style={
          prefersReducedMotion
            ? undefined
            : {
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }
        }
      >
        {/* Dynamic specular sheen on pointer move */}
        {!prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-2xl transition-opacity duration-200"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.16) 0%, transparent 55%)`,
              opacity: tilt.rx !== 0 || tilt.ry !== 0 ? 1 : 0,
            }}
          />
        )}
        {children}
      </div>
    </div>
  );
};
