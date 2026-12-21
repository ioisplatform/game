import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GIFT_TIER_META, GiftFxTier } from '../../data/voiceRoomFramesCatalog';
import { soundFx } from '../../utils/soundFx';

export interface GiftFlightEvent {
  fromRect: DOMRect | null;
  toRect: DOMRect | null;
  emoji: string;
  giftName: string;
  tier: GiftFxTier;
  combo: number;
  senderName: string;
  receiverName: string;
  palette?: string[];
  liteMode?: boolean;
  onArrive?: () => void;
}

export interface VoiceRoomGiftFxHandle {
  triggerGiftFlight: (ev: GiftFlightEvent) => void;
}

interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
  shape: 'circle' | 'star';
}

interface FlyingGiftState {
  id: string;
  emoji: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  launched: boolean;
  tier: GiftFxTier;
  durationMs: number;
}

interface TickerNotice {
  id: string;
  senderName: string;
  receiverName: string;
  emoji: string;
  giftName: string;
  combo: number;
  tier: GiftFxTier;
}

const DEFAULT_PALETTE = ['#ff2e93', '#fbbf24', '#22d3ee', '#a78bfa', '#ffffff'];
const MAX_PARTICLES = 220;

export const VoiceRoomGiftFxLayer = React.forwardRef<
  VoiceRoomGiftFxHandle,
  { soundMuted?: boolean }
