import { AvatarPreset } from '../types/playHub';

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'NP', name: 'Nepal', flag: '🇳🇵' },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩' },
  { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦' },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭' },
];

export const getCountryFlag = (countryName?: string): string => {
  if (!countryName) return '🇮🇳';
  const clean = countryName.toLowerCase();
  const hit = COUNTRY_OPTIONS.find(
    (c) => clean.includes(c.name.toLowerCase()) || c.code.toLowerCase() === clean
  );
  return hit?.flag || '🇮🇳';
};

export interface LuckyIdOption {
  id: string;
  label: string;
  tier: string;
  costCoins: number;
  gradient: string;
}

export const LUCKY_ID_CATALOG: LuckyIdOption[] = [
  { id: '272874', label: '272874', tier: 'Starter Lucky ID', costCoins: 0, gradient: 'from-sky-500 to-cyan-500' },
  { id: '777788', label: '777788', tier: 'Triple Fortune ID', costCoins: 0, gradient: 'from-indigo-500 to-purple-600' },
  { id: '100001', label: '100001', tier: 'Mirror Royal ID', costCoins: 120, gradient: 'from-emerald-500 to-teal-600' },
  { id: '520520', label: '520520', tier: 'Love Forever ID', costCoins: 200, gradient: 'from-pink-500 to-rose-600' },
  { id: '888888', label: '888888', tier: 'Golden Sovereign ID', costCoins: 350, gradient: 'from-amber-400 to-orange-600' },
  { id: '999999', label: '999999', tier: 'Emperor Legend ID', costCoins: 500, gradient: 'from-yellow-400 via-amber-500 to-rose-600' },
];

export const FRIEND_PRICE_TAGS: Array<{ value: number; label: string; vipOnly?: boolean }> = [
  { value: 0, label: 'Free' },
  { value: 1, label: '1 Flower 🌸' },
  { value: 5, label: '5 Flowers 🌸' },
  { value: 20, label: '20 Flowers 🌸' },
  { value: 100, label: '100 Flowers 🌸' },
  { value: 500, label: '500 Flowers 🌸', vipOnly: true },
  { value: 2000, label: '2000 Flowers 🌸', vipOnly: true },
  { value: 10000, label: '10000 Flowers 🌸', vipOnly: true },
];

export const AVATAR_PRESET_CHOICES: Array<{ id: string; label: string; gender?: 'female' | 'male'; preset: AvatarPreset }> = [
  {
    id: 'queen_rose',
    label: 'Ananya Princess',
    gender: 'female',
    preset: { style: 'queen', hairColor: '#451a03', shirtColor: '#ec4899', accessory: 'crown', bg: '#fce7f3' },
  },
  {
    id: 'star_cutie',
    label: 'Kavya Star',
    gender: 'female',
    preset: { style: 'star', hairColor: '#7c2d12', shirtColor: '#8b5cf6', accessory: 'none', bg: '#ede9fe' },
  },
  {
    id: 'cool_hero',
    label: 'Aarav Cool',
    gender: 'male',
    preset: { style: 'cool', hairColor: '#1e293b', shirtColor: '#0284c7', accessory: 'glasses', bg: '#dbeafe' },
  },
  {
    id: 'cyber_pro',
    label: 'Cyber Gamer',
    gender: 'male',
    preset: { style: 'cyber', hairColor: '#312e81', shirtColor: '#10b981', accessory: 'headphones', bg: '#d1fae5' },
  },
  {
    id: 'detective_ace',
    label: 'Spy Ace',
    gender: 'male',
    preset: { style: 'detective', hairColor: '#334155', shirtColor: '#475569', accessory: 'hat', bg: '#fef3c7' },
  },
  {
    id: 'classic_charm',
    label: 'Sweet Buddy',
    gender: 'female',
    preset: { style: 'classic', hairColor: '#27272a', shirtColor: '#f43f5e', accessory: 'none', bg: '#ffe4e6' },
  },
];

export const OFFICIAL_UPI_RECEIVER = {
  upiId: '8877490845@spicepay',
  payeeName: 'Vikas Kumar',
};

export interface CoinTierMetaInfo {
  tier: 'silver' | 'gold' | 'diamond';
  title: string;
  shortName: string;
  roleTitleHi: string;
  roleDescHi: string;
  buyCoinsPerInr: number;
  sellInrPerCoin: number;
  minSellCoins: number;
  accentGradient: string;
  badgeColor: string;
  useCases: string[];
}

