import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, ArrowUpRight, Zap } from 'lucide-react';
import {
  IOIS_REWARD_CELEBRATION_EVENT,
  RewardCelebrationPayload,
} from '../../utils/celebrationBus';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { IoisCoin3D } from './IoisCoin3D';
import { soundFx } from '../../utils/soundFx';

type ParticleKind = 'gold' | 'silver' | 'diamond' | 'family' | 'xp' | 'ribbon';

interface RewardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: ParticleKind;
  tilt: number;
  tiltSpeed: number;
  spin: number;
  spinSpeed: number;
  alpha: number;
  gravity: number;
  drag: number;
  ribbonColor: string;
}

interface ActiveToastState {
  id: number;
  goldDelta: number;
  silverDelta: number;
  diamondDelta: number;
  familyDelta: number;
  xpDelta: number;
  tokensDelta: number;
  charmsDelta: number;
  sourceLabel: string;
  variant: NonNullable<RewardCelebrationPayload['variant']>;
}

const RIBBON_COLORS = ['#fbbf24', '#38bdf8', '#34d399', '#a78bfa', '#f472b6', '#fde047'];

export const RewardParticleCelebration: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<RewardParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [toast, setToast] = useState<ActiveToastState | null>(null);

  useEffect(() => {
    const startLoop = () => {
      if (rafRef.current !== null) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize = () => {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      const renderFrame = () => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        ctx.clearRect(0, 0, width, height);

        const list = particlesRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= p.drag;
          p.tilt += p.tiltSpeed;
          p.spin += p.spinSpeed;

          if (p.y > height * 0.72) {
            p.alpha -= 0.025;
          } else {
            p.alpha -= 0.0085;
          }

          if (p.alpha <= 0.02 || p.y > height + 40) {
            list.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
          ctx.translate(p.x, p.y);

          if (p.kind === 'gold' || p.kind === 'silver') {
            const scaleX = Math.max(0.24, Math.abs(Math.cos(p.tilt)));
            ctx.rotate(p.spin * 0.2);
            ctx.scale(scaleX, 1);

            const r = p.radius;
            // Rim depth
            ctx.beginPath();
            ctx.arc(1.5, 1.5, r, 0, Math.PI * 2);
            ctx.fillStyle = p.kind === 'gold' ? '#92400e' : '#475569';
            ctx.fill();

            // Metallic face
            const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
            if (p.kind === 'gold') {
              grad.addColorStop(0, '#fef08a');
              grad.addColorStop(0.55, '#f59e0b');
              grad.addColorStop(1, '#b45309');
            } else {
              grad.addColorStop(0, '#ffffff');
              grad.addColorStop(0.55, '#cbd5e1');
              grad.addColorStop(1, '#64748b');
            }
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();

            // Crisp specular ring
            ctx.strokeStyle = p.kind === 'gold' ? '#fef9c3' : '#f8fafc';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.kind === 'diamond') {
            ctx.rotate(p.spin);
            const r = p.radius * 1.05;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.85, 0);
            ctx.lineTo(0, r);
            ctx.lineTo(-r * 0.85, 0);
            ctx.closePath();
            const dGrad = ctx.createLinearGradient(-r, -r, r, r);
            dGrad.addColorStop(0, '#ecfeff');
            dGrad.addColorStop(0.5, '#22d3ee');
            dGrad.addColorStop(1, '#0284c7');
            ctx.fillStyle = dGrad;
            ctx.fill();
            ctx.strokeStyle = '#cffafe';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else if (p.kind === 'family') {
            ctx.rotate(p.spin);
            const r = p.radius;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            const fGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 1, 0, 0, r);
            fGrad.addColorStop(0, '#a7f3d0');
            fGrad.addColorStop(0.6, '#10b981');
            fGrad.addColorStop(1, '#065f46');
            ctx.fillStyle = fGrad;
            ctx.fill();
          } else if (p.kind === 'xp') {
            ctx.rotate(p.spin);
            const r = p.radius * 1.05;
            ctx.beginPath();
            for (let s = 0; s < 4; s++) {
              const angle = (s * Math.PI) / 2;
              const ox = Math.cos(angle) * r;
              const oy = Math.sin(angle) * r;
              const ix = Math.cos(angle + Math.PI / 4) * (r * 0.35);
              const iy = Math.sin(angle + Math.PI / 4) * (r * 0.35);
              if (s === 0) ctx.moveTo(ox, oy);
              else ctx.lineTo(ox, oy);
              ctx.lineTo(ix, iy);
            }
            ctx.closePath();
            ctx.fillStyle = '#c084fc';
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 0.9;
            ctx.stroke();
          } else {
            ctx.rotate(p.spin);
            ctx.fillStyle = p.ribbonColor;
            ctx.fillRect(-p.radius * 0.85, -p.radius * 0.4, p.radius * 1.7, p.radius * 0.8);
          }

          ctx.restore();
        }

        if (list.length > 0) {
          rafRef.current = window.requestAnimationFrame(renderFrame);
        } else {
          ctx.clearRect(0, 0, width, height);
          window.removeEventListener('resize', resize);
          rafRef.current = null;
        }
      };

      rafRef.current = window.requestAnimationFrame(renderFrame);
    };

    const spawnBurst = (payload: RewardCelebrationPayload) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      const kindsPool: ParticleKind[] = [];
      if ((payload.goldDelta || 0) > 0) kindsPool.push('gold', 'gold', 'gold', 'ribbon');
      if ((payload.silverDelta || 0) > 0) kindsPool.push('silver', 'silver', 'ribbon');
      if ((payload.diamondDelta || 0) > 0) kindsPool.push('diamond', 'diamond', 'ribbon');
      if ((payload.familyDelta || 0) > 0) kindsPool.push('family', 'family', 'ribbon');
      if ((payload.xpDelta || 0) > 0) kindsPool.push('xp', 'xp', 'xp');
      if ((payload.tokensDelta || 0) > 0 || (payload.charmsDelta || 0) > 0) {
        kindsPool.push('gold', 'xp', 'ribbon');
      }
      if (kindsPool.length === 0) kindsPool.push('gold', 'xp', 'ribbon');

      const w = window.innerWidth;
      const h = window.innerHeight;
      const isJackpot = payload.variant === 'jackpot';
      const count = isJackpot ? 96 : 62;

      const origins = [
        { x: w * 0.5, y: h * 0.78, minAngle: -Math.PI * 0.82, maxAngle: -Math.PI * 0.18 },
        { x: w * 0.18, y: h * 0.86, minAngle: -Math.PI * 0.45, maxAngle: -Math.PI * 0.15 },
        { x: w * 0.82, y: h * 0.86, minAngle: -Math.PI * 0.85, maxAngle: -Math.PI * 0.55 },
      ];

      for (let i = 0; i < count; i++) {
        const origin = origins[i % origins.length];
        const angle =
          origin.minAngle + Math.random() * (origin.maxAngle - origin.minAngle);
        const speed = (isJackpot ? 11 : 8.5) + Math.random() * 8.5;
        const kind = kindsPool[i % kindsPool.length];
        particlesRef.current.push({
          x: origin.x + (Math.random() - 0.5) * 44,
          y: origin.y + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (isJackpot ? 2.8 : 1.5),
          radius: kind === 'ribbon' ? 4.5 + Math.random() * 3.5 : 6 + Math.random() * 4.5,
          kind,
          tilt: Math.random() * Math.PI,
          tiltSpeed: (Math.random() - 0.5) * 0.28,
          spin: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() - 0.5) * 0.18,
          alpha: 1,
          gravity: kind === 'ribbon' ? 0.23 : 0.34,
          drag: 0.985,
          ribbonColor: RIBBON_COLORS[i % RIBBON_COLORS.length],
        });
      }

      // Cap total active particles to protect low-end mobile frame rates
      if (particlesRef.current.length > 180) {
        particlesRef.current = particlesRef.current.slice(-180);
      }

      startLoop();
    };

    const onCelebration = (ev: Event) => {
      const detail = (ev as CustomEvent<RewardCelebrationPayload>).detail;
      if (!detail) return;

      const goldDelta = Math.max(0, Math.round(detail.goldDelta || 0));
      const silverDelta = Math.max(0, Math.round(detail.silverDelta || 0));
      const diamondDelta = Math.max(0, Math.round(detail.diamondDelta || 0));
      const familyDelta = Math.max(0, Math.round(detail.familyDelta || 0));
      const xpDelta = Math.max(0, Math.round(detail.xpDelta || 0));
      const tokensDelta = Math.max(0, Math.round(detail.tokensDelta || 0));
      const charmsDelta = Math.max(0, Math.round(detail.charmsDelta || 0));

      if (
        goldDelta + silverDelta + diamondDelta + familyDelta + xpDelta + tokensDelta + charmsDelta <=
        0
      ) {
        return;
      }

      if (detail.playSound !== false) {
        if (detail.variant === 'jackpot' || goldDelta >= 250 || diamondDelta >= 50) {
          soundFx.win();
        } else {
          soundFx.coin();
        }
      }

      spawnBurst(detail);

      setToast({
        id: Date.now(),
        goldDelta,
        silverDelta,
        diamondDelta,
        familyDelta,
        xpDelta,
        tokensDelta,
        charmsDelta,
        sourceLabel: detail.sourceLabel || 'Coins & XP Reward Credited!',
        variant: detail.variant || 'coin',
      });

      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    };

    window.addEventListener(IOIS_REWARD_CELEBRATION_EVENT, onCelebration);
    return () => {
      window.removeEventListener(IOIS_REWARD_CELEBRATION_EVENT, onCelebration);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full z-[1350]"
      />

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-4 left-1/2 -translate-x-1/2 z-[1351] px-3 w-full max-w-md flex justify-center"
        >
          <div className="iois-banner-pop rounded-2xl bg-slate-950/95 border border-amber-400/60 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl px-4 py-2.5 text-white flex flex-col items-center gap-1.5 min-w-[240px]">
            <div className="flex items-center gap-1.5 text-[11px] font-black tracking-wide uppercase text-amber-300">
              {toast.variant === 'transfer' ? (
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : toast.variant === 'xp' ? (
                <Zap className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              )}
              <span className="truncate max-w-[280px]">{toast.sourceLabel}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-black">
              {toast.goldDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200">
                  <IoisCoin3D variant="gold" size={16} />
                  <AnimatedCounterTicker
                    value={toast.goldDelta}
                    prefix="+"
                    suffix=" Gold"
                    animateOnMount
                    showDeltaPopup={false}
                    durationMs={620}
                  />
                </span>
              )}

              {toast.silverDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-400/20 border border-slate-300/45 text-slate-100">
                  <IoisCoin3D variant="silver" size={16} />
                  <AnimatedCounterTicker
                    value={toast.silverDelta}
                    prefix="+"
                    suffix=" Silver"
                    animateOnMount
                    showDeltaPopup={false}
                    durationMs={620}
                  />
                </span>
              )}

              {toast.diamondDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/45 text-cyan-200">
                  <IoisCoin3D variant="diamond" size={16} />
                  <AnimatedCounterTicker
                    value={toast.diamondDelta}
                    prefix="+"
                    suffix=" Diamond"
                    animateOnMount
                    showDeltaPopup={false}
                    durationMs={620}
                  />
                </span>
              )}

              {toast.familyDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-200">
                  <span>🏰</span>
                  <AnimatedCounterTicker
                    value={toast.familyDelta}
                    prefix="+"
                    suffix=" Family"
                    animateOnMount
                    showDeltaPopup={false}
                    durationMs={620}
                  />
                </span>
              )}

              {toast.xpDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-500/25 border border-violet-400/50 text-violet-200">
                  <Zap className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  <AnimatedCounterTicker
                    value={toast.xpDelta}
                    prefix="+"
                    suffix=" XP"
                    animateOnMount
                    showDeltaPopup={false}
                    durationMs={620}
                  />
                </span>
              )}

              {toast.tokensDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-500/20 border border-sky-400/45 text-sky-200">
                  <span>🎟️</span>
                  <AnimatedCounterTicker
                    value={toast.tokensDelta}
                    prefix="+"
                    suffix=" Tokens"
                    animateOnMount
                    showDeltaPopup={false}
                    durationMs={620}
                  />
                </span>
              )}

              {toast.charmsDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-500/20 border border-pink-400/45 text-pink-200">
                  <span>✨</span>
                  <AnimatedCounterTicker
                    value={toast.charmsDelta}
                    prefix="+"
                    suffix=" Charms"
                    animateOnMount
                    showDeltaPopup={false}
                    durationMs={620}
                  />
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
