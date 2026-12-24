import http from "http";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Express, Request, Response } from "express";
import { WebSocketServer, WebSocket } from "ws";
import {
  refreshLiveTriviaCache,
  getCachedLiveTrivia,
  refreshLiveDrawWordsCache,
  getCachedLiveDrawWords,
  fetchLiveExternalBrowserGames,
  getExternalGamesCacheCount,
  registerLiveKbcGenerator,
  warmAllLiveKbcPools,
  popLiveKbcQuestionFromPool,
  refillLiveKbcTierPool,
  LiveKbcGeminiBatchGenerator,
  KbcQuestionSource,
} from "./liveExternalGameApi";
import {
  KBC_PRIZE_LADDER,
  KBC_QUESTION_BANK,
  KbcQuestionItem,
  getTierForKbcStep,
} from "./kbcQuestionBank";
import {
  LIVE_COMPANION_PROFILES,
  LiveCompanionSeed,
} from "./liveCompanionProfiles";

export type RoomThemeId =
  | "starry_castle"
  | "neon_heart"
  | "royal_celebration"
  | "cinema_watch"
  | "kbc_studio";

export interface AvatarPreset {
  style: "classic" | "cool" | "queen" | "cyber" | "detective" | "star";
  hairColor: string;
  shirtColor: string;
  accessory: "none" | "glasses" | "crown" | "headphones" | "hat";
  bg: string;
}

export type RelationshipTag =
  | "Bestie"
  | "Crush"
  | "Partner"
  | "Royal Duo"
  | "Squad Mate"
  | "Sibling";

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
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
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

export interface MomentCommentData {
  id: string;
  userId: string;
  fullName: string;
  photoUrl?: string;
  text: string;
  createdAt: string;
}

export interface MomentPostData {
  id: string;
  userId: string;
  fullName: string;
  caption: string;
  imageUrl?: string;
  themeColor?: string;
  likes: number;
  likedBy?: string[];
  comments?: MomentCommentData[];
  createdAt: string;
}

export interface GamerProgressData {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  accountType?: "free_gamer" | "member";
  country?: string;
  xp: number;
  level: number;
  rankTitle: string;
  coins: number;
  silverCoins?: number;
  diamondCoins?: number;
  familyCoins?: number;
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
  moments?: MomentPostData[];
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
  gender?: "female" | "male";
  ageGroup?: string;
  voicePreset?: "Zephyr" | "Kore" | "Puck";
  isCompanion?: boolean;
  birthday?: string;
  signature?: string;
  priceTagFlowers?: number;
  friendRequiresGift?: boolean;
  activeTitle?: string;
  profileStyle?: "avatar_only" | "show_second" | "show_first";
  luckyId?: string;
  ownedLuckyIds?: string[];
  claimedEvents?: string[];
  firstRechargeClaimed?: boolean;
  vipMonthlyExpiry?: string;
  guardUserId?: string;
  guardName?: string;
  guardPhotoUrl?: string;
  onboardingDone?: boolean;
  claimedTasks?: string[];
  dailyActiveness?: number;
  claimedActivenessChests?: number[];
  taskProgress?: {
    date: string;
    gamesPlayedToday: number;
    winsToday: number;
    giftsSentToday: number;
    voiceSeatedToday: boolean;
    messagesSentToday?: number;
    claimedMilestones?: string[];
  };
  updatedAt: string;
}

export interface RoomSeat {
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
  voicePreset?: "Zephyr" | "Kore" | "Puck";
  gender?: "female" | "male";
}

export interface RoomParticipant {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  avatarPreset?: AvatarPreset;
  level: number;
  rankTitle: string;
  accountType?: "free_gamer" | "member";
  isCompanion?: boolean;
  voicePreset?: "Zephyr" | "Kore" | "Puck";
  gender?: "female" | "male";
}

export interface PartyChatItem {
  id: string;
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  level: number;
  text: string;
  type: "chat" | "system" | "gift";
  giftIcon?: string;
  giftLabel?: string;
  giftId?: string;
  createdAt: string;
}

export interface DrawStroke {
  color: string;
  width: number;
  points: number[];
}

export interface CardItem {
  id: string;
  color: "red" | "blue" | "emerald" | "amber";
  value: string;
}

export type PartyGameType =
  | "kbc_crorepati"
  | "draw_guess"
  | "whos_spy"
  | "space_werewolf"
  | "mic_grab"
  | "ludo_dice"
  | "gobang"
  | "bomb_cats"
  | "oh_my_card"
  | "tic_tac_toe"
  | "quiz_battle"
  | "color_arena"
  | "tile_connect"
  | "reflex_math";

interface SpyPlayerInternal {
  userId: string;
  fullName: string;
  seatNo: number;
  alive: boolean;
  isBot?: boolean;
  role: "spy" | "civilian";
  clue?: string;
  votes: number;
}

interface WerewolfPlayerInternal {
  seatNo: number;
  userId: string;
  fullName: string;
  alive: boolean;
  isBot?: boolean;
  role: "killer" | "detective" | "crewmate";
  votes: number;
  avatarPreset?: AvatarPreset;
}

interface PartyRoomState {
  roomId: string;
  name: string;
  topic: string;
  category: "voice_party" | "board_games" | "quiz_club" | "entertainment";
  theme: RoomThemeId;
  hostUserId: string;
  hostName: string;
  isOfficial: boolean;
  isPrivate: boolean;
  inviteCode?: string;
  maxSeats: number;
  seats: RoomSeat[];
  participants: Map<string, RoomParticipant>;
  messages: PartyChatItem[];
  mediaState: {
    mode?: "music" | "youtube";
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
    activeGame: PartyGameType | null;
    status: "idle" | "waiting" | "playing" | "finished";
    round: number;
    winnerUserId?: string | null;
    winnerName?: string | null;
    summaryText?: string;
    ttt?: {
      players: { X: RoomParticipant | null; O: RoomParticipant | null };
      board: Array<"X" | "O" | null>;
      turn: "X" | "O";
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
      correctIndex: number | null;
      roundEndsAt: number;
      scores: Record<string, { userId: string; fullName: string; score: number }>;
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
        color: "red" | "emerald" | "gold";
        number: number;
        totalPayoutCoins: number;
        roundId: number;
      };
    };
    drawGuess?: {
      drawerUserId: string;
      drawerName: string;
      secretWord: string;
      wordHint: string;
      wordLength: number;
      roundEndsAt: number;
      strokes: DrawStroke[];
      guessedUserIds: string[];
      revealedWord?: string;
      scores: Record<string, { userId: string; fullName: string; score: number }>;
    };
    whosSpy?: {
      phase: "waiting" | "clues" | "voting" | "result";
      round: number;
      civilianWord: string;
      spyWord: string;
      players: SpyPlayerInternal[];
      turnIndex: number;
      turnEndsAt: number;
      votedBy: string[];
    };
    spaceWerewolf?: {
      phase: "waiting" | "night" | "discussion" | "voting" | "result";
      round: number;
      players: WerewolfPlayerInternal[];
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
      size: number;
      players: { B: RoomParticipant | null; W: RoomParticipant | null };
      board: Array<"B" | "W" | null>;
      turn: "B" | "W";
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
      ticksLeft: number;
      maxTicks: number;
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
      tiles: Array<{ id: number; emoji: string; matched: boolean; matchedBy?: string }>;
      selectedByUser: Record<string, number | null>;
      scores: Record<string, { userId: string; fullName: string; pairs: number; moves: number; score: number }>;
      lastEvent: string;
      startedAt: number;
    };
    reflexMath?: {
      endsAt: number;
      startedAt: number;
      questionsByUser: Record<string, { questionId: string; prompt: string; options: number[]; correctAnswer: number }>;
      scores: Record<string, { userId: string; fullName: string; score: number; correct: number; total: number; isBot?: boolean }>;
      lastEvent: string;
    };
    kbc?: {
      playerUserId: string;
      playerName: string;
      currentStep: number;
      guaranteedLabel: string;
      guaranteedCoins: number;
      currentWonLabel: string;
      currentWonCoins: number;
      questionId: string;
      category: string;
      difficulty: "easy" | "medium" | "hard" | "jackpot";
      questionSource?: KbcQuestionSource;
      question: string;
      options: [string, string, string, string];
      correctIndex: 0 | 1 | 2 | 3;
      hint: string;
      usedQuestionIds: string[];
      phase: "playing" | "locked" | "revealed_correct" | "won_crorepati" | "lost" | "quit";
      lockedIndex: number | null;
      revealCorrectIndex: number | null;
      eliminatedIndices: number[];
      audiencePoll: number[] | null;
      audienceVotes: Record<string, number>;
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
      instantCoinsEarned: number;
      rewardsSettled?: boolean;
    };
  };
  quizTimer?: NodeJS.Timeout;
  colorTimer?: NodeJS.Timeout;
  auxTimer?: NodeJS.Timeout;
}

const DEFAULT_AVATAR_PRESETS: AvatarPreset[] = [
  { style: "cool", hairColor: "#1e293b", shirtColor: "#0284c7", accessory: "glasses", bg: "#dbeafe" },
  { style: "queen", hairColor: "#7c2d12", shirtColor: "#ec4899", accessory: "crown", bg: "#fce7f3" },
  { style: "cyber", hairColor: "#4f46e5", shirtColor: "#10b981", accessory: "headphones", bg: "#d1fae5" },
  { style: "detective", hairColor: "#334155", shirtColor: "#475569", accessory: "hat", bg: "#fef3c7" },
  { style: "star", hairColor: "#92400e", shirtColor: "#8b5cf6", accessory: "none", bg: "#ede9fe" },
];

const QUIZ_BANK = [
  { q: "भारत की राजधानी क्या है?", opts: ["मुंबई", "नई दिल्ली", "कोलकाता", "चेन्नई"], ans: 1 },
  { q: "ISRO का मुख्यालय किस शहर में स्थित है?", opts: ["हैदराबाद", "बेंगलुरु", "अहमदाबाद", "पुणे"], ans: 1 },
  { q: "संविधान दिवस भारत में कब मनाया जाता है?", opts: ["15 अगस्त", "26 जनवरी", "26 नवंबर", "2 अक्टूबर"], ans: 2 },
  { q: "सौर मंडल का सबसे बड़ा ग्रह कौन सा है?", opts: ["मंगल", "शनि", "बृहस्पति (Jupiter)", "शुक्र"], ans: 2 },
  { q: "1 Byte में कितने Bits होते हैं?", opts: ["4 Bits", "8 Bits", "16 Bits", "32 Bits"], ans: 1 },
  { q: "CPU का पूरा नाम क्या है?", opts: ["Central Process Unit", "Central Processing Unit", "Computer Power Unit", "Core Program Unit"], ans: 1 },
  { q: "गंगा नदी का उद्गम स्थल कौन सा है?", opts: ["यमुनोत्री", "गंगोत्री", "अमरकंटक", "मानसरोवर"], ans: 1 },
  { q: "जल का रासायनिक सूत्र क्या है?", opts: ["CO2", "H2O", "NaCl", "O2"], ans: 1 },
  { q: "बिहार की राजधानी कौन सी है?", opts: ["गया", "भागलपुर", "पटना", "मुजफ्फरपुर"], ans: 2 },
  { q: "कंप्यूटर का जनक किसे कहा जाता है?", opts: ["एलन ट्यूरिंग", "चार्ल्स बैबेज", "बिल गेट्स", "स्टीव जॉब्स"], ans: 1 },
  { q: "यदि 12 × 8 = ?", opts: ["84", "92", "96", "108"], ans: 2 },
  { q: "चंद्रयान-3 चंद्रमा के किस ध्रुव पर उतरा था?", opts: ["उत्तरी ध्रुव", "दक्षिणी ध्रुव", "भूमध्य रेखा", "पश्चिमी भाग"], ans: 1 },
  { q: "144 का वर्गमूल (Square Root) कितना होता है?", opts: ["11", "12", "13", "14"], ans: 1 },
  { q: "विश्व पर्यावरण दिवस कब मनाया जाता है?", opts: ["5 जून", "22 अप्रैल", "1 मई", "11 जुलाई"], ans: 0 },
  { q: "गोदावरी नदी का उद्गम किस स्थान से होता है?", opts: ["अमरकंटक", "त्र्यंबकेश्वर (नासिक)", "महाबलेश्वर", "गंगोत्री"], ans: 1 },
  { q: "सूर्य के सबसे निकट कौन सा ग्रह है?", opts: ["शुक्र (Venus)", "मंगल (Mars)", "बुध (Mercury)", "पृथ्वी"], ans: 2 },
  { q: "मानव शरीर में कुल कितनी हड्डियाँ होती हैं?", opts: ["196", "206", "212", "256"], ans: 1 },
  { q: "राष्ट्रीय खेल दिवस (मेजर ध्यानचंद जयंती) कब मनाया जाता है?", opts: ["29 अगस्त", "14 नवंबर", "5 सितंबर", "15 जनवरी"], ans: 0 },
  { q: "HTML का पूर्ण रूप (Full Form) क्या है?", opts: ["Hyper Text Markup Language", "High Tech Modern Language", "Hyper Tool Making Logic", "Home Text Markup Link"], ans: 0 },
  { q: "ताजमहल किस नदी के किनारे स्थित है?", opts: ["गंगा", "सरयू", "यमुना", "गोदावरी"], ans: 2 },
  { q: "भारत के पहले राष्ट्रपति कौन थे?", opts: ["पं. जवाहरलाल नेहरू", "डॉ. राजेंद्र प्रसाद", "डॉ. एस. राधाकृष्णन", "सरदार पटेल"], ans: 1 },
  { q: "1 Kilobyte (KB) में कितने Bytes होते हैं?", opts: ["512", "1000", "1024", "2048"], ans: 2 },
  { q: "विटामिन C की कमी से कौन सा रोग होता है?", opts: ["बेरी-बेरी", "स्कर्वी", "रतौंधी", "रिकेट्स"], ans: 1 },
  { q: "MS Excel में कोई भी फॉर्मूला किस चिन्ह से शुरू होता है?", opts: ["@", "#", "=", "$"], ans: 2 },
  { q: "भारत का राष्ट्रीय जलीय जीव कौन सा है?", opts: ["ब्लू व्हेल", "गंगा डॉल्फिन", "मगरमच्छ", "समुद्री कछुआ"], ans: 1 },
  { q: "प्रथम विश्व युद्ध किस वर्ष शुरू हुआ था?", opts: ["1914", "1918", "1939", "1945"], ans: 0 },
  { q: "UPI का पूरा नाम क्या है?", opts: ["Universal Pay India", "Unified Payments Interface", "Unique Payment ID", "United Bank Interface"], ans: 1 },
  { q: "विश्व का सबसे ऊँचा पर्वत शिखर कौन सा है?", opts: ["कंचनजंगा", "K2 गॉडविन ऑस्टिन", "माउंट एवरेस्ट", "नंदा देवी"], ans: 2 },
  { q: "पृथ्वी अपने अक्ष पर एक चक्कर कितने समय में पूरा करती है?", opts: ["12 घंटे", "24 घंटे", "365 दिन", "30 दिन"], ans: 1 },
  { q: "ADCA का पूरा नाम क्या है?", opts: ["Advance Data & Cyber App", "Advanced Diploma in Computer Applications", "All Digital Computer Academy", "Applied Data Code Analysis"], ans: 1 },
  { q: "रेफ्रिजरेटर में मुख्य रूप से कौन सी गैस प्रयोग होती है?", opts: ["ऑक्सीजन", "हाइड्रोजन", "फ्रीऑन / अमोनिया", "मीथेन"], ans: 2 },
  { q: "भारतीय रिजर्व बैंक (RBI) की स्थापना कब हुई थी?", opts: ["1935", "1947", "1950", "1969"], ans: 0 },
  { q: "यदि एक त्रिभुज के दो कोण 60° और 70° हैं, तो तीसरा कोण क्या होगा?", opts: ["40°", "50°", "60°", "80°"], ans: 1 },
  { q: "नर्मदा नदी किस सागर में गिरती है?", opts: ["बंगाल की खाड़ी", "अरब सागर", "हिंद महासागर", "प्रशांत महासागर"], ans: 1 },
  { q: "पौधों में प्रकाश संश्लेषण (Photosynthesis) के लिए क्या आवश्यक है?", opts: ["सूर्य प्रकाश, CO2 और क्लोरोफिल", "केवल नाइट्रोजन", "केवल अंधेरा", "लवण"], ans: 0 },
  { q: "राष्ट्रीय विज्ञान दिवस 28 फरवरी किसकी याद में मनाया जाता है?", opts: ["होमी भाभा", "सी.वी. रमन", "ए.पी.जे. अब्दुल कलाम", "जगदीश चंद्र बोस"], ans: 1 },
  { q: "कौन सा देश 'उगते सूरज का देश' कहलाता है?", opts: ["कोरिया", "जापान", "थाईलैंड", "ऑस्ट्रेलिया"], ans: 1 },
  { q: "कंप्यूटर में 'Ctrl + Z' शॉर्टकट किस काम आता है?", opts: ["सेव करना", "कॉपी करना", "Undo (पिछला काम वापस लाना)", "प्रिंट करना"], ans: 2 },
  { q: "15 का वर्ग (15²) कितना होता है?", opts: ["205", "215", "225", "245"], ans: 2 },
  { q: "भारत में 'जन गण मन' को राष्ट्रगान के रूप में कब अपनाया गया?", opts: ["15 अगस्त 1947", "26 नवंबर 1949", "24 जनवरी 1950", "26 जनवरी 1950"], ans: 2 },
];

const DRAW_WORDS = [
  "Christmas Tree",
  "Mango",
  "Rocket",
  "Sunflower",
  "Guitar",
  "Rainbow",
  "Cricket Bat",
  "Castle",
  "Birthday Cake",
  "Umbrella",
  "Diamond Ring",
  "Butterfly",
  "Coffee Cup",
  "Lotus Flower",
  "Taj Mahal",
  "Peacock",
  "Diya Lamp",
  "Indian Flag",
  "Train",
  "Helicopter",
  "Pizza",
  "Ice Cream",
  "Football",
  "Camera",
  "Elephant",
  "Kite",
  "Temple",
  "Mountain",
  "Bicycle",
  "Airplane",
  "Snowman",
  "Crown",
  "Lighthouse",
  "Octopus",
  "Watermelon",
  "Laptop",
  "Trophy",
  "Palm Tree",
  "Volcano",
  "Teddy Bear",
  "Starfish",
  "Headphones",
  "Sunglasses",
  "Basketball",
  "Hot Air Balloon",
];

const SPY_WORD_PAIRS: Array<[string, string, string[], string[]]> = [
  ["Love", "Crush", ["दिल से जुड़ा गहरा रिश्ता", "हमेशा साथ रहने का एहसास", "प्यार और भरोसा"], ["पहली नज़र वाली पसंद", "थोड़ी शर्म और मुस्कान", "सीक्रेट एडमिरेशन"]],
  ["Coffee", "Tea", ["गर्म और ताज़गी भरा पेय", "कैफ़े में दोस्तों संग पसंद", "बीन्स से तैयार ड्रिंक"], ["सुबह-शाम हर घर में बनती है", "अदरक-इलायची के साथ लाजवाब", "पत्ती और दूध से तैयार"]],
  ["Cricket", "Football", ["बैट और बॉल का खेल", "इंडिया में सबसे मशहूर खेल", "11 खिलाड़ियों की टीम"], ["गोलपोस्ट में किक मारना", "90 मिनट का तेज़ मैच", "फुट से खेला जाने वाला गेम"]],
  ["Diamond", "Gold", ["सबसे चमकदार और कीमती रत्न", "अंगूठी में जड़ा जाता है", "क्रिस्टल जैसी चमक"], ["सुनहरे रंग की शुभ धातु", "शादी-विवाह के गहनों में खास", "ज्वेलरी की शान"]],
  ["Guitar", "Piano", ["तारों वाला संगीतमय वाद्य", "कॉन्सर्ट स्टेज पर धमाकेदार", "उंगलियों से स्ट्रम करना"], ["ब्लैक एंड व्हाइट कीज़ वाला वाद्य", "मीठी धुन और क्लासिक सुर", "कीबोर्ड जैसा म्यूजिक सिस्टम"]],
  ["Mumbai", "Delhi", ["सपनों का शहर और समंदर किनारा", "बॉलीवुड और मरीन ड्राइव", "महाराष्ट्र की राजधानी"], ["भारत की राजधानी", "इंडिया गेट और लाल किला", "मेट्रो सिटी दिल्ली"]],
  ["Samosa", "Kachori", ["तिकोना और कुरकुरा नाश्ता", "आलू की स्टफिंग वाला फेवरेट", "हरी चटनी के साथ लाजवाब"], ["गोल और खस्ता नमकीन", "दाल या प्याज की भरावन", "दही-चटनी के साथ परोसा जाता है"]],
  ["Train", "Metro", ["लंबे सफर और स्लीपर कोच", "स्टेशन पर सीटी और पटरी", "शहरों को जोड़ने वाली रेल"], ["शहर के अंदर तेज़ और AC सफर", "टोकन या स्मार्ट कार्ड गेट", "अंडरग्राउंड और एलिवेटेड ट्रैक"]],
  ["Sun", "Moon", ["दिन में तेज़ रोशनी और गर्मी", "आसमान का सबसे चमकता तारा", "सुबह पूर्व दिशा से उगता है"], ["रात में शीतल चांदनी", "आकार रोज़ घटता-बढ़ता है", "करवाचौथ और ईद पर खास"]],
  ["Mango", "Apple", ["फलों का राजा और गर्मी का मौसम", "पीला, मीठा और रसदार फल", "अचार और शेक भी बनता है"], ["रोज़ एक खाने से डॉक्टर दूर", "लाल या हरा कुरकुरा फल", "कश्मीर और हिमाचल में मशहूर"]],
  ["Diwali", "Holi", ["दीयों और रोशनी का त्योहार", "पटाखे, रंगोली और मिठाई", "लक्ष्मी-गणेश पूजन का दिन"], ["रंगों और गुलाल का त्योहार", "पिचकारी और पानी की मस्ती", "गुझिया और ठंडाई का मज़ा"]],
  ["Laptop", "Tablet", ["कीबोर्ड और फोल्ड होने वाली स्क्रीन", "कोडिंग और ऑफिस का साथी", "माउस या ट्रैकपैड से कंट्रोल"], ["पतली टचस्क्रीन डिवाइस", "हाथ में लेकर मूवी या ड्राइंग", "मोबाइल से बड़ा पोर्टेबल स्क्रीन"]],
  ["Lion", "Tiger", ["जंगल का राजा और सुनहरे बाल", "समूह (Pride) में रहने वाला", "अफ्रीका और गिर में पाया जाता है"], ["भारत का राष्ट्रीय पशु", "शरीर पर काली धारियाँ", "सुंदरबन और बांधवगढ़ में मशहूर"]],
  ["YouTube", "Instagram", ["लंबे वीडियो और ट्यूटोरियल", "चैनल सब्सक्राइब और बेल आइकन", "लाखों क्रिएटर्स का वीडियो हब"], ["रील्स, स्टोरीज और फोटो पोस्ट", "डबल-टैप हार्ट लाइक", "प्रोफाइल ग्रिड और फ़िल्टर"]],
  ["Doctor", "Nurse", ["सफेद कोट और स्टेथोस्कोप", "मरीज का इलाज और प्रिस्क्रिप्शन", "ऑपरेशन और क्लिनिक हेड"], ["अस्पताल में देखभाल की रीढ़", "दवा, इंजेक्शन और मॉनिटरिंग", "हर वार्ड में मरीजों की मदद"]],
  ["Pizza", "Burger", ["गोल स्लाइस और पिघला चीज़", "ओवन में बेक किया जाता है", "ऑरेगैनो और चिली फ्लेक्स"], ["दो बन के बीच पैटी और सॉस", "हाथ से पकड़कर खाया जाता है", "फ्रेंच फ्राइज़ का बेस्ट साथी"]],
  ["River", "Ocean", ["पहाड़ों से निकलकर बहती है", "मीठा पानी और दोनों तरफ किनारे", "नाव और पुल से पार करते हैं"], ["विशाल और गहरा खारा पानी", "ऊँची लहरें और जहाज़", "धरती का 70% हिस्सा घेरे हुए"]],
  ["Book", "Newspaper", ["कवर, अध्याय और कहानियाँ", "लाइब्रेरी और स्टडी टेबल पर", "महीनों तक संभालकर रखते हैं"], ["हर सुबह ताज़ा खबरें", "फोल्ड किए हुए बड़े पन्ने", "चाय के साथ रोज़ पढ़ा जाता है"]],
  ["Car", "Bike", ["चार पहिए और स्टीयरिंग व्हील", "परिवार के साथ AC सफर", "सीट बेल्ट और डिग्गी"], ["दो पहिए और हेलमेट जरूरी", "ट्रैफिक में तेज़ और फुर्तीली", "हैंडलबार और साइड स्टैंड"]],
  ["Rain", "Snow", ["काली घटा और पानी की बूँदें", "छाता और कागज़ की नाव", "मिट्टी की सौंधी खुशबू"], ["पहाड़ों पर सफेद चादर", "ठंड में रुई जैसे टुकड़े गिरना", "स्नोमैन बनाने का मज़ा"]],
  ["Headphones", "Speaker", ["सिर्फ कानों के लिए प्राइवेट साउंड", "सिर पर या कान में पहनते हैं", "गेमिंग और कॉल के लिए माइक"], ["पूरे कमरे में तेज़ आवाज़", "पार्टी में सब साथ सुनते हैं", "बेस और वॉल्यूम नॉब"]],
  ["Castle", "Palace", ["ऊँची दीवारें और पहरेदार टावर", "किले का बड़ा दरवाज़ा", "योद्धा और इतिहास की कहानियाँ"], ["शाही झूमर और संगमरमर", "राजा-रानी का आलीशान महल", "विशाल बगीचा और दरबार"]],
  ["Clock", "Calendar", ["सेकंड, मिनट और घंटे की सुई", "अलार्म और दीवार पर टिक-टिक", "रोज़ समय दिखाता है"], ["दिन, सप्ताह और महीने का चार्ट", "छुट्टी और त्योहार की तारीख", "साल में 12 पन्ने होते हैं"]],
  ["Camera", "Telescope", ["फोटो क्लिक और वीडियो रिकॉर्डिंग", "लेंस, फ्लैश और मेमोरी कार्ड", "यादों को फ्रेम में कैद करना"], ["दूर के चाँद-तारे देखना", "अंतरिक्ष और ग्रहों की झलक", "खगोल विज्ञान का मुख्य यंत्र"]],
];

const KARAOKE_SONGS = [
  {
    title: "IOIS Starlight Party Anthem",
    lyrics: [
      "चमकते सितारों के नीचे ये शाम सजती है ✨",
      "दोस्तों की महफिल में खुशियों की धुन बजती है 🎶",
      "IOIS GAMING INDIA के मंच पर आज हर दिल गाएगा 🎤",
      "जीत और दोस्ती का जश्न आसमान तक जाएगा 🚀",
    ],
  },
  {
    title: "Desi Rhythm & Sunset Groove",
    lyrics: [
      "ढोलक की थाप और गिटार की ताल पे झूमे सारा जहान 🥁",
      "मुस्कान से रोशन है ये रंगीन पार्टी आसमान 🌈",
      "माइक थाम लो यारों, सुर से सुर मिलाओ आज 🎵",
      "रॉकेट और क्राउन के संग सजेगा अपना ताज 👑",
    ],
  },
  {
    title: "Payphone Midnight Acoustic",
    lyrics: [
      "I'm at a payphone trying to call home ☎️",
      "All of my change I spent on you 💫",
      "Where have the times gone, baby it's all wrong 🎵",
      "Singing under the neon party lights tonight 🌟",
    ],
  },
  {
    title: "Satrangi Celebration Beat",
    lyrics: [
      "सतरंगी लाइटों में चमक उठी ये रात आज ✨",
      "हर एक सीट पे यारों की मस्ती और साज़ 🎸",
      "हाथ उठाओ, चीयर्स बोलो, तालियाँ बजाओ जोर से 👏",
      "ये पार्टी चलेगी सुबह के सुनहरे भोर से 🌅",
    ],
  },
  {
    title: "Patna To Mumbai Express",
    lyrics: [
      "गंगा किनारे से उड़ान भरके सपनों का शहर छूना है 🚂",
      "मेहनत और दोस्ती के दम पे हर मंज़िल को पाना है 💪",
      "संगीत की इस लहर पे हर गम को भुला दो आज 🎧",
      "जिंदगी के हर पल में जीत की खुशबू सजा दो आज 🌸",
    ],
  },
  {
    title: "Starry Castle Lullaby",
    lyrics: [
      "चाँदनी रातों में तारों की बारात चली है 🌙",
      "महफिल में आज नई दोस्ती की बात चली है 💖",
      "गुनगुनाओ दिल से ये प्यारा सा तराना 🎶",
      "सदा मुस्कुराता रहे ये खुशियों का ठिकाना 🏰",
    ],
  },
  {
    title: "Electric Neon Drop",
    lyrics: [
      "Turn up the bass and feel the neon glow ⚡",
      "Every single player ready for the show 🎤",
      "Raise your hands high under the laser sky 🔥",
      "Together on stage we can touch and fly 🚀",
    ],
  },
  {
    title: "Champions Victory Song",
    lyrics: [
      "हार के बाद ही जीत का असली मज़ा आता है 🏆",
      "जो डट के खेलता है वही चैंपियन कहलाता है ⭐",
      "दोस्तों का साथ हो तो हर बाज़ी आसान है 🤝",
      "IOIS GAMING INDIA ही अपनी असली पहचान है 👑",
    ],
  },
];

export { LIVE_COMPANION_PROFILES };
export type { LiveCompanionSeed };

export const COMPANION_PROFILE_MAP = new Map<string, LiveCompanionSeed>(
  LIVE_COMPANION_PROFILES.map((c) => [c.userId.toUpperCase(), c])
);
export const COMPANION_ID_SET = new Set<string>(
  LIVE_COMPANION_PROFILES.map((c) => c.userId.toUpperCase())
);
export function isCompanionUserId(uid?: string | null): boolean {
  if (!uid) return false;
  const clean = String(uid).trim().toUpperCase();
  return COMPANION_ID_SET.has(clean) || clean.startsWith("BOT_");
}

export const PARTY_GIFT_CATALOG: Record<
  string,
  { label: string; icon: string; costCoins: number; receiverXp: number; receiverCoins: number; category: "ring" | "crown" | "fx" | "flower" }
> = {
  rose: { label: "Red Rose", icon: "🌹", costCoins: 10, receiverXp: 15, receiverCoins: 8, category: "flower" },
  fire: { label: "Fire Hype", icon: "🔥", costCoins: 20, receiverXp: 30, receiverCoins: 16, category: "fx" },
  teddy: { label: "Golden Teddy", icon: "🧸", costCoins: 30, receiverXp: 45, receiverCoins: 24, category: "flower" },
  ring_ruby: { label: "Ruby Promise Ring", icon: "💍", costCoins: 35, receiverXp: 55, receiverCoins: 30, category: "ring" },
  crown: { label: "VIP Royal Crown", icon: "👑", costCoins: 50, receiverXp: 75, receiverCoins: 40, category: "crown" },
  ring_diamond: { label: "Celestial Diamond Ring", icon: "💎", costCoins: 75, receiverXp: 110, receiverCoins: 65, category: "ring" },
  platinum_ring: { label: "Eternity Halo Ring", icon: "💠", costCoins: 90, receiverXp: 135, receiverCoins: 75, category: "ring" },
  rocket: { label: "Galaxy Rocket FX", icon: "🚀", costCoins: 100, receiverXp: 150, receiverCoins: 85, category: "fx" },
  supercar: { label: "Neon Supercar", icon: "🏎️", costCoins: 150, receiverXp: 230, receiverCoins: 125, category: "fx" },
  castle: { label: "Royal Starry Castle", icon: "🏰", costCoins: 250, receiverXp: 380, receiverCoins: 210, category: "crown" },
};

export function getXpThresholdForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(50 * level * (level - 1));
}

export function calculateLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (level < 99 && safeXp >= getXpThresholdForLevel(level + 1)) {
    level++;
  }
  return level;
}

export function getRankTitle(level: number): string {
  if (level >= 17) return "Grandmaster Legend";
  if (level >= 12) return "Diamond Star";
  if (level >= 8) return "Arena Master";
  if (level >= 5) return "Party Captain";
  if (level >= 3) return "Squad Challenger";
  return "Rookie Gamer";
}

