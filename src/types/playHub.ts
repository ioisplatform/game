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

export interface ReceivedGiftRecord {
  id: string;
  giftId: string;
  giftLabel: string;
  giftIcon: string;
  fromUserId: string;
  fromName: string;
  sentAt: string;
}

export interface MomentPostItem {
  id: string;
  userId: string;
  fullName: string;
  caption: string;
  imageUrl?: string;
  themeColor?: string;
  likes: number;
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
  rewards: WeeklyRewardTier[];
}

export interface GamerProgressClient {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  accountType?: 'free_gamer' | 'member';
  country?: string;
  xp: number;
  level: number;
  rankTitle: string;
  coins: number;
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
  claimedTasks?: string[];
  taskProgress?: {
    date: string;
    gamesPlayedToday: number;
    winsToday: number;
    giftsSentToday: number;
    voiceSeatedToday: boolean;
  };
  updatedAt?: string;
}

export interface DailyTaskItem {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  completed: boolean;
  claimed: boolean;
  progressLabel: string;
}

export interface LeaderboardEntryClient {
  rank: number;
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  country?: string;
  xp: number;
  level: number;
  rankTitle: string;
  wins: number;
  accountType?: 'free_gamer' | 'member';
  avatarPreset?: AvatarPreset;
  bio?: string;
  partnerName?: string;
  partnerDays?: number;
  giftsCount?: number;
  giftsSummary?: Array<{ giftId: string; giftLabel: string; giftIcon: string; count: number }>;
  moments?: MomentPostItem[];
  badges?: string[];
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
