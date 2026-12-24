import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { GiftFxPayload, IOIS_GIFT_FX_EVENT } from '../../utils/celebrationBus';

interface QueuedGiftFx extends Required<Pick<GiftFxPayload, 'id' | 'tier'>> {
  giftId: string;
  giftLabel: string;
  giftIcon: string;
  count: number;
  costCoins: number;
  senderName: string;
  receiverName: string;
  charmsAwarded?: number;
  isAnonymous?: boolean;
  isPreview?: boolean;
  comboKey: string;
}

interface ParticleSpec {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  delay: number;
  duration: number;
  rotate: number;
  color: string;
  glyph: string;
}

const LUXURY_COLORS = ['#ffd76e', '#ff6e8e', '#c084fc', '#fff3c4', '#7dd3fc'];
const EPIC_COLORS = ['#fbbf24', '#f472b6', '#60a5fa', '#fef08a'];
const STANDARD_COLORS = ['#ff6b8b', '#ffd166', '#f9a8d4', '#a5f3fc'];

function buildParticles(tier: GiftFxPayload['tier'], seed: number): ParticleSpec[] {
  const count = tier === 'luxury' ? 28 : tier === 'epic' ? 18 : 12;
  const palette =
    tier === 'luxury' ? LUXURY_COLORS : tier === 'epic' ? EPIC_COLORS : STANDARD_COLORS;
  const glyphs =
    tier === 'luxury'
      ? ['✦', '★', '◆', '✨', '•']
      : tier === 'epic'
      ? ['✦', '★', '•', '✧']
      : ['♥', '✦', '•'];

  const items: ParticleSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + ((seed % 7) * 0.13);
    const radius =
      tier === 'luxury'
        ? 110 + ((i * 37) % 170)
        : tier === 'epic'
        ? 85 + ((i * 29) % 120)
        : 60 + ((i * 23) % 85);
    items.push({
      id: i,
      x: 50,
      y: 50,
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * radius - (tier === 'luxury' ? 25 : 15),
      size: tier === 'luxury' ? 12 + (i % 12) : 10 + (i % 8),
      delay: (i % 6) * 0.045,
      duration: tier === 'luxury' ? 1.9 + (i % 5) * 0.2 : 1.3 + (i % 4) * 0.15,
      rotate: (i % 2 === 0 ? 1 : -1) * (45 + (i * 23) % 140),
      color: palette[i % palette.length],
      glyph: glyphs[i % glyphs.length],
    });
  }
  return items;
}

