import React, { useMemo, useState } from 'react';
import { getSafeAvatarUrl } from '../../utils/defaultAvatar';

export type LiveAvatarThemeId =
  | 'aurora_emerald'
  | 'sakura_dream'
  | 'cyber_prism'
  | 'royal_gold'
  | 'flame_crimson'
  | 'celestial_violet';

interface LiveAvatarThemeMeta {
  conic: string;
  glow: string;
  haloColor: string;
  sparkPrimary: string;
  sparkSecondary: string;
  spinDuration: string;
  sheenColor: string;
  badgeBg: string;
}

const LIVE_AVATAR_THEMES: Record<LiveAvatarThemeId, LiveAvatarThemeMeta> = {
  aurora_emerald: {
    conic: 'conic-gradient(from 0deg, #6ee7b7, #0ea5e9, #fde047, #10b981, #2dd4bf, #6ee7b7)',
    glow: '0 0 14px rgba(16, 185, 129, 0.52), 0 0 24px rgba(56, 189, 248, 0.24)',
    haloColor: 'rgba(52, 211, 153, 0.72)',
    sparkPrimary: '#a7f3d0',
    sparkSecondary: '#fde047',
    spinDuration: '3.4s',
    sheenColor: 'rgba(209, 250, 229, 0.62)',
    badgeBg: 'from-emerald-300 via-emerald-500 to-teal-700',
  },
  sakura_dream: {
    conic: 'conic-gradient(from 0deg, #fbcfe8, #f43f5e, #fde68a, #ec4899, #f9a8d4, #fbcfe8)',
    glow: '0 0 14px rgba(244, 114, 182, 0.55), 0 0 24px rgba(251, 113, 133, 0.25)',
    haloColor: 'rgba(249, 168, 212, 0.75)',
    sparkPrimary: '#fbcfe8',
    sparkSecondary: '#fef08a',
    spinDuration: '4.1s',
    sheenColor: 'rgba(255, 241, 242, 0.66)',
    badgeBg: 'from-pink-300 via-rose-500 to-fuchsia-700',
  },
  cyber_prism: {
    conic: 'conic-gradient(from 0deg, #22d3ee, #3b82f6, #a855f7, #06b6d4, #38bdf8, #22d3ee)',
    glow: '0 0 14px rgba(56, 189, 248, 0.55), 0 0 24px rgba(139, 92, 246, 0.28)',
    haloColor: 'rgba(103, 232, 249, 0.72)',
    sparkPrimary: '#bae6fd',
    sparkSecondary: '#c4b5fd',
    spinDuration: '2.9s',
    sheenColor: 'rgba(224, 242, 254, 0.65)',
    badgeBg: 'from-sky-300 via-cyan-500 to-indigo-700',
  },
  royal_gold: {
    conic: 'conic-gradient(from 0deg, #fef9c3, #f59e0b, #fde047, #b45309, #fffbeb, #eab308, #fef9c3)',
    glow: '0 0 15px rgba(251, 191, 36, 0.62), 0 0 26px rgba(245, 158, 11, 0.3)',
    haloColor: 'rgba(253, 224, 71, 0.78)',
    sparkPrimary: '#fef9c3',
    sparkSecondary: '#f59e0b',
    spinDuration: '3.8s',
    sheenColor: 'rgba(254, 249, 195, 0.72)',
    badgeBg: 'from-amber-200 via-yellow-500 to-amber-800',
  },
  flame_crimson: {
    conic: 'conic-gradient(from 0deg, #fde047, #f97316, #ef4444, #be123c, #fb7185, #fde047)',
    glow: '0 0 15px rgba(249, 115, 22, 0.58), 0 0 24px rgba(225, 29, 72, 0.3)',
    haloColor: 'rgba(251, 146, 60, 0.74)',
    sparkPrimary: '#fed7aa',
    sparkSecondary: '#fecdd3',
    spinDuration: '2.7s',
    sheenColor: 'rgba(255, 237, 213, 0.66)',
    badgeBg: 'from-amber-300 via-orange-500 to-rose-700',
  },
  celestial_violet: {
    conic: 'conic-gradient(from 0deg, #c084fc, #38bdf8, #e879f9, #4f46e5, #818cf8, #c084fc)',
    glow: '0 0 15px rgba(192, 132, 252, 0.58), 0 0 24px rgba(99, 102, 241, 0.3)',
    haloColor: 'rgba(196, 181, 253, 0.74)',
    sparkPrimary: '#f5d0fe',
    sparkSecondary: '#7dd3fc',
    spinDuration: '4.4s',
    sheenColor: 'rgba(245, 208, 254, 0.66)',
    badgeBg: 'from-fuchsia-300 via-violet-500 to-indigo-800',
  },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickLiveAvatarTheme(
  seed: string,
  variant: LiveAvatarThemeId | 'auto',
  opts: { isLive?: boolean; isFemale?: boolean; level?: number; rank?: number },
): LiveAvatarThemeId {
  if (variant !== 'auto') return variant;
  if (opts.rank && opts.rank <= 3) return 'royal_gold';
  const h = hashSeed(seed || 'iois');
  if (opts.isLive) {
    const livePool: LiveAvatarThemeId[] = opts.isFemale
      ? ['sakura_dream', 'aurora_emerald', 'celestial_violet', 'royal_gold']
      : ['aurora_emerald', 'cyber_prism', 'royal_gold', 'flame_crimson'];
    return livePool[h % livePool.length];
  }
  if (opts.level && opts.level >= 10) {
    const highPool: LiveAvatarThemeId[] = ['royal_gold', 'flame_crimson', 'celestial_violet'];
    return highPool[h % highPool.length];
  }
  if (opts.isFemale) {
    const femPool: LiveAvatarThemeId[] = ['sakura_dream', 'celestial_violet', 'royal_gold'];
    return femPool[h % femPool.length];
  }
  const pool: LiveAvatarThemeId[] = ['cyber_prism', 'celestial_violet', 'aurora_emerald', 'flame_crimson'];
  return pool[h % pool.length];
}

export interface LiveAnimatedAvatarProps {
  src?: string;
  alt: string;
  /** Diameter in pixels (outer animated ring box). */
  size?: number;
  /** Unique string per user (userId or fullName) for deterministic theme & motion phase. */
  seed?: string;
  variant?: LiveAvatarThemeId | 'auto';
  isLive?: boolean;
  isFemale?: boolean;
  level?: number;
  rank?: number;
  showLiveDot?: boolean;
  /** Optional custom inner content (e.g., <AvatarCharacter />) instead of <img>. */
  children?: React.ReactNode;
  className?: string;
  imgClassName?: string;
}

/**
 * Real Live Animated Profile Picture System
 * Combines:
 *  - Rotating liquid conic-gradient energy bezel (theme matched per user)
 *  - Smooth living portrait anime zoom/pan breathing motion
 *  - Staggered diagonal glossy light sheen sweep across the photo
 *  - Orbiting live sparkle dots & micro 4-point star glint
 *  - Expanding concentric sonar pulse ripple for Online/Live users
 *  - Guaranteed safe image fallback (Zero-Broken-Image Policy)
 */
export const LiveAnimatedAvatar: React.FC<LiveAnimatedAvatarProps> = ({
  src,
  alt,
  size = 44,
  seed,
  variant: rawVariant,
  isLive = false,
  isFemale = false,
  level,
  rank,
  showLiveDot = false,
  children,
  className = '',
  imgClassName = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const stableSeed = seed || alt || 'iois-user';
  const variant: LiveAvatarThemeId | 'auto' = rawVariant || 'auto';

  const { themeId, theme, phaseDelay, kbDelay, orbitDuration, ringPad } = useMemo(() => {
    const h = hashSeed(stableSeed);
    const chosenId = pickLiveAvatarTheme(stableSeed, variant, { isLive, isFemale, level, rank });
    const delaySec = -((h % 50) / 10);
    const kbSec = -((h % 70) / 10);
    const orbitDur = `${(4.2 + (h % 24) / 10).toFixed(1)}s`;
    const pad = size >= 52 ? 3 : size >= 36 ? 2.5 : 2;
    return {
      themeId: chosenId,
      theme: LIVE_AVATAR_THEMES[chosenId],
      phaseDelay: `${delaySec.toFixed(1)}s`,
      kbDelay: `${kbSec.toFixed(1)}s`,
      orbitDuration: orbitDur,
      ringPad: pad,
    };
  }, [stableSeed, variant, isLive, isFemale, level, rank, size]);

  const resolvedSrc = !imgFailed ? getSafeAvatarUrl(src) : '';
  const initial = (alt || 'P').trim().charAt(0).toUpperCase();
  const sparkSize = Math.max(4, Math.round(size * 0.14));

  return (
    <div
      data-live-avatar-theme={themeId}
      className={`iois-live-avatar-root relative inline-flex items-center justify-center shrink-0 rounded-full select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Expanding Ambient Aura Ripple (always subtle; stronger emerald sonar for Live users) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[2px] rounded-full ${
          isLive ? 'iois-live-avatar-sonar' : 'iois-live-avatar-aura'
        }`}
        style={{
          border: `1.5px solid ${theme.haloColor}`,
          animationDelay: phaseDelay,
        }}
      />

      {/* Rotating Liquid Energy Frame Ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full iois-live-avatar-ring"
        style={{
          background: theme.conic,
          boxShadow: theme.glow,
          animationDuration: theme.spinDuration,
          animationDelay: phaseDelay,
        }}
      />

      {/* Subtle Counter-Rotating Sparkle Orbit Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[3px] rounded-full iois-live-avatar-orbit"
        style={{
          animationDuration: orbitDuration,
          animationDelay: phaseDelay,
        }}
      >
        <svg
          width={sparkSize + 4}
          height={sparkSize + 4}
          viewBox="0 0 16 16"
          className="absolute -top-0.5 left-1/2 -translate-x-1/2 iois-svg-live-twinkle drop-shadow-[0_0_4px_rgba(255,255,255,0.9)]"
          style={{ animationDelay: phaseDelay }}
        >
          <path
            d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
            fill={theme.sparkPrimary}
          />
        </svg>
        <span
          className="absolute bottom-0.5 right-1 rounded-full shadow-[0_0_6px_rgba(255,255,255,0.9)]"
          style={{
            width: Math.max(3, Math.round(size * 0.085)),
            height: Math.max(3, Math.round(size * 0.085)),
            backgroundColor: theme.sparkSecondary,
          }}
        />
      </div>

      {/* Inner Crisp Safe Mask with Living Anime Portrait Motion & Sheen */}
      <div
        className="relative z-10 w-full h-full rounded-full overflow-hidden bg-slate-950 ring-[1.5px] ring-white/85 dark:ring-slate-950/90"
        style={{ margin: ringPad, width: size - ringPad * 2, height: size - ringPad * 2 }}
      >
        {children ? (
          <div
            className="w-full h-full flex items-center justify-center iois-live-avatar-kenburns"
            style={{ animationDelay: kbDelay }}
          >
            {children}
          </div>
        ) : resolvedSrc ? (
          <img
            src={resolvedSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover iois-live-avatar-kenburns ${imgClassName}`}
            style={{ animationDelay: kbDelay }}
          />
        ) : (
          <div
            className={`w-full h-full flex items-center justify-center font-black text-white bg-gradient-to-br ${theme.badgeBg} iois-live-avatar-kenburns`}
            style={{
              fontSize: Math.max(11, Math.round(size * 0.36)),
              animationDelay: kbDelay,
            }}
          >
            {initial}
          </div>
        )}

        {/* Glossy Anime Diagonal Light Sweep */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-3 left-0 w-[38%] iois-live-avatar-sheen"
          style={{
            background: `linear-gradient(90deg, transparent, ${theme.sheenColor}, transparent)`,
            animationDelay: kbDelay,
          }}
        />

        {/* Delicate Top-Edge Glass Specular Dome */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-0 h-[36%] rounded-full bg-gradient-to-b from-white/35 to-transparent"
        />
      </div>

      {/* Live / Online Glowing Orb Indicator */}
      {showLiveDot && isLive && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 z-20 rounded-full bg-gradient-to-br from-emerald-200 via-emerald-400 to-teal-700 ring-2 ring-white dark:ring-slate-900 shadow-[0_0_10px_rgba(16,185,129,0.95)] iois-live-dot-beat"
          style={{
            width: Math.max(10, Math.round(size * 0.28)),
            height: Math.max(10, Math.round(size * 0.28)),
          }}
        />
      )}
    </div>
  );
};