export const COIN_TIER_META: Record<'silver' | 'gold' | 'diamond', CoinTierMetaInfo> = {
  gold: {
    tier: 'gold',
    title: 'IOIS Gold Coins',
    shortName: 'Gold',
    roleTitleHi: 'Gift Send & Receive + Live Party Economy',
    roleDescHi: 'वॉइस रूम व Gift Wall पर गिफ्ट भेजने, रिसीव करने, Red Packets और Guard Protection की मुख्य मुद्रा।',
    buyCoinsPerInr: 8,
    sellInrPerCoin: 0.09,
    minSellCoins: 500,
    accentGradient: 'from-amber-500 via-orange-500 to-rose-600',
    badgeColor: 'text-amber-300',
    useCases: [
      '🎁 Send & Receive Live Room & Gift Wall Gifts',
      '🧧 Voice Room Red Packets & Party Games',
      '🛡️ Friend Guard Protection & Love Tokens',
    ],
  },
  silver: {
    tier: 'silver',
    title: 'IOIS Silver Coins',
    shortName: 'Silver',
    roleTitleHi: 'Family Coins + Giftcards + Boutique Utility',
    roleDescHi: 'Family Coins खरीदने, redeemable IOIS Giftcards बनाने और प्रोफाइल फ्रेम्स/बबल्स/फंक्शन कार्ड्स के लिए।',
    buyCoinsPerInr: 12,
    sellInrPerCoin: 0.06,
    minSellCoins: 600,
    accentGradient: 'from-slate-500 via-slate-600 to-slate-800',
    badgeColor: 'text-slate-200',
    useCases: [
      '🏰 Instant Convert Silver → Family Coins (1:2 Rate)',
      '🎫 Buy & Share Redeemable IOIS Giftcards',
      '🖼️ Frames, Chat Bubbles, Single Rings & Function Cards',
    ],
  },
  diamond: {
    tier: 'diamond',
    title: 'IOIS Diamond Coins',
    shortName: 'Diamond',
    roleTitleHi: 'Royal VIP 1–11 + Luxury Mounts + High-Value Trade',
    roleDescHi: 'Royal VIP 1–11 अनलॉक करने, लग्ज़री Mounts/Entrances, 1:10 Gold एक्सचेंज और प्रीमियम कैशआउट के लिए।',
    buyCoinsPerInr: 2,
    sellInrPerCoin: 0.42,
    minSellCoins: 100,
    accentGradient: 'from-cyan-500 via-sky-600 to-indigo-800',
    badgeColor: 'text-cyan-300',
    useCases: [
      '👑 Activate Royal VIP 1–11 Privileges & Daily Bonus',
      '🏎️ Luxury Mounts, Thunder Entrances & Diamond Orbit',
      '💱 Convert 1 Diamond → 10 Gold or High-Value Sell',
    ],
  },
};

export interface CoinRechargePackItem {
  id: string;
  gold: number;
  inr: number;
  charms: number;
  broadcast: boolean;
  tier: 'silver' | 'gold' | 'diamond';
  tierLabel: string;
}

export const GOLD_RECHARGE_PACKS: CoinRechargePackItem[] = [
  { id: 'silver_600', gold: 600, inr: 49, charms: 15, broadcast: false, tier: 'silver', tierLabel: 'IOIS Silver' },
  { id: 'silver_1500', gold: 1500, inr: 119, charms: 40, broadcast: false, tier: 'silver', tierLabel: 'IOIS Silver' },
  { id: 'silver_3600', gold: 3600, inr: 279, charms: 95, broadcast: false, tier: 'silver', tierLabel: 'IOIS Silver' },
  { id: 'gold_300', gold: 300, inr: 49, charms: 20, broadcast: false, tier: 'gold', tierLabel: 'IOIS Gold' },
  { id: 'gold_1800', gold: 1800, inr: 249, charms: 110, broadcast: false, tier: 'gold', tierLabel: 'IOIS Gold' },
  { id: 'gold_5000', gold: 5000, inr: 599, charms: 300, broadcast: true, tier: 'gold', tierLabel: 'IOIS Gold' },
  { id: 'diamond_150', gold: 150, inr: 79, charms: 60, broadcast: false, tier: 'diamond', tierLabel: 'IOIS Diamond' },
  { id: 'diamond_600', gold: 600, inr: 299, charms: 260, broadcast: false, tier: 'diamond', tierLabel: 'IOIS Diamond' },
  { id: 'diamond_2500', gold: 2500, inr: 1199, charms: 1200, broadcast: true, tier: 'diamond', tierLabel: 'IOIS Diamond' },
];

