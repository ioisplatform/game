import { GamerProgressClient } from '../types/playHub';

export type CelebrationVariant = 'coin' | 'xp' | 'transfer' | 'jackpot';

export interface RewardCelebrationPayload {
  goldDelta?: number;
  silverDelta?: number;
  diamondDelta?: number;
  familyDelta?: number;
  xpDelta?: number;
  tokensDelta?: number;
  charmsDelta?: number;
  sourceLabel?: string;
  variant?: CelebrationVariant;
  playSound?: boolean;
}

export const IOIS_REWARD_CELEBRATION_EVENT = 'iois:reward-celebration';

let lastSignature = '';
let lastDispatchedAt = 0;

function positiveInt(val: unknown): number {
  const n = Number(val || 0);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

export function triggerRewardCelebration(payload: RewardCelebrationPayload): boolean {
  if (typeof window === 'undefined') return false;

  const combinedIoisCoins =
    positiveInt(payload.goldDelta) +
    positiveInt(payload.silverDelta) +
    positiveInt(payload.diamondDelta) * 10 +
    positiveInt(payload.familyDelta);

  const normalized: Required<
    Omit<RewardCelebrationPayload, 'sourceLabel' | 'variant' | 'playSound'>
  > & {
    sourceLabel: string;
    variant: CelebrationVariant;
    playSound: boolean;
  } = {
    goldDelta: combinedIoisCoins,
    silverDelta: 0,
    diamondDelta: 0,
    familyDelta: 0,
    xpDelta: positiveInt(payload.xpDelta),
    tokensDelta: positiveInt(payload.tokensDelta),
    charmsDelta: positiveInt(payload.charmsDelta),
    sourceLabel: (payload.sourceLabel || 'IOIS Coins & XP Reward Credited!').trim(),
    variant: payload.variant || 'coin',
    playSound: payload.playSound !== false,
  };

  const totalPositive =
    normalized.goldDelta +
    normalized.xpDelta +
    normalized.tokensDelta +
    normalized.charmsDelta;

  if (totalPositive <= 0) return false;

  const sig = `${normalized.goldDelta}|${normalized.xpDelta}|${normalized.tokensDelta}|${normalized.charmsDelta}`;
  const now = Date.now();
  if (sig === lastSignature && now - lastDispatchedAt < 450) {
    return false;
  }

  lastSignature = sig;
  lastDispatchedAt = now;

  window.dispatchEvent(
    new CustomEvent<RewardCelebrationPayload>(IOIS_REWARD_CELEBRATION_EVENT, {
      detail: normalized,
    })
  );
  return true;
}

export type MinimalCoinXpStats = Partial<
  Pick<
    GamerProgressClient,
    'coins' | 'silverCoins' | 'diamondCoins' | 'familyCoins' | 'xp' | 'level' | 'tokens' | 'charms'
  >
> | null | undefined;

export type LiveToastKind = 'bff' | 'gift' | 'level_up' | 'moment' | 'info';

export interface LiveToastPayload {
  id?: string;
  kind: LiveToastKind;
  title: string;
  message?: string;
  durationMs?: number;
}

export const IOIS_LIVE_TOAST_EVENT = 'iois:live-toast';

export function emitLiveToast(payload: LiveToastPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<LiveToastPayload>(IOIS_LIVE_TOAST_EVENT, {
      detail: {
        id: payload.id || `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        kind: payload.kind,
        title: payload.title,
        message: payload.message,
        durationMs: payload.durationMs || 4000,
      },
    })
  );
}

export type GiftFxTier = 'standard' | 'epic' | 'luxury';

export interface GiftFxPayload {
  id?: string;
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
  tier?: GiftFxTier;
}

export const IOIS_GIFT_FX_EVENT = 'iois:gift-fx';

export function emitGiftFx(payload: GiftFxPayload): void {
  if (typeof window === 'undefined') return;
  const totalCost = Math.max(1, Number(payload.costCoins || 1) * Math.max(1, payload.count || 1));
  const tier: GiftFxTier =
    payload.tier ||
    (payload.costCoins >= 200 || totalCost >= 500
      ? 'luxury'
      : payload.costCoins >= 50 || totalCost >= 150
      ? 'epic'
      : 'standard');

  window.dispatchEvent(
    new CustomEvent<GiftFxPayload>(IOIS_GIFT_FX_EVENT, {
      detail: {
        ...payload,
        id: payload.id || `gfx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        tier,
      },
    })
  );
}

