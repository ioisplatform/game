import React from 'react';
import { createPortal } from 'react-dom';
import type { IoisCoinTier } from './IoisCoin3D';

export interface CoinBurstSpec {
  id: number;
  x: number;
  y: number;
  topY: number;
  width: number;
  height: number;
  tier: IoisCoinTier;
  delta: number;
  isGain: boolean;
}

interface BurstCoinParticle {
  id: number;
  txMid: number;
  tyMid: number;
  tx: number;
  ty: number;
  rot: number;
  scale: number;
  size: number;
  delayMs: number;
  durationMs: number;
}

interface BurstSparkleParticle {
  id: number;
  tx: number;
  ty: number;
  size: number;
  delayMs: number;
  durationMs: number;
}

const TIER_VISUAL: Record<
  IoisCoinTier,
  {
    faceTop: string;
    faceMid: string;
    faceBot: string;
    rim: string;
    sparkle: string;
    ringBorder: string;
    ringBg: string;
    deltaPill: string;
    label: string;
  }
> = {
  gold: {
    faceTop: '#fef9c3',
    faceMid: '#fbbf24',
    faceBot: '#b45309',
    rim: '#fef08a',
    sparkle: '#fde047',
    ringBorder: 'border-amber-300/80',
    ringBg: 'bg-amber-400/20',
    deltaPill: 'bg-slate-950/90 text-amber-300 border-amber-400/70 shadow-[0_4px_14px_rgba(245,158,11,0.45)]',
    label: 'IOIS',
  },
  silver: {
    faceTop: '#fef9c3',
    faceMid: '#fbbf24',
    faceBot: '#b45309',
    rim: '#fef08a',
    sparkle: '#fde047',
    ringBorder: 'border-amber-300/80',
    ringBg: 'bg-amber-400/20',
    deltaPill: 'bg-slate-950/90 text-amber-300 border-amber-400/70 shadow-[0_4px_14px_rgba(245,158,11,0.45)]',
    label: 'IOIS',
  },
  diamond: {
    faceTop: '#fef9c3',
    faceMid: '#fbbf24',
    faceBot: '#b45309',
    rim: '#fef08a',
    sparkle: '#fde047',
    ringBorder: 'border-amber-300/80',
    ringBg: 'bg-amber-400/20',
    deltaPill: 'bg-slate-950/90 text-amber-300 border-amber-400/70 shadow-[0_4px_14px_rgba(245,158,11,0.45)]',
    label: 'IOIS',
  },
  family: {
    faceTop: '#fef9c3',
    faceMid: '#fbbf24',
    faceBot: '#b45309',
    rim: '#fef08a',
    sparkle: '#fde047',
    ringBorder: 'border-amber-300/80',
    ringBg: 'bg-amber-400/20',
    deltaPill: 'bg-slate-950/90 text-amber-300 border-amber-400/70 shadow-[0_4px_14px_rgba(245,158,11,0.45)]',
    label: 'IOIS',
  },
};

function buildBurstParticles(isGain: boolean, seed: number): {
  coins: BurstCoinParticle[];
  sparkles: BurstSparkleParticle[];
} {
  const coinCount = isGain ? 9 : 4;
  const sparkleCount = isGain ? 6 : 3;

  const coins: BurstCoinParticle[] = Array.from({ length: coinCount }, (_, idx) => {
    // Spread radially mostly upward (-150deg to -30deg) so coins erupt out of header/wallet pills
    const t = idx / Math.max(1, coinCount - 1);
    const jitter = (((seed * (idx + 3)) % 17) - 8) * 1.4;
    const angleDeg = -148 + t * 116 + jitter;
    const angleRad = (angleDeg * Math.PI) / 180;
    const distance = (isGain ? 42 : 28) + ((idx % 3) * 14) + ((seed + idx * 7) % 12);
    const tx = Math.round(Math.cos(angleRad) * distance);
    const ty = Math.round(Math.sin(angleRad) * distance - (isGain ? 10 : 4));

    return {
      id: idx,
      txMid: Math.round(tx * 0.52),
      tyMid: Math.round(ty * 0.55 - 12),
      tx,
      ty,
      rot: (idx % 2 === 0 ? 1 : -1) * (160 + ((idx * 55) % 180)),
      scale: isGain ? 0.92 + (idx % 3) * 0.14 : 0.78,
      size: idx % 3 === 0 ? 17 : idx % 2 === 0 ? 14 : 12,
      delayMs: idx * 32,
      durationMs: isGain ? 760 + (idx % 3) * 90 : 580 + idx * 45,
    };
  });

  const sparkles: BurstSparkleParticle[] = Array.from({ length: sparkleCount }, (_, idx) => {
    const angleRad = ((-160 + (idx / Math.max(1, sparkleCount - 1)) * 140) * Math.PI) / 180;
    const dist = (isGain ? 34 : 22) + (idx % 2) * 16;
    return {
      id: idx,
      tx: Math.round(Math.cos(angleRad) * dist),
      ty: Math.round(Math.sin(angleRad) * dist - 6),
      size: 9 + (idx % 3) * 3,
      delayMs: idx * 36,
      durationMs: 620 + (idx % 2) * 100,
    };
  });

  return { coins, sparkles };
}

