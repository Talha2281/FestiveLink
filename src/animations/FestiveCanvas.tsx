import React, { useMemo } from 'react';
import type { AnimationStyle, OccasionCategorySlug, ThemePalette } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface FestiveCanvasProps {
  category: OccasionCategorySlug;
  palette: ThemePalette;
  animationStyle: AnimationStyle;
  density?: 'compact' | 'full';
}

export const FestiveCanvas: React.FC<FestiveCanvasProps> = ({
  category,
  palette,
  animationStyle,
  density = 'full',
}) => {
  const prefersReducedMotion = useReducedMotion();

  const particles = useMemo(() => {
    const count = density === 'compact' ? 16 : 28;
    return Array.from({ length: count }, (_, idx) => {
      const left = ((idx * 37 + 11) % 96) + 2;
      const size = (idx % 3) * 2 + 4;
      const duration = 7 + (idx % 6) * 1.3;
      const delay = -((idx * 1.3) % 10);
      const drift = (idx % 2 === 0 ? 1 : -1) * (14 + (idx % 4) * 8);
      const opacity = 0.35 + (idx % 4) * 0.14;
      const color = palette.lightBulbColors[idx % palette.lightBulbColors.length];
      return { id: idx, left, size, duration, delay, drift, opacity, color };
    });
  }, [density, palette.lightBulbColors]);

  const bulbs = useMemo(() => {
    const count = density === 'compact' ? 11 : 17;
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      color: palette.lightBulbColors[idx % palette.lightBulbColors.length],
      delay: `${(idx * 0.25).toFixed(2)}s`,
      duration: `${(2.1 + (idx % 3) * 0.5).toFixed(2)}s`,
    }));
  }, [density, palette.lightBulbColors]);

  const showTopGarland = animationStyle !== 'calm-minimal';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Top Occasion Garland */}
      {showTopGarland && category === 'eid' && (
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-around px-6">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className={`flex flex-col items-center ${
                prefersReducedMotion ? '' : 'animate-lantern-swing'
              }`}
              style={{ animationDelay: `${idx * 0.45}s` }}
            >
              <div
                className="w-px"
                style={{
                  height: idx % 2 === 0 ? '20px' : '32px',
                  backgroundColor: palette.accentText,
                  opacity: 0.55,
                }}
              />
              <svg viewBox="0 0 24 32" className="h-7 w-5">
                <path
                  d="M12 2 L17 9 L15 23 L12 29 L9 23 L7 9 Z"
                  fill={palette.accentText}
                  opacity="0.9"
                />
                <circle cx="12" cy="15" r="2.8" fill="#FFFDF5" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {showTopGarland && category !== 'eid' && (
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between px-4 pt-1">
          <svg
            viewBox="0 0 1200 36"
            className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full opacity-40"
            preserveAspectRatio="none"
          >
            <path
              d="M0,4 Q300,32 600,10 T1200,12"
              fill="none"
              stroke={palette.accentText}
              strokeWidth="1.5"
            />
          </svg>
          {bulbs.map((bulb, idx) => (
            <div
              key={bulb.id}
              className="relative flex flex-col items-center"
              style={{ marginTop: idx % 2 === 0 ? '4px' : '11px' }}
            >
              <span className="h-1.5 w-1.5 rounded-t-sm bg-neutral-700" />
              <span
                className={
                  prefersReducedMotion
                    ? 'h-2.5 w-2 rounded-full'
                    : 'animate-twinkle h-2.5 w-2 rounded-full'
                }
                style={
                  {
                    backgroundColor: bulb.color,
                    boxShadow: `0 0 10px 2px ${bulb.color}`,
                    '--twinkle-delay': bulb.delay,
                    '--twinkle-duration': bulb.duration,
                  } as React.CSSProperties
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Occasion Particle Layer (respects prefers-reduced-motion) */}
      {!prefersReducedMotion && animationStyle !== 'calm-minimal' && animationStyle !== 'twinkle-lights' && (
        <div className="absolute inset-0">
          {particles.map((p) => {
            if (animationStyle === 'floating-hearts') {
              return (
                <svg
                  key={p.id}
                  viewBox="0 0 24 24"
                  className="animate-heart-rise absolute top-0"
                  style={
                    {
                      left: `${p.left}%`,
                      width: `${p.size + 7}px`,
                      height: `${p.size + 7}px`,
                      fill: p.color,
                      '--flake-duration': `${p.duration}s`,
                      '--flake-delay': `${p.delay}s`,
                      '--flake-drift': `${p.drift}px`,
                      '--flake-opacity': p.opacity,
                    } as React.CSSProperties
                  }
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              );
            }

            if (animationStyle === 'confetti-burst') {
              return (
                <span
                  key={p.id}
                  className="animate-confetti-3d absolute top-0 rounded-xs"
                  style={
                    {
                      left: `${p.left}%`,
                      width: `${p.size + 3}px`,
                      height: `${Math.max(4, p.size - 1)}px`,
                      backgroundColor: p.color,
                      '--flake-duration': `${Math.max(5.5, p.duration - 1.5)}s`,
                      '--flake-delay': `${p.delay}s`,
                      '--flake-drift': `${p.drift}px`,
                      '--flake-opacity': Math.min(0.95, p.opacity + 0.25),
                    } as React.CSSProperties
                  }
                />
              );
            }

            if (animationStyle === 'fireworks-sparkle') {
              return (
                <svg
                  key={p.id}
                  viewBox="0 0 24 24"
                  className="animate-sparkle-3d absolute"
                  style={
                    {
                      left: `${p.left}%`,
                      top: `${((p.id * 29) % 80) + 6}%`,
                      width: `${p.size + 10}px`,
                      height: `${p.size + 10}px`,
                      fill: p.color,
                      '--twinkle-duration': `${Math.max(2.2, p.duration * 0.4)}s`,
                      '--twinkle-delay': `${(p.id * 0.25).toFixed(2)}s`,
                    } as React.CSSProperties
                  }
                >
                  <polygon points="12,1 14.5,9.5 23,12 14.5,14.5 12,23 9.5,14.5 1,12 9.5,9.5" />
                </svg>
              );
            }

            if (animationStyle === '3d-ribbons') {
              return (
                <span
                  key={p.id}
                  className="animate-confetti-3d absolute top-0 rounded-full"
                  style={
                    {
                      left: `${p.left}%`,
                      width: `${Math.max(4, p.size - 2)}px`,
                      height: `${p.size + 12}px`,
                      background: `linear-gradient(180deg, ${p.color}, ${palette.accentText})`,
                      '--flake-duration': `${p.duration + 0.5}s`,
                      '--flake-delay': `${p.delay}s`,
                      '--flake-drift': `${p.drift * 1.25}px`,
                      '--flake-opacity': Math.min(0.9, p.opacity + 0.2),
                    } as React.CSSProperties
                  }
                />
              );
            }

            if (animationStyle === 'floral-petals') {
              return (
                <span
                  key={p.id}
                  className="animate-confetti-3d absolute top-0"
                  style={
                    {
                      left: `${p.left}%`,
                      width: `${p.size + 5}px`,
                      height: `${p.size + 2}px`,
                      borderRadius: '70% 30% 70% 30%',
                      backgroundColor: p.color,
                      '--flake-duration': `${p.duration + 2}s`,
                      '--flake-delay': `${p.delay}s`,
                      '--flake-drift': `${p.drift}px`,
                      '--flake-opacity': p.opacity,
                    } as React.CSSProperties
                  }
                />
              );
            }

            if (animationStyle === 'golden-embers' || animationStyle === 'lantern-glow') {
              return (
                <span
                  key={p.id}
                  className="animate-ember-rise absolute top-0 rounded-full"
                  style={
                    {
                      left: `${p.left}%`,
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: p.color,
                      boxShadow: `0 0 8px ${p.color}`,
                      '--flake-duration': `${p.duration}s`,
                      '--flake-delay': `${p.delay}s`,
                      '--flake-drift': `${p.drift}px`,
                      '--flake-opacity': p.opacity,
                    } as React.CSSProperties
                  }
                />
              );
            }

            // Default: snowfall / festive-aurora
            return (
              <span
                key={p.id}
                className="animate-snowfall absolute top-0 rounded-full"
                style={
                  {
                    left: `${p.left}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: palette.snowColor,
                    '--flake-duration': `${p.duration}s`,
                    '--flake-delay': `${p.delay}s`,
                    '--flake-drift': `${p.drift}px`,
                    '--flake-opacity': p.opacity,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export const OccasionCenterpiece: React.FC<{
  category: OccasionCategorySlug;
  palette: ThemePalette;
  compact?: boolean;
}> = ({ category, palette, compact = false }) => {
  const prefersReducedMotion = useReducedMotion();
  const heightCls = compact ? 'h-24' : 'h-32';

  if (category === 'birthday') {
    return (
      <div className={`flex items-end justify-center gap-3 select-none ${heightCls}`} aria-hidden="true">
        {/* Birthday Cake with Flickering Candles */}
        <svg viewBox="0 0 120 120" className={compact ? 'h-24 w-24' : 'h-32 w-32'}>
          {/* Candle flames */}
          {[42, 60, 78].map((cx, i) => (
            <g key={cx}>
              <rect x={cx - 2.5} y="24" width="5" height="18" rx="1.5" fill={palette.lightBulbColors[i]} />
              <ellipse
                cx={cx}
                cy="18"
                rx="3.5"
                ry="5.5"
                fill="#FDE047"
                className={prefersReducedMotion ? '' : 'animate-twinkle'}
                style={{ animationDelay: `${i * 0.25}s` }}
              />
            </g>
          ))}
          {/* Top Tier */}
          <rect x="30" y="42" width="60" height="24" rx="5" fill={palette.accentColor} />
          <path d="M30 48 Q40 56 50 48 T70 48 T90 48 L90 42 L30 42 Z" fill={palette.headingColor} opacity="0.92" />
          {/* Bottom Tier */}
          <rect x="18" y="66" width="84" height="32" rx="6" fill={palette.accentText} />
          <path d="M18 73 Q32 82 46 73 T74 73 T102 73 L102 66 L18 66 Z" fill={palette.headingColor} opacity="0.9" />
          {/* Cake Stand */}
          <rect x="10" y="98" width="100" height="6" rx="3" fill={palette.headingColor} opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (category === 'wedding') {
    return (
      <div className={`flex items-center justify-center select-none ${heightCls}`} aria-hidden="true">
        <svg viewBox="0 0 140 110" className={compact ? 'h-24 w-28' : 'h-28 w-36'}>
          {/* Floral Wreath */}
          <circle
            cx="70"
            cy="55"
            r="44"
            fill="none"
            stroke={palette.accentText}
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.6"
          />
          {/* Interlocking Rings */}
          <circle
            cx="57"
            cy="56"
            r="22"
            fill="none"
            stroke={palette.accentText}
            strokeWidth="4.5"
            className={prefersReducedMotion ? '' : 'animate-gift-bob'}
          />
          <circle
            cx="83"
            cy="56"
            r="22"
            fill="none"
            stroke={palette.headingColor}
            strokeWidth="4.5"
            opacity="0.9"
            className={prefersReducedMotion ? '' : 'animate-gift-bob'}
            style={{ animationDelay: '0.6s' }}
          />
          {/* Diamond Accent */}
          <polygon points="83,24 89,31 83,38 77,31" fill={palette.accentText} />
        </svg>
      </div>
    );
  }

  if (category === 'valentine' || category === 'anniversary') {
    return (
      <div className={`flex items-center justify-center select-none ${heightCls}`} aria-hidden="true">
        <svg viewBox="0 0 120 110" className={compact ? 'h-24 w-24' : 'h-28 w-28'}>
          {/* Outer Halo */}
          <circle
            cx="60"
            cy="55"
            r="42"
            fill="none"
            stroke={palette.accentText}
            strokeWidth="1.2"
            opacity="0.45"
          />
          {/* Wax-Seal Style Heart */}
          <path
            d="M60 88 C60 88 22 65 22 40 C22 27 33 18 45 18 C52 18 57 22 60 27 C63 22 68 18 75 18 C87 18 98 27 98 40 C98 65 60 88 60 88 Z"
            fill={palette.accentColor}
            stroke={palette.accentText}
            strokeWidth="2.5"
            className={prefersReducedMotion ? '' : 'animate-gift-bob'}
          />
          {/* Inner Highlight */}
          <circle cx="43" cy="36" r="4" fill={palette.accentText} opacity="0.55" />
        </svg>
      </div>
    );
  }

  if (category === 'eid') {
    return (
      <div className={`flex items-center justify-center select-none ${heightCls}`} aria-hidden="true">
        <svg viewBox="0 0 130 120" className={compact ? 'h-24 w-28' : 'h-32 w-32'}>
          {/* Crescent Moon */}
          <path
            d="M68 16 A34 34 0 1 0 98 70 A26 26 0 1 1 68 16 Z"
            fill={palette.accentText}
            className={prefersReducedMotion ? '' : 'animate-gift-bob'}
          />
          {/* Twinkling Star */}
          <polygon
            points="82,30 85,37 92,37 86.5,41.5 88.5,49 82,44.5 75.5,49 77.5,41.5 72,37 79,37"
            fill={palette.headingColor}
            className={prefersReducedMotion ? '' : 'animate-twinkle'}
          />
          {/* Small Ornate Lantern */}
          <g className={prefersReducedMotion ? '' : 'animate-lantern-swing'}>
            <line x1="94" y1="52" x2="94" y2="66" stroke={palette.accentText} strokeWidth="1.5" />
            <polygon points="94,66 102,76 99,96 89,96 86,76" fill={palette.accentColor} stroke={palette.accentText} strokeWidth="1.5" />
            <circle cx="94" cy="83" r="3" fill="#FFFDF5" />
          </g>
        </svg>
      </div>
    );
  }

  // Default: Christmas Tree & Gifts
  return (
    <div className={`flex items-end justify-center gap-3 select-none ${heightCls}`} aria-hidden="true">
      <svg
        viewBox="0 0 48 48"
        className={`${compact ? 'h-9 w-9' : 'h-11 w-11'} ${prefersReducedMotion ? '' : 'animate-gift-bob'}`}
      >
        <rect x="6" y="18" width="36" height="24" rx="3" fill={palette.accentColor} />
        <rect x="4" y="13" width="40" height="7" rx="2" fill={palette.accentColor} opacity="0.92" />
        <rect x="21" y="13" width="6" height="29" fill={palette.accentText} />
        <rect x="6" y="26" width="36" height="5" fill={palette.accentText} />
        <path
          d="M24 13 C18 6, 12 9, 17 13 M24 13 C30 6, 36 9, 31 13"
          fill="none"
          stroke={palette.accentText}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      <svg
        viewBox="0 0 110 130"
        className={`${compact ? 'h-24 w-20' : 'h-32 w-28'} ${prefersReducedMotion ? '' : 'animate-tree-sway'}`}
      >
        <polygon
          points="55,4 58.8,13 68,13.5 60.8,19.4 63.2,28.5 55,23.2 46.8,28.5 49.2,19.4 42,13.5 51.2,13"
          fill={palette.accentText}
        />
        <polygon points="55,22 28,58 82,58" fill="#1E5238" />
        <polygon points="55,42 20,84 90,84" fill="#18452F" />
        <polygon points="55,64 12,110 98,110" fill="#133826" />
        <rect x="48" y="110" width="14" height="16" rx="2" fill="#5E4029" />
        <circle cx="48" cy="48" r="3" fill={palette.lightBulbColors[0]} />
        <circle cx="64" cy="52" r="3" fill={palette.lightBulbColors[1]} />
        <circle cx="38" cy="74" r="3.5" fill={palette.lightBulbColors[2]} />
        <circle cx="57" cy="70" r="3.5" fill={palette.lightBulbColors[0]} />
        <circle cx="72" cy="78" r="3" fill={palette.lightBulbColors[1]} />
        <circle cx="32" cy="98" r="3.5" fill={palette.lightBulbColors[1]} />
        <circle cx="53" cy="96" r="4" fill={palette.lightBulbColors[0]} />
        <circle cx="76" cy="100" r="3.5" fill={palette.lightBulbColors[2]} />
      </svg>

      <svg
        viewBox="0 0 44 44"
        className={`${compact ? 'h-8 w-8' : 'h-10 w-10'} ${prefersReducedMotion ? '' : 'animate-gift-bob'}`}
        style={{ animationDelay: '0.8s' }}
      >
        <rect x="6" y="16" width="32" height="22" rx="3" fill={palette.lightBulbColors[2] || '#2D6A4F'} />
        <rect x="4" y="12" width="36" height="6" rx="2" fill={palette.lightBulbColors[2] || '#2D6A4F'} opacity="0.9" />
        <rect x="19" y="12" width="6" height="26" fill={palette.accentText} />
        <path
          d="M22 12 C17 6, 13 9, 17 12 M22 12 C27 6, 31 9, 27 12"
          fill="none"
          stroke={palette.accentText}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
