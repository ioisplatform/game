import http from "http";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Express, Request, Response } from "express";
import { WebSocketServer, WebSocket } from "ws";

export type RoomThemeId =
  | "starry_castle"
  | "neon_heart"
  | "royal_celebration"
  | "cinema_watch";

export interface AvatarPreset {
  style: "classic" | "cool" | "queen" | "cyber" | "detective" | "star";
  hairColor: string;
  shirtColor: string;
  accessory: "none" | "glasses" | "crown" | "headphones" | "hat";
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

export interface GamerProgressData {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  accountType?: "free_gamer" | "member";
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
  isHost?: boolean;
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
  | "color_arena";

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
    title: string;
    trackId: string;
    youtubeId?: string;
    playing: boolean;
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
      "IOIS PLAY INDIA के मंच पर आज हर दिल गाएगा 🎤",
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
      "IOIS PLAY INDIA ही अपनी असली पहचान है 👑",
    ],
  },
];

const BOT_NAMES = ["Rohan", "Ananya", "Kabir", "Meera", "Aarav", "Priya", "Vikram", "Neha", "Dev", "Ishaan", "Sanya"];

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
}

export function initGamingAndPartyEngine(
  app: Express,
  httpServer: http.Server,
  hooks: GamingEngineHooks
) {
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
      };
      rec.claimedTasks = [];
    }
    if (!Array.isArray(rec.giftsReceived)) rec.giftsReceived = [];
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

    try {
      const users = hooks.loadUsers();
      for (const u of users) {
        if (!u?.userId) continue;
        const uid = String(u.userId).toUpperCase();
        if (!progressMap.has(uid)) {
          const baseXp = Number(u.gamerStats?.xp ?? 50);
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
            coins: Number(u.gamerStats?.coins ?? 120),
            wins: Number(u.gamerStats?.wins ?? 0),
            gamesPlayed: Number(u.gamerStats?.gamesPlayed ?? 0),
            voiceMinutes: Number(u.gamerStats?.voiceMinutes ?? 0),
            streakDays: Number(u.gamerStats?.streakDays ?? 1),
            lastCheckInDate: u.gamerStats?.lastCheckInDate || "",
            badges: Array.isArray(u.gamerStats?.badges)
              ? u.gamerStats.badges
              : u.selectedPlanId === 0
              ? ["free_gamer_pass"]
              : ["iois_member"],
            bio: u.bio || "Ready to play, sing & vibe on IOIS PLAY INDIA!",
            avatarPreset: defaultPresetForId(uid),
            giftsReceived: [],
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
  const saveProgressToDisk = () => {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try {
        const obj: Record<string, GamerProgressData> = {};
        for (const [k, v] of progressMap.entries()) {
          obj[k] = v;
        }
        fs.writeFileSync(PROGRESS_FILE, JSON.stringify(obj, null, 2), "utf-8");
      } catch (e) {
        console.warn("[Gaming] save error:", e);
      }
    }, 350);
  };

  loadProgressFromDisk();

  const ensurePlayerProgress = (
    userId: string,
    snapshot?: { fullName?: string; username?: string; photoUrl?: string; accountType?: "free_gamer" | "member" }
  ): GamerProgressData => {
    const uid = String(userId).trim().toUpperCase();
    const users = hooks.loadUsers();
    const userRec = users.find((u) => u?.userId && String(u.userId).toUpperCase() === uid);

    let existing = progressMap.get(uid);
    if (!existing) {
      const baseXp = Number(userRec?.gamerStats?.xp ?? 50);
      const lvl = calculateLevelFromXp(baseXp);
      existing = {
        userId: uid,
        fullName: snapshot?.fullName || userRec?.fullName || "IOIS Gamer",
        username: snapshot?.username || userRec?.username,
        photoUrl: snapshot?.photoUrl || userRec?.photoUrl,
        accountType: snapshot?.accountType || (userRec?.selectedPlanId === 0 ? "free_gamer" : "member"),
        xp: baseXp,
        level: lvl,
        rankTitle: getRankTitle(lvl),
        coins: Number(userRec?.gamerStats?.coins ?? 120),
        wins: Number(userRec?.gamerStats?.wins ?? 0),
        gamesPlayed: Number(userRec?.gamerStats?.gamesPlayed ?? 0),
        voiceMinutes: Number(userRec?.gamerStats?.voiceMinutes ?? 0),
        streakDays: Number(userRec?.gamerStats?.streakDays ?? 1),
        lastCheckInDate: userRec?.gamerStats?.lastCheckInDate || "",
        badges: Array.isArray(userRec?.gamerStats?.badges)
          ? userRec.gamerStats.badges
          : userRec?.selectedPlanId === 0
          ? ["free_gamer_pass"]
          : ["iois_member"],
        bio: userRec?.bio || "Playing live on IOIS PLAY INDIA!",
        avatarPreset: defaultPresetForId(uid),
        giftsReceived: [],
        updatedAt: new Date().toISOString(),
      };
      ensureDailyTaskBag(existing);
      progressMap.set(uid, existing);
      saveProgressToDisk();
    } else if (snapshot || userRec) {
      existing.fullName = snapshot?.fullName || userRec?.fullName || existing.fullName;
      existing.username = snapshot?.username || userRec?.username || existing.username;
      existing.photoUrl = snapshot?.photoUrl || userRec?.photoUrl || existing.photoUrl;
      if (userRec) {
        existing.accountType = userRec.selectedPlanId === 0 ? "free_gamer" : "member";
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
      isWin?: boolean;
      isGamePlayed?: boolean;
      voiceMinutesDelta?: number;
      giftSent?: boolean;
      badge?: string;
      snapshot?: { fullName?: string; username?: string; photoUrl?: string; accountType?: "free_gamer" | "member" };
    }
  ): { progress: GamerProgressData; leveledUp: boolean; previousLevel: number } => {
    const record = ensurePlayerProgress(userId, opts.snapshot);
    ensureDailyTaskBag(record);
    const prevLevel = record.level;

    record.xp = Math.max(0, record.xp + Math.round(opts.xpDelta || 0));
    record.coins = Math.max(0, record.coins + Math.round(opts.coinsDelta || 0));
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

  const buildTasksForPlayer = (rec: GamerProgressData) => {
    ensureDailyTaskBag(rec);
    const tp = rec.taskProgress!;
    const claimed = new Set(rec.claimedTasks || []);
    return [
      {
        id: "daily_play",
        title: "Play 2 Games Today",
        description: "IOIS PLAY INDIA में कोई भी 2 गेम राउंड पूरे करें",
        rewardCoins: 45,
        rewardXp: 35,
        completed: tp.gamesPlayedToday >= 2,
        claimed: claimed.has("daily_play"),
        progressLabel: `${Math.min(2, tp.gamesPlayedToday)}/2`,
      },
      {
        id: "daily_win",
        title: "Win a Match",
        description: "किसी भी मल्टीप्लेयर या पज़ल गेम में 1 जीत हासिल करें",
        rewardCoins: 60,
        rewardXp: 50,
        completed: tp.winsToday >= 1,
        claimed: claimed.has("daily_win"),
        progressLabel: `${Math.min(1, tp.winsToday)}/1`,
      },
      {
        id: "daily_voice",
        title: "Take a Party Mic Seat",
        description: "किसी भी IOIS Party Club वॉइस सीट पर बैठें",
        rewardCoins: 30,
        rewardXp: 25,
        completed: Boolean(tp.voiceSeatedToday),
        claimed: claimed.has("daily_voice"),
        progressLabel: tp.voiceSeatedToday ? "1/1" : "0/1",
      },
      {
        id: "daily_gift",
        title: "Send a Party Gift",
        description: "किसी दोस्त या होस्ट को Rose, Crown या Rocket भेजें",
        rewardCoins: 40,
        rewardXp: 35,
        completed: tp.giftsSentToday >= 1,
        claimed: claimed.has("daily_gift"),
        progressLabel: `${Math.min(1, tp.giftsSentToday)}/1`,
      },
    ];
  };

  // Socket tracking
  const socketToClient = new Map<
    WebSocket,
    { userId: string; fullName: string; username?: string; photoUrl?: string; roomId: string | null }
  >();
  const userSockets = new Map<string, Set<WebSocket>>();

  const getLeaderboard = (limitCount = 30) => {
    const users = hooks.loadUsers();
    for (const u of users) {
      if (u?.userId && !progressMap.has(String(u.userId).toUpperCase())) {
        ensurePlayerProgress(u.userId);
      }
    }
    return Array.from(progressMap.values())
      .sort((a, b) => b.xp - a.xp || b.wins - a.wins || b.coins - a.coins)
      .slice(0, limitCount)
      .map((item, idx) => ({
        rank: idx + 1,
        userId: item.userId,
        fullName: item.fullName,
        username: item.username,
        photoUrl: item.photoUrl,
        xp: item.xp,
        level: item.level,
        rankTitle: item.rankTitle,
        wins: item.wins,
        coins: item.coins,
        accountType: item.accountType,
        avatarPreset: item.avatarPreset,
        bio: item.bio,
        partnerName: item.partnerName,
        partnerDays: item.partnerDays || 0,
        giftsCount: item.giftsReceived?.length || 0,
        online: (userSockets.get(item.userId)?.size || 0) > 0,
      }));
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
    defaultGame: PartyGameType | null
  ) => {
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
      seats: createEmptySeats(8),
      participants: new Map(),
      messages: [
        {
          id: `sys_${Date.now()}_${roomId}`,
          userId: "SYSTEM",
          fullName: "IOIS PLAY INDIA",
          level: 99,
          text: `${name} में आपका स्वागत है! 8-सीट माइक पर आएं, थीम बदलें या गेम शुरू करें।`,
          type: "system",
          createdAt: new Date().toISOString(),
        },
      ],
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
    "IOIS PLAY INDIA Party Club",
    "Starry Castle वॉइस पार्टी, लाइव गिफ्ट्स व मल्टीप्लेयर चिल",
    "voice_party",
    "starry_castle",
    null
  );
  seedRoom(
    "club-draw-guess",
    "Draw & Guess Live Studio",
    "कैनवास पर चित्र बनाएं व दोस्तों के साथ सही शब्द पहचानें",
    "entertainment",
    "neon_heart",
    "draw_guess"
  );
  seedRoom(
    "club-spy-werewolf",
    "Who's the Spy & Space Werewolf",
    "सोशल डिडक्शन अरीना — जासूस पकड़ें या क्रूमेट को बचाएं!",
    "board_games",
    "starry_castle",
    "whos_spy"
  );
  seedRoom(
    "club-mic-karaoke",
    "Mic Grab Karaoke Stage",
    "लाइव लिरिक्स स्पॉटलाइट, चियरिंग व म्यूजिक पार्टी",
    "voice_party",
    "neon_heart",
    "mic_grab"
  );
  seedRoom(
    "club-cinema-royal",
    "IOIS Watch Party & Board Lounge",
    "YouTube वॉच पार्टी, Ludo Dice, Gobang, BOMB Cats व Oh My Card",
    "entertainment",
    "cinema_watch",
    "gobang"
  );
  seedRoom(
    "club-quiz-champs",
    "Quiz Battle & Brain Sprint",
    "लाइव हिंदी GK, विज्ञान, कंप्यूटर और तेज़ दिमाग़ चैंपियनशिप",
    "quiz_club",
    "royal_celebration",
    "quiz_battle"
  );
  seedRoom(
    "club-ludo-cards",
    "Ludo Dice & Oh My Card Lounge",
    "30-स्टेप डाइस रेस, Oh My Card +2 और Tic-Tac-Toe 1v1 मुकाबले",
    "board_games",
    "starry_castle",
    "ludo_dice"
  );

  const sendWs = (ws: WebSocket, event: string, payload: any) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, payload }));
    }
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

  const broadcastToRoom = (roomId: string, event: string, payload: any, excludeWs?: WebSocket) => {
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
    const sockets = userSockets.get(userId.toUpperCase());
    if (sockets) {
      for (const s of sockets) {
        sendWs(s, "player:growth", { progress: prog, leveledUp });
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

  const leaveCurrentRoom = (ws: WebSocket) => {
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
    if (room.auxTimer) clearTimeout(room.auxTimer);
    room.quizTimer = undefined;
    room.colorTimer = undefined;
    room.auxTimer = undefined;
  };

  // =========================================================================
  // Bot Turn Drivers for Seamless Solo + Multiplayer Play
  // =========================================================================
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
      let note = `🤖 ${activeP.fullName} ने 🎲 ${roll} फेंका`;
      if (nextPos > room.gameState.dice.target) {
        nextPos = activeP.position;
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
          if (!pl.isBot) {
            const r = awardPlayerProgress(pl.userId, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
            broadcastPlayerGrowth(pl.userId, r.leveledUp);
          }
        });
      } else {
        room.gameState.dice.turnIndex = (room.gameState.dice.turnIndex + 1) % room.gameState.dice.players.length;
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
        state.lastAction = `🤖 ${p.fullName} ने ${played.color.toUpperCase()} ${played.value} खेला`;
        if (p.hand.length === 0) {
          room.gameState.status = "finished";
          room.gameState.winnerUserId = p.userId;
          room.gameState.winnerName = p.fullName;
          room.gameState.summaryText = `🏆 ${p.fullName} ने सारे कार्ड खत्म किए!`;
          state.players.forEach((pl) => {
            if (!pl.isBot) {
              const r = awardPlayerProgress(pl.userId, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
              broadcastPlayerGrowth(pl.userId, r.leveledUp);
            }
          });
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
        state.lastAction = `🤖 ${p.fullName} ने नया कार्ड उठाया`;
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
          const isWin = idx === 0 && entry.score > 0;
          const res = awardPlayerProgress(entry.userId, {
            xpDelta: isWin ? 65 : 20,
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

      const qBankItem = QUIZ_BANK[crypto.randomInt(0, QUIZ_BANK.length)];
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
    }, 3000);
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
        userSockets.get(prog.userId)!.add(ws);

        sendWs(ws, "player:growth", { progress: prog, leveledUp: false });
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
              fullName: "IOIS PLAY INDIA",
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
        if (["starry_castle", "neon_heart", "royal_celebration", "cinema_watch"].includes(theme)) {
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
            if (dg.drawerUserId && !dg.drawerUserId.startsWith("BOT_")) {
              if (!dg.scores[dg.drawerUserId]) {
                dg.scores[dg.drawerUserId] = { userId: dg.drawerUserId, fullName: dg.drawerName, score: 0 };
              }
              dg.scores[dg.drawerUserId].score += 40;
            }

            const gRes = awardPlayerProgress(uid, { xpDelta: 45, coinsDelta: 40, isWin: true, isGamePlayed: true });
            broadcastPlayerGrowth(uid, gRes.leveledUp);
            if (dg.drawerUserId && !dg.drawerUserId.startsWith("BOT_")) {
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
        const senderRes = awardPlayerProgress(uid, {
          xpDelta: 15,
          coinsDelta: -gift.costCoins,
          giftSent: true,
        });
        broadcastPlayerGrowth(uid, senderRes.leveledUp);

        let receiverName = room.hostName;
        if (targetUid && targetUid !== uid && targetUid !== "SYSTEM" && !targetUid.startsWith("BOT_")) {
          const recProg = ensurePlayerProgress(targetUid);
          receiverName = recProg.fullName;
          ensureDailyTaskBag(recProg);
          recProg.giftsReceived!.unshift({
            id: `g_${Date.now()}`,
            giftId: giftKey,
            giftLabel: gift.label,
            giftIcon: gift.icon,
            fromUserId: uid,
            fromName: prog.fullName,
            sentAt: new Date().toISOString(),
          });
          recProg.giftsReceived = recProg.giftsReceived!.slice(0, 25);
          const recRes = awardPlayerProgress(targetUid, {
            xpDelta: gift.receiverXp,
            coinsDelta: gift.receiverCoins,
          });
          broadcastPlayerGrowth(targetUid, recRes.leveledUp);
        }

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
          text: `${prog.fullName} ने ${receiverName} को ${gift.icon} ${gift.label} भेजा!`,
          type: "gift",
          giftIcon: gift.icon,
          giftLabel: gift.label,
          giftId: giftKey,
          createdAt: new Date().toISOString(),
        });
        broadcastLeaderboard();
        return;
      }

      if (event === "media:sync") {
        let cleanYtId: string | undefined;
        if (payload.youtubeId && /^[a-zA-Z0-9_-]{11}$/.test(String(payload.youtubeId).trim())) {
          cleanYtId = String(payload.youtubeId).trim();
        }
        room.mediaState = {
          title: String(payload.title || room.mediaState.title).slice(0, 70),
          trackId: String(payload.trackId || room.mediaState.trackId),
          youtubeId: cleanYtId !== undefined ? cleanYtId : room.mediaState.youtubeId,
          playing: Boolean(payload.playing),
          updatedBy: prog.fullName,
          updatedAt: Date.now(),
        };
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

      // Voice Seats + WebRTC
      if (event === "seat:take") {
        const seatIndex = Number(payload.seatIndex);
        const seat = room.seats[seatIndex];
        if (!seat) return;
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
          }
        }
        seat.userId = uid;
        seat.fullName = prog.fullName;
        seat.username = prog.username;
        seat.photoUrl = prog.photoUrl;
        seat.avatarPreset = prog.avatarPreset;
        seat.muted = Boolean(payload.muted);
        seat.speaking = false;
        seat.isHost = room.hostUserId === uid;

        const res = awardPlayerProgress(uid, { xpDelta: 10, voiceMinutesDelta: 1 });
        broadcastPlayerGrowth(uid, res.leveledUp);
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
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
          }
        }
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        broadcastRoomsDirectory();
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
        if (seat.muted) seat.speaking = false;
        broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
        return;
      }

      if (event === "voice:speaking") {
        const seat = room.seats.find((s) => s.userId === uid);
        if (!seat) return;
        const speaking = Boolean(payload.speaking) && !seat.muted;
        if (seat.speaking !== speaking) {
          seat.speaking = speaking;
          broadcastToRoom(room.roomId, "voice:speaking", { userId: uid, speaking });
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
        clearRoomTimers(room);
        const pMeta = room.participants.get(uid)!;

        if (gType === "draw_guess") {
          const secretWord = DRAW_WORDS[crypto.randomInt(0, DRAW_WORDS.length)];
          const prevDrawerId = room.gameState.drawGuess?.drawerUserId;
          const roomHumans = Array.from(room.participants.values());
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
              fullName: "IOIS PLAY INDIA",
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
            role: "civilian",
            votes: 0,
          }));
          // Fill up to 5 players with smart bots so Spy game plays great right away
          let bIdx = 0;
          while (players.length < 5) {
            const bName = BOT_NAMES[(bIdx + crypto.randomInt(0, 3)) % BOT_NAMES.length];
            players.push({
              userId: `BOT_SPY_${players.length + 1}`,
              fullName: `${bName} (AI)`,
              seatNo: players.length + 1,
              alive: true,
              isBot: true,
              role: "civilian",
              votes: 0,
            });
            bIdx++;
          }
          const spyIdx = crypto.randomInt(0, players.length);
          players[spyIdx].role = "spy";

          // Auto-fill bots' initial clues cleanly on Round 1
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
            role: "crewmate",
            votes: 0,
            avatarPreset: p.avatarPreset || defaultPresetForId(p.userId),
          }));
          while (crew.length < 8) {
            const seatNo = crew.length + 1;
            const bName = BOT_NAMES[(seatNo - 1) % BOT_NAMES.length];
            crew.push({
              seatNo,
              userId: `BOT_SW_${seatNo}`,
              fullName: `${bName}`,
              alive: true,
              isBot: true,
              role: "crewmate",
              votes: 0,
              avatarPreset: DEFAULT_AVATAR_PRESETS[seatNo % DEFAULT_AVATAR_PRESETS.length],
            });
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
          room.auxTimer = setTimeout(() => {
            const sw = room.gameState.spaceWerewolf;
            if (room.gameState.activeGame !== "space_werewolf" || room.gameState.status !== "playing" || !sw || sw.phase !== "night") {
              return;
            }
            const killer = sw.players.find((p) => p.role === "killer" && p.alive);
            if (killer?.isBot) {
              const victims = sw.players.filter((p) => p.alive && p.role !== "killer");
              const v = victims[crypto.randomInt(0, victims.length)];
              if (v) {
                v.alive = false;
                sw.lastNightEvent = `🚨 अलर्ट: रात में Seat #${v.seatNo} (${v.fullName}) अंतरिक्ष से बाहर कर दिए गए!`;
              }
            }
            sw.phase = "voting";
            sw.endsAt = Date.now() + 30000;
            room.gameState.summaryText = "⏰ इमरजेंसी मीटिंग! चर्चा करें और Killer को वोट करें।";
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          }, 30000);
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
          room.gameState = {
            activeGame: "gobang",
            status: "waiting",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: `${pMeta.fullName} (Black) तैयार हैं — 2nd Player या AI Bot जोड़ें!`,
            gobang: {
              size: 11,
              players: { B: pMeta, W: null },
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
          }));
          while (pls.length < 3) {
            const bName = BOT_NAMES[pls.length % BOT_NAMES.length];
            pls.push({
              userId: `BOT_CAT_${pls.length + 1}`,
              fullName: `${bName} Cat`,
              alive: true,
              shields: 2,
              isBot: true,
            } as any);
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
          }));
          while (pls.length < 3) {
            const bName = BOT_NAMES[(pls.length + 2) % BOT_NAMES.length];
            pls.push({
              userId: `BOT_OMC_${pls.length + 1}`,
              fullName: `${bName} (AI)`,
              hand: Array.from({ length: 5 }, createDeckCard),
              isBot: true,
            } as any);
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
          room.gameState = {
            activeGame: "tic_tac_toe",
            status: "waiting",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: `${pMeta.fullName} (X) प्रतीक्षा में हैं — 2nd Player या IOIS Bot जोड़ें!`,
            ttt: {
              players: { X: pMeta, O: null },
              board: Array(9).fill(null),
              turn: "X",
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        if (gType === "ludo_dice") {
          room.gameState = {
            activeGame: "ludo_dice",
            status: "waiting",
            round: 1,
            winnerUserId: null,
            winnerName: null,
            summaryText: "2-4 खिलाड़ी या AI Bots जोड़ें — 30 कदम तक पहले पहुँचने वाला विजेता!",
            dice: {
              players: [
                {
                  userId: pMeta.userId,
                  fullName: pMeta.fullName,
                  color: "#10b981",
                  position: 0,
                  lastRoll: null,
                },
              ],
              turnIndex: 0,
              target: 30,
              lastEvent: `${pMeta.fullName} रेस लॉबी में शामिल हुए`,
            },
          };
          broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
          return;
        }

        if (gType === "quiz_battle") {
          const firstQ = QUIZ_BANK[crypto.randomInt(0, QUIZ_BANK.length)];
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
              scores: { [uid]: { userId: uid, fullName: prog.fullName, score: 0 } },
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
          if (action === "draw:ai_guess") {
            // Friendly bot tries a guess for solo players!
            const guessRight = Math.random() < 0.72;
            if (guessRight) {
              if (room.auxTimer) {
                clearTimeout(room.auxTimer);
                room.auxTimer = undefined;
              }
              room.gameState.status = "finished";
              dg.revealedWord = dg.secretWord;
              room.gameState.winnerName = "Rohan (AI)";
              room.gameState.summaryText = `🎨 AI दोस्त Rohan ने आपकी ड्राइंग "${dg.secretWord}" पहचान ली! (+35 XP, +30 Coins)`;
              const dRes = awardPlayerProgress(uid, { xpDelta: 35, coinsDelta: 30, isWin: true, isGamePlayed: true });
              broadcastPlayerGrowth(uid, dRes.leveledUp);
              appendRoomMessage(room, {
                id: `msg_${Date.now()}_bot`,
                userId: "BOT_ROHAN",
                fullName: "Rohan (AI)",
                level: 7,
                text: `वाह! आपने "${dg.secretWord}" कमाल का बनाया! 🎉`,
                type: "chat",
                createdAt: new Date().toISOString(),
              });
              broadcastLeaderboard();
            } else {
              appendRoomMessage(room, {
                id: `msg_${Date.now()}_bot`,
                userId: "BOT_MEERA",
                fullName: "Meera (AI)",
                level: 6,
                text: `थोड़ा और डिटेल जोड़ें... अच्छा बन रहा है! 🤔`,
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
            return;
          }
          if (action === "spy:vote" && spy.phase === "voting") {
            if (spy.votedBy.includes(uid)) return;
            const targetId = String(payload.targetUserId || "");
            const target = spy.players.find((x) => x.userId === targetId && x.alive);
            if (!target) return;
            spy.votedBy.push(uid);
            target.votes += 1;

            // Bots also vote for a non-bot or random suspect to resolve fast
            spy.players.forEach((b) => {
              if (b.isBot && b.alive) {
                const cands = spy.players.filter((c) => c.alive && c.userId !== b.userId);
                const pick = cands[crypto.randomInt(0, cands.length)];
                if (pick) pick.votes += 1;
              }
            });

            const sorted = [...spy.players.filter((x) => x.alive)].sort((a, b) => b.votes - a.votes);
            const eliminated = sorted[0];
            if (eliminated) {
              eliminated.alive = false;
              spy.phase = "result";
              room.gameState.status = "finished";
              const spyCaught = eliminated.role === "spy";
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
            return;
          }
        }

        // Space Werewolf actions
        if (room.gameState.activeGame === "space_werewolf" && room.gameState.spaceWerewolf) {
          const sw = room.gameState.spaceWerewolf;
          if (action === "sw:night_action" && sw.phase === "night") {
            if (room.auxTimer) {
              clearTimeout(room.auxTimer);
              room.auxTimer = undefined;
            }
            const me = sw.players.find((p) => p.userId === uid);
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
            sw.phase = "voting";
            sw.endsAt = Date.now() + 30000;
            room.gameState.summaryText = "इमरजेंसी मीटिंग! चर्चा करें और Killer को वोट करके बाहर करें।";
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }

          if (action === "sw:vote" && sw.phase === "voting") {
            if (sw.votedBy.includes(uid)) return;
            const targetSeat = Number(payload.targetSeatNo);
            const target = sw.players.find((p) => p.seatNo === targetSeat && p.alive);
            if (!target) return;
            sw.votedBy.push(uid);
            target.votes += 1;

            sw.players.forEach((b) => {
              if (b.isBot && b.alive) {
                const cands = sw.players.filter((c) => c.alive && c.userId !== b.userId);
                const pick = cands[crypto.randomInt(0, cands.length)];
                if (pick) pick.votes += 1;
              }
            });

            const topSuspect = [...sw.players.filter((p) => p.alive)].sort((a, b) => b.votes - a.votes)[0];
            if (topSuspect) {
              topSuspect.alive = false;
              const killerDead = topSuspect.role === "killer";
              if (killerDead || sw.players.filter((p) => p.alive).length <= 3) {
                if (room.auxTimer) {
                  clearTimeout(room.auxTimer);
                  room.auxTimer = undefined;
                }
                sw.phase = "result";
                room.gameState.status = "finished";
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
                room.auxTimer = setTimeout(() => {
                  const swCurr = room.gameState.spaceWerewolf;
                  if (room.gameState.activeGame !== "space_werewolf" || room.gameState.status !== "playing" || !swCurr || swCurr.phase !== "night") {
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
                  swCurr.phase = "voting";
                  swCurr.endsAt = Date.now() + 30000;
                  room.gameState.summaryText = "⏰ इमरजेंसी मीटिंग! चर्चा करें और Killer को वोट करें।";
                  broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
                }, 30000);
              }
            }
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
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
            room.gameState.summaryText = `🎤 ${prog.fullName} ने माइक थाम लिया है — "${song.title}"`;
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
              gb.players.W = {
                userId: "BOT_GOBANG",
                fullName: "Master AI",
                level: 9,
                rankTitle: "Arena Master",
              };
              room.gameState.status = "playing";
              room.gameState.summaryText = `मैच शुरू vs Master AI! ${gb.players.B?.fullName} (Black) की चाल`;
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
              if (nextP?.userId === "BOT_GOBANG") {
                // Bot replies nearby to lastMove or center
                const empty = gb.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
                const near = empty.filter((i) => Math.abs((i % gb.size) - (idx % gb.size)) <= 2 && Math.abs(Math.floor(i / gb.size) - Math.floor(idx / gb.size)) <= 2);
                const botCell = near.length > 0 ? near[crypto.randomInt(0, near.length)] : empty[crypto.randomInt(0, empty.length)];
                if (botCell !== undefined) {
                  gb.board[botCell] = "W";
                  gb.lastMove = botCell;
                  const botWin = checkGobangWin(gb.board, gb.size);
                  if (botWin) {
                    gb.winningCells = botWin;
                    room.gameState.status = "finished";
                    room.gameState.winnerName = nextP.fullName;
                    room.gameState.summaryText = "🤖 Master AI ने 5-in-a-Row पूरा किया!";
                    const r = awardPlayerProgress(uid, { xpDelta: 20, coinsDelta: 15, isGamePlayed: true });
                    broadcastPlayerGrowth(uid, r.leveledUp);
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

        // Tic-Tac-Toe actions (with Bot Support!)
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
              ttt.players.O = { userId: "BOT_TTT", fullName: "IOIS AI Bot", level: 6, rankTitle: "Squad Bot" };
              room.gameState.status = "playing";
              room.gameState.summaryText = `मैच शुरू vs IOIS Bot! ${ttt.players.X?.fullName} (X) की चाल`;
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
              if (other && other.userId !== "BOT_TTT") {
                const loseRes = awardPlayerProgress(other.userId, { xpDelta: 15, coinsDelta: 10, isGamePlayed: true });
                broadcastPlayerGrowth(other.userId, loseRes.leveledUp);
              }
              broadcastLeaderboard();
            } else if (ttt.board.every((c) => c !== null)) {
              room.gameState.status = "finished";
              room.gameState.summaryText = "🤝 मैच बराबरी (Draw) पर समाप्त हुआ! (+25 XP)";
              [ttt.players.X, ttt.players.O].forEach((pl) => {
                if (pl && pl.userId !== "BOT_TTT") {
                  const r = awardPlayerProgress(pl.userId, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
                  broadcastPlayerGrowth(pl.userId, r.leveledUp);
                }
              });
              broadcastLeaderboard();
            } else {
              ttt.turn = currentMark === "X" ? "O" : "X";
              const nextP = ttt.players[ttt.turn];
              if (nextP?.userId === "BOT_TTT") {
                const empty = ttt.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
                const pick = empty.includes(4) ? 4 : empty[crypto.randomInt(0, empty.length)];
                ttt.board[pick] = "O";
                const botWin = checkTtt();
                if (botWin) {
                  ttt.winningLine = botWin;
                  room.gameState.status = "finished";
                  room.gameState.winnerName = "IOIS AI Bot";
                  room.gameState.summaryText = "🤖 IOIS Bot जीत गया — फिर से कोशिश करें!";
                  const r = awardPlayerProgress(uid, { xpDelta: 15, coinsDelta: 10, isGamePlayed: true });
                  broadcastPlayerGrowth(uid, r.leveledUp);
                } else if (ttt.board.every((c) => c !== null)) {
                  room.gameState.status = "finished";
                  room.gameState.summaryText = "🤝 बराबरी (Draw)! (+25 XP)";
                  const r = awardPlayerProgress(uid, { xpDelta: 25, coinsDelta: 20, isGamePlayed: true });
                  broadcastPlayerGrowth(uid, r.leveledUp);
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

        // Ludo Dice Sprint (with Bot join support!)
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
            return;
          }

          if (action === "dice:bot_join") {
            while (dice.players.length < 3) {
              const bName = BOT_NAMES[dice.players.length % BOT_NAMES.length];
              dice.players.push({
                userId: `BOT_LUDO_${dice.players.length}`,
                fullName: `${bName} (Bot)`,
                color: colors[dice.players.length] || "#a855f7",
                position: 0,
                lastRoll: null,
                isBot: true,
              });
            }
            room.gameState.status = "playing";
            room.gameState.summaryText = `${dice.players[dice.turnIndex].fullName} की बारी — पासा फेंकें!`;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
            return;
          }

          if (action === "dice:begin" && dice.players.length >= 1) {
            room.gameState.status = "playing";
            room.gameState.summaryText = `${dice.players[dice.turnIndex].fullName} की बारी — पासा फेंकें!`;
            broadcastToRoom(room.roomId, "room:state", serializeRoomDetail(room));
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
      }
    });

    ws.on("close", () => {
      leaveCurrentRoom(ws);
      const client = socketToClient.get(ws);
      if (client?.userId && userSockets.has(client.userId)) {
        userSockets.get(client.userId)?.delete(ws);
      }
      socketToClient.delete(ws);
    });
  });

  // =========================================================================
  // REST Endpoints
  // =========================================================================
  const soloCooldowns = new Map<string, number>();

  app.get("/api/gaming/bootstrap", (req: Request, res: Response) => {
    const uid = String(req.query.userId || "").trim().toUpperCase();
    const playerStats = uid ? ensurePlayerProgress(uid) : null;
    const today = getTodayISTDateStr();
    return res.json({
      success: true,
      leaderboard: getLeaderboard(30),
      rooms: Array.from(rooms.values())
        .filter((r) => !r.isPrivate)
        .map(serializeRoomSummary),
      playerStats,
      tasks: playerStats ? buildTasksForPlayer(playerStats) : [],
      canDailyCheckIn: playerStats ? playerStats.lastCheckInDate !== today : false,
      canDailySpin: playerStats ? playerStats.lastSpinDate !== today : false,
      gifts: PARTY_GIFT_CATALOG,
    });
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
    if (!uid) {
      return res.status(400).json({ success: false, error: "लॉगिन आवश्यक है।" });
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
    if (!uid || !taskId) {
      return res.status(400).json({ success: false, error: "अमान्य अनुरोध।" });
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
    const updated = awardPlayerProgress(uid, {
      xpDelta: target.rewardXp,
      coinsDelta: target.rewardCoins,
    });
    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();
    return res.json({
      success: true,
      progress: updated.progress,
      tasks: buildTasksForPlayer(updated.progress),
      leveledUp: updated.leveledUp,
    });
  });

  app.post("/api/gaming/daily-checkin", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid) {
      return res.status(400).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const users = hooks.loadUsers();
    const userExists = users.some((u) => u?.userId && String(u.userId).toUpperCase() === uid);
    if (!userExists) {
      return res.status(404).json({ success: false, error: "उपयोगकर्ता खाता नहीं मिला।" });
    }

    const record = ensurePlayerProgress(uid);
    const today = getTodayISTDateStr();
    if (record.lastCheckInDate === today) {
      return res.status(409).json({
        success: false,
        error: "आप आज का डेली बोनस पहले ही प्राप्त कर चुके हैं। कल पुनः प्रयास करें!",
        progress: record,
      });
    }

    record.streakDays = (record.streakDays || 0) + 1;
    record.lastCheckInDate = today;
    const bonusCoins = Math.min(120, 25 + record.streakDays * 10);
    const bonusXp = 45;
    const updated = awardPlayerProgress(uid, {
      xpDelta: bonusXp,
      coinsDelta: bonusCoins,
      badge: record.streakDays >= 3 ? "streak_3_days" : undefined,
    });

    broadcastPlayerGrowth(uid, updated.leveledUp);
    broadcastLeaderboard();

    return res.json({
      success: true,
      bonusXp,
      bonusCoins,
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      tasks: buildTasksForPlayer(updated.progress),
      leaderboard: getLeaderboard(25),
    });
  });

  app.post("/api/gaming/lucky-spin", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid) {
      return res.status(400).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const users = hooks.loadUsers();
    const userExists = users.some((u) => u?.userId && String(u.userId).toUpperCase() === uid);
    if (!userExists) {
      return res.status(404).json({ success: false, error: "उपयोगकर्ता खाता नहीं मिला।" });
    }

    const record = ensurePlayerProgress(uid);
    const today = getTodayISTDateStr();
    if (record.lastSpinDate === today) {
      return res.status(409).json({
        success: false,
        error: "आज का फ्री लकी स्पिन पहले ही उपयोग हो चुका है। कल दोबारा स्पिन करें!",
        progress: record,
      });
    }

    const spinPrizes = [
      { label: "+20 Coins", coins: 20, xp: 10 },
      { label: "+35 Coins", coins: 35, xp: 15 },
      { label: "+50 XP", coins: 15, xp: 50 },
      { label: "+60 Coins", coins: 60, xp: 20 },
      { label: "+25 Coins", coins: 25, xp: 20 },
      { label: "+85 Coins", coins: 85, xp: 25 },
      { label: "+40 Coins + 40 XP", coins: 40, xp: 40 },
      { label: "JACKPOT +120!", coins: 120, xp: 60 },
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

    return res.json({
      success: true,
      segmentIndex,
      prize,
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      tasks: buildTasksForPlayer(updated.progress),
      leaderboard: getLeaderboard(25),
    });
  });

  app.post("/api/gaming/free-coin-refill", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid) {
      return res.status(400).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const record = ensurePlayerProgress(uid);
    if (record.coins >= 40) {
      return res.status(400).json({
        success: false,
        error: "फ्री रिफिल केवल तब मिलता है जब Coins 40 से कम हों।",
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
    if (!uid) {
      return res.status(400).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }

    const lastAt = soloCooldowns.get(uid) || 0;
    if (Date.now() - lastAt < 5000) {
      return res.status(429).json({
        success: false,
        error: "कृपया अगले राउंड से पहले 5 सेकंड प्रतीक्षा करें।",
      });
    }
    soloCooldowns.set(uid, Date.now());

    const xpEarned = Math.max(15, Math.min(50, Math.round(score / 7) + 15));
    const coinsEarned = Math.max(10, Math.min(40, Math.round(score / 10) + 10));
    const updated = awardPlayerProgress(uid, {
      xpDelta: xpEarned,
      coinsDelta: coinsEarned,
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

    return res.json({
      success: true,
      xpEarned,
      coinsEarned,
      leveledUp: updated.leveledUp,
      progress: updated.progress,
      tasks: buildTasksForPlayer(updated.progress),
      leaderboard: getLeaderboard(25),
    });
  });

  return {
    ensurePlayerProgress,
    awardPlayerProgress,
    getLeaderboard,
  };
}
