import { getAuthHeaders } from './userService';
import type {
  BadgeCatalogItem,
  ChurchProposal,
  ContributionSubmissionRecord,
  FamilyGachaResult,
  FamilyMissionItem,
  FamilyRecord,
  FeedbackTicket,
  GamerProgressClient,
  GiftWallGiftItem,
  GrowthMissionItem,
  HelpFaqArticle,
  InviteTierReward,
  LyricsTagItem,
  PrivacySettingsData,
  RoomEcosystemState,
  RoomEventItem,
  RoomPkSession,
  ShopItemCatalogEntry,
  TitleCatalogItem,
  VipTierMeta,
  WeddingCeremonyRecord,
} from '../types/playHub';

export interface GrowthMissionStatus extends GrowthMissionItem {
  currentValue: number;
  completed: boolean;
  claimed: boolean;
}

export interface FamilyMissionStatus extends FamilyMissionItem {
  currentValue: number;
  completed: boolean;
  claimed: boolean;
}

export interface GuardRankingEntry {
  targetUserId: string;
  targetName: string;
  targetPhotoUrl?: string;
  guardUserId: string;
  guardName: string;
  guardPhotoUrl?: string;
  guardCoins: number;
  updatedAt: string;
}

export interface EcosystemBootstrapResponse {
  success: boolean;
  playerStats: GamerProgressClient | null;
  shopItems: ShopItemCatalogEntry[];
  vipTiers: VipTierMeta[];
  titlesCatalog: TitleCatalogItem[];
  badgesCatalog: BadgeCatalogItem[];
  giftWallCatalog: GiftWallGiftItem[];
  inviteTiers: InviteTierReward[];
  helpFaq: HelpFaqArticle[];
  families: FamilyRecord[];
  proposals: ChurchProposal[];
  weddings: WeddingCeremonyRecord[];
  guardRankings: GuardRankingEntry[];
  badgeRankings: Array<{
    userId: string;
    fullName: string;
    photoUrl?: string;
    level: number;
    badgePoints: number;
    vipLevel?: number;
    rank: number;
  }>;
  feedbackTickets: FeedbackTicket[];
  lyricsTags: LyricsTagItem[];
  roomEvents: RoomEventItem[];
  contributionsLog: ContributionSubmissionRecord[];
  growthMissions: GrowthMissionStatus[];
  familyMissions: FamilyMissionStatus[];
}

