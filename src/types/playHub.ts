export type RoomThemeId =
  | 'starry_castle'
  | 'neon_heart'
  | 'royal_celebration'
  | 'cinema_watch'
  | 'kbc_studio';

export type PartyGameId =
  | 'kbc_crorepati'
  | 'draw_guess'
  | 'whos_spy'
  | 'space_werewolf'
  | 'mic_grab'
  | 'ludo_dice'
  | 'gobang'
  | 'bomb_cats'
  | 'oh_my_card'
  | 'tile_connect'
  | 'tic_tac_toe'
  | 'quiz_battle'
  | 'color_arena'
  | 'reflex_math';

export interface AvatarPreset {
  style: 'classic' | 'cool' | 'queen' | 'cyber' | 'detective' | 'star';
  hairColor: string;
  shirtColor: string;
  accessory: 'none' | 'glasses' | 'crown' | 'headphones' | 'hat';
  bg: string;
}

export type RelationshipTag =
  | 'Bestie'
  | 'Crush'
  | 'Partner'
  | 'Royal Duo'
  | 'Squad Mate'
  | 'Sibling';

export interface RelationshipRecord {
  targetUserId: string;
  targetName: string;
  targetPhotoUrl?: string;
  tag: RelationshipTag;
  charmScore?: number;
  createdAt?: string;
  since?: string;
}

