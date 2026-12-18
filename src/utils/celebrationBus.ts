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

  const normalized: Required<
    Omit<RewardCelebrationPayload, 'sourceLabel' | 'variant' | 'playSound'>
  > & {
    sourceLabel: string;
    variant: CelebrationVariant;
    playSound: boolean;
  } = {
    goldDelta: positiveInt(payload.goldDelta),
    silverDelta: positiveInt(payload.silverDelta),
    diamondDelta: positiveInt(payload.diamondDelta),
    familyDelta: positiveInt(payload.familyDelta),
    xpDelta: positiveInt(payload.xpDelta),
    tokensDelta: positiveInt(payload.tokensDelta),
    charmsDelta: positiveInt(payload.charmsDelta),
    sourceLabel: (payload.sourceLabel || 'Coins & XP Reward Credited!').trim(),
    variant: payload.variant || 'coin',
    playSound: payload.playSound !== false,
  };

  const totalPositive =
    normalized.goldDelta +
    normalized.silverDelta +
    normalized.diamondDelta +
    normalized.familyDelta +
    normalized.xpDelta +
    normalized.tokensDelta +
    normalized.charmsDelta;

  if (totalPositive <= 0) return false;

  const sig = `${normalized.goldDelta}|${normalized.silverDelta}|${normalized.diamondDelta}|${normalized.familyDelta}|${normalized.xpDelta}|${normalized.tokensDelta}|${normalized.charmsDelta}`;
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
    'coins' | 'silverCoins' | 'diamondCoins' | 'familyCoins' | 'xp' | 'tokens' | 'charms'
  >
> | null | undefined;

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

  const goldDelta = Math.max(0, Number(nextStats.coins ?? 0) - Number(prevStats.coins ?? 0));
  const silverDelta = Math.max(
    0,
    Number(nextStats.silverCoins ?? 0) - Number(prevStats.silverCoins ?? 0)
  );
  const diamondDelta = Math.max(
    0,
    Number(nextStats.diamondCoins ?? 0) - Number(prevStats.diamondCoins ?? 0)
  );
  const familyDelta = Math.max(
    0,
    Number(nextStats.familyCoins ?? 0) - Number(prevStats.familyCoins ?? 0)
  );
  const xpDelta = Math.max(0, Number(nextStats.xp ?? 0) - Number(prevStats.xp ?? 0));

  const includeExtras = options?.includeTokensAndCharms !== false;
  const tokensDelta = includeExtras
    ? Math.max(0, Number(nextStats.tokens ?? 0) - Number(prevStats.tokens ?? 0))
    : 0;
  const charmsDelta = includeExtras
    ? Math.max(0, Number(nextStats.charms ?? 0) - Number(prevStats.charms ?? 0))
    : 0;

  const anyCoinGain = goldDelta + silverDelta + diamondDelta + familyDelta > 0;
  const chosenVariant: CelebrationVariant =
    options?.variant ||
    (goldDelta >= 500 || diamondDelta >= 100
      ? 'jackpot'
      : anyCoinGain
      ? 'coin'
      : xpDelta > 0
      ? 'xp'
      : 'coin');

  return triggerRewardCelebration({
    goldDelta,
    silverDelta,
    diamondDelta,
    familyDelta,
    xpDelta,
    tokensDelta,
    charmsDelta,
    sourceLabel:
      sourceLabel ||
      (anyCoinGain && xpDelta > 0
        ? 'Coins & XP Credited!'
        : anyCoinGain
        ? 'Coins Added to Wallet!'
        : xpDelta > 0
        ? 'XP Earned!'
        : 'Reward Unlocked!'),
    variant: chosenVariant,
    playSound: options?.playSound,
  });
}