export interface BalanceSyncPayload {
  userId?: string;
  coins: number;
  delta?: number;
  sourceLabel?: string;
  xp?: number;
  level?: number;
  charms?: number;
  tokens?: number;
  lastWeeklyClaimDate?: string;
  weeklyStreakDay?: number;
  progress?: Partial<GamerProgressClient>;
}

export const IOIS_BALANCE_SYNC_EVENT = 'iois:balance-sync';

let lastBalanceSig = '';
let lastBalanceAt = 0;

export function emitBalanceSync(payload: BalanceSyncPayload): void {
  if (typeof window === 'undefined') return;
  const safeCoins = Math.max(0, Math.round(Number(payload.coins ?? 0)));
  const rawDelta = payload.delta !== undefined ? Math.round(Number(payload.delta)) : undefined;
  const safeDelta = Number.isFinite(rawDelta as number) ? rawDelta : undefined;
  const sig = `${(payload.userId || '').toUpperCase()}|${safeCoins}|${safeDelta ?? ''}`;
  const now = Date.now();
  if (sig === lastBalanceSig && now - lastBalanceAt < 350) return;
  lastBalanceSig = sig;
  lastBalanceAt = now;
  window.dispatchEvent(
    new CustomEvent<BalanceSyncPayload>(IOIS_BALANCE_SYNC_EVENT, {
      detail: {
        ...payload,
        coins: safeCoins,
        delta: safeDelta,
      },
    })
  );
}

export function emitStatsRewardDiff(
  prevStats: MinimalCoinXpStats,
  nextStats: MinimalCoinXpStats,
  sourceLabel?: string,
  options?: {
    variant?: CelebrationVariant;
    playSound?: boolean;
    includeTokensAndCharms?: boolean;
  }
): boolean {
  if (!prevStats || !nextStats) return false;

  const prevLevel = Number(prevStats.level ?? 0);
  const nextLevel = Number(nextStats.level ?? 0);
  if (prevLevel > 0 && nextLevel > prevLevel) {
    emitLiveToast({
      kind: 'level_up',
      title: `Level Up! Lv.${nextLevel}`,
      message: sourceLabel || `Congrats on reaching Level ${nextLevel}!`,
      durationMs: 4800,
    });
  }

  const prevTotal = Number(prevStats.coins ?? 0);
  const nextTotal = Number(nextStats.coins ?? 0);
  const goldDelta = Math.max(0, nextTotal - prevTotal);
  const xpDelta = Math.max(0, Number(nextStats.xp ?? 0) - Number(prevStats.xp ?? 0));

  const includeExtras = options?.includeTokensAndCharms !== false;
  const tokensDelta = includeExtras
    ? Math.max(0, Number(nextStats.tokens ?? 0) - Number(prevStats.tokens ?? 0))
    : 0;
  const charmsDelta = includeExtras
    ? Math.max(0, Number(nextStats.charms ?? 0) - Number(prevStats.charms ?? 0))
    : 0;

  const anyCoinGain = goldDelta > 0;
  const chosenVariant: CelebrationVariant =
    options?.variant ||
    (goldDelta >= 500
      ? 'jackpot'
      : anyCoinGain
      ? 'coin'
      : xpDelta > 0
      ? 'xp'
      : 'coin');

  return triggerRewardCelebration({
    goldDelta,
    xpDelta,
    tokensDelta,
    charmsDelta,
    sourceLabel:
      sourceLabel ||
      (anyCoinGain && xpDelta > 0
        ? 'IOIS Coins & XP Credited!'
        : anyCoinGain
        ? 'IOIS Coins Added to Wallet!'
        : xpDelta > 0
        ? 'XP Earned!'
        : 'Reward Unlocked!'),
    variant: chosenVariant,
    playSound: options?.playSound,
  });
}
