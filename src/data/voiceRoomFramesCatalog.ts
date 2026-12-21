export type AvatarFrameThemeId =
  | 'royal_gold'
  | 'neon_cyber'
  | 'sakura_blossom'
  | 'celestial_galaxy'
  | 'crimson_dragon'
  | 'tricolor_prestige';

export type FrameTier = 'starter' | 'vip' | 'prestige' | 'mythic';
export type GiftFxTier = 'low' | 'mid' | 'high' | 'mythic';

export interface AvatarFrameCatalogItem {
  id: AvatarFrameThemeId;
  name: string;
  shortLabel: string;
  theme: AvatarFrameThemeId;
  tier: FrameTier;
  durationMs: number;
  icon: string;
  crestEmoji?: string;
  zIndex: number;
  unlockRule: string;
  glowColor: string;
  accentHex: string;
  /** Optional hollow transparent PNG / WebP / SVG / Lottie overlay URL slot for real production art assets */
  layerUrls?: {
    ringOverlayUrl?: string;
    crestOverlayUrl?: string;
    lottieUrl?: string;
  };
  particleColors: string[];
}

export const VOICE_ROOM_FRAMES_CATALOG: AvatarFrameCatalogItem[] = [
  {
    id: 'royal_gold',
    name: 'Royal Gold',
    shortLabel: 'Royal',
    theme: 'royal_gold',
    tier: 'vip',
    durationMs: 4200,
    icon: '👑',
    crestEmoji: '👑',
    zIndex: 14,
    unlockRule: 'Host Spotlight / VIP 1+',
    glowColor: 'rgba(251, 191, 36, 0.7)',
    accentHex: '#fbbf24',
    particleColors: ['#fef08a', '#fbbf24', '#f59e0b', '#ffffff'],
  },
  {
    id: 'neon_cyber',
    name: 'Neon Cyberpunk',
    shortLabel: 'Cyber',
    theme: 'neon_cyber',
    tier: 'prestige',
    durationMs: 2400,
    icon: '⚡',
    crestEmoji: '⚡',
    zIndex: 14,
    unlockRule: 'Unlocked for Party Room',
    glowColor: 'rgba(34, 211, 238, 0.72)',
    accentHex: '#22d3ee',
    particleColors: ['#22d3ee', '#ff2e93', '#a855f7', '#fef08a'],
  },
  {
    id: 'sakura_blossom',
    name: 'Sakura Blossom',
    shortLabel: 'Sakura',
    theme: 'sakura_blossom',
    tier: 'starter',
    durationMs: 5200,
    icon: '🌸',
    crestEmoji: '🌸',
    zIndex: 13,
    unlockRule: 'Free · All Players',
    glowColor: 'rgba(244, 114, 182, 0.65)',
    accentHex: '#f472b6',
    particleColors: ['#f9a8d4', '#f472b6', '#fda4af', '#fef08a'],
  },
  {
    id: 'celestial_galaxy',
    name: 'Celestial Galaxy',
    shortLabel: 'Galaxy',
    theme: 'celestial_galaxy',
    tier: 'prestige',
    durationMs: 4600,
    icon: '🌌',
    crestEmoji: '✨',
    zIndex: 14,
    unlockRule: 'Room Charm Lv.2+',
    glowColor: 'rgba(129, 140, 248, 0.72)',
    accentHex: '#818cf8',
    particleColors: ['#67e8f9', '#818cf8', '#c084fc', '#ffffff'],
  },
  {
    id: 'crimson_dragon',
    name: 'Crimson Dragon',
    shortLabel: 'Dragon',
    theme: 'crimson_dragon',
    tier: 'mythic',
    durationMs: 2800,
    icon: '🐉',
    crestEmoji: '🔥',
    zIndex: 15,
    unlockRule: 'Mythic Gift Sender',
    glowColor: 'rgba(244, 63, 94, 0.76)',
    accentHex: '#f43f5e',
    particleColors: ['#fb7185', '#ef4444', '#fb923c', '#fef08a'],
  },
  {
    id: 'tricolor_prestige',
    name: 'Tricolor Prestige',
    shortLabel: 'India',
    theme: 'tricolor_prestige',
    tier: 'prestige',
    durationMs: 4800,
    icon: '🇮🇳',
    crestEmoji: '🏅',
    zIndex: 14,
    unlockRule: 'IOIS India Founding Member',
    glowColor: 'rgba(255, 153, 51, 0.68)',
    accentHex: '#FF9933',
    particleColors: ['#FF9933', '#ffffff', '#138808', '#fbbf24'],
  },
];

export const FRAME_BY_ID: Record<AvatarFrameThemeId, AvatarFrameCatalogItem> =
  VOICE_ROOM_FRAMES_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<AvatarFrameThemeId, AvatarFrameCatalogItem>
  );

export function getDefaultSeatFrame(seatIndex: number, isHost: boolean): AvatarFrameThemeId | null {
  if (isHost || seatIndex === 0) return 'royal_gold';
  if (seatIndex === 1) return 'neon_cyber';
  if (seatIndex === 2) return 'sakura_blossom';
  if (seatIndex === 3) return 'celestial_galaxy';
  if (seatIndex === 4) return 'tricolor_prestige';
  return null;
}

export function classifyGiftTier(costCoins: number): GiftFxTier {
  if (costCoins >= 400) return 'mythic';
  if (costCoins >= 180) return 'high';
  if (costCoins >= 60) return 'mid';
  return 'low';
}

export const GIFT_TIER_META: Record<
  GiftFxTier,
  { label: string; badgeClass: string; particleCount: number; durationMs: number }
> = {
  low: {
    label: 'Classic',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/35',
    particleCount: 20,
    durationMs: 620,
  },
  mid: {
    label: 'Deluxe',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    particleCount: 34,
    durationMs: 680,
  },
  high: {
    label: 'Royal',
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-300/50',
    particleCount: 54,
    durationMs: 740,
  },
  mythic: {
    label: 'Mythic',
    badgeClass: 'bg-gradient-to-r from-pink-500/35 to-amber-500/35 text-amber-100 border-pink-300/60',
    particleCount: 86,
    durationMs: 820,
  },
};

/** Reference backend WebSocket contract for production custom assets & server sync */
export const VOICE_ROOM_WS_CONTRACT = {
  events: ['party:gift', 'gift:broadcast', 'frame:equip', 'seat:state'] as const,
  frameLayerSlot: 'layerUrls.ringOverlayUrl (transparent hollow PNG/WebP) or layerUrls.lottieUrl',
};