export const IOIS_GIFTCARD_PACKS: Array<{
  id: string;
  title: string;
  costSilverCoins: number;
  rewardGoldCoins: number;
  rewardFamilyCoins: number;
  badge: string;
  gradient: string;
}> = [
  {
    id: 'gc_silver_starter',
    title: 'IOIS Welcome Giftcard',
    costSilverCoins: 150,
    rewardGoldCoins: 80,
    rewardFamilyCoins: 120,
    badge: 'Popular',
    gradient: 'from-slate-600 via-slate-700 to-sky-800',
  },
  {
    id: 'gc_family_feast',
    title: 'Family Glory Giftcard',
    costSilverCoins: 400,
    rewardGoldCoins: 220,
    rewardFamilyCoins: 450,
    badge: 'Best Value',
    gradient: 'from-emerald-600 via-teal-700 to-cyan-800',
  },
  {
    id: 'gc_royal_celebration',
    title: 'Royal Celebration Giftcard',
    costSilverCoins: 900,
    rewardGoldCoins: 550,
    rewardFamilyCoins: 1100,
    badge: 'Super Gift',
    gradient: 'from-indigo-600 via-purple-700 to-amber-600',
  },
];

export interface EventCenterItem {
  id: string;
  section: 'bonus' | 'recommend';
  ribbon: string;
  ribbonColor: string;
  title: string;
  subtitle: string;
  rewardCoins: number;
  rewardCharms: number;
  rewardTokens?: number;
  gradient: string;
  icon: string;
  actionType?: 'weekly' | 'shop' | 'claim';
  description: string;
}