function getTodayISTDateStr(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function getYesterdayISTDateStr(): string {
  return new Date(Date.now() - 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function getNextISTMidnightIso(): string {
  const istOffsetMs = 5.5 * 3600_000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const nextMidnightUtcMs =
    Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() + 1, 0, 0, 0, 0) - istOffsetMs;
  return new Date(nextMidnightUtcMs).toISOString();
}

const WEEKLY_REWARD_SCHEDULE = [
  { day: 1, coins: 15, label: "15", isMystery: false },
  { day: 2, coins: 20, label: "20", isMystery: false },
  { day: 3, coins: 25, label: "25", isMystery: false },
  { day: 4, coins: 30, label: "30", isMystery: false },
  { day: 5, coins: 35, label: "35", isMystery: false },
  { day: 6, coins: 40, label: "40", isMystery: false },
  { day: 7, coins: 0, label: "Mystery Gift", isMystery: true },
];

function createEmptySeats(count = 8): RoomSeat[] {
  return Array.from({ length: count }, (_, idx) => ({
    seatIndex: idx,
    userId: null,
    muted: false,
    speaking: false,
  }));
}

function buildWordHint(word: string, revealFirst = false): string {
  return word
    .split("")
    .map((ch, i) => {
      if (ch === " ") return "  ";
      if (revealFirst && i === 0) return ch;
      return "_";
    })
    .join(" ");
}

function createDeckCard(): CardItem {
  const colors: CardItem["color"][] = ["red", "blue", "emerald", "amber"];
  const values = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "SKIP", "+2"];
  return {
    id: `c_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    color: colors[crypto.randomInt(0, colors.length)],
    value: values[crypto.randomInt(0, values.length)],
  };
}

function checkGobangWin(board: Array<"B" | "W" | null>, size: number): number[] | undefined {
  const dirs = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const stone = board[r * size + c];
      if (!stone) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * size + c];
        for (let k = 1; k < 5; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
          const idx = nr * size + nc;
          if (board[idx] !== stone) break;
          line.push(idx);
        }
        if (line.length === 5) return line;
      }
    }
  }
  return undefined;
}

export interface GamingEngineHooks {
  dataDir: string;
  loadUsers: () => any[];
  syncUserGamerStats: (userId: string, gamerStats: GamerProgressData) => void;
  isMemberAuthorized?: (req: Request, targetUserId: string) => boolean;
  isSafeImageUrl?: (url: string) => boolean;
  generateLiveKbcQuestions?: LiveKbcGeminiBatchGenerator;
  generateCompanionReply?: (ctx: {
    companionName: string;
    personality?: string;
    gender?: "female" | "male";
    ageGroup?: string;
    persona?: string;
    senderName: string;
    message?: string;
    userMessage?: string;
    recentMessages?: string[];
    roomName?: string;
    gameTitle?: string;
    mode?: "room" | "dm" | "gift" | "welcome";
    contextKind?: "room" | "dm" | "gift" | "welcome" | "join";
  }) => Promise<string | null>;
}

export function initGamingAndPartyEngine(
  app: Express,
  httpServer: http.Server,
  hooks: GamingEngineHooks
) {
  registerLiveKbcGenerator(hooks.generateLiveKbcQuestions);
  warmAllLiveKbcPools();
  const PROGRESS_FILE = path.join(hooks.dataDir, "gamer-progress.json");
  const progressMap = new Map<string, GamerProgressData>();

  const defaultPresetForId = (uid: string): AvatarPreset => {
    const hash = uid.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return DEFAULT_AVATAR_PRESETS[hash % DEFAULT_AVATAR_PRESETS.length];
  };

  const ensureDailyTaskBag = (rec: GamerProgressData) => {
    const today = getTodayISTDateStr();
    if (!rec.taskProgress || rec.taskProgress.date !== today) {
      rec.taskProgress = {
        date: today,
        gamesPlayedToday: 0,
        winsToday: 0,
        giftsSentToday: 0,
        voiceSeatedToday: false,
        messagesSentToday: 0,
        claimedMilestones: [],
      };
      rec.claimedTasks = [];
      rec.dailyActiveness = 0;
      rec.claimedActivenessChests = [];
    }
    if (typeof rec.taskProgress.messagesSentToday !== "number") {
      rec.taskProgress.messagesSentToday = 0;
    }
    if (!Array.isArray(rec.taskProgress.claimedMilestones)) {
      rec.taskProgress.claimedMilestones = [];
    }
    if (!Array.isArray(rec.giftsReceived)) rec.giftsReceived = [];
    if (!Array.isArray(rec.giftsSent)) rec.giftsSent = [];
    if (!rec.relationships || typeof rec.relationships !== "object") rec.relationships = {};
    if (typeof rec.tokens !== "number" || !Number.isFinite(rec.tokens)) rec.tokens = 25;
    if (typeof rec.charms !== "number" || !Number.isFinite(rec.charms)) rec.charms = 0;
    const legacySilver = typeof rec.silverCoins === "number" && Number.isFinite(rec.silverCoins) ? Math.max(0, Math.round(rec.silverCoins)) : 0;
    const legacyDiamond = typeof rec.diamondCoins === "number" && Number.isFinite(rec.diamondCoins) ? Math.max(0, Math.round(rec.diamondCoins)) : 0;
    const legacyFamily = typeof rec.familyCoins === "number" && Number.isFinite(rec.familyCoins) ? Math.max(0, Math.round(rec.familyCoins)) : 0;
    if (legacySilver > 0 || legacyDiamond > 0 || legacyFamily > 0) {
      rec.coins = Math.max(0, Math.round(Number(rec.coins || 0)) + legacySilver + legacyDiamond * 10 + legacyFamily);
    }
    rec.silverCoins = 0;
    rec.diamondCoins = 0;
    rec.familyCoins = 0;
    if (!rec.avatarPreset) rec.avatarPreset = defaultPresetForId(rec.userId);
  };

  const loadProgressFromDisk = () => {
    try {
      if (fs.existsSync(PROGRESS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(PROGRESS_FILE, "utf-8"));
        if (parsed && typeof parsed === "object") {
          for (const [uid, val] of Object.entries(parsed)) {
            if (val && typeof val === "object") {
              const rec = val as GamerProgressData;
              ensureDailyTaskBag(rec);
              progressMap.set(uid.toUpperCase(), rec);
            }
          }
        }
      }
    } catch {
      // ignore corrupt file
    }

    // Remove stray automated verification test keys if present
    for (const staleKey of ["UNDEFINED", "TEST_KBC_HOST", "TEST_KBC_SPEC", "TEST_KBC_SEAT_GRAB"]) {
      progressMap.delete(staleKey);
    }

    // Seed & upgrade realistic Indian live AI Girl companion profiles (including converted test profiles)
    for (const comp of LIVE_COMPANION_PROFILES) {
      const uid = comp.userId.toUpperCase();
      const level = calculateLevelFromXp(comp.xp);
      const seededMoments: MomentPostData[] = (comp.momentsSeed?.length ? comp.momentsSeed : [comp.bio]).map(
        (cap, idx) => ({
          id: `mom_seed_${uid}_${idx}`,
          userId: uid,
          fullName: comp.fullName,
          caption: cap,
          likes: 16 + ((comp.wins + idx * 7) % 34),
          createdAt: new Date(Date.now() - 3600_000 * (idx + 2)).toISOString(),
        })
      );
      const existing = progressMap.get(uid);
      if (!existing) {
        const rec: GamerProgressData = {
          userId: uid,
          fullName: comp.fullName,
          username: comp.username,
          photoUrl: comp.photoUrl,
          accountType: "member",
          country: comp.city,
          xp: comp.xp,
          level,
          rankTitle: getRankTitle(level),
          coins: comp.coins,
          tokens: comp.tokens,
          charms: comp.charms,
          wins: comp.wins,
          gamesPlayed: comp.gamesPlayed,
          voiceMinutes: 420 + comp.wins * 6,
          streakDays: 7,
          badges: [...comp.badges],
          bio: comp.bio,
          avatarPreset: comp.avatarPreset,
          moments: seededMoments,
          giftsReceived: [],
          giftsSent: [],
          relationships: {},
          gender: comp.gender,
          ageGroup: comp.ageGroup,
          voicePreset: comp.voicePreset,
          isCompanion: true,
          updatedAt: new Date().toISOString(),
        };
        ensureDailyTaskBag(rec);
        progressMap.set(uid, rec);
      } else {
        existing.fullName = comp.fullName;
        existing.username = comp.username;
        existing.photoUrl = comp.photoUrl;
        existing.bio = comp.bio;
        existing.avatarPreset = comp.avatarPreset;
        existing.accountType = "member";
        existing.gender = comp.gender;
        existing.ageGroup = comp.ageGroup;
        existing.voicePreset = comp.voicePreset;
        existing.isCompanion = true;
        existing.country = comp.city;
        if ((existing.xp || 0) < comp.xp) existing.xp = comp.xp;
        existing.level = calculateLevelFromXp(existing.xp);
        existing.rankTitle = getRankTitle(existing.level);
        if ((existing.wins || 0) < comp.wins) existing.wins = comp.wins;
        if ((existing.gamesPlayed || 0) < comp.gamesPlayed) existing.gamesPlayed = comp.gamesPlayed;
        if ((existing.coins || 0) < comp.coins) existing.coins = comp.coins;
        if ((existing.charms || 0) < comp.charms) existing.charms = comp.charms;
        if ((existing.tokens || 0) < comp.tokens) existing.tokens = comp.tokens;
        existing.voiceMinutes = Math.max(existing.voiceMinutes || 0, 420 + comp.wins * 6);
        existing.streakDays = Math.max(existing.streakDays || 0, 5);
        existing.badges = Array.from(new Set([...(existing.badges || []), ...comp.badges]));
        if (!Array.isArray(existing.moments) || existing.moments.length === 0) {
          existing.moments = seededMoments;
        }
        ensureDailyTaskBag(existing);
      }
    }

    try {
      const users = hooks.loadUsers();
      for (const u of users) {
        if (!u?.userId) continue;
        const uid = String(u.userId).toUpperCase();
        if (!progressMap.has(uid)) {
          const baseXp = Number(u.gamerStats?.xp ?? 0);
          const level = calculateLevelFromXp(baseXp);
          const rec: GamerProgressData = {
            userId: uid,
            fullName: u.fullName || "IOIS Gamer",
            username: u.username,
            photoUrl: u.photoUrl,
            accountType: u.selectedPlanId === 0 ? "free_gamer" : "member",
            xp: baseXp,
            level,
            rankTitle: getRankTitle(level),
            coins:
              Number(u.gamerStats?.coins ?? 0) +
              Number(u.gamerStats?.silverCoins ?? 0) +
              Number(u.gamerStats?.diamondCoins ?? 0) * 10 +
              Number(u.gamerStats?.familyCoins ?? 0),
            silverCoins: 0,
            diamondCoins: 0,
            familyCoins: 0,
            tokens: Number(u.gamerStats?.tokens ?? 25),
            charms: Number(u.gamerStats?.charms ?? 0),
            wins: Number(u.gamerStats?.wins ?? 0),
            gamesPlayed: Number(u.gamerStats?.gamesPlayed ?? 0),
            voiceMinutes: Number(u.gamerStats?.voiceMinutes ?? 0),
            streakDays: Number(u.gamerStats?.streakDays ?? 0),
            lastCheckInDate: u.gamerStats?.lastCheckInDate || "",
            weeklyStreakDay: Number(u.gamerStats?.weeklyStreakDay ?? 0),
            lastWeeklyClaimDate: u.gamerStats?.lastWeeklyClaimDate || "",
            weeklyPopupSeenDate: u.gamerStats?.weeklyPopupSeenDate || "",
            recentlyPlayed: Array.isArray(u.gamerStats?.recentlyPlayed) ? u.gamerStats.recentlyPlayed : [],
            moments: Array.isArray(u.gamerStats?.moments) ? u.gamerStats.moments : [],
            country: "India",
            badges: Array.isArray(u.gamerStats?.badges)
              ? u.gamerStats.badges
              : u.selectedPlanId === 0
              ? ["free_gamer_pass"]
              : ["iois_member"],
            bio: u.bio || "Ready to play, sing & vibe on IOIS GAMING INDIA!",
            avatarPreset: defaultPresetForId(uid),
            giftsReceived: [],
            giftsSent: [],
            relationships: {},
            updatedAt: new Date().toISOString(),
          };
          ensureDailyTaskBag(rec);
          progressMap.set(uid, rec);
        }
      }
    } catch {
      // ignore
    }
  };

  let saveTimer: NodeJS.Timeout | null = null;
  let progressWriteInFlight = false;
  let progressWritePending = false;
  const flushProgressAsync = async () => {
    if (progressWriteInFlight) {
      progressWritePending = true;
      return;
    }
    progressWriteInFlight = true;
    try {
      const obj: Record<string, GamerProgressData> = {};
      for (const [k, v] of progressMap.entries()) {
        obj[k] = v;
      }
      const tmpPath = `${PROGRESS_FILE}.tmp.${process.pid}.${Date.now()}`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(obj), "utf-8");
      await fs.promises.rename(tmpPath, PROGRESS_FILE);
    } catch (e) {
      console.warn("[Gaming] save error:", e);
    } finally {
      progressWriteInFlight = false;
      if (progressWritePending) {
        progressWritePending = false;
        saveProgressToDisk();
      }
    }
  };
  const saveProgressToDisk = (immediate = false) => {
    if (immediate) {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      void flushProgressAsync();
      return;
    }
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      void flushProgressAsync();
    }, 350);
  };

  loadProgressFromDisk();
  saveProgressToDisk();

  const ensurePlayerProgress = (
    userId: string,
    snapshot?: { fullName?: string; username?: string; photoUrl?: string; accountType?: "free_gamer" | "member" }
  ): GamerProgressData => {
    const uid = String(userId).trim().toUpperCase();
    const compSeed = COMPANION_PROFILE_MAP.get(uid);
    const users = hooks.loadUsers();
    const userRec = users.find((u) => u?.userId && String(u.userId).toUpperCase() === uid);

    let existing = progressMap.get(uid);
    if (!existing) {
      const baseXp = compSeed
        ? Math.max(compSeed.xp, Number(userRec?.gamerStats?.xp ?? 0))
        : Number(userRec?.gamerStats?.xp ?? 0);
      const lvl = calculateLevelFromXp(baseXp);
      existing = {
        userId: uid,
        fullName: compSeed ? compSeed.fullName : snapshot?.fullName || userRec?.fullName || "IOIS Gamer",
        username: compSeed ? compSeed.username : snapshot?.username || userRec?.username,
        photoUrl: compSeed ? compSeed.photoUrl : snapshot?.photoUrl || userRec?.photoUrl,
        accountType: compSeed
          ? "member"
          : snapshot?.accountType || (userRec?.selectedPlanId === 0 ? "free_gamer" : "member"),
        xp: baseXp,
        level: lvl,
        rankTitle: getRankTitle(lvl),
        coins:
          (compSeed
            ? Math.max(compSeed.coins, Number(userRec?.gamerStats?.coins ?? 0))
            : Number(userRec?.gamerStats?.coins ?? 0)) +
          Number(userRec?.gamerStats?.silverCoins ?? 0) +
          Number(userRec?.gamerStats?.diamondCoins ?? 0) * 10 +
          Number(userRec?.gamerStats?.familyCoins ?? 0),
        silverCoins: 0,
        diamondCoins: 0,
        familyCoins: 0,
        tokens: compSeed ? Math.max(compSeed.tokens, Number(userRec?.gamerStats?.tokens ?? 0)) : Number(userRec?.gamerStats?.tokens ?? 25),
        charms: compSeed ? Math.max(compSeed.charms, Number(userRec?.gamerStats?.charms ?? 0)) : Number(userRec?.gamerStats?.charms ?? 0),
        wins: compSeed ? Math.max(compSeed.wins, Number(userRec?.gamerStats?.wins ?? 0)) : Number(userRec?.gamerStats?.wins ?? 0),
        gamesPlayed: compSeed ? Math.max(compSeed.gamesPlayed, Number(userRec?.gamerStats?.gamesPlayed ?? 0)) : Number(userRec?.gamerStats?.gamesPlayed ?? 0),
        voiceMinutes: compSeed ? Math.max(420 + compSeed.wins * 6, Number(userRec?.gamerStats?.voiceMinutes ?? 0)) : Number(userRec?.gamerStats?.voiceMinutes ?? 0),
        streakDays: compSeed ? Math.max(7, Number(userRec?.gamerStats?.streakDays ?? 0)) : Number(userRec?.gamerStats?.streakDays ?? 0),
        lastCheckInDate: userRec?.gamerStats?.lastCheckInDate || "",
        weeklyStreakDay: Number(userRec?.gamerStats?.weeklyStreakDay ?? 0),
        lastWeeklyClaimDate: userRec?.gamerStats?.lastWeeklyClaimDate || "",
        weeklyPopupSeenDate: userRec?.gamerStats?.weeklyPopupSeenDate || "",
        recentlyPlayed: Array.isArray(userRec?.gamerStats?.recentlyPlayed) ? userRec.gamerStats.recentlyPlayed : [],
        moments: Array.isArray(userRec?.gamerStats?.moments) ? userRec.gamerStats.moments : [],
        country: compSeed ? compSeed.city : "India",
        badges: compSeed
          ? [...compSeed.badges]
          : Array.isArray(userRec?.gamerStats?.badges)
          ? userRec.gamerStats.badges
          : userRec?.selectedPlanId === 0
          ? ["free_gamer_pass"]
          : ["iois_member"],
        bio: compSeed ? compSeed.bio : userRec?.bio || "Playing live on IOIS GAMING INDIA!",
        avatarPreset: compSeed ? compSeed.avatarPreset : defaultPresetForId(uid),
        giftsReceived: [],
        giftsSent: [],
        relationships: {},
        gender: compSeed?.gender,
        ageGroup: compSeed?.ageGroup,
        voicePreset: compSeed?.voicePreset,
        isCompanion: Boolean(compSeed),
        updatedAt: new Date().toISOString(),
      };
      ensureDailyTaskBag(existing);
      progressMap.set(uid, existing);
      saveProgressToDisk();
    } else if (compSeed) {
      let dirty = false;
      if (existing.fullName !== compSeed.fullName) {
        existing.fullName = compSeed.fullName;
        dirty = true;
      }
      if (existing.username !== compSeed.username) {
        existing.username = compSeed.username;
        dirty = true;
      }
      if (existing.photoUrl !== compSeed.photoUrl) {
        existing.photoUrl = compSeed.photoUrl;
        dirty = true;
      }
      existing.bio = compSeed.bio;
      existing.avatarPreset = compSeed.avatarPreset;
      existing.accountType = "member";
      existing.gender = compSeed.gender;
      existing.ageGroup = compSeed.ageGroup;
      existing.voicePreset = compSeed.voicePreset;
      existing.isCompanion = true;
      existing.country = compSeed.city;
      ensureDailyTaskBag(existing);
      if (dirty) saveProgressToDisk();
    } else if (snapshot || userRec) {
      existing.fullName = snapshot?.fullName || userRec?.fullName || existing.fullName;
      existing.username = snapshot?.username || userRec?.username || existing.username;
      existing.photoUrl = snapshot?.photoUrl || userRec?.photoUrl || existing.photoUrl;
      if (userRec) {
        existing.accountType = userRec.selectedPlanId === 0 ? "free_gamer" : "member";
        if (userRec.gamerStats?.lastWeeklyClaimDate && !existing.lastWeeklyClaimDate) {
          existing.lastWeeklyClaimDate = userRec.gamerStats.lastWeeklyClaimDate;
        }
        if (userRec.gamerStats?.weeklyStreakDay && !existing.weeklyStreakDay) {
          existing.weeklyStreakDay = Number(userRec.gamerStats.weeklyStreakDay);
        }
      }
      ensureDailyTaskBag(existing);
    }
    return existing;
  };

  const awardPlayerProgress = (
    userId: string,
    opts: {
      xpDelta?: number;
      coinsDelta?: number;
      allowRewardCredit?: boolean;
      silverCoinsDelta?: number;
      diamondCoinsDelta?: number;
      familyCoinsDelta?: number;
      tokensDelta?: number;
      charmsDelta?: number;
      isWin?: boolean;
      isGamePlayed?: boolean;
      voiceMinutesDelta?: number;
      giftSent?: boolean;
      messageSent?: boolean;
      badge?: string;
      snapshot?: { fullName?: string; username?: string; photoUrl?: string; accountType?: "free_gamer" | "member" };
    }
  ): { progress: GamerProgressData; leveledUp: boolean; previousLevel: number } => {
    const record = ensurePlayerProgress(userId, opts.snapshot);
    ensureDailyTaskBag(record);
    const prevLevel = record.level;

    // Strictly enforce: positive EXP and Gold/Coins are only awarded via explicit task/mission claims
    // (or real-money recharge / admin ledger credits), never automatically from gameplay or passive actions.
    const rawXpDelta = Math.round(opts.xpDelta || 0);
    const safeXpDelta = rawXpDelta > 0 && !opts.allowRewardCredit ? 0 : rawXpDelta;
    record.xp = Math.max(0, record.xp + safeXpDelta);

    const unifiedCoinDelta =
      Math.round(opts.coinsDelta || 0) +
      Math.round(opts.silverCoinsDelta || 0) +
      Math.round(opts.diamondCoinsDelta || 0) * 10 +
      Math.round(opts.familyCoinsDelta || 0);
    const safeCoinDelta =
      unifiedCoinDelta > 0 && !opts.allowRewardCredit ? 0 : unifiedCoinDelta;
    record.coins = Math.max(0, record.coins + safeCoinDelta);
    record.silverCoins = 0;
    record.diamondCoins = 0;
    record.familyCoins = 0;
    record.tokens = Math.max(0, (record.tokens || 0) + Math.round(opts.tokensDelta || 0));
    record.charms = Math.max(0, (record.charms || 0) + Math.round(opts.charmsDelta || 0));
    if (opts.isWin) {
      record.wins += 1;
      record.taskProgress!.winsToday += 1;
    }
    if (opts.isGamePlayed) {
      record.gamesPlayed += 1;
      record.taskProgress!.gamesPlayedToday += 1;
    }
    if (opts.voiceMinutesDelta) {
      record.voiceMinutes += opts.voiceMinutesDelta;
      record.taskProgress!.voiceSeatedToday = true;
    }
    if (opts.giftSent) {
      record.taskProgress!.giftsSentToday += 1;
    }
    if (opts.messageSent) {
      record.taskProgress!.messagesSentToday = (record.taskProgress!.messagesSentToday || 0) + 1;
    }
    if (opts.badge && !record.badges.includes(opts.badge)) {
      record.badges.push(opts.badge);
    }

    const newLevel = calculateLevelFromXp(record.xp);
    record.level = newLevel;
    record.rankTitle = getRankTitle(newLevel);
    if (newLevel >= 3 && !record.badges.includes("level_3_challenger")) {
      record.badges.push("level_3_challenger");
    }
    if (newLevel >= 5 && !record.badges.includes("level_5_captain")) {
      record.badges.push("level_5_captain");
    }
    if (record.wins >= 5 && !record.badges.includes("five_wins_champ")) {
      record.badges.push("five_wins_champ");
    }
    record.updatedAt = new Date().toISOString();

    progressMap.set(record.userId, record);
    saveProgressToDisk();
    hooks.syncUserGamerStats(record.userId, record);

    return {
      progress: { ...record },
      leveledUp: newLevel > prevLevel,
      previousLevel: prevLevel,
    };
  };

  const DAILY_MISSION_MILESTONES = [
    {
      id: "milestone_2",
      title: "Bronze Mission Chest",
      tierLabel: "2 Missions",
      requiredCount: 2,
      bonusCoins: 40,
      bonusXp: 25,
    },
    {
      id: "milestone_4",
      title: "Silver Mission Chest",
      tierLabel: "4 Missions",
      requiredCount: 4,
      bonusCoins: 90,
      bonusXp: 50,
    },
    {
      id: "milestone_6",
      title: "Grand Royal Bonus Chest",
      tierLabel: "All 6 Missions",
      requiredCount: 6,
      bonusCoins: 180,
      bonusXp: 100,
    },
  ];

  const buildTasksForPlayer = (rec: GamerProgressData) => {
    ensureDailyTaskBag(rec);
    const tp = rec.taskProgress!;
    const claimed = new Set(rec.claimedTasks || []);
    const played = tp.gamesPlayedToday || 0;
    const wins = tp.winsToday || 0;
    const voiceMins = tp.voiceSeatedToday ? Math.max(1, Math.min(20, rec.voiceMinutes || 1)) : 0;
    const giftsCount = Math.min(1, tp.giftsSentToday || 0);
    const receivedGifts = Math.min(1, (rec.giftsReceived || []).length);
    const mutualCount = Math.min(1, Object.keys(rec.relationships || {}).length);
    const momentsLikes = Math.min(
      3,
      (rec.moments || []).reduce((acc, m) => acc + (Array.isArray(m.likes) ? m.likes.length : 0), 0)
    );
    const hasBoughtGold = Boolean(rec.firstRechargeClaimed);
    return [
      {
        id: "daily_login",
        title: "Daily Login",
        description: "Log in to IOIS today.",
        rewardCoins: 0,
        rewardXp: 0,
        rewardActiveness: 5,
        completed: true,
        claimed: claimed.has("daily_login"),
        progressLabel: "1/1",
        currentValue: 1,
        targetValue: 1,
        actionType: "checkin" as const,
        icon: "🔥",
      },
      {
        id: "daily_werewolf",
        title: "Play Space Werewolf",
        description: "Complete 1 round of Space Werewolf.",
        rewardCoins: 5,
        rewardXp: 5,
        rewardActiveness: 5,
        completed: played >= 1,
        claimed: claimed.has("daily_werewolf"),
        progressLabel: `${Math.min(1, played)}/1`,
        currentValue: Math.min(1, played),
        targetValue: 1,
        actionType: "games" as const,
        icon: "🛸",
      },
      {
        id: "daily_spy",
        title: "Play Who's the Spy",
        description: "Complete 1 game of Who's the Spy.",
        rewardCoins: 5,
        rewardXp: 10,
        rewardActiveness: 10,
        completed: played >= 1,
        claimed: claimed.has("daily_spy"),
        progressLabel: `${Math.min(1, played)}/1`,
        currentValue: Math.min(1, played),
        targetValue: 1,
        actionType: "games" as const,
        icon: "🕵️",
      },
      {
        id: "daily_draw",
        title: "Play Guess My Drawing",
        description: "Answer 1 question correctly in Draw & Guess.",
        rewardCoins: 5,
        rewardXp: 5,
        rewardActiveness: 5,
        completed: played >= 1,
        claimed: claimed.has("daily_draw"),
        progressLabel: `${Math.min(1, played)}/1`,
        currentValue: Math.min(1, played),
        targetValue: 1,
        actionType: "games" as const,
        icon: "🎨",
      },
      {
        id: "daily_mic_grab",
        title: "Join Mic Grab",
        description: "Complete 1 round of Mic Grab.",
        rewardCoins: 5,
        rewardXp: 5,
        rewardActiveness: 5,
        completed: Boolean(tp.voiceSeatedToday),
        claimed: claimed.has("daily_mic_grab"),
        progressLabel: `${tp.voiceSeatedToday ? 1 : 0}/1`,
        currentValue: tp.voiceSeatedToday ? 1 : 0,
        targetValue: 1,
        actionType: "voice" as const,
        icon: "🎤",
      },
      {
        id: "daily_werewolf_win",
        title: "King of Space Werewolf",
        description: "Win a round in Space Werewolf.",
        rewardCoins: 5,
        rewardXp: 10,
        rewardActiveness: 10,
        completed: wins >= 1,
        claimed: claimed.has("daily_werewolf_win"),
        progressLabel: `${Math.min(1, wins)}/1`,
        currentValue: Math.min(1, wins),
        targetValue: 1,
        actionType: "win" as const,
        icon: "👑",
      },
      {
        id: "daily_gift",
        title: "Establish more good relations",
        description: "Send gifts every day",
        rewardCoins: 0,
        rewardXp: 5,
        rewardActiveness: 10,
        completed: (tp.giftsSentToday || 0) >= 1,
        claimed: claimed.has("daily_gift"),
        progressLabel: `${giftsCount}/1`,
        currentValue: giftsCount,
        targetValue: 1,
        actionType: "gift" as const,
        icon: "🎁",
      },
      {
        id: "daily_bingo",
        title: "Happy Bingo",
        description: "Play a round of Bingo.",
        rewardCoins: 5,
        rewardXp: 5,
        rewardActiveness: 5,
        completed: played >= 2,
        claimed: claimed.has("daily_bingo"),
        progressLabel: `${Math.min(1, Math.max(0, played - 1))}/1`,
        currentValue: Math.min(1, Math.max(0, played - 1)),
        targetValue: 1,
        actionType: "games" as const,
        icon: "🎱",
      },
      {
        id: "daily_voice",
        title: "Join Voice Room",
        description: "Stay in Voice Rooms for 20 mins.",
        rewardCoins: 5,
        rewardXp: 5,
        rewardActiveness: 5,
        completed: voiceMins >= 20,
        claimed: claimed.has("daily_voice"),
        progressLabel: `${voiceMins}/20`,
        currentValue: voiceMins,
        targetValue: 20,
        actionType: "voice" as const,
        icon: "🎙️",
      },
      {
        id: "daily_spy_win",
        title: "Best Spy",
        description: "Win a match in Who's the Spy.",
        rewardCoins: 5,
        rewardXp: 0,
        rewardActiveness: 10,
        completed: wins >= 1,
        claimed: claimed.has("daily_spy_win"),
        progressLabel: `${Math.min(1, wins)}/1`,
        currentValue: Math.min(1, wins),
        targetValue: 1,
        actionType: "win" as const,
        icon: "🏆",
      },
      {
        id: "daily_omc",
        title: "Play Oh My Card",
        description: "Complete an OMC match.",
        rewardCoins: 5,
        rewardXp: 5,
        rewardActiveness: 5,
        completed: played >= 1,
        claimed: claimed.has("daily_omc"),
        progressLabel: `${Math.min(1, played)}/1`,
        currentValue: Math.min(1, played),
        targetValue: 1,
        actionType: "games" as const,
        icon: "🃏",
      },
      {
        id: "daily_shining_moment",
        title: "Shining Moment",
        description: "Receive 3 Likes on Moments.",
        rewardCoins: 5,
        rewardXp: 0,
        rewardActiveness: 5,
        completed: momentsLikes >= 3,
        claimed: claimed.has("daily_shining_moment"),
        progressLabel: `${momentsLikes}/3`,
        currentValue: momentsLikes,
        targetValue: 3,
        actionType: "chat" as const,
        icon: "✨",
      },
      {
        id: "daily_soulmate",
        title: "Soulmate",
        description: "Have 1 mutual friend.",
        rewardCoins: 0,
        rewardXp: 0,
        rewardActiveness: 5,
        completed: mutualCount >= 1,
        claimed: claimed.has("daily_soulmate"),
        progressLabel: `${mutualCount}/1`,
        currentValue: mutualCount,
        targetValue: 1,
        actionType: "chat" as const,
        icon: "💞",
      },
      {
        id: "daily_happiness",
        title: "Happiness",
        description: "Receive 1 gift.",
        rewardCoins: 0,
        rewardXp: 0,
        rewardActiveness: 5,
        completed: receivedGifts >= 1,
        claimed: claimed.has("daily_happiness"),
        progressLabel: `${receivedGifts}/1`,
        currentValue: receivedGifts,
        targetValue: 1,
        actionType: "gift" as const,
        icon: "💖",
      },
      {
        id: "daily_buy_gold",
        title: "Buy Gold",
        description: "Make 1 gold purchase.",
        rewardCoins: 0,
        rewardXp: 0,
        rewardActiveness: 20,
        completed: hasBoughtGold,
        claimed: claimed.has("daily_buy_gold"),
        progressLabel: `${hasBoughtGold ? 1 : 0}/1`,
        currentValue: hasBoughtGold ? 1 : 0,
        targetValue: 1,
        actionType: "gift" as const,
        icon: "💰",
      },
    ];
  };

  const buildStarterMissionsForPlayer = (rec: GamerProgressData) => {
    const claimed = new Set(rec.starterMissionsClaimed || []);
    const hasCheckIn = Boolean(rec.lastCheckInDate || (rec.streakDays || 0) > 0);
    const hasProfile = Boolean((rec.signature && rec.signature.trim()) || (rec.bio && rec.bio.trim()));
    const hasPlayed = (rec.gamesPlayed || 0) >= 1;
    const hasBffOrInvite =
      Object.keys(rec.relationships || {}).length > 0 ||
      (rec.pendingBffInvites || []).some((inv) => inv.status === "pending");
    const hasGift = (rec.giftsSent?.length || 0) > 0 || (rec.taskProgress?.giftsSentToday || 0) > 0;
    return [
      {
        id: "starter_checkin",
        title: "First Daily Check-In",
        description: "Claim your first daily streak reward",
        rewardCoins: 50,
        rewardXp: 40,
        rewardCharms: 5,
        completed: hasCheckIn,
        claimed: claimed.has("starter_checkin"),
        progressLabel: hasCheckIn ? "1/1" : "0/1",
        icon: "🔥",
        actionType: "checkin" as const,
      },
      {
        id: "starter_profile",
        title: "Write Your Signature",
        description: "Add a short bio or signature on your profile",
        rewardCoins: 40,
        rewardXp: 35,
        rewardCharms: 10,
        completed: hasProfile,
        claimed: claimed.has("starter_profile"),
        progressLabel: hasProfile ? "1/1" : "0/1",
        icon: "✍️",
        actionType: "profile" as const,
      },
      {
        id: "starter_play",
        title: "Play Your First Game",
        description: "Join any live room or complete 1 game round",
        rewardCoins: 60,
        rewardXp: 50,
        rewardCharms: 8,
        completed: hasPlayed,
        claimed: claimed.has("starter_play"),
        progressLabel: hasPlayed ? "1/1" : "0/1",
        icon: "🎮",
        actionType: "play" as const,
      },
      {
        id: "starter_bff",
        title: "Invite a BFF",
        description: "Send or accept a BFF slot bond invite",
        rewardCoins: 60,
        rewardXp: 50,
        rewardCharms: 15,
        completed: hasBffOrInvite,
        claimed: claimed.has("starter_bff"),
        progressLabel: hasBffOrInvite ? "1/1" : "0/1",
        icon: "💞",
        actionType: "bff" as const,
      },
      {
        id: "starter_gift",
        title: "Send a First Gift",
        description: "Send any gift to boost Charm points",
        rewardCoins: 50,
        rewardXp: 40,
        rewardCharms: 20,
        completed: hasGift,
        claimed: claimed.has("starter_gift"),
        progressLabel: hasGift ? "1/1" : "0/1",
        icon: "🎁",
        actionType: "gift" as const,
      },
    ];
  };

  const buildMilestonesForPlayer = (
    rec: GamerProgressData,
    precomputedTasks?: ReturnType<typeof buildTasksForPlayer>
  ) => {
    ensureDailyTaskBag(rec);
    const tasks = precomputedTasks || buildTasksForPlayer(rec);
    const completedCount = tasks.filter((t) => t.completed).length;
    const claimedSet = new Set(rec.taskProgress?.claimedMilestones || []);
    return DAILY_MISSION_MILESTONES.map((m) => ({
      ...m,
      unlocked: completedCount >= m.requiredCount,
      claimed: claimedSet.has(m.id),
    }));
  };

  // Socket tracking
  const socketToClient = new Map<
    WebSocket,
    { userId: string; fullName: string; username?: string; photoUrl?: string; roomId: string | null }
  >();
  const userSockets = new Map<string, Set<WebSocket>>();

  const summarizeGifts = (gifts?: ReceivedGiftRecord[]) => {
    if (!Array.isArray(gifts) || gifts.length === 0) return [];
    const counts = new Map<string, { giftId: string; giftLabel: string; giftIcon: string; count: number }>();
    for (const g of gifts) {
      const existing = counts.get(g.giftId);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(g.giftId, {
          giftId: g.giftId,
          giftLabel: g.giftLabel,
          giftIcon: g.giftIcon,
          count: 1,
        });
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  };

  const formatLeaderboardEntry = (item: GamerProgressData, idx: number) => {
    const rawPhoto = item.photoUrl || "";
    const safePhoto =
      rawPhoto.startsWith("data:") && rawPhoto.length > 4096 ? "" : rawPhoto;
    return {
      rank: idx + 1,
      userId: item.userId,
      luckyId: item.luckyId,
      fullName: item.fullName,
      username: item.username,
      photoUrl: safePhoto,
      hasPhoto: Boolean(rawPhoto),
      country: item.country || "India",
      signature: item.signature || item.bio || "",
      activeTitle: item.activeTitle || "",
      priceTagFlowers: Number(item.priceTagFlowers || 0),
      friendRequiresGift: Boolean(item.friendRequiresGift),
      profileStyle: item.profileStyle || "show_second",
      xp: item.xp,
      level: item.level,
      rankTitle: item.rankTitle,
      wins: item.wins,
      charms: item.charms || 0,
      tokens: item.tokens || 0,
      accountType: item.accountType,
      avatarPreset: item.avatarPreset,
      bio: item.bio,
      partnerName: item.partnerName,
      partnerDays: item.partnerDays || 0,
      giftsCount: item.giftsReceived?.length || 0,
      badges: Array.isArray(item.badges) ? item.badges.slice(0, 8) : [],
      gender: item.gender,
      ageGroup: item.ageGroup,
      voicePreset: item.voicePreset,
      isCompanion: Boolean(item.isCompanion),
      online: Boolean(item.isCompanion) || (userSockets.get(item.userId)?.size || 0) > 0,
    };
  };

  const getLeaderboard = (limitCount = 30, category = "popularity") => {
    const users = hooks.loadUsers();
    for (const u of users) {
      if (u?.userId && !progressMap.has(String(u.userId).toUpperCase())) {
        ensurePlayerProgress(u.userId);
      }
    }
    const all = Array.from(progressMap.values());
    const cat = String(category || "popularity").toLowerCase();
    all.sort((a, b) => {
      if (cat === "vip") {
        return (b.xp * 12 + b.coins * 5) - (a.xp * 12 + a.coins * 5) || b.level - a.level;
      }
      if (cat === "couple" || cat === "bff") {
        const aBonds = Object.values(a.relationships || {}).reduce((s, r) => s + (r.charmScore || 10), 0) + (a.partnerName ? 80 : 0);
        const bBonds = Object.values(b.relationships || {}).reduce((s, r) => s + (r.charmScore || 10), 0) + (b.partnerName ? 80 : 0);
        return bBonds - aBonds || (b.charms || 0) - (a.charms || 0);
      }
      if (cat === "voice") {
        return (b.voiceMinutes || 0) - (a.voiceMinutes || 0) || (b.charms || 0) - (a.charms || 0);
      }
      if (cat === "kbc") {
        return (b.wins || 0) - (a.wins || 0) || (b.xp || 0) - (a.xp || 0);
      }
      // default popularity (charms + xp)
      return ((b.charms || 0) * 3 + b.xp) - ((a.charms || 0) * 3 + a.xp) || b.wins - a.wins;
    });
    return all.slice(0, limitCount).map(formatLeaderboardEntry);
  };

  // =========================================================================
  // Live Party Club & Multiplayer Room Store
  // =========================================================================
  const rooms = new Map<string, PartyRoomState>();

  const seedRoom = (
    roomId: string,
    name: string,
    topic: string,
    category: PartyRoomState["category"],
    theme: RoomThemeId,
    defaultGame: PartyGameType | null,
    companionIds: string[] = []
  ) => {
    const seats = createEmptySeats(8);
    const participants = new Map<string, RoomParticipant>();
    companionIds.forEach((cid, idx) => {
      const comp = COMPANION_PROFILE_MAP.get(cid.toUpperCase());
      if (!comp) return;
      const prog = ensurePlayerProgress(comp.userId);
      const seatTarget = idx + 1;
      if (seats[seatTarget]) {
        seats[seatTarget] = {
          seatIndex: seatTarget,
          userId: prog.userId,
          fullName: prog.fullName,
          username: prog.username,
          photoUrl: prog.photoUrl || comp.photoUrl,
          avatarPreset: prog.avatarPreset,
          muted: false,
          speaking: false,
          audioLevel: 0,
          isCompanion: true,
          voicePreset: comp.voicePreset,
          gender: comp.gender,
        };
      }
      participants.set(prog.userId, {
        userId: prog.userId,
        fullName: prog.fullName,
        username: prog.username,
        photoUrl: prog.photoUrl || comp.photoUrl,
        avatarPreset: prog.avatarPreset,
        level: prog.level,
        rankTitle: prog.rankTitle,
        accountType: "member",
        isCompanion: true,
        voicePreset: comp.voicePreset,
        gender: comp.gender,
      });
    });

    const firstComp = companionIds.length > 0 ? COMPANION_PROFILE_MAP.get(companionIds[0].toUpperCase()) : undefined;
    const seedMessages: PartyChatItem[] = [
      {
        id: `sys_${Date.now()}_${roomId}`,
        userId: "SYSTEM",
        fullName: "IOIS GAMING INDIA",
        level: 99,
        text: `${name} में आपका स्वागत है! 8-सीट माइक पर आएं, थीम बदलें या गेम शुरू करें।`,
        type: "system",
        createdAt: new Date().toISOString(),
      },
    ];
    if (firstComp) {
      const firstProg = ensurePlayerProgress(firstComp.userId);
      seedMessages.push({
        id: `comp_seed_${roomId}`,
        userId: firstProg.userId,
        fullName: firstProg.fullName,
        username: firstProg.username,
        photoUrl: firstProg.photoUrl || firstComp.photoUrl,
        level: firstProg.level,
        text: firstComp.welcomeLines[0],
        type: "chat",
        createdAt: new Date().toISOString(),
      });
    }

    rooms.set(roomId, {
      roomId,
      name,
      topic,
      category,
      theme,
      hostUserId: "IOIS999VK01",
      hostName: "IOIS Official Host",
      isOfficial: true,
      isPrivate: false,
      maxSeats: 8,
      seats,
      participants,
      messages: seedMessages,
      mediaState: {
        title: "IOIS Acoustic Chill Studio",
        trackId: "lofi_focus",
        playing: false,
        updatedBy: "IOIS Host",
        updatedAt: Date.now(),
      },
      gameState: {
        activeGame: defaultGame,
        status: "idle",
        round: 0,
      },
    });
  };

  seedRoom(
    "club-official-voice",
    "IOIS GAMING INDIA Party Club",
    "Starry Castle वॉइस पार्टी, लाइव गिफ्ट्स व मल्टीप्लेयर चिल",
    "voice_party",
    "starry_castle",
    null,
    ["IOIS88AN01", "IOIS00TA02", "IOIS88RY02"]
  );
  seedRoom(
    "club-draw-guess",
    "Draw & Guess Live Studio",
    "कैनवास पर चित्र बनाएं व दोस्तों के साथ सही शब्द पहचानें",
    "entertainment",
    "neon_heart",
    "draw_guess",
    ["IOIS88TN04", "IOIS00TP08", "IOIS10VG13"]
  );
  seedRoom(
    "club-spy-werewolf",
    "Who's the Spy & Space Werewolf",
    "सोशल डिडक्शन अरीना — जासूस पकड़ें या क्रूमेट को बचाएं!",
    "board_games",
    "starry_castle",
    "whos_spy",
    ["IOIS88RY02", "IOIS10KG09", "IOIS00TA05"]
  );
  seedRoom(
    "club-mic-karaoke",
    "Mic Grab Karaoke Stage",
    "लाइव लिरिक्स स्पॉटलाइट, चियरिंग व म्यूजिक पार्टी",
    "voice_party",
    "neon_heart",
    "mic_grab",
    ["IOIS88MR05", "IOIS00TA07", "IOIS10RG10"]
  );
  seedRoom(
    "club-cinema-royal",
    "IOIS Watch Party & Board Lounge",
    "YouTube वॉच पार्टी, Ludo Dice, Gobang, BOMB Cats व Oh My Card",
    "entertainment",
    "cinema_watch",
    "gobang",
    ["IOIS00TA04", "IOIS10VG11", "IOIS00TG03"]
  );
  seedRoom(
    "club-quiz-champs",
    "Quiz Battle & Brain Sprint",
    "लाइव हिंदी GK, विज्ञान, कंप्यूटर और तेज़ दिमाग़ चैंपियनशिप",
    "quiz_club",
    "royal_celebration",
    "quiz_battle",
    ["IOIS88KV03", "IOIS00TP10", "IOIS10AG08"]
  );
  seedRoom(
    "club-ludo-cards",
    "Ludo Dice & Oh My Card Lounge",
    "30-स्टेप डाइस रेस, Oh My Card +2 और Tic-Tac-Toe 1v1 मुकाबले",
    "board_games",
    "starry_castle",
    "ludo_dice",
    ["IOIS00TP09", "IOIS10RG12", "IOIS10RG14"]
  );
  seedRoom(
    "club-kbc-hotseat",
    "कौन बनेगा IOIS COINS WINNER 🏆 (3D Studio)",
    "कंप्यूटर महाशय Live GK Q&A · Digital 3D Voice Seat पकड़ें और IOIS Coins जीतें!",
    "quiz_club",
    "kbc_studio",
    "kbc_crorepati",
    ["IOIS10VG15", "IOIS88AN01", "IOIS00TA06"]
  );

  // Warm live external Trivia & Draw words caches on engine startup
  refreshLiveTriviaCache().catch(() => {});
  refreshLiveDrawWordsCache().catch(() => {});

  let activeErrorCapture: ((msg: string) => void) | null = null;
  const sendWs = (ws: WebSocket | null | undefined, event: string, payload: any) => {
    if (event === "error:notice" && payload?.message && activeErrorCapture) {
      activeErrorCapture(String(payload.message));
    }
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, payload }));
    }
  };

  const pickQuizQuestion = () => {
    const livePool = getCachedLiveTrivia();
    if (livePool.length < 5) {
      refreshLiveTriviaCache().catch(() => {});
    }
    if (livePool.length > 0 && Math.random() < 0.6) {
      return livePool[crypto.randomInt(0, livePool.length)];
    }
    return QUIZ_BANK[crypto.randomInt(0, QUIZ_BANK.length)];
  };

  const pickDrawWord = () => {
    const liveWords = getCachedLiveDrawWords();
    if (liveWords.length < 4) {
      refreshLiveDrawWordsCache().catch(() => {});
    }
    if (liveWords.length > 0 && Math.random() < 0.55) {
      return liveWords[crypto.randomInt(0, liveWords.length)];
    }
    return DRAW_WORDS[crypto.randomInt(0, DRAW_WORDS.length)];
  };

  const pickCompanionsForGame = (
    count: number,
    preferFemale = true,
    excludeUids: Set<string> = new Set()
  ): LiveCompanionSeed[] => {
    const sorted = [...LIVE_COMPANION_PROFILES].sort((a, b) => {
      if (preferFemale && a.gender !== b.gender) return a.gender === "female" ? -1 : 1;
      return 0;
    });
    const chosen: LiveCompanionSeed[] = [];
    for (const c of sorted) {
      if (excludeUids.has(c.userId.toUpperCase())) continue;
      chosen.push(c);
      if (chosen.length >= count) break;
    }
    return chosen;
  };

  const serializeRoomSummary = (r: PartyRoomState) => ({
    roomId: r.roomId,
    name: r.name,
    topic: r.topic,
    category: r.category,
    theme: r.theme,
    hostName: r.hostName,
    hostUserId: r.hostUserId,
    isOfficial: r.isOfficial,
    isPrivate: r.isPrivate,
    activePlayers: r.participants.size,
    activeSpeakers: r.seats.filter((s) => Boolean(s.userId)).length,
    maxSeats: r.maxSeats,
    activeGame: r.gameState.activeGame,
  });

  const serializeRoomDetail = (r: PartyRoomState) => {
    const gs = r.gameState;
    const safeGameState: any = {
      activeGame: gs.activeGame,
      status: gs.status,
      round: gs.round,
      winnerUserId: gs.winnerUserId,
      winnerName: gs.winnerName,
      summaryText: gs.summaryText,
      ttt: gs.ttt,
      dice: gs.dice,
      gobang: gs.gobang,
      micGrab: gs.micGrab,
      ohMyCard: gs.ohMyCard,
      colorArena: gs.colorArena,
      quiz: gs.quiz
        ? {
            questionIndex: gs.quiz.questionIndex,
            totalQuestions: gs.quiz.totalQuestions,
            questionId: gs.quiz.questionId,
            question: gs.quiz.question,
            options: gs.quiz.options,
            roundEndsAt: gs.quiz.roundEndsAt,
            scores: Object.values(gs.quiz.scores).sort((a, b) => b.score - a.score),
            answeredThisRound: gs.quiz.answeredThisRound,
            revealCorrectIndex: gs.quiz.revealCorrectIndex ?? null,
          }
        : undefined,
      drawGuess: gs.drawGuess
        ? {
            drawerUserId: gs.drawGuess.drawerUserId,
            drawerName: gs.drawGuess.drawerName,
            wordHint: gs.drawGuess.wordHint,
            wordLength: gs.drawGuess.wordLength,
            roundEndsAt: gs.drawGuess.roundEndsAt,
            strokes: gs.drawGuess.strokes,
            guessedUserIds: gs.drawGuess.guessedUserIds,
            revealedWord: gs.status === "finished" ? gs.drawGuess.secretWord : gs.drawGuess.revealedWord,
            scores: Object.values(gs.drawGuess.scores).sort((a, b) => b.score - a.score),
          }
        : undefined,
      whosSpy: gs.whosSpy
        ? {
            phase: gs.whosSpy.phase,
            round: gs.whosSpy.round,
            players: gs.whosSpy.players.map((p) => ({
              userId: p.userId,
              fullName: p.fullName,
              seatNo: p.seatNo,
              alive: p.alive,
              isBot: p.isBot,
              clue: p.clue,
              votes: p.votes,
              roleReveal: gs.whosSpy!.phase === "result" ? p.role : undefined,
            })),
            turnIndex: gs.whosSpy.turnIndex,
            turnEndsAt: gs.whosSpy.turnEndsAt,
            civilianWordReveal: gs.whosSpy.phase === "result" ? gs.whosSpy.civilianWord : undefined,
            spyWordReveal: gs.whosSpy.phase === "result" ? gs.whosSpy.spyWord : undefined,
            votedBy: gs.whosSpy.votedBy,
          }
        : undefined,
      spaceWerewolf: gs.spaceWerewolf
        ? {
            phase: gs.spaceWerewolf.phase,
            round: gs.spaceWerewolf.round,
            players: gs.spaceWerewolf.players.map((p) => ({
              seatNo: p.seatNo,
              userId: p.userId,
              fullName: p.fullName,
              alive: p.alive,
              isBot: p.isBot,
              votes: p.votes,
              avatarPreset: p.avatarPreset,
              roleReveal: gs.spaceWerewolf!.phase === "result" || !p.alive ? p.role : undefined,
            })),
            lastNightEvent: gs.spaceWerewolf.lastNightEvent,
            inspectedHint: gs.spaceWerewolf.inspectedHint,
            votedBy: gs.spaceWerewolf.votedBy,
            endsAt: gs.spaceWerewolf.endsAt,
          }
        : undefined,
      bombCats: gs.bombCats
        ? {
            players: gs.bombCats.players,
            holderIndex: gs.bombCats.holderIndex,
            fusePercent: Math.max(8, Math.round((gs.bombCats.ticksLeft / Math.max(1, gs.bombCats.maxTicks)) * 100)),
            roundEvent: gs.bombCats.roundEvent,
          }
        : undefined,
      tileConnect: gs.tileConnect
        ? {
            tiles: gs.tileConnect.tiles,
            selectedByUser: gs.tileConnect.selectedByUser,
            scores: Object.values(gs.tileConnect.scores).sort((a, b) => b.score - a.score),
            lastEvent: gs.tileConnect.lastEvent,
            startedAt: gs.tileConnect.startedAt,
          }
        : undefined,
      reflexMath: gs.reflexMath
        ? {
            endsAt: gs.reflexMath.endsAt,
            startedAt: gs.reflexMath.startedAt,
            lastEvent: gs.reflexMath.lastEvent,
            scores: Object.values(gs.reflexMath.scores).sort((a, b) => b.score - a.score),
            questionsByUser: Object.fromEntries(
              Object.entries(gs.reflexMath.questionsByUser).map(([k, q]) => [
                k,
                { questionId: q.questionId, prompt: q.prompt, options: q.options },
              ])
            ),
          }
        : undefined,
      kbc: gs.kbc
        ? {
            playerUserId: gs.kbc.playerUserId,
            playerName: gs.kbc.playerName,
            currentStep: gs.kbc.currentStep,
            prizeLadder: KBC_PRIZE_LADDER,
            guaranteedLabel: gs.kbc.guaranteedLabel,
            guaranteedCoins: gs.kbc.guaranteedCoins,
            currentWonLabel: gs.kbc.currentWonLabel,
            currentWonCoins: gs.kbc.currentWonCoins,
            questionId: gs.kbc.questionId,
            category: gs.kbc.category,
            difficulty: gs.kbc.difficulty,
            questionSource: gs.kbc.questionSource || "curated_gk",
            question: gs.kbc.question,
            options: gs.kbc.options,
            phase: gs.kbc.phase,
            lockedIndex: gs.kbc.lockedIndex,
            revealCorrectIndex:
              gs.kbc.phase === "revealed_correct" ||
              gs.kbc.phase === "won_crorepati" ||
              gs.kbc.phase === "lost" ||
              gs.kbc.phase === "quit"
                ? gs.kbc.correctIndex
                : null,
            eliminatedIndices: gs.kbc.eliminatedIndices,
            audiencePoll: gs.kbc.audiencePoll,
            audienceVotesCount: Object.keys(gs.kbc.audienceVotes).length,
            audienceVotedUsers: Object.keys(gs.kbc.audienceVotes),
            expertHint: gs.kbc.expertHint,
            lifelines: gs.kbc.lifelines,
            timerEndsAt: gs.kbc.timerEndsAt,
            lastEvent: gs.kbc.lastEvent,
            hostDialogue: gs.kbc.hostDialogue || gs.kbc.lastEvent,
            instantCoinsEarned: gs.kbc.instantCoinsEarned || 0,
          }
        : undefined,
    };

    return {
      ...serializeRoomSummary(r),
      inviteCode: r.inviteCode,
      seats: r.seats,
      participants: Array.from(r.participants.values()),
      messages: r.messages.slice(-60),
      mediaState: r.mediaState,
      gameState: safeGameState,
    };
  };

  const broadcastToRoom = (roomId: string, event: string, payload: any, excludeWs?: WebSocket | null) => {
    const room = rooms.get(roomId);
    if (!room) return;
    for (const uid of room.participants.keys()) {
      const sockets = userSockets.get(uid);
      if (!sockets) continue;
      for (const s of sockets) {
        if (s !== excludeWs) {
          sendWs(s, event, payload);
        }
      }
    }
  };

  const sendToUser = (userId: string, event: string, payload: any) => {
    const sockets = userSockets.get(userId.toUpperCase());
    if (!sockets) return;
    for (const s of sockets) {
      sendWs(s, event, payload);
    }
  };

  const broadcastPresenceUpdate = (userId: string, online: boolean, fullName?: string) => {
    const cleanUid = String(userId || "").trim().toUpperCase();
    if (!cleanUid) return;
    const payload = {
      userId: cleanUid,
      online,
      ...(fullName ? { fullName } : {}),
      timestamp: Date.now(),
    };
    for (const [ws] of socketToClient.entries()) {
      sendWs(ws, "presence:update", payload);
    }
  };

  const broadcastRoomsDirectory = () => {
    const list = Array.from(rooms.values())
      .filter((r) => !r.isPrivate)
      .map(serializeRoomSummary);
    for (const [ws] of socketToClient.entries()) {
      sendWs(ws, "rooms:list", { rooms: list });
    }
  };

  const broadcastPlayerGrowth = (userId: string, leveledUp = false) => {
    const prog = ensurePlayerProgress(userId);
    const tasks = buildTasksForPlayer(prog);
    const milestones = buildMilestonesForPlayer(prog, tasks);
    const missionResetAt = getNextISTMidnightIso();
    const sockets = userSockets.get(userId.toUpperCase());
    if (sockets) {
      for (const s of sockets) {
        sendWs(s, "player:growth", { progress: prog, tasks, milestones, missionResetAt, leveledUp });
      }
    }
  };

  const broadcastLeaderboard = () => {
    const lb = getLeaderboard(25);
    for (const [ws] of socketToClient.entries()) {
      sendWs(ws, "leaderboard:update", { leaderboard: lb });
    }
  };

  const appendRoomMessage = (room: PartyRoomState, msg: PartyChatItem) => {
    room.messages.push(msg);
    if (room.messages.length > 80) {
      room.messages = room.messages.slice(-80);
    }
    broadcastToRoom(room.roomId, "chat:message", msg);
  };

  const lastCompanionReplyAt = new Map<string, number>();

  const triggerCompanionVoiceAndChat = (
    room: PartyRoomState,
    companionUid: string,
    senderName: string,
    incomingMessage: string,
    mode: "room" | "gift" | "welcome"
  ) => {
    const cleanCompUid = companionUid.toUpperCase();
    const comp = COMPANION_PROFILE_MAP.get(cleanCompUid);
    if (!comp) return;
    const now = Date.now();
    const lastAt = lastCompanionReplyAt.get(room.roomId) || 0;
    if (mode === "room" && now - lastAt < 3500) return;
    lastCompanionReplyAt.set(room.roomId, now);

    setTimeout(async () => {
      try {
        const compProg = ensurePlayerProgress(comp.userId);
        const recentMessages = room.messages
          .filter((m) => m.type === "chat")
          .slice(-6)
          .map((m) => `${m.fullName}: ${m.text}`);
        let replyText: string | null = null;
        if (hooks.generateCompanionReply) {
          replyText = await hooks.generateCompanionReply({
            companionName: comp.fullName,
            personality: comp.persona,
            gender: comp.gender,
            ageGroup: comp.ageGroup,
            persona: comp.persona,
            senderName,
            message: incomingMessage,
            userMessage: incomingMessage,
            recentMessages,
            roomName: room.name,
            gameTitle: room.gameState.activeGame || undefined,
            mode,
            contextKind: mode === "welcome" ? "join" : mode,
          });
        }
        if (!replyText) {
          const bank =
            mode === "gift"
              ? comp.giftLines
              : mode === "welcome"
              ? comp.welcomeLines
              : comp.casualLines;
          replyText = bank[crypto.randomInt(0, bank.length)];
        }

        appendRoomMessage(room, {
          id: `cmsg_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
          userId: compProg.userId,
          fullName: compProg.fullName,
          username: compProg.username,
          photoUrl: compProg.photoUrl || comp.photoUrl,
          level: compProg.level,
          text: replyText,
          type: "chat",
          createdAt: new Date().toISOString(),
        });

        const compSeat = room.seats.find((s) => s.userId?.toUpperCase() === compProg.userId);
        if (compSeat && !compSeat.muted) {
          compSeat.speaking = true;
          compSeat.audioLevel = 76;
          compSeat.lastSpokeAt = Date.now();
          broadcastToRoom(room.roomId, "voice:speaking", {
            roomId: room.roomId,
            userId: compProg.userId,
            seatIndex: compSeat.seatIndex,
            speaking: true,
            audioLevel: 76,
            lastSpokeAt: compSeat.lastSpokeAt,
          });
          setTimeout(() => {
            if (compSeat.userId?.toUpperCase() === compProg.userId && compSeat.speaking) {
              compSeat.speaking = false;
              compSeat.audioLevel = 0;
              broadcastToRoom(room.roomId, "voice:speaking", {
                roomId: room.roomId,
                userId: compProg.userId,
                seatIndex: compSeat.seatIndex,
                speaking: false,
                audioLevel: 0,
                lastSpokeAt: compSeat.lastSpokeAt || Date.now(),
              });
            }
          }, 3200);
        }

        broadcastToRoom(room.roomId, "companion:voice", {
          roomId: room.roomId,
          userId: compProg.userId,
          fullName: compProg.fullName,
          ageGroup: comp.ageGroup,
          text: replyText,
          voicePreset: comp.voicePreset,
        });
      } catch {
        // silent fail on ambient companion turn
      }
    }, mode === "welcome" ? 650 : 450);
  };

  // Subtle ambient live room presence when real players are inside a room
  setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      const hasHumanParticipant = Array.from(room.participants.values()).some(
        (p) => !p.isCompanion && !isCompanionUserId(p.userId)
      );
      if (!hasHumanParticipant) continue;
      const lastAt = lastCompanionReplyAt.get(room.roomId) || 0;
      if (now - lastAt < 28_000) continue;
      const lastMsg = room.messages[room.messages.length - 1];
      if (lastMsg && now - new Date(lastMsg.createdAt).getTime() < 22_000) continue;
      const seatedCompanions = room.seats.filter(
        (s) => s.userId && !s.muted && (s.isCompanion || isCompanionUserId(s.userId))
      );
      if (seatedCompanions.length === 0) continue;
      const pickedSeat = seatedCompanions[crypto.randomInt(0, seatedCompanions.length)];
      if (!pickedSeat.userId) continue;
      const human = Array.from(room.participants.values()).find(
        (p) => !p.isCompanion && !isCompanionUserId(p.userId)
      );
      triggerCompanionVoiceAndChat(
        room,
        pickedSeat.userId,
        human?.fullName || "Friends",
        room.mediaState.playing
          ? `Listening to ${room.mediaState.title}`
          : room.gameState.activeGame
          ? `Hanging out while playing ${room.gameState.activeGame}`
          : "Chilling in voice room",
        "room"
      );
    }
  }, 26_000);

  const leaveCurrentRoom = (ws: WebSocket | null) => {
    if (!ws) return;
    const client = socketToClient.get(ws);
    if (!client || !client.roomId) return;
    const room = rooms.get(client.roomId);
    const oldRoomId = client.roomId;
    client.roomId = null;
    if (!room) return;

    const uid = client.userId.toUpperCase();
    const hasAnotherSocketInRoom = Array.from(userSockets.get(uid) || []).some((otherWs) => {
      if (otherWs === ws) return false;
      const otherMeta = socketToClient.get(otherWs);
      return otherMeta?.roomId === oldRoomId;
    });

    if (!hasAnotherSocketInRoom) {
      room.participants.delete(uid);
      for (const seat of room.seats) {
        if (seat.userId === uid) {
          seat.userId = null;
          seat.fullName = undefined;
          seat.username = undefined;
          seat.photoUrl = undefined;
          seat.avatarPreset = undefined;
          seat.muted = false;
          seat.speaking = false;
          seat.audioLevel = 0;
          seat.lastSpokeAt = undefined;
        }
      }
      if (room.hostUserId === uid && !room.isOfficial) {
        const nextHost = Array.from(room.participants.values())[0];
        if (nextHost) {
          room.hostUserId = nextHost.userId;
          room.hostName = nextHost.fullName;
        }
      }
      broadcastToRoom(oldRoomId, "room:state", serializeRoomDetail(room));
      broadcastRoomsDirectory();
    }
  };

  const clearRoomTimers = (room: PartyRoomState) => {
    if (room.quizTimer) clearTimeout(room.quizTimer);
    if (room.colorTimer) clearTimeout(room.colorTimer);
    if (room.auxTimer) {
      clearTimeout(room.auxTimer);
      clearInterval(room.auxTimer as any);
    }
    room.quizTimer = undefined;
    room.colorTimer = undefined;
    room.auxTimer = undefined;
  };

  const buildMathQuestion = () => {
    const ops = ["+", "-", "×"] as const;
    const op = ops[crypto.randomInt(0, ops.length)];
    const a = crypto.randomInt(3, 18);
    const b = crypto.randomInt(2, 13);
    const bigA = op === "-" ? Math.max(a, b) + 4 : a;
    const correctAnswer = op === "+" ? bigA + b : op === "-" ? bigA - b : bigA * b;
    const opts = new Set<number>([correctAnswer]);
    while (opts.size < 4) {
      const candidate = Math.max(1, correctAnswer + crypto.randomInt(-6, 7));
      opts.add(candidate);
    }
    const shuffled = Array.from(opts).sort(() => Math.random() - 0.5);
    return {
      questionId: `mq_${Date.now()}_${crypto.randomInt(1000, 9999)}`,
      prompt: `${bigA} ${op} ${b} = ?`,
      options: shuffled,
      correctAnswer,
    };
  };

  const finishReflexMathGame = (room: PartyRoomState) => {
    const rm = room.gameState.reflexMath;
    if (!rm || room.gameState.activeGame !== "reflex_math" || room.gameState.status !== "playing") {
      return;
    }
    if (room.auxTimer) {
      clearInterval(room.auxTimer as any);
      room.auxTimer = undefined;
    }
    const ranked = Object.values(rm.scores).sort((a, b) => b.score - a.score);
    const winner = ranked[0];
    room.gameState.status = "finished";
    room.gameState.winnerUserId = winner?.userId || null;
    room.gameState.winnerName = winner?.fullName || null;
    room.gameState.summaryText = winner
      ? `⚡ Speed Math Sprint समाप्त! विजेता: ${winner.fullName} (${winner.score} pts)`
      : "⚡ Speed Math Sprint समाप्त!";
    rm.lastEvent = room.gameState.summaryText;

    for (const sc of ranked) {
      if (sc.isBot || isCompanionUserId(sc.userId)) continue;
      const isWinner = winner && sc.userId === winner.userId;
      const xpEarned = Math.max(18, Math.min(60, Math.round(sc.score / 6) + (isWinner ? 20 : 12)));
      const coinsEarned = Math.max(12, Math.min(48, Math.round(sc.score / 8) + (isWinner ? 15 : 8)));
      const res = awardPlayerProgress(sc.userId, {
        xpDelta: xpEarned,
        coinsDelta: coinsEarned,
        isWin: Boolean(isWinner || sc.score >= 100),
        isGamePlayed: true,
        badge: sc.score >= 180 ? "fast_thinker" : undefined,
      });
      broadcastPlayerGrowth(sc.userId, res.leveledUp);
    }
    broadcastLeaderboard();
    broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
  };

  // =========================================================================
  // Kaun Banega IOIS COINS WINNER (KBC) Hot Seat Engine Helpers
  // =========================================================================
  const pickKbcQuestion = (
    stepZeroBased: number,
    usedIds: string[]
  ): KbcQuestionItem & { source: KbcQuestionSource } => {
    const targetTier = getTierForKbcStep(stepZeroBased);
    const liveQ = popLiveKbcQuestionFromPool(targetTier, usedIds);
    if (liveQ) {
      return liveQ;
    }
    refillLiveKbcTierPool(targetTier).catch(() => {});
    const poolByTier = KBC_QUESTION_BANK.filter((q) => q.tier === targetTier && !usedIds.includes(q.id));
    if (poolByTier.length > 0) {
      return { ...poolByTier[crypto.randomInt(0, poolByTier.length)], source: "curated_gk" };
    }
    const fallbackTier = KBC_QUESTION_BANK.filter((q) => q.tier === targetTier);
    if (fallbackTier.length > 0) {
      return { ...fallbackTier[crypto.randomInt(0, fallbackTier.length)], source: "curated_gk" };
    }
    return { ...KBC_QUESTION_BANK[crypto.randomInt(0, KBC_QUESTION_BANK.length)], source: "curated_gk" };
  };

  const resolveKbcQuestionSmart = async (
    stepZeroBased: number,
    usedIds: string[]
  ): Promise<KbcQuestionItem & { source: KbcQuestionSource }> => {
    const targetTier = getTierForKbcStep(stepZeroBased);
    const immediate = popLiveKbcQuestionFromPool(targetTier, usedIds);
    if (immediate) return immediate;

    await Promise.race([
      refillLiveKbcTierPool(targetTier),
      new Promise<void>((r) => setTimeout(r, 1200)),
    ]);
    return pickKbcQuestion(stepZeroBased, usedIds);
  };

  const getKbcTimerDurationMs = (stepZeroBased: number): number | null => {
    if (stepZeroBased < 5) return 45000;
    if (stepZeroBased < 10) return 60000;
    return null; // Unlimited time above Padav #2 (Q11 - Q15)
  };

  const settleKbcOutcome = (
    room: PartyRoomState,
    outcome: "won_crorepati" | "lost" | "quit"
  ) => {
    const kbc = room.gameState.kbc;
    if (!kbc || kbc.rewardsSettled) return;
    kbc.rewardsSettled = true;
    kbc.phase = outcome;
    kbc.revealCorrectIndex = kbc.correctIndex;
    kbc.timerEndsAt = null;
    if (room.quizTimer) {
      clearTimeout(room.quizTimer);
      room.quizTimer = undefined;
    }

    const wonCoins =
      outcome === "won_crorepati"
        ? KBC_PRIZE_LADDER[14].coinsReward
        : outcome === "quit"
        ? kbc.currentWonCoins
        : kbc.guaranteedCoins;
    const wonLabel =
      outcome === "won_crorepati"
        ? KBC_PRIZE_LADDER[14].amountLabel
        : outcome === "quit"
        ? kbc.currentWonLabel
        : kbc.guaranteedLabel;

    kbc.currentWonCoins = wonCoins;
    kbc.currentWonLabel = wonLabel;
    room.gameState.status = "finished";
    room.gameState.winnerUserId = wonCoins > 0 || kbc.instantCoinsEarned > 0 ? kbc.playerUserId : null;
    room.gameState.winnerName = wonCoins > 0 || kbc.instantCoinsEarned > 0 ? kbc.playerName : null;

    const correctLetter = ["A", "B", "C", "D"][kbc.correctIndex];
    if (outcome === "won_crorepati") {
      kbc.lastEvent = `🏆 अद्भुत! ${kbc.playerName} बने हैं 'कौन बनेगा IOIS COINS WINNER' महा-विजेता (+${wonCoins} Coins)!`;
      kbc.hostDialogue = `अविश्वसनीय! अकल्पनीय! अद्भुत! देवियों और सज्जनों, ${kbc.playerName} ने 15वें पड़ाव पर विजय प्राप्त कर ली है और बन गए हैं कौन बनेगा IOIS COINS WINNER! पूरे ${wonLabel} की शानदार जीत!`;
      room.gameState.summaryText = kbc.lastEvent;
      broadcastToRoom(room.roomId, "room:effect", {
        id: `fx_kbc_win_${Date.now()}`,
        userId: kbc.playerUserId,
        fullName: kbc.playerName,
        effectType: "confetti",
        emoji: "🏆",
        label: "IOIS COINS WINNER 🏆!",
        createdAt: new Date().toISOString(),
      });
    } else if (outcome === "quit") {
      kbc.lastEvent = `🤝 ${kbc.playerName} ने गेम क्विट कर ${wonLabel} (+${wonCoins} Coins) सुरक्षित जीते!`;
      kbc.hostDialogue = `बेहद समझदारी भरा निर्णय! आपने ${wonLabel} सुरक्षित जीत लिए हैं। कंप्यूटर महाशय, डिजिटल कॉइन्स सर्टिफिकेट जारी किया जाए — बहुत-बहुत शुभकामनाएँ!`;
      room.gameState.summaryText = kbc.lastEvent;
    } else {
      kbc.lastEvent =
        wonCoins > 0
          ? `गलत जवाब! सही उत्तर विकल्प ${correctLetter} था। पड़ाव सुरक्षा से ${kbc.playerName} ने ${wonLabel} जीते!`
          : `गलत जवाब! सही उत्तर विकल्प ${correctLetter} था। पर सही जवाबों से आपने +${kbc.instantCoinsEarned} Coins कमाए!`;
      kbc.hostDialogue =
        wonCoins > 0
          ? `ओह हो हो... अत्यंत खेद के साथ कहना पड़ रहा है कि सही उत्तर विकल्प ${correctLetter} था। परंतु सुरक्षित पड़ाव से आपने ${wonLabel} अवश्य जीते हैं!`
          : `अफ़सोस, यह उत्तर सही नहीं है — सही जवाब विकल्प ${correctLetter} था। कोई बात नहीं, आपने +${kbc.instantCoinsEarned} लाइव GK कॉइन्स अर्जित किए, अगली सीट आपका इंतज़ार कर रही है!`;
      room.gameState.summaryText = kbc.lastEvent;
    }

    const xpEarned = Math.max(15, Math.min(200, kbc.currentStep * 12 + (outcome === "won_crorepati" ? 75 : 15)));
    const res = awardPlayerProgress(kbc.playerUserId, {
      xpDelta: xpEarned,
      coinsDelta: wonCoins,
      isWin: outcome === "won_crorepati" || kbc.currentStep >= 5,
      isGamePlayed: true,
      badge:
        outcome === "won_crorepati"
          ? "kbc_crorepati"
          : kbc.currentStep >= 10
          ? "kbc_champion"
          : undefined,
    });
    broadcastPlayerGrowth(kbc.playerUserId, res.leveledUp);
    broadcastLeaderboard();
    appendRoomMessage(room, {
      id: `sys_${Date.now()}_kbc_end`,
      userId: "SYSTEM",
      fullName: "कंप्यूटर महाशय (KBC Host)",
      level: 99,
      text: kbc.lastEvent,
      type: "system",
      createdAt: new Date().toISOString(),
    });
    broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
  };

  const scheduleKbcTimer = (room: PartyRoomState) => {
    if (room.quizTimer) {
      clearTimeout(room.quizTimer);
      room.quizTimer = undefined;
    }
    const kbc = room.gameState.kbc;
    if (!kbc || room.gameState.activeGame !== "kbc_crorepati" || kbc.phase !== "playing" || !kbc.timerEndsAt) {
      return;
    }
    const delay = Math.max(250, kbc.timerEndsAt - Date.now());
    room.quizTimer = setTimeout(() => {
      const current = room.gameState.kbc;
      if (!current || room.gameState.activeGame !== "kbc_crorepati" || current.phase !== "playing") {
        return;
      }
      current.lastEvent = `⏱️ समय समाप्त! घड़ीजी ने खेल यहीं रोक दिया।`;
      settleKbcOutcome(room, "lost");
    }, delay);
  };

  const startKbcHotSeatRound = (
    room: PartyRoomState,
    uid: string,
    prog: GamerProgressData
  ) => {
    clearRoomTimers(room);
    const firstQ = pickKbcQuestion(0, []);
    const duration = getKbcTimerDurationMs(0);
    const introDialogue = `देवियों और सज्जनों, नमस्कार! 'कौन बनेगा IOIS COINS WINNER' के डिजिटल 3D मंच पर आपका हार्दिक स्वागत है! आज हॉट सीट पर विराजमान हैं ${prog.fullName}। कंप्यूटर महाशय, 10 IOIS Coins का पहला प्रश्न स्क्रीन पर प्रस्तुत किया जाए!`;
    room.gameState = {
      activeGame: "kbc_crorepati",
      status: "playing",
      round: (room.gameState.round || 0) + 1,
      winnerUserId: null,
      winnerName: null,
      summaryText: `🎙️ हॉट सीट पर हैं ${prog.fullName} — पहला प्रश्न 10 IOIS Coins के लिए!`,
      kbc: {
        playerUserId: uid,
        playerName: prog.fullName,
        currentStep: 0,
        guaranteedLabel: "0 IOIS Coins",
        guaranteedCoins: 0,
        currentWonLabel: "0 IOIS Coins",
        currentWonCoins: 0,
        questionId: firstQ.id,
        category: firstQ.category,
        difficulty: firstQ.tier,
        questionSource: firstQ.source,
        question: firstQ.question,
        options: firstQ.options,
        correctIndex: firstQ.correctIndex,
        hint: firstQ.hint,
        usedQuestionIds: [firstQ.id],
        phase: "playing",
        lockedIndex: null,
        revealCorrectIndex: null,
        eliminatedIndices: [],
        audiencePoll: null,
        audienceVotes: {},
        expertHint: null,
        lifelines: {
          fiftyFifty: true,
          audiencePoll: true,
          phoneFriend: true,
          flipQuestion: true,
        },
        timerEndsAt: duration ? Date.now() + duration : null,
        lastEvent: `🎙️ ${prog.fullName} आ चुके हैं डिजिटल 3D हॉट सीट पर — खेल शुरू!`,
        hostDialogue: introDialogue,
        instantCoinsEarned: 0,
      },
    };
    appendRoomMessage(room, {
      id: `sys_${Date.now()}_kbc_start`,
      userId: "SYSTEM",
      fullName: "कंप्यूटर महाशय (KBC Host)",
      level: 99,
      text: introDialogue,
      type: "system",
      createdAt: new Date().toISOString(),
    });
    broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
    scheduleKbcTimer(room);

    // Warm next live GK questions in background immediately
    resolveKbcQuestionSmart(1, [firstQ.id]).catch(() => {});
  };

  // =========================================================================
  // Bot Turn Drivers for Seamless Solo + Multiplayer Play
  // =========================================================================
  const pickTttBotCell = (board: Array<"X" | "O" | null>): number | null => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];
    // 1. Win if possible
    for (const [a, b, c] of lines) {
      const vals = [board[a], board[b], board[c]];
      if (vals.filter((v) => v === "O").length === 2 && vals.includes(null)) {
        return [a, b, c][vals.indexOf(null)];
      }
    }
    // 2. Block human X
    for (const [a, b, c] of lines) {
      const vals = [board[a], board[b], board[c]];
      if (vals.filter((v) => v === "X").length === 2 && vals.includes(null)) {
        return [a, b, c][vals.indexOf(null)];
      }
    }
    // 3. Center, then corners, then edges
    if (board[4] === null) return 4;
    const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
    if (corners.length > 0) return corners[crypto.randomInt(0, corners.length)];
    const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
    return empty.length > 0 ? empty[crypto.randomInt(0, empty.length)] : null;
  };

  const pickGobangBotCell = (
    board: Array<"B" | "W" | null>,
    size: number,
    lastHumanIdx: number
  ): number | undefined => {
    const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
    if (empty.length === 0) return undefined;

    // 1. Immediate win for W
    for (const cell of empty) {
      board[cell] = "W";
      const won = checkGobangWin(board, size);
      board[cell] = null;
      if (won) return cell;
    }

    // 2. Immediate block for B
    for (const cell of empty) {
      board[cell] = "B";
      const threat = checkGobangWin(board, size);
      board[cell] = null;
      if (threat) return cell;
    }

    // 3. Score candidates near existing stones (blocks 3-in-a-row or builds W streaks)
    const dirs = [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ];
    const lineStrength = (idx: number, stone: "B" | "W") => {
      const r0 = Math.floor(idx / size);
      const c0 = idx % size;
      let best = 0;
      for (const [dr, dc] of dirs) {
        let count = 1;
        let openEnds = 0;
        for (const sign of [1, -1]) {
          for (let step = 1; step < 5; step++) {
            const nr = r0 + dr * step * sign;
            const nc = c0 + dc * step * sign;
            if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
            const val = board[nr * size + nc];
            if (val === stone) {
              count++;
            } else {
              if (val === null) openEnds++;
              break;
            }
          }
        }
        const score = count * count * 10 + openEnds * 4;
        if (score > best) best = score;
      }
      return best;
    };

    let bestCell = empty[0];
    let bestScore = -1;
    const hr = Math.floor(lastHumanIdx / size);
    const hc = lastHumanIdx % size;
    for (const cell of empty) {
      const r = Math.floor(cell / size);
      const c = cell % size;
      const dist = Math.abs(r - hr) + Math.abs(c - hc);
      const attack = lineStrength(cell, "W");
      const defend = lineStrength(cell, "B") * 1.1;
      const proximity = Math.max(0, 6 - dist);
      const score = attack + defend + proximity;
      if (score > bestScore) {
        bestScore = score;
        bestCell = cell;
      }
    }
    return bestCell;
  };

  const resolveSpyVoting = (room: PartyRoomState) => {
    const spy = room.gameState.whosSpy;
    if (!spy || room.gameState.activeGame !== "whos_spy" || spy.phase !== "voting") return;
    if (room.auxTimer) {
      clearTimeout(room.auxTimer);
      room.auxTimer = undefined;
    }
    // Let alive bots cast votes if not yet resolved
    const totalBotVotesCast = spy.players.reduce((s, p) => s + p.votes, 0) - spy.votedBy.length;
    if (totalBotVotesCast <= 0) {
      spy.players.forEach((b) => {
        if (b.isBot && b.alive) {
          const cands = spy.players.filter((c) => c.alive && c.userId !== b.userId);
          const pick = cands[crypto.randomInt(0, cands.length)];
          if (pick) pick.votes += 1;
        }
      });
    }
    const sorted = [...spy.players.filter((x) => x.alive)].sort((a, b) => b.votes - a.votes);
    const eliminated = sorted[0];
    if (eliminated) {
      eliminated.alive = false;
      spy.phase = "result";
      room.gameState.status = "finished";
      const spyCaught = eliminated.role === "spy";
      room.gameState.winnerUserId = spyCaught ? null : spy.players.find((p) => p.role === "spy")?.userId || null;
      room.gameState.winnerName = spyCaught ? "Civilians Squad" : spy.players.find((p) => p.role === "spy")?.fullName || "Spy";
      room.gameState.summaryText = spyCaught
        ? `🕵️ जासूस पकड़ा गया! ${eliminated.fullName} ही Spy थे (${spy.spyWord})!`
        : `😈 ${eliminated.fullName} निर्दोष थे — असली Spy जीत गए!`;
      spy.players.forEach((pl) => {
        if (!pl.isBot) {
          const won = spyCaught ? pl.role === "civilian" : pl.role === "spy";
          const r = awardPlayerProgress(pl.userId, {
            xpDelta: won ? 65 : 25,
            coinsDelta: won ? 55 : 15,
            isWin: won,
            isGamePlayed: true,
          });
          broadcastPlayerGrowth(pl.userId, r.leveledUp);
        }
      });
      broadcastLeaderboard();
    }
    broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
  };

  const scheduleSpyVotingTimeout = (room: PartyRoomState) => {
    if (room.auxTimer) clearTimeout(room.auxTimer);
    room.auxTimer = setTimeout(() => resolveSpyVoting(room), 25000);
  };

  const resolveWerewolfVoting = (room: PartyRoomState) => {
    const sw = room.gameState.spaceWerewolf;
    if (!sw || room.gameState.activeGame !== "space_werewolf" || sw.phase !== "voting") return;
    if (room.auxTimer) {
      clearTimeout(room.auxTimer);
      room.auxTimer = undefined;
    }
    // Let bots vote if they haven't voted this meeting
    const botVotesExpected = sw.players.filter((b) => b.isBot && b.alive).length;
    const currentVotesTotal = sw.players.reduce((sum, p) => sum + p.votes, 0);
    if (currentVotesTotal - sw.votedBy.length < botVotesExpected) {
      sw.players.forEach((b) => {
        if (b.isBot && b.alive) {
          const cands = sw.players.filter((c) => c.alive && c.userId !== b.userId);
          const pick = cands[crypto.randomInt(0, cands.length)];
          if (pick) pick.votes += 1;
        }
      });
    }

    const topSuspect = [...sw.players.filter((p) => p.alive)].sort((a, b) => b.votes - a.votes)[0];
    if (topSuspect) {
      topSuspect.alive = false;
      const killerDead = topSuspect.role === "killer";
      const aliveHumansAfterVote = sw.players.filter((p) => p.alive && !p.isBot).length;
      if (killerDead || sw.players.filter((p) => p.alive).length <= 3 || aliveHumansAfterVote === 0) {
        sw.phase = "result";
        room.gameState.status = "finished";
        room.gameState.winnerName = killerDead
          ? "Space Crewmates"
          : sw.players.find((p) => p.role === "killer")?.fullName || "Killer";
        room.gameState.summaryText = killerDead
          ? `🚀 Crewmates जीते! Seat #${topSuspect.seatNo} (${topSuspect.fullName}) ही Killer थे!`
          : `🩸 Killer जीत गए! असली Killer बच निकले।`;
        sw.players.forEach((pl) => {
          if (!pl.isBot) {
            const won = killerDead ? pl.role !== "killer" : pl.role === "killer";
            const r = awardPlayerProgress(pl.userId, {
              xpDelta: won ? 75 : 25,
              coinsDelta: won ? 65 : 15,
              isWin: won,
              isGamePlayed: true,
            });
            broadcastPlayerGrowth(pl.userId, r.leveledUp);
          }
        });
        broadcastLeaderboard();
      } else {
        sw.players.forEach((p) => (p.votes = 0));
        sw.votedBy = [];
        sw.phase = "night";
        sw.round += 1;
        sw.endsAt = Date.now() + 30000;
        room.gameState.summaryText = `Seat #${topSuspect.seatNo} Crewmate निकले! Round ${sw.round} नाइट शुरू (30s)।`;
        scheduleWerewolfNightTimeout(room);
      }
    }
    broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
  };

  const scheduleWerewolfVotingTimeout = (room: PartyRoomState) => {
    if (room.auxTimer) clearTimeout(room.auxTimer);
    room.auxTimer = setTimeout(() => resolveWerewolfVoting(room), 30000);
  };

  const scheduleWerewolfNightTimeout = (room: PartyRoomState) => {
    if (room.auxTimer) clearTimeout(room.auxTimer);
    room.auxTimer = setTimeout(() => {
      const swCurr = room.gameState.spaceWerewolf;
      if (
        room.gameState.activeGame !== "space_werewolf" ||
        room.gameState.status !== "playing" ||
        !swCurr ||
        swCurr.phase !== "night"
      ) {
        return;
      }
      const killer = swCurr.players.find((p) => p.role === "killer" && p.alive);
      if (killer?.isBot) {
        const victims = swCurr.players.filter((p) => p.alive && p.role !== "killer");
        const v = victims[crypto.randomInt(0, victims.length)];
        if (v) {
          v.alive = false;
          swCurr.lastNightEvent = `🚨 अलर्ट: रात में Seat #${v.seatNo} (${v.fullName}) अंतरिक्ष से बाहर कर दिए गए!`;
        }
      }
      const aliveHumansLeft = swCurr.players.filter((p) => p.alive && !p.isBot).length;
      if (aliveHumansLeft === 0 || swCurr.players.filter((p) => p.alive).length <= 2) {
        const killerAlive = Boolean(swCurr.players.find((p) => p.role === "killer" && p.alive));
        swCurr.phase = "result";
        room.gameState.status = "finished";
        room.gameState.winnerName = killerAlive
          ? swCurr.players.find((p) => p.role === "killer")?.fullName || "Killer"
          : "Space Crewmates";
        room.gameState.summaryText = killerAlive
          ? `🩸 Killer जीत गए! सभी सक्रिय खिलाड़ियों का मिशन समाप्त हुआ।`
          : `🚀 Space Crewmates जीत गए!`;
        swCurr.players.forEach((pl) => {
          if (!pl.isBot) {
            const won = !killerAlive ? pl.role !== "killer" : pl.role === "killer";
            const r = awardPlayerProgress(pl.userId, {
              xpDelta: won ? 75 : 25,
              coinsDelta: won ? 65 : 15,
              isWin: won,
              isGamePlayed: true,
            });
            broadcastPlayerGrowth(pl.userId, r.leveledUp);
          }
        });
        broadcastLeaderboard();
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }
      swCurr.phase = "voting";
      swCurr.endsAt = Date.now() + 30000;
      room.gameState.summaryText = "⏰ इमरजेंसी मीटिंग! चर्चा करें और Killer को वोट करें।";
      broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
      scheduleWerewolfVotingTimeout(room);
    }, 30000);
  };

  const runDiceTurnIfBot = (room: PartyRoomState) => {
    const dice = room.gameState.dice;
    if (!dice || room.gameState.activeGame !== "ludo_dice" || room.gameState.status !== "playing") return;
    const cur = dice.players[dice.turnIndex];
    if (!cur || !cur.isBot) return;

    room.auxTimer = setTimeout(() => {
      if (!room.gameState.dice || room.gameState.status !== "playing") return;
      const activeP = room.gameState.dice.players[room.gameState.dice.turnIndex];
      if (!activeP || !activeP.isBot) return;

      const roll = crypto.randomInt(1, 7);
      activeP.lastRoll = roll;
      let nextPos = activeP.position + roll;
      let note = `${activeP.fullName} ने 🎲 ${roll} फेंका`;
      if (nextPos > room.gameState.dice.target) {
        nextPos = activeP.position;
        note += ` (ठीक ${room.gameState.dice.target} तक पहुँचने के लिए कम नंबर चाहिए)`;
      } else {
        if (nextPos === 7 || nextPos === 14 || nextPos === 21) {
          nextPos += 2;
          note += " ⚡ बूस्ट!";
        } else if (nextPos === 18) {
          nextPos -= 2;
          note += " 🌀 स्लिप!";
        }
        activeP.position = nextPos;
      }

      if (activeP.position >= room.gameState.dice.target) {
        room.gameState.status = "finished";
        room.gameState.winnerUserId = activeP.userId;
        room.gameState.winnerName = activeP.fullName;
        room.gameState.dice.lastEvent = `🏆 ${activeP.fullName} फिनिश लाइन पर पहुंचे!`;
        room.gameState.summaryText = `${activeP.fullName} विजेता रहे — अगली रेस शुरू करें!`;
        room.gameState.dice.players.forEach((pl) => {
          if (!pl.isBot && !isCompanionUserId(pl.userId)) {
            const r = awardPlayerProgress(pl.userId, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
            broadcastPlayerGrowth(pl.userId, r.leveledUp);
          }
        });
        broadcastLeaderboard();
      } else {
        if (roll !== 6) {
          room.gameState.dice.turnIndex = (room.gameState.dice.turnIndex + 1) % room.gameState.dice.players.length;
        } else {
          note += " 🎉 (6 आया — बोनस चांस!)";
        }
        room.gameState.dice.lastEvent = note;
        const np = room.gameState.dice.players[room.gameState.dice.turnIndex];
        room.gameState.summaryText = `अब ${np.fullName} की बारी है`;
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        runDiceTurnIfBot(room);
        return;
      }
      broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
    }, 900);
  };

  const runOhMyCardBotTurn = (room: PartyRoomState) => {
    const omc = room.gameState.ohMyCard;
    if (!omc || room.gameState.activeGame !== "oh_my_card" || room.gameState.status !== "playing") return;
    const cur = omc.players[omc.turnIndex];
    if (!cur || !cur.isBot) return;

    room.auxTimer = setTimeout(() => {
      const state = room.gameState.ohMyCard;
      if (!state || room.gameState.status !== "playing") return;
      const p = state.players[state.turnIndex];
      if (!p || !p.isBot) return;

      const matchIdx = p.hand.findIndex(
        (c) => c.color === state.topCard.color || c.value === state.topCard.value
      );
      if (matchIdx >= 0) {
        const played = p.hand.splice(matchIdx, 1)[0];
        state.topCard = played;
        state.lastAction = `🃏 ${p.fullName} ने ${played.color.toUpperCase()} ${played.value} खेला`;
        if (p.hand.length === 0) {
          room.gameState.status = "finished";
          room.gameState.winnerUserId = p.userId;
          room.gameState.winnerName = p.fullName;
          room.gameState.summaryText = `🏆 ${p.fullName} ने सारे कार्ड खत्म किए!`;
          state.players.forEach((pl) => {
            if (!pl.isBot && !isCompanionUserId(pl.userId)) {
              const r = awardPlayerProgress(pl.userId, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
              broadcastPlayerGrowth(pl.userId, r.leveledUp);
            }
          });
          broadcastLeaderboard();
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }
        const step = played.value === "SKIP" ? 2 : 1;
        state.turnIndex = (state.turnIndex + step + state.players.length) % state.players.length;
        if (played.value === "+2") {
          const nxt = state.players[state.turnIndex];
          nxt.hand.push(createDeckCard(), createDeckCard());
          state.lastAction += ` (+2 → ${nxt.fullName})`;
        }
      } else {
        p.hand.push(createDeckCard());
        state.lastAction = `🃏 ${p.fullName} ने नया कार्ड उठाया`;
        state.turnIndex = (state.turnIndex + 1) % state.players.length;
      }
      broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
      runOhMyCardBotTurn(room);
    }, 950);
  };

  const runBombCatsBotTurn = (room: PartyRoomState) => {
    const bc = room.gameState.bombCats;
    if (!bc || room.gameState.activeGame !== "bomb_cats" || room.gameState.status !== "playing") return;
    const holder = bc.players[bc.holderIndex];
    if (!holder || !holder.isBot) return;

    room.auxTimer = setTimeout(() => {
      const state = room.gameState.bombCats;
      if (!state || room.gameState.status !== "playing") return;
      const cur = state.players[state.holderIndex];
      if (!cur || !cur.isBot) return;

      state.ticksLeft -= 1;
      if (state.ticksLeft <= 0) {
        cur.alive = false;
        state.roundEvent = `💥 BOOM! ${cur.fullName} बॉम्ब ब्लास्ट से बाहर हो गए!`;
        const aliveList = state.players.filter((x) => x.alive);
        if (aliveList.length <= 1) {
          const win = aliveList[0];
          room.gameState.status = "finished";
          room.gameState.winnerUserId = win?.userId || null;
          room.gameState.winnerName = win?.fullName || null;
          room.gameState.summaryText = `🏆 ${win?.fullName || "Winner"} ने BOMB Cats सर्वाइवल जीत लिया!`;
          state.players.forEach((pl) => {
            if (!pl.isBot) {
              const won = pl.userId === win?.userId;
              const r = awardPlayerProgress(pl.userId, {
                xpDelta: won ? 70 : 25,
                coinsDelta: won ? 60 : 15,
                isWin: won,
                isGamePlayed: true,
              });
              broadcastPlayerGrowth(pl.userId, r.leveledUp);
            }
          });
          broadcastLeaderboard();
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }
        state.maxTicks = crypto.randomInt(4, 9);
        state.ticksLeft = state.maxTicks;
      } else {
        state.roundEvent = `💣 ${cur.fullName} ने जलता बॉम्ब आगे पास किया!`;
      }

      // Find next alive
      let nextIdx = (state.holderIndex + 1) % state.players.length;
      while (!state.players[nextIdx].alive) {
        nextIdx = (nextIdx + 1) % state.players.length;
      }
      state.holderIndex = nextIdx;
      broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
      runBombCatsBotTurn(room);
    }, 950);
  };

  // =========================================================================
  // Quiz & Color Arena Timers
  // =========================================================================
  const finishQuizRound = (room: PartyRoomState) => {
    if (!room.gameState.quiz || room.gameState.activeGame !== "quiz_battle") return;
    const quiz = room.gameState.quiz;

    // Let seated companions answer fairly
    Object.values(quiz.scores).forEach((entry) => {
      if (isCompanionUserId(entry.userId) && !quiz.answeredThisRound.includes(entry.userId)) {
        quiz.answeredThisRound.push(entry.userId);
        if (Math.random() < 0.62) {
          entry.score += 100 + crypto.randomInt(12, 46);
        }
      }
    });

    quiz.revealCorrectIndex = quiz.correctIndex;
    broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));

    room.quizTimer = setTimeout(() => {
      if (!room.gameState.quiz || room.gameState.activeGame !== "quiz_battle") return;
      const nextIdx = quiz.questionIndex + 1;
      if (nextIdx >= quiz.totalQuestions) {
        room.gameState.status = "finished";
        const sorted = Object.values(quiz.scores).sort((a, b) => b.score - a.score);
        const top = sorted[0];
        room.gameState.winnerUserId = top?.userId || null;
        room.gameState.winnerName = top?.fullName || null;
        room.gameState.summaryText = top
          ? `🏆 क्विज़ विजेता: ${top.fullName} (${top.score} अंक)`
          : "क्विज़ राउंड समाप्त हुआ!";

        sorted.forEach((entry, idx) => {
          if (isCompanionUserId(entry.userId)) return;
          const isWin = idx === 0 && entry.score > 0;
          const res = awardPlayerProgress(entry.userId, {
            xpDelta: isWin ? 65 : 25,
            coinsDelta: isWin ? 55 : 15,
            isWin,
            isGamePlayed: true,
          });
          broadcastPlayerGrowth(entry.userId, res.leveledUp);
        });
        broadcastLeaderboard();
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      const qBankItem = pickQuizQuestion();
      quiz.questionIndex = nextIdx;
      quiz.questionId = `q_${Date.now()}_${nextIdx}`;
      quiz.question = qBankItem.q;
      quiz.options = qBankItem.opts;
      quiz.correctIndex = qBankItem.ans;
      quiz.revealCorrectIndex = null;
      quiz.answeredThisRound = [];
      quiz.roundEndsAt = Date.now() + 14000;
      room.gameState.round = nextIdx + 1;

      broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
      room.quizTimer = setTimeout(() => finishQuizRound(room), 14000);
    }, 2800);
  };

  const finishColorRound = (room: PartyRoomState) => {
    if (!room.gameState.colorArena || room.gameState.activeGame !== "color_arena") return;
    const ca = room.gameState.colorArena;
    const winningNumber = crypto.randomInt(0, 10);
    const winningColor: "red" | "emerald" | "gold" =
      winningNumber === 0 || winningNumber === 5
        ? "gold"
        : winningNumber % 2 === 0
        ? "red"
        : "emerald";

    let totalPayout = 0;
    const winnersSet = new Set<string>();

    for (const bet of ca.bets) {
      let mult = 0;
      if (bet.choice === winningColor) {
        mult = winningColor === "gold" ? 4 : 2;
      } else if (bet.choice === String(winningNumber)) {
        mult = 6;
      }
      if (mult > 0) {
        const winCoins = bet.amount * mult;
        totalPayout += winCoins;
        winnersSet.add(bet.userId);
        const res = awardPlayerProgress(bet.userId, {
          xpDelta: 30,
          coinsDelta: winCoins,
          isWin: true,
          isGamePlayed: true,
        });
        broadcastPlayerGrowth(bet.userId, res.leveledUp);
      } else {
        const res = awardPlayerProgress(bet.userId, { xpDelta: 10, isGamePlayed: true });
        broadcastPlayerGrowth(bet.userId, res.leveledUp);
      }
    }

    ca.lastResult = {
      color: winningColor,
      number: winningNumber,
      totalPayoutCoins: totalPayout,
      roundId: ca.roundId,
    };
    room.gameState.status = "finished";
    room.gameState.summaryText = `परिणाम: ${winningColor.toUpperCase()} · नंबर ${winningNumber} (${winnersSet.size} विजेता, +${totalPayout} Coins)`;
    broadcastLeaderboard();
    broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
  };

  // =========================================================================
  // Shared Authoritative Room & Game Event Dispatcher (WebSocket + REST)
  // =========================================================================
  type PartyClientSession = {
    userId: string;
    fullName: string;
    username?: string;
    photoUrl?: string;
    roomId: string | null;
  };

  const dispatchRoomEvent = (
    ws: WebSocket | null,
    client: PartyClientSession,
    event: string,
    payload: any
  ): { error?: string } => {
    let dispatchError: string | undefined;
    activeErrorCapture = (msg: string) => {
      dispatchError = msg;
    };

    const runEvent = () => {
      const uid = client.userId;
      const prog = ensurePlayerProgress(uid);

      if (event === "rooms:list") {
        sendWs(ws, "rooms:list", {
          rooms: Array.from(rooms.values())
            .filter((r) => !r.isPrivate)
            .map(serializeRoomSummary),
        });
        return;
      }

      if (event === "social:typing") {
        const threadId = String(payload.threadId || "").trim();
        if (!threadId) return;
        const targets = new Set<string>();
        if (payload.targetUserId) {
          targets.add(String(payload.targetUserId).trim().toUpperCase());
        }
        if (Array.isArray(payload.memberIds)) {
          for (const mid of payload.memberIds) {
            const cleanM = String(mid || "").trim().toUpperCase();
            if (cleanM && cleanM !== uid) targets.add(cleanM);
          }
        }
        for (const tUid of targets) {
          if (tUid && tUid !== uid) {
            sendToUser(tUid, "social:typing", {
              threadId,
              fromUserId: uid,
              fromName: prog.fullName,
              isTyping: Boolean(payload.isTyping),
              timestamp: Date.now(),
            });
          }
        }
        return;
      }

      if (event === "room:create") {
        const name = String(payload.name || `${prog.fullName}'s Party Club`).trim().slice(0, 50);
        const topic = String(payload.topic || "दोस्त जुड़ें, बातें करें और गेम्स खेलें").trim().slice(0, 90);
        const category: PartyRoomState["category"] = ["voice_party", "board_games", "quiz_club", "entertainment"].includes(payload.category)
          ? payload.category
          : "voice_party";
        const theme: RoomThemeId = ["starry_castle", "neon_heart", "royal_celebration", "cinema_watch"].includes(payload.theme)
          ? payload.theme
          : "starry_castle";
        const isPrivate = Boolean(payload.isPrivate);
        const roomId = `club_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`;
        const inviteCode = crypto.randomBytes(3).toString("hex").toUpperCase();

        const newRoom: PartyRoomState = {
          roomId,
          name,
          topic,
          category,
          theme,
          hostUserId: uid,
          hostName: prog.fullName,
          isOfficial: false,
          isPrivate,
          inviteCode,
          maxSeats: 8,
          seats: createEmptySeats(8),
          participants: new Map(),
          messages: [
            {
              id: `sys_${Date.now()}`,
              userId: "SYSTEM",
              fullName: "IOIS GAMING INDIA",
              level: 99,
              text: `${prog.fullName} ने नया ${isPrivate ? "Private" : "Public"} पार्टी क्लब बनाया!`,
              type: "system",
              createdAt: new Date().toISOString(),
            },
          ],
          mediaState: {
            title: "IOIS Party Beats",
            trackId: "party_chill",
            playing: false,
            updatedBy: prog.fullName,
            updatedAt: Date.now(),
          },
          gameState: {
            activeGame: null,
            status: "idle",
            round: 0,
          },
        };
        rooms.set(roomId, newRoom);
        if (client.roomId && client.roomId !== roomId) {
          leaveCurrentRoom(ws);
        }
        client.roomId = roomId;
        newRoom.participants.set(uid, {
          userId: uid,
          fullName: prog.fullName,
          username: prog.username,
          photoUrl: prog.photoUrl,
          avatarPreset: prog.avatarPreset,
          level: prog.level,
          rankTitle: prog.rankTitle,
          accountType: prog.accountType,
        });
        broadcastRoomsDirectory();
        sendWs(ws, "room:created", serializeRoomDetail(newRoom));
        return;
      }

      if (event === "room:join") {
        let targetRoom = rooms.get(String(payload.roomId || ""));
        if (!targetRoom && payload.inviteCode) {
          const code = String(payload.inviteCode).trim().toUpperCase();
          targetRoom = Array.from(rooms.values()).find((r) => r.inviteCode === code);
        }
        if (!targetRoom) {
          sendWs(ws, "error:notice", { message: "पार्टी रूम नहीं मिला या कोड गलत है।" });
          return;
        }

        if (client.roomId && client.roomId !== targetRoom.roomId) {
          leaveCurrentRoom(ws);
        }

        client.roomId = targetRoom.roomId;
        targetRoom.participants.set(uid, {
          userId: uid,
          fullName: prog.fullName,
          username: prog.username,
          photoUrl: prog.photoUrl,
          avatarPreset: prog.avatarPreset,
          level: prog.level,
          rankTitle: prog.rankTitle,
          accountType: prog.accountType,
        });

        if (targetRoom.gameState.activeGame === "tile_connect" && targetRoom.gameState.tileConnect) {
          if (!targetRoom.gameState.tileConnect.scores[uid]) {
            targetRoom.gameState.tileConnect.scores[uid] = {
              userId: uid,
              fullName: prog.fullName,
              pairs: 0,
              moves: 0,
              score: 0,
            };
          }
        }
        if (targetRoom.gameState.activeGame === "reflex_math" && targetRoom.gameState.reflexMath) {
          if (!targetRoom.gameState.reflexMath.scores[uid]) {
            targetRoom.gameState.reflexMath.scores[uid] = {
              userId: uid,
              fullName: prog.fullName,
              score: 0,
              correct: 0,
              total: 0,
            };
          }
          if (!targetRoom.gameState.reflexMath.questionsByUser[uid]) {
            targetRoom.gameState.reflexMath.questionsByUser[uid] = buildMathQuestion();
          }
        }

        sendWs(ws, "room:state", serializeRoomDetail(targetRoom));
        broadcastToRoom(targetRoom.roomId, "room:state", serializeRoomDetail(targetRoom), ws);
        broadcastRoomsDirectory();
        return;
      }

      if (event === "room:leave") {
        leaveCurrentRoom(ws);
        return;
      }

      const room = client.roomId ? rooms.get(client.roomId) : undefined;
      if (!room) return;

      if (event === "room:theme") {
        const theme = String(payload.theme || "starry_castle") as RoomThemeId;
        if (["starry_castle", "neon_heart", "royal_celebration", "cinema_watch", "kbc_studio"].includes(theme)) {
          room.theme = theme;
          appendRoomMessage(room, {
            id: `sys_${Date.now()}_theme`,
            userId: "SYSTEM",
            fullName: "System",
            level: 99,
            text: `${prog.fullName} ने रूम थीम बदली -> ${theme.replace("_", " ").toUpperCase()}`,
            type: "system",
            createdAt: new Date().toISOString(),
          });
          broadcastToRoom(room.roomId, "room:effect", {
            id: `fx_theme_${Date.now()}`,
            userId: uid,
            fullName: prog.fullName,
            effectType: "star",
            emoji: theme === "neon_heart" ? "💖" : theme === "royal_celebration" ? "👑" : theme === "cinema_watch" ? "🎬" : theme === "kbc_studio" ? "🏆" : "🌙",
            label: theme === "kbc_studio" ? "KBC 3D Studio Activated" : `${theme.replace("_", " ")} Theme Activated`,
            createdAt: new Date().toISOString(),
          });
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          broadcastRoomsDirectory();
        }
        return;
      }

      if (event === "chat:send") {
        const text = String(payload.text || "").trim().slice(0, 400);
        if (!text) return;

        // Draw & Guess Auto Word Match!
        if (
          room.gameState.activeGame === "draw_guess" &&
          room.gameState.status === "playing" &&
          room.gameState.drawGuess &&
          room.gameState.drawGuess.drawerUserId !== uid
        ) {
          const dg = room.gameState.drawGuess;
          const cleanGuess = text.toLowerCase().replace(/[^a-z0-9]/g, "");
          const cleanSecret = dg.secretWord.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (cleanGuess && cleanGuess === cleanSecret && !dg.guessedUserIds.includes(uid)) {
            dg.guessedUserIds.push(uid);
            if (!dg.scores[uid]) dg.scores[uid] = { userId: uid, fullName: prog.fullName, score: 0 };
            dg.scores[uid].score += 100;
            if (dg.drawerUserId && !isCompanionUserId(dg.drawerUserId)) {
              if (!dg.scores[dg.drawerUserId]) {
                dg.scores[dg.drawerUserId] = { userId: dg.drawerUserId, fullName: dg.drawerName, score: 0 };
              }
              dg.scores[dg.drawerUserId].score += 40;
            }

            const gRes = awardPlayerProgress(uid, { xpDelta: 45, coinsDelta: 40, isWin: true, isGamePlayed: true });
            broadcastPlayerGrowth(uid, gRes.leveledUp);
            if (dg.drawerUserId && !isCompanionUserId(dg.drawerUserId)) {
              const dRes = awardPlayerProgress(dg.drawerUserId, { xpDelta: 25, coinsDelta: 20 });
              broadcastPlayerGrowth(dg.drawerUserId, dRes.leveledUp);
            }

            if (room.auxTimer) {
              clearTimeout(room.auxTimer);
              room.auxTimer = undefined;
            }
            dg.revealedWord = dg.secretWord;
            room.gameState.status = "finished";
            room.gameState.winnerUserId = uid;
            room.gameState.winnerName = prog.fullName;
            room.gameState.summaryText = `🎉 ${prog.fullName} ने सही शब्द "${dg.secretWord}" पहचान लिया! (+45 XP, +40 Coins)`;

            appendRoomMessage(room, {
              id: `msg_${Date.now()}_guess`,
              userId: uid,
              fullName: prog.fullName,
              level: prog.level,
              text: `🎉 *** (सही शब्द पहचाना! +40 Coins)`,
              type: "system",
              createdAt: new Date().toISOString(),
            });
            broadcastLeaderboard();
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
        }

        appendRoomMessage(room, {
          id: `msg_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
          userId: uid,
          fullName: prog.fullName,
          username: prog.username,
          photoUrl: prog.photoUrl,
          level: prog.level,
          text,
          type: "chat",
          createdAt: new Date().toISOString(),
        });

        if (!isCompanionUserId(uid)) {
          const chatRes = awardPlayerProgress(uid, { messageSent: true });
          broadcastPlayerGrowth(uid, chatRes.leveledUp);
          const roomCompanions = room.seats
            .filter((s) => s.userId && isCompanionUserId(s.userId))
            .map((s) => s.userId!)
            .filter((cid) => COMPANION_PROFILE_MAP.has(cid.toUpperCase()));
          if (roomCompanions.length > 0) {
            const lowerText = text.toLowerCase();
            const mentioned = roomCompanions.find((cid) => {
              const first = (COMPANION_PROFILE_MAP.get(cid.toUpperCase())?.fullName || "").split(" ")[0].toLowerCase();
              return first && lowerText.includes(first);
            });
            const speakerUid = mentioned || roomCompanions[crypto.randomInt(0, roomCompanions.length)];
            triggerCompanionVoiceAndChat(room, speakerUid, prog.fullName, text, "room");
          }
        }
        return;
      }

      if (event === "party:gift") {
        const giftKey = String(payload.giftId || "rose");
        const gift = PARTY_GIFT_CATALOG[giftKey];
        if (!gift) return;

        if (prog.coins < gift.costCoins) {
          sendWs(ws, "error:notice", {
            message: `पर्याप्त Coins नहीं हैं! ${gift.label} के लिए ${gift.costCoins} Coins चाहिए।`,
          });
          return;
        }

        const targetUid = String(payload.targetUserId || room.hostUserId).toUpperCase();
        const charmsAwarded = Math.max(5, Math.round(gift.costCoins * 1.5));

        const senderRec = ensurePlayerProgress(uid);
        ensureDailyTaskBag(senderRec);
        const isSelfGift = targetUid === uid;
        let receiverName = isSelfGift ? senderRec.fullName : room.hostName;
        const canCreditOtherReceiver = Boolean(
          targetUid && !isSelfGift && targetUid !== "SYSTEM" && !targetUid.startsWith("BOT_")
        );

        if (isSelfGift) {
          senderRec.giftsReceived!.unshift({
            id: `g_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
            giftId: giftKey,
            giftLabel: gift.label,
            giftIcon: gift.icon,
            fromUserId: uid,
            fromName: senderRec.fullName,
            costCoins: gift.costCoins,
            charmsDelta: charmsAwarded,
            sentAt: new Date().toISOString(),
          });
          senderRec.giftsReceived = senderRec.giftsReceived!.slice(0, 40);
        } else if (canCreditOtherReceiver) {
          const recProg = ensurePlayerProgress(targetUid);
          receiverName = recProg.fullName;
          ensureDailyTaskBag(recProg);
          recProg.giftsReceived!.unshift({
            id: `g_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
            giftId: giftKey,
            giftLabel: gift.label,
            giftIcon: gift.icon,
            fromUserId: uid,
            fromName: prog.fullName,
            costCoins: gift.costCoins,
            charmsDelta: charmsAwarded,
            sentAt: new Date().toISOString(),
          });
          recProg.giftsReceived = recProg.giftsReceived!.slice(0, 40);
          const recRes = awardPlayerProgress(targetUid, {
            xpDelta: gift.receiverXp,
            coinsDelta: gift.receiverCoins,
            charmsDelta: charmsAwarded,
          });
          broadcastPlayerGrowth(targetUid, recRes.leveledUp);
        }

        senderRec.giftsSent!.unshift({
          id: `gs_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
          giftId: giftKey,
          giftLabel: gift.label,
          giftIcon: gift.icon,
          toUserId: isSelfGift ? uid : canCreditOtherReceiver ? targetUid : "SYSTEM",
          toName: receiverName,
          costCoins: gift.costCoins,
          charmsAwarded,
          sentAt: new Date().toISOString(),
        });
        senderRec.giftsSent = senderRec.giftsSent!.slice(0, 40);

        const senderRes = awardPlayerProgress(uid, {
          xpDelta: isSelfGift ? Math.max(15, Math.round(gift.receiverXp * 0.5)) : 15,
          coinsDelta: -gift.costCoins,
          charmsDelta: isSelfGift
            ? charmsAwarded
            : Math.max(2, Math.round(gift.costCoins * 0.25)),
          giftSent: true,
        });
        broadcastPlayerGrowth(uid, senderRes.leveledUp);

        // Also boost karaoke HP if Mic Grab active!
        if (room.gameState.activeGame === "mic_grab" && room.gameState.micGrab) {
          room.gameState.micGrab.hpScore = Math.min(100, room.gameState.micGrab.hpScore + 15);
          room.gameState.micGrab.cheersCount += 1;
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        }

        appendRoomMessage(room, {
          id: `gift_${Date.now()}`,
          userId: uid,
          fullName: prog.fullName,
          username: prog.username,
          photoUrl: prog.photoUrl,
          level: senderRes.progress.level,
          text: isSelfGift
            ? `${prog.fullName} ने खुद को ${gift.icon} ${gift.label} Self-Gift भेजा! (+${charmsAwarded} Charms)`
            : `${prog.fullName} ने ${receiverName} को ${gift.icon} ${gift.label} भेजा! (+${charmsAwarded} Charms)`,
          type: "gift",
          giftIcon: gift.icon,
          giftLabel: gift.label,
          giftId: giftKey,
          createdAt: new Date().toISOString(),
        });

        if (canCreditOtherReceiver && COMPANION_ID_SET.has(targetUid)) {
          triggerCompanionVoiceAndChat(
            room,
            targetUid,
            prog.fullName,
            `${prog.fullName} sent me ${gift.label}`,
            "gift"
          );
        }
        broadcastLeaderboard();
        return;
      }

      if (event === "party:effect") {
        const allowedTypes = ["hearts", "confetti", "fire", "clap", "star", "disco"] as const;
        const effectType = allowedTypes.includes(payload.effectType) ? payload.effectType : "hearts";
        const emojiMap: Record<(typeof allowedTypes)[number], string> = {
          hearts: "💖",
          confetti: "🎉",
          fire: "🔥",
          clap: "👏",
          star: "✨",
          disco: "🪩",
        };
        const rawSeat = payload.seatIndex;
        const parsedSeat =
          typeof rawSeat === "number" && Number.isInteger(rawSeat) && rawSeat >= 0 && rawSeat <= 9
            ? rawSeat
            : undefined;
        const rawTargetUid =
          typeof payload.targetUserId === "string" ? payload.targetUserId.trim().slice(0, 64) : undefined;
        const effectPayload = {
          id: `fx_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
          userId: uid,
          fullName: prog.fullName,
          effectType,
          emoji: String(payload.emoji || emojiMap[effectType]).slice(0, 8),
          label: String(payload.label || "Live Reaction").slice(0, 40),
          ...(parsedSeat !== undefined ? { seatIndex: parsedSeat } : {}),
          ...(rawTargetUid ? { targetUserId: rawTargetUid } : {}),
          createdAt: new Date().toISOString(),
        };
        broadcastToRoom(room.roomId, "room:effect", effectPayload);
        return;
      }

      if (event === "media:sync") {
        let cleanYtId: string | undefined;
        if (payload.youtubeId && /^[a-zA-Z0-9_-]{11}$/.test(String(payload.youtubeId).trim())) {
          cleanYtId = String(payload.youtubeId).trim();
        }
        const nextMode: "music" | "youtube" =
          payload.mode === "music" ? "music" : payload.mode === "youtube" || cleanYtId ? "youtube" : room.mediaState.mode || "youtube";
        const nextSeq = (room.mediaState.playbackSeq || 0) + 1;
        const nextPosition =
          typeof payload.positionSec === "number" && Number.isFinite(payload.positionSec)
            ? Math.max(0, Math.round(payload.positionSec))
            : room.mediaState.positionSec || 0;

        room.mediaState = {
          mode: nextMode,
          title: String(payload.title || room.mediaState.title).slice(0, 70),
          trackId: String(payload.trackId || room.mediaState.trackId).slice(0, 50),
          youtubeId: cleanYtId !== undefined ? cleanYtId : room.mediaState.youtubeId,
          playing: Boolean(payload.playing),
          positionSec: nextPosition,
          playbackSeq: nextSeq,
          updatedBy: prog.fullName,
          updatedAt: Date.now(),
        };
        if (payload.announce !== false) {
          appendRoomMessage(room, {
            id: `sys_${Date.now()}_media`,
            userId: "SYSTEM",
            fullName: "Live Stage Sync",
            level: 99,
            text: `${nextMode === "music" ? "🎵" : "🎬"} ${prog.fullName}: ${room.mediaState.title} (${room.mediaState.playing ? "▶ Playing Live" : "⏸ Paused"})`,
            type: "system",
            createdAt: new Date().toISOString(),
          });
        }
        broadcastToRoom(room.roomId, "media:sync", {
          roomId: room.roomId,
          mediaState: room.mediaState,
        });
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      // Draw & Guess Canvas Streaming
      if (event === "draw:stroke") {
        const dg = room.gameState.drawGuess;
        if (!dg || room.gameState.activeGame !== "draw_guess" || dg.drawerUserId !== uid) return;
        const points = Array.isArray(payload.points) ? payload.points.slice(0, 500).map(Number) : [];
        if (points.length < 2) return;
        const stroke: DrawStroke = {
          color: String(payload.color || "#10b981").slice(0, 20),
          width: Math.max(2, Math.min(24, Number(payload.width) || 5)),
          points,
        };
        dg.strokes.push(stroke);
        if (dg.strokes.length > 260) dg.strokes = dg.strokes.slice(-260);
        broadcastToRoom(room.roomId, "draw:stroke", { stroke }, ws);
        return;
      }

      if (event === "draw:undo") {
        const dg = room.gameState.drawGuess;
        if (!dg || dg.drawerUserId !== uid) return;
        dg.strokes.pop();
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      if (event === "draw:clear") {
        const dg = room.gameState.drawGuess;
        if (!dg || dg.drawerUserId !== uid) return;
        dg.strokes = [];
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      // Voice Seats + Host Stage Controls + WebRTC
      if (event === "room:topic") {
        if (room.hostUserId !== uid) return;
        const newTopic = String(payload.topic || "").trim().slice(0, 90);
        if (!newTopic) return;
        room.topic = newTopic;
        appendRoomMessage(room, {
          id: `sys_${Date.now()}_topic`,
          userId: "SYSTEM",
          fullName: "System",
          level: 99,
          text: `📢 ${prog.fullName} ने रूम टॉपिक अपडेट किया: "${newTopic}"`,
          type: "system",
          createdAt: new Date().toISOString(),
        });
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        broadcastRoomsDirectory();
        return;
      }

      if (event === "seat:take") {
        const seatIndex = Number(payload.seatIndex);
        const seat = room.seats[seatIndex];
        if (!seat) return;
        if (seat.locked && room.hostUserId !== uid) {
          sendWs(ws, "error:notice", { message: "यह माइक सीट Host द्वारा लॉक की गई है।" });
          return;
        }
        if (seat.userId && seat.userId !== uid) {
          sendWs(ws, "error:notice", { message: "यह माइक सीट पहले से किसी अन्य खिलाड़ी के पास है।" });
          return;
        }
        for (const s of room.seats) {
          if (s.userId === uid) {
            s.userId = null;
            s.fullName = undefined;
            s.username = undefined;
            s.photoUrl = undefined;
            s.avatarPreset = undefined;
            s.muted = false;
            s.speaking = false;
            s.audioLevel = 0;
            s.lastSpokeAt = undefined;
          }
        }
        seat.userId = uid;
        seat.fullName = prog.fullName;
        seat.username = prog.username;
        seat.photoUrl = prog.photoUrl;
        seat.avatarPreset = prog.avatarPreset;
        seat.muted = Boolean(payload.muted);
        seat.speaking = false;
        seat.audioLevel = 0;
        seat.lastSpokeAt = undefined;
        seat.isHost = room.hostUserId === uid;

        const res = awardPlayerProgress(uid, { xpDelta: 10, voiceMinutesDelta: 1 });
        broadcastPlayerGrowth(uid, res.leveledUp);

        const isKbcRoom = room.gameState.activeGame === "kbc_crorepati" || room.theme === "kbc_studio";
        const canAutoLaunchKbc =
          isKbcRoom &&
          (!room.gameState.kbc ||
            room.gameState.status !== "playing" ||
            ["won_crorepati", "lost", "quit"].includes(room.gameState.kbc.phase));

        if (canAutoLaunchKbc) {
          startKbcHotSeatRound(room, uid, prog);
        } else {
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          if (!isCompanionUserId(uid)) {
            const firstComp = room.seats.find((s) => s.userId && COMPANION_ID_SET.has(s.userId.toUpperCase()));
            if (firstComp?.userId) {
              triggerCompanionVoiceAndChat(room, firstComp.userId, prog.fullName, "joined mic seat", "welcome");
            }
          }
        }
        broadcastRoomsDirectory();
        return;
      }

      if (event === "seat:leave") {
        for (const s of room.seats) {
          if (s.userId === uid) {
            s.userId = null;
            s.fullName = undefined;
            s.username = undefined;
            s.photoUrl = undefined;
            s.avatarPreset = undefined;
            s.muted = false;
            s.speaking = false;
            s.audioLevel = 0;
            s.lastSpokeAt = undefined;
          }
        }
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        broadcastRoomsDirectory();
        return;
      }

      if (event === "seat:kick") {
        if (room.hostUserId !== uid) return;
        const seatIndex = Number(payload.seatIndex);
        const seat = room.seats[seatIndex];
        if (!seat || !seat.userId || seat.userId === uid) return;
        const kickedName = seat.fullName || "Speaker";
        seat.userId = null;
        seat.fullName = undefined;
        seat.username = undefined;
        seat.photoUrl = undefined;
        seat.avatarPreset = undefined;
        seat.muted = false;
        seat.speaking = false;
        seat.audioLevel = 0;
        seat.lastSpokeAt = undefined;
        appendRoomMessage(room, {
          id: `sys_${Date.now()}_kick`,
          userId: "SYSTEM",
          fullName: "Voice Stage",
          level: 99,
          text: `${kickedName} को Seat #${seatIndex + 1} से दर्शक गैलरी में भेजा गया`,
          type: "system",
          createdAt: new Date().toISOString(),
        });
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        broadcastRoomsDirectory();
        return;
      }

      if (event === "seat:lock") {
        if (room.hostUserId !== uid) return;
        const seatIndex = Number(payload.seatIndex);
        const seat = room.seats[seatIndex];
        if (!seat) return;
        seat.locked = typeof payload.locked === "boolean" ? payload.locked : !seat.locked;
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      if (event === "seat:request") {
        appendRoomMessage(room, {
          id: `sys_${Date.now()}_hand`,
          userId: uid,
          fullName: prog.fullName,
          level: prog.level,
          text: `✋ ${prog.fullName} ने Voice Mic सीट के लिए हाथ उठाया है!`,
          type: "system",
          createdAt: new Date().toISOString(),
        });
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      if (event === "seat:mute") {
        const seatIndex = Number(payload.seatIndex);
        const seat = Number.isInteger(seatIndex)
          ? room.seats[seatIndex]
          : room.seats.find((s) => s.userId === uid);
        if (!seat || !seat.userId) return;
        if (seat.userId !== uid && room.hostUserId !== uid) return;
        seat.muted = typeof payload.muted === "boolean" ? payload.muted : !seat.muted;
        if (seat.muted) {
          seat.speaking = false;
          seat.audioLevel = 0;
          broadcastToRoom(room.roomId, "voice:speaking", {
            roomId: room.roomId,
            userId: seat.userId,
            seatIndex: seat.seatIndex,
            speaking: false,
            audioLevel: 0,
            lastSpokeAt: seat.lastSpokeAt || Date.now(),
          });
        }
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      if (event === "voice:speaking") {
        const seat = room.seats.find((s) => s.userId === uid);
        if (!seat) return;
        const speaking = Boolean(payload.speaking) && !seat.muted;
        const rawLevel = Number(payload.audioLevel);
        const audioLevel = speaking
          ? Number.isFinite(rawLevel)
            ? Math.max(12, Math.min(100, Math.round(rawLevel)))
            : 65
          : 0;
        const changedState = seat.speaking !== speaking;
        const changedLevel = speaking && Math.abs((seat.audioLevel || 0) - audioLevel) >= 15;
        if (changedState || changedLevel) {
          seat.speaking = speaking;
          seat.audioLevel = audioLevel;
          if (speaking) {
            seat.lastSpokeAt = Date.now();
          }
          broadcastToRoom(room.roomId, "voice:speaking", {
            roomId: room.roomId,
            userId: uid,
            seatIndex: seat.seatIndex,
            speaking,
            audioLevel,
            lastSpokeAt: seat.lastSpokeAt || Date.now(),
          });
        }
        return;
      }

      if (event === "rtc:offer" || event === "rtc:answer" || event === "rtc:ice") {
        const targetUid = String(payload.targetUserId || "").toUpperCase();
        if (!targetUid || !room.participants.has(targetUid)) return;
        const targetSockets = userSockets.get(targetUid);
        if (!targetSockets) return;
        for (const s of targetSockets) {
          sendWs(s, event, {
            fromUserId: uid,
            fromName: prog.fullName,
            sdp: payload.sdp,
            candidate: payload.candidate,
          });
        }
        return;
      }

      // =========================================================================
      // Multiplayer Game Starters
      // =========================================================================
      if (event === "game:start") {
        const gType = String(payload.gameType || "draw_guess") as PartyGameType;
        const nextRecent = [gType, ...(prog.recentlyPlayed || []).filter((x) => x !== gType)].slice(0, 6);
        prog.recentlyPlayed = nextRecent;
        progressMap.set(uid, prog);
        saveProgressToDisk();
        hooks.syncUserGamerStats(uid, prog);
        clearRoomTimers(room);
        const pMeta = room.participants.get(uid)!;

        if (gType === "draw_guess") {
          const secretWord = pickDrawWord();
          const prevDrawerId = room.gameState.drawGuess?.drawerUserId;
          const roomHumans = Array.from(room.participants.values()).filter((p) => !isCompanionUserId(p.userId));
          let nextDrawer = pMeta;
          if (roomHumans.length > 1 && prevDrawerId) {
            const prevIdx = roomHumans.findIndex((p) => p.userId === prevDrawerId);
            if (prevIdx >= 0) {
              nextDrawer = roomHumans[(prevIdx + 1) % roomHumans.length];
            } else if (prevDrawerId === uid) {
              nextDrawer = roomHumans.find((p) => p.userId !== uid) || pMeta;
            }
          }
          const roundEndsAt = Date.now() + 75000;
          room.gameState = {
            activeGame: "draw_guess",
            status: "playing",
            round: (room.gameState.round || 0) + 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: `${nextDrawer.fullName} कैनवास पर ड्राइंग कर रहे हैं — चैट में शब्द गेस करें!`,
            drawGuess: {
              drawerUserId: nextDrawer.userId,
              drawerName: nextDrawer.fullName,
              secretWord,
              wordHint: buildWordHint(secretWord, true),
              wordLength: secretWord.replace(/\s+/g, "").length,
              roundEndsAt,
              strokes: [],
              guessedUserIds: [],
              scores: {
                ...(room.gameState.drawGuess?.scores || {}),
                [nextDrawer.userId]: room.gameState.drawGuess?.scores?.[nextDrawer.userId] || {
                  userId: nextDrawer.userId,
                  fullName: nextDrawer.fullName,
                  score: 0,
                },
              },
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          sendToUser(nextDrawer.userId, "draw:secret", { secretWord });
          room.auxTimer = setTimeout(() => {
            if (
              room.gameState.activeGame !== "draw_guess" ||
              room.gameState.status !== "playing" ||
              !room.gameState.drawGuess
            ) {
              return;
            }
            const dg = room.gameState.drawGuess;
            dg.revealedWord = dg.secretWord;
            room.gameState.status = "finished";
            room.gameState.summaryText = `⏰ समय समाप्त! सही शब्द था: "${dg.secretWord}" — New Round दबाएं!`;
            appendRoomMessage(room, {
              id: `sys_${Date.now()}_dg_timeout`,
              userId: "SYSTEM",
              fullName: "IOIS GAMING INDIA",
              level: 99,
              text: `⏰ Draw & Guess समय समाप्त! सही शब्द था: ${dg.secretWord}`,
              type: "system",
              createdAt: new Date().toISOString(),
            });
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          }, 75000);
          return;
        }

        if (gType === "whos_spy") {
          const pair = SPY_WORD_PAIRS[crypto.randomInt(0, SPY_WORD_PAIRS.length)];
          const peers = Array.from(room.participants.values());
          const players: SpyPlayerInternal[] = peers.slice(0, 6).map((p, idx) => ({
            userId: p.userId,
            fullName: p.fullName,
            seatNo: idx + 1,
            alive: true,
            isBot: isCompanionUserId(p.userId),
            role: "civilian",
            votes: 0,
          }));
          if (players.length < 5) {
            const extraComps = pickCompanionsForGame(5 - players.length, true, new Set(players.map((p) => p.userId)));
            for (const comp of extraComps) {
              players.push({
                userId: comp.userId,
                fullName: comp.fullName,
                seatNo: players.length + 1,
                alive: true,
                isBot: true,
                role: "civilian",
                votes: 0,
              });
            }
          }
          const spyIdx = crypto.randomInt(0, players.length);
          players[spyIdx].role = "spy";

          players.forEach((pl) => {
            if (pl.isBot) {
              const hints = pl.role === "spy" ? pair[3] : pair[2];
              pl.clue = hints[crypto.randomInt(0, hints.length)];
            }
          });

          room.gameState = {
            activeGame: "whos_spy",
            status: "playing",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "Round 1: अपना गुप्त शब्द देखें, 30s में क्लू भेजें और जासूस को वोट करें!",
            whosSpy: {
              phase: "clues",
              round: 1,
              civilianWord: pair[0],
              spyWord: pair[1],
              players,
              turnIndex: 0,
              turnEndsAt: Date.now() + 30000,
              votedBy: [],
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          players.forEach((pl) => {
            if (!pl.isBot) {
              sendToUser(pl.userId, "spy:secret", {
                word: pl.role === "spy" ? pair[1] : pair[0],
                role: pl.role,
              });
            }
          });
          room.auxTimer = setTimeout(() => {
            if (
              room.gameState.activeGame !== "whos_spy" ||
              room.gameState.status !== "playing" ||
              !room.gameState.whosSpy ||
              room.gameState.whosSpy.phase !== "clues"
            ) {
              return;
            }
            room.gameState.whosSpy.phase = "voting";
            room.gameState.whosSpy.turnEndsAt = Date.now() + 25000;
            room.gameState.summaryText = "⏰ क्लू समय समाप्त! अब संदिग्ध जासूस को वोट करें।";
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            scheduleSpyVotingTimeout(room);
          }, 30000);
          return;
        }

        if (gType === "space_werewolf") {
          const peers = Array.from(room.participants.values());
          const crew: WerewolfPlayerInternal[] = peers.slice(0, 8).map((p, idx) => ({
            seatNo: idx + 1,
            userId: p.userId,
            fullName: p.fullName,
            alive: true,
            isBot: isCompanionUserId(p.userId),
            role: "crewmate",
            votes: 0,
            avatarPreset: p.avatarPreset || defaultPresetForId(p.userId),
          }));
          if (crew.length < 8) {
            const extraCrew = pickCompanionsForGame(8 - crew.length, false, new Set(crew.map((c) => c.userId)));
            for (const comp of extraCrew) {
              const seatNo = crew.length + 1;
              crew.push({
                seatNo,
                userId: comp.userId,
                fullName: comp.fullName,
                alive: true,
                isBot: true,
                role: "crewmate",
                votes: 0,
                avatarPreset: comp.avatarPreset,
              });
            }
          }
          const kIdx = crypto.randomInt(0, crew.length);
          let dIdx = crypto.randomInt(0, crew.length);
          if (dIdx === kIdx) dIdx = (kIdx + 1) % crew.length;
          crew[kIdx].role = "killer";
          crew[dIdx].role = "detective";

          room.gameState = {
            activeGame: "space_werewolf",
            status: "playing",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "मिशन शुरू! अपनी Secret Identity देखें और 30s में नाइट एक्शन पूरा करें।",
            spaceWerewolf: {
              phase: "night",
              round: 1,
              players: crew,
              lastNightEvent: "स्पेसशिप में अलर्ट जारी — Killer छिपा है!",
              votedBy: [],
              endsAt: Date.now() + 30000,
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          crew.forEach((pl) => {
            if (!pl.isBot) {
              sendToUser(pl.userId, "werewolf:identity", { role: pl.role, seatNo: pl.seatNo });
            }
          });
          scheduleWerewolfNightTimeout(room);
          return;
        }

        if (gType === "mic_grab") {
          const song = KARAOKE_SONGS[crypto.randomInt(0, KARAOKE_SONGS.length)];
          room.gameState = {
            activeGame: "mic_grab",
            status: "playing",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: `🎤 ${pMeta.fullName} ने स्टेज संभाला! लिरिक्स गाएं या चियर भेजें`,
            micGrab: {
              singerUserId: uid,
              singerName: pMeta.fullName,
              songTitle: song.title,
              lyrics: song.lyrics,
              activeLineIndex: 0,
              hpScore: 65,
              cheersCount: 1,
              queue: [],
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        if (gType === "gobang") {
          const secondHuman = Array.from(room.participants.values()).find((p) => p.userId !== uid && !isCompanionUserId(p.userId)) || null;
          room.gameState = {
            activeGame: "gobang",
            status: secondHuman ? "playing" : "waiting",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: secondHuman
              ? `मुकाबला शुरू! ${pMeta.fullName} (Black) बनाम ${secondHuman.fullName} (White)`
              : `${pMeta.fullName} (Black) तैयार हैं — 2nd Player या रूम फ्रेंड को आमंत्रित करें!`,
            gobang: {
              size: 11,
              players: { B: pMeta, W: secondHuman },
              board: Array(121).fill(null),
              turn: "B",
              lastMove: null,
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        if (gType === "bomb_cats") {
          const peers = Array.from(room.participants.values()).slice(0, 4);
          const pls = peers.map((p) => ({
            userId: p.userId,
            fullName: p.fullName,
            alive: true,
            shields: 2,
            isBot: isCompanionUserId(p.userId),
          }));
          if (pls.length < 3) {
            const extraComps = pickCompanionsForGame(3 - pls.length, true, new Set(pls.map((p) => p.userId)));
            for (const comp of extraComps) {
              pls.push({
                userId: comp.userId,
                fullName: comp.fullName,
                alive: true,
                shields: 2,
                isBot: true,
              });
            }
          }
          const maxT = crypto.randomInt(5, 9);
          room.gameState = {
            activeGame: "bomb_cats",
            status: "playing",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "💣 फ्यूज़ जल रहा है — फटने से पहले बॉम्ब पास करें!",
            bombCats: {
              players: pls,
              holderIndex: 0,
              ticksLeft: maxT,
              maxTicks: maxT,
              roundEvent: `💣 ${pls[0].fullName} के हाथ में बॉम्ब आ गया है!`,
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          runBombCatsBotTurn(room);
          return;
        }

        if (gType === "oh_my_card") {
          const peers = Array.from(room.participants.values()).slice(0, 4);
          const pls = peers.map((p) => ({
            userId: p.userId,
            fullName: p.fullName,
            hand: Array.from({ length: 5 }, createDeckCard),
            isBot: isCompanionUserId(p.userId),
          }));
          if (pls.length < 3) {
            const extraComps = pickCompanionsForGame(3 - pls.length, true, new Set(pls.map((p) => p.userId)));
            for (const comp of extraComps) {
              pls.push({
                userId: comp.userId,
                fullName: comp.fullName,
                hand: Array.from({ length: 5 }, createDeckCard),
                isBot: true,
              });
            }
          }
          const top = createDeckCard();
          room.gameState = {
            activeGame: "oh_my_card",
            status: "playing",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "🃏 रंग या नंबर मिलाएं और सबसे पहले अपने सारे कार्ड खत्म करें!",
            ohMyCard: {
              players: pls,
              turnIndex: 0,
              direction: 1,
              topCard: top,
              lastAction: `खेल शुरू! ${pls[0].fullName} की बारी है`,
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          runOhMyCardBotTurn(room);
          return;
        }

        if (gType === "tic_tac_toe") {
          const secondHuman = Array.from(room.participants.values()).find((p) => p.userId !== uid && !isCompanionUserId(p.userId)) || null;
          room.gameState = {
            activeGame: "tic_tac_toe",
            status: secondHuman ? "playing" : "waiting",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: secondHuman
              ? `1v1 मुकाबला शुरू! ${pMeta.fullName} (X) बनाम ${secondHuman.fullName} (O)`
              : `${pMeta.fullName} (X) प्रतीक्षा में हैं — 2nd Player या रूम फ्रेंड को आमंत्रित करें!`,
            ttt: {
              players: { X: pMeta, O: secondHuman },
              board: Array(9).fill(null),
              turn: "X",
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        if (gType === "ludo_dice") {
          const colors = ["#10b981", "#f59e0b", "#38bdf8", "#f43f5e"];
          const roomPeers = Array.from(room.participants.values()).slice(0, 4);
          const racePlayers = roomPeers.map((hp, idx) => ({
            userId: hp.userId,
            fullName: hp.fullName,
            color: colors[idx] || "#a855f7",
            position: 0,
            lastRoll: null,
            isBot: isCompanionUserId(hp.userId),
          }));
          if (!racePlayers.some((rp) => rp.userId === pMeta.userId)) {
            racePlayers.unshift({
              userId: pMeta.userId,
              fullName: pMeta.fullName,
              color: colors[0],
              position: 0,
              lastRoll: null,
              isBot: isCompanionUserId(pMeta.userId),
            });
          }
          const isReadyNow = racePlayers.length >= 2;
          room.gameState = {
            activeGame: "ludo_dice",
            status: isReadyNow ? "playing" : "waiting",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: isReadyNow
              ? `${racePlayers[0].fullName} की बारी — 30 कदम की लाइव रेस शुरू!`
              : "2-4 खिलाड़ी या लाइव रूम साथी जोड़ें — 30 कदम तक पहले पहुँचने वाला विजेता!",
            dice: {
              players: racePlayers.slice(0, 4),
              turnIndex: 0,
              target: 30,
              lastEvent: isReadyNow
                ? `${racePlayers.length} लाइव खिलाड़ियों के साथ रेस शुरू!`
                : `${pMeta.fullName} रेस लॉबी में शामिल हुए`,
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          runDiceTurnIfBot(room);
          return;
        }

        if (gType === "quiz_battle") {
          const firstQ = pickQuizQuestion();
          const initialScores: Record<string, { userId: string; fullName: string; score: number }> = {
            [uid]: { userId: uid, fullName: prog.fullName, score: 0 },
          };
          for (const part of room.participants.values()) {
            if (!initialScores[part.userId]) {
              initialScores[part.userId] = { userId: part.userId, fullName: part.fullName, score: 0 };
            }
          }
          const quizComps = pickCompanionsForGame(2, true, new Set(Object.keys(initialScores)));
          for (const comp of quizComps) {
            initialScores[comp.userId] = { userId: comp.userId, fullName: comp.fullName, score: 0 };
          }
          room.gameState = {
            activeGame: "quiz_battle",
            status: "playing",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "लाइव क्विज़ राउंड 1/5 शुरू हो गया है!",
            quiz: {
              questionIndex: 0,
              totalQuestions: 5,
              questionId: `q_${Date.now()}_0`,
              question: firstQ.q,
              options: firstQ.opts,
              correctIndex: firstQ.ans,
              revealCorrectIndex: null,
              roundEndsAt: Date.now() + 14000,
              scores: initialScores,
              answeredThisRound: [],
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          room.quizTimer = setTimeout(() => finishQuizRound(room), 14000);
          return;
        }

        if (gType === "color_arena") {
          const roundId = (room.gameState.round || 0) + 1;
          room.gameState = {
            activeGame: "color_arena",
            status: "playing",
            round: roundId,
            winnerUserId: null,
            winnerName: null,
            summaryText: `पार्टी कलर राउंड #${roundId} खुला है — 18 सेकंड में लकी कलर या नंबर चुनें!`,
            colorArena: {
              roundId,
              endsAt: Date.now() + 18000,
              bets: [],
              lastResult: room.gameState.colorArena?.lastResult,
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          room.colorTimer = setTimeout(() => finishColorRound(room), 18000);
          return;
        }

        if (gType === "tile_connect") {
          const emojis = ["🐥", "🐻", "🍓", "🦊", "🐼", "🍉", "🐸", "🦋"];
          const deck = [...emojis, ...emojis]
            .sort(() => Math.random() - 0.5)
            .map((emoji, idx) => ({ id: idx, emoji, matched: false }));
          const scores: Record<string, { userId: string; fullName: string; pairs: number; moves: number; score: number }> = {
            [uid]: { userId: uid, fullName: prog.fullName, pairs: 0, moves: 0, score: 0 },
          };
          for (const part of room.participants.values()) {
            if (!scores[part.userId]) {
              scores[part.userId] = { userId: part.userId, fullName: part.fullName, pairs: 0, moves: 0, score: 0 };
            }
          }
          room.gameState = {
            activeGame: "tile_connect",
            status: "playing",
            round: (room.gameState.round || 0) + 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "Tile Connect Live Arena शुरू — सबसे तेज़ 8 जोड़े मिलाएं!",
            tileConnect: {
              tiles: deck,
              selectedByUser: {},
              scores,
              lastEvent: `${prog.fullName} ने नया Tile Board शुरू किया`,
              startedAt: Date.now(),
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        if (gType === "reflex_math") {
          const startedAt = Date.now();
          const endsAt = startedAt + 25000;
          const scores: Record<string, { userId: string; fullName: string; score: number; correct: number; total: number; isBot?: boolean }> = {
            [uid]: { userId: uid, fullName: prog.fullName, score: 0, correct: 0, total: 0 },
          };
          const questionsByUser: Record<string, { questionId: string; prompt: string; options: number[]; correctAnswer: number }> = {
            [uid]: buildMathQuestion(),
          };
          for (const part of room.participants.values()) {
            const isComp = isCompanionUserId(part.userId);
            if (!scores[part.userId]) {
              scores[part.userId] = { userId: part.userId, fullName: part.fullName, score: 0, correct: 0, total: 0, isBot: isComp };
            }
            if (!isComp && !questionsByUser[part.userId]) {
              questionsByUser[part.userId] = buildMathQuestion();
            }
          }
          const extraMathComps = pickCompanionsForGame(2, true, new Set(Object.keys(scores)));
          for (const comp of extraMathComps) {
            scores[comp.userId] = { userId: comp.userId, fullName: comp.fullName, score: 0, correct: 0, total: 0, isBot: true };
          }
          room.gameState = {
            activeGame: "reflex_math",
            status: "playing",
            round: (room.gameState.round || 0) + 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "25 सेकंड Live Speed Math Sprint शुरू! हर सही उत्तर पर +25 Pts!",
            reflexMath: {
              endsAt,
              startedAt,
              questionsByUser,
              scores,
              lastEvent: "Live Sprint शुरू — तेज़ गणना करें!",
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          room.auxTimer = setInterval(() => {
            const rm = room.gameState.reflexMath;
            if (!rm || room.gameState.activeGame !== "reflex_math" || room.gameState.status !== "playing") {
              if (room.auxTimer) clearInterval(room.auxTimer as any);
              room.auxTimer = undefined;
              return;
            }
            if (Date.now() >= rm.endsAt) {
              finishReflexMathGame(room);
              return;
            }
            let updatedBot = false;
            for (const bot of Object.values(rm.scores)) {
              if ((bot.isBot || isCompanionUserId(bot.userId)) && Math.random() < 0.58) {
                bot.total += 1;
                if (Math.random() < 0.82) {
                  bot.correct += 1;
                  bot.score += 25;
                }
                updatedBot = true;
              }
            }
            if (updatedBot) {
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
          }, 2600) as unknown as NodeJS.Timeout;
          return;
        }

        if (gType === "kbc_crorepati") {
          startKbcHotSeatRound(room, uid, prog);
          return;
        }
      }

      // =========================================================================
      // Game In-Round Actions
      // =========================================================================
      if (event === "game:action") {
        const action = String(payload.action || "");

        // Draw & Guess host finish / skip
        if (room.gameState.activeGame === "draw_guess" && room.gameState.drawGuess) {
          const dg = room.gameState.drawGuess;
          if (action === "draw:hint") {
            dg.wordHint = dg.secretWord
              .split("")
              .map((ch, idx) => (ch === " " ? "  " : idx === 0 || idx === dg.secretWord.length - 1 ? ch : "_"))
              .join(" ");
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          if (action === "draw:guess" && room.gameState.status === "playing" && dg.drawerUserId !== uid) {
            const guessText = String(payload.guess || "").trim().slice(0, 80);
            const cleanGuess = guessText.toLowerCase().replace(/[^a-z0-9]/g, "");
            const cleanSecret = dg.secretWord.toLowerCase().replace(/[^a-z0-9]/g, "");
            if (cleanGuess && cleanGuess === cleanSecret && !dg.guessedUserIds.includes(uid)) {
              dg.guessedUserIds.push(uid);
              if (!dg.scores[uid]) dg.scores[uid] = { userId: uid, fullName: prog.fullName, score: 0 };
              dg.scores[uid].score += 100;
              if (dg.drawerUserId && !isCompanionUserId(dg.drawerUserId)) {
                if (!dg.scores[dg.drawerUserId]) {
                  dg.scores[dg.drawerUserId] = { userId: dg.drawerUserId, fullName: dg.drawerName, score: 0 };
                }
                dg.scores[dg.drawerUserId].score += 40;
              }
              const gRes = awardPlayerProgress(uid, { xpDelta: 45, coinsDelta: 40, isWin: true, isGamePlayed: true });
              broadcastPlayerGrowth(uid, gRes.leveledUp);
              if (dg.drawerUserId && !isCompanionUserId(dg.drawerUserId)) {
                const dRes = awardPlayerProgress(dg.drawerUserId, { xpDelta: 25, coinsDelta: 20 });
                broadcastPlayerGrowth(dg.drawerUserId, dRes.leveledUp);
              }
              if (room.auxTimer) {
                clearTimeout(room.auxTimer);
                room.auxTimer = undefined;
              }
              dg.revealedWord = dg.secretWord;
              room.gameState.status = "finished";
              room.gameState.winnerUserId = uid;
              room.gameState.winnerName = prog.fullName;
              room.gameState.summaryText = `🎉 ${prog.fullName} ने सही शब्द "${dg.secretWord}" पहचान लिया! (+45 XP, +40 Coins)`;
              appendRoomMessage(room, {
                id: `msg_${Date.now()}_guess`,
                userId: uid,
                fullName: prog.fullName,
                level: prog.level,
                text: `🎉 *** (सही शब्द पहचाना! +40 Coins)`,
                type: "system",
                createdAt: new Date().toISOString(),
              });
              broadcastLeaderboard();
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            } else if (guessText) {
              appendRoomMessage(room, {
                id: `msg_${Date.now()}_guess_try`,
                userId: uid,
                fullName: prog.fullName,
                username: prog.username,
                photoUrl: prog.photoUrl,
                level: prog.level,
                text: guessText,
                type: "chat",
                createdAt: new Date().toISOString(),
              });
            }
            return;
          }
          if (action === "draw:ai_guess") {
            const [guesserA, guesserB] = pickCompanionsForGame(2, true);
            const activeGuesser = ensurePlayerProgress((guesserA || LIVE_COMPANION_PROFILES[0]).userId);
            const secondGuesser = ensurePlayerProgress((guesserB || LIVE_COMPANION_PROFILES[1]).userId);
            const guessRight = Math.random() < 0.72;
            if (guessRight) {
              if (room.auxTimer) {
                clearTimeout(room.auxTimer);
                room.auxTimer = undefined;
              }
              room.gameState.status = "finished";
              dg.revealedWord = dg.secretWord;
              room.gameState.winnerUserId = activeGuesser.userId;
              room.gameState.winnerName = activeGuesser.fullName;
              room.gameState.summaryText = `🎨 ${activeGuesser.fullName} ने आपकी ड्राइंग "${dg.secretWord}" पहचान ली! (+35 XP, +30 Coins)`;
              const dRes = awardPlayerProgress(uid, { xpDelta: 35, coinsDelta: 30, isWin: true, isGamePlayed: true });
              broadcastPlayerGrowth(uid, dRes.leveledUp);
              appendRoomMessage(room, {
                id: `msg_${Date.now()}_comp`,
                userId: activeGuesser.userId,
                fullName: activeGuesser.fullName,
                photoUrl: activeGuesser.photoUrl,
                level: activeGuesser.level,
                text: `अरे वाह! तुमने "${dg.secretWord}" बहुत ही बढ़िया बनाया! 🎉`,
                type: "chat",
                createdAt: new Date().toISOString(),
              });
              broadcastLeaderboard();
            } else {
              appendRoomMessage(room, {
                id: `msg_${Date.now()}_comp`,
                userId: secondGuesser.userId,
                fullName: secondGuesser.fullName,
                photoUrl: secondGuesser.photoUrl,
                level: secondGuesser.level,
                text: `थोड़ा और डिटेल बनाओ ना... मैं बस गेस करने ही वाली हूँ! 🤔`,
                type: "chat",
                createdAt: new Date().toISOString(),
              });
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
        }

        // Who's the Spy actions
        if (room.gameState.activeGame === "whos_spy" && room.gameState.whosSpy) {
          const spy = room.gameState.whosSpy;
          if (action === "spy:clue" && spy.phase === "clues") {
            const p = spy.players.find((x) => x.userId === uid);
            if (!p) return;
            p.clue = String(payload.clue || "मेरा संकेत तैयार है").trim().slice(0, 60);
            const allHumansClued = spy.players.filter((x) => x.alive && !x.isBot).every((x) => Boolean(x.clue));
            if (allHumansClued) {
              if (room.auxTimer) {
                clearTimeout(room.auxTimer);
                room.auxTimer = undefined;
              }
              spy.phase = "voting";
              spy.turnEndsAt = Date.now() + 25000;
              room.gameState.summaryText = "सभी क्लू आ चुके हैं! अब संदिग्ध जासूस को वोट करें।";
              scheduleSpyVotingTimeout(room);
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          if (action === "spy:done" && spy.phase === "clues") {
            if (room.auxTimer) {
              clearTimeout(room.auxTimer);
              room.auxTimer = undefined;
            }
            spy.phase = "voting";
            spy.turnEndsAt = Date.now() + 25000;
            room.gameState.summaryText = "वोटिंग शुरू! किसे बाहर करना है चुनें।";
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            scheduleSpyVotingTimeout(room);
            return;
          }
          if (action === "spy:vote" && spy.phase === "voting") {
            if (spy.votedBy.includes(uid)) return;
            const targetId = String(payload.targetUserId || "");
            const target = spy.players.find((x) => x.userId === targetId && x.alive);
            if (!target) return;
            spy.votedBy.push(uid);
            target.votes += 1;

            const aliveHumans = spy.players.filter((x) => x.alive && !x.isBot);
            if (spy.votedBy.length >= aliveHumans.length) {
              resolveSpyVoting(room);
            } else {
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
            return;
          }
        }

        // Space Werewolf actions
        if (room.gameState.activeGame === "space_werewolf" && room.gameState.spaceWerewolf) {
          const sw = room.gameState.spaceWerewolf;
          if (action === "sw:night_action" && sw.phase === "night") {
            const me = sw.players.find((p) => p.userId === uid);
            if (!me || !me.alive) return;
            if (room.auxTimer) {
              clearTimeout(room.auxTimer);
              room.auxTimer = undefined;
            }
            const targetSeat = Number(payload.targetSeatNo);
            const target = sw.players.find((p) => p.seatNo === targetSeat && p.alive);
            if (me && target) {
              if (me.role === "detective") {
                sw.inspectedHint = `जांच रिपोर्ट: Seat #${target.seatNo} (${target.fullName}) एक ${target.role.toUpperCase()} हैं!`;
              } else if (me.role === "killer" && target.userId !== uid) {
                target.alive = false;
                sw.lastNightEvent = `🚨 अलर्ट: रात में Seat #${target.seatNo} (${target.fullName}) को बाहर कर दिया गया!`;
              } else {
                sw.lastNightEvent = `🛰️ आपने अपना मिशन टास्क पूरा किया — मीटिंग शुरू!`;
              }
            }
            // If killer is bot, eliminate a random crewmate cleanly
            const killer = sw.players.find((p) => p.role === "killer" && p.alive);
            if (killer?.isBot) {
              const victims = sw.players.filter((p) => p.alive && p.role !== "killer");
              const v = victims[crypto.randomInt(0, victims.length)];
              if (v) {
                v.alive = false;
                sw.lastNightEvent = `🚨 अलर्ट: रात में Seat #${v.seatNo} (${v.fullName}) अंतरिक्ष से बाहर कर दिए गए!`;
              }
            }
            const aliveHumansAfterNight = sw.players.filter((p) => p.alive && !p.isBot).length;
            if (aliveHumansAfterNight === 0 || sw.players.filter((p) => p.alive).length <= 2) {
              const killerAlive = Boolean(sw.players.find((p) => p.role === "killer" && p.alive));
              sw.phase = "result";
              room.gameState.status = "finished";
              room.gameState.winnerName = killerAlive
                ? sw.players.find((p) => p.role === "killer")?.fullName || "Killer"
                : "Space Crewmates";
              room.gameState.summaryText = killerAlive
                ? `🩸 Killer जीत गए! रात में अंतिम सक्रिय खिलाड़ी बाहर हो गए।`
                : `🚀 Space Crewmates जीत गए!`;
              sw.players.forEach((pl) => {
                if (!pl.isBot) {
                  const won = !killerAlive ? pl.role !== "killer" : pl.role === "killer";
                  const r = awardPlayerProgress(pl.userId, {
                    xpDelta: won ? 75 : 25,
                    coinsDelta: won ? 65 : 15,
                    isWin: won,
                    isGamePlayed: true,
                  });
                  broadcastPlayerGrowth(pl.userId, r.leveledUp);
                }
              });
              broadcastLeaderboard();
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
              return;
            }
            sw.phase = "voting";
            sw.endsAt = Date.now() + 30000;
            room.gameState.summaryText = "इमरजेंसी मीटिंग! चर्चा करें और Killer को वोट करके बाहर करें।";
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            scheduleWerewolfVotingTimeout(room);
            return;
          }

          if (action === "sw:vote" && sw.phase === "voting") {
            const me = sw.players.find((p) => p.userId === uid);
            if (!me || !me.alive || sw.votedBy.includes(uid)) return;
            const targetSeat = Number(payload.targetSeatNo);
            const target = sw.players.find((p) => p.seatNo === targetSeat && p.alive);
            if (!target) return;
            sw.votedBy.push(uid);
            target.votes += 1;

            const aliveHumans = sw.players.filter((p) => p.alive && !p.isBot);
            if (sw.votedBy.length >= aliveHumans.length) {
              resolveWerewolfVoting(room);
            } else {
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
            return;
          }
        }

        // Mic Grab actions
        if (room.gameState.activeGame === "mic_grab" && room.gameState.micGrab) {
          const mg = room.gameState.micGrab;
          if (action === "mic:grab") {
            const song = KARAOKE_SONGS[crypto.randomInt(0, KARAOKE_SONGS.length)];
            mg.singerUserId = uid;
            mg.singerName = prog.fullName;
            mg.songTitle = song.title;
            mg.lyrics = song.lyrics;
            mg.activeLineIndex = 0;
            mg.hpScore = 60;
            mg.queue = mg.queue.filter((q) => q.userId !== uid);
            room.gameState.summaryText = `🎤 ${prog.fullName} ने माइक थाम लिया है — "${song.title}"`;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          if (action === "mic:next_song") {
            const otherSongs = KARAOKE_SONGS.filter((s) => s.title !== mg.songTitle);
            const song = otherSongs[crypto.randomInt(0, otherSongs.length)] || KARAOKE_SONGS[0];
            mg.songTitle = song.title;
            mg.lyrics = song.lyrics;
            mg.activeLineIndex = 0;
            room.gameState.summaryText = `🎵 नया गाना चुना गया: "${song.title}"`;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          if (action === "mic:join_queue") {
            const exists = mg.queue.some((q) => q.userId === uid);
            if (exists) {
              mg.queue = mg.queue.filter((q) => q.userId !== uid);
              room.gameState.summaryText = `${prog.fullName} सिंगिंग कतार से बाहर आए`;
            } else {
              mg.queue.push({ userId: uid, fullName: prog.fullName });
              room.gameState.summaryText = `🎟️ ${prog.fullName} सिंगिंग कतार में जुड़े (#${mg.queue.length})`;
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          if (action === "mic:sing_line") {
            mg.hpScore = Math.min(100, mg.hpScore + 10);
            if (mg.activeLineIndex < mg.lyrics.length - 1) {
              mg.activeLineIndex += 1;
            } else {
              mg.activeLineIndex = 0;
              const r = awardPlayerProgress(uid, { xpDelta: 40, coinsDelta: 35, isWin: true, isGamePlayed: true });
              broadcastPlayerGrowth(uid, r.leveledUp);
              room.gameState.summaryText = `🌟 ${prog.fullName} ने शानदार परफॉर्मेंस पूरी की! (+40 XP, +35 Coins)`;
              if (mg.queue.length > 0) {
                const nextSinger = mg.queue.shift()!;
                const nextSong = KARAOKE_SONGS[crypto.randomInt(0, KARAOKE_SONGS.length)];
                mg.singerUserId = nextSinger.userId;
                mg.singerName = nextSinger.fullName;
                mg.songTitle = nextSong.title;
                mg.lyrics = nextSong.lyrics;
                mg.hpScore = 65;
                room.gameState.summaryText = `🌟 गाना पूरा! अब कतार से ${nextSinger.fullName} स्टेज पर आए!`;
              }
              broadcastLeaderboard();
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          if (action === "mic:cheer") {
            mg.cheersCount += 1;
            mg.hpScore = Math.min(100, mg.hpScore + 8);
            const r = awardPlayerProgress(uid, { xpDelta: 10, coinsDelta: 5 });
            broadcastPlayerGrowth(uid, r.leveledUp);
            appendRoomMessage(room, {
              id: `cheer_${Date.now()}`,
              userId: uid,
              fullName: prog.fullName,
              level: prog.level,
              text: `👏 ${prog.fullName} ने सिंगर को शानदार चियर दिया!`,
              type: "system",
              createdAt: new Date().toISOString(),
            });
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
        }

        // Gobang actions
        if (room.gameState.activeGame === "gobang" && room.gameState.gobang) {
          const gb = room.gameState.gobang;
          if (action === "gobang:join") {
            const pMeta = room.participants.get(uid);
            if (!pMeta || gb.players.B?.userId === uid) return;
            if (!gb.players.W) {
              gb.players.W = pMeta;
              room.gameState.status = "playing";
              room.gameState.summaryText = `मैच शुरू! ${gb.players.B?.fullName} (Black) की चाल`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
            return;
          }
          if (action === "gobang:bot_join") {
            if (!gb.players.W) {
              const compSeed = pickCompanionsForGame(1, true, new Set([gb.players.B?.userId || ""]))[0] || LIVE_COMPANION_PROFILES[0];
              const comp = ensurePlayerProgress(compSeed.userId);
              gb.players.W = {
                userId: comp.userId,
                fullName: comp.fullName,
                username: comp.username,
                photoUrl: comp.photoUrl,
                avatarPreset: comp.avatarPreset,
                level: comp.level,
                rankTitle: comp.rankTitle,
              };
              room.gameState.status = "playing";
              room.gameState.summaryText = `मैच शुरू vs ${comp.fullName}! ${gb.players.B?.fullName} (Black) की चाल`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
            return;
          }
          if (action === "gobang:move" && room.gameState.status === "playing") {
            const idx = Number(payload.cell);
            if (!Number.isInteger(idx) || idx < 0 || idx >= gb.size * gb.size || gb.board[idx] !== null) return;
            const mark = gb.turn;
            const expected = gb.players[mark];
            if (!expected || expected.userId !== uid) return;

            gb.board[idx] = mark;
            gb.lastMove = idx;
            const winCells = checkGobangWin(gb.board, gb.size);
            if (winCells) {
              gb.winningCells = winCells;
              room.gameState.status = "finished";
              room.gameState.winnerUserId = expected.userId;
              room.gameState.winnerName = expected.fullName;
              room.gameState.summaryText = `🏆 ${expected.fullName} ने 5-in-a-Row बना लिया! (+60 XP, +50 Coins)`;
              const wRes = awardPlayerProgress(expected.userId, { xpDelta: 60, coinsDelta: 50, isWin: true, isGamePlayed: true });
              broadcastPlayerGrowth(expected.userId, wRes.leveledUp);
              broadcastLeaderboard();
            } else {
              gb.turn = mark === "B" ? "W" : "B";
              const nextP = gb.players[gb.turn];
              if (nextP && isCompanionUserId(nextP.userId)) {
                const botCell = pickGobangBotCell(gb.board, gb.size, idx);
                if (botCell !== undefined) {
                  gb.board[botCell] = "W";
                  gb.lastMove = botCell;
                  const botWin = checkGobangWin(gb.board, gb.size);
                  if (botWin) {
                    gb.winningCells = botWin;
                    room.gameState.status = "finished";
                    room.gameState.winnerUserId = nextP.userId;
                    room.gameState.winnerName = nextP.fullName;
                    room.gameState.summaryText = `🏆 ${nextP.fullName} ने 5-in-a-Row पूरा किया!`;
                    const r = awardPlayerProgress(uid, { xpDelta: 20, coinsDelta: 15, isGamePlayed: true });
                    broadcastPlayerGrowth(uid, r.leveledUp);
                    broadcastLeaderboard();
                  } else {
                    gb.turn = "B";
                    room.gameState.summaryText = `आपकी चाल (${gb.players.B?.fullName})`;
                  }
                }
              } else {
                room.gameState.summaryText = `${nextP?.fullName} की चाल`;
              }
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
        }

        // BOMB Cats actions
        if (room.gameState.activeGame === "bomb_cats" && room.gameState.bombCats && room.gameState.status === "playing") {
          const bc = room.gameState.bombCats;
          const holder = bc.players[bc.holderIndex];
          if (!holder || holder.userId !== uid) return;

          if (action === "bomb:defuse" && holder.shields > 0) {
            holder.shields -= 1;
            bc.ticksLeft += 2;
            bc.roundEvent = `🛡️ ${holder.fullName} ने शील्ड इस्तेमाल की (+2 फ्यूज़ टाइम)!`;
          } else {
            bc.ticksLeft -= 1;
            if (bc.ticksLeft <= 0) {
              holder.alive = false;
              bc.roundEvent = `💥 BOOM! ${holder.fullName} बॉम्ब ब्लास्ट से बाहर हो गए!`;
              const alive = bc.players.filter((p) => p.alive);
              if (alive.length <= 1) {
                const win = alive[0];
                room.gameState.status = "finished";
                room.gameState.winnerUserId = win?.userId || null;
                room.gameState.winnerName = win?.fullName || null;
                room.gameState.summaryText = `🏆 ${win?.fullName} ने BOMB Cats जीत लिया!`;
                bc.players.forEach((pl) => {
                  if (!pl.isBot) {
                    const won = pl.userId === win?.userId;
                    const r = awardPlayerProgress(pl.userId, {
                      xpDelta: won ? 70 : 25,
                      coinsDelta: won ? 60 : 15,
                      isWin: won,
                      isGamePlayed: true,
                    });
                    broadcastPlayerGrowth(pl.userId, r.leveledUp);
                  }
                });
                broadcastLeaderboard();
                broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
                return;
              }
              bc.maxTicks = crypto.randomInt(5, 9);
              bc.ticksLeft = bc.maxTicks;
            } else {
              bc.roundEvent = `💣 ${holder.fullName} ने तेज़ी से बॉम्ब आगे फेंका!`;
            }
          }

          let nextIdx = (bc.holderIndex + 1) % bc.players.length;
          while (!bc.players[nextIdx].alive) nextIdx = (nextIdx + 1) % bc.players.length;
          bc.holderIndex = nextIdx;
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          runBombCatsBotTurn(room);
          return;
        }

        // Oh My Card actions
        if (room.gameState.activeGame === "oh_my_card" && room.gameState.ohMyCard && room.gameState.status === "playing") {
          const omc = room.gameState.ohMyCard;
          const cur = omc.players[omc.turnIndex];
          if (!cur || cur.userId !== uid) return;

          if (action === "card:play") {
            const cardId = String(payload.cardId || "");
            const idx = cur.hand.findIndex((c) => c.id === cardId);
            if (idx < 0) return;
            const chosen = cur.hand[idx];
            if (chosen.color !== omc.topCard.color && chosen.value !== omc.topCard.value) {
              sendWs(ws, "error:notice", { message: "सही कार्ड चुनें — रंग या नंबर ऊपर वाले कार्ड से मिलना चाहिए!" });
              return;
            }
            cur.hand.splice(idx, 1);
            omc.topCard = chosen;
            omc.lastAction = `🃏 ${cur.fullName} ने ${chosen.color.toUpperCase()} ${chosen.value} खेला`;

            if (cur.hand.length === 0) {
              room.gameState.status = "finished";
              room.gameState.winnerUserId = cur.userId;
              room.gameState.winnerName = cur.fullName;
              room.gameState.summaryText = `🏆 ${cur.fullName} ने Oh My Card जीत लिया! (+70 XP, +60 Coins)`;
              const res = awardPlayerProgress(uid, { xpDelta: 70, coinsDelta: 60, isWin: true, isGamePlayed: true });
              broadcastPlayerGrowth(uid, res.leveledUp);
              broadcastLeaderboard();
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
              return;
            }
            const step = chosen.value === "SKIP" ? 2 : 1;
            omc.turnIndex = (omc.turnIndex + step) % omc.players.length;
            if (chosen.value === "+2") {
              const nxt = omc.players[omc.turnIndex];
              nxt.hand.push(createDeckCard(), createDeckCard());
              omc.lastAction += ` (+2 → ${nxt.fullName})`;
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            runOhMyCardBotTurn(room);
            return;
          }

          if (action === "card:draw") {
            cur.hand.push(createDeckCard());
            omc.lastAction = `🃏 ${cur.fullName} ने नया कार्ड उठाया`;
            omc.turnIndex = (omc.turnIndex + 1) % omc.players.length;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            runOhMyCardBotTurn(room);
            return;
          }
        }

        // Tic-Tac-Toe actions (with Tactical Bot Support!)
        if (room.gameState.activeGame === "tic_tac_toe" && room.gameState.ttt) {
          const ttt = room.gameState.ttt;
          if (action === "ttt:join") {
            const pMeta = room.participants.get(uid);
            if (!pMeta || ttt.players.X?.userId === uid) return;
            if (!ttt.players.O) {
              ttt.players.O = pMeta;
              room.gameState.status = "playing";
              room.gameState.summaryText = `मैच शुरू! ${ttt.players.X?.fullName} (X) की चाल`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
            return;
          }
          if (action === "ttt:bot_join") {
            if (!ttt.players.O) {
              const compSeed = pickCompanionsForGame(1, true, new Set([ttt.players.X?.userId || ""]))[0] || LIVE_COMPANION_PROFILES[1];
              const comp = ensurePlayerProgress(compSeed.userId);
              ttt.players.O = {
                userId: comp.userId,
                fullName: comp.fullName,
                username: comp.username,
                photoUrl: comp.photoUrl,
                avatarPreset: comp.avatarPreset,
                level: comp.level,
                rankTitle: comp.rankTitle,
              };
              room.gameState.status = "playing";
              room.gameState.summaryText = `मैच शुरू vs ${comp.fullName}! ${ttt.players.X?.fullName} (X) की चाल`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
            return;
          }
          if (action === "ttt:move" && room.gameState.status === "playing") {
            const cell = Number(payload.cell);
            if (!Number.isInteger(cell) || cell < 0 || cell > 8 || ttt.board[cell] !== null) return;
            const currentMark = ttt.turn;
            const expectedPlayer = ttt.players[currentMark];
            if (!expectedPlayer || expectedPlayer.userId !== uid) return;

            const checkTtt = () => {
              const lines = [
                [0, 1, 2], [3, 4, 5], [6, 7, 8],
                [0, 3, 6], [1, 4, 7], [2, 5, 8],
                [0, 4, 8], [2, 4, 6],
              ];
              return lines.find((l) => ttt.board[l[0]] && ttt.board[l[0]] === ttt.board[l[1]] && ttt.board[l[0]] === ttt.board[l[2]]);
            };

            ttt.board[cell] = currentMark;
            const winLine = checkTtt();
            if (winLine) {
              ttt.winningLine = winLine;
              room.gameState.status = "finished";
              room.gameState.winnerUserId = expectedPlayer.userId;
              room.gameState.winnerName = expectedPlayer.fullName;
              room.gameState.summaryText = `🏆 ${expectedPlayer.fullName} (${currentMark}) जीत गए! (+60 XP, +50 Coins)`;
              const winRes = awardPlayerProgress(expectedPlayer.userId, { xpDelta: 60, coinsDelta: 50, isWin: true, isGamePlayed: true });
              broadcastPlayerGrowth(expectedPlayer.userId, winRes.leveledUp);
              const other = currentMark === "X" ? ttt.players.O : ttt.players.X;
              if (other && !isCompanionUserId(other.userId)) {
                const loseRes = awardPlayerProgress(other.userId, { xpDelta: 15, coinsDelta: 10, isGamePlayed: true });
                broadcastPlayerGrowth(other.userId, loseRes.leveledUp);
              }
              broadcastLeaderboard();
            } else if (ttt.board.every((c) => c !== null)) {
              room.gameState.status = "finished";
              room.gameState.summaryText = "🤝 मैच बराबरी (Draw) पर समाप्त हुआ! (+25 XP)";
              [ttt.players.X, ttt.players.O].forEach((pl) => {
                if (pl && !isCompanionUserId(pl.userId)) {
                  const r = awardPlayerProgress(pl.userId, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
                  broadcastPlayerGrowth(pl.userId, r.leveledUp);
                }
              });
              broadcastLeaderboard();
            } else {
              ttt.turn = currentMark === "X" ? "O" : "X";
              const nextP = ttt.players[ttt.turn];
              if (nextP && isCompanionUserId(nextP.userId)) {
                const pick = pickTttBotCell(ttt.board);
                if (pick !== null) {
                  ttt.board[pick] = "O";
                }
                const botWin = checkTtt();
                if (botWin) {
                  ttt.winningLine = botWin;
                  room.gameState.status = "finished";
                  room.gameState.winnerUserId = nextP.userId;
                  room.gameState.winnerName = nextP.fullName;
                  room.gameState.summaryText = `🏆 ${nextP.fullName} जीत गईं — फिर से रीमैच खेलें!`;
                  const r = awardPlayerProgress(uid, { xpDelta: 15, coinsDelta: 10, isGamePlayed: true });
                  broadcastPlayerGrowth(uid, r.leveledUp);
                  broadcastLeaderboard();
                } else if (ttt.board.every((c) => c !== null)) {
                  room.gameState.status = "finished";
                  room.gameState.summaryText = "🤝 बराबरी (Draw)! (+25 XP)";
                  const r = awardPlayerProgress(uid, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
                  broadcastPlayerGrowth(uid, r.leveledUp);
                  broadcastLeaderboard();
                } else {
                  ttt.turn = "X";
                  room.gameState.summaryText = `${ttt.players.X?.fullName} (X) की चाल`;
                }
              } else {
                room.gameState.summaryText = `${nextP?.fullName} (${ttt.turn}) की चाल`;
              }
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
        }

        // Ludo Dice Sprint (with live Squad companion join support)
        if (room.gameState.activeGame === "ludo_dice" && room.gameState.dice) {
          const dice = room.gameState.dice;
          const colors = ["#10b981", "#f59e0b", "#38bdf8", "#f43f5e"];

          if (action === "dice:join") {
            const pMeta = room.participants.get(uid);
            if (!pMeta || dice.players.some((p) => p.userId === uid) || dice.players.length >= 4) return;
            dice.players.push({
              userId: pMeta.userId,
              fullName: pMeta.fullName,
              color: colors[dice.players.length] || "#a855f7",
              position: 0,
              lastRoll: null,
            });
            dice.lastEvent = `${pMeta.fullName} रेस में शामिल हुए!`;
            if (dice.players.length >= 2 && room.gameState.status === "waiting") {
              room.gameState.status = "playing";
              room.gameState.summaryText = `${dice.players[dice.turnIndex].fullName} की बारी — पासा फेंकें!`;
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            runDiceTurnIfBot(room);
            return;
          }

          if (action === "dice:bot_join") {
            const needed = Math.max(0, 4 - dice.players.length);
            const comps = pickCompanionsForGame(needed, true, new Set(dice.players.map((p) => p.userId)));
            for (const comp of comps) {
              dice.players.push({
                userId: comp.userId,
                fullName: comp.fullName,
                color: colors[dice.players.length] || "#a855f7",
                position: 0,
                lastRoll: null,
                isBot: true,
              });
            }
            room.gameState.status = "playing";
            room.gameState.summaryText = `${dice.players[dice.turnIndex].fullName} की बारी — पासा फेंकें!`;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            runDiceTurnIfBot(room);
            return;
          }

          if (action === "dice:begin" && dice.players.length >= 1) {
            room.gameState.status = "playing";
            room.gameState.summaryText = `${dice.players[dice.turnIndex].fullName} की बारी — पासा फेंकें!`;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            runDiceTurnIfBot(room);
            return;
          }

          if (action === "dice:roll" && room.gameState.status === "playing") {
            const currentPlayer = dice.players[dice.turnIndex];
            if (!currentPlayer || currentPlayer.userId !== uid) return;

            const roll = crypto.randomInt(1, 7);
            currentPlayer.lastRoll = roll;
            let nextPos = currentPlayer.position + roll;
            let note = `${currentPlayer.fullName} ने 🎲 ${roll} फेंका`;

            if (nextPos > dice.target) {
              nextPos = currentPlayer.position;
              note += ` (30 के ठीक अंदर आने के लिए ${dice.target - currentPlayer.position} या कम चाहिए)`;
            } else {
              if (nextPos === 7 || nextPos === 14 || nextPos === 21) {
                nextPos += 2;
                note += ` ⚡ बूस्ट +2 कदम!`;
              } else if (nextPos === 18) {
                nextPos -= 2;
                note += ` 🌀 स्लिप -2 कदम!`;
              }
              currentPlayer.position = nextPos;
            }

            if (currentPlayer.position >= dice.target) {
              room.gameState.status = "finished";
              room.gameState.winnerUserId = currentPlayer.userId;
              room.gameState.winnerName = currentPlayer.fullName;
              dice.lastEvent = `🏆 ${currentPlayer.fullName} फिनिश लाइन (30) पर पहुँच गए!`;
              room.gameState.summaryText = `${currentPlayer.fullName} विजेता! (+80 XP, +70 Coins)`;

              dice.players.forEach((pl) => {
                if (!pl.isBot) {
                  const isWin = pl.userId === currentPlayer.userId;
                  const r = awardPlayerProgress(pl.userId, {
                    xpDelta: isWin ? 80 : 25,
                    coinsDelta: isWin ? 70 : 15,
                    isWin,
                    isGamePlayed: true,
                  });
                  broadcastPlayerGrowth(pl.userId, r.leveledUp);
                }
              });
              broadcastLeaderboard();
            } else {
              if (roll !== 6) {
                dice.turnIndex = (dice.turnIndex + 1) % dice.players.length;
              } else {
                note += ` 🎉 (6 आया — बोनस चांस!)`;
              }
              dice.lastEvent = note;
              const nextP = dice.players[dice.turnIndex];
              room.gameState.summaryText = `अब ${nextP.fullName} की बारी है`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
              runDiceTurnIfBot(room);
              return;
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
        }

        // Quiz Battle
        if (room.gameState.activeGame === "quiz_battle" && room.gameState.quiz && action === "quiz:answer") {
          const quiz = room.gameState.quiz;
          if (room.gameState.status !== "playing" || quiz.revealCorrectIndex !== null) return;
          if (quiz.answeredThisRound.includes(uid)) return;
          const optionIndex = Number(payload.optionIndex);
          if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) return;

          quiz.answeredThisRound.push(uid);
          if (!quiz.scores[uid]) quiz.scores[uid] = { userId: uid, fullName: prog.fullName, score: 0 };
          if (optionIndex === quiz.correctIndex) {
            const speedBonus = Math.max(10, Math.round((quiz.roundEndsAt - Date.now()) / 250));
            quiz.scores[uid].score += 100 + speedBonus;
          }
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        // Color Arena
        if (room.gameState.activeGame === "color_arena" && room.gameState.colorArena && action === "color:bet") {
          const ca = room.gameState.colorArena;
          if (room.gameState.status !== "playing") return;
          const choice = String(payload.choice || "").toLowerCase();
          const amount = Math.min(100, Math.max(5, Math.round(Number(payload.amount) || 10)));
          const isValidChoice = ["red", "emerald", "gold"].includes(choice) || /^[0-9]$/.test(choice);
          if (!isValidChoice) return;
          if (prog.coins < amount) {
            sendWs(ws, "error:notice", { message: `पर्याप्त वर्चुअल Coins नहीं हैं (बैलेंस: ${prog.coins})।` });
            return;
          }
          const res = awardPlayerProgress(uid, { coinsDelta: -amount });
          broadcastPlayerGrowth(uid, res.leveledUp);
          ca.bets.push({ userId: uid, fullName: prog.fullName, choice, amount });
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        // Tile Connect Live Multiplayer
        if (room.gameState.activeGame === "tile_connect" && room.gameState.tileConnect && action === "tile:pick") {
          const tc = room.gameState.tileConnect;
          if (room.gameState.status !== "playing") return;
          const idx = Number(payload.index);
          if (!Number.isInteger(idx) || idx < 0 || idx >= tc.tiles.length) return;
          if (tc.tiles[idx].matched) return;

          if (!tc.scores[uid]) {
            tc.scores[uid] = { userId: uid, fullName: prog.fullName, pairs: 0, moves: 0, score: 0 };
          }

          const prevIdx = tc.selectedByUser[uid] ?? null;
          if (prevIdx === null) {
            tc.selectedByUser[uid] = idx;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          if (prevIdx === idx) {
            tc.selectedByUser[uid] = null;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }

          tc.scores[uid].moves += 1;
          const firstTile = tc.tiles[prevIdx];
          const secondTile = tc.tiles[idx];

          if (firstTile && !firstTile.matched && firstTile.emoji === secondTile.emoji) {
            firstTile.matched = true;
            firstTile.matchedBy = uid;
            secondTile.matched = true;
            secondTile.matchedBy = uid;
            tc.selectedByUser[uid] = null;
            tc.scores[uid].pairs += 1;
            tc.scores[uid].score += 25;
            tc.lastEvent = `✨ ${prog.fullName} ने ${secondTile.emoji} जोड़ा मिलाया! (+25 Pts)`;

            // Clear stale selections pointing to matched tiles
            for (const key of Object.keys(tc.selectedByUser)) {
              if (tc.selectedByUser[key] === prevIdx || tc.selectedByUser[key] === idx) {
                tc.selectedByUser[key] = null;
              }
            }

            if (tc.tiles.every((t) => t.matched)) {
              const ranked = Object.values(tc.scores).sort((a, b) => b.score - a.score);
              const winner = ranked[0];
              room.gameState.status = "finished";
              room.gameState.winnerUserId = winner?.userId || uid;
              room.gameState.winnerName = winner?.fullName || prog.fullName;
              room.gameState.summaryText = `🏆 Tile Connect पूर्ण! विजेता: ${room.gameState.winnerName} (${winner?.score || 0} pts)`;
              tc.lastEvent = room.gameState.summaryText;

              for (const sc of ranked) {
                const isWinner = sc.userId === room.gameState.winnerUserId;
                const xpDelta = isWinner ? 50 : 25;
                const coinsDelta = isWinner ? 40 : 20;
                const gRes = awardPlayerProgress(sc.userId, {
                  xpDelta,
                  coinsDelta,
                  isWin: isWinner,
                  isGamePlayed: true,
                  badge: sc.pairs >= 4 ? "tile_master" : undefined,
                });
                broadcastPlayerGrowth(sc.userId, gRes.leveledUp);
              }
              broadcastLeaderboard();
            }
          } else {
            tc.selectedByUser[uid] = idx;
            tc.lastEvent = `${prog.fullName} प्रयास कर रहे हैं...`;
          }
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        // Reflex Speed Math Live Multiplayer
        if (room.gameState.activeGame === "reflex_math" && room.gameState.reflexMath && action === "math:answer") {
          const rm = room.gameState.reflexMath;
          if (room.gameState.status !== "playing") return;
          if (Date.now() >= rm.endsAt) {
            finishReflexMathGame(room);
            return;
          }
          if (!rm.scores[uid]) {
            rm.scores[uid] = { userId: uid, fullName: prog.fullName, score: 0, correct: 0, total: 0 };
          }
          if (!rm.questionsByUser[uid]) {
            rm.questionsByUser[uid] = buildMathQuestion();
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }
          const q = rm.questionsByUser[uid];
          const option = Number(payload.option);
          rm.scores[uid].total += 1;
          if (option === q.correctAnswer) {
            rm.scores[uid].correct += 1;
            rm.scores[uid].score += 25;
            rm.lastEvent = `⚡ ${prog.fullName} ने सही जवाब दिया (${rm.scores[uid].score} pts)`;
          } else {
            rm.lastEvent = `${prog.fullName} ने प्रयास किया — अगला सवाल!`;
          }
          rm.questionsByUser[uid] = buildMathQuestion();
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        // Kaun Banega IOIS COINS WINNER (KBC) Live Hot Seat Actions
        if (room.gameState.activeGame === "kbc_crorepati" && room.gameState.kbc) {
          const kbc = room.gameState.kbc;

          // Grab Voice Seat + Take KBC Hot Seat immediately when available
          if (action === "kbc:grab_hotseat") {
            const alreadySeated = room.seats.some((s) => s.userId === uid);
            if (!alreadySeated) {
              const targetSeat = room.seats.find((s) => !s.userId && !s.locked);
              if (targetSeat) {
                targetSeat.userId = uid;
                targetSeat.fullName = prog.fullName;
                targetSeat.username = prog.username;
                targetSeat.photoUrl = prog.photoUrl;
                targetSeat.avatarPreset = prog.avatarPreset;
                targetSeat.muted = false;
                targetSeat.speaking = false;
                targetSeat.audioLevel = 0;
                targetSeat.isHost = room.hostUserId === uid;
              }
            }
            const isRoundOpen =
              room.gameState.status !== "playing" ||
              kbc.playerUserId === uid ||
              ["won_crorepati", "lost", "quit"].includes(kbc.phase);
            if (isRoundOpen) {
              startKbcHotSeatRound(room, uid, prog);
            } else {
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            }
            broadcastRoomsDirectory();
            return;
          }

          // Live spectators in room can vote during Audience Poll
          if (action === "kbc:audience_vote") {
            if (kbc.phase !== "playing" || !kbc.audiencePoll) return;
            const optIdx = Number(payload.optionIndex);
            if (!Number.isInteger(optIdx) || optIdx < 0 || optIdx > 3) return;
            if (kbc.eliminatedIndices.includes(optIdx)) return;
            kbc.audienceVotes[uid] = optIdx;
            const counts = [0, 0, 0, 0];
            for (const v of Object.values(kbc.audienceVotes)) {
              if (v >= 0 && v <= 3) counts[v] += 1;
            }
            const totalVotes = counts.reduce((a, b) => a + b, 0);
            if (totalVotes > 0) {
              kbc.audiencePoll = counts.map((c) => Math.round((c / totalVotes) * 100));
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }

          // Contestant actions restricted to Hot Seat player
          if (kbc.playerUserId !== uid) {
            sendWs(ws, "error:notice", {
              message: `इस समय हॉट सीट पर ${kbc.playerName} खेल रहे हैं — नया राउंड शुरू करके आप भी खेल सकते हैं!`,
            });
            return;
          }

          if (action === "kbc:quit") {
            if (room.gameState.status !== "playing" || kbc.phase === "locked") return;
            settleKbcOutcome(room, "quit");
            return;
          }

          if (action === "kbc:lifeline") {
            if (kbc.phase !== "playing" || room.gameState.status !== "playing") return;
            const lType = String(payload.type || "");

            if (lType === "fiftyFifty" && kbc.lifelines.fiftyFifty) {
              kbc.lifelines.fiftyFifty = false;
              const wrongIndices = [0, 1, 2, 3].filter((idx) => idx !== kbc.correctIndex);
              wrongIndices.sort(() => Math.random() - 0.5);
              kbc.eliminatedIndices = wrongIndices.slice(0, 2);
              kbc.lastEvent = `✂️ 50:50 लाइफलाइन! दो गलत विकल्प कंप्यूटर महाशय ने हटा दिए।`;
              kbc.hostDialogue = `कंप्यूटर महाशय, कृपया इस प्रश्न के दो गलत विकल्प स्क्रीन से हटा दिए जाएं — 50:50 लाइफलाइन!`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
              return;
            }

            if (lType === "audiencePoll" && kbc.lifelines.audiencePoll) {
              kbc.lifelines.audiencePoll = false;
              const activeOpts = [0, 1, 2, 3].filter((i) => !kbc.eliminatedIndices.includes(i));
              const pcts = [0, 0, 0, 0];
              const correctWeight = kbc.difficulty === "easy" ? 72 : kbc.difficulty === "medium" ? 58 : 48;
              let remaining = 100 - correctWeight;
              pcts[kbc.correctIndex] = correctWeight;
              const others = activeOpts.filter((i) => i !== kbc.correctIndex);
              others.forEach((optIdx, idx) => {
                if (idx === others.length - 1) {
                  pcts[optIdx] = remaining;
                } else {
                  const share = crypto.randomInt(4, Math.max(5, remaining - (others.length - idx - 1) * 4));
                  pcts[optIdx] = share;
                  remaining -= share;
                }
              });
              kbc.audiencePoll = pcts;
              kbc.lastEvent = `📊 ऑडियंस पोल शुरू! रूम में मौजूद दर्शक भी लाइव वोट कर सकते हैं।`;
              kbc.hostDialogue = `दर्शक दीर्घा से निवेदन है, कृपया अपना मत प्रस्तुत करें — ऑडियंस पोल प्रारंभ किया जाए!`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
              return;
            }

            if (lType === "phoneFriend" && kbc.lifelines.phoneFriend) {
              kbc.lifelines.phoneFriend = false;
              kbc.expertHint = kbc.hint;
              kbc.lastEvent = `📞 Phone a Friend! एक्सपर्ट मित्र की सलाह स्क्रीन पर आ गई है।`;
              kbc.hostDialogue = `कंप्यूटर महाशय, घंटी मिलाई जाए — हमारे एक्सपर्ट मित्र से इस प्रश्न पर अमूल्य सलाह ली जाए!`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
              return;
            }

            if (lType === "flipQuestion" && kbc.lifelines.flipQuestion) {
              kbc.lifelines.flipQuestion = false;
              const replacement = pickKbcQuestion(kbc.currentStep, kbc.usedQuestionIds);
              kbc.usedQuestionIds.push(replacement.id);
              kbc.questionId = replacement.id;
              kbc.category = replacement.category;
              kbc.difficulty = replacement.tier;
              kbc.questionSource = replacement.source;
              kbc.question = replacement.question;
              kbc.options = replacement.options;
              kbc.correctIndex = replacement.correctIndex;
              kbc.hint = replacement.hint;
              kbc.eliminatedIndices = [];
              kbc.audiencePoll = null;
              kbc.audienceVotes = {};
              kbc.expertHint = null;
              const duration = getKbcTimerDurationMs(kbc.currentStep);
              kbc.timerEndsAt = duration ? Date.now() + duration : null;
              kbc.lastEvent = `🔄 Flip the Question! कंप्यूटर महाशय ने नया लाइव प्रश्न स्क्रीन पर रख दिया है।`;
              kbc.hostDialogue = `कंप्यूटर महाशय, इस प्रश्न को पलट दिया जाए और नया लाइव प्रश्न स्क्रीन पर प्रस्तुत किया जाए!`;
              broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
              scheduleKbcTimer(room);
              return;
            }
            return;
          }

          if (action === "kbc:lock") {
            if (kbc.phase !== "playing" || room.gameState.status !== "playing") return;
            const optionIndex = Number(payload.optionIndex);
            if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) return;
            if (kbc.eliminatedIndices.includes(optionIndex)) return;

            if (room.quizTimer) {
              clearTimeout(room.quizTimer);
              room.quizTimer = undefined;
            }
            const optLetter = ["A", "B", "C", "D"][optionIndex];
            kbc.phase = "locked";
            kbc.lockedIndex = optionIndex;
            kbc.timerEndsAt = null;
            kbc.lastEvent = `🔒 कंप्यूटर महाशय, विकल्प ${optLetter} पर ताला लगाया जाए! (सस्पेंस...)`;
            kbc.hostDialogue = `तो क्या कंप्यूटर महाशय, विकल्प ${optLetter} पर ताला लगाया जाए? बिल्कुल, पूरे आत्मविश्वास के साथ लॉक किया जाए! देखते हैं...`;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));

            if (room.auxTimer) clearTimeout(room.auxTimer as any);
            room.auxTimer = setTimeout(() => {
              const cur = room.gameState.kbc;
              if (!cur || room.gameState.activeGame !== "kbc_crorepati" || cur.phase !== "locked") return;

              if (cur.lockedIndex === cur.correctIndex) {
                const tierWon = KBC_PRIZE_LADDER[cur.currentStep];
                cur.currentWonLabel = tierWon.amountLabel;
                cur.currentWonCoins = tierWon.coinsReward;
                if (tierWon.isSafeHaven) {
                  cur.guaranteedLabel = tierWon.amountLabel;
                  cur.guaranteedCoins = tierWon.coinsReward;
                }

                // Instant +5 Coins bonus credited immediately on EVERY right answer!
                cur.instantCoinsEarned = (cur.instantCoinsEarned || 0) + 5;
                const liveRes = awardPlayerProgress(cur.playerUserId, {
                  xpDelta: 12,
                  coinsDelta: 5,
                });
                broadcastPlayerGrowth(cur.playerUserId, liveRes.leveledUp);

                // Step 15 (Index 14) = 15,000 IOIS Coins 🏆 Jackpot Won!
                if (cur.currentStep >= KBC_PRIZE_LADDER.length - 1) {
                  settleKbcOutcome(room, "won_crorepati");
                  return;
                }

                cur.phase = "revealed_correct";
                cur.revealCorrectIndex = cur.correctIndex;
                cur.lastEvent = tierWon.isSafeHaven
                  ? `🎉 सही जवाब (+5 Coins तुरंत)! बधाई हो — ${tierWon.amountLabel} सुरक्षित पड़ाव पार!`
                  : `✅ बिल्कुल सही जवाब (+5 Coins तुरंत)! आप पहुँचे ${tierWon.amountLabel} पर!`;
                cur.hostDialogue = tierWon.isSafeHaven
                  ? `अद्भुत! शानदार! देवियों और सज्जनों, आपने +5 लाइव कॉइन्स के साथ ${tierWon.amountLabel} का सुरक्षित पड़ाव पार कर लिया है — अब ये कॉइन्स आपसे कोई नहीं छीन सकता!`
                  : `अद्भुत! बिल्कुल सही जवाब! +5 लाइव कॉइन्स आपके खाते में जुड़ चुके हैं और आप पहुँच चुके हैं ${tierWon.amountLabel} पर! तालियाँ बजती रहनी चाहिए!`;
                room.gameState.summaryText = cur.lastEvent;
                broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));

                room.auxTimer = setTimeout(async () => {
                  const nextCur = room.gameState.kbc;
                  if (!nextCur || room.gameState.activeGame !== "kbc_crorepati" || nextCur.phase !== "revealed_correct") {
                    return;
                  }
                  const nextStep = nextCur.currentStep + 1;
                  const nextQ = await resolveKbcQuestionSmart(nextStep, nextCur.usedQuestionIds);
                  const latestCur = room.gameState.kbc;
                  if (!latestCur || room.gameState.activeGame !== "kbc_crorepati" || latestCur.phase !== "revealed_correct") {
                    return;
                  }
                  latestCur.usedQuestionIds.push(nextQ.id);
                  latestCur.currentStep = nextStep;
                  latestCur.questionId = nextQ.id;
                  latestCur.category = nextQ.category;
                  latestCur.difficulty = nextQ.tier;
                  latestCur.questionSource = nextQ.source;
                  latestCur.question = nextQ.question;
                  latestCur.options = nextQ.options;
                  latestCur.correctIndex = nextQ.correctIndex;
                  latestCur.hint = nextQ.hint;
                  latestCur.phase = "playing";
                  latestCur.lockedIndex = null;
                  latestCur.revealCorrectIndex = null;
                  latestCur.eliminatedIndices = [];
                  latestCur.audiencePoll = null;
                  latestCur.audienceVotes = {};
                  latestCur.expertHint = null;
                  const nextDur = getKbcTimerDurationMs(nextStep);
                  latestCur.timerEndsAt = nextDur ? Date.now() + nextDur : null;
                  const nextTier = KBC_PRIZE_LADDER[nextStep];
                  latestCur.lastEvent = `सवाल #${nextStep + 1} (${nextTier.amountLabel}) अब आपकी स्क्रीन पर!`;
                  latestCur.hostDialogue = `कंप्यूटर महाशय, कृपया ${nextTier.amountLabel} के लिए यह ${nextStep + 1}वाँ प्रश्न स्क्रीन पर प्रस्तुत किया जाए!`;
                  room.gameState.summaryText = `🎙️ ${latestCur.playerName} • सवाल #${nextStep + 1}/15 (${nextTier.amountLabel})`;
                  broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
                  scheduleKbcTimer(room);
                }, 1900) as unknown as NodeJS.Timeout;
              } else {
                settleKbcOutcome(room, "lost");
              }
            }, 1450) as unknown as NodeJS.Timeout;
            return;
          }
        }
      }
    };

    try {
      runEvent();
    } finally {
      activeErrorCapture = null;
    }
    return { error: dispatchError };
  };

  // =========================================================================
  // WebSocketServer (/ws/party)
  // =========================================================================
  const wss = new WebSocketServer({ noServer: true });
  httpServer.on("upgrade", (request, socket, head) => {
    try {
      const reqPath = new URL(request.url || "/", "http://localhost").pathname;
      if (reqPath === "/ws/party") {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit("connection", ws, request);
        });
      }
    } catch {
      // ignore malformed upgrade URLs
    }
  });

  wss.on("connection", (ws: WebSocket) => {
    socketToClient.set(ws, { userId: "", fullName: "Guest", roomId: null });

    sendWs(ws, "rooms:list", {
      rooms: Array.from(rooms.values())
        .filter((r) => !r.isPrivate)
        .map(serializeRoomSummary),
    });

    ws.on("message", (raw) => {
      let msg: { event?: string; payload?: any };
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      const event = String(msg?.event || "");
      const payload = msg?.payload || {};
      const client = socketToClient.get(ws);
      if (!client) return;

      if (event === "auth:hello") {
        const uid = String(payload.userId || "").trim().toUpperCase();
        if (!uid) return;

        if (client.userId && userSockets.has(client.userId)) {
          userSockets.get(client.userId)?.delete(ws);
        }

        const prog = ensurePlayerProgress(uid, {
          fullName: payload.fullName,
          username: payload.username,
          photoUrl: payload.photoUrl,
        });

        client.userId = prog.userId;
        client.fullName = prog.fullName;
        client.username = prog.username;
        client.photoUrl = prog.photoUrl;

        if (!userSockets.has(prog.userId)) {
          userSockets.set(prog.userId, new Set());
        }
        const sockSet = userSockets.get(prog.userId)!;
        const wasOffline = sockSet.size === 0;
        sockSet.add(ws);

        const onlineUserIds = Array.from(userSockets.entries())
          .filter(([, set]) => set.size > 0)
          .map(([id]) => id);
        sendWs(ws, "presence:list", { onlineUserIds });
        if (wasOffline) {
          broadcastPresenceUpdate(prog.userId, true, prog.fullName);
          broadcastLeaderboard();
        }

        const initTasks = buildTasksForPlayer(prog);
        sendWs(ws, "player:growth", {
          progress: prog,
          tasks: initTasks,
          milestones: buildMilestonesForPlayer(prog, initTasks),
          missionResetAt: getNextISTMidnightIso(),
          leveledUp: false,
        });
        sendWs(ws, "leaderboard:update", { leaderboard: getLeaderboard(25) });
        sendWs(ws, "rooms:list", {
          rooms: Array.from(rooms.values())
            .filter((r) => !r.isPrivate)
            .map(serializeRoomSummary),
        });
        return;
      }

      if (!client.userId) {
        sendWs(ws, "error:notice", { message: "कृपया पहले Free Gamer या Member खाते से लॉगिन करें।" });
        return;
      }

      dispatchRoomEvent(ws, client, event, payload);
    });

    ws.on("close", () => {
      leaveCurrentRoom(ws);
      const client = socketToClient.get(ws);
      if (client?.userId && userSockets.has(client.userId)) {
        const set = userSockets.get(client.userId)!;
        set.delete(ws);
        if (set.size === 0) {
          userSockets.delete(client.userId);
          broadcastPresenceUpdate(client.userId, false, client.fullName);
          broadcastLeaderboard();
        }
      }
      socketToClient.delete(ws);
    });
  });

  // =========================================================================
  // REST Endpoints
  // =========================================================================
  const soloCooldowns = new Map<string, number>();

  const sanitizePlayerStatsForRequest = (req: Request, uid: string, stats: GamerProgressData | null) => {
    if (!stats) return null;
    const isSelfOrAdmin = hooks.isMemberAuthorized ? hooks.isMemberAuthorized(req, uid) : true;
    if (isSelfOrAdmin) return stats;
    const { coins: _omittedCoins, tokens: _omittedTokens, ...publicView } = stats;
    return publicView;
  };

  app.get("/api/gaming/bootstrap", (req: Request, res: Response) => {
    const uid = String(req.query.userId || "").trim().toUpperCase();
    const isLite = String(req.query.lite || "") === "1";
    const fullName = String(req.query.fullName || "").trim();
    const username = String(req.query.username || "").trim();
    const playerStats = uid
      ? ensurePlayerProgress(uid, fullName || username ? { fullName: fullName || undefined, username: username || undefined } : undefined)
      : null;
    const safePlayerStats = uid ? sanitizePlayerStatsForRequest(req, uid, playerStats) : null;
    const isAuthorized = uid && hooks.isMemberAuthorized ? hooks.isMemberAuthorized(req, uid) : Boolean(uid);
    const today = getTodayISTDateStr();
    const bootTasks = isAuthorized && playerStats ? buildTasksForPlayer(playerStats) : [];
    const bootMilestones =
      isAuthorized && playerStats ? buildMilestonesForPlayer(playerStats, bootTasks) : [];
    return res.json({
      success: true,
      leaderboard: isLite ? [] : getLeaderboard(30),
      rooms: Array.from(rooms.values())
        .filter((r) => !r.isPrivate)
        .map(serializeRoomSummary),
      playerStats: safePlayerStats,
      tasks: bootTasks,
      milestones: bootMilestones,
      starterMissions: isAuthorized && playerStats ? buildStarterMissionsForPlayer(playerStats) : [],
      missionResetAt: getNextISTMidnightIso(),
      canDailyCheckIn: isAuthorized && playerStats ? playerStats.lastCheckInDate !== today : false,
      canDailySpin: isAuthorized && playerStats ? playerStats.lastSpinDate !== today : false,
      gifts: PARTY_GIFT_CATALOG,
    });
  });

  app.get("/api/gaming/catalog", (_req: Request, res: Response) => {
    const publicRooms = Array.from(rooms.values()).filter((r) => !r.isPrivate);
    const totalLivePlayers = publicRooms.reduce((sum, r) => sum + r.participants.size, 0);
    const activeByGame: Record<string, { activePlayers: number; liveRooms: number }> = {};
    for (const r of publicRooms) {
      const gid = r.gameState.activeGame || "party_club";
      if (!activeByGame[gid]) activeByGame[gid] = { activePlayers: 0, liveRooms: 0 };
      activeByGame[gid].activePlayers += r.participants.size;
      activeByGame[gid].liveRooms += 1;
    }
    const quickJoinRooms = [...publicRooms]
      .sort((a, b) => b.participants.size - a.participants.size)
      .slice(0, 4)
      .map((r) => ({
        roomId: r.roomId,
        name: r.name,
        activeGame: (r.gameState.activeGame || "party_club") as string,
        participantsCount: r.participants.size,
        hostName: r.hostName,
        category: r.category,
      }));
    return res.json({
      success: true,
      totalLivePlayers,
      totalRooms: publicRooms.length,
      activeByGame,
      quickJoinRooms,
    });
  });

  app.get("/api/gaming/health", (_req: Request, res: Response) => {
    const publicRooms = Array.from(rooms.values()).filter((r) => !r.isPrivate);
    return res.json({
      success: true,
      status: "ok",
      wsClients: socketToClient.size,
      roomsCount: publicRooms.length,
      liveTriviaCount: getCachedLiveTrivia().length,
      externalGamesCount: getExternalGamesCacheCount(),
    });
  });

  app.get("/api/gaming/live-trivia", async (req: Request, res: Response) => {
    const force = String(req.query.refresh || "") === "1";
    const questions = await refreshLiveTriviaCache(force);
    return res.json({
      success: true,
      source: questions.length > 0 ? "opentdb" : "fallback",
      count: questions.length,
      questions: questions.map((q, idx) => ({
        id: idx + 1,
        question: q.q,
        options: q.opts,
        category: q.category || "General Knowledge",
      })),
    });
  });

  app.get("/api/gaming/live-external-games", async (req: Request, res: Response) => {
    const force = String(req.query.refresh || "") === "1";
    const data = await fetchLiveExternalBrowserGames(force);
    return res.json({
      success: true,
      source: data.source,
      count: data.games.length,
      games: data.games,
    });
  });

  app.get("/api/gaming/rooms", (_req: Request, res: Response) => {
    const publicRooms = Array.from(rooms.values())
      .filter((r) => !r.isPrivate)
      .map(serializeRoomSummary);
    return res.json({ success: true, rooms: publicRooms });
  });

  app.get("/api/gaming/rooms/:roomId", (req: Request, res: Response) => {
    const room = rooms.get(String(req.params.roomId || ""));
    if (!room) {
      return res.status(404).json({ success: false, error: "पार्टी रूम नहीं मिला।" });
    }
    return res.json({ success: true, room: serializeRoomDetail(room) });
  });

  app.post("/api/gaming/rooms/:roomId/join", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "");
    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ success: false, error: "पार्टी रूम नहीं मिला।" });
    }
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const prog = ensurePlayerProgress(uid, {
      fullName: req.body?.fullName,
      username: req.body?.username,
      photoUrl: req.body?.photoUrl,
    });
    const session: PartyClientSession = {
      userId: prog.userId,
      fullName: prog.fullName,
      username: prog.username,
      photoUrl: prog.photoUrl,
      roomId: null,
    };
    const result = dispatchRoomEvent(null, session, "room:join", { roomId });
    if (result.error) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, room: serializeRoomDetail(room) });
  });

  app.post("/api/gaming/rooms/:roomId/start-game", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "");
    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ success: false, error: "पार्टी रूम नहीं मिला।" });
    }
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const prog = ensurePlayerProgress(uid, { fullName: req.body?.fullName });
    if (!room.participants.has(uid)) {
      room.participants.set(uid, {
        userId: uid,
        fullName: prog.fullName,
        username: prog.username,
        photoUrl: prog.photoUrl,
        avatarPreset: prog.avatarPreset,
        level: prog.level,
        rankTitle: prog.rankTitle,
        accountType: prog.accountType,
      });
    }
    const session: PartyClientSession = {
      userId: prog.userId,
      fullName: prog.fullName,
      username: prog.username,
      photoUrl: prog.photoUrl,
      roomId,
    };
    const result = dispatchRoomEvent(null, session, "game:start", {
      gameType: String(req.body?.gameType || "quiz_battle"),
    });
    if (result.error) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, room: serializeRoomDetail(room) });
  });

  app.post("/api/gaming/rooms/:roomId/action", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "");
    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ success: false, error: "पार्टी रूम नहीं मिला।" });
    }
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const prog = ensurePlayerProgress(uid, { fullName: req.body?.fullName });
    if (!room.participants.has(uid)) {
      room.participants.set(uid, {
        userId: uid,
        fullName: prog.fullName,
        username: prog.username,
        photoUrl: prog.photoUrl,
        avatarPreset: prog.avatarPreset,
        level: prog.level,
        rankTitle: prog.rankTitle,
        accountType: prog.accountType,
      });
    }
    const session: PartyClientSession = {
      userId: prog.userId,
      fullName: prog.fullName,
      username: prog.username,
      photoUrl: prog.photoUrl,
      roomId,
    };
    const result = dispatchRoomEvent(null, session, "game:action", req.body || {});
    if (result.error) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, room: serializeRoomDetail(room) });
  });

  app.get("/api/gaming/explore", (_req: Request, res: Response) => {
    return res.json({
      success: true,
      players: getLeaderboard(30),
      gifts: PARTY_GIFT_CATALOG,
    });
  });

  app.post("/api/gaming/avatar-update", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    if (req.body?.bio !== undefined) {
      rec.bio = String(req.body.bio).trim().slice(0, 120);
    }
    if (req.body?.partnerName !== undefined) {
      rec.partnerName = String(req.body.partnerName).trim().slice(0, 40);
      if (rec.partnerName && !rec.partnerDays) rec.partnerDays = 1;
    }
    if (req.body?.avatarPreset && typeof req.body.avatarPreset === "object") {
      rec.avatarPreset = {
        style: ["classic", "cool", "queen", "cyber", "detective", "star"].includes(req.body.avatarPreset.style)
          ? req.body.avatarPreset.style
          : "classic",
        hairColor: String(req.body.avatarPreset.hairColor || "#1e293b").slice(0, 20),
        shirtColor: String(req.body.avatarPreset.shirtColor || "#0284c7").slice(0, 20),
        accessory: ["none", "glasses", "crown", "headphones", "hat"].includes(req.body.avatarPreset.accessory)
          ? req.body.avatarPreset.accessory
          : "none",
        bg: String(req.body.avatarPreset.bg || "#dbeafe").slice(0, 20),
      };
    }
    rec.updatedAt = new Date().toISOString();
    progressMap.set(uid, rec);
    saveProgressToDisk();
    broadcastPlayerGrowth(uid, false);
    broadcastLeaderboard();
    return res.json({ success: true, progress: rec });
  });

  app.post("/api/gaming/claim-task", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const taskId = String(req.body?.taskId || "").trim();
    if (!uid || !taskId || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    const tasks = buildTasksForPlayer(rec);
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return res.status(404).json({ success: false, error: "टास्क नहीं मिला।" });
    if (!target.completed) {
      return res.status(400).json({ success: false, error: "यह टास्क अभी पूरा नहीं हुआ है।" });
    }
    if (target.claimed) {
      return res.status(409).json({ success: false, error: "आप यह इनाम पहले ही क्लेम कर चुके हैं।" });
    }

    rec.claimedTasks = [...(rec.claimedTasks || []), taskId];
    rec.dailyActiveness = Math.min(100, (rec.dailyActiveness || 0) + (target.rewardActiveness || 5));
    const updated = awardPlayerProgress(uid, {
      xpDelta: target.rewardXp,
      coinsDelta: target.rewardCoins,
      allowRewardCredit: true,
    });
    saveProgressToDisk(true);
    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();
    const nextTasks = buildTasksForPlayer(updated.progress);
    return res.json({
      success: true,
      awardedCoins: target.rewardCoins,
      awardedXp: target.rewardXp,
      remainingCoins: Number(updated.progress.coins || 0),
      progress: updated.progress,
      tasks: nextTasks,
      milestones: buildMilestonesForPlayer(updated.progress, nextTasks),
      missionResetAt: getNextISTMidnightIso(),
      leveledUp: updated.leveledUp,
    });
  });

  app.post("/api/gaming/missions/claim-milestone", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const milestoneId = String(req.body?.milestoneId || "").trim();
    if (!uid || !milestoneId || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    const tasks = buildTasksForPlayer(rec);
    const milestones = buildMilestonesForPlayer(rec, tasks);
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target) {
      return res.status(404).json({ success: false, error: "बोनस चेस्ट नहीं मिला।" });
    }
    if (!target.unlocked) {
      return res.status(400).json({
        success: false,
        error: `इस चेस्ट के लिए कम से कम ${target.requiredCount} Daily Missions पूरे करें।`,
      });
    }
    if (target.claimed) {
      return res.status(409).json({
        success: false,
        error: "आप यह बोनस चेस्ट पहले ही क्लेम कर चुके हैं।",
      });
    }

    rec.taskProgress!.claimedMilestones = [
      ...(rec.taskProgress?.claimedMilestones || []),
      milestoneId,
    ];
    const updated = awardPlayerProgress(uid, {
      coinsDelta: target.bonusCoins,
      xpDelta: target.bonusXp,
      allowRewardCredit: true,
      badge: milestoneId === "milestone_6" ? "daily_mission_champ" : undefined,
    });
    saveProgressToDisk(true);
    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();
    const nextTasks = buildTasksForPlayer(updated.progress);
    return res.json({
      success: true,
      milestone: target,
      rewardCoins: target.bonusCoins,
      rewardXp: target.bonusXp,
      remainingCoins: Number(updated.progress.coins || 0),
      progress: updated.progress,
      tasks: nextTasks,
      milestones: buildMilestonesForPlayer(updated.progress, nextTasks),
      missionResetAt: getNextISTMidnightIso(),
      leveledUp: updated.leveledUp,
    });
  });

  app.post("/api/gaming/missions/claim-all", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    const tasks = buildTasksForPlayer(rec);
    const milestones = buildMilestonesForPlayer(rec, tasks);

    const claimableTasks = tasks.filter((t) => t.completed && !t.claimed);
    const claimableMilestones = milestones.filter((m) => m.unlocked && !m.claimed);

    if (claimableTasks.length === 0 && claimableMilestones.length === 0) {
      return res.status(400).json({
        success: false,
        error: "अभी कोई क्लेम करने योग्य मिशन या बोनस चेस्ट तैयार नहीं है।",
      });
    }

    let totalCoinsEarned = 0;
    let totalXpEarned = 0;

    let totalActivenessGain = 0;
    if (claimableTasks.length > 0) {
      rec.claimedTasks = Array.from(
        new Set([...(rec.claimedTasks || []), ...claimableTasks.map((t) => t.id)])
      );
      for (const t of claimableTasks) {
        totalCoinsEarned += t.rewardCoins;
        totalXpEarned += t.rewardXp;
        totalActivenessGain += t.rewardActiveness || 5;
      }
      rec.dailyActiveness = Math.min(100, (rec.dailyActiveness || 0) + totalActivenessGain);
    }

    if (claimableMilestones.length > 0) {
      rec.taskProgress!.claimedMilestones = Array.from(
        new Set([
          ...(rec.taskProgress?.claimedMilestones || []),
          ...claimableMilestones.map((m) => m.id),
        ])
      );
      for (const m of claimableMilestones) {
        totalCoinsEarned += m.bonusCoins;
        totalXpEarned += m.bonusXp;
      }
    }

    const wonGrandChest = claimableMilestones.some((m) => m.id === "milestone_6");
    const updated = awardPlayerProgress(uid, {
      coinsDelta: totalCoinsEarned,
      xpDelta: totalXpEarned,
      allowRewardCredit: true,
      badge: wonGrandChest ? "daily_mission_champ" : undefined,
    });
    saveProgressToDisk(true);
    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();

    const nextTasks = buildTasksForPlayer(updated.progress);
    return res.json({
      success: true,
      claimedTasksCount: claimableTasks.length,
      claimedMilestonesCount: claimableMilestones.length,
      totalCoinsEarned,
      totalXpEarned,
      remainingCoins: Number(updated.progress.coins || 0),
      progress: updated.progress,
      tasks: nextTasks,
      milestones: buildMilestonesForPlayer(updated.progress, nextTasks),
      missionResetAt: getNextISTMidnightIso(),
      leveledUp: updated.leveledUp,
    });
  });

  app.post("/api/gaming/daily-checkin", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const fullName = String(req.body?.fullName || "").trim();
    const record = ensurePlayerProgress(uid, fullName ? { fullName } : undefined);
    const today = getTodayISTDateStr();
    if (record.lastCheckInDate === today) {
      return res.status(409).json({
        success: false,
        error: "आप आज का डेली बोनस पहले ही प्राप्त कर चुके हैं। कल पुनः प्रयास करें!",
        progress: record,
      });
    }

    const yesterday = getYesterdayISTDateStr();
    const isConsecutive = record.lastCheckInDate === yesterday;
    const streakReset = Boolean(record.lastCheckInDate && !isConsecutive);
    record.streakDays = isConsecutive ? (record.streakDays || 0) + 1 : 1;
    record.lastCheckInDate = today;
    const cycleDay = ((record.streakDays - 1) % 7) + 1;
    const bonusCoins = 0;
    const bonusXp = 0;
    const bonusCharms = cycleDay === 7 ? 20 : 5;
    const updated = awardPlayerProgress(uid, {
      charmsDelta: bonusCharms,
      badge: record.streakDays >= 3 ? "streak_3_days" : undefined,
    });

    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();

    const checkinTasks = buildTasksForPlayer(updated.progress);
    const nextCycleDay = (cycleDay % 7) + 1;
    return res.json({
      success: true,
      bonusXp,
      bonusCoins,
      bonusCharms,
      streakReset,
      streakDays: updated.progress.streakDays,
      nextStreakBonusCoins: Math.min(140, 25 + nextCycleDay * 15),
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      tasks: checkinTasks,
      milestones: buildMilestonesForPlayer(updated.progress, checkinTasks),
      starterMissions: buildStarterMissionsForPlayer(updated.progress),
      missionResetAt: getNextISTMidnightIso(),
      leaderboard: getLeaderboard(25),
    });
  });

  app.get("/api/gaming/starter-missions/:userId", (req: Request, res: Response) => {
    const uid = String(req.params.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    return res.json({
      success: true,
      starterMissions: buildStarterMissionsForPlayer(rec),
      streakDays: rec.streakDays || 0,
      checkedInToday: rec.lastCheckInDate === getTodayISTDateStr(),
    });
  });

  app.post("/api/gaming/starter-missions/claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const missionId = String(req.body?.missionId || "").trim();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    const missions = buildStarterMissionsForPlayer(rec);
    const target = missions.find((m) => m.id === missionId);
    if (!target) {
      return res.status(404).json({ success: false, error: "मिशन नहीं मिला।" });
    }
    if (!target.completed) {
      return res.status(400).json({ success: false, error: "यह मिशन अभी पूरा नहीं हुआ है।" });
    }
    if (target.claimed) {
      return res.status(409).json({ success: false, error: "यह इनाम पहले ही क्लेम किया जा चुका है।" });
    }
    rec.starterMissionsClaimed = Array.from(new Set([...(rec.starterMissionsClaimed || []), missionId]));
    const updated = awardPlayerProgress(uid, {
      coinsDelta: target.rewardCoins,
      xpDelta: target.rewardXp,
      charmsDelta: target.rewardCharms,
      allowRewardCredit: true,
    });
    saveProgressToDisk(true);
    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();
    return res.json({
      success: true,
      claimedMissionId: missionId,
      bonusCoins: target.rewardCoins,
      bonusXp: target.rewardXp,
      bonusCharms: target.rewardCharms,
      remainingCoins: Number(updated.progress.coins || 0),
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      starterMissions: buildStarterMissionsForPlayer(updated.progress),
    });
  });

  app.post("/api/gaming/lucky-spin", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const fullName = String(req.body?.fullName || "").trim();
    const record = ensurePlayerProgress(uid, fullName ? { fullName } : undefined);
    const today = getTodayISTDateStr();
    if (record.lastSpinDate === today) {
      return res.status(409).json({
        success: false,
        error: "आज का फ्री लकी स्पिन पहले ही उपयोग हो चुका है। कल दोबारा स्पिन करें!",
        progress: record,
      });
    }

    const spinPrizes = [
      { label: "+20 IOIS Coins", coins: 20, xp: 10 },
      { label: "+35 IOIS Coins", coins: 35, xp: 15 },
      { label: "+50 XP", coins: 15, xp: 50 },
      { label: "+60 IOIS Coins", coins: 60, xp: 20 },
      { label: "+25 IOIS Coins", coins: 25, xp: 20 },
      { label: "+85 IOIS Coins", coins: 85, xp: 25 },
      { label: "+40 IOIS Coins + 40 XP", coins: 40, xp: 40 },
      { label: "JACKPOT +120 IOIS Coins!", coins: 120, xp: 60 },
    ];
    const weights = [20, 18, 16, 12, 16, 8, 6, 4];
    const totalW = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * totalW;
    let segmentIndex = 0;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        segmentIndex = i;
        break;
      }
    }
    const prize = spinPrizes[segmentIndex];
    record.lastSpinDate = today;

    const updated = awardPlayerProgress(uid, {
      xpDelta: prize.xp,
      coinsDelta: prize.coins,
      badge: segmentIndex === 7 ? "lucky_jackpot" : undefined,
    });

    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();

    const spinTasks = buildTasksForPlayer(updated.progress);
    return res.json({
      success: true,
      segmentIndex,
      prize,
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      tasks: spinTasks,
      milestones: buildMilestonesForPlayer(updated.progress, spinTasks),
      missionResetAt: getNextISTMidnightIso(),
      leaderboard: getLeaderboard(25),
    });
  });

  app.post("/api/gaming/free-coin-refill", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const record = ensurePlayerProgress(uid);
    if (record.coins >= 40) {
      return res.status(400).json({
        success: false,
        error: "फ्री रिफिल केवल तब मिलता है जब IOIS Coins 40 से कम हों।",
      });
    }
    const updated = awardPlayerProgress(uid, { coinsDelta: 60 });
    broadcastPlayerGrowth(uid, updated.leveledUp);
    return res.json({ success: true, addedCoins: 60, progress: updated.progress });
  });

  app.post("/api/gaming/solo-reward", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const score = Math.max(0, Math.min(500, Math.round(Number(req.body?.score) || 0)));
    const gameId = String(req.body?.gameId || "reflex_math").slice(0, 40);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }

    const lastAt = soloCooldowns.get(uid) || 0;
    if (Date.now() - lastAt < 5000) {
      return res.status(429).json({
        success: false,
        error: "कृपया अगले राउंड से पहले 5 सेकंड प्रतीक्षा करें।",
      });
    }
    soloCooldowns.set(uid, Date.now());

    const xpEarned = 0;
    const coinsEarned = 0;
    const updated = awardPlayerProgress(uid, {
      isWin: score >= 100,
      isGamePlayed: true,
      badge:
        gameId === "tile_connect" && score >= 120
          ? "tile_master"
          : gameId === "reflex_math" && score >= 180
          ? "fast_thinker"
          : undefined,
    });

    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();

    const soloTasks = buildTasksForPlayer(updated.progress);
    return res.json({
      success: true,
      xpEarned,
      coinsEarned,
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      tasks: soloTasks,
      milestones: buildMilestonesForPlayer(updated.progress, soloTasks),
      missionResetAt: getNextISTMidnightIso(),
      leaderboard: getLeaderboard(25),
    });
  });

  // =========================================================================
  // WEEKLY REWARDS LIVE API (Once per IST Day Auto-Popup + Direct Profile Credit)
  // =========================================================================
  const computeWeeklyStatus = (rec: GamerProgressData) => {
    const today = getTodayISTDateStr();
    const yesterday = getYesterdayISTDateStr();
    const claimedToday = rec.lastWeeklyClaimDate === today;
    const prevDay = Math.max(0, Math.min(7, Number(rec.weeklyStreakDay || 0)));
    let activeDay = 1;
    if (claimedToday) {
      activeDay = Math.max(1, prevDay || 1);
    } else if (rec.lastWeeklyClaimDate === yesterday && prevDay > 0) {
      activeDay = (prevDay % 7) + 1;
    } else {
      activeDay = 1;
    }
    const shouldAutoPopupToday = !claimedToday && rec.weeklyPopupSeenDate !== today;
    return {
      today,
      claimedToday,
      canClaimToday: !claimedToday,
      shouldAutoPopupToday,
      lockedUntilNextDay: claimedToday,
      nextResetAt: getNextISTMidnightIso(),
      activeDay,
      coins: Number(rec.coins || 0),
      lastWeeklyClaimDate: rec.lastWeeklyClaimDate || "",
      weeklyStreakDay: prevDay,
      lastMysteryCoins: rec.lastMysteryCoins,
      rewards: WEEKLY_REWARD_SCHEDULE,
    };
  };

  const canActForUser = (req: Request, uid: string): boolean => {
    if (!uid) return false;
    if (!hooks.isMemberAuthorized) return true;
    return hooks.isMemberAuthorized(req, uid);
  };

  app.get("/api/gaming/weekly-rewards/status", (req: Request, res: Response) => {
    const uid = String(req.query.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.json({
        success: true,
        today: getTodayISTDateStr(),
        claimedToday: false,
        canClaimToday: false,
        shouldAutoPopupToday: false,
        lockedUntilNextDay: false,
        nextResetAt: getNextISTMidnightIso(),
        activeDay: 1,
        coins: 0,
        rewards: WEEKLY_REWARD_SCHEDULE,
      });
    }
    const rec = ensurePlayerProgress(uid);
    return res.json({
      success: true,
      ...computeWeeklyStatus(rec),
      progress: rec,
    });
  });

  app.post("/api/gaming/weekly-rewards/mark-seen", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    const today = getTodayISTDateStr();
    rec.weeklyPopupSeenDate = today;
    rec.updatedAt = new Date().toISOString();
    progressMap.set(uid, rec);
    saveProgressToDisk(true);
    hooks.syncUserGamerStats(uid, rec);
    return res.json({
      success: true,
      ...computeWeeklyStatus(rec),
    });
  });

  app.post("/api/gaming/weekly-rewards/claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const fullName = String(req.body?.fullName || "").trim();
    const rec = ensurePlayerProgress(uid, fullName ? { fullName } : undefined);
    const today = getTodayISTDateStr();
    const yesterday = getYesterdayISTDateStr();

    if (rec.lastWeeklyClaimDate === today) {
      return res.status(409).json({
        success: false,
        error: "आज का Weekly Reward पहले ही क्लेम हो चुका है। कल नया इनाम मिलेगा!",
        ...computeWeeklyStatus(rec),
        remainingCoins: Number(rec.coins || 0),
        progress: rec,
      });
    }

    const prevDay = Math.max(0, Math.min(7, Number(rec.weeklyStreakDay || 0)));
    const claimDay =
      rec.lastWeeklyClaimDate === yesterday && prevDay > 0 ? (prevDay % 7) + 1 : 1;

    const scheduleItem = WEEKLY_REWARD_SCHEDULE[claimDay - 1] || WEEKLY_REWARD_SCHEDULE[0];
    const isMystery = Boolean(scheduleItem.isMystery);
    const awardedCoins = isMystery ? crypto.randomInt(65, 151) : scheduleItem.coins;
    const awardedXp = isMystery ? 75 : 25 + claimDay * 5;

    rec.weeklyStreakDay = claimDay;
    rec.lastWeeklyClaimDate = today;
    rec.weeklyPopupSeenDate = today;
    rec.lastCheckInDate = today;
    rec.streakDays = Math.max(1, (rec.streakDays || 0) + 1);
    if (isMystery) {
      rec.lastMysteryCoins = awardedCoins;
    }

    const updated = awardPlayerProgress(uid, {
      coinsDelta: awardedCoins,
      xpDelta: awardedXp,
      allowRewardCredit: true,
      badge: isMystery ? "weekly_mystery_champ" : rec.streakDays >= 3 ? "streak_3_days" : undefined,
    });
    saveProgressToDisk(true);
    hooks.syncUserGamerStats(uid, updated.progress);

    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();

    const weeklyTasks = buildTasksForPlayer(updated.progress);
    return res.json({
      success: true,
      claimedDay: claimDay,
      awardedCoins,
      awardedXp,
      remainingCoins: Number(updated.progress.coins || 0),
      isMystery,
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      ...computeWeeklyStatus(updated.progress),
      tasks: weeklyTasks,
      milestones: buildMilestonesForPlayer(updated.progress, weeklyTasks),
      missionResetAt: getNextISTMidnightIso(),
    });
  });

  // =========================================================================
  // RECENTLY PLAYED & PLAYER MOMENTS GALLERY LIVE API
  // =========================================================================
  app.post("/api/gaming/recently-played", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const gameId = String(req.body?.gameId || "").trim().slice(0, 40);
    if (!uid || !gameId || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "अमान्य अनुरोध।" });
    }
    const rec = ensurePlayerProgress(uid);
    const next = [gameId, ...(rec.recentlyPlayed || []).filter((g) => g !== gameId)].slice(0, 6);
    rec.recentlyPlayed = next;
    rec.updatedAt = new Date().toISOString();
    progressMap.set(uid, rec);
    saveProgressToDisk();
    hooks.syncUserGamerStats(uid, rec);
    return res.json({ success: true, recentlyPlayed: next, progress: rec });
  });

  app.get("/api/gaming/moments", (req: Request, res: Response) => {
    const uid = String(req.query.userId || "").trim().toUpperCase();
    if (uid) {
      const rec = ensurePlayerProgress(uid);
      const list = Array.isArray(rec.moments) ? [...rec.moments] : [];
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return res.json({ success: true, moments: list });
    }
    const feed: MomentPostData[] = [];
    for (const p of progressMap.values()) {
      if (Array.isArray(p.moments)) {
        feed.push(...p.moments);
      }
    }
    feed.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.json({ success: true, moments: feed.slice(0, 100) });
  });

  app.post("/api/gaming/moments", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const caption = String(req.body?.caption || "").trim().slice(0, 180);
    const rawImageUrl = String(req.body?.imageUrl || "").trim();
    const themeColor = String(req.body?.themeColor || "").trim().slice(0, 32);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    if (!caption && !rawImageUrl) {
      return res.status(400).json({ success: false, error: "मोमेंट पोस्ट करने के लिए कैप्शन या फोटो चुनें।" });
    }
    let safeImg = "";
    if (rawImageUrl) {
      if (rawImageUrl.startsWith("data:image/")) {
        const allowedDataPrefix = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(rawImageUrl);
        if (!allowedDataPrefix || rawImageUrl.length > 1_200_000) {
          return res.status(400).json({
            success: false,
            error: "फोटो साइज़ बहुत बड़ा है या फॉर्मेट अमान्य है (JPG/PNG/WebP चुनें)।",
          });
        }
        safeImg = rawImageUrl;
      } else {
        const valid = hooks.isSafeImageUrl
          ? hooks.isSafeImageUrl(rawImageUrl)
          : rawImageUrl.startsWith("https://");
        if (!valid) {
          return res.status(400).json({ success: false, error: "अमान्य इमेज URL।" });
        }
        safeImg = rawImageUrl;
      }
    }

    const rec = ensurePlayerProgress(uid);
    const post: MomentPostData = {
      id: `mom_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      userId: uid,
      fullName: rec.fullName,
      caption: caption || "New Gaming Moment!",
      ...(safeImg ? { imageUrl: safeImg } : {}),
      ...(themeColor ? { themeColor } : {}),
      likes: 0,
      likedBy: [],
      comments: [],
      createdAt: new Date().toISOString(),
    };
    const nextMoments = [post, ...(Array.isArray(rec.moments) ? rec.moments : [])];
    nextMoments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    rec.moments = nextMoments.slice(0, 100);
    rec.updatedAt = new Date().toISOString();
    progressMap.set(uid, rec);
    saveProgressToDisk(true);
    broadcastPlayerGrowth(uid, false);
    broadcastLeaderboard();
    return res.status(201).json({ success: true, moment: post, moments: rec.moments, progress: rec });
  });

  app.post("/api/gaming/moments/like", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const ownerUid = String(req.body?.ownerUserId || "").trim().toUpperCase();
    const momentId = String(req.body?.momentId || "").trim();
    if (!uid || !ownerUid || !momentId || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "अमान्य अनुरोध।" });
    }
    const owner = ensurePlayerProgress(ownerUid);
    const actor = ensurePlayerProgress(uid);
    const list = Array.isArray(owner.moments) ? owner.moments : [];
    const target = list.find((m) => m.id === momentId);
    if (!target) {
      return res.status(404).json({ success: false, error: "मोमेंट नहीं मिला।" });
    }
    const likedBy = Array.isArray(target.likedBy) ? [...target.likedBy] : [];
    const idx = likedBy.indexOf(uid);
    let liked = false;
    if (idx >= 0) {
      likedBy.splice(idx, 1);
      target.likes = Math.max(0, (target.likes || 1) - 1);
    } else {
      likedBy.push(uid);
      target.likes = Math.max(likedBy.length, (target.likes || 0) + 1);
      liked = true;
    }
    target.likedBy = likedBy;
    owner.updatedAt = new Date().toISOString();
    progressMap.set(ownerUid, owner);
    saveProgressToDisk(true);
    if (liked && ownerUid !== uid) {
      sendToUser(ownerUid, "social:moment_like", {
        momentId,
        byUserId: uid,
        byName: actor.fullName,
      });
    }
    return res.json({ success: true, liked, moment: target, moments: list });
  });

  app.post("/api/gaming/moments/comment", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const ownerUid = String(req.body?.ownerUserId || "").trim().toUpperCase();
    const momentId = String(req.body?.momentId || "").trim();
    const text = String(req.body?.text || "").trim().slice(0, 240);
    if (!uid || !ownerUid || !momentId || !text || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "कमेंट लिखें और लॉगिन करें।" });
    }
    const owner = ensurePlayerProgress(ownerUid);
    const actor = ensurePlayerProgress(uid);
    const list = Array.isArray(owner.moments) ? owner.moments : [];
    const target = list.find((m) => m.id === momentId);
    if (!target) {
      return res.status(404).json({ success: false, error: "मोमेंट नहीं मिला।" });
    }
    const comment: MomentCommentData = {
      id: `mc_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      userId: uid,
      fullName: actor.fullName,
      ...(actor.photoUrl ? { photoUrl: actor.photoUrl } : {}),
      text,
      createdAt: new Date().toISOString(),
    };
    target.comments = [...(Array.isArray(target.comments) ? target.comments : []), comment].slice(-50);
    owner.updatedAt = new Date().toISOString();
    progressMap.set(ownerUid, owner);
    saveProgressToDisk(true);
    if (ownerUid !== uid) {
      sendToUser(ownerUid, "social:moment_comment", {
        momentId,
        comment,
      });
    }
    return res.status(201).json({ success: true, comment, moment: target, moments: list });
  });

  app.post("/api/gaming/moments/delete", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const momentId = String(req.body?.momentId || "").trim();
    if (!uid || !momentId || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "अमान्य अनुरोध।" });
    }
    const owner = ensurePlayerProgress(uid);
    const before = Array.isArray(owner.moments) ? owner.moments : [];
    owner.moments = before.filter((m) => m.id !== momentId);
    owner.updatedAt = new Date().toISOString();
    progressMap.set(uid, owner);
    saveProgressToDisk(true);
    return res.json({ success: true, moments: owner.moments });
  });

  // =========================================================================
  // TOKENS & COINS STORE + LOBBY GIFTS + RELATIONSHIP TAGS LIVE API
  // =========================================================================
  app.post("/api/gaming/gifts/send", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const targetUid = String(req.body?.targetUserId || "IOIS88AN01").trim().toUpperCase();
    const giftKey = String(req.body?.giftId || "rose").trim();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const gift = PARTY_GIFT_CATALOG[giftKey];
    if (!gift) {
      return res.status(400).json({ success: false, error: "अमान्य गिफ्ट चुना गया।" });
    }
    const senderRec = ensurePlayerProgress(uid);
    ensureDailyTaskBag(senderRec);
    if ((senderRec.coins || 0) < gift.costCoins) {
      return res.status(400).json({
        success: false,
        error: `पर्याप्त IOIS Coins नहीं हैं! ${gift.label} के लिए ${gift.costCoins} IOIS Coins चाहिए।`,
      });
    }

    const charmsAwarded = Math.max(5, Math.round(gift.costCoins * 1.5));
    const isSelfGift = targetUid === uid;
    let receiverName = isSelfGift ? senderRec.fullName : "IOIS Party Host";
    const canCreditOtherReceiver = Boolean(
      targetUid && !isSelfGift && targetUid !== "SYSTEM" && !targetUid.startsWith("BOT_")
    );

    if (isSelfGift) {
      senderRec.giftsReceived!.unshift({
        id: `g_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
        giftId: giftKey,
        giftLabel: gift.label,
        giftIcon: gift.icon,
        fromUserId: uid,
        fromName: senderRec.fullName,
        costCoins: gift.costCoins,
        charmsDelta: charmsAwarded,
        sentAt: new Date().toISOString(),
      });
      senderRec.giftsReceived = senderRec.giftsReceived!.slice(0, 40);
    } else if (canCreditOtherReceiver) {
      const recProg = ensurePlayerProgress(targetUid);
      receiverName = recProg.fullName;
      ensureDailyTaskBag(recProg);
      recProg.giftsReceived!.unshift({
        id: `g_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
        giftId: giftKey,
        giftLabel: gift.label,
        giftIcon: gift.icon,
        fromUserId: uid,
        fromName: senderRec.fullName,
        costCoins: gift.costCoins,
        charmsDelta: charmsAwarded,
        sentAt: new Date().toISOString(),
      });
      recProg.giftsReceived = recProg.giftsReceived!.slice(0, 40);
      const recRes = awardPlayerProgress(targetUid, {
        xpDelta: gift.receiverXp,
        coinsDelta: gift.receiverCoins,
        charmsDelta: charmsAwarded,
      });
      broadcastPlayerGrowth(targetUid, recRes.leveledUp);
    }

    senderRec.giftsSent!.unshift({
      id: `gs_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      giftId: giftKey,
      giftLabel: gift.label,
      giftIcon: gift.icon,
      toUserId: isSelfGift ? uid : canCreditOtherReceiver ? targetUid : "SYSTEM",
      toName: receiverName,
      costCoins: gift.costCoins,
      charmsAwarded,
      sentAt: new Date().toISOString(),
    });
    senderRec.giftsSent = senderRec.giftsSent!.slice(0, 40);

    const senderRes = awardPlayerProgress(uid, {
      xpDelta: 0,
      coinsDelta: -gift.costCoins,
      charmsDelta: isSelfGift
        ? charmsAwarded
        : Math.max(2, Math.round(gift.costCoins * 0.25)),
      giftSent: true,
    });
    saveProgressToDisk(true);
    broadcastPlayerGrowth(uid, senderRes.leveledUp);
    broadcastLeaderboard();

    const nextTasks = buildTasksForPlayer(senderRes.progress);
    return res.json({
      success: true,
      giftLabel: gift.label,
      giftIcon: gift.icon,
      receiverName,
      charmsAwarded,
      remainingCoins: Number(senderRes.progress.coins || 0),
      progress: senderRes.progress,
      tasks: nextTasks,
      milestones: buildMilestonesForPlayer(senderRes.progress, nextTasks),
      missionResetAt: getNextISTMidnightIso(),
      leveledUp: senderRes.leveledUp,
    });
  });

  app.post("/api/gaming/shop/buy", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const packId = String(req.body?.packId || "").trim();
    if (!uid || !packId || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    ensureDailyTaskBag(rec);

    const packs: Record<
      string,
      {
        label: string;
        coinsCost?: number;
        tokensCost?: number;
        coinsAdd?: number;
        tokensAdd?: number;
        charmsAdd?: number;
        xpAdd?: number;
      }
    > = {
      coin_starter: { label: "IOIS Coins Starter Pack", tokensCost: 10, coinsAdd: 200, xpAdd: 15 },
      coin_pro: { label: "IOIS Coins Pro Vault", tokensCost: 22, coinsAdd: 520, charmsAdd: 4, xpAdd: 30 },
      coin_royal: { label: "IOIS Coins Jackpot Vault", tokensCost: 45, coinsAdd: 1200, charmsAdd: 12, xpAdd: 60 },
      token_bundle: { label: "Club Token Pass (25 Tokens)", coinsCost: 90, tokensAdd: 25, xpAdd: 20 },
      token_vip: { label: "VIP Token Chest (65 Tokens)", coinsCost: 210, tokensAdd: 65, charmsAdd: 6, xpAdd: 40 },
      swap_tokens_to_coins: { label: "10 Tokens → 180 IOIS Coins", tokensCost: 10, coinsAdd: 180, xpAdd: 10 },
      swap_coins_to_tokens: { label: "100 IOIS Coins → 28 Tokens", coinsCost: 100, tokensAdd: 28, xpAdd: 10 },
      charm_bouquet: { label: "Royal Charms Bouquet", coinsCost: 60, charmsAdd: 25, xpAdd: 25 },
      starter_grant: { label: "Daily Token & IOIS Booster", tokensAdd: 15, coinsAdd: 50, xpAdd: 10 },
    };

    const selected = packs[packId];
    if (!selected) {
      return res.status(400).json({ success: false, error: "अमान्य स्टोर पैक चुना गया।" });
    }

    if (packId === "starter_grant" && rec.tokens >= 10 && rec.coins >= 80) {
      return res.status(400).json({
        success: false,
        error: "फ्री बूस्टर केवल तब मिलता है जब आपके पास 10 से कम Tokens या 80 से कम IOIS Coins हों।",
      });
    }

    if (selected.tokensCost && (rec.tokens || 0) < selected.tokensCost) {
      return res.status(400).json({
        success: false,
        error: `पर्याप्त Club Tokens नहीं हैं! (${selected.tokensCost} Tokens चाहिए, आपके पास ${rec.tokens || 0} हैं)`,
      });
    }
    if (selected.coinsCost && (rec.coins || 0) < selected.coinsCost) {
      return res.status(400).json({
        success: false,
        error: `पर्याप्त IOIS Coins नहीं हैं! (${selected.coinsCost} IOIS Coins चाहिए, आपके पास ${rec.coins || 0} हैं)`,
      });
    }

    const coinsDelta = (selected.coinsAdd || 0) - (selected.coinsCost || 0);
    const tokensDelta = (selected.tokensAdd || 0) - (selected.tokensCost || 0);
    const charmsDelta = selected.charmsAdd || 0;
    const xpDelta = selected.xpAdd || 10;

    const updated = awardPlayerProgress(uid, {
      coinsDelta,
      tokensDelta,
      charmsDelta,
      xpDelta,
    });
    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();

    return res.json({
      success: true,
      packLabel: selected.label,
      progress: updated.progress,
      tasks: buildTasksForPlayer(updated.progress),
      leveledUp: updated.leveledUp,
    });
  });

  app.post("/api/gaming/relationship", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const targetUid = String(req.body?.targetUserId || "").trim().toUpperCase();
    const rawTag = req.body?.tag;
    const allowedTags = ["Bestie", "Crush", "Partner", "Royal Duo", "Squad Mate", "Sibling"] as const;
    if (!uid || !targetUid || targetUid === uid || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "अमान्य खिलाड़ी ID।" });
    }

    const sender = ensurePlayerProgress(uid);
    const target = ensurePlayerProgress(targetUid);
    ensureDailyTaskBag(sender);
    ensureDailyTaskBag(target);

    if (!rawTag) {
      if (sender.relationships) delete sender.relationships[targetUid];
      if (target.relationships) delete target.relationships[uid];
      if (sender.partnerId === targetUid) {
        sender.partnerId = "";
        sender.partnerName = "";
        sender.partnerDays = 0;
      }
      if (target.partnerId === uid) {
        target.partnerId = "";
        target.partnerName = "";
        target.partnerDays = 0;
      }
      sender.updatedAt = new Date().toISOString();
      target.updatedAt = new Date().toISOString();
      progressMap.set(uid, sender);
      progressMap.set(targetUid, target);
      saveProgressToDisk();
      broadcastPlayerGrowth(uid, false);
      broadcastPlayerGrowth(targetUid, false);
      return res.json({ success: true, progress: sender, targetProgress: target });
    }

    const tag = String(rawTag).trim() as RelationshipTag;
    if (!allowedTags.includes(tag as (typeof allowedTags)[number])) {
      return res.status(400).json({ success: false, error: "अमान्य रिलेशनशिप टैग।" });
    }

    const isNewBond = !sender.relationships?.[targetUid];
    const nowIso = new Date().toISOString();
    const prevSenderBond = sender.relationships?.[targetUid];
    const prevTargetBond = target.relationships?.[uid];
    sender.relationships![targetUid] = {
      targetUserId: targetUid,
      targetName: target.fullName,
      targetPhotoUrl: target.photoUrl,
      tag,
      charmScore: (prevSenderBond?.charmScore || 10) + 5,
      createdAt: prevSenderBond?.createdAt || nowIso,
      since: prevSenderBond?.since || nowIso,
    };
    target.relationships![uid] = {
      targetUserId: uid,
      targetName: sender.fullName,
      targetPhotoUrl: sender.photoUrl,
      tag,
      charmScore: (prevTargetBond?.charmScore || 10) + 5,
      createdAt: prevTargetBond?.createdAt || nowIso,
      since: prevTargetBond?.since || nowIso,
    };

    if (tag === "Partner" || tag === "Royal Duo") {
      sender.partnerId = targetUid;
      sender.partnerName = `${target.fullName} (${tag})`;
      sender.partnerDays = Math.max(1, sender.partnerDays || 1);
      target.partnerId = uid;
      target.partnerName = `${sender.fullName} (${tag})`;
      target.partnerDays = Math.max(1, target.partnerDays || 1);
    }

    const updSender = awardPlayerProgress(uid, {
      xpDelta: isNewBond ? 20 : 8,
      charmsDelta: isNewBond ? 6 : 2,
    });
    const updTarget = awardPlayerProgress(targetUid, {
      xpDelta: isNewBond ? 15 : 5,
      charmsDelta: isNewBond ? 6 : 2,
    });
    broadcastPlayerGrowth(uid, updSender.leveledUp);
    broadcastPlayerGrowth(targetUid, updTarget.leveledUp);
    broadcastLeaderboard();

    // If companion is seated in any room with this player, acknowledge nicely
    if (isCompanionUserId(targetUid)) {
      for (const rm of rooms.values()) {
        if (rm.participants.has(uid) && rm.participants.has(targetUid)) {
          triggerCompanionVoiceAndChat(
            rm,
            targetUid,
            sender.fullName,
            `${sender.fullName} tagged me as ${tag}`,
            "room"
          );
          break;
        }
      }
    }

    return res.json({
      success: true,
      tag,
      progress: updSender.progress,
      targetProgress: updTarget.progress,
    });
  });

  app.post("/api/gaming/bff/invite", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const targetUid = String(req.body?.targetUserId || "").trim().toUpperCase();
    const rawTag = String(req.body?.tag || "").trim();
    const allowedTags = ["Bestie", "Crush", "Partner", "Royal Duo", "Squad Mate", "Sibling"] as const;
    if (!uid || !targetUid || targetUid === uid || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "अमान्य खिलाड़ी ID।" });
    }
    if (!allowedTags.includes(rawTag as (typeof allowedTags)[number])) {
      return res.status(400).json({ success: false, error: "अमान्य BFF टैग।" });
    }
    const tag = rawTag as RelationshipTag;
    const sender = ensurePlayerProgress(uid);
    const target = ensurePlayerProgress(targetUid);
    sender.pendingBffInvites = Array.isArray(sender.pendingBffInvites) ? sender.pendingBffInvites : [];
    target.pendingBffInvites = Array.isArray(target.pendingBffInvites) ? target.pendingBffInvites : [];

    // Already bonded with this person for the same tag
    if (sender.relationships?.[targetUid]?.tag === tag) {
      return res.status(409).json({ success: false, error: "आप पहले से ही इस BFF स्लॉट में जुड़े हुए हैं।" });
    }

    // Prevent duplicate pending invite in same direction & tag
    const existing = sender.pendingBffInvites.find(
      (i) => i.status === "pending" && i.fromUserId === uid && i.toUserId === targetUid && i.tag === tag
    );
    if (existing) {
      return res.json({ success: true, invite: existing, progress: sender, alreadySent: true });
    }

    const invite: BffInviteRecord = {
      id: `bff_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
      fromUserId: uid,
      fromName: sender.fullName,
      fromPhotoUrl: sender.photoUrl,
      toUserId: targetUid,
      toName: target.fullName,
      toPhotoUrl: target.photoUrl,
      tag,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    sender.pendingBffInvites = [
      invite,
      ...sender.pendingBffInvites.filter(
        (i) => !(i.status === "pending" && i.fromUserId === uid && i.toUserId === targetUid)
      ),
    ].slice(0, 30);
    target.pendingBffInvites = [
      invite,
      ...target.pendingBffInvites.filter(
        (i) => !(i.status === "pending" && i.fromUserId === uid && i.toUserId === targetUid)
      ),
    ].slice(0, 30);

    sender.updatedAt = invite.createdAt;
    target.updatedAt = invite.createdAt;
    progressMap.set(uid, sender);
    progressMap.set(targetUid, target);
    saveProgressToDisk();
    sendToUser(targetUid, "social:bff_invite", { invite });
    broadcastPlayerGrowth(uid, false);
    broadcastPlayerGrowth(targetUid, false);

    return res.json({
      success: true,
      invite,
      progress: sender,
      targetProgress: target,
      starterMissions: buildStarterMissionsForPlayer(sender),
    });
  });

  app.post("/api/gaming/bff/respond", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const inviteId = String(req.body?.inviteId || "").trim();
    const action = String(req.body?.action || "").trim();
    if (!uid || !inviteId || !["accept", "reject", "cancel"].includes(action) || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "अमान्य अनुरोध।" });
    }

    const actor = ensurePlayerProgress(uid);
    const inv = (actor.pendingBffInvites || []).find((i) => i.id === inviteId && i.status === "pending");
    if (!inv) {
      return res.status(404).json({ success: false, error: "BFF इनवाइट नहीं मिला या समाप्त हो गया।" });
    }

    if (action === "cancel" && inv.fromUserId !== uid) {
      return res.status(403).json({ success: false, error: "केवल भेजने वाला रद्द कर सकता है।" });
    }
    if ((action === "accept" || action === "reject") && inv.toUserId !== uid) {
      return res.status(403).json({ success: false, error: "केवल प्राप्तकर्ता स्वीकार/अस्वीकार कर सकता है।" });
    }

    const sender = ensurePlayerProgress(inv.fromUserId);
    const receiver = ensurePlayerProgress(inv.toUserId);

    sender.pendingBffInvites = (sender.pendingBffInvites || []).filter((i) => i.id !== inviteId);
    receiver.pendingBffInvites = (receiver.pendingBffInvites || []).filter((i) => i.id !== inviteId);

    const nowIso = new Date().toISOString();
    if (action === "accept") {
      sender.relationships = sender.relationships || {};
      receiver.relationships = receiver.relationships || {};
      const prevS = sender.relationships[inv.toUserId];
      const prevR = receiver.relationships[inv.fromUserId];
      sender.relationships[inv.toUserId] = {
        targetUserId: inv.toUserId,
        targetName: receiver.fullName,
        targetPhotoUrl: receiver.photoUrl,
        tag: inv.tag,
        charmScore: (prevS?.charmScore || 10) + 10,
        createdAt: prevS?.createdAt || nowIso,
        since: prevS?.since || nowIso,
      };
      receiver.relationships[inv.fromUserId] = {
        targetUserId: inv.fromUserId,
        targetName: sender.fullName,
        targetPhotoUrl: sender.photoUrl,
        tag: inv.tag,
        charmScore: (prevR?.charmScore || 10) + 10,
        createdAt: prevR?.createdAt || nowIso,
        since: prevR?.since || nowIso,
      };
      if (inv.tag === "Partner" || inv.tag === "Royal Duo") {
        sender.partnerId = inv.toUserId;
        sender.partnerName = `${receiver.fullName} (${inv.tag})`;
        sender.partnerDays = Math.max(1, sender.partnerDays || 1);
        receiver.partnerId = inv.fromUserId;
        receiver.partnerName = `${sender.fullName} (${inv.tag})`;
        receiver.partnerDays = Math.max(1, receiver.partnerDays || 1);
      }
      const updSender = awardPlayerProgress(inv.fromUserId, { xpDelta: 25, charmsDelta: 10 });
      const updReceiver = awardPlayerProgress(inv.toUserId, { xpDelta: 25, charmsDelta: 10 });
      saveProgressToDisk();
      broadcastPlayerGrowth(inv.fromUserId, updSender.leveledUp);
      broadcastPlayerGrowth(inv.toUserId, updReceiver.leveledUp);
      broadcastLeaderboard();
      sendToUser(inv.fromUserId, "social:bff_accepted", { invite: { ...inv, status: "accepted" } });
      return res.json({
        success: true,
        action: "accept",
        progress: uid === inv.toUserId ? updReceiver.progress : updSender.progress,
        otherProgress: uid === inv.toUserId ? updSender.progress : updReceiver.progress,
      });
    }

    sender.updatedAt = nowIso;
    receiver.updatedAt = nowIso;
    progressMap.set(inv.fromUserId, sender);
    progressMap.set(inv.toUserId, receiver);
    saveProgressToDisk();
    broadcastPlayerGrowth(inv.fromUserId, false);
    broadcastPlayerGrowth(inv.toUserId, false);
    return res.json({
      success: true,
      action,
      progress: uid === inv.toUserId ? receiver : sender,
    });
  });

  // =========================================================================
  // COMPLETE PROFILE SETUP, LUCKY ID, GOLD SHOP, EVENTS & RANKINGS API
  // =========================================================================
  app.post("/api/gaming/profile-setup", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    ensureDailyTaskBag(rec);

    if (typeof req.body?.fullName === "string" && req.body.fullName.trim()) {
      rec.fullName = req.body.fullName.trim().slice(0, 48);
    }
    if (typeof req.body?.birthday === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.birthday.trim())) {
      rec.birthday = req.body.birthday.trim();
    }
    // Gender can only be set once (unless unset before)
    if (!rec.gender && (req.body?.gender === "female" || req.body?.gender === "male")) {
      rec.gender = req.body.gender;
    }
    if (typeof req.body?.country === "string" && req.body.country.trim()) {
      rec.country = req.body.country.trim().slice(0, 60);
    }
    if (req.body?.signature !== undefined) {
      const sig = String(req.body.signature || "").trim().slice(0, 140);
      rec.signature = sig;
      if (sig) rec.bio = sig;
    }
    if (req.body?.bio !== undefined) {
      rec.bio = String(req.body.bio || "").trim().slice(0, 140);
    }
    if (typeof req.body?.photoUrl === "string" && req.body.photoUrl.trim()) {
      const url = req.body.photoUrl.trim();
      const safe = hooks.isSafeImageUrl
        ? hooks.isSafeImageUrl(url)
        : url.startsWith("https://") || url.startsWith("data:image/") || url.startsWith("/assets/");
      if (!safe) {
        return res.status(400).json({ success: false, error: "अमान्य फोटो URL।" });
      }
      rec.photoUrl = url;
    }
    if (req.body?.avatarPreset && typeof req.body.avatarPreset === "object") {
      rec.avatarPreset = {
        style: ["classic", "cool", "queen", "cyber", "detective", "star"].includes(req.body.avatarPreset.style)
          ? req.body.avatarPreset.style
          : "classic",
        hairColor: String(req.body.avatarPreset.hairColor || "#1e293b").slice(0, 20),
        shirtColor: String(req.body.avatarPreset.shirtColor || "#0284c7").slice(0, 20),
        accessory: ["none", "glasses", "crown", "headphones", "hat"].includes(req.body.avatarPreset.accessory)
          ? req.body.avatarPreset.accessory
          : "none",
        bg: String(req.body.avatarPreset.bg || "#dbeafe").slice(0, 20),
      };
    }
    if (["avatar_only", "show_second", "show_first"].includes(String(req.body?.profileStyle || ""))) {
      rec.profileStyle = req.body.profileStyle;
    }
    if (req.body?.priceTagFlowers !== undefined) {
      const allowedPrices = [0, 1, 5, 20, 100, 500, 2000, 10000];
      const requested = Number(req.body.priceTagFlowers);
      rec.priceTagFlowers = allowedPrices.includes(requested) ? requested : 0;
    }
    if (req.body?.friendRequiresGift !== undefined) {
      rec.friendRequiresGift = Boolean(req.body.friendRequiresGift);
    }
    if (typeof req.body?.activeTitle === "string") {
      rec.activeTitle = req.body.activeTitle.trim().slice(0, 48);
    }
    if (req.body?.onboardingDone !== undefined) {
      rec.onboardingDone = Boolean(req.body.onboardingDone);
    }

    const firstCompleteBonus = !rec.badges.includes("profile_complete_star") && rec.onboardingDone && rec.birthday;
    if (firstCompleteBonus) {
      rec.badges = [...(rec.badges || []), "profile_complete_star"];
      const updated = awardPlayerProgress(uid, { coinsDelta: 50, xpDelta: 30 });
      broadcastPlayerGrowth(uid, updated.leveledUp);
      broadcastLeaderboard();
      return res.json({ success: true, bonusAwarded: 50, progress: updated.progress });
    }

    rec.updatedAt = new Date().toISOString();
    progressMap.set(uid, rec);
    saveProgressToDisk();
    hooks.syncUserGamerStats(uid, rec);
    broadcastPlayerGrowth(uid, false);
    broadcastLeaderboard();
    return res.json({ success: true, bonusAwarded: 0, progress: rec });
  });

  app.post("/api/gaming/lucky-id/select", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const luckyId = String(req.body?.luckyId || "").trim().slice(0, 16);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    const catalog: Record<string, number> = {
      "": 0,
      "272874": 0,
      "777788": 0,
      "100001": 120,
      "520520": 200,
      "888888": 350,
      "999999": 500,
    };
    if (!(luckyId in catalog)) {
      return res.status(400).json({ success: false, error: "अमान्य Lucky ID चुना गया।" });
    }
    const owned = new Set(rec.ownedLuckyIds || ["272874", "777788"]);
    const cost = catalog[luckyId];
    if (luckyId && !owned.has(luckyId)) {
      if ((rec.coins || 0) < cost) {
        return res.status(400).json({
          success: false,
          error: `इस Lucky ID के लिए ${cost} Coins चाहिए।`,
        });
      }
      rec.coins = Math.max(0, (rec.coins || 0) - cost);
      owned.add(luckyId);
    }
    rec.ownedLuckyIds = Array.from(owned);
    rec.luckyId = luckyId || undefined;
    rec.updatedAt = new Date().toISOString();
    progressMap.set(uid, rec);
    saveProgressToDisk();
    hooks.syncUserGamerStats(uid, rec);
    broadcastPlayerGrowth(uid, false);
    broadcastLeaderboard();
    return res.json({ success: true, luckyId: rec.luckyId || "", progress: rec });
  });

  app.post("/api/gaming/guard/set", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const guardUserId = String(req.body?.guardUserId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    if (!guardUserId) {
      rec.guardUserId = undefined;
      rec.guardName = undefined;
      rec.guardPhotoUrl = undefined;
    } else {
      const target = ensurePlayerProgress(guardUserId);
      rec.guardUserId = target.userId;
      rec.guardName = target.fullName;
      rec.guardPhotoUrl = target.photoUrl;
    }
    rec.updatedAt = new Date().toISOString();
    progressMap.set(uid, rec);
    saveProgressToDisk();
    hooks.syncUserGamerStats(uid, rec);
    broadcastPlayerGrowth(uid, false);
    return res.json({ success: true, progress: rec });
  });

  // Note: /api/gaming/shop/recharge is handled by coinsEconomyEngine with 8877490845@spicepay payment verification.

  app.get("/api/gaming/rankings", (req: Request, res: Response) => {
    const category = String(req.query.category || "popularity").toLowerCase();
    const limit = Math.max(10, Math.min(50, Number(req.query.limit) || 35));
    return res.json({
      success: true,
      category,
      rankings: getLeaderboard(limit, category),
    });
  });

  app.post("/api/gaming/events/claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const eventId = String(req.body?.eventId || "").trim();
    if (!uid || !eventId || !canActForUser(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const eventsCatalog: Record<
      string,
      { label: string; coins: number; tokens?: number; charms?: number; xp: number; badge?: string }
    > = {
      hall_of_fame: { label: "Hall of Fame Pass", coins: 80, xp: 45, charms: 15, badge: "hall_of_fame_guest" },
      road_to_glory: { label: "Road to Glory Sprint", coins: 120, xp: 60, charms: 20 },
      great_deals: { label: "Great Deals Super Check-In", coins: 100, tokens: 12, xp: 40 },
      adventure_7day: { label: "7-Day Adventure Explorer", coins: 90, xp: 50 },
      first_recharge_benefits: { label: "First Recharge Welcome Box", coins: 150, xp: 60, charms: 25 },
      blessing_drop_king: { label: "Blessing Drop King! Gift Rally", coins: 110, charms: 40, xp: 55 },
      rise_of_family: { label: "Rise of the Family Rally", coins: 130, tokens: 15, xp: 65 },
      call_of_falcon: { label: "Call of Falcon Destiny", coins: 140, charms: 35, xp: 70 },
      premium_destiny: { label: "Premium Destiny Chosen", coins: 120, charms: 30, xp: 55 },
      treasure_gallery: { label: "Treasure Gallery Collector", coins: 95, charms: 25, xp: 45 },
      deep_legend: { label: "Deep Legend Explorer", coins: 110, xp: 60 },
      weekly_pk_king_queen: { label: "Weekly PK King vs Queen", coins: 160, charms: 50, xp: 80 },
      official_pk_king_queen: { label: "Official PK King vs Queen", coins: 180, charms: 60, xp: 90 },
      gold_tycoon: { label: "IOIS Coins Tycoon Milestone", coins: 150, tokens: 10, xp: 75 },
    };

    const ev = eventsCatalog[eventId];
    if (!ev) {
      return res.status(400).json({ success: false, error: "अमान्य इवेंट चुना गया।" });
    }
    const rec = ensurePlayerProgress(uid);
    const claimed = new Set(rec.claimedEvents || []);
    if (claimed.has(eventId)) {
      return res.status(409).json({
        success: false,
        error: "आप इस इवेंट का बोनस पहले ही क्लेम कर चुके हैं!",
        progress: rec,
      });
    }
    claimed.add(eventId);
    rec.claimedEvents = Array.from(claimed);

    const updated = awardPlayerProgress(uid, {
      coinsDelta: ev.coins,
      tokensDelta: ev.tokens || 0,
      charmsDelta: ev.charms || 0,
      xpDelta: ev.xp,
      badge: ev.badge,
    });
    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();
    return res.json({
      success: true,
      eventLabel: ev.label,
      rewardCoins: ev.coins,
      rewardCharms: ev.charms || 0,
      progress: updated.progress,
      leveledUp: updated.leveledUp,
    });
  });

  app.get("/api/gaming/player-card/:userId", (req: Request, res: Response) => {
    const uid = String(req.params.userId || "").trim().toUpperCase();
    if (!uid) {
      return res.status(400).json({ success: false, error: "User ID आवश्यक है।" });
    }
    const rec = ensurePlayerProgress(uid);
    const senderAgg = new Map<
      string,
      { userId: string; fullName: string; photoUrl?: string; totalCoins: number; giftCount: number; isSelf: boolean }
    >();
    for (const g of rec.giftsReceived || []) {
      const fromId = String(g.fromUserId || "").trim().toUpperCase();
      if (!fromId) continue;
      const fromRec = progressMap.get(fromId);
      const prev = senderAgg.get(fromId) || {
        userId: fromId,
        fullName: fromRec?.fullName || g.fromName || fromId,
        photoUrl: fromRec?.photoUrl,
        totalCoins: 0,
        giftCount: 0,
        isSelf: fromId === uid,
      };
      const catalogCost = PARTY_GIFT_CATALOG[g.giftId]?.costCoins || 0;
      prev.totalCoins += Number((g as { costCoins?: number }).costCoins || catalogCost || 10);
      prev.giftCount += 1;
      senderAgg.set(fromId, prev);
    }
    const topGiftSenders = Array.from(senderAgg.values())
      .sort((a, b) => b.totalCoins - a.totalCoins || b.giftCount - a.giftCount)
      .slice(0, 3);
    const enriched = {
      ...rec,
      giftsSummary: summarizeGifts(rec.giftsReceived),
      topGiftSenders,
      online: Boolean(rec.isCompanion) || (userSockets.get(rec.userId)?.size || 0) > 0,
    };
    return res.json({
      success: true,
      card: enriched,
      player: enriched,
    });
  });

  const pushEventToUsers = (userIds: string[], event: string, payload: unknown) => {
    const seen = new Set<string>();
    for (const rawId of userIds) {
      const uid = String(rawId || "").trim().toUpperCase();
      if (!uid || seen.has(uid)) continue;
      seen.add(uid);
      sendToUser(uid, event, payload);
    }
  };

  const getCompanionProfiles = () =>
    LIVE_COMPANION_PROFILES.map((c) => progressMap.get(c.userId.toUpperCase()) || ensurePlayerProgress(c.userId));

  const getCompanionSeedById = (uid?: string | null) => {
    if (!uid) return undefined;
    return COMPANION_PROFILE_MAP.get(String(uid).trim().toUpperCase());
  };

  const getRoomInfo = (roomId: string) => {
    const r = rooms.get(roomId);
    if (!r) return null;
    return {
      roomId: r.roomId,
      name: r.name,
      hostUserId: r.hostUserId,
      hostName: r.hostName,
      hostPhotoUrl: undefined as string | undefined,
      participants: Array.from(r.participants.values()),
    };
  };

  const broadcastRoomNotice = (
    roomId: string,
    text: string,
    type: "system" | "gift" | "chat" = "system"
  ) => {
    const r = rooms.get(roomId);
    if (!r) return;
    appendRoomMessage(r, {
      id: `eco_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      userId: "SYSTEM",
      fullName: "IOIS Club",
      level: 99,
      text,
      type,
      createdAt: new Date().toISOString(),
    });
  };

  const getAllPlayerProgress = () => {
    const users = hooks.loadUsers();
    for (const u of users) {
      if (u?.userId && !progressMap.has(String(u.userId).toUpperCase())) {
        ensurePlayerProgress(u.userId);
      }
    }
    return Array.from(progressMap.values()).map((p) => {
      ensureDailyTaskBag(p);
      return { ...p };
    });
  };

  return {
    ensurePlayerProgress,
    awardPlayerProgress,
    getLeaderboard,
    getAllPlayerProgress,
    broadcastPlayerGrowth,
    broadcastLeaderboard,
    pushEventToUsers,
    getCompanionProfiles,
    getCompanionSeedById,
    isCompanionUserId,
    getRoomInfo,
    broadcastRoomNotice,
  };
}
