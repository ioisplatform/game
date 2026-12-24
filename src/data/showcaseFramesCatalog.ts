export type ShowcaseFrameCategory = 'shop' | 'gacha' | 'chest' | 'vip_event';

export interface ShowcaseFrameItem {
  id: string;
  name: string;
  nameHi: string;
  category: ShowcaseFrameCategory;
  sourceBadge: string;
  durationLabel: string;
  durationDays?: number;
  priceGold?: number;
  minLevel?: number;
  minWins?: number;
  minVoiceMinutes?: number;
  tileBg: string;
  ringAccent: string;
  glowColor: string;
  conditionTitle: string;
  conditionDetail: string;
  actionHint: string;
  isAnimated?: boolean;
}

export const SHOWCASE_FRAMES: ShowcaseFrameItem[] = [
  {
    id: 'sc-fire-water-harmony',
    name: 'Fire-Water Harmony',
    nameHi: 'अग्नि-जल संगम',
    category: 'gacha',
    sourceBadge: 'Event Activity',
    durationLabel: '1/3/7 days',
    durationDays: 7,
    minLevel: 2,
    tileBg: 'linear-gradient(145deg, #d8f1ff 0%, #ffe8d6 100%)',
    ringAccent: '#f97316',
    glowColor: '#38bdf8',
    conditionTitle: 'Advanced Family Gacha / Event Activity',
    conditionDetail: 'Advanced Family Gacha roll ya Event Activity se 1/3/7 din ke liye unlock hota hai.',
    actionHint: 'Family Gacha ya Event Activity me participate karein (Lv.2+ required).',
    isAnimated: true,
  },
  {
    id: 'sc-symbol-of-courage',
    name: 'Symbol Of Courage',
    nameHi: 'साहस का प्रतीक',
    category: 'gacha',
    sourceBadge: 'Advanced Gacha',
    durationLabel: '7 days',
    durationDays: 7,
    minLevel: 3,
    minWins: 1,
    tileBg: 'linear-gradient(145deg, #e0f2fe 0%, #e2e8f0 100%)',
    ringAccent: '#ca8a04',
    glowColor: '#f59e0b',
    conditionTitle: 'Advanced Family Gacha Reward',
    conditionDetail: 'Advanced Family Gacha (Level 5+ Family) ya 1 game win + Lv.3 se unlock.',
    actionHint: 'Family Gacha kholein ya 1 game jeet kar courageous frame paayein.',
    isAnimated: true,
  },
  {
    id: 'sc-wheel-of-fortune',
    name: 'Wheel of Fortune',
    nameHi: 'भाग्य चक्र',
    category: 'gacha',
    sourceBadge: 'Super Gacha',
    durationLabel: '1/3/7 days',
    durationDays: 7,
    minLevel: 5,
    tileBg: 'linear-gradient(145deg, #e0e7ff 0%, #dbeafe 100%)',
    ringAccent: '#6366f1',
    glowColor: '#818cf8',
    conditionTitle: 'Super Gacha (Level 8 Family)',
    conditionDetail: 'Level 8 Family Super Gacha pool me 1/3/7 days ke liye shamil hota hai.',
    actionHint: 'Lv.5+ pahunchein ya Level 8 Family Super Gacha se unlock karein.',
    isAnimated: true,
  },
  {
    id: 'sc-fire',
    name: 'Fire',
    nameHi: 'ज्वाला रिंग',
    category: 'chest',
    sourceBadge: 'Advanced Chest',
    durationLabel: '3/7 days',
    durationDays: 7,
    minLevel: 2,
    tileBg: 'linear-gradient(145deg, #fef9c3 0%, #ffedd5 100%)',
    ringAccent: '#ea580c',
    glowColor: '#fb923c',
    conditionTitle: 'Advanced Chest Reward',
    conditionDetail: 'Family Advanced Chest open karne par Fire frame 3 days ya 7 days ke liye milta hai.',
    actionHint: 'Daily Tasks complete karke Advanced Chest unlock karein.',
    isAnimated: true,
  },
  {
    id: 'sc-magic-book',
    name: 'Magic Book Scholar',
    nameHi: 'मैजिक बुक स्कॉलर',
    category: 'vip_event',
    sourceBadge: 'Voice Room',
    durationLabel: 'Permanent',
    minVoiceMinutes: 1,
    minLevel: 1,
    tileBg: 'linear-gradient(145deg, #334155 0%, #1e293b 100%)',
    ringAccent: '#0ea5e9',
    glowColor: '#38bdf8',
    conditionTitle: 'Voice Room Active Frame',
    conditionDetail: 'Voice Room join karke active rehne ya Lv.1+ account se free preview & equip.',
    actionHint: 'Kisi bhi Voice Room me jud kar ye frame unlock karein.',
    isAnimated: true,
  },
  {
    id: 'sc-royal-crown-vip',
    name: 'Royal Crown VIP',
    nameHi: 'रॉयल क्राउन VIP',
    category: 'vip_event',
    sourceBadge: 'VIP / Host',
    durationLabel: 'Permanent',
    minLevel: 1,
    tileBg: 'linear-gradient(145deg, #27272a 0%, #18181b 100%)',
    ringAccent: '#eab308',
    glowColor: '#fbbf24',
    conditionTitle: 'VIP Host Spotlight Frame',
    conditionDetail: 'VIP members aur Voice Room Hosts ke liye special golden crown luxury frame.',
    actionHint: 'Apni profile pe directly equip karein ya Voice Room host banein.',
    isAnimated: true,
  },
  {
    id: 'sc-rose-scepter',
    name: 'Rose Scepter',
    nameHi: 'रोज़ सेप्टर',
    category: 'vip_event',
    sourceBadge: 'Event Activity',
    durationLabel: 'Permanent',
    minLevel: 4,
    tileBg: 'linear-gradient(145deg, #818cf8 0%, #6366f1 100%)',
    ringAccent: '#e11d48',
    glowColor: '#fb7185',
    conditionTitle: 'Event Activity Exclusive',
    conditionDetail: 'Shop > Decorations > Frames me Event Activity ke dwara earn hota hai.',
    actionHint: 'Special Events complete karein ya Lv.4+ milestone achieve karein.',
    isAnimated: false,
  },
  {
    id: 'sc-rainbow-unicorn',
    name: 'Rainbow Unicorn',
    nameHi: 'रेनबो यूनिकॉर्न',
    category: 'shop',
    sourceBadge: 'Shop',
    durationLabel: 'Permanent',
    priceGold: 400,
    tileBg: 'linear-gradient(145deg, #cfefff 0%, #e0f7ff 100%)',
    ringAccent: '#ec4899',
    glowColor: '#f472b6',
    conditionTitle: 'Shop · 400 Gold',
    conditionDetail: 'Shop > Decorations > Frames se 400 Gold me hamesha ke liye unlock karein.',
    actionHint: 'Tasks claim karke 400 Gold earn karein aur buy & equip karein.',
    isAnimated: true,
  },
  {
    id: 'sc-picnic',
    name: 'Picnic',
    nameHi: 'पिकनिक बहार',
    category: 'shop',
    sourceBadge: 'Shop',
    durationLabel: 'Permanent',
    priceGold: 600,
    tileBg: 'linear-gradient(145deg, #bbf7d0 0%, #dcfce7 100%)',
    ringAccent: '#22c55e',
    glowColor: '#4ade80',
    conditionTitle: 'Shop · 600 Gold',
    conditionDetail: 'Shop > Decorations > Frames se 600 Gold me hamesha ke liye kharidein.',
    actionHint: 'Tasks claim karke 600 Gold earn karein aur buy & equip karein.',
    isAnimated: false,
  },
  {
    id: 'sc-iced-bubble-tea',
    name: 'Iced Bubble Tea',
    nameHi: 'आइस्ड बबल टी',
    category: 'shop',
    sourceBadge: 'Shop',
    durationLabel: 'Permanent',
    priceGold: 400,
    tileBg: 'linear-gradient(145deg, #cffafe 0%, #e0f2fe 100%)',
    ringAccent: '#f43f5e',
    glowColor: '#fb7185',
    conditionTitle: 'Shop · 400 Gold',
    conditionDetail: 'Shop > Decorations > Frames se 400 Gold me unlock hota hai.',
    actionHint: 'Tasks claim karke 400 Gold earn karein aur buy & equip karein.',
    isAnimated: true,
  },
];