export const EVENT_CENTER_ITEMS: EventCenterItem[] = [
  {
    id: 'hall_of_fame',
    section: 'bonus',
    ribbon: 'Annual',
    ribbonColor: 'bg-sky-600',
    title: 'Hall of Fame',
    subtitle: 'Crowned for the Glory, Your Moments of Honor!',
    rewardCoins: 80,
    rewardCharms: 15,
    gradient: 'from-slate-900 via-amber-900/70 to-stone-900',
    icon: '🏛️',
    description: 'साल के टॉप चैंपियंस में अपना नाम दर्ज करें और VIP हॉल ऑफ फेम पास बोनस प्राप्त करें।',
  },
  {
    id: 'road_to_glory',
    section: 'bonus',
    ribbon: 'Event',
    ribbonColor: 'bg-rose-600',
    title: 'Road to Glory',
    subtitle: 'Build consumption & charm treasures',
    rewardCoins: 120,
    rewardCharms: 20,
    gradient: 'from-indigo-950 via-purple-900 to-slate-900',
    icon: '👑',
    description: 'वॉइस रूम और गेम्स में सक्रिय रहकर Road to Glory माइलस्टोन इनाम पाएं।',
  },
  {
    id: 'great_deals',
    section: 'bonus',
    ribbon: 'Recharge',
    ribbonColor: 'bg-rose-600',
    title: 'Great Deals',
    subtitle: 'IOIS Coins + Exclusive Club Privileges',
    rewardCoins: 100,
    rewardCharms: 0,
    rewardTokens: 12,
    gradient: 'from-slate-950 via-violet-950 to-amber-950',
    icon: '💳',
    actionType: 'shop',
    description: 'स्पेशल IOIS Coins कार्ड और Club Token सुपर चेक-इन प्रिविलेज अनलॉक करें।',
  },
  {
    id: 'adventure_7day',
    section: 'bonus',
    ribbon: 'Newbie',
    ribbonColor: 'bg-red-600',
    title: '7-Day IOIS Adventure',
    subtitle: 'FREE Rewards For U · Daily Mystery Gift!',
    rewardCoins: 90,
    rewardCharms: 0,
    gradient: 'from-rose-900 via-pink-800 to-amber-800',
    icon: '🎁',
    actionType: 'weekly',
    description: '7 दिनों तक लगातार चेक-इन करें और 7वें दिन Mystery Jackpot Chest खोलें!',
  },
  {
    id: 'first_recharge_benefits',
    section: 'bonus',
    ribbon: 'Bonus',
    ribbonColor: 'bg-cyan-600',
    title: 'First Recharge Benefits',
    subtitle: 'Worth 1,400 IOIS Coins + Visitor Logbook + Love U',
    rewardCoins: 150,
    rewardCharms: 25,
    gradient: 'from-cyan-500 via-sky-500 to-teal-500',
    icon: '💎',
    actionType: 'shop',
    description: 'पहली बार 600 IOIS Coins या अधिक रिचार्ज करने पर 1,400 IOIS Coins वैल्यू के एक्स्ट्रा लाभ पाएं।',
  },
  {
    id: 'blessing_drop_king',
    section: 'recommend',
    ribbon: 'Voice Room',
    ribbonColor: 'bg-amber-600',
    title: 'Blessing Drop King!',
    subtitle: 'Host a Blessing Drop Event to win Lucky Avatar Frame!',
    rewardCoins: 110,
    rewardCharms: 40,
    gradient: 'from-amber-400 via-yellow-500 to-orange-500',
    icon: '✨',
    description: 'लाइव वॉइस रूम में Blessing Drop व गिफ्ट्स होस्ट करें और रूम चैंपियन बनें।',
  },
  {
    id: 'rise_of_family',
    section: 'recommend',
    ribbon: 'Family',
    ribbonColor: 'bg-blue-600',
    title: 'Rise of the Family',
    subtitle: 'Build Territories, Earn Rewards',
    rewardCoins: 130,
    rewardCharms: 0,
    rewardTokens: 15,
    gradient: 'from-slate-900 via-slate-800 to-amber-900',
    icon: '🏰',
    description: 'अपने दोस्तों और क्लैन के साथ फैमिली स्कोर बढ़ाएं और एक्सक्लूसिव बैज जीतें।',
  },
  {
    id: 'call_of_falcon',
    section: 'recommend',
    ribbon: 'Exclusive',
    ribbonColor: 'bg-blue-700',
    title: 'Call of Falcon',
    subtitle: 'Royal Destiny Mount & Entrance Effects',
    rewardCoins: 140,
    rewardCharms: 35,
    gradient: 'from-amber-900 via-stone-800 to-slate-950',
    icon: '🦅',
    description: 'Falcon रॉयल एंट्री और कलेक्टेबल अवतार फ्रेम कलेक्शन अनलॉक करें।',
  },
  {
    id: 'premium_destiny',
    section: 'recommend',
    ribbon: 'Weekly',
    ribbonColor: 'bg-indigo-600',
    title: 'Premium Destiny Chosen',
    subtitle: 'Golden Angel Crest & Blessing Chest',
    rewardCoins: 120,
    rewardCharms: 30,
    gradient: 'from-amber-200 via-amber-400 to-orange-400',
    icon: '🏆',
    description: 'साप्ताहिक डेस्टिनी चैंपियन रैंकिंग में शामिल होकर गोल्डन ट्रॉफी पाएं।',
  },
  {
    id: 'treasure_gallery',
    section: 'recommend',
    ribbon: 'Lite Event',
    ribbonColor: 'bg-blue-600',
    title: 'Treasure Gallery',
    subtitle: 'Limited-edition gifts updated every week!',
    rewardCoins: 95,
    rewardCharms: 25,
    gradient: 'from-blue-950 via-indigo-900 to-cyan-900',
    icon: '💍',
    description: 'हर सप्ताह नए लिमिटेड-एडिशन गिफ्ट्स कलेक्ट करें और Gift Wall सजाएं।',
  },
  {
    id: 'deep_legend',
    section: 'recommend',
    ribbon: 'Exclusive',
    ribbonColor: 'bg-sky-700',
    title: 'Deep Legend',
    subtitle: 'Ocean Pearl Entrance & Guardian Wings',
    rewardCoins: 110,
    rewardCharms: 0,
    gradient: 'from-cyan-950 via-blue-900 to-teal-900',
    icon: '🐋',
    description: 'डीप ओशन कलेक्टिबल्स और साप्ताहिक कॉइन मिशन पूरा करें।',
  },
  {
    id: 'weekly_pk_king_queen',
    section: 'recommend',
    ribbon: 'PK',
    ribbonColor: 'bg-purple-600',
    title: 'Weekly PK King vs Queen',
    subtitle: 'Most Charming Player of the Week',
    rewardCoins: 160,
    rewardCharms: 50,
    gradient: 'from-indigo-950 via-violet-900 to-amber-800',
    icon: '⚔️',
    description: 'साप्ताहिक PK मुकाबले में अधिकतम Charms जीतकर King/Queen ताज पहनें।',
  },
  {
    id: 'official_pk_king_queen',
    section: 'recommend',
    ribbon: 'PK',
    ribbonColor: 'bg-indigo-600',
    title: 'Official PK King vs Queen',
    subtitle: 'Most Popular Player on Official Stage',
    rewardCoins: 180,
    rewardCharms: 60,
    gradient: 'from-blue-950 via-indigo-800 to-rose-900',
    icon: '🌟',
    description: 'ऑफिशियल वॉइस पार्टी स्टेज पर गिफ्ट्स और पॉपुलैरिटी से टॉप रैंक जीतें।',
  },
  {
    id: 'gold_tycoon',
    section: 'recommend',
    ribbon: 'Recharge',
    ribbonColor: 'bg-rose-600',
    title: 'IOIS Coins Tycoon',
    subtitle: 'Accumulate IOIS Coins & Unlock Tycoon Crests',
    rewardCoins: 150,
    rewardCharms: 0,
    rewardTokens: 10,
    gradient: 'from-stone-950 via-amber-900 to-yellow-800',
    icon: '💰',
    description: 'IOIS Coins जमा करें और IOIS Coins Tycoon रैंकिंग के खास पुरस्कार प्राप्त करें।',
  },
];

