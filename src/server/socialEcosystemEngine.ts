import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { Express, Request, Response } from "express";
import {
  BADGES_CATALOG,
  BADGE_RARITY_POINTS,
  DEFAULT_SONG_QUEUE,
  ECOSYSTEM_SHOP_ITEMS,
  FAMILY_MISSIONS_CATALOG,
  GIFT_WALL_CATALOG,
  GROWTH_MISSIONS_CATALOG,
  HELP_FAQ_ARTICLES,
  INVITE_REWARD_TIERS,
  TITLES_CATALOG,
  VIP_TIERS,
} from "../data/ioisEcosystemCatalog";
import type {
  ChurchProposal,
  ContributionSubmissionRecord,
  CoupleSpaceRecord,
  FamilyGachaResult,
  FamilyRecord,
  FeedbackTicket,
  GamerProgressClient,
  LyricsTagItem,
  ParentalControlState,
  PrivacySettingsData,
  RoomBiddingState,
  RoomBingoCard,
  RoomBingoState,
  RoomContributionEntry,
  RoomEcosystemState,
  RoomEventItem,
  RoomPkSession,
  RoomRedPacket,
  SongQueueItem,
  WeddingCeremonyRecord,
} from "../types/playHub";

export interface SocialEcosystemHooks {
  dataDir: string;
  loadUsers: () => any[];
  isMemberAuthorized?: (req: Request, targetUserId: string) => boolean;
  ensurePlayerProgress: (uid: string, snapshot?: any) => GamerProgressClient;
  awardPlayerProgress: (uid: string, opts: any) => { progress: GamerProgressClient; leveledUp: boolean };
  getLeaderboard: (limit?: number) => any[];
  getCompanionProfiles: () => any[];
  broadcastRoomNotice?: (roomId: string, text: string, type?: "system" | "gift" | "chat") => void;
  getRoomInfo?: (roomId: string) => { roomId: string; name: string; hostUserId: string; hostName: string; hostPhotoUrl?: string; participants: any[] } | null;
}

interface EcosystemDiskData {
  families: FamilyRecord[];
  proposals: ChurchProposal[];
  weddings: WeddingCeremonyRecord[];
  feedbackTickets: FeedbackTicket[];
  lyricsTags: LyricsTagItem[];
  roomEvents: RoomEventItem[];
  roomsExt: Record<string, RoomEcosystemState>;
  contributionsLog: ContributionSubmissionRecord[];
  guardProtections: Array<{
    targetUserId: string;
    targetName: string;
    targetPhotoUrl?: string;
    guardUserId: string;
    guardName: string;
    guardPhotoUrl?: string;
    guardCoins: number;
    updatedAt: string;
  }>;
}

const DEFAULT_PRIVACY: PrivacySettingsData = {
  showOnlineStatus: true,
  showStats: true,
  showVoiceRoomStatus: true,
  showLocation: true,
  doNotRecommend: false,
  disablePostSharing: false,
  requireGroupApproval: false,
  vipIncognitoVisit: false,
  vipHideRecentGifts: false,
  vipHideGuardianBoard: false,
  blockedUserIds: [],
};

const DEFAULT_PARENTAL: ParentalControlState = {
  enabled: false,
  hasPin: false,
  restrictRooms: false,
  restrictMoments: false,
  restrictChurch: false,
  restrictFamily: false,
  restrict18Plus: false,
};

function getTodayIST(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function hashPin(pin: string): string {
  return crypto.createHash("sha256").update(`iois_pin_${pin}`).digest("hex");
}

function generateBingoGrid(): number[] {
  const pickRange = (min: number, max: number, count: number) => {
    const nums: number[] = [];
    for (let i = min; i <= max; i++) nums.push(i);
    for (let i = nums.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    return nums.slice(0, count);
  };
  const b = pickRange(1, 15, 5);
  const iCol = pickRange(16, 30, 5);
  const n = pickRange(31, 45, 5);
  const g = pickRange(46, 60, 5);
  const o = pickRange(61, 75, 5);
  const grid: number[] = [];
  for (let row = 0; row < 5; row++) {
    grid.push(b[row], iCol[row], n[row], g[row], o[row]);
  }
  grid[12] = 0; // Center FREE star
  return grid;
}

function checkBingoWin(grid: number[], markedSet: Set<number>): boolean {
  const isMarked = (idx: number) => idx === 12 || markedSet.has(grid[idx]);
  for (let r = 0; r < 5; r++) {
    if ([0, 1, 2, 3, 4].every((c) => isMarked(r * 5 + c))) return true;
  }
  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].every((r) => isMarked(r * 5 + c))) return true;
  }
  if ([0, 6, 12, 18, 24].every(isMarked)) return true;
  if ([4, 8, 12, 16, 20].every(isMarked)) return true;
  return false;
}

function computeGiftStars(count: number): number {
  if (count >= 30) return 3;
  if (count >= 10) return 2;
  if (count >= 1) return 1;
  return 0;
}

