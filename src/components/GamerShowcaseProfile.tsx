import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  Flame,
  Gift,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  MoreHorizontal,
  Palette,
  Plus,
  QrCode,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  AvatarPreset,
  GamerProgressClient,
  MomentPostItem,
  RelationshipRecord,
  RelationshipTag,
} from '../types/playHub';
import { getProfileFrameById } from '../data/profileFramesData';
import { DEFAULT_AVATAR_SVG } from '../utils/defaultAvatar';
import { getAuthHeaders } from '../services/userService';
import { getCountryFlag } from '../data/playCountries';
import { AvatarCharacter, DEFAULT_AVATAR } from './play/PlayArtworks';

interface AchievementEmblem {
  id: string;
  label: string;
  icon: string;
  gradient: string;
  textClass: string;
  borderClass: string;
  unlocked: boolean;
  hint: string;
}

export interface PeerCandidateItem {
  userId: string;
  fullName: string;
  photoUrl?: string;
  avatarPreset?: AvatarPreset;
  level?: number;
}

export interface GamerShowcaseProfileProps {
  user: UserProfile;
  gamerStats?: Partial<GamerProgressClient> | null;
  moments?: MomentPostItem[];
  profileViews?: number;
  profileLikes?: number;
  likedByMe?: boolean;
  isPeerOnline?: boolean;
  isOwnProfile?: boolean;
  friendshipState?: 'none' | 'friends' | 'sent' | 'received';
  actionBusy?: boolean;
  giftSummary?: Array<{ giftId: string; giftLabel: string; giftIcon: string; count: number }>;
  availablePeers?: PeerCandidateItem[];
  onBack?: () => void;
  onShareProfile?: () => void;
  onOpenPhotoLightbox?: () => void;
  onChangePhoto?: () => void;
  onOpenFrameStudio?: () => void;
  onEditProfile?: () => void;
  onOpenProfileStyle?: () => void;
  onOpenQrCard?: () => void;
  onSendGift?: () => void;
  onOpenChat?: () => void;
  onToggleLike?: () => void;
  onFriendAction?: (action: 'send' | 'accept' | 'cancel' | 'unfriend') => void;
  onSetRelationship?: (targetUserId: string, tag: RelationshipTag | null) => Promise<void> | void;
  onAssignGuard?: (guardUserId: string | null) => Promise<void> | void;
  onMomentsChange?: (nextMoments: MomentPostItem[]) => void;
  onOpenGamingClub?: () => void;
  onOpenGiftWall?: () => void;
  onOpenTitleShowroom?: () => void;
  onOpenFamily?: () => void;
  onOpenMyHome?: () => void;
  onOpenPlayShow?: () => void;
}

const BOND_OPTIONS: Array<{ tag: RelationshipTag; icon: string }> = [
  { tag: 'Bestie', icon: '👯‍♀️' },
  { tag: 'Crush', icon: '💘' },
  { tag: 'Partner', icon: '💞' },
  { tag: 'Royal Duo', icon: '👑' },
  { tag: 'Squad Mate', icon: '🎮' },
  { tag: 'Sibling', icon: '🫶' },
];

const BFF_SLOT_CONFIG: Array<{
  slotLabel: string;
  tag: RelationshipTag;
  fallbackTag?: RelationshipTag;
  icon: string;
  cardBg: string;
  titleColor: string;
}> = [
  {
    slotLabel: 'Bro & Sis',
    tag: 'Sibling',
    icon: '🍀',
    cardBg: 'from-amber-50 via-yellow-50 to-orange-50 border-amber-200/80',
    titleColor: 'text-amber-700',
  },
  {
    slotLabel: 'Besties',
    tag: 'Bestie',
    icon: '🎀',
    cardBg: 'from-amber-50 via-rose-50 to-pink-50 border-rose-200/80',
    titleColor: 'text-rose-700',
  },
  {
    slotLabel: 'Bro',
    tag: 'Squad Mate',
    icon: '🤜',
    cardBg: 'from-amber-50 via-orange-50 to-yellow-50 border-orange-200/80',
    titleColor: 'text-orange-700',
  },
  {
    slotLabel: 'Confidant',
    tag: 'Crush',
    fallbackTag: 'Partner',
    icon: '🧩',
    cardBg: 'from-amber-50 via-purple-50 to-indigo-50 border-purple-200/80',
    titleColor: 'text-purple-700',
  },
];