>(({ soundMuted = false }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<CanvasParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const [flyers, setFlyers] = useState<FlyingGiftState[]>([]);
  const [ticker, setTicker] = useState<TickerNotice | null>(null);
  const [mythicFlash, setMythicFlash] = useState(false);
  const tickerTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const ensureLoopRunning = () => {
    if (rafRef.current !== null) return;
    const step = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const next: CanvasParticle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.life *= p.decay;
        if (p.life <= 0.03) continue;
        ctx.globalAlpha = Math.min(1, p.life);
        ctx.fillStyle = p.color;
        if (p.shape === 'star') {
          ctx.beginPath();
          const r = p.size;
          for (let s = 0; s < 4; s++) {
            const a = (Math.PI / 2) * s;
            ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
            ctx.lineTo(
              p.x + Math.cos(a + Math.PI / 4) * (r * 0.4),
              p.y + Math.sin(a + Math.PI / 4) * (r * 0.4)
            );
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        next.push(p);
      }
      ctx.globalAlpha = 1;
      particlesRef.current = next;
      if (next.length > 0) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  const spawnBurst = (
    x: number,
    y: number,
    count: number,
    palette: string[],
    liteMode: boolean
  ) => {
    const actualCount = liteMode ? Math.min(14, Math.round(count * 0.45)) : count;
    const available = MAX_PARTICLES - particlesRef.current.length;
    const toSpawn = Math.max(0, Math.min(actualCount, available));
    for (let i = 0; i < toSpawn; i++) {
      const angle = (Math.PI * 2 * i) / Math.max(1, toSpawn) + Math.random() * 0.45;
      const speed = 2.1 + Math.random() * (actualCount >= 50 ? 6.8 : 4.8);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        life: 1,
        decay: 0.92 + Math.random() * 0.035,
        size: 3 + Math.random() * 4.5,
        color: palette[i % palette.length] || '#fbbf24',
        shape: i % 3 === 0 ? 'star' : 'circle',
      });
    }
    ensureLoopRunning();
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (tickerTimerRef.current) window.clearTimeout(tickerTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    triggerGiftFlight: (ev: GiftFlightEvent) => {
      const meta = GIFT_TIER_META[ev.tier];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const startX = ev.fromRect ? ev.fromRect.left + ev.fromRect.width / 2 : vw * 0.5;
      const startY = ev.fromRect ? ev.fromRect.top + ev.fromRect.height / 2 : vh * 0.82;
      const endX = ev.toRect ? ev.toRect.left + ev.toRect.width / 2 : vw * 0.5;
      const endY = ev.toRect ? ev.toRect.top + ev.toRect.height / 2 : vh * 0.34;
      const durationMs = ev.liteMode ? 420 : meta.durationMs;
      const id = `gf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      // Play ascending Web Audio combo chime
      if (!soundMuted) {
        const baseFreq = 580 + Math.min(ev.combo, 10) * 52;
        if (ev.tier === 'mythic' || ev.tier === 'high') {
          soundFx.win();
        } else {
          soundFx.tone(baseFreq, 0.14, 'triangle');
          window.setTimeout(() => soundFx.tone(baseFreq * 1.25, 0.18, 'sine'), 65);
        }
      }

      // Show top broadcast ticker banner
      setTicker({
        id,
        senderName: ev.senderName,
        receiverName: ev.receiverName,
        emoji: ev.emoji,
        giftName: ev.giftName,
        combo: ev.combo,
        tier: ev.tier,
      });
      if (tickerTimerRef.current) window.clearTimeout(tickerTimerRef.current);
      tickerTimerRef.current = window.setTimeout(() => setTicker(null), ev.tier === 'mythic' ? 3400 : 2500);

      // Brief mythic stage flash on high-tier gifts
      if ((ev.tier === 'mythic' || ev.tier === 'high') && !ev.liteMode) {
        setMythicFlash(true);
        if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setMythicFlash(false), 680);
      }

      // Queue flying gift emoji (throttled to max 10 concurrent DOM nodes)
      setFlyers((prev) => [
        ...prev.slice(-9),
        { id, emoji: ev.emoji, startX, startY, endX, endY, launched: false, tier: ev.tier, durationMs },
      ]);

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setFlyers((prev) =>
            prev.map((f) => (f.id === id ? { ...f, launched: true } : f))
          );
        });
      });

      window.setTimeout(() => {
        spawnBurst(
          endX,
          endY,
          meta.particleCount,
          ev.palette || DEFAULT_PALETTE,
          Boolean(ev.liteMode)
        );
        setFlyers((prev) => prev.filter((f) => f.id !== id));
        ev.onArrive?.();
      }, durationMs);
    },
  }));

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-[1240]"
        aria-hidden="true"
      />

      {/* Mythic Ambient Flash */}
      {mythicFlash && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-[1220] bg-[radial-gradient(circle_at_50%_38%,rgba(251,191,36,0.28)_0%,rgba(255,46,147,0.14)_42%,transparent_72%)] transition-opacity duration-500"
        />
      )}

      {/* Flying Gift Trajectories */}
      {flyers.map((f) => {
        const dx = f.endX - f.startX;
        const dy = f.endY - f.startY;
        const peakScale = f.tier === 'mythic' ? 1.8 : f.tier === 'high' ? 1.55 : 1.3;
        return (
          <div
            key={f.id}
            aria-hidden="true"
            className="fixed pointer-events-none z-[1250] leading-none"
            style={{
              left: f.startX - 20,
              top: f.startY - 20,
              fontSize: f.tier === 'mythic' ? 42 : 34,
              filter: 'drop-shadow(0 0 14px rgba(255,255,255,0.75))',
              transform: f.launched
                ? `translate3d(${dx}px, ${dy}px, 0) scale(${peakScale}) rotate(12deg)`
                : 'translate3d(0, 0, 0) scale(0.72) rotate(-10deg)',
              opacity: f.launched ? 0.96 : 0.9,
              transition: `transform ${f.durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${f.durationMs}ms ease`,
            }}
          >
            {f.emoji}
          </div>
        );
      })}

      {/* Global / Room Top Gift Ticker Banner */}
      {ticker && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[1260] pointer-events-none max-w-[92vw] iois-banner-pop">
          <div
            className={`px-4 py-2 rounded-full border backdrop-blur-xl shadow-2xl flex items-center gap-2 text-xs sm:text-sm font-black ${
              ticker.tier === 'mythic'
                ? 'bg-gradient-to-r from-rose-700/95 via-amber-600/95 to-purple-700/95 border-amber-200 text-white shadow-[0_0_28px_rgba(251,191,36,0.6)]'
                : 'bg-gradient-to-r from-slate-950/92 via-fuchsia-950/92 to-indigo-950/92 border-pink-300/60 text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)]'
            }`}
          >
            <span className="text-xl leading-none">{ticker.emoji}</span>
            <span className="truncate">
              <span className="text-amber-200">{ticker.senderName}</span>
              <span className="text-white/75 mx-1">→</span>
              <span className="text-cyan-200">{ticker.receiverName}</span>
              <span className="ml-1.5 text-white">{ticker.giftName}</span>
            </span>
            {ticker.combo > 1 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[11px] font-black shadow">
                x{ticker.combo}
              </span>
            )}
          </div>
        </div>
      )}
    </>,
    document.body
  );
});

VoiceRoomGiftFxLayer.displayName = 'VoiceRoomGiftFxLayer';