export const GiftEffectOverlay: React.FC = () => {
  const [queue, setQueue] = useState<QueuedGiftFx[]>([]);
  const [active, setActive] = useState<QueuedGiftFx | null>(null);
  const [comboCount, setComboCount] = useState(1);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const onGiftFx = (ev: Event) => {
      const detail = (ev as CustomEvent<GiftFxPayload>).detail;
      if (!detail) return;
      const tier = detail.tier || 'standard';
      const comboKey = `${detail.giftId}:${detail.senderName}:${detail.receiverName}`;
      const item: QueuedGiftFx = {
        id: detail.id || `gfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        giftId: detail.giftId,
        giftLabel: detail.giftLabel,
        giftIcon: detail.giftIcon,
        count: Math.max(1, detail.count || 1),
        costCoins: detail.costCoins || 0,
        senderName: detail.isAnonymous ? 'Mystery Admirer' : detail.senderName,
        receiverName: detail.receiverName,
        charmsAwarded: detail.charmsAwarded,
        isAnonymous: detail.isAnonymous,
        isPreview: detail.isPreview,
        tier,
        comboKey,
      };

      setActive((current) => {
        if (current && current.comboKey === item.comboKey) {
          setComboCount((c) => c + item.count);
          if (timerRef.current) window.clearTimeout(timerRef.current);
          const ms = item.tier === 'luxury' ? 3200 : item.tier === 'epic' ? 2400 : 1900;
          timerRef.current = window.setTimeout(() => setActive(null), ms);
          return { ...current, id: item.id, charmsAwarded: item.charmsAwarded };
        }
        if (!current) {
          setComboCount(item.count);
          return item;
        }
        setQueue((prev) => [...prev.slice(-4), item]);
        return current;
      });
    };

    window.addEventListener(IOIS_GIFT_FX_EVENT, onGiftFx);
    return () => {
      window.removeEventListener(IOIS_GIFT_FX_EVENT, onGiftFx);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (active) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      const durationMs = active.tier === 'luxury' ? 3400 : active.tier === 'epic' ? 2500 : 2000;
      timerRef.current = window.setTimeout(() => setActive(null), durationMs);
      return;
    }
    if (queue.length > 0) {
      const [next, ...rest] = queue;
      setQueue(rest);
      setComboCount(next.count);
      setActive(next);
    }
  }, [active, queue]);

  const particles = useMemo(() => {
    if (!active) return [];
    let seed = 0;
    for (let i = 0; i < active.id.length; i += 1) seed += active.id.charCodeAt(i);
    return buildParticles(active.tier, seed);
  }, [active?.id, active?.tier]);

  if (!active) return null;

  const isLuxury = active.tier === 'luxury';
  const isEpic = active.tier === 'epic';

  return (
    <div
      className="fixed inset-0 z-[180] pointer-events-none flex flex-col items-center justify-center overflow-hidden"
      aria-live="polite"
    >
      {/* Ambient Backdrop Scrim for Luxury / Epic tiers */}
      {isLuxury && (
        <div
          key={`scrim-${active.id}`}
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,104,148,0.28),rgba(20,21,40,0.72)_62%,rgba(9,10,22,0.88))] iois-gfx-fade"
        />
      )}
      {isEpic && (
        <div
          key={`scrim-${active.id}`}
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(192,132,252,0.22),rgba(18,19,38,0.4)_65%,transparent)] iois-gfx-fade"
        />
      )}

      {/* Twin Sweeping Spotlight Beams for Luxury Gifts */}
      {isLuxury && (
        <>
          <div
            key={`beam-l-${active.id}`}
            className="absolute top-0 left-1/4 w-48 h-[130vh] origin-top -translate-x-1/2 bg-gradient-to-b from-amber-300/35 via-rose-400/12 to-transparent blur-xl iois-gfx-beam-left"
          />
          <div
            key={`beam-r-${active.id}`}
            className="absolute top-0 right-1/4 w-48 h-[130vh] origin-top translate-x-1/2 bg-gradient-to-b from-fuchsia-300/35 via-sky-400/12 to-transparent blur-xl iois-gfx-beam-right"
          />
        </>
      )}

      {/* Central Performance Stage */}
      <div className="relative flex flex-col items-center justify-center">
        {/* Expanding Shockwave Rings */}
        {(isLuxury || isEpic) && (
          <>
            <div
              key={`ring1-${active.id}`}
              className={`absolute w-40 h-40 rounded-full border-2 iois-gfx-ring ${
                isLuxury ? 'border-amber-300/80' : 'border-pink-400/75'
              }`}
            />
            <div
              key={`ring2-${active.id}`}
              className={`absolute w-40 h-40 rounded-full border iois-gfx-ring-delay ${
                isLuxury ? 'border-rose-300/70' : 'border-violet-300/65'
              }`}
            />
          </>
        )}

        {/* Radiant Halo Core */}
        <div
          key={`halo-${active.id}`}
          className={`absolute rounded-full blur-2xl iois-gfx-fade ${
            isLuxury
              ? 'w-56 h-56 bg-gradient-to-tr from-amber-400/55 via-rose-400/45 to-violet-400/45'
              : isEpic
              ? 'w-40 h-40 bg-gradient-to-tr from-fuchsia-400/45 via-amber-300/35 to-sky-400/35'
              : 'w-28 h-28 bg-gradient-to-tr from-rose-400/40 to-amber-300/35'
          }`}
        />

        {/* Burst Particle Shower */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {particles.map((p) => (
            <span
              key={`${active.id}-p-${p.id}`}
              className="absolute font-bold select-none iois-gfx-particle"
              style={
                {
                  color: p.color,
                  fontSize: `${p.size}px`,
                  '--gfx-dx': `${p.dx}px`,
                  '--gfx-dy': `${p.dy}px`,
                  '--gfx-rot': `${p.rotate}deg`,
                  animationDelay: `${p.delay}s`,
                  animationDuration: `${p.duration}s`,
                  textShadow: `0 0 12px ${p.color}`,
                } as React.CSSProperties
              }
            >
              {p.glyph}
            </span>
          ))}
        </div>

        {/* Hero Animated Gift Icon */}
        <div
          key={`hero-${active.id}`}
          className={`relative z-10 flex items-center justify-center rounded-full iois-gfx-hero ${
            isLuxury
              ? 'w-32 h-32 text-7xl bg-gradient-to-b from-white/15 to-white/5 border border-amber-200/45 shadow-[0_0_60px_rgba(255,195,77,0.45)]'
              : isEpic
              ? 'w-24 h-24 text-6xl bg-gradient-to-b from-white/15 to-white/5 border border-pink-200/40 shadow-[0_0_40px_rgba(255,107,139,0.4)]'
              : 'w-20 h-20 text-5xl bg-white/10 border border-white/25 shadow-[0_0_28px_rgba(255,107,139,0.35)]'
          }`}
        >
          <span className="drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]">{active.giftIcon}</span>
        </div>

        {/* Banner Ribbon Card */}
        <div
          key={`banner-${active.id}`}
          className={`relative z-20 mt-5 px-5 py-2.5 rounded-2xl border backdrop-blur-md text-center iois-gfx-banner max-w-[88vw] ${
            isLuxury
              ? 'bg-[#171830]/90 border-amber-300/50 shadow-[0_12px_40px_rgba(0,0,0,0.55)]'
              : isEpic
              ? 'bg-[#171830]/88 border-pink-300/40 shadow-[0_10px_32px_rgba(0,0,0,0.45)]'
              : 'bg-[#171830]/88 border-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <span className="text-[11px] font-bold tracking-wide text-amber-300 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>{active.isPreview ? 'Effect Preview' : isLuxury ? 'Royal Gift' : 'Live Gift'}</span>
            </span>
            <span
              key={`combo-${comboCount}`}
              className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#ff6a85] to-[#ff4d72] text-white text-xs font-black tabular-nums iois-combo-pop"
            >
              ×{comboCount}
            </span>
          </div>

          <div className="text-base sm:text-lg font-extrabold text-white mt-0.5 leading-tight truncate">
            {active.giftLabel}
          </div>

          <div className="text-[11.5px] font-medium text-slate-300 mt-0.5 truncate">
            <span className="font-bold text-white">{active.senderName}</span>
            <span className="mx-1.5 text-pink-400">→</span>
            <span className="font-bold text-amber-200">{active.receiverName}</span>
            {active.charmsAwarded && active.charmsAwarded > 0 && !active.isPreview ? (
              <span className="ml-2 text-emerald-300 font-bold tabular-nums">
                +{active.charmsAwarded} Charm
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Dismiss Button for Luxury previews */}
      {isLuxury && (
        <button
          type="button"
          onClick={() => setActive(null)}
          aria-label="Dismiss gift effect"
          className="pointer-events-auto absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center cursor-pointer transition"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