export const GamerShowcaseProfile: React.FC<GamerShowcaseProfileProps> = ({
  user,
  gamerStats,
  moments = [],
  profileViews = 0,
  profileLikes = 0,
  likedByMe = false,
  isPeerOnline = false,
  isOwnProfile = true,
  friendshipState = 'none',
  actionBusy = false,
  giftSummary,
  availablePeers = [],
  onBack,
  onShareProfile,
  onOpenPhotoLightbox,
  onChangePhoto,
  onOpenFrameStudio,
  onEditProfile,
  onOpenProfileStyle,
  onOpenQrCard,
  onSendGift,
  onOpenChat,
  onToggleLike,
  onFriendAction,
  onSetRelationship,
  onAssignGuard,
  onMomentsChange,
  onOpenGamingClub,
  onOpenGiftWall,
  onOpenTitleShowroom,
  onOpenFamily,
  onOpenMyHome,
  onOpenPlayShow,
}) => {
  const [heroSrc, setHeroSrc] = useState<string>(user.photoUrl?.trim() || DEFAULT_AVATAR_SVG);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [selectedEmblem, setSelectedEmblem] = useState<AchievementEmblem | null>(null);
  const [showMomentComposer, setShowMomentComposer] = useState(false);
  const [momentCaption, setMomentCaption] = useState('');
  const [momentImgUrl, setMomentImgUrl] = useState('');
  const [momentBusy, setMomentBusy] = useState(false);
  const [relBusy, setRelBusy] = useState<string | null>(null);
  const [guardBusy, setGuardBusy] = useState(false);
  const [showGiftWall, setShowGiftWall] = useState(false);
  const [showStatsPanel, setShowStatsPanel] = useState(false);
  const [heroPageOverride, setHeroPageOverride] = useState<'photo' | 'avatar' | null>(null);
  const [bffSlotPickerTag, setBffSlotPickerTag] = useState<RelationshipTag | null>(null);

  React.useEffect(() => {
    setHeroSrc(user.photoUrl?.trim() || DEFAULT_AVATAR_SVG);
  }, [user.photoUrl]);

  const level = Number(gamerStats?.level ?? user.gamerStats?.level ?? 1);
  const xp = Number(gamerStats?.xp ?? user.gamerStats?.xp ?? 50);
  const wins = Number(gamerStats?.wins ?? user.gamerStats?.wins ?? 0);
  const gamesPlayed = Number(gamerStats?.gamesPlayed ?? user.gamerStats?.gamesPlayed ?? 0);
  const coins = Number(gamerStats?.coins ?? user.gamerStats?.coins ?? 0);
  const charms = Number(gamerStats?.charms ?? user.gamerStats?.charms ?? 0);
  const streakDays = Number(gamerStats?.streakDays ?? user.gamerStats?.streakDays ?? 0);
  const voiceMinutes = Number(gamerStats?.voiceMinutes ?? user.gamerStats?.voiceMinutes ?? 0);
  const rankTitle = String(
    gamerStats?.activeTitle || user.activeTitle || gamerStats?.rankTitle || user.gamerStats?.rankTitle || 'Rookie Gamer'
  );
  const frame = getProfileFrameById(user.profileFrameId);
  const activeBonds = Object.values(gamerStats?.relationships || {}) as RelationshipRecord[];
  const partnerName = gamerStats?.partnerName || activeBonds[0]?.targetName || '';
  const blessingScore = charms + xp + wins * 25;
  const wealthScore = xp * 12 + coins * 5 + charms * 15;
  const countryLabel =
    gamerStats?.country || user.country || (user.state ? `${user.state}, India` : 'India');
  const countryFlag = getCountryFlag(countryLabel);
  const genderIsFemale =
    (gamerStats?.gender || user.gender || '').toLowerCase() === 'female';
  const signatureText =
    gamerStats?.signature || user.signature || gamerStats?.bio || user.bio || '';
  const displayId = gamerStats?.luckyId || user.luckyId || user.userId;
  const priceTagFlowers = Number(gamerStats?.priceTagFlowers ?? user.priceTagFlowers ?? 0);
  const profileStyle = gamerStats?.profileStyle || user.profileStyle || 'avatar_only';
  const avatarPreset = (gamerStats?.avatarPreset as AvatarPreset) || DEFAULT_AVATAR;

  const activeHeroMode: 'photo' | 'avatar' =
    heroPageOverride || (profileStyle === 'show_first' ? 'avatar' : 'photo');

  const computedGiftSummary = useMemo(() => {
    if (giftSummary && giftSummary.length > 0) return giftSummary;
    const map = new Map<string, { giftId: string; giftLabel: string; giftIcon: string; count: number }>();
    (gamerStats?.giftsReceived || []).forEach((g) => {
      const prev = map.get(g.giftId) || {
        giftId: g.giftId,
        giftLabel: g.giftLabel,
        giftIcon: g.giftIcon,
        count: 0,
      };
      prev.count += 1;
      map.set(g.giftId, prev);
    });
    return Array.from(map.values());
  }, [giftSummary, gamerStats?.giftsReceived]);

  const totalGiftsCount = computedGiftSummary.reduce((sum, item) => sum + item.count, 0);

  const emblems: AchievementEmblem[] = useMemo(() => {
    const ownedBadges = new Set(gamerStats?.badges || user.gamerStats?.badges || []);
    const primaryBond = activeBonds[0]?.tag;

    return [
      {
        id: 'collection_master',
        label: 'Collection Master',
        icon: '💎',
        gradient: 'from-pink-400 via-fuchsia-500 to-purple-500',
        textClass: 'text-white',
        borderClass: 'border-pink-300/70',
        unlocked: charms >= 20 || ownedBadges.has('popular_idol') || level >= 3,
        hint: 'गिफ्ट्स, चार्म्स और कलेक्टिबल्स से अनलॉक',
      },
      {
        id: 'all_eyes_on',
        label: 'All Eyes On',
        icon: '👑',
        gradient: 'from-violet-600 via-indigo-600 to-purple-500',
        textClass: 'text-white',
        borderClass: 'border-violet-300/70',
        unlocked: profileViews >= 5 || level >= 2 || isPeerOnline,
        hint: 'प्रोफाइल विज़िट और लाइव स्टेज प्रेज़ेंस से अनलॉक',
      },
      {
        id: 'high_noble',
        label: 'High Noble',
        icon: '🐯',
        gradient: 'from-sky-500 via-blue-600 to-indigo-600',
        textClass: 'text-white',
        borderClass: 'border-sky-300/70',
        unlocked: level >= 5 || ownedBadges.has('level_5_captain'),
        hint: 'Level 5+ हासिल करने पर अनलॉक',
      },
      {
        id: 'richie_rich',
        label: 'Richie Rich',
        icon: '🪙',
        gradient: 'from-amber-400 via-orange-400 to-yellow-500',
        textClass: 'text-slate-950',
        borderClass: 'border-amber-200',
        unlocked: coins >= 150 || user.selectedPlanId >= 3,
        hint: 'IOIS Coins वॉलेट व KBC जीत से अनलॉक',
      },
      {
        id: 'kbc_champ',
        label: 'KBC Champion',
        icon: '🏆',
        gradient: 'from-red-600 via-rose-600 to-amber-500',
        textClass: 'text-white',
        borderClass: 'border-rose-300/70',
        unlocked: wins >= 3 || ownedBadges.has('kbc_champion') || ownedBadges.has('five_wins_champ'),
        hint: 'मल्टीप्लेयर व KBC में जीत हासिल करें',
      },
      {
        id: 'kampai_party',
        label: 'Kampai Club',
        icon: '🥂',
        gradient: 'from-purple-400 via-fuchsia-400 to-sky-400',
        textClass: 'text-slate-950',
        borderClass: 'border-purple-200',
        unlocked: voiceMinutes >= 5 || streakDays >= 2,
        hint: 'वॉयस पार्टी रूम में सक्रिय रहने पर अनलॉक',
      },
      {
        id: 'vip_member',
        label: user.selectedPlanId > 0 ? 'VIP Premium' : 'Club VIP',
        icon: '⚜️',
        gradient: 'from-stone-800 via-amber-900 to-amber-700',
        textClass: 'text-amber-200',
        borderClass: 'border-amber-400/70',
        unlocked: user.selectedPlanId > 0 || level >= 4,
        hint: 'सक्रिय क्लब मेंबरशिप / VIP स्टेटस',
      },
      {
        id: 'soulmate_bond',
        label: primaryBond || 'Soulmate',
        icon: primaryBond === 'Royal Duo' ? '👑' : primaryBond === 'Bestie' ? '👯' : '💙',
        gradient: 'from-cyan-400 via-sky-500 to-blue-500',
        textClass: 'text-white',
        borderClass: 'border-cyan-200/80',
        unlocked: Boolean(primaryBond || partnerName),
        hint: activeBonds.length > 0 ? `${activeBonds[0].targetName} के साथ बॉन्ड` : 'Bestie / Partner टैग जोड़ें',
      },
      {
        id: 'streak_warlord',
        label: 'Squad Legend',
        icon: '🔥',
        gradient: 'from-orange-500 via-amber-500 to-red-500',
        textClass: 'text-white',
        borderClass: 'border-amber-200/70',
        unlocked: streakDays >= 3 || ownedBadges.has('streak_3_days'),
        hint: 'लगातार डेली स्ट्रीक बनाए रखने पर अनलॉक',
      },
      {
        id: 'love_attract',
        label: 'Charms Star',
        icon: '🌸',
        gradient: 'from-rose-400 via-pink-400 to-rose-300',
        textClass: 'text-white',
        borderClass: 'border-pink-200/80',
        unlocked: charms >= 10 || profileLikes >= 1,
        hint: 'चार्म्स और प्रोफाइल लाइक्स मिलने पर अनलॉक',
      },
    ];
  }, [
    gamerStats?.badges,
    user.gamerStats?.badges,
    user.selectedPlanId,
    activeBonds,
    charms,
    level,
    profileViews,
    isPeerOnline,
    coins,
    wins,
    voiceMinutes,
    streakDays,
    partnerName,
    profileLikes,
  ]);

  const handleCopyShare = () => {
    if (onShareProfile) {
      onShareProfile();
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
      return;
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ioisplatform.github.io';
    const handle = user.username ? user.username : user.userId;
    navigator.clipboard?.writeText(`${origin}/?u=${encodeURIComponent(handle)}`).then(() => {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    });
  };

  const handleCopyId = () => {
    navigator.clipboard?.writeText(String(displayId)).then(() => {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    });
  };

  const handlePostMoment = async () => {
    if (!user.userId || (!momentCaption.trim() && !momentImgUrl.trim())) return;
    setMomentBusy(true);
    try {
      const res = await fetch('/api/gaming/moments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({
          userId: user.userId,
          caption: momentCaption.trim(),
          imageUrl: momentImgUrl.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data.moments)) {
        onMomentsChange?.(data.moments);
        setMomentCaption('');
        setMomentImgUrl('');
        setShowMomentComposer(false);
      }
    } finally {
      setMomentBusy(false);
    }
  };

  const vipRom = level >= 20 ? 'VII' : level >= 12 ? 'V' : level >= 6 ? 'III' : 'I';

  return (
    <div className="w-full rounded-3xl overflow-hidden bg-white text-slate-900 shadow-2xl border border-slate-200/80 flex flex-col">
      {/* 1. FULL-BLEED PORTRAIT OR 3D AVATAR HERO */}
      <div className="relative w-full h-64 sm:h-72 bg-gradient-to-b from-sky-400 via-sky-300 to-indigo-950 overflow-hidden shrink-0">
        {activeHeroMode === 'avatar' ? (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-sky-300 via-sky-200 to-cyan-100">
            <AvatarCharacter
              preset={avatarPreset}
              photoUrl={undefined}
              name={user.fullName}
              size={184}
              className="ring-4 ring-white/80 shadow-2xl"
            />
          </div>
        ) : (
          <img
            src={heroSrc}
            alt={user.fullName}
            referrerPolicy="no-referrer"
            onError={() => {
              if (heroSrc !== DEFAULT_AVATAR_SVG) setHeroSrc(DEFAULT_AVATAR_SVG);
            }}
            onClick={onOpenPhotoLightbox}
            className={`w-full h-full object-cover object-top ${onOpenPhotoLightbox ? 'cursor-pointer' : ''}`}
          />
        )}

        {/* Subtle Hero Scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/50 pointer-events-none" />

        {/* Subtle Floating Emblems & PLAY Show Flip Toggle */}
        <div className="absolute inset-0 pointer-events-none">
          <span className="hidden sm:flex absolute bottom-16 left-5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm border border-white/20 text-[10px] font-bold text-white items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>{frame.nameHi} ({frame.dimension})</span>
          </span>
        </div>

        {/* Hero Page Switcher when dual mode is active */}
        {profileStyle !== 'avatar_only' && (
          <button
            type="button"
            onClick={() => setHeroPageOverride(activeHeroMode === 'photo' ? 'avatar' : 'photo')}
            className="absolute bottom-9 left-3 z-20 px-3 py-1 rounded-full bg-black/55 hover:bg-black/75 border border-white/25 text-white text-[11px] font-bold backdrop-blur-md cursor-pointer transition"
          >
            {activeHeroMode === 'photo' ? '3D Avatar →' : 'Photo →'}
          </button>
        )}

        {/* Top Navigation Row inside Hero */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-20">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center cursor-pointer transition border border-white/20"
              aria-label="वापस जाएं"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <div className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-white text-[10px] font-bold flex items-center gap-1.5 border border-white/20">
              {isPeerOnline ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Online</span>
                </>
              ) : (
                <span>IOIS Profile</span>
              )}
            </div>
          )}

          <div className="relative flex items-center gap-1.5">
            {isOwnProfile && onOpenProfileStyle && (
              <button
                type="button"
                onClick={onOpenProfileStyle}
                className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center cursor-pointer transition border border-white/20"
                title="Profile Style Selection"
              >
                <Layers className="w-4 h-4 text-sky-300" />
              </button>
            )}

            {onOpenQrCard && (
              <button
                type="button"
                onClick={onOpenQrCard}
                className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center cursor-pointer transition border border-white/20"
                title="QR Code Business Card"
              >
                <QrCode className="w-4 h-4 text-amber-300" />
              </button>
            )}

            {isOwnProfile && onEditProfile && (
              <button
                type="button"
                onClick={onEditProfile}
                className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center cursor-pointer transition border border-white/20"
                title="Edit Profile Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center cursor-pointer transition border border-white/20"
              aria-label="अधिक विकल्प"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-12 w-52 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-2xl p-1.5 space-y-1 z-30 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleCopyShare();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
                >
                  {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5 text-sky-400" />}
                  <span>{copiedShare ? 'लिंक कॉपी हुआ' : 'प्रोफाइल लिंक शेयर'}</span>
                </button>
                {onOpenQrCard && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenQrCard();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-amber-400" />
                    <span>My QR Code Card</span>
                  </button>
                )}
                {isOwnProfile && onChangePhoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onChangePhoto();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-400" />
                    <span>अवतार / फोटो बदलें</span>
                  </button>
                )}
                {onOpenPhotoLightbox && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPhotoLightbox();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>पूरा फोटो देखें</span>
                  </button>
                )}
                {isOwnProfile && onOpenFrameStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenFrameStudio();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5 text-fuchsia-400" />
                    <span>3D प्रोफाइल फ्रेम</span>
                  </button>
                )}
                {isOwnProfile && onOpenProfileStyle && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfileStyle();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    <span>Profile Style बदलें</span>
                  </button>
                )}
                {isOwnProfile && onEditProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEditProfile();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Edit Full Profile</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Right Glowing Blessing / Charms Badge */}
        <button
          type="button"
          onClick={onSendGift}
          className="absolute bottom-8 right-3 z-20 rounded-2xl bg-gradient-to-r from-indigo-950/92 via-blue-900/92 to-cyan-800/88 border border-cyan-300/60 px-3 py-1.5 shadow-[0_8px_24px_rgba(14,165,233,0.45)] backdrop-blur-md flex items-center gap-2.5 cursor-pointer hover:brightness-110 transition"
          title="Blessing & Charms Wall"
        >
          <span className="text-base leading-none drop-shadow">⚜️</span>
          <div className="text-left leading-tight">
            <div className="text-[9.5px] font-bold text-cyan-200 tracking-wide">Blessing</div>
            <div className="text-sm font-black text-white tabular-nums">{blessingScore.toLocaleString()}</div>
          </div>
          <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-cyan-300 bg-slate-800 shrink-0 shadow">
            <img
              src={heroSrc}
              alt={partnerName || user.fullName}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = DEFAULT_AVATAR_SVG;
              }}
              className="w-full h-full object-cover"
            />
          </div>
        </button>
      </div>

      {/* 2. CURVED WHITE SHOWCASE BODY */}
      <div
        className="relative -mt-6 rounded-t-[26px] bg-white text-slate-900 px-4 sm:px-6 pt-5 pb-4 space-y-4 shadow-[0_-10px_30px_rgba(15,23,42,0.18)]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 88% 8%, rgba(251,191,36,0.12) 0%, transparent 42%), radial-gradient(circle at 12% 18%, rgba(56,189,248,0.08) 0%, transparent 46%)',
        }}
      >
        {/* Top Identity Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 truncate">
                {user.fullName}
              </h2>
              {user.paymentStatus === 'approved' && (
                <ShieldCheck className="w-5 h-5 text-sky-500 shrink-0" />
              )}
              <span className="inline-flex items-center gap-0.5 text-amber-500 text-base leading-none" title="Club Crown">
                👑
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white text-[10px] font-black shadow-sm">
                💎 {vipRom}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap text-xs font-semibold text-slate-500">
              <span className="font-mono">
                ID:{displayId}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-sky-600 cursor-pointer transition"
                title="Copy ID"
              >
                {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              {user.username && <span className="text-sky-600 font-bold">@{user.username}</span>}
              {priceTagFlowers > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-[10.5px] font-black">
                  🌸 {priceTagFlowers} Flowers
                </span>
              )}
            </div>
          </div>

          {/* Right Quick Actions (Like & Share) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleLike && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={onToggleLike}
                className={`h-9 px-3 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                  likedByMe
                    ? 'bg-rose-50 border-rose-300 text-rose-600'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span className="tabular-nums">{profileLikes}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyShare}
              className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center cursor-pointer transition"
              title="प्रोफाइल लिंक कॉपी करें"
            >
              {copiedShare ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Stat Crest Strip (Gender · Lv · Wealth · Rank Crest · Country) */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black text-white shadow-sm ${
                genderIsFemale ? 'bg-pink-500' : 'bg-sky-500'
              }`}
              title={genderIsFemale ? 'Female' : 'Male'}
            >
              {genderIsFemale ? '♀' : '♂'}
            </span>

            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[11px] font-black tabular-nums shadow-sm">
              Lv.{level}
            </span>

            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white text-[11px] font-black tabular-nums shadow-sm inline-flex items-center gap-1">
              <span>👑</span>
              <span>{wealthScore.toLocaleString()}</span>
            </span>

            <button
              type="button"
              onClick={onOpenTitleShowroom}
              className={`px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-800 to-amber-600 text-amber-50 text-[11px] font-black shadow-sm inline-flex items-center gap-1 ${
                onOpenTitleShowroom ? 'cursor-pointer hover:brightness-110' : ''
              }`}
              title="Open Title Showroom"
            >
              <Shield className="w-3 h-3 text-amber-200" />
              <span className="max-w-[130px] truncate">{rankTitle}</span>
            </button>

            {gamerStats?.familyId && (
              <button
                type="button"
                onClick={onOpenFamily}
                className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer"
              >
                <span>🏰</span>
                <span>Family</span>
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 shrink-0">
            {isOwnProfile && onOpenPlayShow && (
              <button
                type="button"
                onClick={onOpenPlayShow}
                className="px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10.5px] font-black cursor-pointer"
              >
                ✨ PLAY Show
              </button>
            )}
            {onOpenMyHome && (
              <button
                type="button"
                onClick={onOpenMyHome}
                className="px-2.5 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-pink-700 text-[10.5px] font-black cursor-pointer"
              >
                🏡 Home
              </button>
            )}
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>{countryFlag} {countryLabel}</span>
            </span>
          </div>
        </div>

        {/* Privilege & Social Tag Emblems (Unlocked highlighted, tap for hint) */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {emblems.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedEmblem((prev) => (prev?.id === item.id ? null : item))}
                className={`relative h-8 px-2.5 rounded-full bg-gradient-to-r ${item.gradient} border ${item.borderClass} ${item.textClass} flex items-center gap-1.5 shadow-sm transition cursor-pointer overflow-hidden ${
                  item.unlocked ? 'opacity-100 hover:brightness-105' : 'opacity-60 grayscale-[30%]'
                }`}
                title={item.hint}
              >
                <span className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center text-xs shrink-0">
                  {item.icon}
                </span>
                <span className="text-[11px] font-black tracking-tight truncate">{item.label}</span>
              </button>
            ))}
          </div>

          {selectedEmblem && (
            <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-center justify-between gap-2">
              <span>
                <strong>{selectedEmblem.icon} {selectedEmblem.label}:</strong> {selectedEmblem.hint}
              </span>
              <span className={`font-black shrink-0 ${selectedEmblem.unlocked ? 'text-emerald-600' : 'text-amber-600'}`}>
                {selectedEmblem.unlocked ? 'Unlocked ✓' : 'Locked'}
              </span>
            </div>
          )}
        </div>

        {/* 3. MOMENTS ROW */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">Moments</h3>
              <span className="text-xs font-bold text-slate-500 tabular-nums">{moments.length}</span>
            </div>
            <div className="flex items-center gap-2">
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setShowMomentComposer((v) => !v)}
                  className="px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-[11px] font-black flex items-center gap-1 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showMomentComposer ? 'Close' : 'Add Moment'}</span>
                </button>
              )}
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </div>

          {isOwnProfile && showMomentComposer && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <input
                type="text"
                value={momentCaption}
                onChange={(e) => setMomentCaption(e.target.value)}
                placeholder="अपना आज का गेमिंग या लाइफ मोमेंट लिखें..."
                maxLength={140}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 outline-none focus:border-sky-500"
              />
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={momentImgUrl}
                  onChange={(e) => setMomentImgUrl(e.target.value)}
                  placeholder="Photo URL (https://... optional)"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  disabled={momentBusy || (!momentCaption.trim() && !momentImgUrl.trim())}
                  onClick={handlePostMoment}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-black text-xs cursor-pointer transition"
                >
                  {momentBusy ? '...' : 'Post'}
                </button>
              </div>
            </div>
          )}

          {moments.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {moments.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="aspect-square rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center p-2 text-center relative shadow-sm"
                  title={m.caption}
                >
                  {m.imageUrl ? (
                    <>
                      <img
                        src={m.imageUrl}
                        alt={m.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover absolute inset-0"
                      />
                      {m.caption && (
                        <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-[10px] font-bold text-white line-clamp-2 text-left">
                          {m.caption}
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-[11px] font-bold text-white line-clamp-3 leading-snug">
                      {m.caption}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. GIFT WALL COLLAPSIBLE ROW */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowGiftWall((v) => !v)}
              className="flex-1 flex items-center justify-between text-left cursor-pointer py-1"
            >
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-slate-900">Gift Wall</h3>
                <span className="text-xs font-bold text-pink-600 tabular-nums">
                  {Object.keys(gamerStats?.giftWallProgress || {}).length}/67 Gift · {gamerStats?.giftWallStars ?? 0}/201 ★
                </span>
              </div>
              {showGiftWall ? (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </button>
            {onOpenGiftWall && (
              <button
                type="button"
                onClick={onOpenGiftWall}
                className="px-2.5 py-1 rounded-full bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-700 text-[11px] font-black cursor-pointer shrink-0"
              >
                Full Wall
              </button>
            )}
          </div>

          {showGiftWall && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              {computedGiftSummary.length === 0 ? (
                <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                  <span>अभी कोई गिफ्ट नहीं मिला है — पार्टी रूम में पहला गिफ्ट भेजें!</span>
                  {onSendGift && (
                    <button
                      type="button"
                      onClick={onSendGift}
                      className="px-3 py-1 rounded-full bg-rose-500 text-white text-[11px] font-black shrink-0 cursor-pointer"
                    >
                      Send Gift
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2 text-center">
                  {computedGiftSummary.slice(0, 8).map((g) => (
                    <div
                      key={g.giftId}
                      className="p-2 rounded-xl bg-white border border-slate-200 shadow-xs"
                    >
                      <div className="text-xl leading-none">{g.giftIcon}</div>
                      <div className="text-[10px] font-black text-slate-700 truncate mt-1">{g.giftLabel}</div>
                      <div className="text-[10px] font-black text-pink-600 tabular-nums">x{g.count}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 5. SIGNATURE SECTION */}
        <div className="pt-2 border-t border-slate-100 space-y-1">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-black text-slate-900">Signature</h3>
            {isOwnProfile && onEditProfile && (
              <button
                type="button"
                onClick={onEditProfile}
                className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            {signatureText || 'This person says nothing!'}
          </p>
        </div>

        {/* 6. BFF 4-SLOT SHOWCASE (Bro & Sis, Besties, Bro, Confidant) */}
        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-black text-slate-900">BFF</h3>
            <span className="text-xs font-bold text-slate-400">
              {activeBonds.length > 0 ? `${activeBonds.length} Bonded` : '4 Slots'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {BFF_SLOT_CONFIG.map((slot) => {
              const matchedBond = activeBonds.find(
                (b) => b.tag === slot.tag || (slot.fallbackTag && b.tag === slot.fallbackTag)
              );
              return (
                <button
                  key={slot.slotLabel}
                  type="button"
                  disabled={Boolean(relBusy)}
                  onClick={async () => {
                    if (!onSetRelationship) return;
                    if (!isOwnProfile) {
                      setRelBusy(slot.tag);
                      try {
                        await onSetRelationship(user.userId, matchedBond?.targetUserId ? null : slot.tag);
                      } finally {
                        setRelBusy(null);
                      }
                    } else if (availablePeers.length > 0) {
                      setBffSlotPickerTag((prev) => (prev === slot.tag ? null : slot.tag));
                    }
                  }}
                  className={`rounded-2xl bg-gradient-to-b ${slot.cardBg} border p-2.5 flex flex-col items-center justify-between gap-2 min-h-[104px] text-center cursor-pointer hover:brightness-[0.98] transition`}
                >
                  <span className="text-xs leading-none">{slot.icon}</span>
                  <span className={`text-[11px] font-black leading-tight ${slot.titleColor}`}>
                    {slot.slotLabel}
                  </span>
                  {matchedBond ? (
                    <span className="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[10px] font-black text-slate-800 truncate max-w-full shadow-xs">
                      {matchedBond.targetName}
                    </span>
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-white/90 border border-amber-300/70 text-amber-500 flex items-center justify-center shadow-xs">
                      <Plus className="w-4 h-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Own profile BFF slot peer selector */}
          {isOwnProfile && bffSlotPickerTag && availablePeers.length > 0 && onSetRelationship && (
            <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-amber-900">
                  {bffSlotPickerTag} स्लॉट के लिए खिलाड़ी चुनें:
                </span>
                <button
                  type="button"
                  onClick={() => setBffSlotPickerTag(null)}
                  className="text-slate-500 font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {availablePeers
                  .filter((p) => p.userId.toUpperCase() !== user.userId.toUpperCase())
                  .slice(0, 10)
                  .map((peer) => (
                    <button
                      key={peer.userId}
                      type="button"
                      disabled={Boolean(relBusy)}
                      onClick={async () => {
                        setRelBusy(peer.userId);
                        try {
                          await onSetRelationship(peer.userId, bffSlotPickerTag);
                          setBffSlotPickerTag(null);
                        } finally {
                          setRelBusy(null);
                        }
                      }}
                      className="px-2.5 py-1 rounded-full bg-white hover:bg-amber-100 border border-amber-300 text-[11px] font-bold text-slate-800 cursor-pointer"
                    >
                      {peer.fullName}
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Extra quick bond options when viewing another player */}
          {!isOwnProfile && onSetRelationship && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {BOND_OPTIONS.map(({ tag, icon }) => {
                const active = gamerStats?.relationships?.[user.userId.toUpperCase()]?.tag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={Boolean(relBusy)}
                    onClick={async () => {
                      setRelBusy(tag);
                      try {
                        await onSetRelationship(user.userId, active ? null : tag);
                      } finally {
                        setRelBusy(null);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-black cursor-pointer transition ${
                      active
                        ? 'bg-rose-500 text-white shadow'
                        : 'bg-slate-100 text-slate-700 hover:bg-rose-50'
                    }`}
                  >
                    {icon} {tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 7. GUARD SECTION */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-900">Guard</h3>
            <p className="text-xs text-slate-500 truncate">
              {gamerStats?.guardName
                ? `🛡️ Protected by ${gamerStats.guardName}`
                : 'No Guardian assigned yet'}
            </p>
          </div>
          {!isOwnProfile && onAssignGuard ? (
            <button
              type="button"
              disabled={guardBusy}
              onClick={async () => {
                setGuardBusy(true);
                try {
                  await onAssignGuard(user.userId);
                } finally {
                  setGuardBusy(false);
                }
              }}
              className="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{guardBusy ? '...' : 'Be Guard'}</span>
            </button>
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </div>

        {/* 8. STATS EXPANDABLE SECTION */}
        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowStatsPanel((v) => !v)}
            className="w-full flex items-center justify-between text-left cursor-pointer py-1"
          >
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">Stats</h3>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {wins} Wins · {profileViews} Visits
              </span>
            </div>
            {showStatsPanel ? (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showStatsPanel && (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-500">Wins</div>
                <div className="text-sm font-black text-slate-900 tabular-nums">{wins}</div>
              </div>
              <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-500">Played</div>
                <div className="text-sm font-black text-indigo-600 tabular-nums">{gamesPlayed}</div>
              </div>
              <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-500">Charms</div>
                <div className="text-sm font-black text-pink-600 tabular-nums">✨ {charms}</div>
              </div>
              <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-500">Voice</div>
                <div className="text-sm font-black text-sky-600 tabular-nums">{voiceMinutes}m</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 9. PINNED BOTTOM DUAL ACTION BAR (Send Gift & Chat) */}
      <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-100 px-4 sm:px-6 py-3 flex items-center gap-2.5">
        {!isOwnProfile && onFriendAction && (
          <button
            type="button"
            disabled={actionBusy}
            onClick={() =>
              onFriendAction(
                friendshipState === 'friends'
                  ? 'unfriend'
                  : friendshipState === 'received'
                  ? 'accept'
                  : friendshipState === 'sent'
                  ? 'cancel'
                  : 'send'
              )
            }
            className={`min-h-[44px] px-3.5 rounded-full font-black text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition border ${
              friendshipState === 'friends'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : friendshipState === 'received'
                ? 'bg-emerald-500 text-white border-emerald-500'
                : friendshipState === 'sent'
                ? 'bg-amber-50 border-amber-300 text-amber-700'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
            }`}
            title="दोस्त जोड़ें / प्रबंधन"
          >
            {friendshipState === 'friends' ? (
              <UserCheck className="w-4 h-4" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span className="hidden xs:inline">
              {friendshipState === 'friends'
                ? 'Friends'
                : friendshipState === 'received'
                ? 'Accept'
                : friendshipState === 'sent'
                ? 'Pending'
                : 'Add'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onSendGift || onOpenGamingClub}
          className="flex-1 min-h-[44px] rounded-full bg-gradient-to-r from-[#ff6e91] via-[#ff7b9c] to-[#ff92ad] hover:brightness-105 text-white font-black text-sm flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(255,110,145,0.35)] cursor-pointer active:scale-[0.98] transition"
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span>{isOwnProfile ? 'Send Gift · Charms' : 'Send Gift'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenChat || onEditProfile}
          className="flex-1 min-h-[44px] rounded-full bg-gradient-to-r from-[#38bdf8] via-[#22d3ee] to-[#0ea5e9] hover:brightness-105 text-white font-black text-sm flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(14,165,233,0.35)] cursor-pointer active:scale-[0.98] transition"
        >
          {isOwnProfile && !onOpenChat ? (
            <>
              <Edit3 className="w-4 h-4 shrink-0" />
              <span>Edit Profile</span>
            </>
          ) : (
            <>
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Chat</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