export interface BffInviteRecord {
  id: string;
  fromUserId: string;
  fromName: string;
  fromPhotoUrl?: string;
  toUserId: string;
  toName: string;
  toPhotoUrl?: string;
  tag: RelationshipTag;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface StarterMissionItem {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  rewardCharms: number;
  completed: boolean;
  claimed: boolean;
  progressLabel: string;
  icon: string;
  actionType: 'checkin' | 'profile' | 'play' | 'bff' | 'gift';
}

export interface QuickJoinRoomSummary {
  roomId: string;
  name: string;
  activeGame: PartyGameId | 'party_club';
  participantsCount: number;
  hostName: string;
  category?: string;
}

export interface ReceivedGiftRecord {
  id: string;
  giftId: string;
  giftLabel: string;
  giftIcon: string;
  fromUserId: string;
  fromName: string;
  costCoins?: number;
  charmsDelta?: number;
  sentAt: string;
}

export interface SentGiftRecord {
  id: string;
  giftId: string;
  giftLabel: string;
  giftIcon: string;
  toUserId: string;
  toName: string;
  costCoins: number;
  charmsAwarded: number;
  sentAt: string;
}

export interface CompanionVoiceEvent {
  roomId: string;
  userId: string;
  fullName: string;
  text: string;
  voicePreset: 'Zephyr' | 'Kore' | 'Puck';
}

export interface MomentCommentItem {
  id: string;
  userId: string;
  fullName: string;
  photoUrl?: string;
  text: string;
  createdAt: string;
}

export interface MomentPostItem {
  id: string;
  userId: string;
  fullName: string;
  caption: string;
  imageUrl?: string;
  themeColor?: string;
  likes: number;
  likedBy?: string[];
  comments?: MomentCommentItem[];
  createdAt: string;
}

export interface WeeklyRewardTier {
  day: number;
  coins: number;
  label: string;
  isMystery?: boolean;
}

export interface WeeklyRewardsStatus {
  today: string;
  claimedToday: boolean;
  canClaimToday: boolean;
  shouldAutoPopupToday: boolean;
  activeDay: number;
  coins: number;
  lastWeeklyClaimDate?: string;
  weeklyStreakDay?: number;
  lastMysteryCoins?: number;
  nextResetAt?: string;
  lockedUntilNextDay?: boolean;
  rewards: WeeklyRewardTier[];
}

export interface GamerProgressClient {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  accountType?: 'free_gamer' | 'member';
  country?: string;
  birthday?: string;
  signature?: string;
  priceTagFlowers?: number;
  friendRequiresGift?: boolean;
  activeTitle?: string;
  profileStyle?: 'avatar_only' | 'show_second' | 'show_first';
  luckyId?: string;
  ownedLuckyIds?: string[];
  claimedEvents?: string[];
  firstRechargeClaimed?: boolean;
  vipMonthlyExpiry?: string;
  guardUserId?: string;
  guardName?: string;
  guardPhotoUrl?: string;
  onboardingDone?: boolean;
  xp: number;
  level: number;
  rankTitle: string;
  coins: number;
  silverCoins?: number;
  diamondCoins?: number;
  tokens?: number;
  charms?: number;
  wins: number;
  gamesPlayed: number;
  voiceMinutes: number;
  streakDays: number;
  lastCheckInDate?: string;
  lastSpinDate?: string;
  weeklyStreakDay?: number;
  lastWeeklyClaimDate?: string;
  weeklyPopupSeenDate?: string;
  lastMysteryCoins?: number;
  recentlyPlayed?: string[];
  moments?: MomentPostItem[];
  badges: string[];
  bio?: string;
  avatarPreset?: AvatarPreset;
  partnerName?: string;
  partnerId?: string;
  partnerDays?: number;
  giftsReceived?: ReceivedGiftRecord[];
  giftsSent?: SentGiftRecord[];
  relationships?: Record<string, RelationshipRecord>;
  pendingBffInvites?: BffInviteRecord[];
  starterMissionsClaimed?: string[];
  gender?: 'female' | 'male';
  ageGroup?: string;
  voicePreset?: 'Zephyr' | 'Kore' | 'Puck';
  isCompanion?: boolean;
  claimedTasks?: string[];
  taskProgress?: {
    date: string;
    gamesPlayedToday: number;
    winsToday: number;
    giftsSentToday: number;
    voiceSeatedToday: boolean;
    messagesSentToday?: number;
    claimedMilestones?: string[];
  };
  familyCoins?: number;
  vipLevel?: number;
  vipExpiry?: string;
  lastVipDailyClaimDate?: string;
  vipDailyDaysClaimed?: number;
  ownedItems?: string[];
  equippedFrameId?: string;
  equippedBubbleId?: string;
  equippedMountId?: string;
  equippedRoomBgId?: string;
  equippedEntranceId?: string;
  equippedSeatFxId?: string;
  equippedProfileFxId?: string;
  equippedMomentsCardId?: string;
  equippedRingId?: string;
  ownedTitles?: string[];
  unlockedBadges?: Array<{ badgeId: string; obtainedAt: string; tier?: string }>;
  badgePoints?: number;
  familyId?: string;
  familyRole?: 'leader' | 'deputy' | 'admin' | 'member';
  growthClaimedIds?: string[];
  familyMissionsClaimedIds?: string[];
  dailyActiveness?: number;
  claimedActivenessChests?: number[];
  giftWallProgress?: Record<string, { count: number; stars: number }>;
  giftWallStars?: number;
  giftWallTitlesUnlocked?: string[];
  coupleSpace?: CoupleSpaceRecord | null;
  privacySettings?: PrivacySettingsData;
  parentalControl?: ParentalControlState;
  languagePref?: string;
  referralCount?: number;
  claimedReferralTiers?: number[];
  redeemedInviteCode?: string;
  updatedAt?: string;
}

export type MissionActionType = 'checkin' | 'games' | 'win' | 'voice' | 'gift' | 'chat';

export interface DailyTaskItem {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  rewardActiveness?: number;
  completed: boolean;
  claimed: boolean;
  progressLabel: string;
  currentValue?: number;
  targetValue?: number;
  actionType?: MissionActionType;
  icon?: string;
}

export interface DailyMissionMilestone {
  id: string;
  title: string;
  tierLabel: string;
  requiredCount: number;
  bonusCoins: number;
  bonusXp: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface LeaderboardEntryClient {
  rank: number;
  userId: string;
  luckyId?: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  country?: string;
  signature?: string;
  activeTitle?: string;
  priceTagFlowers?: number;
  friendRequiresGift?: boolean;
  profileStyle?: 'avatar_only' | 'show_second' | 'show_first';
  xp: number;
  level: number;
  rankTitle: string;
  wins: number;
  charms?: number;
  tokens?: number;
  accountType?: 'free_gamer' | 'member';
  avatarPreset?: AvatarPreset;
  bio?: string;
  partnerName?: string;
  partnerDays?: number;
  giftsCount?: number;
  giftsSummary?: Array<{ giftId: string; giftLabel: string; giftIcon: string; count: number }>;
  moments?: MomentPostItem[];
  badges?: string[];
  gender?: 'female' | 'male';
  ageGroup?: string;
  voicePreset?: 'Zephyr' | 'Kore' | 'Puck';
  isCompanion?: boolean;
  online?: boolean;
}

export interface RoomSeatClient {
  seatIndex: number;
  userId: string | null;
  fullName?: string;
  username?: string;
  photoUrl?: string;
  avatarPreset?: AvatarPreset;
  muted: boolean;
  speaking: boolean;
  audioLevel?: number;
  lastSpokeAt?: number;
  isHost?: boolean;
  locked?: boolean;
  isCompanion?: boolean;
  voicePreset?: 'Zephyr' | 'Kore' | 'Puck';
  gender?: 'female' | 'male';
}

export interface RoomParticipantClient {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  avatarPreset?: AvatarPreset;
  level: number;
  rankTitle: string;
  accountType?: 'free_gamer' | 'member';
  isCompanion?: boolean;
  voicePreset?: 'Zephyr' | 'Kore' | 'Puck';
  gender?: 'female' | 'male';
}

export interface PartyChatMessage {
  id: string;
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  level: number;
  text: string;
  type: 'chat' | 'system' | 'gift';
  giftIcon?: string;
  giftLabel?: string;
  giftId?: string;
  createdAt: string;
}

export interface DrawStroke {
  color: string;
  width: number;
  points: number[]; // flat normalized [x0,y0, x1,y1...] in 0..1000 space
}

export interface PartyRoomSummaryClient {
  roomId: string;
  name: string;
  topic: string;
  category: 'voice_party' | 'board_games' | 'quiz_club' | 'entertainment';
  theme: RoomThemeId;
  hostName: string;
  hostUserId: string;
  isOfficial: boolean;
  isPrivate: boolean;
  activePlayers: number;
  activeSpeakers: number;
  maxSeats: number;
  activeGame: PartyGameId | null;
}

export interface CardItem {
  id: string;
  color: 'red' | 'blue' | 'emerald' | 'amber';
  value: string; // '1'-'9' | 'SKIP' | '+2'
}

export interface RoomLiveEffect {
  id: string;
  userId: string;
  fullName: string;
  effectType: 'hearts' | 'confetti' | 'fire' | 'clap' | 'star' | 'disco';
  emoji: string;
  label: string;
  seatIndex?: number;
  targetUserId?: string;
  createdAt: string;
}

export interface PartyRoomDetailClient extends PartyRoomSummaryClient {
  inviteCode?: string;
  seats: RoomSeatClient[];
  participants: RoomParticipantClient[];
  messages: PartyChatMessage[];
  mediaState: {
    mode?: 'music' | 'youtube';
    title: string;
    trackId: string;
    youtubeId?: string;
    playing: boolean;
    positionSec?: number;
    playbackSeq?: number;
    updatedBy: string;
    updatedAt: number;
  };
  gameState: {
    activeGame: PartyGameId | null;
    status: 'idle' | 'waiting' | 'playing' | 'finished';
    round: number;
    winnerUserId?: string | null;
    winnerName?: string | null;
    summaryText?: string;
    ttt?: {
      players: { X: RoomParticipantClient | null; O: RoomParticipantClient | null };
      board: Array<'X' | 'O' | null>;
      turn: 'X' | 'O';
      winningLine?: number[];
    };
    dice?: {
      players: Array<{
        userId: string;
        fullName: string;
        color: string;
        position: number;
        lastRoll: number | null;
        isBot?: boolean;
      }>;
      turnIndex: number;
      target: number;
      lastEvent: string;
    };
    quiz?: {
      questionIndex: number;
      totalQuestions: number;
      questionId: string;
      question: string;
      options: string[];
      roundEndsAt: number;
      scores: Array<{ userId: string; fullName: string; score: number }>;
      answeredThisRound: string[];
      revealCorrectIndex?: number | null;
    };
    colorArena?: {
      roundId: number;
      endsAt: number;
      bets: Array<{
        userId: string;
        fullName: string;
        choice: string;
        amount: number;
      }>;
      lastResult?: {
        color: 'red' | 'emerald' | 'gold';
        number: number;
        totalPayoutCoins: number;
        roundId: number;
      };
    };
    drawGuess?: {
      drawerUserId: string;
      drawerName: string;
      wordHint: string;
      wordLength: number;
      roundEndsAt: number;
      strokes: DrawStroke[];
      guessedUserIds: string[];
      revealedWord?: string;
      scores: Array<{ userId: string; fullName: string; score: number }>;
    };
    whosSpy?: {
      phase: 'waiting' | 'clues' | 'voting' | 'result';
      round: number;
      players: Array<{
        userId: string;
        fullName: string;
        seatNo: number;
        alive: boolean;
        isBot?: boolean;
        clue?: string;
        votes: number;
        roleReveal?: 'spy' | 'civilian';
      }>;
      turnIndex: number;
      turnEndsAt: number;
      civilianWordReveal?: string;
      spyWordReveal?: string;
      votedBy: string[];
    };
    spaceWerewolf?: {
      phase: 'waiting' | 'night' | 'discussion' | 'voting' | 'result';
      round: number;
      players: Array<{
        seatNo: number;
        userId: string;
        fullName: string;
        alive: boolean;
        isBot?: boolean;
        votes: number;
        roleReveal?: 'killer' | 'detective' | 'crewmate';
        avatarPreset?: AvatarPreset;
      }>;
      lastNightEvent: string;
      inspectedHint?: string;
      votedBy: string[];
      endsAt: number;
    };
    micGrab?: {
      singerUserId: string | null;
      singerName: string | null;
      songTitle: string;
      lyrics: string[];
      activeLineIndex: number;
      hpScore: number;
      cheersCount: number;
      queue: Array<{ userId: string; fullName: string }>;
    };
    gobang?: {
      size: number; // 11
      players: { B: RoomParticipantClient | null; W: RoomParticipantClient | null };
      board: Array<'B' | 'W' | null>;
      turn: 'B' | 'W';
      winningCells?: number[];
      lastMove?: number | null;
    };
    bombCats?: {
      players: Array<{
        userId: string;
        fullName: string;
        alive: boolean;
        shields: number;
        isBot?: boolean;
      }>;
      holderIndex: number;
      fusePercent: number;
      roundEvent: string;
    };
    ohMyCard?: {
      players: Array<{
        userId: string;
        fullName: string;
        hand: CardItem[];
        isBot?: boolean;
      }>;
      turnIndex: number;
      direction: 1 | -1;
      topCard: CardItem;
      lastAction: string;
    };
    tileConnect?: {
      tiles: Array<{
        id: number;
        emoji: string;
        matched: boolean;
        matchedBy?: string;
        matchedByName?: string;
      }>;
      selectedByUser: Record<string, number[]>;
      scores: Array<{
        userId: string;
        fullName: string;
        pairs: number;
        score: number;
        moves: number;
      }>;
      lastEvent: string;
    };
    reflexMath?: {
      endsAt: number;
      questionsByUser: Record<
        string,
        {
          questionId: string;
          prompt: string;
          options: number[];
        }
      >;
      scores: Array<{
        userId: string;
        fullName: string;
        score: number;
        correct: number;
        total: number;
        isBot?: boolean;
      }>;
      lastEvent: string;
    };
    kbc?: {
      playerUserId: string;
      playerName: string;
      currentStep: number;
      prizeLadder: Array<{
        step: number;
        amountLabel: string;
        coinsReward: number;
        isSafeHaven: boolean;
      }>;
      guaranteedLabel: string;
      guaranteedCoins: number;
      currentWonLabel: string;
      currentWonCoins: number;
      questionId: string;
      category: string;
      difficulty: 'easy' | 'medium' | 'hard' | 'jackpot';
      questionSource?: 'live_gemini_gk' | 'live_opentdb_api' | 'curated_gk';
      question: string;
      options: string[];
      phase: 'playing' | 'locked' | 'revealed_correct' | 'won_crorepati' | 'lost' | 'quit';
      lockedIndex: number | null;
      revealCorrectIndex: number | null;
      eliminatedIndices: number[];
      audiencePoll: number[] | null;
      audienceVotesCount: number;
      audienceVotedUsers: string[];
      expertHint: string | null;
      lifelines: {
        fiftyFifty: boolean;
        audiencePoll: boolean;
        phoneFriend: boolean;
        flipQuestion: boolean;
      };
      timerEndsAt: number | null;
      lastEvent: string;
      hostDialogue?: string;
      instantCoinsEarned?: number;
    };
  };
}

export interface PartyGiftMeta {
  label: string;
  icon: string;
  costCoins: number;
  receiverXp: number;
  receiverCoins: number;
  category?: 'ring' | 'crown' | 'fx' | 'flower';
}

export type ShopCategoryTab =
  | 'relationship'
  | 'decorations'
  | 'voice_room'
  | 'items'
  | 'games'
  | 'family';

export type EquipSlotType =
  | 'frame'
  | 'bubble'
  | 'mount'
  | 'room_bg'
  | 'entrance'
  | 'seat_fx'
  | 'profile_fx'
  | 'moments_card'
  | 'ring';

export interface ShopItemCatalogEntry {
  id: string;
  name: string;
  category: ShopCategoryTab;
  subCategory: string;
  currency: 'coins' | 'silver_coins' | 'diamond_coins' | 'family_coins';
  price: number;
  durationDays?: number;
  icon: string;
  gradient: string;
  rarity: 'A' | 'A+' | 'S' | 'S+' | 'SS' | 'SSS';
  description: string;
  equipSlot?: EquipSlotType;
  badgePts?: number;
  rewardCoins?: number;
}

export interface VipTierMeta {
  level: number;
  name: string;
  priceCoins: number;
  priceDiamondCoins?: number;
  monthlyDays: number;
  dailyBonusCoins: number;
  accentGradient: string;
  perks: string[];
}

export interface TitleCatalogItem {
  id: string;
  label: string;
  category: 'event' | 'customization' | 'voice_room';
  gradient: string;
  icon: string;
  awardedCount: number;
  requirement: string;
}

export interface BadgeCatalogItem {
  id: string;
  name: string;
  icon: string;
  category: 'achievement' | 'growth' | 'game' | 'event' | 'gift';
  rarity: 'A' | 'A+' | 'S' | 'S+' | 'SS' | 'SSS';
  points: number;
  hint: string;
  gradient: string;
}

export interface GiftWallGiftItem {
  id: string;
  label: string;
  icon: string;
  costCoins: number;
  category: 'lottery' | 'blessing' | 'event' | 'gallery' | 'endorse' | 'family' | 'special' | 'vip';
  vipRequired?: number;
  starsMax: number;
}

export interface GrowthMissionItem {
  id: string;
  title: string;
  description: string;
  requirementType:
    | 'gamesPlayed'
    | 'wins'
    | 'voiceMinutes'
    | 'bondsCount'
    | 'giftsSentCount'
    | 'giftsReceivedCount'
    | 'charms'
    | 'momentsCount'
    | 'likesReceived'
    | 'protectionPts'
    | 'ringBought'
    | 'married'
    | 'level'
    | 'familyJoined'
    | 'coins';
  targetValue: number;
  rewardCoins: number;
  rewardXp: number;
  rewardFamilyCoins?: number;
  rewardFund?: number;
  rewardHeart?: number;
  icon: string;
}

export interface FamilyMissionItem {
  id: string;
  title: string;
  description: string;
  targetValue: number;
  rewardFamilyCoins: number;
  rewardActiveness: number;
  rewardFund: number;
  icon: string;
}

export interface InviteTierReward {
  tier: number;
  requiredInvites: number;
  rewardCoins: number;
  rewardLabel: string;
  icon: string;
}

export interface FamilyMemberEntry {
  userId: string;
  fullName: string;
  photoUrl?: string;
  level: number;
  role: 'leader' | 'deputy' | 'admin' | 'member';
  contribution: number;
  joinedAt: string;
}

export interface FamilyRecord {
  id: string;
  name: string;
  emblem: string;
  tagline: string;
  introduction: string;
  minLevelReq: number;
  coverGradient: string;
  leaderUserId: string;
  leaderName: string;
  level: number;
  activeness: number;
  weeklyActiveness: number;
  fundCoins: number;
  todayActiveness: number;
  claimedChests: number[];
  members: FamilyMemberEntry[];
  createdAt: string;
}

export interface FamilyGachaResult {
  id: string;
  label: string;
  icon: string;
  type: 'coins' | 'family_coins' | 'item' | 'title' | 'frame';
  amount?: number;
  itemId?: string;
  frameId?: string;
  durationDays?: number;
  rarity: string;
}

export interface UnlockedFrameDrop {
  frameId: string;
  name: string;
  durationDays: number;
  source: 'gacha' | 'chest';
}

export interface ChurchProposal {
  id: string;
  fromUserId: string;
  fromName: string;
  fromPhotoUrl?: string;
  toUserId: string;
  toName: string;
  toPhotoUrl?: string;
  ringId: string;
  ringName: string;
  ringIcon: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string;
}

export interface WeddingCeremonyRecord {
  id: string;
  partnerAId: string;
  partnerAName: string;
  partnerAPhotoUrl?: string;
  partnerBId: string;
  partnerBName: string;
  partnerBPhotoUrl?: string;
  ringId: string;
  ringName: string;
  ringIcon: string;
  themeTitle: string;
  popularity: number;
  blessingCount: number;
  scheduledFor: string;
  createdAt: string;
}

export interface CoupleSpaceRecord {
  partnerUserId: string;
  partnerName: string;
  partnerPhotoUrl?: string;
  ringId: string;
  ringName?: string;
  ringIcon?: string;
  marriedAt: string;
  lovePoints: number;
  blessingPoints: number;
  weddingPopularity: number;
  recentGifts?: Array<{
    id: string;
    fromName: string;
    giftLabel: string;
    giftIcon: string;
    popularity: number;
    sentAt: string;
  }>;
}

export interface PrivacySettingsData {
  showOnlineStatus: boolean;
  showStats: boolean;
  showVoiceRoomStatus: boolean;
  showLocation: boolean;
  doNotRecommend: boolean;
  disablePostSharing: boolean;
  requireGroupApproval: boolean;
  vipIncognitoVisit: boolean;
  vipHideRecentGifts: boolean;
  vipHideGuardianBoard: boolean;
  blockedUserIds: string[];
}

export interface ParentalControlState {
  enabled: boolean;
  hasPin?: boolean;
  restrictRooms: boolean;
  restrictMoments: boolean;
  restrictChurch: boolean;
  restrictFamily: boolean;
  restrict18Plus: boolean;
}

export interface FeedbackTicket {
  id: string;
  userId: string;
  fullName: string;
  category:
    | 'Account Ban Appeal'
    | 'Login'
    | 'Report'
    | 'Recharge'
    | 'BUG'
    | 'Event'
    | 'Product Function'
    | 'Suggestion';
  subject: string;
  details: string;
  status: 'Submitted' | 'Under Review' | 'Resolved';
  createdAt: string;
}

export interface HelpFaqArticle {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface LyricsTagItem {
  id: string;
  userId: string;
  fullName: string;
  songTitle: string;
  artist: string;
  moodTag: string;
  lyricsSnippet: string;
  likes: number;
  createdAt: string;
}

export interface RoomPkParticipant {
  userId: string;
  fullName: string;
  photoUrl?: string;
  team: 'A' | 'B';
  giftScore: number;
  voteScore: number;
}

export interface RoomPkSession {
  id: string;
  roomId: string;
  mode: '1v1' | 'multiplayer' | 'fun_clash';
  rule: 'gifts' | 'votes';
  title: string;
  status: 'active' | 'finished';
  endsAt: number;
  teamAScore: number;
  teamBScore: number;
  participants: RoomPkParticipant[];
  votedBy: string[];
  winnerTeam?: 'A' | 'B' | 'draw';
}

export interface RoomRedPacket {
  id: string;
  roomId: string;
  type: 'normal' | 'code';
  codePhrase?: string;
  senderUserId: string;
  senderName: string;
  senderPhotoUrl?: string;
  coverLabel: string;
  totalCoins: number;
  remainingCoins: number;
  packetCount: number;
  claimedBy: Array<{ userId: string; name: string; coins: number; claimedAt: string }>;
  expiresAt: number;
  createdAt: string;
}

export interface SongQueueItem {
  id: string;
  title: string;
  artist: string;
  durationLabel: string;
  bpm: number;
  youtubeId?: string;
  favoritedBy: string[];
  orderedBy?: string;
  orderedByName?: string;
  orderedAt?: string;
}

export interface RoomEventItem {
  id: string;
  roomId: string;
  roomName: string;
  type: 'upgrade' | 'pk' | 'birthday' | 'singing';
  title: string;
  description: string;
  hostUserId: string;
  hostName: string;
  hostPhotoUrl?: string;
  scheduledAt: string;
  joinedUserIds: string[];
  popularity: number;
}

export interface RoomBingoCard {
  cardId: number;
  grid: number[]; // 25 numbers, index 12 is 0 (FREE star)
  marked: number[];
}

export interface RoomBingoState {
  status: 'idle' | 'playing' | 'finished';
  calledNumbers: number[];
  currentNumber: number | null;
  cardsByUser: Record<string, RoomBingoCard[]>;
  winners: Array<{ userId: string; fullName: string; prizeCoins: number }>;
  powerupsByUser: Record<string, { threeMarks: number; designatedMark: number; freeze: number }>;
  frozenUntil?: number;
  nextCallAt: number;
}

export interface RoomBiddingState {
  mode: 'bidding' | 'relationship_advancement';
  hostUserId: string;
  hostName: string;
  hostPhotoUrl?: string;
  partnerUserId?: string;
  partnerName?: string;
  partnerPhotoUrl?: string;
  intimacyPoints: number;
  chestMilestones: number[];
  claimedMilestones: number[];
  podiumBidders: Array<{ userId: string; fullName: string; photoUrl?: string; bidCoins: number }>;
}

export interface RoomContributionEntry {
  userId: string;
  fullName: string;
  photoUrl?: string;
  level: number;
  dailyCoins: number;
  weeklyCoins: number;
  totalCoins: number;
  role: 'host' | 'admin' | 'member';
}

export interface ContributionSubmissionRecord {
  id: string;
  userId: string;
  fullName: string;
  category: 'whos_spy' | 'draw_guess' | 'upload_song' | 'mic_grab';
  primaryText: string;
  secondaryText?: string;
  rewardCoins: number;
  createdAt: string;
}

export interface RoomEcosystemState {
  roomId: string;
  roomLevel: number;
  roomExp: number;
  roomMode?: 'Normal' | 'Acquaint' | 'Auction' | 'Video' | 'Games';
  roomTag?: string;
  isAdvanced?: boolean;
  pkSession: RoomPkSession | null;
  redPackets: RoomRedPacket[];
  songQueue: SongQueueItem[];
  orderedSongs: SongQueueItem[];
  bingo: RoomBingoState;
  bidding: RoomBiddingState;
  contributions: RoomContributionEntry[];
}

export type CoinTierType = 'silver' | 'gold' | 'diamond';
export type AdminGrantCoinType = 'silver' | 'gold' | 'diamond' | 'family';

export interface CoinBuyOrder {
  id: string;
  userId: string;
  userName: string;
  packId?: string;
  packLabel: string;
  coinTier: CoinTierType;
  coinsAmount: number;
  bonusCoins: number;
  inrAmount: number;
  utr: string;
  upiReceiverId: string;
  upiReceiverName: string;
  screenshotUrl?: string;
  userNote?: string;
  status: 'pending_verification' | 'verified' | 'rejected';
  adminNote?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface CoinSellOrder {
  id: string;
  userId: string;
  userName: string;
  coinTier: CoinTierType;
  coinsAmount: number;
  inrPayout: number;
  userUpiId: string;
  accountHolderName?: string;
  status: 'pending_payout' | 'paid' | 'rejected';
  payoutUtr?: string;
  adminNote?: string;
  processedAt?: string;
  createdAt: string;
}

export interface CoinTransferLog {
  id: string;
  userId: string;
  userName: string;
  coinType: AdminGrantCoinType;
  action:
    | 'buy_verified'
    | 'sell_escrow'
    | 'sell_refund'
    | 'sell_paid'
    | 'admin_credit'
    | 'admin_deduct'
    | 'scheduled_credit'
    | 'silver_to_family'
    | 'silver_giftcard_buy'
    | 'giftcard_redeem'
    | 'diamond_to_gold';
  amountDelta: number;
  balanceAfter?: number;
  referenceId?: string;
  note: string;
  actor: string;
  createdAt: string;
}

export interface ScheduledCoinGrant {
  id: string;
  userId: string;
  userName: string;
  coinType: AdminGrantCoinType;
  amount: number;
  scheduledFor: string;
  note: string;
  status: 'scheduled' | 'executed' | 'cancelled';
  createdBy: string;
  executedAt?: string;
  createdAt: string;
}

export interface IoisGiftCardRecord {
  id: string;
  code: string;
  packId: string;
  title: string;
  costSilverCoins: number;
  rewardGoldCoins: number;
  rewardFamilyCoins: number;
  buyerUserId: string;
  buyerName: string;
  redeemedByUserId?: string;
  redeemedByName?: string;
  redeemedAt?: string;
  status: 'active' | 'redeemed';
  createdAt: string;
}

export interface UserCoinWalletSummary {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  coins: number;
  silverCoins: number;
  diamondCoins: number;
  familyCoins: number;
  vipLevel?: number;
  updatedAt?: string;
}

export interface AdminCoinsOverviewResponse {
  success: boolean;
  error?: string;
  officialUpi: { upiId: string; payeeName: string };
  buyOrders: CoinBuyOrder[];
  sellOrders: CoinSellOrder[];
  scheduledGrants: ScheduledCoinGrant[];
  ledger: CoinTransferLog[];
  giftCards: IoisGiftCardRecord[];
  userWallets: UserCoinWalletSummary[];
  stats: {
    pendingBuyCount: number;
    pendingBuyInr: number;
    pendingSellCount: number;
    pendingSellInr: number;
    scheduledCount: number;
    verifiedInrTotal: number;
    circulatingGold: number;
    circulatingSilver: number;
    circulatingDiamond: number;
    circulatingFamily: number;
  };
}


