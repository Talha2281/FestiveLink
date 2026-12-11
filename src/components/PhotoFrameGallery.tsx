import React, { useEffect, useState } from 'react';
import type { PhotoFrameStyle, PhotoMode, ThemePalette } from '../types';
import { sanitizeDisplayUrl } from '../utils/validation';

export const PHOTO_FRAME_LABELS: Record<PhotoFrameStyle, string> = {
  'classic-mat': 'Classic Gallery Mat',
  'polaroid-stack': 'Polaroid Keepsake Stack',
  'mughal-arch': 'Mughal Mehrab Arch',
  'floral-wreath': 'Floral Halo Wreath',
  'interlocking-circles': 'Couple Interlocking Circles',
  'wax-stamp-ribbon': 'Wax-Seal Ribbon Portrait',
  'vintage-film': 'Cinema Filmstrip Frame',
  'heart-cameo': 'Heart Locket Cameo',
  'royal-octagon': 'Royal Mughal Octagon',
  'scalloped-lace': 'Scalloped Ivory Lace',
  'torn-deckle': 'Deckled Atelier Paper',
  'floating-prism': '3D Floating Prism Glass',
};

interface PhotoFrameGalleryProps {
  photoUrl?: string | null;
  secondaryPhotoUrl?: string | null;
  photoMode?: PhotoMode;
  photoFrame?: PhotoFrameStyle;
  recipientName: string;
  palette: ThemePalette;
  compact?: boolean;
  isRtl?: boolean;
}