export const RANKING_RULES_SECTIONS = [
  {
    title: 'Popularity Rankings',
    items: [
      '1. The Popularity Rankings are based on the player charm value during the period, showing top 50 players.',
      '2. Daily Top 1 player is recorded in the IOIS Celebrity Stage permanently.',
      '3. Daily Top 10 receive end-of-day title rewards:',
      '   • Rank 1: Title of "All Eyes On" (7 days) + 10% Charm Boost',
      '   • Rank 2–3: Title of "Popular Idol" (3 days)',
      '   • Rank 4–10: Title of "Rising Star" (1 day)',
      '4. Daily Top 1 also unlocks the "Super Star" crest for 7 days.',
    ],
  },
  {
    title: 'VIP Rankings',
    items: [
      '1. VIP Rankings are ranked by growth points (XP + IOIS Coins wealth score) during the period.',
      '2. Daily Top 1 player is highlighted on the IOIS Hall of Fame.',
      '3. Daily Top 10 Rewards:',
      '   • Rank 1: Title of "Shining King" (7 days)',
      '   • Rank 2–3: Title of "Shining Master" (3 days)',
      '   • Rank 4–10: Title of "Shining Star" (1 day)',
    ],
  },
  {
    title: 'Couple & BFF Rankings',
    items: [
      '1. Couple & BFF Rankings are based on Love Points and Friend Intimacy earned from Relationship Tags & Gifts.',
      '2. Gifting between bonded BFFs (Bro & Sis, Besties, Bro, Confidant, Partner) boosts intimacy.',
      '3. Weekly Top 1 Couple/Pair earns the "Soulmate" & "Swan Lake" Avatar Frame for 7 days.',
      '4. Blessing Rankings combine total charm values received in Voice Rooms & Party Gifts.',
    ],
  },
  {
    title: 'Voice Room Rankings',
    items: [
      '1. Voice Rooms are ranked by active popularity: playing games, staying on mic seats, and sending gifts.',
      '2. Stay in an active Voice Room for 5 minutes: Room Popularity +1.',
      '3. Every gift sent in the Voice Room boosts Room Popularity & Host Blessing.',
      '4. Daily Top 1 Room Host unlocks the exclusive "Hot Champion" 3D Stage Theme.',
    ],
  },
  {
    title: 'KBC & Family Rankings',
    items: [
      '1. KBC Rankings track live quiz victories, Hot Seat streaks, and total IOIS Coins earned.',
      '2. Family Rankings track total squad activity across Draw & Guess, Who\'s the Spy, Ludo & KBC.',
      '3. Weekly Top 1 Family earns a 7-day Family Crest decoration.',
    ],
  },
  {
    title: '3D Profile Showcase Rankings',
    items: [
      '1. Profile Showcase Rankings combine badges unlocked, Moments posted, and Blessing Score.',
      '2. Setting a Lucky ID or 3D Profile Display increases visibility across the Explore feed.',
    ],
  },
];