export const SHOWCASE_FRAME_MAP: Record<string, ShowcaseFrameItem> = Object.fromEntries(
  SHOWCASE_FRAMES.map((f) => [f.id, f])
);

export const isShowcaseFrameId = (id?: string | null): boolean =>
  Boolean(id && SHOWCASE_FRAME_MAP[id]);

export const getShowcaseFrameById = (id?: string | null): ShowcaseFrameItem | null =>
  id ? SHOWCASE_FRAME_MAP[id] || null : null;

export interface OwnedFrameRecord {
  frameId: string;
  acquiredAt: number;
  expiresAt?: number | null;
  source: 'shop' | 'gacha' | 'chest' | 'vip_event';
}

const ownedStorageKey = (userId: string) => `iois_owned_showcase_frames_${userId.toUpperCase()}`;

export function getOwnedShowcaseFrames(userId?: string): Record<string, OwnedFrameRecord> {
  if (!userId || typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ownedStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, OwnedFrameRecord>;
    const now = Date.now();
    const valid: Record<string, OwnedFrameRecord> = {};
    for (const [k, rec] of Object.entries(parsed || {})) {
      if (!rec.expiresAt || rec.expiresAt > now) {
        valid[k] = rec;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

export function saveOwnedShowcaseFrame(
  userId: string,
  frameId: string,
  source: OwnedFrameRecord['source'],
  durationDays?: number
): Record<string, OwnedFrameRecord> {
  const next = getOwnedShowcaseFrames(userId);
  next[frameId] = {
    frameId,
    acquiredAt: Date.now(),
    expiresAt: durationDays ? Date.now() + durationDays * 24 * 60 * 60 * 1000 : null,
    source,
  };
  try {
    window.localStorage.setItem(ownedStorageKey(userId), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export interface FrameConditionContext {
  coins: number;
  level: number;
  wins: number;
  voiceMinutes: number;
  ownedMap: Record<string, OwnedFrameRecord>;
}

export interface FrameConditionStatus {
  unlocked: boolean;
  owned: boolean;
  canBuyGold: boolean;
  missingGold: number;
  statusLabel: string;
  expiryText?: string;
}

export function formatFrameCountdown(expiresAt?: number | null, nowMs: number = Date.now()): string | undefined {
  if (!expiresAt) return undefined;
  const diffMs = expiresAt - nowMs;
  if (diffMs <= 0) return 'Expired';
  const totalMinutes = Math.max(1, Math.floor(diffMs / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days >= 1) return `${days}d ${hours}h left`;
  if (hours >= 1) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

function formatDaysLeft(expiresAt?: number | null): string | undefined {
  return formatFrameCountdown(expiresAt);
}

export function checkShowcaseFrameStatus(
  frame: ShowcaseFrameItem,
  ctx: FrameConditionContext
): FrameConditionStatus {
  const ownedRec = ctx.ownedMap[frame.id];
  if (ownedRec) {
    return {
      unlocked: true,
      owned: true,
      canBuyGold: false,
      missingGold: 0,
      statusLabel: 'Unlocked',
      expiryText: formatDaysLeft(ownedRec.expiresAt),
    };
  }

  // Shop frames require Gold purchase
  if (frame.category === 'shop' && frame.priceGold) {
    const missing = Math.max(0, frame.priceGold - ctx.coins);
    return {
      unlocked: false,
      owned: false,
      canBuyGold: missing === 0,
      missingGold: missing,
      statusLabel: `${frame.priceGold} Gold`,
    };
  }

  // Starter showcase frames unlocked by default condition check
  if (frame.id === 'sc-royal-crown-vip') {
    return {
      unlocked: true,
      owned: true,
      canBuyGold: false,
      missingGold: 0,
      statusLabel: 'Available',
    };
  }

  if (frame.id === 'sc-magic-book') {
    const ok = ctx.voiceMinutes >= 1 || ctx.level >= 1;
    return {
      unlocked: ok,
      owned: ok,
      canBuyGold: false,
      missingGold: 0,
      statusLabel: ok ? 'Unlocked' : 'Join Voice Room',
    };
  }

  const meetsLevel = !frame.minLevel || ctx.level >= frame.minLevel;
  const meetsWins = !frame.minWins || ctx.wins >= frame.minWins;
  if (meetsLevel && meetsWins && (frame.category === 'gacha' || frame.category === 'chest' || frame.category === 'vip_event')) {
    return {
      unlocked: true,
      owned: false,
      canBuyGold: false,
      missingGold: 0,
      statusLabel: frame.sourceBadge,
    };
  }

  return {
    unlocked: false,
    owned: false,
    canBuyGold: false,
    missingGold: 0,
    statusLabel: frame.sourceBadge,
  };
}

const GOLD_SPENT_KEY = (userId: string) => `iois_shop_frame_spent_${userId.toUpperCase()}`;

export function getSpentGoldOnFrames(userId?: string): number {
  if (!userId || typeof window === 'undefined') return 0;
  try {
    return Math.max(0, Number(window.localStorage.getItem(GOLD_SPENT_KEY(userId)) || 0));
  } catch {
    return 0;
  }
}

export function addSpentGoldOnFrames(userId: string, amount: number): number {
  const next = getSpentGoldOnFrames(userId) + Math.max(0, amount);
  try {
    window.localStorage.setItem(GOLD_SPENT_KEY(userId), String(next));
  } catch {
    // ignore
  }
  return next;
}