export function initSocialEcosystemEngine(app: Express, hooks: SocialEcosystemHooks) {
  const ECO_FILE = path.join(hooks.dataDir, "iois-ecosystem.json");
  const pinHashMap = new Map<string, string>(); // userId -> sha256(pin)

  let store: EcosystemDiskData = {
    families: [],
    proposals: [],
    weddings: [],
    feedbackTickets: [],
    lyricsTags: [],
    roomEvents: [],
    roomsExt: {},
    contributionsLog: [],
    guardProtections: [],
  };

  const seedInitialData = () => {
    const companions = hooks.getCompanionProfiles();
    const pickComp = (idx: number, fallbackName: string, fallbackId: string) =>
      companions[idx] || {
        userId: fallbackId,
        fullName: fallbackName,
        photoUrl: undefined,
        level: 8 + idx,
      };

    if (store.families.length === 0) {
      const c0 = pickComp(0, "Ananya Sharma", "IOIS88AN01");
      const c1 = pickComp(1, "Riya Kapoor", "IOIS88RI02");
      const c2 = pickComp(2, "Meera Patel", "IOIS88ME03");
      const c3 = pickComp(3, "Kavya Verma", "IOIS88KA04");
      const c4 = pickComp(4, "Aarav Singh", "IOIS88AA05");
      const nowIso = new Date().toISOString();

      store.families = [
        {
          id: "FAM_ROYALS_01",
          name: "IOIS Royals India",
          emblem: "👑",
          tagline: "Top Ranked Voice, KBC & Party Squad",
          introduction: "भारत का नंबर-1 IOIS गेमिंग और सिंगिंग परिवार! डेली वॉइस रूम, PK बैटल और फैमिली चेस्ट रिवॉर्ड्स के लिए जुड़ें।",
          minLevelReq: 1,
          coverGradient: "from-amber-500 via-orange-600 to-rose-700",
          leaderUserId: c0.userId,
          leaderName: c0.fullName,
          level: 8,
          activeness: 48200,
          weeklyActiveness: 12450,
          fundCoins: 18500,
          todayActiveness: 85,
          claimedChests: [],
          members: [
            { userId: c0.userId, fullName: c0.fullName, photoUrl: c0.photoUrl, level: c0.level || 12, role: "leader", contribution: 14200, joinedAt: nowIso },
            { userId: c1.userId, fullName: c1.fullName, photoUrl: c1.photoUrl, level: c1.level || 10, role: "deputy", contribution: 9600, joinedAt: nowIso },
            { userId: c4.userId, fullName: c4.fullName, photoUrl: c4.photoUrl, level: c4.level || 9, role: "admin", contribution: 6400, joinedAt: nowIso },
          ],
          createdAt: nowIso,
        },
        {
          id: "FAM_STARLIGHT_02",
          name: "Starlight Melodies",
          emblem: "🎶",
          tagline: "24x7 Bollywood Karaoke & Chill Club",
          introduction: "सिंगर्स, शायरी लवर्स और रात की महफिल के लिए बेस्ट IOIS फैमिली।",
          minLevelReq: 1,
          coverGradient: "from-indigo-600 via-purple-600 to-fuchsia-600",
          leaderUserId: c1.userId,
          leaderName: c1.fullName,
          level: 7,
          activeness: 36400,
          weeklyActiveness: 9800,
          fundCoins: 12300,
          todayActiveness: 70,
          claimedChests: [],
          members: [
            { userId: c1.userId, fullName: c1.fullName, photoUrl: c1.photoUrl, level: c1.level || 10, role: "leader", contribution: 11200, joinedAt: nowIso },
            { userId: c2.userId, fullName: c2.fullName, photoUrl: c2.photoUrl, level: c2.level || 9, role: "deputy", contribution: 8100, joinedAt: nowIso },
          ],
          createdAt: nowIso,
        },
        {
          id: "FAM_WARRIORS_03",
          name: "Desi KBC & Spy Legends",
          emblem: "⚔️",
          tagline: "Who's the Spy, Werewolf & KBC Champions",
          introduction: "दिमागी खेलों और तेज मुकाबला करने वालों की सबसे मजबूत टीम।",
          minLevelReq: 1,
          coverGradient: "from-emerald-500 via-teal-600 to-cyan-700",
          leaderUserId: c2.userId,
          leaderName: c2.fullName,
          level: 6,
          activeness: 29100,
          weeklyActiveness: 8120,
          fundCoins: 9400,
          todayActiveness: 60,
          claimedChests: [],
          members: [
            { userId: c2.userId, fullName: c2.fullName, photoUrl: c2.photoUrl, level: c2.level || 9, role: "leader", contribution: 9500, joinedAt: nowIso },
            { userId: c3.userId, fullName: c3.fullName, photoUrl: c3.photoUrl, level: c3.level || 8, role: "admin", contribution: 5800, joinedAt: nowIso },
          ],
          createdAt: nowIso,
        },
      ];
    }

    if (store.weddings.length === 0) {
      const c0 = pickComp(0, "Ananya Sharma", "IOIS88AN01");
      const c4 = pickComp(4, "Aarav Singh", "IOIS88AA05");
      const c1 = pickComp(1, "Riya Kapoor", "IOIS88RI02");
      const c3 = pickComp(3, "Kavya Verma", "IOIS88KA04");
      const nowIso = new Date().toISOString();
      store.weddings = [
        {
          id: "WED_SEED_1",
          partnerAId: c0.userId,
          partnerAName: c0.fullName,
          partnerAPhotoUrl: c0.photoUrl,
          partnerBId: c4.userId,
          partnerBName: c4.fullName,
          partnerBPhotoUrl: c4.photoUrl,
          ringId: "ring_diamond",
          ringName: "Diamond Ring",
          ringIcon: "💍",
          themeTitle: "Starry Castle Royal Wedding",
          popularity: 42500,
          blessingCount: 184,
          scheduledFor: getTodayIST(),
          createdAt: nowIso,
        },
        {
          id: "WED_SEED_2",
          partnerAId: c1.userId,
          partnerAName: c1.fullName,
          partnerAPhotoUrl: c1.photoUrl,
          partnerBId: c3.userId,
          partnerBName: c3.fullName,
          partnerBPhotoUrl: c3.photoUrl,
          ringId: "ring_swan",
          ringName: "Swan Love Ring",
          ringIcon: "🦢",
          themeTitle: "Moonlight Friendship & Love Vows",
          popularity: 16800,
          blessingCount: 72,
          scheduledFor: getTodayIST(),
          createdAt: nowIso,
        },
      ];
    }

    if (store.lyricsTags.length === 0) {
      const c0 = pickComp(0, "Ananya Sharma", "IOIS88AN01");
      const c1 = pickComp(1, "Riya Kapoor", "IOIS88RI02");
      store.lyricsTags = [
        {
          id: "lyr_seed_1",
          userId: c0.userId,
          fullName: c0.fullName,
          songTitle: "Kesariya",
          artist: "Arijit Singh",
          moodTag: "Romantic Acoustic",
          lyricsSnippet: "रब ने तुझको बनाने में कर दी है हुस्न की खाली तिजोरियाँ...",
          likes: 48,
          createdAt: new Date().toISOString(),
        },
        {
          id: "lyr_seed_2",
          userId: c1.userId,
          fullName: c1.fullName,
          songTitle: "Pasoori",
          artist: "Ali Sethi & Shae Gill",
          moodTag: "Club Jam",
          lyricsSnippet: "आवाज़ दी सुन वे यारा, ये शाम सज गई तेरे नाम से...",
          likes: 34,
          createdAt: new Date().toISOString(),
        },
      ];
    }

    if (store.roomEvents.length === 0) {
      const c0 = pickComp(0, "Ananya Sharma", "IOIS88AN01");
      const c1 = pickComp(1, "Riya Kapoor", "IOIS88RI02");
      store.roomEvents = [
        {
          id: "evt_seed_1",
          roomId: "club-starry-stage",
          roomName: "Starry Castle Voice Party",
          type: "singing",
          title: "Bollywood Unplugged & Golden Mic Night",
          description: "अपना पसंदीदा गाना ऑर्डर करें, लाइक्स पाएं और PK बैटल में हिस्सा लें!",
          hostUserId: c0.userId,
          hostName: c0.fullName,
          hostPhotoUrl: c0.photoUrl,
          scheduledAt: new Date(Date.now() + 3600000).toISOString(),
          joinedUserIds: [c0.userId, c1.userId],
          popularity: 320,
        },
        {
          id: "evt_seed_2",
          roomId: "club-kbc-hotseat",
          roomName: "KBC IOIS Coins Showdown",
          type: "pk",
          title: "Super PK Clash: Teams A vs B",
          description: "वॉइस रूम में लाइव गिफ्ट व वोट सपोर्ट से अपनी टीम को जिताएं!",
          hostUserId: c1.userId,
          hostName: c1.fullName,
          hostPhotoUrl: c1.photoUrl,
          scheduledAt: new Date(Date.now() + 7200000).toISOString(),
          joinedUserIds: [c1.userId],
          popularity: 245,
        },
      ];
    }

    if (store.guardProtections.length === 0) {
      const c0 = pickComp(0, "Ananya Sharma", "IOIS88AN01");
      const c4 = pickComp(4, "Aarav Singh", "IOIS88AA05");
      const c1 = pickComp(1, "Riya Kapoor", "IOIS88RI02");
      const c2 = pickComp(2, "Meera Patel", "IOIS88ME03");
      store.guardProtections = [
        {
          targetUserId: c0.userId,
          targetName: c0.fullName,
          targetPhotoUrl: c0.photoUrl,
          guardUserId: c4.userId,
          guardName: c4.fullName,
          guardPhotoUrl: c4.photoUrl,
          guardCoins: 18500,
          updatedAt: new Date().toISOString(),
        },
        {
          targetUserId: c1.userId,
          targetName: c1.fullName,
          targetPhotoUrl: c1.photoUrl,
          guardUserId: c2.userId,
          guardName: c2.fullName,
          guardPhotoUrl: c2.photoUrl,
          guardCoins: 11200,
          updatedAt: new Date().toISOString(),
        },
      ];
    }
  };

  try {
    if (fs.existsSync(ECO_FILE)) {
      const raw = JSON.parse(fs.readFileSync(ECO_FILE, "utf-8"));
      if (raw && typeof raw === "object") {
        store = {
          families: Array.isArray(raw.families) ? raw.families : [],
          proposals: Array.isArray(raw.proposals) ? raw.proposals : [],
          weddings: Array.isArray(raw.weddings) ? raw.weddings : [],
          feedbackTickets: Array.isArray(raw.feedbackTickets) ? raw.feedbackTickets : [],
          lyricsTags: Array.isArray(raw.lyricsTags) ? raw.lyricsTags : [],
          roomEvents: Array.isArray(raw.roomEvents) ? raw.roomEvents : [],
          roomsExt: raw.roomsExt && typeof raw.roomsExt === "object" ? raw.roomsExt : {},
          contributionsLog: Array.isArray(raw.contributionsLog) ? raw.contributionsLog : [],
          guardProtections: Array.isArray(raw.guardProtections) ? raw.guardProtections : [],
        };
        if (raw.pinHashes && typeof raw.pinHashes === "object") {
          for (const [k, v] of Object.entries(raw.pinHashes)) {
            pinHashMap.set(k.toUpperCase(), String(v));
          }
        }
      }
    }
  } catch (e) {
    console.warn("[Ecosystem] load error:", e);
  }

  seedInitialData();

  let ecoSaveTimer: NodeJS.Timeout | null = null;
  let ecoWriteInFlight = false;
  let ecoWritePending = false;
  const flushEcoAsync = async () => {
    if (ecoWriteInFlight) {
      ecoWritePending = true;
      return;
    }
    ecoWriteInFlight = true;
    try {
      const pinObj: Record<string, string> = {};
      for (const [k, v] of pinHashMap.entries()) pinObj[k] = v;
      const tmpPath = `${ECO_FILE}.tmp.${process.pid}.${Date.now()}`;
      await fs.promises.writeFile(
        tmpPath,
        JSON.stringify({ ...store, pinHashes: pinObj }),
        "utf-8"
      );
      await fs.promises.rename(tmpPath, ECO_FILE);
    } catch (e) {
      console.warn("[Ecosystem] save error:", e);
    } finally {
      ecoWriteInFlight = false;
      if (ecoWritePending) {
        ecoWritePending = false;
        saveStore();
      }
    }
  };
  const saveStore = () => {
    if (ecoSaveTimer) return;
    ecoSaveTimer = setTimeout(() => {
      ecoSaveTimer = null;
      void flushEcoAsync();
    }, 250);
  };
  saveStore();

  const canActForUser = (req: Request, uid: string) =>
    hooks.isMemberAuthorized ? hooks.isMemberAuthorized(req, uid) : true;

  const ensureRoomExt = (roomId: string): RoomEcosystemState => {
    const rid = roomId || "club-starry-stage";
    if (!store.roomsExt[rid]) {
      const info = hooks.getRoomInfo?.(rid);
      store.roomsExt[rid] = {
        roomId: rid,
        roomLevel: 3,
        roomExp: 1450,
        roomMode: "Normal",
        roomTag: "Chats",
        isAdvanced: true,
        pkSession: null,
        redPackets: [],
        songQueue: DEFAULT_SONG_QUEUE.map((s) => ({ ...s, favoritedBy: [...s.favoritedBy] })),
        orderedSongs: [],
        bingo: {
          status: "idle",
          calledNumbers: [],
          currentNumber: null,
          cardsByUser: {},
          winners: [],
          powerupsByUser: {},
          nextCallAt: 0,
        },
        bidding: {
          mode: "bidding",
          hostUserId: info?.hostUserId || "IOIS88AN01",
          hostName: info?.hostName || "Room Host",
          hostPhotoUrl: info?.hostPhotoUrl,
          intimacyPoints: 3200,
          chestMilestones: [6000, 40000, 100000],
          claimedMilestones: [],
          podiumBidders: [],
        },
        contributions: [],
      };
    }
    const ext = store.roomsExt[rid];
    // Purge expired red packets older than 1 hour
    const now = Date.now();
    ext.redPackets = (ext.redPackets || []).filter((rp) => rp.expiresAt > now - 3600000);
    return ext;
  };

  const getEligibleTitlesForUser = (rec: GamerProgressClient): string[] => {
    const unlocked = new Set(rec.ownedTitles || []);
    unlocked.add("title_lucky_2026"); // Welcome celebratory title
    if ((rec.wins || 0) >= 3 || (rec.level || 1) >= 4) unlocked.add("title_mystic_hero");
    if ((rec.charms || 0) >= 300) unlocked.add("title_party_protagonist");
    if ((rec.level || 1) >= 5 || (rec.giftWallStars || 0) >= 100) unlocked.add("title_shining_king");
    if ((rec.vipLevel || 0) >= 8) unlocked.add("title_vip8_exclusive");
    if (rec.coupleSpace) unlocked.add("title_soulmate_eternal");
    if ((rec.voiceMinutes || 0) >= 15) unlocked.add("title_star_host");
    return Array.from(unlocked);
  };

  const getBadgePointsForUser = (rec: GamerProgressClient): number => {
    const owned = new Set(rec.badges || []);
    let pts = 0;
    for (const b of BADGES_CATALOG) {
      if (owned.has(b.id)) pts += b.points || BADGE_RARITY_POINTS[b.rarity] || 50;
    }
    for (const itemId of rec.ownedItems || []) {
      const item = ECOSYSTEM_SHOP_ITEMS.find((i) => i.id === itemId);
      if (item?.badgePts) pts += item.badgePts;
    }
    return pts;
  };

  const buildGrowthMissionsStatus = (rec: GamerProgressClient) => {
    const claimed = new Set(rec.growthClaimedIds || []);
    const bondsCount = Object.keys(rec.relationships || {}).length + (rec.coupleSpace ? 1 : 0);
    const giftsSentCount = (rec.giftsSent || []).length;
    const giftsReceivedCount = (rec.giftsReceived || []).length;
    const momentsCount = (rec.moments || []).length;
    const likesReceived = (rec.moments || []).reduce(
      (sum, m) => sum + (Array.isArray(m.likes) ? m.likes.length : 0),
      0
    );
    const familyJoined = rec.familyId ? 1 : 0;
    const protectionPts = store.guardProtections
      .filter((g) => g.guardUserId.toUpperCase() === rec.userId.toUpperCase() || g.targetUserId.toUpperCase() === rec.userId.toUpperCase())
      .reduce((max, g) => Math.max(max, g.guardCoins || 0), 0);
    const ringBought = (rec.ownedItems || []).some((id) => id.includes("ring")) || rec.coupleSpace ? 1 : 0;
    const married = rec.coupleSpace ? 1 : 0;

    return GROWTH_MISSIONS_CATALOG.map((m) => {
      let currentValue = 0;
      if (m.requirementType === "gamesPlayed") currentValue = rec.gamesPlayed || 0;
      else if (m.requirementType === "wins") currentValue = rec.wins || 0;
      else if (m.requirementType === "voiceMinutes") currentValue = rec.voiceMinutes || 0;
      else if (m.requirementType === "bondsCount") currentValue = bondsCount;
      else if (m.requirementType === "giftsSentCount") currentValue = giftsSentCount;
      else if (m.requirementType === "giftsReceivedCount") currentValue = giftsReceivedCount;
      else if (m.requirementType === "charms") currentValue = rec.charms || 0;
      else if (m.requirementType === "momentsCount") currentValue = momentsCount;
      else if (m.requirementType === "likesReceived") currentValue = likesReceived;
      else if (m.requirementType === "protectionPts") currentValue = protectionPts;
      else if (m.requirementType === "ringBought") currentValue = ringBought;
      else if (m.requirementType === "married") currentValue = married;
      else if (m.requirementType === "level") currentValue = rec.level || 1;
      else if (m.requirementType === "familyJoined") currentValue = familyJoined;
      else if (m.requirementType === "coins") currentValue = rec.coins || 0;

      return {
        ...m,
        currentValue,
        completed: currentValue >= m.targetValue,
        claimed: claimed.has(m.id),
      };
    });
  };

  const buildFamilyMissionsStatus = (rec: GamerProgressClient) => {
    const claimed = new Set(rec.familyMissionsClaimedIds || []);
    const tp = rec.taskProgress || {
      date: getTodayIST(),
      gamesPlayedToday: 0,
      winsToday: 0,
      giftsSentToday: 0,
      voiceSeatedToday: false,
      messagesSentToday: 0,
    };
    const isToday = tp.date === getTodayIST();
    const gachaCount = (rec.ownedItems || []).filter((id) => id.startsWith("fam_") || id.startsWith("rbubble_")).length;
    const totalGiftGold = (rec.giftsSent || []).reduce((sum, g) => sum + (g.costCoins || 0), 0);
    const cheerCount = isToday ? (tp.messagesSentToday || 0) : 0;

    return FAMILY_MISSIONS_CATALOG.map((fm) => {
      let currentValue = 0;
      if (fm.id === "fam_task_gacha_10") currentValue = Math.min(10, gachaCount);
      else if (fm.id === "fam_task_gifts") currentValue = isToday ? tp.giftsSentToday : 0;
      else if (fm.id === "fam_task_love") currentValue = totalGiftGold;
      else if (fm.id === "fam_task_hope") currentValue = rec.familyId ? 1 : 0;
      else if (fm.id === "fam_task_activeness") currentValue = Math.min(1, cheerCount);
      else if (fm.id === "fam_task_growth") currentValue = Math.min(10, cheerCount);
      else if (fm.id === "fam_task_got_luck") currentValue = Math.min(1, gachaCount);

      return {
        ...fm,
        currentValue,
        completed: Boolean(rec.familyId) && currentValue >= fm.targetValue,
        claimed: claimed.has(fm.id),
      };
    });
  };

  // =========================================================================
  // 1. BOOTSTRAP
  // =========================================================================
  app.get("/api/ecosystem/bootstrap", (req: Request, res: Response) => {
    const uid = String(req.query.userId || "").trim().toUpperCase();
    const isLite = String(req.query.lite || "") === "1";
    const rec = uid ? hooks.ensurePlayerProgress(uid) : null;
    if (rec) {
      rec.ownedTitles = getEligibleTitlesForUser(rec);
      rec.badgePoints = getBadgePointsForUser(rec);
      if (!rec.privacySettings) rec.privacySettings = { ...DEFAULT_PRIVACY };
      if (!rec.parentalControl) {
        rec.parentalControl = {
          ...DEFAULT_PARENTAL,
          hasPin: pinHashMap.has(uid),
        };
      } else {
        rec.parentalControl.hasPin = pinHashMap.has(uid);
      }
    }

    const userProposals = uid
      ? store.proposals.filter(
          (p) => p.fromUserId.toUpperCase() === uid || p.toUserId.toUpperCase() === uid
        )
      : [];

    const userTickets = uid
      ? store.feedbackTickets.filter((t) => t.userId.toUpperCase() === uid)
      : [];

    const badgeRankings = isLite
      ? []
      : hooks
          .getLeaderboard(40)
          .map((entry: any) => {
            const p = hooks.ensurePlayerProgress(entry.userId);
            return {
              ...entry,
              badgePoints: getBadgePointsForUser(p),
              vipLevel: p.vipLevel || 0,
              familyId: p.familyId,
              guardCoins: (p.charms || 0) * 5,
            };
          })
          .sort((a: any, b: any) => (b.badgePoints || 0) - (a.badgePoints || 0))
          .map((item: any, idx: number) => ({ ...item, rank: idx + 1 }));

    const sortedFamilies = isLite
      ? []
      : [...store.families].sort((a, b) => b.weeklyActiveness - a.weeklyActiveness);

    return res.json({
      success: true,
      playerStats: rec,
      shopItems: isLite ? [] : ECOSYSTEM_SHOP_ITEMS,
      vipTiers: isLite ? [] : VIP_TIERS,
      titlesCatalog: isLite ? [] : TITLES_CATALOG,
      badgesCatalog: isLite ? [] : BADGES_CATALOG,
      giftWallCatalog: isLite ? [] : GIFT_WALL_CATALOG,
      inviteTiers: isLite ? [] : INVITE_REWARD_TIERS,
      helpFaq: isLite ? [] : HELP_FAQ_ARTICLES,
      families: sortedFamilies,
      proposals: userProposals,
      weddings: isLite ? [] : store.weddings,
      guardRankings: isLite
        ? []
        : [...store.guardProtections].sort((a, b) => b.guardCoins - a.guardCoins),
      badgeRankings,
      feedbackTickets: userTickets,
      lyricsTags: store.lyricsTags,
      roomEvents: isLite ? [] : store.roomEvents,
      contributionsLog: uid
        ? store.contributionsLog.filter((c) => c.userId.toUpperCase() === uid).slice(0, 30)
        : [],
      growthMissions: rec ? buildGrowthMissionsStatus(rec) : [],
      familyMissions: rec ? buildFamilyMissionsStatus(rec) : [],
    });
  });

  // =========================================================================
  // 2. SHOP & BACKPACK
  // =========================================================================
  app.post("/api/ecosystem/shop/buy", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const itemId = String(req.body?.itemId || "").trim();
    if (!uid || !itemId) {
      return res.status(400).json({ success: false, error: "User ID और Item ID आवश्यक हैं।" });
    }
    if (!canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized request." });
    }

    const item = ECOSYSTEM_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) {
      return res.status(404).json({ success: false, error: "शॉप आइटम नहीं मिला।" });
    }

    const rec = hooks.ensurePlayerProgress(uid);
    if ((rec.coins || 0) < item.price) {
      return res.status(400).json({
        success: false,
        error: `पर्याप्त IOIS Coins नहीं हैं! (${item.price.toLocaleString()} IOIS Coins आवश्यक, उपलब्ध: ${(rec.coins || 0).toLocaleString()})`,
      });
    }
    hooks.awardPlayerProgress(uid, {
      coinsDelta: -item.price + (item.rewardCoins || 0),
      xpDelta: 0,
      allowRewardCredit: Boolean(item.rewardCoins),
    });

    const owned = new Set(rec.ownedItems || []);
    if (!item.rewardCoins) {
      owned.add(item.id);
      rec.ownedItems = Array.from(owned);
    }

    // Auto-equip slot if user doesn't have one equipped yet
    if (item.equipSlot === "frame" && !rec.equippedFrameId) rec.equippedFrameId = item.id;
    if (item.equipSlot === "bubble" && !rec.equippedBubbleId) rec.equippedBubbleId = item.id;
    if (item.equipSlot === "mount" && !rec.equippedMountId) rec.equippedMountId = item.id;
    if (item.equipSlot === "room_bg" && !rec.equippedRoomBgId) rec.equippedRoomBgId = item.id;
    if (item.equipSlot === "entrance" && !rec.equippedEntranceId) rec.equippedEntranceId = item.id;
    if (item.equipSlot === "seat_fx" && !rec.equippedSeatFxId) rec.equippedSeatFxId = item.id;
    if (item.equipSlot === "profile_fx" && !rec.equippedProfileFxId) rec.equippedProfileFxId = item.id;
    if (item.equipSlot === "moments_card" && !rec.equippedMomentsCardId) rec.equippedMomentsCardId = item.id;
    if (item.equipSlot === "ring" && !rec.equippedRingId) rec.equippedRingId = item.id;

    rec.badgePoints = getBadgePointsForUser(rec);
    const finalRes = hooks.awardPlayerProgress(uid, {});

    return res.json({
      success: true,
      item,
      progress: finalRes.progress,
      message: item.rewardCoins
        ? `🎉 ${item.name} रिडीम हुआ (+${item.rewardCoins} IOIS Coins)!`
        : `✅ ${item.name} आपके Backpack में जुड़ गया!`,
    });
  });

  app.post("/api/ecosystem/shop/equip", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const itemId = req.body?.itemId ? String(req.body.itemId).trim() : "";
    const slot = String(req.body?.slot || "").trim();
    if (!uid || !slot) {
      return res.status(400).json({ success: false, error: "Invalid equip request." });
    }
    if (!canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized request." });
    }

    const rec = hooks.ensurePlayerProgress(uid);
    const owned = new Set(rec.ownedItems || []);
    if (itemId && !owned.has(itemId)) {
      return res.status(400).json({ success: false, error: "यह आइटम अभी आपके Backpack में नहीं है।" });
    }

    if (slot === "frame") rec.equippedFrameId = itemId || undefined;
    else if (slot === "bubble") rec.equippedBubbleId = itemId || undefined;
    else if (slot === "mount") rec.equippedMountId = itemId || undefined;
    else if (slot === "room_bg") rec.equippedRoomBgId = itemId || undefined;
    else if (slot === "entrance") rec.equippedEntranceId = itemId || undefined;
    else if (slot === "seat_fx") rec.equippedSeatFxId = itemId || undefined;
    else if (slot === "profile_fx") rec.equippedProfileFxId = itemId || undefined;
    else if (slot === "moments_card") rec.equippedMomentsCardId = itemId || undefined;
    else if (slot === "ring") rec.equippedRingId = itemId || undefined;

    const finalRes = hooks.awardPlayerProgress(uid, {});
    return res.json({ success: true, progress: finalRes.progress });
  });

  // =========================================================================
  // 3. VIP CENTER (VIP 1-11)
  // =========================================================================
  app.post("/api/ecosystem/vip/activate", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const targetUid = String(req.body?.targetUserId || uid).trim().toUpperCase();
    const vipLevel = Number(req.body?.vipLevel || 1);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized request." });
    }
    const tier = VIP_TIERS.find((t) => t.level === vipLevel);
    if (!tier) {
      return res.status(400).json({ success: false, error: "अमान्य VIP स्तर।" });
    }
    const payer = hooks.ensurePlayerProgress(uid);
    if ((payer.coins || 0) < tier.priceCoins) {
      return res.status(400).json({
        success: false,
        error: `VIP ${tier.level} सक्रिय करने के लिए ${tier.priceCoins.toLocaleString()} IOIS Coins चाहिए (उपलब्ध: ${(payer.coins || 0).toLocaleString()})।`,
      });
    }
    hooks.awardPlayerProgress(uid, { coinsDelta: -tier.priceCoins, xpDelta: 0 });
    const recipient = hooks.ensurePlayerProgress(targetUid);
    recipient.vipLevel = Math.max(recipient.vipLevel || 0, tier.level);
    recipient.vipExpiry = new Date(Date.now() + tier.monthlyDays * 86400000).toISOString();
    recipient.ownedTitles = getEligibleTitlesForUser(recipient);
    const ownedItems = new Set(recipient.ownedItems || []);
    ownedItems.add("sc-royal-crown-vip");
    recipient.ownedItems = Array.from(ownedItems);
    if (tier.level >= 8 && !recipient.activeTitle) {
      recipient.activeTitle = "VIP 8 Exclusive";
    }
    const finalRecipient = hooks.awardPlayerProgress(targetUid, {
      badge: "vip_member",
      xpDelta: 0,
    });
    const finalPayer = hooks.ensurePlayerProgress(uid);

    return res.json({
      success: true,
      tier,
      unlockedFrame: {
        frameId: "sc-royal-crown-vip",
        name: "Royal Crown VIP",
        durationDays: tier.monthlyDays,
        source: "vip_event",
      },
      progress: uid === targetUid ? finalRecipient.progress : finalPayer,
      recipientProgress: finalRecipient.progress,
      message:
        uid === targetUid
          ? `${tier.name} activated! Royal Crown VIP frame unlocked for ${tier.monthlyDays} days.`
          : `Sent ${tier.name} gift to ${recipient.fullName}!`,
    });
  });

  app.post("/api/ecosystem/vip/daily-claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    if (!rec.vipLevel || rec.vipLevel < 1) {
      return res.status(400).json({ success: false, error: "Activate VIP 1–11 first!" });
    }
    const today = getTodayIST();
    if (rec.lastVipDailyClaimDate === today) {
      return res.status(409).json({ success: false, error: "Today's VIP daily Gold has already been claimed." });
    }
    const tier = VIP_TIERS.find((t) => t.level === rec.vipLevel) || VIP_TIERS[0];
    rec.lastVipDailyClaimDate = today;
    rec.vipDailyDaysClaimed = (rec.vipDailyDaysClaimed || 0) + 1;
    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: tier.dailyBonusCoins,
      xpDelta: 0,
      allowRewardCredit: true,
    });
    return res.json({
      success: true,
      bonusCoins: tier.dailyBonusCoins,
      progress: updated.progress,
    });
  });

  // =========================================================================
  // 4. TITLES, GUARD PROTECT, GIFT WALL & SEND GIFT
  // =========================================================================
  app.post("/api/ecosystem/titles/equip", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const titleId = req.body?.titleId ? String(req.body.titleId) : "";
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const eligible = getEligibleTitlesForUser(rec);
    rec.ownedTitles = eligible;
    if (!titleId) {
      rec.activeTitle = "";
    } else {
      const meta = TITLES_CATALOG.find((t) => t.id === titleId);
      if (!meta || !eligible.includes(titleId)) {
        return res.status(400).json({ success: false, error: "यह Title अभी अनलॉक नहीं हुआ है।" });
      }
      rec.activeTitle = meta.label;
    }
    const updated = hooks.awardPlayerProgress(uid, {});
    return res.json({ success: true, progress: updated.progress });
  });

  app.post("/api/ecosystem/guards/protect", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const targetUserId = String(req.body?.targetUserId || "").trim().toUpperCase();
    const coins = Math.max(50, Math.min(5000, Number(req.body?.coins || 100)));
    if (!uid || !targetUserId || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "अमान्य अनुरोध।" });
    }
    const sender = hooks.ensurePlayerProgress(uid);
    if ((sender.coins || 0) < coins) {
      return res.status(400).json({ success: false, error: `कम से कम ${coins} IOIS Coins चाहिए।` });
    }
    const target = hooks.ensurePlayerProgress(targetUserId);
    hooks.awardPlayerProgress(uid, { coinsDelta: -coins, xpDelta: 0, giftSent: true, badge: "royal_guardian" });
    hooks.awardPlayerProgress(targetUserId, { charmsDelta: Math.round(coins / 2), xpDelta: 0 });

    target.guardUserId = sender.userId;
    target.guardName = sender.fullName;
    target.guardPhotoUrl = sender.photoUrl;

    const existing = store.guardProtections.find(
      (g) => g.targetUserId.toUpperCase() === targetUserId && g.guardUserId.toUpperCase() === uid
    );
    if (existing) {
      existing.guardCoins += coins;
      existing.updatedAt = new Date().toISOString();
    } else {
      store.guardProtections.push({
        targetUserId: target.userId,
        targetName: target.fullName,
        targetPhotoUrl: target.photoUrl,
        guardUserId: sender.userId,
        guardName: sender.fullName,
        guardPhotoUrl: sender.photoUrl,
        guardCoins: coins,
        updatedAt: new Date().toISOString(),
      });
    }
    saveStore();
    const freshSender = hooks.awardPlayerProgress(uid, {}).progress;
    return res.json({
      success: true,
      progress: freshSender,
      guardRankings: [...store.guardProtections].sort((a, b) => b.guardCoins - a.guardCoins),
      message: `🛡️ आप अब ${target.fullName} के Guard Board में शामिल हो गए हैं!`,
    });
  });

  app.post("/api/ecosystem/gifts/send", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const targetUserId = String(req.body?.targetUserId || "").trim().toUpperCase();
    const giftId = String(req.body?.giftId || "rose").trim();
    const count = Math.max(1, Math.min(99, Number(req.body?.count || 1)));
    const anonymous = Boolean(req.body?.anonymous);
    const roomId = req.body?.roomId ? String(req.body.roomId) : "";

    if (!uid || !targetUserId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized request." });
    }
    const gift = GIFT_WALL_CATALOG.find((g) => g.id === giftId);
    if (!gift) {
      return res.status(400).json({ success: false, error: "अमान्य गिफ्ट चुना गया।" });
    }
    const sender = hooks.ensurePlayerProgress(uid);
    if (gift.vipRequired && (sender.vipLevel || 0) < gift.vipRequired) {
      return res.status(403).json({
        success: false,
        error: `यह गिफ्ट VIP ${gift.vipRequired} या उससे ऊपर के सदस्यों के लिए है!`,
      });
    }

    const totalCost = gift.costCoins * count;
    if ((sender.coins || 0) < totalCost) {
      return res.status(400).json({
        success: false,
        error: `कुल ${totalCost} IOIS Coins आवश्यक हैं (आपका बैलेंस: ${sender.coins || 0})`,
      });
    }

    const isSelfGift = uid === targetUserId;
    const receiver = hooks.ensurePlayerProgress(targetUserId);
    const charmsGain = Math.max(count, Math.round(totalCost * 0.45));
    const receiverCoinsBonus = isSelfGift ? 0 : Math.max(1, Math.round(totalCost * 0.15));

    const senderAfter = hooks.awardPlayerProgress(uid, {
      coinsDelta: -totalCost,
      xpDelta: 0,
      charmsDelta: isSelfGift ? charmsGain : Math.max(1, Math.round(totalCost * 0.1)),
      giftSent: true,
    });

    const sentRec = {
      id: `gs_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      giftId: gift.id,
      giftLabel: `${gift.label}${count > 1 ? ` x${count}` : ""}`,
      giftIcon: gift.icon,
      toUserId: receiver.userId,
      toName: receiver.fullName,
      costCoins: totalCost,
      charmsAwarded: charmsGain,
      sentAt: new Date().toISOString(),
    };
    senderAfter.progress.giftsSent = [sentRec, ...(sender.giftsSent || [])].slice(0, 60);

    // Update receiver gift wall & stars
    const wall = receiver.giftWallProgress || {};
    const prevSlot = wall[gift.id] || { count: 0, stars: 0 };
    const nextCount = prevSlot.count + count;
    const nextStars = computeGiftStars(nextCount);
    wall[gift.id] = { count: nextCount, stars: nextStars };
    receiver.giftWallProgress = wall;
    const totalStars = Object.values(wall).reduce((s, v) => s + (v.stars || 0), 0);
    receiver.giftWallStars = totalStars;

    const rcvGiftRec = {
      id: `gr_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      giftId: gift.id,
      giftLabel: `${gift.label}${count > 1 ? ` x${count}` : ""}`,
      giftIcon: gift.icon,
      fromUserId: anonymous ? "ANON" : sender.userId,
      fromName: anonymous ? "Mystery Admirer" : sender.fullName,
      costCoins: totalCost,
      charmsDelta: charmsGain,
      sentAt: new Date().toISOString(),
    };
    receiver.giftsReceived = [rcvGiftRec, ...(receiver.giftsReceived || [])].slice(0, 80);

    if (isSelfGift) {
      hooks.awardPlayerProgress(uid, {
        badge: totalStars >= 30 ? "gift_wall_collector" : undefined,
      });
    } else {
      hooks.awardPlayerProgress(targetUserId, {
        charmsDelta: charmsGain,
        coinsDelta: receiverCoinsBonus,
        xpDelta: 0,
        allowRewardCredit: receiverCoinsBonus > 0,
        badge: totalStars >= 30 ? "gift_wall_collector" : undefined,
      });
    }

    // Update room contributions, PK, & Bidding if inside a room
    if (roomId) {
      const ext = ensureRoomExt(roomId);
      ext.roomExp += Math.round(totalCost / 2);
      ext.roomLevel = Math.min(10, 1 + Math.floor(ext.roomExp / 1000));

      let contrib = ext.contributions.find((c) => c.userId.toUpperCase() === uid);
      if (!contrib) {
        contrib = {
          userId: sender.userId,
          fullName: anonymous ? "Mystery Fan" : sender.fullName,
          photoUrl: anonymous ? undefined : sender.photoUrl,
          level: sender.level,
          dailyCoins: 0,
          weeklyCoins: 0,
          totalCoins: 0,
          role: "member",
        };
        ext.contributions.push(contrib);
      }
      contrib.dailyCoins += totalCost;
      contrib.weeklyCoins += totalCost;
      contrib.totalCoins += totalCost;

      if (ext.pkSession && ext.pkSession.status === "active") {
        const p = ext.pkSession.participants.find((m) => m.userId.toUpperCase() === targetUserId);
        if (p) {
          p.giftScore += totalCost;
          if (p.team === "A") ext.pkSession.teamAScore += totalCost;
          else ext.pkSession.teamBScore += totalCost;
        } else {
          ext.pkSession.teamAScore += totalCost;
        }
      }

      if (ext.bidding.mode === "relationship_advancement" || ext.bidding.podiumBidders.length > 0) {
        ext.bidding.intimacyPoints += totalCost * 2;
      }

      hooks.broadcastRoomNotice?.(
        roomId,
        isSelfGift
          ? `${sender.fullName} ने खुद को ${gift.icon} ${gift.label} x${count} Self-Gift भेजा! (+${charmsGain} ✨ Charm)`
          : `${anonymous ? "🎭 Mystery Admirer" : sender.fullName} ने ${receiver.fullName} को ${gift.icon} ${gift.label} x${count} भेजा! (+${charmsGain} ✨)`,
        "gift"
      );
      saveStore();
    }

    const latestSender = hooks.awardPlayerProgress(uid, {}).progress;
    return res.json({
      success: true,
      progress: latestSender,
      receiverName: receiver.fullName,
      charmsAwarded: charmsGain,
      totalCost,
      isSelfGift,
    });
  });

  // =========================================================================
  // 5. GROWTH, FAMILY & DAILY ACTIVENESS CHESTS (10/40/70/100)
  // =========================================================================
  app.post("/api/ecosystem/missions/growth-claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const missionId = String(req.body?.missionId || "").trim();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const statuses = buildGrowthMissionsStatus(rec);
    const target = statuses.find((s) => s.id === missionId);
    if (!target) return res.status(404).json({ success: false, error: "मिशन नहीं मिला।" });
    if (target.claimed) return res.status(409).json({ success: false, error: "पहले ही क्लेम किया जा चुका है।" });
    if (!target.completed) return res.status(400).json({ success: false, error: "यह माइलस्टोन अभी पूरा नहीं हुआ है।" });

    rec.growthClaimedIds = [...(rec.growthClaimedIds || []), missionId];
    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: target.rewardCoins,
      xpDelta: target.rewardXp,
      allowRewardCredit: true,
    });
    return res.json({
      success: true,
      progress: updated.progress,
      growthMissions: buildGrowthMissionsStatus(updated.progress),
      rewardCoins: target.rewardCoins,
    });
  });

  app.post("/api/ecosystem/missions/family-claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const missionId = String(req.body?.missionId || "").trim();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    if (!rec.familyId) {
      return res.status(400).json({ success: false, error: "पहले किसी Family से जुड़ें!" });
    }
    const statuses = buildFamilyMissionsStatus(rec);
    const target = statuses.find((s) => s.id === missionId);
    if (!target) return res.status(404).json({ success: false, error: "Family mission not found." });
    if (target.claimed) return res.status(409).json({ success: false, error: "Already claimed." });
    if (!target.completed) return res.status(400).json({ success: false, error: "पहले यह Family टास्क पूरा करें।" });

    rec.familyMissionsClaimedIds = [...(rec.familyMissionsClaimedIds || []), missionId];
    rec.dailyActiveness = Math.min(100, (rec.dailyActiveness || 0) + target.rewardActiveness);

    const fam = store.families.find((f) => f.id === rec.familyId);
    if (fam) {
      fam.todayActiveness = Math.min(100, (fam.todayActiveness || 0) + target.rewardActiveness);
      fam.activeness += target.rewardActiveness;
      fam.weeklyActiveness += target.rewardActiveness;
      fam.fundCoins += target.rewardFund;
      const mem = fam.members.find((m) => m.userId.toUpperCase() === uid);
      if (mem) mem.contribution += target.rewardFamilyCoins;
      saveStore();
    }

    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: target.rewardFamilyCoins,
      xpDelta: 0,
      allowRewardCredit: true,
    });
    return res.json({
      success: true,
      progress: updated.progress,
      familyMissions: buildFamilyMissionsStatus(updated.progress),
      families: store.families,
    });
  });

  app.post("/api/ecosystem/missions/activeness-claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const threshold = Number(req.body?.threshold || 0);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const chestMap: Record<number, { coins: number; xp: number }> = {
      10: { coins: 5, xp: 5 },
      40: { coins: 10, xp: 10 },
      70: { coins: 15, xp: 15 },
      100: { coins: 20, xp: 20 },
    };
    const reward = chestMap[threshold];
    if (!reward) return res.status(400).json({ success: false, error: "Invalid chest tier." });

    const rec = hooks.ensurePlayerProgress(uid);
    const derivedActiveness = Math.min(100, rec.dailyActiveness || 0);

    if (derivedActiveness < threshold) {
      return res.status(400).json({
        success: false,
        error: `Available after reaching a daily activeness of ${threshold} (current: ${derivedActiveness}).`,
      });
    }
    const claimed = new Set(rec.claimedActivenessChests || []);
    if (claimed.has(threshold)) {
      return res.status(409).json({ success: false, error: "This chest has already been claimed." });
    }
    claimed.add(threshold);
    rec.claimedActivenessChests = Array.from(claimed);
    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: reward.coins,
      xpDelta: reward.xp,
      allowRewardCredit: true,
      badge: threshold === 100 ? "daily_mission_champ" : undefined,
    });
    return res.json({
      success: true,
      progress: updated.progress,
      rewardCoins: reward.coins,
    });
  });

  // =========================================================================
  // 6. FAMILY SYSTEM & FAMILY GACHA
  // =========================================================================
  app.post("/api/ecosystem/families/create", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const name = String(req.body?.name || "").trim();
    const tagline = String(req.body?.tagline || "Play, Sing & Rise Together!").trim();
    const emblem = String(req.body?.emblem || "🏰").trim();
    const introduction = String(req.body?.introduction || "Welcome to our IOIS Family!").trim();

    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    if (name.length < 3 || name.length > 28) {
      return res.status(400).json({ success: false, error: "Family का नाम 3 से 28 अक्षरों के बीच रखें।" });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    if (rec.familyId) {
      return res.status(400).json({ success: false, error: "आप पहले से एक Family के सदस्य हैं।" });
    }
    const CREATE_COST = 200;
    if ((rec.coins || 0) < CREATE_COST) {
      return res.status(400).json({ success: false, error: "नई Family बनाने के लिए 200 IOIS Coins चाहिए।" });
    }
    hooks.awardPlayerProgress(uid, { coinsDelta: -CREATE_COST, xpDelta: 50, badge: "family_patriarch" });

    const newFam: FamilyRecord = {
      id: `FAM_${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      name,
      emblem,
      tagline,
      introduction,
      minLevelReq: 1,
      coverGradient: "from-violet-600 via-fuchsia-600 to-amber-500",
      leaderUserId: rec.userId,
      leaderName: rec.fullName,
      level: 1,
      activeness: 100,
      weeklyActiveness: 100,
      fundCoins: 500,
      todayActiveness: 20,
      claimedChests: [],
      members: [
        {
          userId: rec.userId,
          fullName: rec.fullName,
          photoUrl: rec.photoUrl,
          level: rec.level || 1,
          role: "leader",
          contribution: 100,
          joinedAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };
    store.families.unshift(newFam);
    rec.familyId = newFam.id;
    rec.familyRole = "leader";
    const updated = hooks.awardPlayerProgress(uid, { coinsDelta: 100 });
    saveStore();
    return res.json({
      success: true,
      family: newFam,
      families: store.families,
      progress: updated.progress,
    });
  });

  app.post("/api/ecosystem/families/join", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const familyId = String(req.body?.familyId || "").trim();
    if (!uid || !familyId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const fam = store.families.find((f) => f.id === familyId);
    if (!fam) return res.status(404).json({ success: false, error: "Family नहीं मिली।" });

    const rec = hooks.ensurePlayerProgress(uid);
    if (rec.familyId && rec.familyId !== fam.id) {
      // Remove from previous family first
      const prevFam = store.families.find((f) => f.id === rec.familyId);
      if (prevFam) {
        prevFam.members = prevFam.members.filter((m) => m.userId.toUpperCase() !== uid);
      }
    }
    if (!fam.members.some((m) => m.userId.toUpperCase() === uid)) {
      fam.members.push({
        userId: rec.userId,
        fullName: rec.fullName,
        photoUrl: rec.photoUrl,
        level: rec.level || 1,
        role: "member",
        contribution: 20,
        joinedAt: new Date().toISOString(),
      });
      fam.activeness += 20;
      fam.weeklyActiveness += 20;
    }
    rec.familyId = fam.id;
    rec.familyRole = fam.leaderUserId.toUpperCase() === uid ? "leader" : "member";
    const updated = hooks.awardPlayerProgress(uid, { coinsDelta: 50, xpDelta: 20 });
    saveStore();
    return res.json({
      success: true,
      family: fam,
      families: store.families,
      progress: updated.progress,
    });
  });

  app.post("/api/ecosystem/families/leave", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    if (rec.familyId) {
      const fam = store.families.find((f) => f.id === rec.familyId);
      if (fam) {
        fam.members = fam.members.filter((m) => m.userId.toUpperCase() !== uid);
      }
    }
    rec.familyId = undefined;
    rec.familyRole = undefined;
    const updated = hooks.awardPlayerProgress(uid, {});
    saveStore();
    return res.json({ success: true, families: store.families, progress: updated.progress });
  });

  app.post("/api/ecosystem/families/chest-claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const threshold = Number(req.body?.threshold || 20);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const fam = store.families.find((f) => f.id === rec.familyId);
    if (!fam) return res.status(400).json({ success: false, error: "Join a Family first to unlock chests." });
    if ((fam.todayActiveness || 0) < threshold) {
      return res.status(400).json({ success: false, error: `Need ${threshold} Family Activeness to unlock this chest.` });
    }
    if (fam.claimedChests.includes(threshold)) {
      return res.status(400).json({ success: false, error: `Chest ${threshold} has already been claimed today.` });
    }

    const bonusIoisCoins = threshold === 100 ? 120 : threshold === 60 ? 70 : 35;
    fam.claimedChests.push(threshold);

    // Advanced Chest (60 / 100) grants the real Fire frame for 3 or 7 days!
    const unlockedFrames: Array<{ frameId: string; name: string; durationDays: number; source: "chest" }> = [];
    if (threshold >= 60) {
      unlockedFrames.push({
        frameId: "sc-fire",
        name: "Fire",
        durationDays: threshold >= 100 ? 7 : 3,
        source: "chest",
      });
      const rec = hooks.ensurePlayerProgress(uid);
      const owned = new Set(rec.ownedItems || []);
      owned.add("sc-fire");
      rec.ownedItems = Array.from(owned);
    }

    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: bonusIoisCoins,
      xpDelta: 0,
      allowRewardCredit: true,
    });
    saveStore();
    return res.json({
      success: true,
      bonusFamilyCoins: 0,
      bonusIoisCoins,
      unlockedFrames,
      family: fam,
      families: store.families,
      progress: updated.progress,
    });
  });

  app.post("/api/ecosystem/families/gacha", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const rolls = req.body?.count === 10 ? 10 : 1;
    const mode: "advanced" | "super" = req.body?.mode === "super" ? "super" : "advanced";
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const costPerRoll = mode === "super" ? 40 : 25; // Strict IOIS Gold coin cost
    const totalCost = rolls === 10 ? costPerRoll * 9 : costPerRoll; // 10% off on x10
    if ((rec.coins || 0) < totalCost) {
      return res.status(400).json({
        success: false,
        error: `Need ${totalCost} Gold Coins to roll ${mode === "super" ? "Super" : "Advanced"} Gacha (you have ${(rec.coins || 0).toLocaleString()}).`,
      });
    }
    hooks.awardPlayerProgress(uid, { coinsDelta: -totalCost, xpDelta: 0 });

    const advancedPool: FamilyGachaResult[] = [
      { id: "g_coins_20", label: "20 Gold", icon: "🪙", type: "coins", amount: 20, rarity: "B" },
      { id: "g_coins_40", label: "40 Gold", icon: "✨", type: "coins", amount: 40, rarity: "A" },
      { id: "g_coins_65", label: "65 Gold", icon: "💰", type: "coins", amount: 65, rarity: "A+" },
      { id: "g_coins_180", label: "180 Jackpot", icon: "💎", type: "coins", amount: 180, rarity: "S+" },
      { id: "g_gift_bubble", label: "Bubble Tea", icon: "🧋", type: "coins", amount: 30, rarity: "A" },
      { id: "g_gift_wish", label: "Wish Bottle", icon: "🫙", type: "coins", amount: 35, rarity: "A" },
      { id: "g_bubble_sakura", label: "Sakura Bubble", icon: "🫧", type: "item", itemId: "rbubble_sakura_room", rarity: "A+" },
      { id: "g_frame_fwh_1", label: "Fire-Water Harmony (1d)", icon: "🔥", type: "frame", frameId: "sc-fire-water-harmony", durationDays: 1, rarity: "S" },
      { id: "g_frame_fwh_3", label: "Fire-Water Harmony (3d)", icon: "🔥", type: "frame", frameId: "sc-fire-water-harmony", durationDays: 3, rarity: "S" },
      { id: "g_frame_courage_7", label: "Symbol Of Courage (7d)", icon: "🛡️", type: "frame", frameId: "sc-symbol-of-courage", durationDays: 7, rarity: "S+" },
    ];

    const superPool: FamilyGachaResult[] = [
      { id: "s_coins_40", label: "40 Gold", icon: "✨", type: "coins", amount: 40, rarity: "A" },
      { id: "s_coins_88", label: "88 Gold", icon: "💰", type: "coins", amount: 88, rarity: "A+" },
      { id: "s_coins_180", label: "180 Jackpot", icon: "💎", type: "coins", amount: 180, rarity: "S+" },
      { id: "s_gift_fireworks", label: "Fireworks", icon: "🎆", type: "coins", amount: 55, rarity: "A+" },
      { id: "s_frame_fwh_7", label: "Fire-Water Harmony (7d)", icon: "🔥", type: "frame", frameId: "sc-fire-water-harmony", durationDays: 7, rarity: "S" },
      { id: "s_frame_courage_7", label: "Symbol Of Courage (7d)", icon: "🛡️", type: "frame", frameId: "sc-symbol-of-courage", durationDays: 7, rarity: "S" },
      { id: "s_frame_wof_1", label: "Wheel of Fortune (1d)", icon: "❄️", type: "frame", frameId: "sc-wheel-of-fortune", durationDays: 1, rarity: "S" },
      { id: "s_frame_wof_3", label: "Wheel of Fortune (3d)", icon: "❄️", type: "frame", frameId: "sc-wheel-of-fortune", durationDays: 3, rarity: "S+" },
      { id: "s_frame_wof_7", label: "Wheel of Fortune (7d)", icon: "❄️", type: "frame", frameId: "sc-wheel-of-fortune", durationDays: 7, rarity: "SSR" },
      { id: "s_frame_fire_7", label: "Fire Frame (7d)", icon: "🔥", type: "frame", frameId: "sc-fire", durationDays: 7, rarity: "S" },
    ];

    const pool = mode === "super" ? superPool : advancedPool;
    const results: FamilyGachaResult[] = [];
    const unlockedFramesMap = new Map<string, { frameId: string; name: string; durationDays: number; source: "gacha" }>();
    let coinsWon = 0;
    const owned = new Set(rec.ownedItems || []);

    for (let i = 0; i < rolls; i++) {
      const r = pool[crypto.randomInt(0, pool.length)];
      results.push(r);
      if ((r.type === "coins" || r.type === "family_coins") && r.amount) coinsWon += r.amount;
      if (r.type === "item" && r.itemId) owned.add(r.itemId);
      if (r.type === "frame" && r.frameId) {
        const dur = r.durationDays || 3;
        owned.add(r.frameId);
        owned.add(`frame_${r.frameId}`);
        const prev = unlockedFramesMap.get(r.frameId);
        if (!prev || dur > prev.durationDays) {
          unlockedFramesMap.set(r.frameId, {
            frameId: r.frameId,
            name: r.label.replace(/\s*\(\d+d\)\s*$/, ""),
            durationDays: dur,
            source: "gacha",
          });
        }
      }
    }

    rec.ownedItems = Array.from(owned);
    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: coinsWon,
      xpDelta: 0,
      allowRewardCredit: true,
    });
    saveStore();

    return res.json({
      success: true,
      mode,
      results,
      unlockedFrames: Array.from(unlockedFramesMap.values()),
      coinsWon,
      familyCoinsWon: 0,
      progress: updated.progress,
    });
  });

  // =========================================================================
  // 7. MYSTERIOUS CHURCH & MY HOME (COUPLE SPACE)
  // =========================================================================
  app.post("/api/ecosystem/church/propose", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const targetUserId = String(req.body?.targetUserId || "").trim().toUpperCase();
    const ringId = String(req.body?.ringId || "ring_flower").trim();
    const message = String(req.body?.message || "Will you marry me on IOIS GAMING INDIA?").trim();

    if (!uid || !targetUserId || uid === targetUserId || !canActForUser(req, uid)) {
      return res.status(400).json({ success: false, error: "कृपया किसी वैध खिलाड़ी को चुनें।" });
    }
    const sender = hooks.ensurePlayerProgress(uid);
    if (sender.coupleSpace) {
      return res.status(400).json({ success: false, error: "आप पहले से विवाहित हैं (पहले Divorce चुनें)।" });
    }
    const owned = new Set(sender.ownedItems || []);
    const ringMeta = ECOSYSTEM_SHOP_ITEMS.find((i) => i.id === ringId);
    if (!ringMeta) {
      return res.status(400).json({ success: false, error: "अमान्य अंगूठी चुनी गई।" });
    }
    // If user doesn't own the ring yet, buy it directly if they have coins
    if (!owned.has(ringMeta.id)) {
      if ((sender.coins || 0) < ringMeta.price) {
        return res.status(400).json({
          success: false,
          error: `प्रपोज़ करने के लिए ${ringMeta.name} (${ringMeta.price} IOIS Coins) खरीदना होगा।`,
        });
      }
      hooks.awardPlayerProgress(uid, { coinsDelta: -ringMeta.price });
      owned.add(ringMeta.id);
      sender.ownedItems = Array.from(owned);
    }

    const target = hooks.ensurePlayerProgress(targetUserId);
    const proposal: ChurchProposal = {
      id: `PROP_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      fromUserId: sender.userId,
      fromName: sender.fullName,
      fromPhotoUrl: sender.photoUrl,
      toUserId: target.userId,
      toName: target.fullName,
      toPhotoUrl: target.photoUrl,
      ringId: ringMeta.id,
      ringName: ringMeta.name,
      ringIcon: ringMeta.icon,
      message,
      status: target.isCompanion ? "accepted" : "pending",
      createdAt: new Date().toISOString(),
    };
    store.proposals.unshift(proposal);

    let wedding: WeddingCeremonyRecord | null = null;
    if (target.isCompanion) {
      // Companions immediately celebrate the wedding!
      const nowIso = new Date().toISOString();
      const basePop = ringMeta.price * 2;
      wedding = {
        id: `WED_${Date.now()}`,
        partnerAId: sender.userId,
        partnerAName: sender.fullName,
        partnerAPhotoUrl: sender.photoUrl,
        partnerBId: target.userId,
        partnerBName: target.fullName,
        partnerBPhotoUrl: target.photoUrl,
        ringId: ringMeta.id,
        ringName: ringMeta.name,
        ringIcon: ringMeta.icon,
        themeTitle: `${sender.fullName} & ${target.fullName} IOIS Wedding`,
        popularity: basePop,
        blessingCount: 1,
        scheduledFor: getTodayIST(),
        createdAt: nowIso,
      };
      store.weddings.unshift(wedding);
      sender.partnerName = target.fullName;
      sender.partnerId = target.userId;
      sender.partnerDays = 1;
      sender.coupleSpace = {
        partnerUserId: target.userId,
        partnerName: target.fullName,
        partnerPhotoUrl: target.photoUrl,
        ringId: ringMeta.id,
        ringName: ringMeta.name,
        ringIcon: ringMeta.icon,
        marriedAt: nowIso,
        lovePoints: 100,
        blessingPoints: basePop,
        weddingPopularity: basePop,
        recentGifts: [],
      };
      hooks.awardPlayerProgress(uid, { badge: "sacred_wedding_star", xpDelta: 0, charmsDelta: 50 });
    }

    saveStore();
    const fresh = hooks.awardPlayerProgress(uid, {}).progress;
    return res.json({
      success: true,
      proposal,
      wedding,
      weddings: store.weddings,
      progress: fresh,
      message: target.isCompanion
        ? `💒 बधाई हो! ${target.fullName} ने आपका प्रस्ताव स्वीकार कर लिया और आपकी शादी हो गई!`
        : `💌 ${target.fullName} को शादी का प्रस्ताव भेजा गया!`,
    });
  });

  app.post("/api/ecosystem/church/respond", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const proposalId = String(req.body?.proposalId || "").trim();
    const accept = Boolean(req.body?.accept);
    if (!uid || !proposalId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const prop = store.proposals.find((p) => p.id === proposalId);
    if (!prop || prop.toUserId.toUpperCase() !== uid) {
      return res.status(404).json({ success: false, error: "प्रस्ताव नहीं मिला।" });
    }
    prop.status = accept ? "accepted" : "declined";
    if (accept) {
      const nowIso = new Date().toISOString();
      const a = hooks.ensurePlayerProgress(prop.fromUserId);
      const b = hooks.ensurePlayerProgress(prop.toUserId);
      const wedding: WeddingCeremonyRecord = {
        id: `WED_${Date.now()}`,
        partnerAId: a.userId,
        partnerAName: a.fullName,
        partnerAPhotoUrl: a.photoUrl,
        partnerBId: b.userId,
        partnerBName: b.fullName,
        partnerBPhotoUrl: b.photoUrl,
        ringId: prop.ringId,
        ringName: prop.ringName,
        ringIcon: prop.ringIcon,
        themeTitle: `${a.fullName} & ${b.fullName} Sacred Wedding`,
        popularity: 1200,
        blessingCount: 1,
        scheduledFor: getTodayIST(),
        createdAt: nowIso,
      };
      store.weddings.unshift(wedding);
      a.coupleSpace = {
        partnerUserId: b.userId,
        partnerName: b.fullName,
        partnerPhotoUrl: b.photoUrl,
        ringId: prop.ringId,
        ringName: prop.ringName,
        ringIcon: prop.ringIcon,
        marriedAt: nowIso,
        lovePoints: 100,
        blessingPoints: 1200,
        weddingPopularity: 1200,
        recentGifts: [],
      };
      b.coupleSpace = {
        partnerUserId: a.userId,
        partnerName: a.fullName,
        partnerPhotoUrl: a.photoUrl,
        ringId: prop.ringId,
        ringName: prop.ringName,
        ringIcon: prop.ringIcon,
        marriedAt: nowIso,
        lovePoints: 100,
        blessingPoints: 1200,
        weddingPopularity: 1200,
        recentGifts: [],
      };
      a.partnerName = b.fullName;
      a.partnerId = b.userId;
      b.partnerName = a.fullName;
      b.partnerId = a.userId;
      hooks.awardPlayerProgress(a.userId, { badge: "sacred_wedding_star", xpDelta: 0 });
      hooks.awardPlayerProgress(b.userId, { badge: "sacred_wedding_star", xpDelta: 0 });
    }
    saveStore();
    return res.json({
      success: true,
      proposals: store.proposals.filter(
        (p) => p.fromUserId.toUpperCase() === uid || p.toUserId.toUpperCase() === uid
      ),
      weddings: store.weddings,
      progress: hooks.ensurePlayerProgress(uid),
    });
  });

  app.post("/api/ecosystem/church/bless", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const weddingId = String(req.body?.weddingId || "").trim();
    const coins = Math.max(25, Math.min(2500, Number(req.body?.coins || 50)));
    if (!uid || !weddingId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const wedding = store.weddings.find((w) => w.id === weddingId);
    if (!wedding) return res.status(404).json({ success: false, error: "Wedding not found." });
    const sender = hooks.ensurePlayerProgress(uid);
    if ((sender.coins || 0) < coins) {
      return res.status(400).json({ success: false, error: `${coins} IOIS Coins आवश्यक हैं।` });
    }

    hooks.awardPlayerProgress(uid, { coinsDelta: -coins, xpDelta: 0, giftSent: true });
    const popGain = Math.max(10, Math.round(coins / 5) * 20);
    wedding.popularity += popGain;
    wedding.blessingCount += 1;

    [wedding.partnerAId, wedding.partnerBId].forEach((pid) => {
      const p = hooks.ensurePlayerProgress(pid);
      if (p.coupleSpace) {
        p.coupleSpace.weddingPopularity += popGain;
        p.coupleSpace.blessingPoints += popGain;
        p.coupleSpace.lovePoints += Math.round(popGain / 2);
        p.coupleSpace.recentGifts = [
          {
            id: `cg_${Date.now()}`,
            fromName: sender.fullName,
            giftLabel: `Wedding Blessing (${coins} IOIS)`,
            giftIcon: "💐",
            popularity: popGain,
            sentAt: new Date().toISOString(),
          },
          ...(p.coupleSpace.recentGifts || []),
        ].slice(0, 20);
        hooks.awardPlayerProgress(pid, { charmsDelta: Math.round(coins / 2) });
      }
    });
    saveStore();
    return res.json({
      success: true,
      weddings: store.weddings,
      progress: hooks.ensurePlayerProgress(uid),
      message: `💒 आपने ${wedding.partnerAName} & ${wedding.partnerBName} को ${popGain} Wedding Popularity का आशीर्वाद दिया!`,
    });
  });

  app.post("/api/ecosystem/church/divorce", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const partnerId = rec.coupleSpace?.partnerUserId;
    rec.coupleSpace = null;
    rec.partnerName = undefined;
    rec.partnerId = undefined;
    rec.partnerDays = 0;
    if (partnerId) {
      const partner = hooks.ensurePlayerProgress(partnerId);
      partner.coupleSpace = null;
      partner.partnerName = undefined;
      partner.partnerId = undefined;
      hooks.awardPlayerProgress(partnerId, {});
    }
    const updated = hooks.awardPlayerProgress(uid, {});
    return res.json({ success: true, progress: updated.progress });
  });

  // =========================================================================
  // 8. ME ACCOUNT, INVITE, PRIVACY, PARENTAL, FEEDBACK, LYRICS
  // =========================================================================
  app.post("/api/ecosystem/invite/claim", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const tier = Number(req.body?.tier || 1);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const tierMeta = INVITE_REWARD_TIERS.find((t) => t.tier === tier);
    if (!tierMeta) return res.status(400).json({ success: false, error: "Invalid tier." });

    const rec = hooks.ensurePlayerProgress(uid);
    const claimed = new Set(rec.claimedReferralTiers || []);
    if (claimed.has(tier)) {
      return res.status(409).json({ success: false, error: "यह Invite इनाम पहले ही क्लेम हो चुका है।" });
    }

    // Count real users referred by this userId from users list + stored referralCount
    const allUsers = hooks.loadUsers();
    const realCount = allUsers.filter(
      (u) => u?.sponsorId && String(u.sponsorId).toUpperCase() === uid
    ).length;
    const effectiveCount = Math.max(realCount, rec.referralCount || 0);
    if (effectiveCount < tierMeta.requiredInvites) {
      return res.status(400).json({
        success: false,
        error: `इस टियर के लिए ${tierMeta.requiredInvites} आमंत्रण चाहिए (वर्तमान: ${effectiveCount})।`,
      });
    }
    claimed.add(tier);
    rec.claimedReferralTiers = Array.from(claimed);
    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: tierMeta.rewardCoins,
      xpDelta: 40,
    });
    return res.json({ success: true, progress: updated.progress, rewardCoins: tierMeta.rewardCoins });
  });

  app.post("/api/ecosystem/invite/redeem", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!uid || !code || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    if (code === uid) {
      return res.status(400).json({ success: false, error: "आप अपना खुद का Invite कोड रिडीम नहीं कर सकते।" });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    if (rec.redeemedInviteCode) {
      return res.status(409).json({ success: false, error: "आप पहले ही एक Invite कोड रिडीम कर चुके हैं।" });
    }
    rec.redeemedInviteCode = code;
    const inviter = hooks.ensurePlayerProgress(code);
    inviter.referralCount = (inviter.referralCount || 0) + 1;
    hooks.awardPlayerProgress(code, { coinsDelta: 50, xpDelta: 20 });
    const updated = hooks.awardPlayerProgress(uid, { coinsDelta: 80, xpDelta: 30 });
    return res.json({
      success: true,
      progress: updated.progress,
      message: "🎁 Invite कोड रिडीम हुआ! +80 IOIS Coins आपके वॉलेट में जुड़ गए!",
    });
  });

  app.post("/api/ecosystem/privacy", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const incoming = req.body?.privacy || {};
    rec.privacySettings = {
      ...DEFAULT_PRIVACY,
      ...(rec.privacySettings || {}),
      ...incoming,
      blockedUserIds: Array.isArray(incoming.blockedUserIds)
        ? incoming.blockedUserIds
        : rec.privacySettings?.blockedUserIds || [],
    };
    if (req.body?.languagePref) {
      rec.languagePref = String(req.body.languagePref);
    }
    const updated = hooks.awardPlayerProgress(uid, {});
    return res.json({ success: true, progress: updated.progress });
  });

  app.post("/api/ecosystem/parental", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const action = String(req.body?.action || "update");
    const pin = String(req.body?.pin || "").trim();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    if (action === "set_pin") {
      if (!/^\d{4}$/.test(pin)) {
        return res.status(400).json({ success: false, error: "कृपया 4-अंकों का PIN दर्ज करें।" });
      }
      pinHashMap.set(uid, hashPin(pin));
      rec.parentalControl = {
        ...(rec.parentalControl || DEFAULT_PARENTAL),
        enabled: true,
        hasPin: true,
      };
      saveStore();
      const updated = hooks.awardPlayerProgress(uid, {});
      return res.json({ success: true, progress: updated.progress, message: "🔒 Parental Control PIN सेट हो गया!" });
    }

    if (action === "verify_disable") {
      const storedHash = pinHashMap.get(uid);
      if (storedHash && storedHash !== hashPin(pin)) {
        return res.status(403).json({ success: false, error: "गलत PIN दर्ज किया गया!" });
      }
      rec.parentalControl = {
        ...(rec.parentalControl || DEFAULT_PARENTAL),
        enabled: false,
        hasPin: Boolean(storedHash),
      };
      const updated = hooks.awardPlayerProgress(uid, {});
      return res.json({ success: true, progress: updated.progress });
    }

    const toggles = req.body?.toggles || {};
    rec.parentalControl = {
      ...(rec.parentalControl || DEFAULT_PARENTAL),
      ...toggles,
      hasPin: pinHashMap.has(uid),
    };
    const updated = hooks.awardPlayerProgress(uid, {});
    return res.json({ success: true, progress: updated.progress });
  });

  app.post("/api/ecosystem/feedback", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const category = String(req.body?.category || "Suggestion") as FeedbackTicket["category"];
    const subject = String(req.body?.subject || "").trim();
    const details = String(req.body?.details || "").trim();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    if (details.length < 5) {
      return res.status(400).json({ success: false, error: "कृपया कम से कम 5 अक्षरों में विवरण लिखें।" });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const ticket: FeedbackTicket = {
      id: `TKT_${Date.now()}`,
      userId: rec.userId,
      fullName: rec.fullName,
      category,
      subject: subject || category,
      details,
      status: "Submitted",
      createdAt: new Date().toISOString(),
    };
    store.feedbackTickets.unshift(ticket);
    saveStore();
    return res.json({
      success: true,
      ticket,
      feedbackTickets: store.feedbackTickets.filter((t) => t.userId.toUpperCase() === uid),
    });
  });

  app.post("/api/ecosystem/lyrics", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const songTitle = String(req.body?.songTitle || "").trim();
    const artist = String(req.body?.artist || "IOIS Singer").trim();
    const moodTag = String(req.body?.moodTag || "Party Vibe").trim();
    const lyricsSnippet = String(req.body?.lyricsSnippet || "").trim();

    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    if (!songTitle || !lyricsSnippet) {
      return res.status(400).json({ success: false, error: "गाने का नाम और बोल आवश्यक हैं।" });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const item: LyricsTagItem = {
      id: `lyr_${Date.now()}`,
      userId: rec.userId,
      fullName: rec.fullName,
      songTitle,
      artist,
      moodTag,
      lyricsSnippet,
      likes: 1,
      createdAt: new Date().toISOString(),
    };
    store.lyricsTags.unshift(item);
    saveStore();
    return res.json({ success: true, lyricsTags: store.lyricsTags });
  });

  // =========================================================================
  // 9. VOICE ROOM EXTENSIONS (PK, RED PACKETS, SONG QUEUE, EVENTS, BINGO, BIDDING)
  // =========================================================================
  app.get("/api/ecosystem/room/:roomId/state", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const ext = ensureRoomExt(roomId);
    // Auto-complete PK if expired
    if (ext.pkSession && ext.pkSession.status === "active" && Date.now() >= ext.pkSession.endsAt) {
      ext.pkSession.status = "finished";
      ext.pkSession.winnerTeam =
        ext.pkSession.teamAScore > ext.pkSession.teamBScore
          ? "A"
          : ext.pkSession.teamBScore > ext.pkSession.teamAScore
          ? "B"
          : "draw";
      saveStore();
    }
    return res.json({
      success: true,
      roomExt: ext,
      roomEvents: store.roomEvents.filter((e) => e.roomId === roomId || e.type === "pk" || e.type === "singing"),
    });
  });

  app.post("/api/ecosystem/room/:roomId/pk/start", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const mode = (req.body?.mode || "1v1") as RoomPkSession["mode"];
    const rule = (req.body?.rule || "gifts") as RoomPkSession["rule"];
    const durationMin = Math.max(1, Math.min(10, Number(req.body?.durationMin || 3)));
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    const roomInfo = hooks.getRoomInfo?.(roomId);
    const comps = hooks.getCompanionProfiles();
    const sender = hooks.ensurePlayerProgress(uid);
    const opp = comps[0] || { userId: "IOIS88AN01", fullName: "Ananya Sharma" };

    const pk: RoomPkSession = {
      id: `PK_${Date.now()}`,
      roomId,
      mode,
      rule,
      title: mode === "1v1" ? "1V1 PK Battle" : mode === "multiplayer" ? "Team vs Team PK" : "Fun Clash PK",
      status: "active",
      endsAt: Date.now() + durationMin * 60 * 1000,
      teamAScore: 0,
      teamBScore: 0,
      participants: [
        { userId: sender.userId, fullName: sender.fullName, photoUrl: sender.photoUrl, team: "A", giftScore: 0, voteScore: 0 },
        { userId: opp.userId, fullName: opp.fullName, photoUrl: opp.photoUrl, team: "B", giftScore: 0, voteScore: 0 },
      ],
      votedBy: [],
    };
    if (roomInfo && roomInfo.participants?.length > 2) {
      roomInfo.participants.slice(0, 4).forEach((p: any, idx: number) => {
        if (!pk.participants.some((ep) => ep.userId.toUpperCase() === String(p.userId).toUpperCase())) {
          pk.participants.push({
            userId: p.userId,
            fullName: p.fullName,
            photoUrl: p.photoUrl,
            team: idx % 2 === 0 ? "A" : "B",
            giftScore: 0,
            voteScore: 0,
          });
        }
      });
    }
    ext.pkSession = pk;
    saveStore();
    hooks.broadcastRoomNotice?.(roomId, `⚔️ ${pk.title} शुरू हो गया (${rule === "gifts" ? "Gifts" : "Votes"})!`, "system");
    return res.json({ success: true, roomExt: ext });
  });

  app.post("/api/ecosystem/room/:roomId/pk/vote", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const team = req.body?.team === "B" ? "B" : "A";
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    if (!ext.pkSession || ext.pkSession.status !== "active") {
      return res.status(400).json({ success: false, error: "अभी कोई सक्रिय PK नहीं चल रहा है।" });
    }
    if (team === "A") ext.pkSession.teamAScore += 50;
    else ext.pkSession.teamBScore += 50;
    if (!ext.pkSession.votedBy.includes(uid)) ext.pkSession.votedBy.push(uid);
    saveStore();
    return res.json({ success: true, roomExt: ext });
  });

  app.post("/api/ecosystem/room/:roomId/red-packet/create", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const totalCoins = Math.max(60, Math.min(50000, Number(req.body?.totalCoins || 200)));
    const packetCount = Math.max(2, Math.min(20, Number(req.body?.packetCount || 5)));
    const type = req.body?.type === "code" ? "code" : "normal";
    const codePhrase = type === "code" ? String(req.body?.codePhrase || "IOIS ROCKS").trim() : undefined;

    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const sender = hooks.ensurePlayerProgress(uid);
    if ((sender.coins || 0) < totalCoins) {
      return res.status(400).json({ success: false, error: `${totalCoins} IOIS Coins आवश्यक हैं।` });
    }
    hooks.awardPlayerProgress(uid, { coinsDelta: -totalCoins, xpDelta: 30, giftSent: true });

    const ext = ensureRoomExt(roomId);
    const packet: RoomRedPacket = {
      id: `RP_${Date.now()}`,
      roomId,
      type,
      codePhrase,
      senderUserId: sender.userId,
      senderName: sender.fullName,
      senderPhotoUrl: sender.photoUrl,
      coverLabel: sender.ownedItems?.includes("item_red_packet_skin_gold") ? "Royal Lantern Red Packet" : "IOIS Lucky Red Packet",
      totalCoins,
      remainingCoins: totalCoins,
      packetCount,
      claimedBy: [],
      expiresAt: Date.now() + 10 * 60 * 1000,
      createdAt: new Date().toISOString(),
    };
    ext.redPackets.unshift(packet);
    saveStore();
    hooks.broadcastRoomNotice?.(
      roomId,
      `🧧 ${sender.fullName} ने ${totalCoins} IOIS Coins का Red Packet (${packetCount} हिस्से) भेजा! जल्दी Grab करें!`,
      "gift"
    );
    return res.json({ success: true, packet, roomExt: ext, progress: hooks.ensurePlayerProgress(uid) });
  });

  app.post("/api/ecosystem/room/:roomId/red-packet/claim", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const packetId = String(req.body?.packetId || "").trim();
    const codeInput = String(req.body?.code || "").trim();
    if (!uid || !packetId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    const packet = ext.redPackets.find((rp) => rp.id === packetId);
    if (!packet) return res.status(404).json({ success: false, error: "Red Packet नहीं मिला।" });
    if (packet.claimedBy.some((c) => c.userId.toUpperCase() === uid)) {
      return res.status(409).json({ success: false, error: "आप यह Red Packet पहले ही क्लेम कर चुके हैं।" });
    }
    if (packet.remainingCoins <= 0 || packet.claimedBy.length >= packet.packetCount) {
      return res.status(400).json({ success: false, error: "यह Red Packet पूरी तरह लूटा जा चुका है!" });
    }
    if (packet.type === "code" && packet.codePhrase && codeInput.toLowerCase() !== packet.codePhrase.toLowerCase()) {
      return res.status(400).json({ success: false, error: `गलत कोड! चैट कोड लिखें: "${packet.codePhrase}"` });
    }

    const leftCount = packet.packetCount - packet.claimedBy.length;
    const share =
      leftCount === 1
        ? packet.remainingCoins
        : Math.max(1, Math.min(packet.remainingCoins - (leftCount - 1), Math.round((packet.remainingCoins / leftCount) * (0.7 + Math.random() * 0.6))));

    packet.remainingCoins -= share;
    const claimer = hooks.ensurePlayerProgress(uid);
    packet.claimedBy.push({
      userId: claimer.userId,
      name: claimer.fullName,
      coins: share,
      claimedAt: new Date().toISOString(),
    });
    const updated = hooks.awardPlayerProgress(uid, { coinsDelta: share, xpDelta: 10 });
    saveStore();
    return res.json({
      success: true,
      coinsWon: share,
      roomExt: ext,
      progress: updated.progress,
    });
  });

  app.post("/api/ecosystem/room/:roomId/songs/order", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const songId = String(req.body?.songId || "").trim();
    if (!uid || !songId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    const song = ext.songQueue.find((s) => s.id === songId);
    if (!song) return res.status(404).json({ success: false, error: "Song not found." });
    const user = hooks.ensurePlayerProgress(uid);
    const ordered: SongQueueItem = {
      ...song,
      orderedBy: user.userId,
      orderedByName: user.fullName,
      orderedAt: new Date().toISOString(),
    };
    ext.orderedSongs = [ordered, ...ext.orderedSongs.filter((s) => s.id !== songId)].slice(0, 20);
    saveStore();
    hooks.broadcastRoomNotice?.(roomId, `🎵 ${user.fullName} ने "${song.title}" गाना ऑर्डर किया!`, "system");
    return res.json({ success: true, roomExt: ext, orderedSong: ordered });
  });

  app.post("/api/ecosystem/room/:roomId/songs/favorite", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const songId = String(req.body?.songId || "").trim();
    if (!uid || !songId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    const song = ext.songQueue.find((s) => s.id === songId);
    if (!song) return res.status(404).json({ success: false, error: "Song not found." });
    if (song.favoritedBy.includes(uid)) {
      song.favoritedBy = song.favoritedBy.filter((x) => x !== uid);
    } else {
      song.favoritedBy.push(uid);
    }
    saveStore();
    return res.json({ success: true, roomExt: ext });
  });

  app.post("/api/ecosystem/room/:roomId/events/create", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const type = (req.body?.type || "singing") as RoomEventItem["type"];
    const title = String(req.body?.title || "IOIS Party Event").trim();
    const description = String(req.body?.description || "Join us live!").trim();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const host = hooks.ensurePlayerProgress(uid);
    const roomInfo = hooks.getRoomInfo?.(roomId);
    const ev: RoomEventItem = {
      id: `REV_${Date.now()}`,
      roomId,
      roomName: roomInfo?.name || "IOIS Party Club",
      type,
      title,
      description,
      hostUserId: host.userId,
      hostName: host.fullName,
      hostPhotoUrl: host.photoUrl,
      scheduledAt: new Date(Date.now() + 1800000).toISOString(),
      joinedUserIds: [host.userId],
      popularity: 50,
    };
    store.roomEvents.unshift(ev);
    saveStore();
    hooks.broadcastRoomNotice?.(roomId, `📅 नया रूम इवेंट: "${ev.title}" (${host.fullName})`, "system");
    return res.json({ success: true, event: ev, roomEvents: store.roomEvents });
  });

  app.post("/api/ecosystem/room/:roomId/events/join", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const eventId = String(req.body?.eventId || "").trim();
    if (!uid || !eventId || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ev = store.roomEvents.find((e) => e.id === eventId);
    if (!ev) return res.status(404).json({ success: false, error: "Event not found." });
    if (!ev.joinedUserIds.includes(uid)) {
      ev.joinedUserIds.push(uid);
      ev.popularity += 25;
      saveStore();
    }
    return res.json({ success: true, roomEvents: store.roomEvents });
  });

  // BINGO MINI-GAME IN VOICE ROOM
  app.post("/api/ecosystem/room/:roomId/bingo/buy", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const cardCount = Math.max(1, Math.min(4, Number(req.body?.cardCount || 1)));
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const cost = cardCount * 15;
    const rec = hooks.ensurePlayerProgress(uid);
    if ((rec.coins || 0) < cost) {
      return res.status(400).json({ success: false, error: `${cardCount} Bingo कार्ड के लिए ${cost} IOIS Coins चाहिए।` });
    }
    hooks.awardPlayerProgress(uid, { coinsDelta: -cost, isGamePlayed: true });

    const ext = ensureRoomExt(roomId);
    if (ext.bingo.status === "finished" || ext.bingo.status === "idle") {
      ext.bingo = {
        status: "playing",
        calledNumbers: [crypto.randomInt(1, 76)],
        currentNumber: null,
        cardsByUser: {},
        winners: [],
        powerupsByUser: {},
        nextCallAt: Date.now() + 5000,
      };
      ext.bingo.currentNumber = ext.bingo.calledNumbers[0];
    }

    const cards: RoomBingoCard[] = Array.from({ length: cardCount }, (_, idx) => ({
      cardId: idx + 1,
      grid: generateBingoGrid(),
      marked: [0],
    }));
    ext.bingo.cardsByUser[uid] = cards;
    ext.bingo.powerupsByUser[uid] = { threeMarks: 1, designatedMark: 1, freeze: 1 };
    saveStore();
    return res.json({ success: true, roomExt: ext, progress: hooks.ensurePlayerProgress(uid) });
  });

  app.post("/api/ecosystem/room/:roomId/bingo/call", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const ext = ensureRoomExt(roomId);
    const b = ext.bingo;
    if (b.status !== "playing") {
      return res.json({ success: true, roomExt: ext });
    }
    const calledSet = new Set(b.calledNumbers);
    const remaining: number[] = [];
    for (let i = 1; i <= 75; i++) {
      if (!calledSet.has(i)) remaining.push(i);
    }
    if (remaining.length > 0) {
      const next = remaining[crypto.randomInt(0, remaining.length)];
      b.calledNumbers.push(next);
      b.currentNumber = next;
      b.nextCallAt = Date.now() + 5000;
      saveStore();
    } else {
      b.status = "finished";
      saveStore();
    }
    return res.json({ success: true, roomExt: ext });
  });

  app.post("/api/ecosystem/room/:roomId/bingo/mark", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const cardId = Number(req.body?.cardId || 1);
    const numberVal = Number(req.body?.numberVal || 0);
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    const b = ext.bingo;
    const cards = b.cardsByUser[uid];
    const card = cards?.find((c) => c.cardId === cardId);
    if (!card) return res.status(404).json({ success: false, error: "Card not found." });

    if (numberVal !== 0 && !b.calledNumbers.includes(numberVal)) {
      return res.status(400).json({ success: false, error: `नंबर ${numberVal} अभी कॉल नहीं हुआ है!` });
    }
    if (!card.marked.includes(numberVal)) card.marked.push(numberVal);

    let wonNow = false;
    if (checkBingoWin(card.grid, new Set(card.marked))) {
      wonNow = true;
      if (!b.winners.some((w) => w.userId.toUpperCase() === uid)) {
        const user = hooks.ensurePlayerProgress(uid);
        b.winners.push({ userId: user.userId, fullName: user.fullName, prizeCoins: 150 });
        b.status = "finished";
        hooks.awardPlayerProgress(uid, { coinsDelta: 150, xpDelta: 60, isWin: true });
        hooks.broadcastRoomNotice?.(roomId, `🎉 BINGO! ${user.fullName} ने 150 IOIS Coins का बिंगो जैकपॉट जीता!`, "gift");
      }
    }
    saveStore();
    return res.json({ success: true, wonNow, roomExt: ext, progress: hooks.ensurePlayerProgress(uid) });
  });

  app.post("/api/ecosystem/room/:roomId/bingo/powerup", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const kind = String(req.body?.kind || "threeMarks") as "threeMarks" | "designatedMark" | "freeze";
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    const pu = ext.bingo.powerupsByUser[uid];
    if (!pu || (pu[kind] || 0) <= 0) {
      return res.status(400).json({ success: false, error: "यह पावर-अप समाप्त हो गया है।" });
    }
    pu[kind] -= 1;
    const cards = ext.bingo.cardsByUser[uid] || [];
    if (kind === "threeMarks" && cards[0]) {
      const unmarked = cards[0].grid.filter((n) => n > 0 && !cards[0].marked.includes(n));
      unmarked.slice(0, 3).forEach((n) => {
        if (!ext.bingo.calledNumbers.includes(n)) ext.bingo.calledNumbers.push(n);
        cards[0].marked.push(n);
      });
    } else if (kind === "designatedMark" && cards[0]) {
      const targetNum = cards[0].grid.find((n) => n > 0 && !cards[0].marked.includes(n));
      if (targetNum) {
        if (!ext.bingo.calledNumbers.includes(targetNum)) ext.bingo.calledNumbers.push(targetNum);
        cards[0].marked.push(targetNum);
      }
    } else if (kind === "freeze") {
      ext.bingo.frozenUntil = Date.now() + 10000;
    }
    saveStore();
    return res.json({ success: true, roomExt: ext });
  });

  // BIDDING / RELATIONSHIP ADVANCEMENT STAGE MODE
  app.post("/api/ecosystem/room/:roomId/bidding/action", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const action = String(req.body?.action || "bid");
    const coins = Math.max(25, Math.min(5000, Number(req.body?.coins || 50)));
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    const user = hooks.ensurePlayerProgress(uid);

    if (action === "toggle_mode") {
      ext.bidding.mode = ext.bidding.mode === "bidding" ? "relationship_advancement" : "bidding";
      saveStore();
      return res.json({ success: true, roomExt: ext });
    }

    if ((user.coins || 0) < coins) {
      return res.status(400).json({ success: false, error: `${coins} IOIS Coins आवश्यक हैं।` });
    }
    hooks.awardPlayerProgress(uid, { coinsDelta: -coins, xpDelta: 20, giftSent: true });
    ext.bidding.intimacyPoints += coins * 5;

    let bidder = ext.bidding.podiumBidders.find((b) => b.userId.toUpperCase() === uid);
    if (!bidder) {
      bidder = { userId: user.userId, fullName: user.fullName, photoUrl: user.photoUrl, bidCoins: 0 };
      ext.bidding.podiumBidders.push(bidder);
    }
    bidder.bidCoins += coins;
    ext.bidding.podiumBidders.sort((a, b) => b.bidCoins - a.bidCoins);

    // Check chest milestones (6000, 40000, 100000)
    ext.bidding.chestMilestones.forEach((m) => {
      if (ext.bidding.intimacyPoints >= m && !ext.bidding.claimedMilestones.includes(m)) {
        ext.bidding.claimedMilestones.push(m);
        hooks.awardPlayerProgress(uid, { coinsDelta: Math.round(m / 100), charmsDelta: 50 });
      }
    });

    saveStore();
    return res.json({ success: true, roomExt: ext, progress: hooks.ensurePlayerProgress(uid) });
  });

  // =========================================================================
  // 10. CONTRIBUTIONS (Spy words, Draw words, Song upload, Mic Grab Q&A)
  // =========================================================================
  app.post("/api/ecosystem/contributions/submit", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const category = String(req.body?.category || "whos_spy") as ContributionSubmissionRecord["category"];
    const primaryText = String(req.body?.primaryText || "").trim();
    const secondaryText = String(req.body?.secondaryText || "").trim();

    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    if (primaryText.length < 2) {
      return res.status(400).json({ success: false, error: "कृपया वैध शब्द या विवरण दर्ज करें।" });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const today = getTodayIST();
    const todayCount = store.contributionsLog.filter(
      (c) => c.userId.toUpperCase() === uid && c.createdAt.startsWith(today)
    ).length;
    const rewardCoins = todayCount < 5 ? 5 : 0;

    const item: ContributionSubmissionRecord = {
      id: `CONTRIB_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      userId: rec.userId,
      fullName: rec.fullName,
      category,
      primaryText,
      secondaryText: secondaryText || undefined,
      rewardCoins,
      createdAt: new Date().toISOString(),
    };
    store.contributionsLog.unshift(item);

    if (category === "upload_song") {
      const song: SongQueueItem = {
        id: `song_usr_${Date.now()}`,
        title: primaryText,
        artist: secondaryText || rec.fullName,
        durationLabel: "3:45",
        bpm: 112,
        favoritedBy: [rec.userId],
      };
      Object.values(store.roomsExt).forEach((ext) => {
        ext.songQueue.unshift(song);
      });
    }

    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: rewardCoins,
      xpDelta: 15,
    });
    saveStore();
    return res.json({
      success: true,
      contribution: item,
      rewardCoins,
      contributionsLog: store.contributionsLog.filter((c) => c.userId.toUpperCase() === uid).slice(0, 30),
      progress: updated.progress,
      message:
        rewardCoins > 0
          ? `🌟 योगदान स्वीकृत! आपको +${rewardCoins} IOIS Coins मिले!`
          : "✅ आपका योगदान सहेजा गया (आज के 25 बोनस IOIS Coins पूरे हो चुके हैं)।",
    });
  });

  // =========================================================================
  // 11. VOICE ROOM MODE, TAGS, ADVANCED UPGRADE & ROOM LOTTERY
  // =========================================================================
  app.post("/api/ecosystem/room/:roomId/mode", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const ext = ensureRoomExt(roomId);
    if (req.body?.roomMode) {
      ext.roomMode = req.body.roomMode;
    }
    if (req.body?.roomTag) {
      ext.roomTag = String(req.body.roomTag);
    }
    if (req.body?.upgradeAdvanced) {
      const UPGRADE_COST = 99;
      const user = hooks.ensurePlayerProgress(uid);
      if ((user.coins || 0) < UPGRADE_COST) {
        return res.status(400).json({ success: false, error: `Advanced Room अनलॉक करने के लिए ${UPGRADE_COST} IOIS Coins चाहिए।` });
      }
      hooks.awardPlayerProgress(uid, { coinsDelta: -UPGRADE_COST, xpDelta: 45 });
      ext.isAdvanced = true;
      ext.roomExp += 500;
      ext.roomLevel = Math.min(10, Math.max(ext.roomLevel, 1 + Math.floor(ext.roomExp / 1000)));
      hooks.broadcastRoomNotice?.(roomId, `👑 Advanced Room Lv.${ext.roomLevel} सक्रिय किया गया! High Quality Sound व Admin perks अनलॉक!`, "system");
    } else {
      hooks.broadcastRoomNotice?.(roomId, `🎛️ Room Mode अपडेट हुआ: ${ext.roomMode || "Normal"} (${ext.roomTag || "Chats"})`, "system");
    }
    saveStore();
    return res.json({ success: true, roomExt: ext, progress: hooks.ensurePlayerProgress(uid) });
  });

  app.post("/api/ecosystem/room/:roomId/lottery", (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || "club-starry-stage");
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const kind = String(req.body?.kind || "lottery"); // lottery | lucky_number | big_winner
    if (!uid || !canActForUser(req, uid)) {
      return res.status(403).json({ success: false, error: "Unauthorized." });
    }
    const user = hooks.ensurePlayerProgress(uid);
    const ENTRY_COST = 10;
    if ((user.coins || 0) < ENTRY_COST) {
      return res.status(400).json({ success: false, error: `${ENTRY_COST} IOIS Coins आवश्यक हैं।` });
    }
    const roll = crypto.randomInt(0, 100);
    const winCoins = roll < 10 ? 50 : roll < 35 ? 20 : roll < 70 ? 12 : 6;
    const luckyNumber = crypto.randomInt(1, 100);
    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: winCoins - ENTRY_COST,
      xpDelta: 12,
      isGamePlayed: true,
    });
    const label = kind === "lucky_number" ? `Lucky No. #${luckyNumber}` : kind === "big_winner" ? "Big Winner Wheel" : "Room Lottery";
    hooks.broadcastRoomNotice?.(roomId, `🎰 ${user.fullName} ने ${label} में ${winCoins} IOIS Coins जीते!`, winCoins >= 20 ? "gift" : "system");
    return res.json({
      success: true,
      winCoins,
      luckyNumber,
      progress: updated.progress,
      message: `${label}: आपने ${winCoins} IOIS Coins जीते!`,
    });
  });
}
