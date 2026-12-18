import React, { useEffect, useRef, useState } from 'react';
import type { IoisCoinTier } from './IoisCoin3D';
import {
  FloatingCoinBurstOverlay,
  type CoinBurstSpec,
} from './FloatingCoinBurstOverlay';

interface AnimatedCounterTickerProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  deltaClassName?: string;
  showDeltaPopup?: boolean;
  animateOnMount?: boolean;
  durationMs?: number;
  /** When set to a coin tier, enables localized floating 3D coin bursts & glow on updates */
  coinTier?: IoisCoinTier;
  /** Override whether localized floating coin bursts fire (defaults to true when coinTier is set) */
  enableCoinBurst?: boolean;
  /** Optional fallback DOM element to anchor burst particles if the counter is temporarily collapsed on mobile */
  burstAnchorRef?: React.RefObject<HTMLElement | null>;
  /** Set to false while async playerStats is still loading from null to avoid false mount bursts */
  isReady?: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const TIER_GLOW_CLASS: Record<IoisCoinTier, string> = {
  gold: 'iois-counter-glow-gold',
  silver: 'iois-counter-glow-silver',
  diamond: 'iois-counter-glow-diamond',
  family: 'iois-counter-glow-family',
};

export const AnimatedCounterTicker: React.FC<AnimatedCounterTickerProps> = ({
  value,
  prefix = '',
  suffix = '',
  className = '',
  deltaClassName = 'text-emerald-400',
  showDeltaPopup = true,
  animateOnMount = false,
  durationMs = 820,
  coinTier,
  enableCoinBurst,
  burstAnchorRef,
  isReady = true,
}) => {
  const safeTarget = Number.isFinite(value) ? Math.round(value) : 0;
  const shouldBurst = enableCoinBurst ?? Boolean(coinTier);

  const [displayValue, setDisplayValue] = useState<number>(animateOnMount ? 0 : safeTarget);
  const [popping, setPopping] = useState(false);
  const [glowing, setGlowing] = useState(false);
  const [inlineDeltaTag, setInlineDeltaTag] = useState<{ key: number; amount: number } | null>(null);
  const [bursts, setBursts] = useState<CoinBurstSpec[]>([]);

  const hostRef = useRef<HTMLSpanElement | null>(null);
  const currentRenderedRef = useRef<number>(animateOnMount ? 0 : safeTarget);
  const prevTargetRef = useRef<number>(animateOnMount ? 0 : safeTarget);
  const wasReadyRef = useRef<boolean>(isReady);
  const rafRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const glowTimerRef = useRef<number | null>(null);
  const deltaTimerRef = useRef<number | null>(null);
  const burstCleanupTimersRef = useRef<number[]>([]);

  useEffect(() => {
    // If transitioning from loading -> ready for the first time, snap baseline silently
    if (!wasReadyRef.current && isReady) {
      wasReadyRef.current = true;
      currentRenderedRef.current = safeTarget;
      prevTargetRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }
    wasReadyRef.current = isReady;
    if (!isReady) {
      currentRenderedRef.current = safeTarget;
      prevTargetRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const startVal = currentRenderedRef.current;
    const prevTarget = prevTargetRef.current;
    prevTargetRef.current = safeTarget;

    if (startVal === safeTarget) {
      return;
    }

    const diff = safeTarget - prevTarget;
    const reduced = prefersReducedMotion();

    if (!reduced && diff !== 0) {
      setPopping(true);
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
      popTimerRef.current = window.setTimeout(() => setPopping(false), 420);

      if (coinTier) {
        setGlowing(true);
        if (glowTimerRef.current) window.clearTimeout(glowTimerRef.current);
        glowTimerRef.current = window.setTimeout(() => setGlowing(false), 720);
      }

      // Spawn localized portal burst when coinTier & coin burst are enabled
      let spawnedPortalDelta = false;
      if (shouldBurst && coinTier && typeof window !== 'undefined') {
        const primaryRect = hostRef.current?.getBoundingClientRect();
        const fallbackRect = burstAnchorRef?.current?.getBoundingClientRect();
        const activeRect =
          primaryRect && primaryRect.width > 0 && primaryRect.height > 0
            ? primaryRect
            : fallbackRect && fallbackRect.width > 0 && fallbackRect.height > 0
            ? fallbackRect
            : null;

        if (activeRect) {
          const burstId = Date.now() + Math.random();
          spawnedPortalDelta = showDeltaPopup;
          const spec: CoinBurstSpec = {
            id: burstId,
            x: activeRect.left + activeRect.width / 2,
            y: activeRect.top + activeRect.height / 2,
            topY: activeRect.top,
            width: activeRect.width,
            height: activeRect.height,
            tier: coinTier,
            delta: showDeltaPopup ? diff : 0,
            isGain: diff > 0,
          };
          setBursts((prev) => [...prev.slice(-4), spec]);
          const cleanupId = window.setTimeout(() => {
            setBursts((prev) => prev.filter((item) => item.id !== burstId));
          }, 1250);
          burstCleanupTimersRef.current.push(cleanupId);
        }
      }

      // Fallback inline floating +delta tag for non-coin counters (XP/Tokens/Charms)
      if (showDeltaPopup && diff > 0 && !spawnedPortalDelta) {
        setInlineDeltaTag({ key: Date.now() + Math.random(), amount: diff });
        if (deltaTimerRef.current) window.clearTimeout(deltaTimerRef.current);
        deltaTimerRef.current = window.setTimeout(() => setInlineDeltaTag(null), 1150);
      }
    }

    if (reduced || durationMs <= 0) {
      currentRenderedRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }

    // Scale duration subtly with magnitude so large coin wins feel satisfying
    const effectiveDuration = Math.min(
      1150,
      Math.max(520, Math.abs(safeTarget - startVal) > 500 ? durationMs + 140 : durationMs)
    );

    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / effectiveDuration);
      // Quartic/cubic ease-out for silky decelerating roll
      const eased = 1 - Math.pow(1 - progress, 3.2);
      const nextVal = Math.round(startVal + (safeTarget - startVal) * eased);
      currentRenderedRef.current = nextVal;
      setDisplayValue(nextVal);

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        currentRenderedRef.current = safeTarget;
        setDisplayValue(safeTarget);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [safeTarget, durationMs, showDeltaPopup, coinTier, shouldBurst, burstAnchorRef, isReady]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
      if (glowTimerRef.current) window.clearTimeout(glowTimerRef.current);
      if (deltaTimerRef.current) window.clearTimeout(deltaTimerRef.current);
      burstCleanupTimersRef.current.forEach((id) => window.clearTimeout(id));
      burstCleanupTimersRef.current = [];
    };
  }, []);

  const glowClasses = glowing && coinTier ? TIER_GLOW_CLASS[coinTier] : '';

  return (
    <span
      ref={hostRef}
      className={`relative inline-flex items-baseline tabular-nums ${className}`}
    >
      <span
        className={`inline-block transition-all duration-200 will-change-transform ${
          popping ? 'scale-110' : 'scale-100'
        } ${glowClasses}`}
      >
        {prefix}
        {displayValue.toLocaleString()}
        {suffix}
      </span>

      {inlineDeltaTag && (
        <span
          key={inlineDeltaTag.key}
          aria-hidden="true"
          className={`pointer-events-none absolute -top-4 right-0 whitespace-nowrap text-[10px] font-black tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] iois-delta-rise ${deltaClassName}`}
        >
          +{inlineDeltaTag.amount.toLocaleString()}
        </span>
      )}

      {shouldBurst && bursts.length > 0 && <FloatingCoinBurstOverlay bursts={bursts} />}
    </span>
  );
};