async function ecoPost<T = any>(path: string, body: Record<string, any>): Promise<T> {
  const res = await fetch(`/api/ecosystem${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok && !data?.error) {
    throw new Error('Request failed');
  }
  return data as T;
}

export async function fetchEcosystemBootstrap(
  userId?: string,
  options?: { lite?: boolean }
): Promise<EcosystemBootstrapResponse> {
  const params = new URLSearchParams();
  if (userId) params.set('userId', userId);
  if (options?.lite) params.set('lite', '1');
  const q = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`/api/ecosystem/bootstrap${q}`, {
    credentials: 'include',
    headers: getAuthHeaders(false),
  });
  return (await res.json()) as EcosystemBootstrapResponse;
}

export const buyShopItemApi = (userId: string, itemId: string) =>
  ecoPost<{ success: boolean; error?: string; message?: string; progress?: GamerProgressClient; item?: ShopItemCatalogEntry }>(
    '/shop/buy',
    { userId, itemId }
  );

export const equipShopItemApi = (userId: string, slot: string, itemId?: string) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient }>(
    '/shop/equip',
    { userId, slot, itemId: itemId || '' }
  );

export const activateVipApi = (
  userId: string,
  vipLevel: number,
  targetUserId?: string,
  payWith: 'diamond_coins' | 'coins' = 'coins'
) =>
  ecoPost<{
    success: boolean;
    error?: string;
    message?: string;
    progress?: GamerProgressClient;
    paidWith?: string;
    unlockedFrame?: {
      frameId: string;
      name: string;
      durationDays: number;
      source: 'vip_event';
    };
  }>(
    '/vip/activate',
    { userId, vipLevel, targetUserId: targetUserId || userId, payWith }
  );

export const claimVipDailyApi = (userId: string) =>
  ecoPost<{ success: boolean; error?: string; bonusCoins?: number; progress?: GamerProgressClient }>(
    '/vip/daily-claim',
    { userId }
  );

export const equipTitleApi = (userId: string, titleId?: string) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient }>(
    '/titles/equip',
    { userId, titleId: titleId || '' }
  );

export const protectGuardApi = (userId: string, targetUserId: string, coins: number) =>
  ecoPost<{ success: boolean; error?: string; message?: string; progress?: GamerProgressClient; guardRankings?: GuardRankingEntry[] }>(
    '/guards/protect',
    { userId, targetUserId, coins }
  );

export const sendEcoGiftApi = (payload: {
  userId: string;
  targetUserId: string;
  giftId: string;
  count?: number;
  anonymous?: boolean;
  roomId?: string;
}) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient; receiverName?: string; charmsAwarded?: number; totalCost?: number }>(
    '/gifts/send',
    payload
  );

export const claimGrowthMissionApi = (userId: string, missionId: string) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient; growthMissions?: GrowthMissionStatus[]; rewardCoins?: number }>(
    '/missions/growth-claim',
    { userId, missionId }
  );

export const claimFamilyMissionApi = (userId: string, missionId: string) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient; familyMissions?: FamilyMissionStatus[]; families?: FamilyRecord[] }>(
    '/missions/family-claim',
    { userId, missionId }
  );

export const claimActivenessChestApi = (userId: string, threshold: number) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient; rewardCoins?: number }>(
    '/missions/activeness-claim',
    { userId, threshold }
  );

export const createFamilyApi = (userId: string, name: string, tagline: string, emblem: string, introduction: string) =>
  ecoPost<{ success: boolean; error?: string; family?: FamilyRecord; families?: FamilyRecord[]; progress?: GamerProgressClient }>(
    '/families/create',
    { userId, name, tagline, emblem, introduction }
  );

export const joinFamilyApi = (userId: string, familyId: string) =>
  ecoPost<{ success: boolean; error?: string; family?: FamilyRecord; families?: FamilyRecord[]; progress?: GamerProgressClient }>(
    '/families/join',
    { userId, familyId }
  );

export const leaveFamilyApi = (userId: string) =>
  ecoPost<{ success: boolean; error?: string; families?: FamilyRecord[]; progress?: GamerProgressClient }>(
    '/families/leave',
    { userId }
  );

export const claimFamilyChestApi = (userId: string, threshold: number) =>
  ecoPost<{
    success: boolean;
    error?: string;
    bonusFamilyCoins?: number;
    bonusIoisCoins?: number;
    unlockedFrames?: Array<{ frameId: string; name: string; durationDays: number; source: 'gacha' | 'chest' }>;
    family?: FamilyRecord;
    families?: FamilyRecord[];
    progress?: GamerProgressClient;
  }>(
    '/families/chest-claim',
    { userId, threshold }
  );

export const rollFamilyGachaApi = (
  userId: string,
  count: 1 | 10,
  mode: 'advanced' | 'super' = 'advanced'
) =>
  ecoPost<{
    success: boolean;
    error?: string;
    results?: FamilyGachaResult[];
    unlockedFrames?: Array<{ frameId: string; name: string; durationDays: number; source: 'gacha' | 'chest' }>;
    coinsWon?: number;
    familyCoinsWon?: number;
    mode?: 'advanced' | 'super';
    progress?: GamerProgressClient;
  }>(
    '/families/gacha',
    { userId, count, mode }
  );

export const churchProposeApi = (userId: string, targetUserId: string, ringId: string, message: string) =>
  ecoPost<{ success: boolean; error?: string; message?: string; proposal?: ChurchProposal; weddings?: WeddingCeremonyRecord[]; progress?: GamerProgressClient }>(
    '/church/propose',
    { userId, targetUserId, ringId, message }
  );

export const churchRespondApi = (userId: string, proposalId: string, accept: boolean) =>
  ecoPost<{ success: boolean; error?: string; proposals?: ChurchProposal[]; weddings?: WeddingCeremonyRecord[]; progress?: GamerProgressClient }>(
    '/church/respond',
    { userId, proposalId, accept }
  );

export const churchBlessApi = (userId: string, weddingId: string, coins: number) =>
  ecoPost<{ success: boolean; error?: string; message?: string; weddings?: WeddingCeremonyRecord[]; progress?: GamerProgressClient }>(
    '/church/bless',
    { userId, weddingId, coins }
  );

export const churchDivorceApi = (userId: string) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient }>(
    '/church/divorce',
    { userId }
  );

export const claimInviteTierApi = (userId: string, tier: number) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient; rewardCoins?: number }>(
    '/invite/claim',
    { userId, tier }
  );

export const redeemInviteCodeApi = (userId: string, code: string) =>
  ecoPost<{ success: boolean; error?: string; message?: string; progress?: GamerProgressClient }>(
    '/invite/redeem',
    { userId, code }
  );

export const updatePrivacyApi = (userId: string, privacy: Partial<PrivacySettingsData>, languagePref?: string) =>
  ecoPost<{ success: boolean; error?: string; progress?: GamerProgressClient }>(
    '/privacy',
    { userId, privacy, languagePref }
  );

export const updateParentalApi = (
  userId: string,
  action: 'set_pin' | 'verify_disable' | 'update',
  opts?: { pin?: string; toggles?: Record<string, boolean> }
) =>
  ecoPost<{ success: boolean; error?: string; message?: string; progress?: GamerProgressClient }>(
    '/parental',
    { userId, action, ...(opts || {}) }
  );

export const submitFeedbackApi = (userId: string, category: FeedbackTicket['category'], subject: string, details: string) =>
  ecoPost<{ success: boolean; error?: string; ticket?: FeedbackTicket; feedbackTickets?: FeedbackTicket[] }>(
    '/feedback',
    { userId, category, subject, details }
  );

export const submitLyricsApi = (userId: string, songTitle: string, artist: string, moodTag: string, lyricsSnippet: string) =>
  ecoPost<{ success: boolean; error?: string; lyricsTags?: LyricsTagItem[] }>(
    '/lyrics',
    { userId, songTitle, artist, moodTag, lyricsSnippet }
  );

export const submitContributionApi = (
  userId: string,
  category: ContributionSubmissionRecord['category'],
  primaryText: string,
  secondaryText?: string
) =>
  ecoPost<{
    success: boolean;
    error?: string;
    message?: string;
    rewardCoins?: number;
    contributionsLog?: ContributionSubmissionRecord[];
    progress?: GamerProgressClient;
  }>('/contributions/submit', { userId, category, primaryText, secondaryText });

export async function fetchRoomEcoState(roomId: string): Promise<{ success: boolean; roomExt: RoomEcosystemState; roomEvents: RoomEventItem[] }> {
  const res = await fetch(`/api/ecosystem/room/${encodeURIComponent(roomId)}/state`, {
    credentials: 'include',
    headers: getAuthHeaders(false),
  });
  return res.json();
}

export const startRoomPkApi = (roomId: string, userId: string, mode: RoomPkSession['mode'], rule: RoomPkSession['rule'], durationMin = 3) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState }>(`/room/${encodeURIComponent(roomId)}/pk/start`, {
    userId,
    mode,
    rule,
    durationMin,
  });

export const voteRoomPkApi = (roomId: string, userId: string, team: 'A' | 'B') =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState }>(`/room/${encodeURIComponent(roomId)}/pk/vote`, {
    userId,
    team,
  });

export const createRedPacketApi = (
  roomId: string,
  userId: string,
  totalCoins: number,
  packetCount: number,
  type: 'normal' | 'code',
  codePhrase?: string
) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState; progress?: GamerProgressClient }>(
    `/room/${encodeURIComponent(roomId)}/red-packet/create`,
    { userId, totalCoins, packetCount, type, codePhrase }
  );

export const claimRedPacketApi = (roomId: string, userId: string, packetId: string, code?: string) =>
  ecoPost<{ success: boolean; error?: string; coinsWon?: number; roomExt?: RoomEcosystemState; progress?: GamerProgressClient }>(
    `/room/${encodeURIComponent(roomId)}/red-packet/claim`,
    { userId, packetId, code }
  );

export const orderRoomSongApi = (roomId: string, userId: string, songId: string) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState }>(`/room/${encodeURIComponent(roomId)}/songs/order`, {
    userId,
    songId,
  });

export const favoriteRoomSongApi = (roomId: string, userId: string, songId: string) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState }>(`/room/${encodeURIComponent(roomId)}/songs/favorite`, {
    userId,
    songId,
  });

export const createRoomEventApi = (roomId: string, userId: string, type: RoomEventItem['type'], title: string, description: string) =>
  ecoPost<{ success: boolean; error?: string; roomEvents?: RoomEventItem[] }>(`/room/${encodeURIComponent(roomId)}/events/create`, {
    userId,
    type,
    title,
    description,
  });

export const joinRoomEventApi = (roomId: string, userId: string, eventId: string) =>
  ecoPost<{ success: boolean; error?: string; roomEvents?: RoomEventItem[] }>(`/room/${encodeURIComponent(roomId)}/events/join`, {
    userId,
    eventId,
  });

export const buyRoomBingoApi = (roomId: string, userId: string, cardCount = 1) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState; progress?: GamerProgressClient }>(
    `/room/${encodeURIComponent(roomId)}/bingo/buy`,
    { userId, cardCount }
  );

export const callRoomBingoApi = (roomId: string) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState }>(`/room/${encodeURIComponent(roomId)}/bingo/call`, {});

export const markRoomBingoApi = (roomId: string, userId: string, cardId: number, numberVal: number) =>
  ecoPost<{ success: boolean; error?: string; wonNow?: boolean; roomExt?: RoomEcosystemState; progress?: GamerProgressClient }>(
    `/room/${encodeURIComponent(roomId)}/bingo/mark`,
    { userId, cardId, numberVal }
  );

export const useBingoPowerupApi = (roomId: string, userId: string, kind: 'threeMarks' | 'designatedMark' | 'freeze') =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState }>(
    `/room/${encodeURIComponent(roomId)}/bingo/powerup`,
    { userId, kind }
  );

export const roomBiddingActionApi = (roomId: string, userId: string, action: 'bid' | 'toggle_mode', coins = 50) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState; progress?: GamerProgressClient }>(
    `/room/${encodeURIComponent(roomId)}/bidding/action`,
    { userId, action, coins }
  );

export const updateRoomModeApi = (
  roomId: string,
  userId: string,
  payload: { roomMode?: RoomEcosystemState['roomMode']; roomTag?: string; upgradeAdvanced?: boolean }
) =>
  ecoPost<{ success: boolean; error?: string; roomExt?: RoomEcosystemState; progress?: GamerProgressClient }>(
    `/room/${encodeURIComponent(roomId)}/mode`,
    { userId, ...payload }
  );

export const spinRoomLotteryApi = (roomId: string, userId: string, kind: 'lottery' | 'lucky_number' | 'big_winner' = 'lottery') =>
  ecoPost<{ success: boolean; error?: string; message?: string; winCoins?: number; luckyNumber?: number; progress?: GamerProgressClient }>(
    `/room/${encodeURIComponent(roomId)}/lottery`,
    { userId, kind }
  );
