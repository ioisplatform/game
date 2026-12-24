import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crown,
  Edit3,
  Eye,
  Gift,
  Heart,
  Home,
  Layers,
  Maximize2,
  MessageCircle,
  Palette,
  Plus,
  QrCode,
  Repeat2,
  Send,
  Settings,
  Share2,
  Shield,
  ShoppingBag,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  AvatarPreset,
  BffInviteRecord,
  GamerProgressClient,
  MomentPostItem,
  RelationshipRecord,
  RelationshipTag,
} from '../types/playHub';
import { getProfileFrameById } from '../data/profileFramesData';
import { isShowcaseFrameId } from '../data/showcaseFramesCatalog';
import { BADGES_CATALOG, GIFT_WALL_CATALOG, TITLES_CATALOG } from '../data/ioisEcosystemCatalog';
import { ShowcaseFrameArt } from './play/ShowcaseFrameArt';
import { ProfilePhotoFrameStudio } from './play/ProfilePhotoFrameStudio';
import { GamerEditProfileModal } from './play/GamerEditProfileModal';
import { LevelSystemModal } from './play/LevelSystemModal';
import { GiftWallAndSendDrawer } from './play/GiftWallAndSendDrawer';
import { DEFAULT_AVATAR_SVG } from '../utils/defaultAvatar';
import { getAuthHeaders } from '../services/userService';
import { getCountryFlag } from '../data/playCountries';
import { emitLiveToast, emitBalanceSync } from '../utils/celebrationBus';
import { DEFAULT_AVATAR } from './play/PlayArtworks';
import giftShieldEmblem from '../assets/images/gift_shield_emblem_1798085386945.jpg';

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
  currentUserId?: string;
  friendshipState?: 'none' | 'friends' | 'sent' | 'received';
  actionBusy?: boolean;
  giftSummary?: Array<{ giftId: string; giftLabel: string; giftIcon: string; count: number }>;
  topGiftSenders?: Array<{
    userId: string;
    fullName: string;
    photoUrl?: string;
    totalCoins: number;
    giftCount: number;
    isSelf?: boolean;
  }>;
  availablePeers?: PeerCandidateItem[];
  onBack?: () => void;
  onShareProfile?: () => void;
  onOpenPhotoLightbox?: () => void;
  onChangePhoto?: () => void;
  onOpenFrameStudio?: () => void;
  onEditProfile?: () => void;
  onOpenProfileStyle?: () => void;
  onOpenQrCard?: () => void;
  onOpenVisitors?: () => void;
  onOpenAccountHub?: () => void;
  onSendGift?: () => void;
  onOpenChat?: () => void;
  onToggleLike?: () => void;
  onFriendAction?: (action: 'send' | 'accept' | 'cancel' | 'unfriend') => void;
  onSetRelationship?: (targetUserId: string, tag: RelationshipTag | null) => Promise<void> | void;
  onInviteBff?: (targetUserId: string, tag: RelationshipTag) => Promise<void> | void;
  onRespondBffInvite?: (inviteId: string, action: 'accept' | 'reject' | 'cancel') => Promise<void> | void;
  onAssignGuard?: (guardUserId: string | null) => Promise<void> | void;
  onMomentsChange?: (nextMoments: MomentPostItem[]) => void;
  onOpenGamingClub?: () => void;
  onOpenGiftWall?: () => void;
  onOpenTitleShowroom?: () => void;
  onOpenFamily?: () => void;
  onOpenMyHome?: () => void;
  onOpenPlayShow?: () => void;
  onUserUpdated?: (updatedUser: UserProfile) => void;
  embeddedInPage?: boolean;
}

const BOND_OPTIONS: Array<{ tag: RelationshipTag; icon: string }> = [
  { tag: 'Bestie', icon: '🎀' },
  { tag: 'Crush', icon: '💘' },
  { tag: 'Partner', icon: '💞' },
  { tag: 'Royal Duo', icon: '👑' },
  { tag: 'Squad Mate', icon: '🤜' },
  { tag: 'Sibling', icon: '🍀' },
];

const BFF_SLOT_CONFIG: Array<{
  slotLabel: string;
  tag: RelationshipTag;
  fallbackTag?: RelationshipTag;
  glyph: 'clover' | 'bow' | 'fist' | 'puzzle';
}> = [
  { slotLabel: 'Bro and sis', tag: 'Sibling', glyph: 'clover' },
  { slotLabel: 'Besties', tag: 'Bestie', glyph: 'bow' },
  { slotLabel: 'Bro', tag: 'Squad Mate', glyph: 'fist' },
  { slotLabel: 'Confidant', tag: 'Crush', fallbackTag: 'Partner', glyph: 'puzzle' },
];

const BffSlotGlyph: React.FC<{ glyph: 'clover' | 'bow' | 'fist' | 'puzzle' }> = ({ glyph }) => {
  if (glyph === 'clover') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
        <circle cx="9" cy="8.5" r="3.4" />
        <circle cx="15" cy="8.5" r="3.4" />
        <circle cx="9" cy="14" r="3.4" />
        <circle cx="15" cy="14" r="3.4" />
        <path d="M11.3 15.5 L12.7 15.5 L13.8 21 L10.2 21 Z" />
      </svg>
    );
  }
  if (glyph === 'bow') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
        <path d="M12 12 L4 6 C3.2 8.2 3.2 15.8 4 18 Z" />
        <path d="M12 12 L20 6 C20.8 8.2 20.8 15.8 20 18 Z" />
        <circle cx="12" cy="12" r="2.7" />
      </svg>
    );
  }
  if (glyph === 'fist') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
        <rect x="6" y="7" width="12" height="10" rx="3.2" />
        <path d="M8.5 7 V5.8 A1.3 1.3 0 0 1 11 5.8 V7 M11.5 7 V5.4 A1.3 1.3 0 0 1 14 5.4 V7 M14.5 7 V6 A1.2 1.2 0 0 1 16.8 6 V7" />
        <rect x="4.6" y="10.5" width="3.5" height="4.8" rx="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
      <path d="M10 4.5 a2.2 2.2 0 1 1 4 0 V6 h3.5 A1.5 1.5 0 0 1 19 7.5 V11 h-1.2 a2 2 0 1 0 0 4 H19 v3.5 a1.5 1.5 0 0 1-1.5 1.5 H14 v-1.2 a2 2 0 1 0-4 0 V20 H6.5 A1.5 1.5 0 0 1 5 18.5 V15 h1.2 a2 2 0 1 0 0-4 H5 V7.5 A1.5 1.5 0 0 1 6.5 6 H10 Z" />
    </svg>
  );
};

/**
 * Clean full-bust stylized illustrated avatar centered on the sky-blue hero backdrop.
 * Adapts to the member's gender and preset palette while matching the clean mobile profile aesthetic.
 */