const MiniCoinVector: React.FC<{ tier: IoisCoinTier; size: number; uid: string }> = ({
  tier,
  size,
  uid,
}) => {
  const v = TIER_VISUAL[tier];
  const gemFill =
    tier === 'gold'
      ? '#2563eb'
      : tier === 'silver'
      ? '#38bdf8'
      : tier === 'diamond'
      ? '#e0f2fe'
      : '#f59e0b';
  const shieldFill =
    tier === 'gold'
      ? '#78350f'
      : tier === 'silver'
      ? '#1e293b'
      : tier === 'diamond'
      ? '#0c4a6e'
      : '#064e3b';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`mcf_${uid}`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={v.faceTop} />
          <stop offset="55%" stopColor={v.faceMid} />
          <stop offset="100%" stopColor={v.faceBot} />
        </radialGradient>
      </defs>
      <circle cx="12" cy="13" r="10" fill={v.faceBot} />
      <circle cx="12" cy="11.5" r="10" fill={`url(#mcf_${uid})`} stroke={v.rim} strokeWidth="1.4" />
      <path
        d="M12 5.4 L17.4 8.1 V12.8 C17.4 15.2 14.5 16.8 12 17.8 C9.5 16.8 6.6 15.2 6.6 12.8 V8.1 Z"
        fill={shieldFill}
        stroke={v.faceTop}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11.8" r="2.3" fill={gemFill} stroke="#ffffff" strokeWidth="0.7" />
      <circle cx="11.3" cy="11.1" r="0.65" fill="#ffffff" />
    </svg>
  );
};

interface FloatingCoinBurstOverlayProps {
  bursts: CoinBurstSpec[];
}

export const FloatingCoinBurstOverlay: React.FC<FloatingCoinBurstOverlayProps> = ({ bursts }) => {
  if (typeof document === 'undefined' || bursts.length === 0) return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[1400] overflow-hidden select-none"
    >
      {bursts.map((burst) => {
        const visual = TIER_VISUAL[burst.tier];
        const { coins, sparkles } = buildBurstParticles(burst.isGain, Math.round(burst.id));
        const ringWidth = Math.max(36, Math.min(140, burst.width + 18));
        const ringHeight = Math.max(24, Math.min(64, burst.height + 10));
        const clampedX = Math.max(48, Math.min(window.innerWidth - 48, burst.x));
        const clampedY = Math.max(24, Math.min(window.innerHeight - 24, burst.y));
        const deltaTop = Math.max(12, burst.topY - 8);

        return (
          <React.Fragment key={burst.id}>
            {/* Pulse ring anchored over the updated coin pill / value */}
            <div
              className={`fixed rounded-full border-2 ${visual.ringBorder} ${visual.ringBg} iois-coin-glow-ring`}
              style={{
                left: clampedX,
                top: clampedY,
                width: ringWidth,
                height: ringHeight,
              }}
            />

            {/* Radiating mini 3D Gold / Silver / Diamond / Family coins */}
            {coins.map((c) => (
              <div
                key={`coin_${burst.id}_${c.id}`}
                className="fixed iois-coin-burst-particle drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
                style={
                  {
                    left: clampedX,
                    top: clampedY,
                    '--tx-mid': `${c.txMid}px`,
                    '--ty-mid': `${c.tyMid}px`,
                    '--tx': `${c.tx}px`,
                    '--ty': `${c.ty}px`,
                    '--rot': `${c.rot}deg`,
                    '--coin-scale': c.scale,
                    '--delay': `${c.delayMs}ms`,
                    '--dur': `${c.durationMs}ms`,
                  } as React.CSSProperties
                }
              >
                <MiniCoinVector tier={burst.tier} size={c.size} uid={`${burst.id}_${c.id}`} />
              </div>
            ))}

            {/* Twinkling tier sparkles */}
            {sparkles.map((sp) => (
              <div
                key={`sp_${burst.id}_${sp.id}`}
                className="fixed iois-coin-sparkle-particle"
                style={
                  {
                    left: clampedX,
                    top: clampedY,
                    '--tx': `${sp.tx}px`,
                    '--ty': `${sp.ty}px`,
                    '--delay': `${sp.delayMs}ms`,
                    '--dur': `${sp.durationMs}ms`,
                  } as React.CSSProperties
                }
              >
                <svg width={sp.size} height={sp.size} viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2L8 0Z"
                    fill={visual.sparkle}
                  />
                </svg>
              </div>
            ))}

            {/* Unclipped floating +delta badge above the counter */}
            {burst.delta !== 0 && (
              <div
                className={`fixed px-2 py-0.5 rounded-full border text-[11px] font-black tracking-tight whitespace-nowrap tabular-nums iois-portal-delta-rise ${
                  burst.isGain
                    ? visual.deltaPill
                    : 'bg-slate-950/90 text-rose-300 border-rose-400/60 shadow-[0_4px_12px_rgba(244,63,94,0.35)]'
                }`}
                style={{
                  left: clampedX,
                  top: deltaTop,
                }}
              >
                {burst.isGain
                  ? `+${burst.delta.toLocaleString()}`
                  : burst.delta.toLocaleString()}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>,
    document.body
  );
};