export const PhotoFrameGallery: React.FC<PhotoFrameGalleryProps> = ({
  photoUrl,
  secondaryPhotoUrl,
  photoMode = 'single',
  photoFrame = 'classic-mat',
  recipientName,
  palette,
  compact = false,
  isRtl = false,
}) => {
  const safePrimary = sanitizeDisplayUrl(photoUrl);
  const safeSecondary = sanitizeDisplayUrl(secondaryPhotoUrl);
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [secondaryFailed, setSecondaryFailed] = useState(false);

  useEffect(() => {
    setPrimaryFailed(false);
  }, [photoUrl]);

  useEffect(() => {
    setSecondaryFailed(false);
  }, [secondaryPhotoUrl]);

  const activePrimary = safePrimary && !primaryFailed ? safePrimary : null;
  const activeSecondary = safeSecondary && !secondaryFailed ? safeSecondary : null;

  if (!activePrimary && !activeSecondary) {
    return null;
  }

  // Gather active photos: if only secondary uploaded, promote it cleanly; if couple mode and both uploaded, show pair
  const firstSrc = activePrimary || activeSecondary!;
  const isCouplePair = photoMode === 'couple' && Boolean(activePrimary && activeSecondary);

  const singleImgCls = compact ? 'h-28 w-44 sm:h-32 sm:w-48' : 'h-44 w-64 sm:h-52 sm:w-72';
  const squareImgCls = compact ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-36 w-36 sm:h-44 sm:w-44';
  const pairImgCls = compact ? 'h-22 w-22 sm:h-24 sm:w-24' : 'h-32 w-32 sm:h-36 sm:w-36';
  const tallPairCls = compact ? 'h-24 w-20 sm:h-28 sm:w-22' : 'h-36 w-28 sm:h-40 sm:w-32';

  const onErrPrimary = () => {
    if (activePrimary) setPrimaryFailed(true);
    else setSecondaryFailed(true);
  };

  // Frame 1: Classic Gallery Mat
  if (photoFrame === 'classic-mat') {
    return (
      <div
        className="mt-4 inline-flex items-center gap-2.5 rounded-xl border p-2 shadow-md"
        style={{
          borderColor: palette.cardBorder,
          backgroundColor: palette.isLight ? '#FFFFFF' : palette.cardSurface,
        }}
      >
        <img
          src={firstSrc}
          alt={`Celebration portrait for ${recipientName}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={onErrPrimary}
          className={`${isCouplePair ? pairImgCls : singleImgCls} rounded-lg object-cover`}
        />
        {isCouplePair && activeSecondary && (
          <img
            src={activeSecondary}
            alt={`Partner portrait for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setSecondaryFailed(true)}
            className={`${pairImgCls} rounded-lg object-cover`}
          />
        )}
      </div>
    );
  }

  // Frame 2: Polaroid Keepsake Stack
  if (photoFrame === 'polaroid-stack') {
    return (
      <div className="mt-4 inline-flex items-center justify-center">
        <div
          className={`relative rounded-sm bg-[#FFFDF9] p-2 pb-5 shadow-xl ${
            isCouplePair ? '-rotate-3' : '-rotate-2'
          }`}
          style={{ border: `1px solid ${palette.cardBorder}` }}
        >
          <img
            src={firstSrc}
            alt={`Polaroid memory for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={onErrPrimary}
            className={`${isCouplePair ? pairImgCls : compact ? 'h-24 w-36' : 'h-40 w-56'} object-cover`}
          />
          <p className="font-card-handwritten mt-1 text-center text-sm font-semibold text-slate-700">
            {recipientName}
          </p>
        </div>

        {isCouplePair && activeSecondary && (
          <div
            className="relative -ml-3 rotate-3 rounded-sm bg-[#FFFDF9] p-2 pb-5 shadow-xl"
            style={{ border: `1px solid ${palette.cardBorder}` }}
          >
            <img
              src={activeSecondary}
              alt={`Couple polaroid memory for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setSecondaryFailed(true)}
              className={`${pairImgCls} object-cover`}
            />
            <p className="font-card-handwritten mt-1 text-center text-sm font-semibold text-slate-700">
              ♥
            </p>
          </div>
        )}
      </div>
    );
  }

  // Frame 3: Mughal Mehrab Arch (Ideal for Urdu / Desi Weddings & Eid)
  if (photoFrame === 'mughal-arch') {
    return (
      <div className="mt-4 inline-flex items-end justify-center gap-3">
        <div
          className="relative overflow-hidden rounded-t-full rounded-b-lg border-2 p-1.5 shadow-lg"
          style={{
            borderColor: palette.accentText,
            backgroundColor: palette.cardSurface,
          }}
        >
          <div
            className="overflow-hidden rounded-t-full rounded-b-md border"
            style={{ borderColor: palette.cardBorder }}
          >
            <img
              src={firstSrc}
              alt={`Mughal arch portrait for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={onErrPrimary}
              className={`${isCouplePair ? tallPairCls : compact ? 'h-28 w-24' : 'h-44 w-36'} object-cover`}
            />
          </div>
        </div>
        {isCouplePair && activeSecondary && (
          <div
            className="relative overflow-hidden rounded-t-full rounded-b-lg border-2 p-1.5 shadow-lg"
            style={{
              borderColor: palette.accentText,
              backgroundColor: palette.cardSurface,
            }}
          >
            <div
              className="overflow-hidden rounded-t-full rounded-b-md border"
              style={{ borderColor: palette.cardBorder }}
            >
              <img
                src={activeSecondary}
                alt={`Couple arch portrait for ${recipientName}`}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setSecondaryFailed(true)}
                className={`${tallPairCls} object-cover`}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Frame 4: Floral Halo Wreath
  if (photoFrame === 'floral-wreath') {
    return (
      <div className="mt-4 inline-flex items-center justify-center gap-3">
        {[firstSrc, ...(isCouplePair && activeSecondary ? [activeSecondary] : [])].map((src, idx) => (
          <div key={idx} className="relative flex items-center justify-center p-2">
            <svg
              viewBox="0 0 120 120"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <circle
                cx="60"
                cy="60"
                r="55"
                fill="none"
                stroke={palette.accentText}
                strokeWidth="1.5"
                strokeDasharray="5 4"
                opacity="0.75"
              />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <circle
                  key={deg}
                  cx={60 + 55 * Math.cos((deg * Math.PI) / 180)}
                  cy={60 + 55 * Math.sin((deg * Math.PI) / 180)}
                  r="3.2"
                  fill={palette.accentColor}
                />
              ))}
            </svg>
            <img
              src={src}
              alt={`Floral wreath portrait ${idx + 1} for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={idx === 0 ? onErrPrimary : () => setSecondaryFailed(true)}
              className={`${isCouplePair ? pairImgCls : squareImgCls} rounded-full border-2 object-cover shadow-md`}
              style={{ borderColor: palette.accentText }}
            />
          </div>
        ))}
      </div>
    );
  }

  // Frame 5: Interlocking Circles (Couple Showcase)
  if (photoFrame === 'interlocking-circles') {
    return (
      <div className="mt-4 inline-flex items-center justify-center">
        <div
          className="relative z-10 overflow-hidden rounded-full border-[3px] p-1 shadow-xl"
          style={{
            borderColor: palette.accentText,
            backgroundColor: palette.cardSurface,
          }}
        >
          <img
            src={firstSrc}
            alt={`Portrait one for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={onErrPrimary}
            className={`${isCouplePair ? pairImgCls : squareImgCls} rounded-full object-cover`}
          />
        </div>
        {isCouplePair && activeSecondary && (
          <div
            className="relative -ml-5 overflow-hidden rounded-full border-[3px] p-1 shadow-xl"
            style={{
              borderColor: palette.accentColor,
              backgroundColor: palette.cardSurface,
            }}
          >
            <img
              src={activeSecondary}
              alt={`Portrait two for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setSecondaryFailed(true)}
              className={`${pairImgCls} rounded-full object-cover`}
            />
          </div>
        )}
      </div>
    );
  }

  // Frame 6: Wax-Seal Ribbon Portrait
  if (photoFrame === 'wax-stamp-ribbon') {
    return (
      <div className="relative mt-4 inline-block">
        <div
          className="flex items-center gap-2 rounded-lg border-2 p-2 shadow-lg"
          style={{
            borderColor: palette.accentText,
            backgroundColor: palette.cardSurface,
          }}
        >
          <img
            src={firstSrc}
            alt={`Keepsake portrait for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={onErrPrimary}
            className={`${isCouplePair ? pairImgCls : singleImgCls} rounded object-cover`}
          />
          {isCouplePair && activeSecondary && (
            <img
              src={activeSecondary}
              alt={`Partner keepsake for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setSecondaryFailed(true)}
              className={`${pairImgCls} rounded object-cover`}
            />
          )}
        </div>
        <div
          aria-hidden="true"
          className="mx-auto -mt-3.5 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold text-white shadow-md"
          style={{
            backgroundColor: palette.accentColor,
            borderColor: palette.accentText,
          }}
        >
          ✦
        </div>
      </div>
    );
  }

  // Frame 7: Vintage Cinema Filmstrip
  if (photoFrame === 'vintage-film') {
    return (
      <div className="mt-4 inline-block rounded-lg bg-[#141414] px-3 py-2.5 shadow-xl">
        <div className="mb-1.5 flex justify-between gap-2 px-1">
          {[0, 1, 2, 3, 4, 5].map((dot) => (
            <span key={dot} className="h-1.5 w-2.5 rounded-[1px] bg-white/75" />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <img
            src={firstSrc}
            alt={`Film frame portrait for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={onErrPrimary}
            className={`${isCouplePair ? pairImgCls : singleImgCls} border border-white/25 object-cover`}
          />
          {isCouplePair && activeSecondary && (
            <img
              src={activeSecondary}
              alt={`Film frame partner for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setSecondaryFailed(true)}
              className={`${pairImgCls} border border-white/25 object-cover`}
            />
          )}
        </div>
        <div className="mt-1.5 flex justify-between gap-2 px-1">
          {[0, 1, 2, 3, 4, 5].map((dot) => (
            <span key={dot} className="h-1.5 w-2.5 rounded-[1px] bg-white/75" />
          ))}
        </div>
      </div>
    );
  }

  // Frame 8: Heart Locket Cameo
  if (photoFrame === 'heart-cameo') {
    return (
      <div className="mt-4 inline-flex items-center justify-center gap-3">
        <div
          className="relative overflow-hidden rounded-t-[60px] rounded-b-[70px] border-[3px] p-1.5 shadow-lg"
          style={{
            borderColor: palette.accentColor,
            backgroundColor: palette.cardSurface,
          }}
        >
          <img
            src={firstSrc}
            alt={`Cameo portrait for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={onErrPrimary}
            className={`${isCouplePair ? pairImgCls : squareImgCls} rounded-t-[52px] rounded-b-[62px] object-cover`}
          />
        </div>
        {isCouplePair && activeSecondary && (
          <div
            className="relative overflow-hidden rounded-t-[60px] rounded-b-[70px] border-[3px] p-1.5 shadow-lg"
            style={{
              borderColor: palette.accentText,
              backgroundColor: palette.cardSurface,
            }}
          >
            <img
              src={activeSecondary}
              alt={`Cameo partner portrait for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setSecondaryFailed(true)}
              className={`${pairImgCls} rounded-t-[52px] rounded-b-[62px] object-cover`}
            />
          </div>
        )}
      </div>
    );
  }

  // Frame 9: Royal Mughal Octagon
  if (photoFrame === 'royal-octagon') {
    const octClip = 'polygon(22% 0%, 78% 0%, 100% 22%, 100% 78%, 78% 100%, 22% 100%, 0% 78%, 0% 22%)';
    return (
      <div className="mt-4 inline-flex items-center justify-center gap-3">
        {[firstSrc, ...(isCouplePair && activeSecondary ? [activeSecondary] : [])].map((src, idx) => (
          <div
            key={idx}
            className="p-1.5 shadow-xl"
            style={{
              background: `linear-gradient(135deg, ${palette.accentText}, ${palette.accentColor})`,
              clipPath: octClip,
            }}
          >
            <div className="p-1" style={{ backgroundColor: palette.cardSurface, clipPath: octClip }}>
              <img
                src={src}
                alt={`Royal octagon portrait ${idx + 1} for ${recipientName}`}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={idx === 0 ? onErrPrimary : () => setSecondaryFailed(true)}
                className={`${isCouplePair ? pairImgCls : squareImgCls} object-cover`}
                style={{ clipPath: octClip }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Frame 10: Scalloped Ivory Lace
  if (photoFrame === 'scalloped-lace') {
    return (
      <div
        className="mt-4 inline-flex items-center gap-2.5 rounded-2xl border-[3px] border-dotted p-2.5 shadow-md"
        style={{
          borderColor: palette.accentText,
          backgroundColor: palette.isLight ? '#FFFFFF' : palette.cardSurface,
        }}
      >
        <div
          className="flex items-center gap-2 rounded-xl border p-1"
          style={{ borderColor: palette.cardBorder }}
        >
          <img
            src={firstSrc}
            alt={`Lace bordered portrait for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={onErrPrimary}
            className={`${isCouplePair ? pairImgCls : singleImgCls} rounded-lg object-cover`}
          />
          {isCouplePair && activeSecondary && (
            <img
              src={activeSecondary}
              alt={`Lace partner portrait for ${recipientName}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setSecondaryFailed(true)}
              className={`${pairImgCls} rounded-lg object-cover`}
            />
          )}
        </div>
      </div>
    );
  }

  // Frame 11: Deckled Atelier Paper
  if (photoFrame === 'torn-deckle') {
    return (
      <div
        className={`mt-4 inline-flex items-center gap-2.5 rounded-md bg-[#FAF6EE] p-3 shadow-lg ${
          isRtl ? '-rotate-1' : 'rotate-1'
        }`}
        style={{
          border: `1px dashed ${palette.accentColor}`,
          boxShadow: `0 10px 24px -8px rgba(0,0,0,0.32)`,
        }}
      >
        <img
          src={firstSrc}
          alt={`Deckled print for ${recipientName}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={onErrPrimary}
          className={`${isCouplePair ? pairImgCls : singleImgCls} rounded-xs object-cover`}
        />
        {isCouplePair && activeSecondary && (
          <img
            src={activeSecondary}
            alt={`Deckled couple print for ${recipientName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setSecondaryFailed(true)}
            className={`${pairImgCls} rounded-xs object-cover`}
          />
        )}
      </div>
    );
  }

  // Frame 12: 3D Floating Prism Glass
  return (
    <div
      className="mt-4 inline-flex items-center gap-2.5 rounded-2xl border p-2 shadow-2xl"
      style={{
        borderColor: 'rgba(255,255,255,0.45)',
        background: `linear-gradient(135deg, rgba(255,255,255,0.22), ${palette.accentColor}26)`,
        backdropFilter: 'blur(8px)',
        transform: 'translateZ(26px)',
      }}
    >
      <img
        src={firstSrc}
        alt={`Floating glass portrait for ${recipientName}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={onErrPrimary}
        className={`${isCouplePair ? pairImgCls : singleImgCls} rounded-xl object-cover shadow-md`}
      />
      {isCouplePair && activeSecondary && (
        <img
          src={activeSecondary}
          alt={`Floating glass partner portrait for ${recipientName}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setSecondaryFailed(true)}
          className={`${pairImgCls} rounded-xl object-cover shadow-md`}
        />
      )}
    </div>
  );
};