const HeroBustIllustration: React.FC<{
  preset?: AvatarPreset;
  isFemale?: boolean;
  name: string;
}> = ({ preset, isFemale = false, name }) => {
  const hair = preset?.hairColor || (isFemale ? '#3b2419' : '#3a2315');
  const jacket = preset?.shirtColor || '#4b5563';
  const skinLight = '#ffe8d8';
  const skinMid = '#f8cfb5';
  const skinShadow = '#e7b08e';

  return (
    <svg
      viewBox="0 0 320 310"
      className="h-full w-auto max-w-full select-none iois-svg-live-float"
      style={{ animationDuration: '5.6s' }}
      aria-label={name}
    >
      <defs>
        <linearGradient id="heroSkinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="68%" stopColor={skinMid} />
          <stop offset="100%" stopColor={skinShadow} />
        </linearGradient>
        <linearGradient id="heroHairGrad" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#6b442d" />
          <stop offset="45%" stopColor={hair} />
          <stop offset="100%" stopColor="#1e120a" />
        </linearGradient>
        <linearGradient id="heroJacketGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="32%" stopColor={jacket} />
          <stop offset="100%" stopColor="#1f2937" />
        </linearGradient>
        <radialGradient id="heroCheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f48c7e" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#f48c7e" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Back Hair for Female */}
      {isFemale && (
        <path
          d="M84 128 C78 60 120 26 160 26 C200 26 242 60 236 128 C234 190 246 232 232 252 C202 262 118 262 88 252 C74 232 86 190 84 128 Z"
          fill="url(#heroHairGrad)"
          stroke="#23150d"
          strokeWidth="3"
        />
      )}

      {/* Shoulders & Jacket */}
      <path
        d="M28 312 C34 268 78 248 124 236 L196 236 C242 248 286 268 292 312 Z"
        fill="url(#heroJacketGrad)"
        stroke="#1e293b"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Shoulder Accent Stripes */}
      <path d="M52 278 L80 260 L72 312 L34 312 Z" fill="#94a3b8" opacity="0.6" />
      <path d="M268 278 L240 260 L248 312 L286 312 Z" fill="#94a3b8" opacity="0.6" />
      {/* Inner Shirt V-Neck */}
      <path d="M126 236 L160 296 L194 236 Z" fill="#334155" stroke="#1e293b" strokeWidth="2.5" />
      {/* Collar Flaps */}
      <path d="M124 224 L106 254 L132 274 L144 236 Z" fill="#475569" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M196 224 L214 254 L188 274 L176 236 Z" fill="#475569" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />

      {/* Neck */}
      <path
        d="M133 196 L133 240 C142 252 178 252 187 240 L187 196 Z"
        fill="url(#heroSkinGrad)"
        stroke="#8d5d43"
        strokeWidth="2.5"
      />
      {/* Neck Chin Shadow */}
      <path d="M133 206 C148 220 172 220 187 206 C185 198 135 198 133 206 Z" fill="#d39675" opacity="0.55" />

      {/* Ears */}
      <ellipse cx="98" cy="134" rx="14" ry="20" fill={skinMid} stroke="#9c6a4e" strokeWidth="2.2" />
      <ellipse cx="222" cy="134" rx="14" ry="20" fill={skinMid} stroke="#9c6a4e" strokeWidth="2.2" />
      <path d="M98 124 C92 132 94 144 102 146" fill="none" stroke="#c98e6e" strokeWidth="2" strokeLinecap="round" />
      <path d="M222 124 C228 132 226 144 218 146" fill="none" stroke="#c98e6e" strokeWidth="2" strokeLinecap="round" />

      {/* Face Contour */}
      <path
        d="M104 106 C104 60 216 60 216 106 L216 144 C216 184 188 214 160 214 C132 214 104 184 104 144 Z"
        fill="url(#heroSkinGrad)"
        stroke="#9a674b"
        strokeWidth="2.6"
      />

      {/* Soft Cheeks */}
      <ellipse cx="122" cy="148" rx="19" ry="12" fill="url(#heroCheek)" />
      <ellipse cx="198" cy="148" rx="19" ry="12" fill="url(#heroCheek)" />

      {/* Eyebrows */}
      <path
        d={
          isFemale
            ? 'M116 108 Q134 99 150 107'
            : 'M114 108 Q134 101 151 110'
        }
        fill="none"
        stroke="#3b2314"
        strokeWidth={isFemale ? '4.5' : '6.2'}
        strokeLinecap="round"
      />
      <path
        d={
          isFemale
            ? 'M170 107 Q186 99 204 108'
            : 'M169 110 Q186 101 206 108'
        }
        fill="none"
        stroke="#3b2314"
        strokeWidth={isFemale ? '4.5' : '6.2'}
        strokeLinecap="round"
      />

      {/* Expressive Blinking Eyes — each eye blinks independently around its own center */}
      <g className="iois-svg-live-eye-blink">
        {/* Left Eye */}
        <path
          d="M115 129 Q132 114 150 128 Q133 141 115 129 Z"
          fill="#ffffff"
          stroke="#2d1b10"
          strokeWidth="2.2"
        />
        <circle cx="133" cy="128" r="10.2" fill="#4f3222" />
        <circle cx="133" cy="128" r="5.2" fill="#170f0a" />
        <circle cx="130" cy="124" r="3" fill="#ffffff" />
        <circle cx="136.5" cy="131" r="1.4" fill="#ffffff" opacity="0.8" />
        <path d="M114 128 Q132 113 151 127" fill="none" stroke="#1f120b" strokeWidth="3.6" strokeLinecap="round" />
      </g>

      <g className="iois-svg-live-eye-blink">
        {/* Right Eye */}
        <path
          d="M170 128 Q188 114 205 129 Q187 141 170 128 Z"
          fill="#ffffff"
          stroke="#2d1b10"
          strokeWidth="2.2"
        />
        <circle cx="187" cy="128" r="10.2" fill="#4f3222" />
        <circle cx="187" cy="128" r="5.2" fill="#170f0a" />
        <circle cx="184" cy="124" r="3" fill="#ffffff" />
        <circle cx="190.5" cy="131" r="1.4" fill="#ffffff" opacity="0.8" />
        <path d="M169 127 Q188 113 206 128" fill="none" stroke="#1f120b" strokeWidth="3.6" strokeLinecap="round" />
      </g>

      {/* Subtle Nose */}
      <path d="M150 162 Q160 168 170 162" fill="none" stroke="#c98f6d" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M156 150 L158 160" fill="none" stroke="#dfb092" strokeWidth="2" strokeLinecap="round" opacity="0.7" />

      {/* Mouth */}
      {isFemale ? (
        <path d="M144 180 Q160 190 176 180" fill="none" stroke="#c96b6b" strokeWidth="3.6" strokeLinecap="round" />
      ) : (
        <>
          <path d="M142 182 Q160 178 178 182" fill="none" stroke="#c7835f" strokeWidth="4" strokeLinecap="round" />
          <path d="M148 187 Q160 191 172 187" fill="none" stroke="#dca07f" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {/* Sculpted Front Hair */}
      {isFemale ? (
        <path
          d="M95 112 C94 58 124 32 162 32 C198 32 228 58 225 112 C210 80 188 74 166 84 C146 72 122 76 95 112 Z"
          fill="url(#heroHairGrad)"
          stroke="#23150d"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ) : (
        <>
          <path
            d="M95 126 C88 78 106 28 164 24 C210 22 232 54 226 122 L218 124 C218 96 208 82 192 78 C166 72 138 76 112 80 C102 84 102 104 101 124 Z"
            fill="url(#heroHairGrad)"
            stroke="#23150d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Glossy Hair Highlights */}
          <path d="M126 52 Q156 34 190 48" fill="none" stroke="#8d5d41" strokeWidth="5" strokeLinecap="round" opacity="0.58" />
          <path d="M138 66 Q168 50 198 62" fill="none" stroke="#a67252" strokeWidth="3.5" strokeLinecap="round" opacity="0.5" />
          <path d="M112 68 Q128 54 146 58" fill="none" stroke="#7c4f35" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
        </>
      )}
    </svg>
  );
};

export const GamerShowcaseProfile: React.FC<GamerShowcaseProfileProps> = ({
  user,
  gamerStats,
  moments = [],
  profileViews = 0,
  profileLikes = 0,
  likedByMe = false,
  isOwnProfile = true,
  currentUserId,
  friendshipState = 'none',
  actionBusy = false,
  giftSummary,
  topGiftSenders,
  availablePeers = [],
  onBack,
  onShareProfile,
  onOpenPhotoLightbox,
  onChangePhoto,
  onOpenFrameStudio,
  onEditProfile,
  onOpenProfileStyle,
  onOpenQrCard,
  onOpenVisitors,
  onOpenAccountHub,
  onSendGift,
  onOpenChat,
  onToggleLike,
  onFriendAction,
  onSetRelationship,
  onInviteBff,
  onRespondBffInvite,
  onAssignGuard,
  onMomentsChange,
  onOpenGamingClub,
  onOpenGiftWall,
  onOpenTitleShowroom,
  onOpenFamily,
  onOpenMyHome,
  onOpenPlayShow,
  onUserUpdated,
  embeddedInPage = false,
}) => {
  const hasCustomPhoto = Boolean(user.photoUrl && user.photoUrl.trim().length > 0);
  const [heroSrc, setHeroSrc] = useState<string>(user.photoUrl?.trim() || DEFAULT_AVATAR_SVG);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [showMomentsPanel, setShowMomentsPanel] = useState(true);
  const [showMomentComposer, setShowMomentComposer] = useState(false);
  const [momentCaption, setMomentCaption] = useState('');
  const [momentImgUrl, setMomentImgUrl] = useState('');
  const [momentUploadError, setMomentUploadError] = useState<string | null>(null);
  const [momentBusy, setMomentBusy] = useState(false);
  const [momentsLoading, setMomentsLoading] = useState(false);
  const [momentsError, setMomentsError] = useState<string | null>(null);
  const [brokenMomentIds, setBrokenMomentIds] = useState<Record<string, boolean>>({});
  const [lightboxMoment, setLightboxMoment] = useState<{
    imageUrl: string;
    caption?: string;
    createdAt?: string;
  } | null>(null);
  const [localMoments, setLocalMoments] = useState<MomentPostItem[]>(() => {
    if (Array.isArray(moments) && moments.length > 0) return moments;
    const statsMoments = (gamerStats as { moments?: MomentPostItem[] } | null)?.moments;
    if (Array.isArray(statsMoments) && statsMoments.length > 0) return statsMoments;
    if (typeof window !== 'undefined' && user.userId) {
      try {
        const raw = window.localStorage.getItem(`iois_user_moments_${user.userId.toUpperCase()}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore cache error
      }
    }
    return Array.isArray(moments) ? moments : [];
  });
  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentBusyId, setCommentBusyId] = useState<string | null>(null);
  const [relBusy, setRelBusy] = useState<string | null>(null);
  const [guardBusy, setGuardBusy] = useState(false);
  const [showGiftWall, setShowGiftWall] = useState(true);
  const [internalGiftWallOpen, setInternalGiftWallOpen] = useState(false);
  const [localGamerStatsOverride, setLocalGamerStatsOverride] = useState<GamerProgressClient | null>(null);
  const [showGuardPanel, setShowGuardPanel] = useState(false);
  const [showStatsPanel, setShowStatsPanel] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<'photo' | 'frames'>('photo');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [levelModalState, setLevelModalState] = useState<{ open: boolean; tab: 'active' | 'charm' }>({
    open: false,
    tab: 'active',
  });
  const [localFrameId, setLocalFrameId] = useState<string>(() => {
    if (isOwnProfile && typeof window !== 'undefined' && user.userId) {
      const saved =
        window.localStorage.getItem(`iois_user_frame_${user.userId.toUpperCase()}`) ??
        window.localStorage.getItem(`iois_user_frame_${user.userId}`);
      if (saved !== null) return saved;
    }
    return user.profileFrameId || 'quantum-16d-hypercube';
  });
  const [localVipLevel, setLocalVipLevel] = useState<number>(() => {
    if (isOwnProfile && typeof window !== 'undefined' && user.userId) {
      const v = Number(window.localStorage.getItem(`iois_user_vip_${user.userId.toUpperCase()}`) || 0);
      if (v > 0) return v;
    }
    return 0;
  });
  const [localActiveTitle, setLocalActiveTitle] = useState<string>(() => {
    if (isOwnProfile && typeof window !== 'undefined' && user.userId) {
      const t = window.localStorage.getItem(`iois_user_title_${user.userId.toUpperCase()}`);
      if (t !== null) return t;
    }
    return gamerStats?.activeTitle || user.activeTitle || '';
  });
  const [localFeaturedBadgeId, setLocalFeaturedBadgeId] = useState<string>(() => {
    if (isOwnProfile && typeof window !== 'undefined' && user.userId) {
      return window.localStorage.getItem(`iois_user_badge_${user.userId.toUpperCase()}`) || '';
    }
    return '';
  });
  const [localPhotoUrl, setLocalPhotoUrl] = useState<string>(user.photoUrl?.trim() || '');
  // Show real framed DP automatically when user has an uploaded photo or showcase frame
  const [heroMode, setHeroMode] = useState<'avatar' | 'photo'>(() =>
    user.photoUrl && user.photoUrl.trim().length > 0 ? 'photo' : 'avatar'
  );
  const [bffSlotPickerTag, setBffSlotPickerTag] = useState<RelationshipTag | null>(null);
  const [bffSearch, setBffSearch] = useState('');
  const [bffFeedback, setBffFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    const clean = user.photoUrl?.trim() || '';
    setLocalPhotoUrl(clean);
    setHeroSrc(clean || DEFAULT_AVATAR_SVG);
    if (clean) setHeroMode('photo');
  }, [user.userId, user.photoUrl]);

  React.useEffect(() => {
    if (isOwnProfile && typeof window !== 'undefined' && user.userId) {
      const upper = user.userId.toUpperCase();
      const saved =
        window.localStorage.getItem(`iois_user_frame_${upper}`) ??
        window.localStorage.getItem(`iois_user_frame_${user.userId}`);
      setLocalFrameId(saved !== null ? saved : user.profileFrameId || 'quantum-16d-hypercube');
      const v = Number(window.localStorage.getItem(`iois_user_vip_${upper}`) || 0);
      if (v > 0) setLocalVipLevel(v);
      const t = window.localStorage.getItem(`iois_user_title_${upper}`);
      if (t !== null) setLocalActiveTitle(t);
      setLocalFeaturedBadgeId(window.localStorage.getItem(`iois_user_badge_${upper}`) || '');
    } else {
      setLocalFrameId(user.profileFrameId || 'quantum-16d-hypercube');
      setLocalActiveTitle(gamerStats?.activeTitle || user.activeTitle || '');
    }
  }, [user.userId, user.profileFrameId, user.activeTitle, gamerStats?.activeTitle, isOwnProfile]);

  React.useEffect(() => {
    if (!isOwnProfile || typeof window === 'undefined') return;
    const syncFrame = () => {
      if (!user.userId) return;
      const upper = user.userId.toUpperCase();
      const saved =
        window.localStorage.getItem(`iois_user_frame_${upper}`) ??
        window.localStorage.getItem(`iois_user_frame_${user.userId}`);
      if (saved !== null) setLocalFrameId(saved);
      const v = Number(window.localStorage.getItem(`iois_user_vip_${upper}`) || 0);
      if (v > 0) setLocalVipLevel(v);
      const t = window.localStorage.getItem(`iois_user_title_${upper}`);
      if (t !== null) setLocalActiveTitle(t);
      setLocalFeaturedBadgeId(window.localStorage.getItem(`iois_user_badge_${upper}`) || '');
    };
    window.addEventListener('iois_user_frame_updated', syncFrame);
    return () => window.removeEventListener('iois_user_frame_updated', syncFrame);
  }, [isOwnProfile, user.userId]);

  const level = Number(gamerStats?.level ?? user.gamerStats?.level ?? 1);
  const xp = Number(gamerStats?.xp ?? user.gamerStats?.xp ?? 0);
  const streakDays = Number(gamerStats?.streakDays ?? user.gamerStats?.streakDays ?? 0);
  const wins = Number(gamerStats?.wins ?? user.gamerStats?.wins ?? 0);
  const gamesPlayed = Number(gamerStats?.gamesPlayed ?? user.gamerStats?.gamesPlayed ?? 0);
  const charms = Number(gamerStats?.charms ?? user.gamerStats?.charms ?? 0);
  const voiceMinutes = Number(gamerStats?.voiceMinutes ?? user.gamerStats?.voiceMinutes ?? 0);
  const currentLvlXpStart = level <= 1 ? 0 : Math.round(50 * level * (level - 1));
  const nextLvlXpTarget = Math.round(50 * (level + 1) * level);
  const xpInLevel = Math.max(0, xp - currentLvlXpStart);
  const xpNeededInLevel = Math.max(100, nextLvlXpTarget - currentLvlXpStart);
  const xpProgressPct = Math.min(100, Math.round((xpInLevel / xpNeededInLevel) * 100));
  const winRatePct = gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * 100) : 0;
  const charmMilestones = [100, 500, 1000, 2500, 5000, 10000];
  const nextCharmGoal = charmMilestones.find((m) => charms < m) || Math.ceil((charms + 1) / 5000) * 5000;
  const charmProgressPct = Math.min(100, Math.round((charms / nextCharmGoal) * 100));
  const giftsReceivedCount = Number(gamerStats?.giftsReceived?.length ?? 0);
  const giftsSentCount = Number(gamerStats?.giftsSent?.length ?? 0);
  const badgeScore = Number(
    (gamerStats?.badges?.length ?? user.gamerStats?.badges?.length ?? 0) ||
      (gamerStats?.giftWallStars ?? 0)
  );
  const frame = getProfileFrameById(localFrameId || user.profileFrameId || 'quantum-16d-hypercube');
  const isShowcaseFrame = isShowcaseFrameId(localFrameId || user.profileFrameId);
  const activeBonds = Object.values(gamerStats?.relationships || {}) as RelationshipRecord[];
  const pendingInvites = useMemo(
    () => ((gamerStats?.pendingBffInvites || []) as BffInviteRecord[]).filter((i) => i.status === 'pending'),
    [gamerStats?.pendingBffInvites]
  );
  const incomingBffInvites = useMemo(
    () => pendingInvites.filter((i) => i.toUserId?.toUpperCase() === user.userId.toUpperCase()),
    [pendingInvites, user.userId]
  );
  const outgoingBffInvites = useMemo(
    () => pendingInvites.filter((i) => i.fromUserId?.toUpperCase() === user.userId.toUpperCase()),
    [pendingInvites, user.userId]
  );
  const filteredBffPeers = useMemo(() => {
    const q = bffSearch.trim().toLowerCase();
    return availablePeers
      .filter((p) => p.userId.toUpperCase() !== user.userId.toUpperCase())
      .filter((p) => !q || p.fullName.toLowerCase().includes(q) || p.userId.toLowerCase().includes(q))
      .slice(0, 20);
  }, [availablePeers, bffSearch, user.userId]);
  const countryLabel =
    gamerStats?.country || user.country || (user.state ? `${user.state}, India` : 'India');
  const countryFlag = getCountryFlag(countryLabel);
  const genderIsFemale =
    (gamerStats?.gender || user.gender || '').toLowerCase() === 'female';
  const signatureText =
    gamerStats?.signature || user.signature || gamerStats?.bio || user.bio || '';
  const displayId = gamerStats?.luckyId || user.luckyId || user.userId;
  const avatarPreset = (gamerStats?.avatarPreset as AvatarPreset) || DEFAULT_AVATAR;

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

  const handleCopyShare = () => {
    if (onShareProfile) {
      onShareProfile();
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
      return;
    }
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://ioisplatform.github.io';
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

  const computedTopSenders = useMemo(() => {
    if (topGiftSenders && topGiftSenders.length > 0) return topGiftSenders;
    const agg = new Map<
      string,
      { userId: string; fullName: string; photoUrl?: string; totalCoins: number; giftCount: number; isSelf?: boolean }
    >();
    (gamerStats?.giftsReceived || []).forEach((g) => {
      const fromId = String(g.fromUserId || '').toUpperCase();
      if (!fromId) return;
      const prev = agg.get(fromId) || {
        userId: fromId,
        fullName: g.fromName || fromId,
        totalCoins: 0,
        giftCount: 0,
        isSelf: fromId === user.userId.toUpperCase(),
      };
      prev.totalCoins += Number(g.costCoins || 10);
      prev.giftCount += 1;
      agg.set(fromId, prev);
    });
    return Array.from(agg.values())
      .sort((a, b) => b.totalCoins - a.totalCoins || b.giftCount - a.giftCount)
      .slice(0, 3);
  }, [topGiftSenders, gamerStats?.giftsReceived, user.userId]);

  const persistMomentsCache = (uid: string, list: MomentPostItem[]) => {
    if (typeof window === 'undefined' || !uid) return;
    try {
      window.localStorage.setItem(`iois_user_moments_${uid.toUpperCase()}`, JSON.stringify(list));
    } catch {
      // localStorage quota full with large base64 images; keep server copy authoritative
      try {
        window.localStorage.removeItem(`iois_user_moments_${uid.toUpperCase()}`);
      } catch {
        // ignore gracefully
      }
    }
  };

  const applyMomentsUpdate = (nextList: MomentPostItem[]) => {
    const sorted = [...nextList].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setLocalMoments(sorted);
    if (user.userId) persistMomentsCache(user.userId, sorted);
    onMomentsChange?.(sorted);
  };

  const parentMomentsKey = useMemo(
    () =>
      (moments || [])
        .map((m) => `${m.id}:${m.likes || 0}:${m.comments?.length || 0}:${m.imageUrl ? 1 : 0}`)
        .join('|'),
    [moments]
  );

  React.useEffect(() => {
    if (Array.isArray(moments) && moments.length > 0) {
      const sorted = [...moments].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setLocalMoments(sorted);
      if (user.userId) persistMomentsCache(user.userId, sorted);
    }
  }, [parentMomentsKey, user.userId]);

  React.useEffect(() => {
    const uid = user.userId?.trim();
    if (!uid) return;
    let active = true;
    const loadOwnMoments = async () => {
      setMomentsLoading(true);
      setMomentsError(null);
      try {
        const res = await fetch(`/api/gaming/moments?userId=${encodeURIComponent(uid)}`);
        if (!res.ok) throw new Error('Unable to load moments');
        const data = await res.json();
        if (active && data?.success && Array.isArray(data.moments)) {
          const sorted = [...data.moments].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setLocalMoments(sorted);
          persistMomentsCache(uid, sorted);
          onMomentsChange?.(sorted);
        }
      } catch {
        if (active) {
          setMomentsError('Could not refresh moments right now.');
        }
      } finally {
        if (active) setMomentsLoading(false);
      }
    };
    void loadOwnMoments();
    return () => {
      active = false;
    };
  }, [user.userId]);

  React.useEffect(() => {
    if (!lightboxMoment) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxMoment(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxMoment]);

  const handleMomentPhotoFile = (file?: File | null) => {
    setMomentUploadError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMomentUploadError('Please select a JPG, PNG, or WebP photo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const encodeFit = (maxDim: number, qualities: number[]): string => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) return '';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          let out = '';
          for (const q of qualities) {
            out = canvas.toDataURL('image/jpeg', q);
            if (out.length <= 950_000) return out;
          }
          return out;
        };
        let encoded = encodeFit(1080, [0.84, 0.72, 0.6, 0.48]);
        if (!encoded || encoded.length > 950_000) {
          encoded = encodeFit(800, [0.68, 0.54, 0.42]);
        }
        if (!encoded) {
          setMomentUploadError('Could not process that photo.');
          return;
        }
        setMomentImgUrl(encoded);
      };
      img.onerror = () => setMomentUploadError('Could not load that image.');
      img.src = src;
    };
    reader.onerror = () => setMomentUploadError('Could not read file.');
    reader.readAsDataURL(file);
  };

  const handlePostMoment = async () => {
    if (!user.userId || (!momentCaption.trim() && !momentImgUrl.trim())) return;
    setMomentBusy(true);
    setMomentUploadError(null);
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
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data.moments)) {
        applyMomentsUpdate(data.moments);
        setMomentCaption('');
        setMomentImgUrl('');
        setShowMomentComposer(false);
        setShowMomentsPanel(true);
        emitLiveToast({ kind: 'moment', title: 'Moment posted!', message: 'Your friends can now like and comment.' });
      } else {
        setMomentUploadError(data?.error || 'Moment post failed. Please try again.');
      }
    } catch {
      setMomentUploadError('Network error while posting moment. Please try again.');
    } finally {
      setMomentBusy(false);
    }
  };

  const handleToggleMomentLike = async (momentId: string) => {
    const actorId = currentUserId || (isOwnProfile ? user.userId : '');
    if (!actorId) return;
    try {
      const res = await fetch('/api/gaming/moments/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: actorId, ownerUserId: user.userId, momentId }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data.moments)) {
        applyMomentsUpdate(data.moments);
      }
    } catch {
      // ignore transient like error
    }
  };

  const handleAddMomentComment = async (momentId: string) => {
    const actorId = currentUserId || (isOwnProfile ? user.userId : '');
    const text = commentDraft.trim();
    if (!actorId || !text) return;
    setCommentBusyId(momentId);
    try {
      const res = await fetch('/api/gaming/moments/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: actorId, ownerUserId: user.userId, momentId, text }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data.moments)) {
        applyMomentsUpdate(data.moments);
        setCommentDraft('');
      }
    } catch {
      // ignore transient comment error
    } finally {
      setCommentBusyId(null);
    }
  };

  const handleDeleteMoment = async (momentId: string) => {
    if (!isOwnProfile) return;
    try {
      const res = await fetch('/api/gaming/moments/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: user.userId, momentId }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data.moments)) {
        applyMomentsUpdate(data.moments);
        emitLiveToast({ kind: 'info', title: 'Moment deleted' });
      }
    } catch {
      emitLiveToast({ kind: 'info', title: 'Could not delete moment right now' });
    }
  };

  const activeFrameClass = frame.cssClass || frame.effectClass;
  const isCircleFrame = frame.shape === 'circle' || isShowcaseFrame;
  const hasEffectivePhoto = Boolean(localPhotoUrl || hasCustomPhoto);
  const showRealDpHero = heroMode === 'photo' && hasEffectivePhoto;

  return (
    <div
      className={`w-full bg-white text-[#1f2937] flex flex-col overflow-hidden ${
        embeddedInPage
          ? 'h-[82dvh] max-h-[780px] min-h-[540px] rounded-[28px] shadow-2xl border border-slate-200/80'
          : 'h-full min-h-0 flex-1'
      }`}
    >
      {/* DEDICATED SCROLLABLE BODY (Hero + Sheet + All Lower Options) */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y custom-scrollbar">
      {/* 1. CLEAN SKY-BLUE HERO STAGE */}
      <div
        className="relative w-full h-[272px] sm:h-[292px] shrink-0 overflow-hidden flex items-center justify-center"
        style={{
          background: showRealDpHero
            ? 'radial-gradient(circle at 50% 44%, #d6f4ff 0%, #86dcff 48%, #5ac2fa 100%)'
            : 'linear-gradient(180deg, #5ccdff 0%, #82dcff 60%, #b4e9ff 100%)',
        }}
      >
        {/* Subtle ambient radial aura behind real framed DP */}
        {showRealDpHero && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[238px] h-[238px] rounded-full opacity-45 blur-2xl"
            style={{
              background: `radial-gradient(circle, ${frame.glowColor || '#38bdf8'} 0%, transparent 70%)`,
            }}
          />
        )}

        {showRealDpHero ? (
          <div className="relative z-10 flex flex-col items-center justify-center">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  if (isOwnProfile) {
                    setStudioTab('frames');
                    setStudioOpen(true);
                  } else {
                    onOpenPhotoLightbox?.();
                  }
                }}
                className={`relative block ${
                  isShowcaseFrame ? 'p-0' : 'p-[6px] frame-bezel-tight ' + activeFrameClass
                } ${
                  isCircleFrame ? 'rounded-full' : ''
                } shadow-[0_18px_40px_rgba(14,116,144,0.32)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer`}
                title={
                  isOwnProfile
                    ? 'Tap to change photo or preview frames'
                    : `${user.fullName} • ${frame.name}`
                }
              >
                <div
                  className={`relative z-10 w-[148px] h-[148px] sm:w-[158px] sm:h-[158px] overflow-hidden bg-slate-900 ${
                    isCircleFrame ? 'rounded-full' : ''
                  } ${isShowcaseFrame ? 'border-2 border-white/80' : ''}`}
                >
                  <img
                    src={heroSrc}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (heroSrc !== DEFAULT_AVATAR_SVG) setHeroSrc(DEFAULT_AVATAR_SVG);
                    }}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                {isShowcaseFrame && <ShowcaseFrameArt frameId={localFrameId} />}
              </button>

              {isOwnProfile && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setStudioTab('frames');
                      setStudioOpen(true);
                    }}
                    title="Preview & Equip Frames"
                    aria-label="Preview and equip profile frames"
                    className="absolute bottom-1 left-1 z-20 w-8 h-8 rounded-full bg-white hover:bg-amber-50 text-amber-500 border border-amber-200 shadow-lg flex items-center justify-center cursor-pointer transition active:scale-95"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStudioTab('photo');
                      setStudioOpen(true);
                    }}
                    title="Upload & Adjust Photo"
                    aria-label="Upload and adjust profile photo"
                    className="absolute bottom-1 right-1 z-20 w-8 h-8 rounded-full bg-white hover:bg-sky-50 text-sky-600 border border-sky-200 shadow-lg flex items-center justify-center cursor-pointer transition active:scale-95"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="relative w-full h-[94%] flex items-end justify-center pt-4 self-end">
            <div className="w-full h-full flex items-end justify-center pointer-events-none">
              <HeroBustIllustration
                preset={avatarPreset}
                isFemale={genderIsFemale}
                name={user.fullName}
              />
            </div>
            {isOwnProfile && (
              <div className="absolute bottom-3 right-3.5 z-20 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStudioTab('frames');
                    setStudioOpen(true);
                  }}
                  title="Preview & Equip Frames"
                  aria-label="Preview and equip profile frames"
                  className="w-8 h-8 rounded-full bg-white/95 hover:bg-amber-50 text-amber-500 border border-amber-200 shadow-md flex items-center justify-center cursor-pointer transition active:scale-95"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioTab('photo');
                    setStudioOpen(true);
                  }}
                  title="Upload & Adjust Photo"
                  aria-label="Upload and adjust profile photo"
                  className="w-8 h-8 rounded-full bg-white/95 hover:bg-sky-50 text-sky-600 border border-sky-200 shadow-md flex items-center justify-center cursor-pointer transition active:scale-95"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Top Bar: Bare White Back Arrow (Left) + Two Translucent Circle Buttons (Right) */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between z-30">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-full bg-slate-900/15 hover:bg-white/25 backdrop-blur-xs text-white flex items-center justify-center cursor-pointer transition active:scale-95"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5 drop-shadow-sm" strokeWidth={2.4} />
            </button>
          ) : (
            <span className="w-9 h-9" />
          )}

          <div className="relative flex items-center gap-2">
            {/* Button 1: Flip between Real DP & Illustrated Avatar */}
            <button
              type="button"
              onClick={() => {
                if (hasEffectivePhoto) {
                  setHeroMode((m) => (m === 'avatar' ? 'photo' : 'avatar'));
                } else if (isOwnProfile) {
                  setStudioTab('photo');
                  setStudioOpen(true);
                } else if (onOpenFrameStudio) {
                  onOpenFrameStudio();
                } else if (onChangePhoto) {
                  onChangePhoto();
                }
              }}
              className="w-9 h-9 rounded-full bg-slate-900/20 hover:bg-slate-900/35 backdrop-blur-sm border border-white/45 text-white flex items-center justify-center cursor-pointer transition active:scale-95 shadow-sm"
              title={
                hasCustomPhoto
                  ? heroMode === 'avatar'
                    ? 'Show Uploaded DP'
                    : 'Show Avatar'
                  : 'Switch View / 4D & 16D Frames'
              }
              aria-label="Switch avatar view"
            >
              <Repeat2 className="w-[18px] h-[18px] drop-shadow-sm" strokeWidth={2.2} />
            </button>

            {/* Button 2: Settings / Edit Profile */}
            <button
              type="button"
              onClick={() => {
                if (isOwnProfile) {
                  setMenuOpen(false);
                  setEditModalOpen(true);
                } else {
                  setMenuOpen((v) => !v);
                }
              }}
              className="w-9 h-9 rounded-full bg-slate-900/20 hover:bg-slate-900/35 backdrop-blur-sm border border-white/45 text-white flex items-center justify-center cursor-pointer transition active:scale-95 shadow-sm"
              title={isOwnProfile ? 'Edit Profile & Settings' : 'Profile Options'}
              aria-label="Profile settings"
            >
              <Settings className="w-[18px] h-[18px] drop-shadow-sm" strokeWidth={2.2} />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-11 w-60 max-h-[60dvh] overflow-y-auto overscroll-contain custom-scrollbar rounded-2xl bg-slate-900/95 backdrop-blur-md text-white border border-white/15 shadow-2xl p-1.5 space-y-0.5 z-40 text-xs font-bold">
                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setStudioTab('photo');
                      setStudioOpen(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Camera className="w-3.5 h-3.5 text-sky-300" />
                      <span>Photo & Frame Studio</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-300 text-[9px] font-black">
                      NEW
                    </span>
                  </button>
                )}

                {onOpenFrameStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setStudioTab('frames');
                      setStudioOpen(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Palette className="w-3.5 h-3.5 text-amber-300" />
                      <span>Profile Frames</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[9px] font-black">
                      {isShowcaseFrame ? 'PRO' : frame.dimension}
                    </span>
                  </button>
                )}

                {isOwnProfile && onEditProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEditProfile();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Edit Profile</span>
                  </button>
                )}

                {isOwnProfile && onOpenAccountHub && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAccountHub();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    <span>Account & Wallet Hub</span>
                  </button>
                )}

                {onOpenQrCard && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenQrCard();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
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
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Change Photo</span>
                  </button>
                )}

                {isOwnProfile && onOpenProfileStyle && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfileStyle();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-300" />
                    <span>Profile Display Style</span>
                  </button>
                )}

                {isOwnProfile && onOpenVisitors && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenVisitors();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Profile Visitors ({profileViews})</span>
                  </button>
                )}

                {onOpenPhotoLightbox && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPhotoLightbox();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-slate-300" />
                    <span>View Full Photo</span>
                  </button>
                )}

                {onToggleLike && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleLike();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        likedByMe ? 'fill-rose-500 text-rose-500' : 'text-rose-300'
                      }`}
                    />
                    <span>
                      {likedByMe ? 'Liked' : 'Like Profile'} ({profileLikes})
                    </span>
                  </button>
                )}

                {!isOwnProfile && onFriendAction && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setMenuOpen(false);
                      onFriendAction(
                        friendshipState === 'friends'
                          ? 'unfriend'
                          : friendshipState === 'received'
                          ? 'accept'
                          : friendshipState === 'sent'
                          ? 'cancel'
                          : 'send'
                      );
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    {friendshipState === 'friends' ? (
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5 text-sky-400" />
                    )}
                    <span>
                      {friendshipState === 'friends'
                        ? 'Friends (Unfriend)'
                        : friendshipState === 'received'
                        ? 'Accept Friend Request'
                        : friendshipState === 'sent'
                        ? 'Cancel Request'
                        : 'Add Friend'}
                    </span>
                  </button>
                )}

                {onOpenTitleShowroom && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenTitleShowroom();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5 text-violet-300" />
                    <span>Titles &amp; Badges</span>
                  </button>
                )}

                {onOpenFamily && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenFamily();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-pink-300" />
                    <span>Family Club</span>
                  </button>
                )}

                {onOpenMyHome && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenMyHome();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Home className="w-3.5 h-3.5 text-teal-300" />
                    <span>My Home</span>
                  </button>
                )}

                {onOpenPlayShow && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPlayShow();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-orange-300" />
                    <span>Shop &amp; Effects</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleCopyShare();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
                >
                  {copiedShare ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-sky-300" />
                  )}
                  <span>{copiedShare ? 'Link Copied' : 'Share Profile'}</span>
                </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. PURE WHITE ROUNDED SHEET */}
      <div className="relative z-10 -mt-5 rounded-t-[26px] bg-white px-5 pt-4 pb-5 flex flex-col">
        {/* Name */}
        <h2 className="text-[20px] sm:text-[21px] font-bold tracking-tight text-[#1f2937] leading-snug truncate">
          {user.fullName}
        </h2>

        {/* Compact Meta Row: Gender · Lv.1 · Score Badge (left) | Flag + Country (right) */}
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`text-[15px] font-bold leading-none ${
                genderIsFemale ? 'text-pink-500' : 'text-[#2fa8ff]'
              }`}
              title={genderIsFemale ? 'Female' : 'Male'}
            >
              {genderIsFemale ? '♀' : '♂'}
            </span>
            <span
              role="button"
              tabIndex={0}
              onClick={() => setLevelModalState({ open: true, tab: 'active' })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setLevelModalState({ open: true, tab: 'active' });
                }
              }}
              title="View Active Levels & Rules"
              className="px-1.5 py-[2.5px] rounded-[5px] bg-gradient-to-r from-[#ff7a45] to-[#f9663e] text-white text-[10px] font-bold leading-none tabular-nums shadow-xs cursor-pointer hover:brightness-105 active:scale-95 transition"
            >
              Lv.{level}
            </span>
            <span
              role="button"
              tabIndex={0}
              onClick={() => setLevelModalState({ open: true, tab: 'charm' })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setLevelModalState({ open: true, tab: 'charm' });
                }
              }}
              className={`min-w-[18px] px-1.5 py-[2.5px] rounded-[5px] text-white text-[10px] font-bold leading-none tabular-nums text-center cursor-pointer hover:brightness-105 active:scale-95 transition ${
                charms > 0
                  ? 'bg-gradient-to-r from-[#a78bfa] to-[#ec4899] shadow-xs'
                  : 'bg-[#c7c9e0]'
              }`}
              title={`Charm Levels (${charms.toLocaleString()} points)`}
            >
              {charms.toLocaleString()}
            </span>
            {Math.max(Number(gamerStats?.vipLevel || 0), localVipLevel) >= 1 && (
              <span
                className="px-1.5 py-[2.5px] rounded-[5px] bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950 text-[10px] font-black leading-none inline-flex items-center gap-0.5 shadow-xs"
                title={`VIP ${Math.max(Number(gamerStats?.vipLevel || 0), localVipLevel)} Active`}
              >
                <Crown className="w-2.5 h-2.5" />
                VIP {Math.max(Number(gamerStats?.vipLevel || 0), localVipLevel)}
              </span>
            )}
            {(() => {
              const pinnedBadge = localFeaturedBadgeId
                ? BADGES_CATALOG.find((b) => b.id === localFeaturedBadgeId)
                : null;
              if (!pinnedBadge) return null;
              return (
                <span
                  title={pinnedBadge.name}
                  className="px-1 py-[2px] rounded-[5px] bg-amber-50 border border-amber-200 text-[10px] leading-none shadow-xs"
                >
                  {pinnedBadge.icon}
                </span>
              );
            })()}
          </div>

          <div className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#7f8794] shrink-0">
            <span className="text-[14px] leading-none">{countryFlag}</span>
            <span>{countryLabel}</span>
          </div>
        </div>

        {/* Equipped Live Title Ribbon */}
        {(() => {
          const shownTitle = localActiveTitle || gamerStats?.activeTitle || user.activeTitle || '';
          if (!shownTitle) return null;
          const meta = TITLES_CATALOG.find((t) => t.label === shownTitle);
          return (
            <div className="mt-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-[3px] rounded-full bg-gradient-to-r ${
                  meta?.gradient || 'from-sky-500 to-indigo-500'
                } text-white text-[10px] font-black leading-none shadow-xs`}
              >
                <span>{meta?.icon || '🏷️'}</span>
                <span>{shownTitle}</span>
              </span>
            </div>
          );
        })()}

        {/* ID Row */}
        <div className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#9aa1ad]">
          <span className="tabular-nums tracking-wide">ID:{displayId}</span>
          <button
            type="button"
            onClick={handleCopyId}
            className="p-0.5 rounded hover:bg-slate-100 text-[#aeb5c0] hover:text-sky-500 cursor-pointer transition"
            title="Copy ID"
            aria-label="Copy ID"
          >
            {copiedId ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Section List */}
        <div className="mt-4 space-y-4 flex-1">
          {/* Moments */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowMomentsPanel((v) => !v)}
              className="w-full flex items-center justify-between text-left cursor-pointer py-0.5"
            >
              <div className="flex items-center gap-2">
                <h3 className="text-[15.5px] font-bold text-[#1f2937]">Moments</h3>
                <span className="text-[12.5px] font-medium text-[#9aa1ad] tabular-nums">
                  {localMoments.length}
                </span>
              </div>
              {showMomentsPanel ? (
                <ChevronDown className="w-4 h-4 text-[#b4bcc8]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#b4bcc8]" />
              )}
            </button>

            {showMomentsPanel && (
              <div className="space-y-2.5">
                {isOwnProfile && (
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => setShowMomentComposer((v) => !v)}
                      className="px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showMomentComposer ? 'Close' : 'Add Moment'}</span>
                    </button>
                  </div>
                )}

                {isOwnProfile && showMomentComposer && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <textarea
                      value={momentCaption}
                      onChange={(e) => setMomentCaption(e.target.value)}
                      placeholder="Share a moment with your friends..."
                      maxLength={180}
                      rows={2}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 outline-none focus:border-sky-400 resize-none"
                    />
                    {momentImgUrl && (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100/90 flex items-center justify-center">
                        <img
                          src={momentImgUrl}
                          alt="Preview"
                          className="w-full max-h-72 object-contain mx-auto block"
                        />
                        <button
                          type="button"
                          onClick={() => setMomentImgUrl('')}
                          aria-label="Remove photo"
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-900/80 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                    {momentUploadError && (
                      <p className="text-[11px] font-semibold text-rose-600">{momentUploadError}</p>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <label className="px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition">
                        <Camera className="w-3.5 h-3.5 text-sky-500" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            handleMomentPhotoFile(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={momentBusy || (!momentCaption.trim() && !momentImgUrl.trim())}
                        onClick={handlePostMoment}
                        className="px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
                      >
                        {momentBusy ? 'Posting...' : 'Post'}
                      </button>
                    </div>
                  </div>
                )}

                {momentsError && localMoments.length === 0 && (
                  <p className="text-[11px] text-rose-500">{momentsError}</p>
                )}

                {momentsLoading && localMoments.length === 0 ? (
                  <p className="text-xs text-[#9aa1ad]">Loading moments...</p>
                ) : localMoments.length === 0 ? (
                  <p className="text-xs text-[#9aa1ad]">No moments posted yet.</p>
                ) : (
                  <div className="space-y-3">
                    {localMoments.map((m) => {
                      const actorUid = (currentUserId || (isOwnProfile ? user.userId : '')).toUpperCase();
                      const isLiked = Boolean(actorUid && (m.likedBy || []).includes(actorUid));
                      const comments = m.comments || [];
                      const isCommentsOpen = expandedCommentsId === m.id;
                      const isBroken = Boolean(brokenMomentIds[m.id]);
                      return (
                        <div
                          key={m.id}
                          className="rounded-2xl bg-slate-50 border border-slate-200/80 overflow-hidden"
                        >
                          {m.imageUrl && (
                            isBroken ? (
                              <div className="w-full py-10 bg-slate-100 text-slate-400 text-xs font-medium text-center border-b border-slate-200/70">
                                Photo unavailable
                              </div>
                            ) : (
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() =>
                                  setLightboxMoment({
                                    imageUrl: m.imageUrl!,
                                    caption: m.caption,
                                    createdAt: m.createdAt,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setLightboxMoment({
                                      imageUrl: m.imageUrl!,
                                      caption: m.caption,
                                      createdAt: m.createdAt,
                                    });
                                  }
                                }}
                                aria-label="View full photo"
                                className="relative w-full bg-slate-100/90 border-b border-slate-200/70 cursor-zoom-in group"
                              >
                                <img
                                  src={m.imageUrl}
                                  alt={m.caption || 'Moment photo'}
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                  onError={() =>
                                    setBrokenMomentIds((prev) => ({ ...prev, [m.id]: true }))
                                  }
                                  className="w-full max-h-[540px] object-contain mx-auto block"
                                />
                                <span className="pointer-events-none absolute bottom-2 right-2 px-2 py-1 rounded-full bg-slate-900/65 text-white text-[10px] font-semibold inline-flex items-center gap-1 opacity-85 group-hover:opacity-100 transition">
                                  <ZoomIn className="w-3 h-3" />
                                  <span>Full</span>
                                </span>
                              </div>
                            )
                          )}
                          <div className="p-2.5 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs text-slate-800 font-medium leading-relaxed break-words flex-1">
                                {m.caption}
                              </p>
                              {isOwnProfile && (
                                <button
                                  type="button"
                                  aria-label="Delete moment"
                                  onClick={() => handleDeleteMoment(m.id)}
                                  className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  disabled={!actorUid}
                                  onClick={() => handleToggleMomentLike(m.id)}
                                  className={`inline-flex items-center gap-1 font-bold cursor-pointer transition ${
                                    isLiked ? 'text-rose-500' : 'text-slate-500 hover:text-rose-500'
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500' : ''}`} />
                                  <span className="tabular-nums">{m.likes || 0}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExpandedCommentsId((prev) => (prev === m.id ? null : m.id));
                                    setCommentDraft('');
                                  }}
                                  className="inline-flex items-center gap-1 font-bold text-slate-500 hover:text-sky-500 cursor-pointer"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span className="tabular-nums">{comments.length}</span>
                                </button>
                              </div>
                              <span className="text-[10px] text-slate-400">
                                {new Date(m.createdAt).toLocaleDateString()}
                              </span>
                            </div>

                            {isCommentsOpen && (
                              <div className="pt-2 border-t border-slate-200/80 space-y-2">
                                {comments.length === 0 ? (
                                  <p className="text-[10.5px] text-slate-400">No comments yet.</p>
                                ) : (
                                  <div className="space-y-1.5 max-h-36 overflow-y-auto overscroll-contain custom-scrollbar">
                                    {comments.map((c) => (
                                      <div key={c.id} className="text-[11px] bg-white rounded-xl px-2.5 py-1.5 border border-slate-100">
                                        <span className="font-bold text-slate-900 mr-1.5">{c.fullName}:</span>
                                        <span className="text-slate-700 break-words">{c.text}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {actorUid && (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={commentDraft}
                                      onChange={(e) => setCommentDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') void handleAddMomentComment(m.id);
                                      }}
                                      placeholder="Write a comment..."
                                      maxLength={240}
                                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-900 outline-none focus:border-sky-400"
                                    />
                                    <button
                                      type="button"
                                      disabled={commentBusyId === m.id || !commentDraft.trim()}
                                      onClick={() => handleAddMomentComment(m.id)}
                                      aria-label="Send comment"
                                      className="w-8 h-8 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-45 text-white flex items-center justify-center cursor-pointer shrink-0"
                                    >
                                      <Send className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Gift Wall — Cosmic Midnight Design matching uploaded Gift Wall UI */}
          {(() => {
            const effectiveWallStats = (localGamerStatsOverride || gamerStats) as GamerProgressClient | null;
            const wallMap = (effectiveWallStats?.giftWallProgress || {}) as Record<
              string,
              { count: number; stars: number }
            >;
            const litGiftsCount = Object.values(wallMap).filter((v) => v.count > 0).length;
            const totalWallStars = Object.values(wallMap).reduce((s, v) => s + (v.stars || 0), 0);
            const maxWallStars = GIFT_WALL_CATALOG.length * 3;
            const charmLv = Math.floor(charms / 1000);
            const charmInLv = charms % 1000;
            const charmRem = Math.max(0, 1000 - charmInLv);
            const charmBarPct = Math.min(100, Math.round((charmInLv / 1000) * 100));
            const previewGifts = [...GIFT_WALL_CATALOG]
              .sort((a, b) => {
                const aLit = (wallMap[a.id]?.count || 0) > 0 ? 1 : 0;
                const bLit = (wallMap[b.id]?.count || 0) > 0 ? 1 : 0;
                if (aLit !== bLit) return bLit - aLit;
                return b.costCoins - a.costCoins;
              })
              .slice(0, 8);
            const handleOpenFullGiftWall = () => {
              if (onOpenGiftWall) {
                onOpenGiftWall();
              } else {
                setInternalGiftWallOpen(true);
              }
            };

            return (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setShowGiftWall((v) => !v)}
                  className="w-full flex items-center justify-between text-left cursor-pointer py-1 px-0.5 group"
                >
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15.5px] font-extrabold text-[#121326] tracking-tight group-hover:text-[#ff4e74] transition-colors">
                      Gift Wall
                    </h3>
                    <span className="text-[11.5px] font-semibold text-[#8c94a6] tabular-nums">
                      {litGiftsCount}/{GIFT_WALL_CATALOG.length} · ★{totalWallStars}
                    </span>
                  </div>
                  {showGiftWall ? (
                    <ChevronDown className="w-4 h-4 text-[#9aa1ad]" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#9aa1ad]" />
                  )}
                </button>

                {showGiftWall && (
                  <div className="rounded-2xl bg-[#141528] text-white p-3.5 space-y-3 border border-[#2a2c48] shadow-[0_12px_30px_rgba(18,19,38,0.22)] relative overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-gradient-to-br from-[#ff5c77]/20 via-purple-500/15 to-transparent blur-2xl"
                    />

                    {/* Stats & Shield Summary Row */}
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-6">
                        <div>
                          <div className="text-[18px] font-extrabold text-white tabular-nums leading-none">
                            {litGiftsCount}
                            <span className="text-[12px] font-medium text-slate-400">
                              /{GIFT_WALL_CATALOG.length}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-slate-400 mt-1">Gift</div>
                        </div>
                        <div>
                          <div className="text-[18px] font-extrabold text-white tabular-nums leading-none">
                            {totalWallStars}
                            <span className="text-[12px] font-medium text-slate-400">
                              /{maxWallStars}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-slate-400 mt-1">Star</div>
                        </div>
                      </div>

                      <div className="relative w-12 h-12 shrink-0">
                        <img
                          src={giftShieldEmblem}
                          alt="Gift shield"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain rounded-lg mix-blend-lighten"
                        />
                        <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded bg-[#141528] border border-slate-400/50 text-[8.5px] font-black text-white tabular-nums leading-none">
                          {charmLv}
                        </span>
                      </div>
                    </div>

                    {/* Charm Progress */}
                    <div className="relative z-10 space-y-1">
                      <div className="h-[5px] w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#ff6a85] via-[#ff8fa3] to-[#c084fc] transition-all duration-500"
                          style={{ width: `${Math.max(charmBarPct, charmInLv > 0 ? 3 : 0)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-slate-400 tabular-nums">
                        <span>{charmInLv.toLocaleString()}/1000</span>
                        <span>
                          Need <strong className="text-[#ff5c77]">{charmRem.toLocaleString()}</strong>{' '}
                          more Charm
                        </span>
                      </div>
                    </div>

                    {/* Top 3 Gift Senders */}
                    {computedTopSenders.length > 0 && (
                      <div className="relative z-10 grid grid-cols-3 gap-2">
                        {computedTopSenders.map((sender, idx) => (
                          <div
                            key={sender.userId}
                            className="rounded-xl bg-white/[0.06] border border-white/[0.08] p-2 flex flex-col items-center text-center gap-1"
                          >
                            <span
                              className={`text-[9px] font-black leading-none ${
                                idx === 0
                                  ? 'text-amber-300'
                                  : idx === 1
                                  ? 'text-slate-300'
                                  : 'text-orange-300'
                              }`}
                            >
                              {['1st', '2nd', '3rd'][idx]}
                            </span>
                            <img
                              src={sender.photoUrl || DEFAULT_AVATAR_SVG}
                              alt={sender.fullName}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                if (e.currentTarget.src !== DEFAULT_AVATAR_SVG) {
                                  e.currentTarget.src = DEFAULT_AVATAR_SVG;
                                }
                              }}
                              className="w-7 h-7 rounded-full object-cover object-top border border-white/25 bg-slate-700"
                            />
                            <span className="text-[9.5px] font-semibold text-white truncate max-w-full leading-tight">
                              {sender.isSelf ? `${sender.fullName} (Self)` : sender.fullName}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Mini 4-Column Gift Wall Preview Tiles */}
                    <div className="relative z-10 grid grid-cols-4 gap-1.5">
                      {previewGifts.map((g) => {
                        const slot = wallMap[g.id];
                        const isLit = Boolean(slot && slot.count > 0);
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={handleOpenFullGiftWall}
                            className={`rounded-xl px-1 py-2 border flex flex-col items-center text-center cursor-pointer transition hover:border-[#ff7a92]/60 ${
                              isLit
                                ? 'bg-gradient-to-b from-[#252343] to-[#1a1a32] border-amber-300/35'
                                : 'bg-[#1c1e34] border-white/[0.06]'
                            }`}
                          >
                            <span
                              className={`text-2xl leading-none ${
                                isLit ? '' : 'grayscale opacity-75'
                              }`}
                            >
                              {g.icon}
                            </span>
                            <span className="text-[9.5px] font-semibold text-white/90 truncate w-full mt-1">
                              {g.label}
                            </span>
                            <span className="mt-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#ff7a92] to-[#ff4d72] text-[9px] font-bold text-white leading-none">
                              Send
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenFullGiftWall}
                      className="relative z-10 w-full py-2.5 rounded-full bg-gradient-to-r from-[#ff7a92] to-[#ff4d72] hover:brightness-110 text-white text-[12.5px] font-extrabold cursor-pointer transition shadow-[0_6px_20px_rgba(255,77,114,0.3)]"
                    >
                      Open Full Gift Wall ({GIFT_WALL_CATALOG.length} Gifts)
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Signature */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[15.5px] font-bold text-[#1f2937]">Signature</h3>
              {isOwnProfile && onEditProfile && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="text-[11px] font-semibold text-sky-500 hover:underline cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>
            <p className="text-[13.5px] text-[#8e95a2] leading-relaxed">
              {signatureText || 'This person says nothing!'}
            </p>
          </div>

          {/* BFF 4-Card Warm Golden Grid (Working Invite & Accept Flow) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-[15.5px] font-bold text-[#1f2937]">BFF</h3>
                {isOwnProfile && incomingBffInvites.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9.5px] font-black leading-none">
                    {incomingBffInvites.length} Invite{incomingBffInvites.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isOwnProfile) {
                    setBffSlotPickerTag((prev) => (prev ? null : 'Bestie'));
                  } else if (onInviteBff || onSetRelationship) {
                    setBffSlotPickerTag((prev) => (prev ? null : 'Bestie'));
                  }
                }}
                className="p-1 -mr-1 rounded-full hover:bg-slate-100 text-[#b4bcc8] hover:text-amber-600 cursor-pointer transition"
                aria-label="Open BFF slots"
              >
                {bffSlotPickerTag ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            </div>

            {bffFeedback && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800 flex items-center justify-between gap-2">
                <span>{bffFeedback}</span>
                <button
                  type="button"
                  onClick={() => setBffFeedback(null)}
                  className="text-amber-600 font-black cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="grid grid-cols-4 gap-2">
              {BFF_SLOT_CONFIG.map((slot) => {
                const matchedBond = activeBonds.find(
                  (b) => b.tag === slot.tag || (slot.fallbackTag && b.tag === slot.fallbackTag)
                );
                const pendingForSlot = isOwnProfile
                  ? pendingInvites.find(
                      (i) => i.tag === slot.tag || (slot.fallbackTag && i.tag === slot.fallbackTag)
                    )
                  : undefined;
                const isIncomingSlot =
                  pendingForSlot && pendingForSlot.toUserId?.toUpperCase() === user.userId.toUpperCase();
                return (
                  <button
                    key={slot.slotLabel}
                    type="button"
                    disabled={Boolean(relBusy)}
                    onClick={async () => {
                      setBffFeedback(null);
                      if (isOwnProfile) {
                        setBffSlotPickerTag((prev) => (prev === slot.tag ? null : slot.tag));
                        return;
                      }
                      if (matchedBond?.targetUserId && onSetRelationship) {
                        setBffSlotPickerTag((prev) => (prev === slot.tag ? null : slot.tag));
                        return;
                      }
                      if (onInviteBff) {
                        setRelBusy(slot.tag);
                        try {
                          await onInviteBff(user.userId, slot.tag);
                          setBffFeedback(`Invite sent for ${slot.slotLabel}!`);
                        } finally {
                          setRelBusy(null);
                        }
                      } else if (onSetRelationship) {
                        setRelBusy(slot.tag);
                        try {
                          await onSetRelationship(user.userId, slot.tag);
                        } finally {
                          setRelBusy(null);
                        }
                      }
                    }}
                    className={`relative rounded-xl overflow-hidden bg-gradient-to-b from-[#fff7dc] via-[#fff0bd] to-[#ffe699] border px-1 pt-0 pb-2.5 flex flex-col items-center justify-between min-h-[104px] text-center cursor-pointer transition hover:brightness-[0.98] active:scale-[0.97] shadow-[0_3px_10px_rgba(245,193,90,0.14)] ${
                      bffSlotPickerTag === slot.tag
                        ? 'border-amber-500 ring-2 ring-amber-300/70'
                        : 'border-[#f5e1a4]/70'
                    }`}
                  >
                    {/* Peach Top Ribbon Notch with White Icon */}
                    <span className="w-[74%] h-[22px] rounded-b-lg bg-[#ffd18f] flex items-center justify-center shrink-0 mb-1.5">
                      <BffSlotGlyph glyph={slot.glyph} />
                    </span>

                    <span className="text-[10.5px] font-bold text-[#ba8827] leading-tight px-0.5 whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
                      {slot.slotLabel}
                    </span>

                    {matchedBond ? (
                      <div className="mt-1.5 flex flex-col items-center gap-1 min-w-0 w-full">
                        <img
                          src={matchedBond.targetPhotoUrl || DEFAULT_AVATAR_SVG}
                          alt={matchedBond.targetName}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== DEFAULT_AVATAR_SVG) {
                              e.currentTarget.src = DEFAULT_AVATAR_SVG;
                            }
                          }}
                          className="w-8 h-8 rounded-full object-cover object-top border-2 border-white shadow-sm bg-slate-200"
                        />
                        <span className="px-1.5 py-0.5 rounded-full bg-white/90 border border-amber-200 text-[9px] font-bold text-slate-800 truncate max-w-full leading-none">
                          {matchedBond.targetName}
                        </span>
                      </div>
                    ) : pendingForSlot ? (
                      <div className="mt-1.5 flex flex-col items-center gap-1">
                        <span className={`w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-black text-white shadow-sm ${
                          isIncomingSlot ? 'bg-emerald-500' : 'bg-amber-400'
                        }`}>
                          {isIncomingSlot ? '!' : '•••'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[8.5px] font-black leading-none text-white ${
                          isIncomingSlot ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}>
                          {isIncomingSlot ? 'Accept' : 'Pending'}
                        </span>
                      </div>
                    ) : (
                      <span className="mt-2 w-8 h-8 rounded-full bg-[#e8cfa1]/80 border border-white/60 text-white flex items-center justify-center shadow-inner">
                        <Plus className="w-4 h-4" strokeWidth={2.5} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Pending Incoming & Sent BFF Invites (Own Profile) */}
            {isOwnProfile && (incomingBffInvites.length > 0 || outgoingBffInvites.length > 0) && (
              <div className="space-y-1.5">
                {incomingBffInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={inv.fromPhotoUrl || DEFAULT_AVATAR_SVG}
                        alt={inv.fromName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover object-top border border-emerald-300 shrink-0 bg-slate-200"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {inv.fromName}
                        </div>
                        <div className="text-[10.5px] font-semibold text-emerald-700 truncate">
                          Invited you as {inv.tag}
                        </div>
                      </div>
                    </div>
                    {onRespondBffInvite && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={Boolean(relBusy)}
                          onClick={async () => {
                            setRelBusy(inv.id);
                            try {
                              await onRespondBffInvite(inv.id, 'accept');
                              setBffFeedback(`You & ${inv.fromName} are now ${inv.tag}!`);
                            } finally {
                              setRelBusy(null);
                            }
                          }}
                          className="min-h-[30px] px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-[10.5px] font-black cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(relBusy)}
                          onClick={async () => {
                            setRelBusy(inv.id);
                            try {
                              await onRespondBffInvite(inv.id, 'reject');
                            } finally {
                              setRelBusy(null);
                            }
                          }}
                          className="min-h-[30px] px-2 py-1 rounded-full bg-white border border-slate-300 text-slate-600 text-[10.5px] font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {outgoingBffInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-2 rounded-2xl bg-amber-50/90 border border-amber-200 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={inv.toPhotoUrl || DEFAULT_AVATAR_SVG}
                        alt={inv.toName}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover object-top border border-amber-300 shrink-0 bg-slate-200"
                      />
                      <span className="text-[11px] font-bold text-amber-900 truncate">
                        Sent {inv.tag} invite to {inv.toName}
                      </span>
                    </div>
                    {onRespondBffInvite && (
                      <button
                        type="button"
                        disabled={Boolean(relBusy)}
                        onClick={async () => {
                          setRelBusy(inv.id);
                          try {
                            await onRespondBffInvite(inv.id, 'cancel');
                          } finally {
                            setRelBusy(null);
                          }
                        }}
                        className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-amber-800 text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Own Profile Slot Picker & Bond Manager */}
            {isOwnProfile && bffSlotPickerTag && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-amber-900">
                    {bffSlotPickerTag} Slot — Invite a Friend
                  </span>
                  <button
                    type="button"
                    onClick={() => setBffSlotPickerTag(null)}
                    className="w-6 h-6 rounded-full bg-white/80 text-slate-500 font-bold cursor-pointer flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>

                {/* Show existing bond in this slot with Remove option */}
                {activeBonds
                  .filter((b) => b.tag === bffSlotPickerTag)
                  .map((b) => (
                    <div
                      key={b.targetUserId}
                      className="p-2 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={b.targetPhotoUrl || DEFAULT_AVATAR_SVG}
                          alt={b.targetName}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-full object-cover object-top bg-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{b.targetName}</div>
                          <div className="text-[10px] text-amber-700 font-semibold">
                            Bond Charm: {b.charmScore || 10}
                          </div>
                        </div>
                      </div>
                      {onSetRelationship && (
                        <button
                          type="button"
                          disabled={Boolean(relBusy)}
                          onClick={async () => {
                            setRelBusy(b.targetUserId);
                            try {
                              await onSetRelationship(b.targetUserId, null);
                              setBffFeedback(`Removed ${b.targetName} from ${bffSlotPickerTag}.`);
                            } finally {
                              setRelBusy(null);
                            }
                          }}
                          className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}

                <input
                  type="text"
                  value={bffSearch}
                  onChange={(e) => setBffSearch(e.target.value)}
                  placeholder="Search friends by name or ID..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-amber-200 text-xs text-slate-900 outline-none focus:border-amber-400"
                />

                {filteredBffPeers.length === 0 ? (
                  <p className="text-[11px] text-amber-800/75 text-center py-2">
                    No matching players found.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto overscroll-contain custom-scrollbar pr-0.5">
                    {filteredBffPeers.map((peer) => {
                      const alreadyBonded = Boolean(gamerStats?.relationships?.[peer.userId.toUpperCase()]);
                      const alreadyPending = pendingInvites.some(
                        (i) => i.toUserId?.toUpperCase() === peer.userId.toUpperCase()
                      );
                      return (
                        <div
                          key={peer.userId}
                          className="p-1.5 pr-2 rounded-xl bg-white border border-amber-200/80 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={peer.photoUrl || DEFAULT_AVATAR_SVG}
                              alt={peer.fullName}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                if (e.currentTarget.src !== DEFAULT_AVATAR_SVG) {
                                  e.currentTarget.src = DEFAULT_AVATAR_SVG;
                                }
                              }}
                              className="w-7 h-7 rounded-full object-cover object-top bg-slate-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">{peer.fullName}</div>
                              <div className="text-[10px] text-slate-500">Lv.{peer.level || 1}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(relBusy) || alreadyPending}
                            onClick={async () => {
                              setRelBusy(peer.userId);
                              try {
                                if (onInviteBff) {
                                  await onInviteBff(peer.userId, bffSlotPickerTag);
                                  setBffFeedback(`Sent ${bffSlotPickerTag} invite to ${peer.fullName}!`);
                                } else if (onSetRelationship) {
                                  await onSetRelationship(peer.userId, bffSlotPickerTag);
                                  setBffFeedback(`Bonded with ${peer.fullName}!`);
                                }
                                setBffSlotPickerTag(null);
                              } finally {
                                setRelBusy(null);
                              }
                            }}
                            className={`min-h-[28px] px-2.5 py-1 rounded-full text-[10.5px] font-black cursor-pointer shrink-0 transition ${
                              alreadyPending
                                ? 'bg-amber-100 text-amber-700 cursor-default'
                                : alreadyBonded
                                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                : 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950'
                            }`}
                          >
                            {alreadyPending ? 'Pending' : alreadyBonded ? 'Switch' : 'Invite'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Other User Profile Slot Action Picker */}
            {!isOwnProfile && bffSlotPickerTag && (onInviteBff || onSetRelationship) && (
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[11px] font-bold text-slate-700">
                  Invite {user.fullName} to a BFF slot:
                </div>
                <div className="flex flex-wrap gap-1.5">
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
                            if (active && onSetRelationship) {
                              await onSetRelationship(user.userId, null);
                              setBffFeedback(`Removed ${tag} bond.`);
                            } else if (onInviteBff) {
                              await onInviteBff(user.userId, tag);
                              setBffFeedback(`Sent ${tag} invite to ${user.fullName}!`);
                            } else if (onSetRelationship) {
                              await onSetRelationship(user.userId, tag);
                            }
                            setBffSlotPickerTag(null);
                          } finally {
                            setRelBusy(null);
                          }
                        }}
                        className={`min-h-[30px] px-2.5 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition ${
                          active
                            ? 'bg-rose-500 text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-amber-50'
                        }`}
                      >
                        {icon} {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Guard */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowGuardPanel((v) => !v)}
              className="w-full flex items-center justify-between text-left cursor-pointer py-0.5"
            >
              <h3 className="text-[15.5px] font-bold text-[#1f2937]">Guard</h3>
              {showGuardPanel ? (
                <ChevronDown className="w-4 h-4 text-[#b4bcc8]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#b4bcc8]" />
              )}
            </button>

            {showGuardPanel && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600 truncate">
                  {gamerStats?.guardName
                    ? `🛡️ Protected by ${gamerStats.guardName}`
                    : 'No Guardian assigned yet.'}
                </span>
                {!isOwnProfile && onAssignGuard && (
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
                    className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>{guardBusy ? '...' : 'Be Guard'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowStatsPanel((v) => !v)}
              className="w-full flex items-center justify-between text-left cursor-pointer py-0.5"
            >
              <h3 className="text-[15.5px] font-bold text-[#1f2937]">Stats</h3>
              {showStatsPanel ? (
                <ChevronDown className="w-4 h-4 text-[#b4bcc8]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#b4bcc8]" />
              )}
            </button>

            {showStatsPanel && (
              <div className="space-y-2.5">
                {/* XP Progress to Next Level */}
                <div className="p-3 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50 to-sky-50 border border-amber-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-black text-slate-900">
                      Lv.{level} → Lv.{level + 1}
                    </span>
                    <span className="font-bold text-amber-700 tabular-nums">
                      {xpInLevel.toLocaleString()} / {xpNeededInLevel.toLocaleString()} XP ({xpProgressPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-white overflow-hidden border border-amber-200/60">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-sky-500 transition-all duration-500"
                      style={{ width: `${xpProgressPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-500">Wins</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">{wins}</div>
                  </div>
                  <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-500">Played</div>
                    <div className="text-sm font-bold text-indigo-600 tabular-nums">{gamesPlayed}</div>
                  </div>
                  <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-500">Charms</div>
                    <div className="text-sm font-bold text-pink-600 tabular-nums">{charms}</div>
                  </div>
                  <div className="py-2 px-1 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-500">Voice</div>
                    <div className="text-sm font-bold text-sky-600 tabular-nums">{voiceMinutes}m</div>
                  </div>
                </div>

                {/* Win Rate, Streak & Gifts Breakdown */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="py-2 px-1.5 rounded-xl bg-emerald-50 border border-emerald-100">
                    <div className="text-[10px] font-semibold text-emerald-700">Win Rate</div>
                    <div className="text-sm font-black text-emerald-600 tabular-nums">{winRatePct}%</div>
                  </div>
                  <div className="py-2 px-1.5 rounded-xl bg-orange-50 border border-orange-100">
                    <div className="text-[10px] font-semibold text-orange-700">Check-In Streak</div>
                    <div className="text-sm font-black text-orange-600 tabular-nums">
                      {streakDays}d
                    </div>
                  </div>
                  <div className="py-2 px-1.5 rounded-xl bg-rose-50 border border-rose-100">
                    <div className="text-[10px] font-semibold text-rose-700">Gifts In / Out</div>
                    <div className="text-sm font-black text-rose-600 tabular-nums">
                      {giftsReceivedCount} / {giftsSentCount}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
      </div>

      {/* 3. PINNED BOTTOM DUAL GRADIENT PILLS (OUTSIDE SCROLL AREA) */}
      <div className="shrink-0 z-20 border-t border-slate-100/90 bg-white/95 backdrop-blur-sm px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] flex items-center gap-3.5">
        <button
          type="button"
          onClick={onSendGift || onOpenGamingClub}
          className="flex-1 h-[44px] rounded-full bg-gradient-to-r from-[#ff6a90] to-[#ff8fa9] hover:brightness-105 text-white font-bold text-[14.5px] flex items-center justify-center gap-2 shadow-[0_8px_18px_rgba(255,106,144,0.34)] cursor-pointer active:scale-[0.98] transition"
        >
          <Gift className="w-[17px] h-[17px] shrink-0" />
          <span>Send Gift</span>
        </button>

        <button
          type="button"
          onClick={onOpenChat || onEditProfile}
          className="flex-1 h-[44px] rounded-full bg-gradient-to-r from-[#38bdf8] to-[#63d3ff] hover:brightness-105 text-white font-bold text-[14.5px] flex items-center justify-center gap-2 shadow-[0_8px_18px_rgba(56,189,248,0.34)] cursor-pointer active:scale-[0.98] transition"
        >
          <MessageCircle className="w-[17px] h-[17px] shrink-0" />
          <span>Chat</span>
        </button>
      </div>

      {isOwnProfile && (
        <ProfilePhotoFrameStudio
          isOpen={studioOpen}
          initialTab={studioTab}
          user={{
            ...user,
            photoUrl: localPhotoUrl || user.photoUrl,
            profileFrameId: localFrameId || user.profileFrameId,
          }}
          gamerStats={gamerStats}
          onClose={() => setStudioOpen(false)}
          onOpenClassicFrames={onOpenFrameStudio}
          onUserUpdated={(updatedUser) => {
            if (updatedUser.photoUrl) {
              setLocalPhotoUrl(updatedUser.photoUrl);
              setHeroSrc(updatedUser.photoUrl);
              setHeroMode('photo');
            }
            if (updatedUser.profileFrameId) {
              setLocalFrameId(updatedUser.profileFrameId);
            }
            onUserUpdated?.(updatedUser);
          }}
        />
      )}

      {isOwnProfile && (
        <GamerEditProfileModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          currentUser={{
            ...user,
            photoUrl: localPhotoUrl || user.photoUrl,
            profileFrameId: localFrameId || user.profileFrameId,
          }}
          playerStats={gamerStats}
          initialSubView="menu"
          onOpenPhotoStudio={(tab) => {
            setStudioTab(tab);
            setStudioOpen(true);
          }}
          onUpdated={(updatedUser) => {
            if (updatedUser.photoUrl) {
              setLocalPhotoUrl(updatedUser.photoUrl);
              setHeroSrc(updatedUser.photoUrl);
              setHeroMode('photo');
            }
            if (updatedUser.profileFrameId) {
              setLocalFrameId(updatedUser.profileFrameId);
            }
            onUserUpdated?.(updatedUser);
          }}
        />
      )}

      <LevelSystemModal
        isOpen={levelModalState.open}
        initialTab={levelModalState.tab}
        user={{
          ...user,
          photoUrl: localPhotoUrl || user.photoUrl,
        }}
        gamerStats={gamerStats}
        onClose={() => setLevelModalState((prev) => ({ ...prev, open: false }))}
        onGoToGames={onOpenGamingClub}
        onGoToGifts={onSendGift || onOpenGiftWall}
      />

      {lightboxMoment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full moment photo"
          onClick={() => setLightboxMoment(null)}
          className="fixed inset-0 z-[140] bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxMoment(null)}
            aria-label="Close photo preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxMoment.imageUrl}
            alt={lightboxMoment.caption || 'Moment photo'}
            onClick={(e) => e.stopPropagation()}
            className="max-w-[96vw] max-h-[82dvh] w-auto h-auto object-contain rounded-xl shadow-2xl"
          />
          {(lightboxMoment.caption || lightboxMoment.createdAt) && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-3 max-w-lg text-center px-4"
            >
              {lightboxMoment.caption && (
                <p className="text-sm font-medium text-white break-words">
                  {lightboxMoment.caption}
                </p>
              )}
              {lightboxMoment.createdAt && (
                <p className="text-[11px] text-white/60 mt-1">
                  {new Date(lightboxMoment.createdAt).toLocaleString()}
                </p>
              )}
            </div>
          )}
        </div>
      )}
      {internalGiftWallOpen && (
        <GiftWallAndSendDrawer
          open
          onClose={() => setInternalGiftWallOpen(false)}
          initialMode="wall"
          userId={currentUserId || user.userId}
          targetUserId={user.userId}
          targetName={user.fullName}
          playerStats={(localGamerStatsOverride || gamerStats) as GamerProgressClient | null}
          targetStats={(localGamerStatsOverride || gamerStats) as GamerProgressClient | null}
          onStatsUpdated={(next) => {
            const prevCoins = Number((localGamerStatsOverride || gamerStats)?.coins ?? next.coins ?? 0);
            const nextCoins = Number(next.coins ?? prevCoins);
            setLocalGamerStatsOverride(next);
            emitBalanceSync({
              userId: currentUserId || user.userId,
              coins: nextCoins,
              delta: nextCoins !== prevCoins ? nextCoins - prevCoins : undefined,
              xp: next.xp,
              charms: next.charms,
              sourceLabel: 'gift_wall',
              progress: next,
            });
          }}
        />
      )}
    </div>
  );
};
