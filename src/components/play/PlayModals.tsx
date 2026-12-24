import React, { useEffect, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Edit3,
  Gift,
  Heart,
  HelpCircle,
  MessageCircle,
  Plus,
  QrCode,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  AvatarPreset,
  DailyMissionMilestone,
  DailyTaskItem,
  GamerProgressClient,
  LeaderboardEntryClient,
  MissionActionType,
  MomentPostItem,
  PartyGiftMeta,
  RelationshipRecord,
  RelationshipTag,
} from '../../types/playHub';
import { formatResetCountdown } from './DailyMissionsBanner';
import { AvatarCharacter, DEFAULT_AVATAR } from './PlayArtworks';
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import { ConfettiBurst } from './ConfettiBurst';
import { soundFx } from '../../utils/soundFx';
import { getAuthHeaders } from '../../services/userService';
import {
  EventCenterSection,
  GoldRechargeSection,
  RankingRulesView,
} from './EventCenterAndRules';
import { IoisCoin3D } from './IoisCoin3D';

import { UserProfile, FriendRequest } from '../../types';
import { fetchSocialBootstrapAsync, handleFriendActionAsync } from '../../services/socialChatService';
import { isUserOnlineRealtime } from '../../services/realtimeSocialService';
import {
  FAMILY_MISSIONS_CATALOG,
  GROWTH_MISSIONS_CATALOG,
} from '../../data/ioisEcosystemCatalog';
import {
  claimActivenessChestApi,
  claimFamilyMissionApi,
  claimGrowthMissionApi,
  FamilyMissionStatus,
  GrowthMissionStatus,
} from '../../services/ecosystemClient';
import {
  ActivenessChestArt,
  FamilyGiftBoxArt,
  TaskActivenessHeartIcon,
  TaskExpHexIcon,
  TaskFamilyActivityIcon,
  TaskFamilyCoinIcon,
  TaskFamilyFundIcon,
  TaskGoldCoinIcon,
} from './TaskRewardIcons';

const RELATIONSHIP_TAGS: Array<{ tag: RelationshipTag; icon: string; badgeClass: string }> = [
  { tag: 'Bestie', icon: '👯‍♀️', badgeClass: 'from-pink-500 to-rose-500 text-white' },
  { tag: 'Crush', icon: '💘', badgeClass: 'from-fuchsia-500 to-pink-600 text-white' },
  { tag: 'Partner', icon: '💞', badgeClass: 'from-rose-500 to-amber-500 text-white' },
  { tag: 'Royal Duo', icon: '👑', badgeClass: 'from-amber-400 to-orange-500 text-slate-950' },
  { tag: 'Squad Mate', icon: '🎮', badgeClass: 'from-sky-500 to-indigo-600 text-white' },
  { tag: 'Sibling', icon: '🫶', badgeClass: 'from-emerald-500 to-teal-600 text-white' },
];

export type PlayModalKind =
  | 'ranking'
  | 'fun_card'
  | 'tasks'
  | 'events'
  | 'partner_gifts'
  | 'profile'
  | 'shop'
  | null;

interface PlayModalsProps {
  activeModal: PlayModalKind;
  onClose: () => void;
  onSwitchModal?: (modal: PlayModalKind) => void;
  currentUser?: UserProfile | null;
  playerStats: GamerProgressClient | null;
  selectedProfile: LeaderboardEntryClient | null;
  leaderboard: LeaderboardEntryClient[];
  tasks: DailyTaskItem[];
  milestones?: DailyMissionMilestone[];
  missionResetAt?: string;
  giftsCatalog: Record<string, PartyGiftMeta>;
  canDailyCheckIn: boolean;
  canDailySpin?: boolean;
  onDailyCheckIn: () => void;
  onDailySpin?: () => Promise<{
    segmentIndex: number;
    prize: { label: string; coins: number; xp: number };
    leveledUp?: boolean;
  } | null>;
  onClaimTask: (taskId: string) => void;
  onClaimMilestone?: (milestoneId: string) => Promise<void>;
  onClaimAllMissions?: () => Promise<void>;
  onMissionQuickAction?: (actionType: MissionActionType) => void;
  onSaveAvatar: (preset: AvatarPreset, bio: string, partnerName: string) => Promise<void>;
  onSendGiftToUser: (targetUserId: string, giftId: string) => void;
  onBuyShopItem?: (packId: string) => Promise<void>;
  onSetRelationship?: (targetUserId: string, tag: RelationshipTag | null) => Promise<void>;
  onStartChatWithUser?: (userId: string) => void;
  onOpenPublicProfile?: (userId: string) => void;
  onProgressSynced?: (nextProgress: GamerProgressClient, notice?: string) => void;
  onOpenEditProfile?: (subView?: 'menu' | 'qr_card' | 'lucky_id' | 'profile_style') => void;
  onOpenWeeklyRewards?: () => void;
  growthMissions?: GrowthMissionStatus[];
  familyMissions?: FamilyMissionStatus[];
  onOpenFullShop?: () => void;
  onOpenFamilyHub?: () => void;
}

const SPIN_SEGMENTS = [
  { label: '+20 IOIS', color: '#f59e0b' },
  { label: '+35 IOIS', color: '#10b981' },
  { label: '+50 XP', color: '#38bdf8' },
  { label: '+60 IOIS', color: '#ec4899' },
  { label: '+25 IOIS', color: '#6366f1' },
  { label: '+85 IOIS', color: '#f97316' },
  { label: '+40/+40', color: '#8b5cf6' },
  { label: '120 👑', color: '#eab308' },
];

export const PlayModals: React.FC<PlayModalsProps> = ({
  activeModal,
  onClose,
  onSwitchModal,
  currentUser,
  playerStats,
  selectedProfile,
  leaderboard,
  tasks,
  milestones = [],
  missionResetAt,
  giftsCatalog,
  canDailyCheckIn,
  canDailySpin = false,
  onDailyCheckIn,
  onDailySpin,
  onClaimTask,
  onClaimMilestone,
  onClaimAllMissions,
  onMissionQuickAction,
  onSaveAvatar,
  onSendGiftToUser,
  onBuyShopItem,
  onSetRelationship,
  onStartChatWithUser,
  onOpenPublicProfile,
  onProgressSynced,
  onOpenEditProfile,
  onOpenWeeklyRewards,
  growthMissions,
  familyMissions,
  onOpenFullShop,
  onOpenFamilyHub,
}) => {
  const [shopBusyId, setShopBusyId] = useState<string | null>(null);
  const [shopSectionTab, setShopSectionTab] = useState<'gold_recharge' | 'token_swap'>('gold_recharge');
  const [missionSubTab, setMissionSubTab] = useState<'daily' | 'growth' | 'family'>('daily');
  const [ecoMissionBusyId, setEcoMissionBusyId] = useState<string | null>(null);
  const [rankingCat, setRankingCat] = useState<'popularity' | 'vip' | 'couple' | 'voice' | 'kbc'>('popularity');
  const [categoryRankings, setCategoryRankings] = useState<LeaderboardEntryClient[]>(leaderboard);
  const [showRankingRules, setShowRankingRules] = useState(false);
  const [relBusyTag, setRelBusyTag] = useState<string | null>(null);
  const [giftHistoryTab, setGiftHistoryTab] = useState<'received' | 'sent' | 'bonds'>('received');
  const [giftTargetId, setGiftTargetId] = useState<string>('');
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [draftPreset, setDraftPreset] = useState<AvatarPreset>(
    playerStats?.avatarPreset || DEFAULT_AVATAR
  );
  const [draftBio, setDraftBio] = useState(playerStats?.bio || 'Ready to play on IOIS GAMING INDIA!');
  const [draftPartner, setDraftPartner] = useState(playerStats?.partnerName || '');
  const [saving, setSaving] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [spinResultText, setSpinResultText] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [profileMoments, setProfileMoments] = useState<MomentPostItem[]>([]);
  const [showMomentForm, setShowMomentForm] = useState(false);
  const [momentCaption, setMomentCaption] = useState('');
  const [momentImgUrl, setMomentImgUrl] = useState('');
  const [momentBusy, setMomentBusy] = useState(false);
  const [momentError, setMomentError] = useState<string | null>(null);
  const [previewMoment, setPreviewMoment] = useState<{ imageUrl: string; caption?: string } | null>(null);
  const [missionClockMs, setMissionClockMs] = useState(() => Date.now());
  const [busyMilestoneId, setBusyMilestoneId] = useState<string | null>(null);
  const [busyClaimAll, setBusyClaimAll] = useState(false);
  const [chestTooltipTier, setChestTooltipTier] = useState<10 | 40 | 70 | 100 | null>(null);

  useEffect(() => {
    if (activeModal !== 'tasks') return;
    setMissionClockMs(Date.now());
    const t = window.setInterval(() => setMissionClockMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [activeModal]);

  useEffect(() => {
    setCategoryRankings(leaderboard);
  }, [leaderboard]);

  useEffect(() => {
    if (activeModal !== 'ranking') {
      setShowRankingRules(false);
      return;
    }
    let active = true;
    fetch(`/api/gaming/rankings?category=${encodeURIComponent(rankingCat)}&limit=35`)
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.success && Array.isArray(d.rankings)) {
          setCategoryRankings(d.rankings);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeModal, rankingCat]);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, onClose]);

  useEffect(() => {
    if (activeModal === 'profile' && playerStats) {
      setDraftPreset(playerStats.avatarPreset || DEFAULT_AVATAR);
      setDraftBio(playerStats.bio || 'Ready to play on IOIS GAMING INDIA!');
      setDraftPartner(playerStats.partnerName || '');
    }
    if (activeModal !== 'profile') {
      setEditingAvatar(false);
      setShowMomentForm(false);
    }
  }, [activeModal, playerStats]);

  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [friendBusy, setFriendBusy] = useState(false);

  useEffect(() => {
    if (activeModal !== 'profile') return;
    const targetUid = (!selectedProfile || selectedProfile.userId === playerStats?.userId)
      ? playerStats?.userId
      : selectedProfile.userId;
    if (!targetUid) return;
    let active = true;
    fetch(`/api/gaming/moments?userId=${encodeURIComponent(targetUid)}`)
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.success && Array.isArray(d.moments)) {
          setProfileMoments(d.moments);
        }
      })
      .catch(() => {});

    const loadSocialRel = () => {
      if (currentUser?.userId) {
        fetchSocialBootstrapAsync(currentUser.userId)
          .then((boot) => {
            if (active) setFriendRequests(boot.friendRequests || []);
          })
          .catch(() => {});
      }
    };
    loadSocialRel();
    window.addEventListener('iois:social_friend_request', loadSocialRel);
    window.addEventListener('iois:social_bootstrap_refresh', loadSocialRel);

    return () => {
      active = false;
      window.removeEventListener('iois:social_friend_request', loadSocialRel);
      window.removeEventListener('iois:social_bootstrap_refresh', loadSocialRel);
    };
  }, [activeModal, selectedProfile?.userId, playerStats?.userId, currentUser?.userId]);

  if (!activeModal) return null;

  const triggerCelebration = () => {
    setShowConfetti(true);
    window.setTimeout(() => setShowConfetti(false), 2000);
  };

  const handleSpinClick = async () => {
    if (!onDailySpin || spinning || !canDailySpin) return;
    setSpinning(true);
    setSpinResultText(null);
    soundFx.click();
    const res = await onDailySpin();
    if (!res) {
      setSpinning(false);
      soundFx.error();
      return;
    }
    const segAngle = 360 / SPIN_SEGMENTS.length;
    const centerAngle = res.segmentIndex * segAngle + segAngle / 2;
    const extraTurns = 360 * 5;
    setWheelDeg((prev) => prev - (prev % 360) + extraTurns + (360 - centerAngle));

    const tickTimers: number[] = [];
    for (let i = 0; i < 8; i++) {
      tickTimers.push(window.setTimeout(() => soundFx.spinTick(), i * 280));
    }

    window.setTimeout(() => {
      tickTimers.forEach((t) => clearTimeout(t));
      setSpinning(false);
      setSpinResultText(`🎉 बधाई! आपको मिला: ${res.prize.label}`);
      if (res.leveledUp) soundFx.levelUp();
      else soundFx.win();
      triggerCelebration();
    }, 3150);
  };

  const isOwnProfile =
    !selectedProfile || selectedProfile.userId === playerStats?.userId;

  const shownProfile = isOwnProfile
    ? {
        userId: playerStats?.userId || 'GUEST',
        fullName: playerStats?.fullName || 'IOIS Guest Gamer',
        username: playerStats?.username,
        photoUrl: playerStats?.photoUrl,
        level: playerStats?.level || 1,
        rankTitle: playerStats?.rankTitle || 'Rookie Gamer',
        xp: playerStats?.xp ?? 0,
        coins: playerStats?.coins ?? 0,
        tokens: playerStats?.tokens ?? 0,
        charms: playerStats?.charms ?? 0,
        wins: playerStats?.wins || 0,
        avatarPreset: playerStats?.avatarPreset || DEFAULT_AVATAR,
        bio: playerStats?.bio || 'Playing live on IOIS GAMING INDIA!',
        partnerName: playerStats?.partnerName,
        partnerDays: playerStats?.partnerDays || 1,
        gender: playerStats?.gender,
        ageGroup: playerStats?.ageGroup,
        isCompanion: false,
      }
    : selectedProfile;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveAvatar(draftPreset, draftBio, draftPartner);
      setEditingAvatar(false);
    } finally {
      setSaving(false);
    }
  };

  if (activeModal === 'tasks') {
    const activenessScore = Math.min(100, Math.max(0, playerStats?.dailyActiveness ?? 0));
    const claimedActiveness = new Set(playerStats?.claimedActivenessChests || []);
    const growthClaimedSet = new Set(playerStats?.growthClaimedIds || []);
    const familyClaimedSet = new Set(playerStats?.familyMissionsClaimedIds || []);

    const activenessChests: Array<{
      tier: 10 | 40 | 70 | 100;
      title: string;
      gold: number;
      xp: number;
    }> = [
      { tier: 10, title: 'Bronze Chest', gold: 5, xp: 5 },
      { tier: 40, title: 'Silver Chest', gold: 10, xp: 10 },
      { tier: 70, title: 'Gold Chest', gold: 15, xp: 15 },
      { tier: 100, title: 'Supreme Chest', gold: 20, xp: 20 },
    ];

    const hasClaimableDaily =
      tasks.some((t) => t.completed && !t.claimed) ||
      activenessChests.some((c) => activenessScore >= c.tier && !claimedActiveness.has(c.tier));

    const resolvedGrowthList =
      growthMissions && growthMissions.length > 0
        ? growthMissions
        : GROWTH_MISSIONS_CATALOG.map((gm) => {
            const stats = playerStats;
            const curr =
              gm.requirementType === 'gamesPlayed'
                ? stats?.gamesPlayed || 0
                : gm.requirementType === 'wins'
                ? stats?.wins || 0
                : gm.requirementType === 'voiceMinutes'
                ? stats?.voiceMinutes || 0
                : gm.requirementType === 'bondsCount'
                ? Object.keys(stats?.relationships || {}).length
                : gm.requirementType === 'giftsSentCount'
                ? stats?.giftsSent?.length || 0
                : gm.requirementType === 'giftsReceivedCount'
                ? stats?.giftsReceived?.length || 0
                : gm.requirementType === 'charms'
                ? stats?.charms || 0
                : gm.requirementType === 'momentsCount'
                ? stats?.moments?.length || 0
                : gm.requirementType === 'likesReceived'
                ? (stats?.moments || []).reduce((s, m) => s + (Array.isArray(m.likes) ? m.likes.length : 0), 0)
                : gm.requirementType === 'ringBought'
                ? (stats?.ownedItems || []).some((id) => id.includes('ring')) || stats?.coupleSpace ? 1 : 0
                : gm.requirementType === 'married'
                ? stats?.coupleSpace ? 1 : 0
                : gm.requirementType === 'level'
                ? stats?.level || 1
                : gm.requirementType === 'familyJoined'
                ? stats?.familyId ? 1 : 0
                : stats?.coins || 0;
            return {
              ...gm,
              currentValue: curr,
              completed: curr >= gm.targetValue,
              claimed: growthClaimedSet.has(gm.id),
            };
          });

    const resolvedFamilyList =
      familyMissions && familyMissions.length > 0
        ? familyMissions
        : FAMILY_MISSIONS_CATALOG.map((fm) => ({
            ...fm,
            currentValue: 0,
            completed: false,
            claimed: familyClaimedSet.has(fm.id),
          }));

    const familyActivityToday = Math.min(100, activenessScore > 0 ? Math.min(100, activenessScore) : 0);
    const familyFundDisplay = playerStats?.familyId ? '1.1m' : '0';
    const familyCoinDisplay = playerStats?.familyCoins ?? 0;

    const handleTaskGo = (actionType?: MissionActionType, taskId?: string) => {
      if (taskId === 'daily_buy_gold') {
        onSwitchModal?.('shop');
        return;
      }
      if (taskId === 'daily_shining_moment' || taskId === 'daily_soulmate') {
        onSwitchModal?.('profile');
        return;
      }
      if (actionType && onMissionQuickAction) {
        onMissionQuickAction(actionType);
        return;
      }
      onClose();
    };

    const handleClaimAllDaily = async () => {
      if (busyClaimAll) return;
      setBusyClaimAll(true);
      try {
        if (hasClaimableDaily) {
          const claimableTasks = tasks.some((t) => t.completed && !t.claimed);
          if (claimableTasks && onClaimAllMissions) {
            await onClaimAllMissions();
          }
          // Also claim any unlocked activeness chests
          if (playerStats?.userId) {
            for (const c of activenessChests) {
              if (activenessScore >= c.tier && !claimedActiveness.has(c.tier)) {
                const res = await claimActivenessChestApi(playerStats.userId, c.tier);
                if (res.success && res.progress) {
                  onProgressSynced?.(res.progress, `${c.title}: +${res.rewardCoins || c.gold} Gold!`);
                }
              }
            }
          }
          soundFx.win();
          triggerCelebration();
        } else {
          soundFx.pop();
        }
      } finally {
        setBusyClaimAll(false);
      }
    };

    const isFamilyTab = missionSubTab === 'family';

    return (
      <div
        className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 sm:p-4 backdrop-blur-sm animate-fadeIn overscroll-contain"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="relative w-full h-full sm:h-auto sm:max-h-[90dvh] sm:max-w-[440px] sm:rounded-[28px] bg-white text-[#1f2937] shadow-2xl flex flex-col overflow-hidden"
          onClick={() => {
            if (chestTooltipTier !== null) setChestTooltipTier(null);
          }}
        >
          <ConfettiBurst active={showConfetti} />

          {/* Header Banner (Green for Daily/Growth, Sky-Cyan for Family) */}
          <div
            className="relative shrink-0 text-white"
            style={{
              background: isFamilyTab
                ? 'linear-gradient(125deg, #21b8ff 0%, #37dcf4 55%, #2ec7f7 100%)'
                : 'linear-gradient(125deg, #10bd76 0%, #26d46f 52%, #7ee85a 100%)',
            }}
          >
            {/* Top Navigation Bar */}
            <div className="px-3 pt-[max(12px,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-95 transition cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-6 h-6 text-white" strokeWidth={2.5} />
              </button>

              <div className="flex items-center justify-center gap-6 sm:gap-7 flex-1">
                {(
                  [
                    { id: 'daily', label: 'Daily' },
                    { id: 'growth', label: 'Growth' },
                    { id: 'family', label: 'Family' },
                  ] as const
                ).map((tab) => {
                  const active = missionSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setMissionSubTab(tab.id);
                        setChestTooltipTier(null);
                      }}
                      className={`relative pb-1.5 text-[16px] tracking-tight transition cursor-pointer ${
                        active ? 'font-extrabold text-white' : 'font-semibold text-white/80 hover:text-white'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.id === 'daily' && hasClaimableDaily && (
                        <span className="absolute -top-0.5 -right-2 w-2 h-2 rounded-full bg-[#ff3b30] ring-1 ring-white/80" />
                      )}
                      {active && (
                        <span className="absolute left-1/2 -translate-x-1/2 bottom-0 w-4 h-[3px] rounded-full bg-white" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="w-9 shrink-0" />
            </div>

            {/* Daily Activeness Progress + 4 Chests inside Green Curved Banner */}
            {missionSubTab === 'daily' && (
              <div className="relative px-4 pt-1 pb-6">
                <div className="flex items-center justify-between text-[11.5px] font-semibold text-white/95 mb-2.5">
                  <span className="tabular-nums">Today&apos;s Activeness {activenessScore}</span>
                  <span className="text-white/90 text-[11px] tabular-nums">Refresh at 00:00(GMT+5.5)</span>
                </div>

                <div className="relative pt-1 pb-1">
                  {/* Track Line */}
                  <div className="absolute left-6 right-6 top-[26px] h-[5px] rounded-full bg-[#0e8e4f]/35 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#d9f99d] transition-all duration-500"
                      style={{ width: `${activenessScore}%` }}
                    />
                  </div>

                  {/* 4 Chests */}
                  <div className="relative grid grid-cols-4 gap-1 items-start">
                    {activenessChests.map((c) => {
                      const unlocked = activenessScore >= c.tier;
                      const claimed = claimedActiveness.has(c.tier);
                      const isTooltipOpen = chestTooltipTier === c.tier;
                      return (
                        <div key={c.tier} className="relative flex flex-col items-center">
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (unlocked && !claimed && playerStats?.userId) {
                                if (ecoMissionBusyId === `act_${c.tier}`) return;
                                setEcoMissionBusyId(`act_${c.tier}`);
                                try {
                                  const res = await claimActivenessChestApi(playerStats.userId, c.tier);
                                  if (res.success && res.progress) {
                                    soundFx.win();
                                    triggerCelebration();
                                    onProgressSynced?.(
                                      res.progress,
                                      `${c.title}: +${res.rewardCoins || c.gold} Gold & +${c.xp} EXP!`
                                    );
                                  }
                                } finally {
                                  setEcoMissionBusyId(null);
                                }
                              } else {
                                setChestTooltipTier(isTooltipOpen ? null : c.tier);
                              }
                            }}
                            className="flex flex-col items-center cursor-pointer active:scale-95 transition"
                          >
                            <ActivenessChestArt tier={c.tier} unlocked={unlocked} claimed={claimed} size={42} />
                            <span className="mt-0.5 text-[11px] font-bold text-white tabular-nums drop-shadow-xs">
                              {c.tier}
                            </span>
                          </button>

                          {isTooltipOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute -top-[74px] z-30 w-[195px] rounded-lg bg-[#2b2d30]/95 text-white px-3 py-2 text-left shadow-xl border border-white/10 ${
                                c.tier === 10
                                  ? 'left-0'
                                  : c.tier === 100
                                  ? 'right-0'
                                  : 'left-1/2 -translate-x-1/2'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 text-[12px] font-extrabold leading-tight">
                                <span className="text-sm leading-none">
                                  {c.tier === 10 ? '🎁' : c.tier === 40 ? '🧊' : c.tier === 70 ? '🪙' : '👑'}
                                </span>
                                <span>{c.title}</span>
                              </div>
                              <p className="mt-1 text-[10.5px] leading-snug text-white/90">
                                {claimed
                                  ? `Already claimed today (+${c.gold} gold).`
                                  : `Available after reaching a daily activeness of ${c.tier}. Open to get ${c.gold} gold.`}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Soft curved white edge at bottom of green Daily banner */}
            {missionSubTab === 'daily' && (
              <svg
                viewBox="0 0 440 20"
                preserveAspectRatio="none"
                className="w-full h-4 block -mt-2"
                aria-hidden="true"
              >
                <path d="M0,0 Q220,24 440,0 L440,20 L0,20 Z" fill="#FFFFFF" />
              </svg>
            )}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y bg-white custom-scrollbar">
            {/* DAILY TAB */}
            {missionSubTab === 'daily' && (
              <div className="divide-y divide-slate-100 pb-4">
                {tasks.map((t) => {
                  const targetVal = t.targetValue || 1;
                  const currVal = t.currentValue ?? (t.completed ? targetVal : 0);
                  const showProgressRatio =
                    targetVal > 1 || t.id === 'daily_werewolf_win' || t.id === 'daily_omc' || t.id === 'daily_shining_moment';
                  const activenessPts = t.rewardActiveness ?? 5;

                  return (
                    <div
                      key={t.id}
                      className="px-4 py-3.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[14.5px] font-medium text-[#2b2f36] leading-snug">
                          {t.title}
                          {showProgressRatio && (
                            <span className="text-[#2b2f36] tabular-nums">
                              ({Math.min(currVal, targetVal)}/{targetVal})
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-[#9aa1ad] leading-snug">{t.description}</p>
                        <div className="flex items-center gap-3.5 pt-0.5 flex-wrap">
                          {t.rewardCoins > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                              <TaskGoldCoinIcon size={16} />
                              <span>×{t.rewardCoins}</span>
                            </span>
                          )}
                          {activenessPts > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                              <TaskActivenessHeartIcon size={16} />
                              <span>×{activenessPts}</span>
                            </span>
                          )}
                          {t.rewardXp > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                              <TaskExpHexIcon size={16} />
                              <span>×{t.rewardXp}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {t.claimed ? (
                        <span className="text-[12.5px] font-semibold text-[#a5acb8] shrink-0 px-1.5">
                          Completed
                        </span>
                      ) : t.completed ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.coin();
                            triggerCelebration();
                            onClaimTask(t.id);
                          }}
                          className="min-w-[66px] h-[30px] px-3.5 rounded-full bg-[#ff8a00] hover:bg-[#f07e00] text-white text-[12.5px] font-bold shrink-0 cursor-pointer active:scale-95 transition shadow-xs"
                        >
                          Claim
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTaskGo(t.actionType, t.id)}
                          className="min-w-[66px] h-[30px] px-3.5 rounded-full bg-[#10be65] hover:bg-[#0ca959] text-white text-[12.5px] font-bold shrink-0 cursor-pointer active:scale-95 transition"
                        >
                          Go
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* GROWTH TAB */}
            {missionSubTab === 'growth' && (
              <div className="divide-y divide-slate-100 pb-6">
                {resolvedGrowthList.map((gm) => {
                  const showRatio = gm.targetValue > 1;
                  const hasFamilyIcons = Boolean(gm.rewardFamilyCoins || gm.rewardFund || gm.rewardHeart);

                  return (
                    <div
                      key={gm.id}
                      className="px-4 py-3.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[14px] font-medium text-[#2b2f36] leading-snug">
                          {gm.title}
                          {showRatio && (
                            <span className="tabular-nums">
                              ({Math.min(gm.currentValue, gm.targetValue)}/{gm.targetValue})
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-[#9aa1ad] leading-snug">{gm.description}</p>
                        <div className="flex items-center gap-3.5 pt-0.5 flex-wrap">
                          {hasFamilyIcons ? (
                            <>
                              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                                <TaskFamilyCoinIcon size={16} />
                                <span>×{gm.rewardFamilyCoins || 5}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                                <TaskFamilyFundIcon size={16} />
                                <span>×{gm.rewardFund || 5}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                                <TaskFamilyActivityIcon size={16} />
                                <span>×{gm.rewardHeart || 10}</span>
                              </span>
                            </>
                          ) : (
                            <>
                              {gm.rewardCoins > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                                  <TaskGoldCoinIcon size={16} />
                                  <span>×{gm.rewardCoins}</span>
                                </span>
                              )}
                              {gm.rewardXp > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                                  <TaskExpHexIcon size={16} />
                                  <span>×{gm.rewardXp}</span>
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {gm.claimed ? (
                        <span className="text-[12.5px] font-semibold text-[#a5acb8] shrink-0 px-1.5">
                          Completed
                        </span>
                      ) : gm.completed ? (
                        <button
                          type="button"
                          disabled={ecoMissionBusyId === gm.id}
                          onClick={async () => {
                            if (!playerStats?.userId) return;
                            setEcoMissionBusyId(gm.id);
                            try {
                              const res = await claimGrowthMissionApi(playerStats.userId, gm.id);
                              if (res.success && res.progress) {
                                soundFx.win();
                                triggerCelebration();
                                onProgressSynced?.(
                                  res.progress,
                                  `${gm.title}: +${res.rewardCoins || gm.rewardCoins} Gold claimed!`
                                );
                              }
                            } finally {
                              setEcoMissionBusyId(null);
                            }
                          }}
                          className="min-w-[66px] h-[30px] px-3.5 rounded-full bg-[#ff8a00] hover:bg-[#f07e00] text-white text-[12.5px] font-bold shrink-0 cursor-pointer active:scale-95 transition"
                        >
                          Claim
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (gm.requirementType === 'familyJoined' && onOpenFamilyHub) {
                              onOpenFamilyHub();
                            } else if (gm.requirementType === 'coins') {
                              onSwitchModal?.('shop');
                            } else if (gm.requirementType === 'voiceMinutes') {
                              onMissionQuickAction?.('voice');
                            } else if (gm.requirementType === 'giftsSentCount') {
                              onMissionQuickAction?.('gift');
                            } else if (gm.requirementType === 'momentsCount' || gm.requirementType === 'likesReceived') {
                              onSwitchModal?.('profile');
                            } else {
                              onMissionQuickAction?.('games');
                            }
                          }}
                          className="min-w-[66px] h-[30px] px-3.5 rounded-full bg-[#10be65] hover:bg-[#0ca959] text-white text-[12.5px] font-bold shrink-0 cursor-pointer active:scale-95 transition"
                        >
                          Go
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* FAMILY TAB */}
            {missionSubTab === 'family' && (
              <div className="pb-6">
                {/* Split Family Fund & Family Coin Stats Row */}
                <div className="px-3.5 pt-3 grid grid-cols-2 gap-2.5">
                  <div className="px-3 py-2 rounded-xl bg-[#f7f8fa] border border-slate-100 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#5b616b]">
                      <TaskFamilyFundIcon size={18} />
                      <span>Family Fund</span>
                    </span>
                    <span className="text-[13px] font-bold text-[#1f2937] tabular-nums">{familyFundDisplay}</span>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#f7f8fa] border border-slate-100 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#5b616b]">
                      <TaskFamilyCoinIcon size={18} />
                      <span>Family Coin</span>
                    </span>
                    <span className="text-[13px] font-bold text-[#1f2937] tabular-nums">{familyCoinDisplay}</span>
                  </div>
                </div>

                {/* Family Activity Today Card */}
                <div className="mx-3.5 mt-2.5 p-3.5 rounded-2xl bg-[#f7f8fa] border border-slate-100 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AvatarCharacter
                        preset={playerStats?.avatarPreset}
                        photoUrl={playerStats?.photoUrl}
                        name={playerStats?.fullName}
                        size={40}
                        className="shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold text-[#2b2f36] leading-tight">
                          Activity Today: <span className="tabular-nums">{familyActivityToday}</span>
                        </div>
                        <p className="mt-1 text-[10.5px] font-medium text-[#e67e22] leading-snug">
                          Task rewards can be claimed once each day. Cannot claim multiple times.
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#9aa1ad] shrink-0 whitespace-nowrap tabular-nums">
                      Refresh at 00:00(GMT+5.5)
                    </span>
                  </div>

                  {/* 3 Pink Gift Box Milestone Track (20 / 60 / 100) */}
                  <div className="relative pt-1 pb-0.5 px-4">
                    <div className="absolute left-8 right-8 top-[22px] h-[5px] rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#10be65] transition-all duration-500"
                        style={{ width: `${familyActivityToday}%` }}
                      />
                    </div>
                    <div className="relative grid grid-cols-3 gap-2">
                      {[20, 60, 100].map((th) => {
                        const unlocked = Boolean(playerStats?.familyId) && familyActivityToday >= th;
                        return (
                          <button
                            key={th}
                            type="button"
                            onClick={() => onOpenFamilyHub?.()}
                            className="flex flex-col items-center cursor-pointer active:scale-95 transition"
                          >
                            <FamilyGiftBoxArt unlocked={unlocked} size={36} />
                            <span className="mt-0.5 text-[11px] font-semibold text-[#5b616b] tabular-nums">
                              {th}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Family Tasks List */}
                <div className="mt-2 divide-y divide-slate-100">
                  {resolvedFamilyList.map((fm) => {
                    const showRatio = fm.targetValue > 1;
                    return (
                      <div
                        key={fm.id}
                        className="px-4 py-3.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[14px] font-medium text-[#2b2f36] leading-snug">
                            {fm.title}
                            {showRatio && (
                              <span className="tabular-nums">
                                ({Math.min(fm.currentValue, fm.targetValue)}/{fm.targetValue})
                              </span>
                            )}
                          </div>
                          <p className="text-[11.5px] text-[#9aa1ad] leading-snug">{fm.description}</p>
                          <div className="flex items-center gap-3.5 pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                              <TaskFamilyCoinIcon size={16} />
                              <span>×{fm.rewardFamilyCoins}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                              <TaskFamilyFundIcon size={16} />
                              <span>×{fm.rewardFund}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5b616b] tabular-nums">
                              <TaskFamilyActivityIcon size={16} />
                              <span>×{fm.rewardActiveness}</span>
                            </span>
                          </div>
                        </div>

                        {fm.claimed ? (
                          <span className="text-[12.5px] font-semibold text-[#a5acb8] shrink-0 px-1.5">
                            Completed
                          </span>
                        ) : fm.completed ? (
                          <button
                            type="button"
                            disabled={ecoMissionBusyId === fm.id}
                            onClick={async () => {
                              if (!playerStats?.userId) return;
                              setEcoMissionBusyId(fm.id);
                              try {
                                const res = await claimFamilyMissionApi(playerStats.userId, fm.id);
                                if (res.success && res.progress) {
                                  soundFx.win();
                                  triggerCelebration();
                                  onProgressSynced?.(
                                    res.progress,
                                    `${fm.title}: +${fm.rewardFamilyCoins} Gold claimed!`
                                  );
                                }
                              } finally {
                                setEcoMissionBusyId(null);
                              }
                            }}
                            className="min-w-[66px] h-[30px] px-3.5 rounded-full bg-[#ff8a00] hover:bg-[#f07e00] text-white text-[12.5px] font-bold shrink-0 cursor-pointer active:scale-95 transition"
                          >
                            Claim
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenFamilyHub?.()}
                            className="min-w-[66px] h-[30px] px-3.5 rounded-full bg-[#10c6f4] hover:bg-[#0db5df] text-white text-[12.5px] font-bold shrink-0 cursor-pointer active:scale-95 transition"
                          >
                            Go
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Claim All Bar on Daily Tab */}
          {missionSubTab === 'daily' && (
            <div className="shrink-0 px-4 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] bg-white border-t border-slate-100">
              <button
                type="button"
                disabled={busyClaimAll}
                onClick={handleClaimAllDaily}
                className={`w-full h-11 rounded-full text-[15px] font-bold text-white transition active:scale-[0.99] cursor-pointer shadow-[0_6px_16px_rgba(255,138,0,0.3)] ${
                  hasClaimableDaily
                    ? 'bg-[#ff8a00] hover:bg-[#f07e00]'
                    : 'bg-[#ff8a00]/80 hover:bg-[#ff8a00]'
                }`}
              >
                {busyClaimAll ? 'Claiming...' : 'Claim All'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90dvh] sm:max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y pb-[max(14px,env(safe-area-inset-bottom))] rounded-3xl border-2 border-amber-400/50 bg-slate-950 keep-dark text-white shadow-[0_25px_75px_rgba(0,0,0,0.85)] custom-scrollbar">
        {/* Top Close Strip */}
        <div className="sticky top-0 z-20 px-4 py-3 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-black text-white play-keep-white truncate">
              {activeModal === 'ranking' &&
                (showRankingRules ? 'Ranking Rules' : 'IOIS GAMING INDIA — Top Champions')}
              {activeModal === 'fun_card' && 'IOIS Fun Cards & Growth Badges'}
              {activeModal === 'tasks' && 'Daily Missions & IOIS Coin Rewards'}
              {activeModal === 'events' && 'Event Center'}
              {activeModal === 'partner_gifts' && 'Charms, Gift History & Bonds'}
              {activeModal === 'shop' && 'IOIS Coins Shop & Club Store'}
              {activeModal === 'profile' && `${shownProfile.fullName} — Gamer Card`}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {activeModal === 'ranking' && !showRankingRules && (
              <button
                type="button"
                onClick={() => setShowRankingRules(true)}
                className="px-2.5 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-black flex items-center gap-1 cursor-pointer"
                title="Ranking Rules"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Rules</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-3d-ruby w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* 1. RANKING MODAL (MULTI-CATEGORY + RULES) */}
          {activeModal === 'ranking' && (
            showRankingRules ? (
              <RankingRulesView onBack={() => setShowRankingRules(false)} />
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'popularity', label: '🔥 Popularity' },
                      { id: 'vip', label: '👑 VIP' },
                      { id: 'couple', label: '💞 Couple / BFF' },
                      { id: 'voice', label: '🎙️ Voice Room' },
                      { id: 'kbc', label: '🏆 KBC Winners' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setRankingCat(cat.id);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition ${
                        rankingCat === cat.id
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {categoryRankings.map((entry) => (
                    <div
                      key={entry.userId}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${
                        entry.rank <= 3
                          ? 'bg-gradient-to-r from-amber-950/60 to-slate-900 border-amber-400/50'
                          : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                            entry.rank === 1
                              ? 'bg-amber-400 text-slate-950'
                              : entry.rank === 2
                              ? 'bg-slate-200 text-slate-950'
                              : entry.rank === 3
                              ? 'bg-orange-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          #{entry.rank}
                        </div>
                        <LiveAnimatedAvatar
                          alt={entry.fullName}
                          seed={entry.userId || entry.fullName}
                          size={46}
                          isLive={entry.online !== false}
                          isFemale={(entry.gender || '').toLowerCase() === 'female'}
                          level={entry.level}
                          rank={entry.rank}
                          showLiveDot
                        >
                          <AvatarCharacter
                            preset={entry.avatarPreset}
                            photoUrl={entry.photoUrl}
                            name={entry.fullName}
                            size={42}
                            className="border-0 shadow-none"
                          />
                        </LiveAnimatedAvatar>
                        <div className="min-w-0">
                          <div className="font-black text-sm text-white leading-snug break-words">{entry.fullName}</div>
                          <div className="text-[11px] text-amber-300 font-bold leading-snug break-words">
                            Lv.{entry.level} · {entry.rankTitle}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="text-xs font-black text-pink-300">
                          {rankingCat === 'popularity'
                            ? `✨ ${entry.charms ?? 0} Charms`
                            : rankingCat === 'kbc'
                            ? `🏆 ${entry.wins} Wins`
                            : `${entry.xp} XP`}
                        </div>
                        <div className="text-[11px] text-emerald-300 font-bold">
                          Lv.{entry.level} · {entry.wins} Wins
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          {/* 1.5 EVENT CENTER MODAL */}
          {activeModal === 'events' && (
            <EventCenterSection
              playerStats={playerStats}
              onClaimed={(nextProg, msg) => {
                triggerCelebration();
                onProgressSynced?.(nextProg, msg);
              }}
              onOpenShop={() => onSwitchModal?.('shop')}
              onOpenWeeklyRewards={onOpenWeeklyRewards}
            />
          )}

          {/* 2. DAILY MISSIONS, BONUS CHESTS, 7-DAY STREAK & LUCKY SPIN MODAL */}
          {activeModal === 'tasks' && (() => {
            const totalMissions = tasks.length || 6;
            const completedMissions = tasks.filter((t) => t.completed).length;
            const missionPct = totalMissions > 0 ? Math.min(100, Math.round((completedMissions / totalMissions) * 100)) : 0;
            const claimableTaskCoins = tasks
              .filter((t) => t.completed && !t.claimed)
              .reduce((sum, t) => sum + t.rewardCoins, 0);
            const claimableChestCoins = milestones
              .filter((m) => m.unlocked && !m.claimed)
              .reduce((sum, m) => sum + m.bonusCoins, 0);
            const totalClaimableCoins = claimableTaskCoins + claimableChestCoins;
            const totalClaimableXp =
              tasks.filter((t) => t.completed && !t.claimed).reduce((sum, t) => sum + t.rewardXp, 0) +
              milestones.filter((m) => m.unlocked && !m.claimed).reduce((sum, m) => sum + m.bonusXp, 0);

            const quickJumpLabel = (actionType?: MissionActionType) => {
              switch (actionType) {
                case 'checkin':
                  return 'Check-In';
                case 'games':
                case 'win':
                  return 'Play Now';
                case 'voice':
                  return 'Voice Seat';
                case 'gift':
                  return 'Send Gift';
                case 'chat':
                  return 'Room Chat';
                default:
                  return 'Go';
              }
            };

            const activenessScore = Math.min(
              100,
              Math.max(playerStats?.dailyActiveness ?? 0, completedMissions * 20)
            );
            const claimedActiveness = new Set(playerStats?.claimedActivenessChests || []);
            const growthClaimedSet = new Set(playerStats?.growthClaimedIds || []);
            const familyClaimedSet = new Set(playerStats?.familyMissionsClaimedIds || []);

            const resolvedGrowthList =
              growthMissions && growthMissions.length > 0
                ? growthMissions
                : GROWTH_MISSIONS_CATALOG.map((gm) => {
                    const stats = playerStats;
                    const curr =
                      gm.requirementType === 'gamesPlayed'
                        ? stats?.gamesPlayed || 0
                        : gm.requirementType === 'wins'
                        ? stats?.wins || 0
                        : gm.requirementType === 'voiceMinutes'
                        ? stats?.voiceMinutes || 0
                        : gm.requirementType === 'bondsCount'
                        ? Object.keys(stats?.relationships || {}).length
                        : gm.requirementType === 'giftsSentCount'
                        ? stats?.giftsSent?.length || 0
                        : gm.requirementType === 'charms'
                        ? stats?.charms || 0
                        : gm.requirementType === 'momentsCount'
                        ? stats?.moments?.length || 0
                        : gm.requirementType === 'level'
                        ? stats?.level || 1
                        : gm.requirementType === 'familyJoined'
                        ? stats?.familyId
                          ? 1
                          : 0
                        : stats?.coins || 0;
                    return {
                      ...gm,
                      currentValue: curr,
                      completed: curr >= gm.targetValue,
                      claimed: growthClaimedSet.has(gm.id),
                    };
                  });

            const resolvedFamilyList =
              familyMissions && familyMissions.length > 0
                ? familyMissions
                : FAMILY_MISSIONS_CATALOG.map((fm) => {
                    const curr =
                      fm.id === 'fam_task_checkin'
                        ? playerStats?.familyId
                          ? 1
                          : 0
                        : fm.id === 'fam_task_gifts'
                        ? playerStats?.giftsSent?.length || 0
                        : fm.id === 'fam_task_games'
                        ? playerStats?.gamesPlayed || 0
                        : Math.min(5, (playerStats?.voiceMinutes || 0) + 1);
                    return {
                      ...fm,
                      currentValue: curr,
                      completed: Boolean(playerStats?.familyId) && curr >= fm.targetValue,
                      claimed: familyClaimedSet.has(fm.id),
                    };
                  });

            return (
              <div className="space-y-4">
                <ConfettiBurst active={showConfetti} />

                {/* 3-Tab Switcher: Daily | Growth | Family */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
                  {[
                    { id: 'daily', label: 'Daily Missions' },
                    { id: 'growth', label: 'Growth' },
                    { id: 'family', label: 'Family' },
                  ].map((tabItem) => (
                    <button
                      key={tabItem.id}
                      type="button"
                      onClick={() => setMissionSubTab(tabItem.id as 'daily' | 'growth' | 'family')}
                      className={`min-h-[38px] rounded-xl text-xs font-black transition cursor-pointer ${
                        missionSubTab === tabItem.id
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tabItem.label}
                    </button>
                  ))}
                </div>

                {missionSubTab === 'growth' && (
                  <div className="space-y-2.5">
                    <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-900 to-purple-900 border border-indigo-400/30 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-black text-white">IOIS Growth Milestones</div>
                        <div className="text-xs text-indigo-200">लाइफ़टाइम उपलब्धियाँ पूरी करें और बड़ा बोनस पाएं</div>
                      </div>
                      <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 tabular-nums">
                        {resolvedGrowthList.filter((g) => g.claimed).length}/{resolvedGrowthList.length} Done
                      </span>
                    </div>
                    {resolvedGrowthList.map((gm) => {
                      const pct = Math.min(100, Math.round((gm.currentValue / gm.targetValue) * 100));
                      return (
                        <div
                          key={gm.id}
                          className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl shrink-0">
                              {gm.icon}
                            </span>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-black text-white leading-snug break-words">{gm.title}</span>
                                <span className="text-xs font-bold text-cyan-300 tabular-nums shrink-0">
                                  {Math.min(gm.currentValue, gm.targetValue)}/{gm.targetValue}
                                </span>
                              </div>
                              <p className="text-xs text-slate-300">{gm.description}</p>
                              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                                <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                              </div>
                              <div className="text-[11px] font-bold text-amber-300 tabular-nums">
                                +{gm.rewardCoins} IOIS Coins · +{gm.rewardXp} XP
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!gm.completed || gm.claimed || ecoMissionBusyId === gm.id}
                            onClick={async () => {
                              if (!playerStats?.userId) return;
                              setEcoMissionBusyId(gm.id);
                              try {
                                const res = await claimGrowthMissionApi(playerStats.userId, gm.id);
                                if (res.success && res.progress) {
                                  soundFx.win();
                                  triggerCelebration();
                                  onProgressSynced?.(
                                    res.progress,
                                    `🌟 ${gm.title}: +${res.rewardCoins || gm.rewardCoins} IOIS Coins!`
                                  );
                                }
                              } finally {
                                setEcoMissionBusyId(null);
                              }
                            }}
                            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-black shrink-0 ${
                              gm.claimed
                                ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                                : gm.completed
                                ? 'btn-3d-gold text-slate-950 cursor-pointer'
                                : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {gm.claimed ? 'Claimed ✓' : gm.completed ? 'Claim' : 'In Progress'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {missionSubTab === 'family' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-900/70 to-orange-950 border border-amber-400/35 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-white">🏰 Family Club Missions</div>
                        <div className="text-xs text-amber-200">
                          {playerStats?.familyId
                            ? 'रोज़ाना फैमिली टास्क से IOIS Coins और Fund कमाएं'
                            : 'पहले किसी IOIS Family से जुड़ें या अपनी Family बनाएं!'}
                        </div>
                      </div>
                      {onOpenFamilyHub && (
                        <button
                          type="button"
                          onClick={onOpenFamilyHub}
                          className="min-h-[36px] px-3.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                        >
                          Open Family Hub
                        </button>
                      )}
                    </div>

                    {resolvedFamilyList.map((fm) => (
                      <div
                        key={fm.id}
                        className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <span className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl shrink-0">
                            {fm.icon}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-sm font-black text-white leading-snug break-words">{fm.title}</span>
                              <span className="text-xs font-bold text-amber-300 tabular-nums shrink-0">
                                {Math.min(fm.currentValue, fm.targetValue)}/{fm.targetValue}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300">{fm.description}</p>
                            <div className="text-[11px] font-bold text-amber-300 tabular-nums">
                              +{fm.rewardFamilyCoins} IOIS Coins · +{fm.rewardActiveness} Activeness · +{fm.rewardFund} Fund
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!fm.completed || fm.claimed || ecoMissionBusyId === fm.id}
                          onClick={async () => {
                            if (!playerStats?.userId) return;
                            setEcoMissionBusyId(fm.id);
                            try {
                              const res = await claimFamilyMissionApi(playerStats.userId, fm.id);
                              if (res.success && res.progress) {
                                soundFx.win();
                                triggerCelebration();
                                onProgressSynced?.(
                                  res.progress,
                                  `🏰 ${fm.title}: +${fm.rewardFamilyCoins} IOIS Coins!`
                                );
                              }
                            } finally {
                              setEcoMissionBusyId(null);
                            }
                          }}
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-black shrink-0 ${
                            fm.claimed
                              ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                              : fm.completed
                              ? 'btn-3d-gold text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {fm.claimed ? 'Claimed ✓' : fm.completed ? 'Claim' : playerStats?.familyId ? 'Locked' : 'Join Fam'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {missionSubTab === 'daily' && (
                <>
                {/* 10 / 40 / 70 / 100 Daily Activeness Chests Bar */}
                <div className="p-3.5 rounded-2xl bg-slate-900 border border-cyan-500/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-black text-cyan-300">⚡ Daily Activeness Meter</span>
                    <span className="font-black text-white tabular-nums">{activenessScore} / 100</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-400 transition-all duration-500"
                      style={{ width: `${activenessScore}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { threshold: 10, label: 'Bronze 10', reward: 15, icon: '🥉' },
                      { threshold: 40, label: 'Silver 40', reward: 35, icon: '🥈' },
                      { threshold: 70, label: 'Gold 70', reward: 60, icon: '🥇' },
                      { threshold: 100, label: 'Supreme 100', reward: 110, icon: '👑' },
                    ].map((chest) => {
                      const unlocked = activenessScore >= chest.threshold;
                      const claimed = claimedActiveness.has(chest.threshold);
                      return (
                        <button
                          key={chest.threshold}
                          type="button"
                          disabled={!unlocked || claimed || ecoMissionBusyId === `act_${chest.threshold}`}
                          onClick={async () => {
                            if (!playerStats?.userId) return;
                            setEcoMissionBusyId(`act_${chest.threshold}`);
                            try {
                              const res = await claimActivenessChestApi(playerStats.userId, chest.threshold);
                              if (res.success && res.progress) {
                                soundFx.win();
                                triggerCelebration();
                                onProgressSynced?.(
                                  res.progress,
                                  `🎁 ${chest.label} Chest: +${res.rewardCoins || chest.reward} IOIS Coins!`
                                );
                              }
                            } finally {
                              setEcoMissionBusyId(null);
                            }
                          }}
                          className={`p-2 rounded-xl border text-center transition tabular-nums ${
                            claimed
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              : unlocked
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 cursor-pointer hover:brightness-110'
                              : 'bg-slate-950/70 border-white/10 text-slate-400'
                          }`}
                        >
                          <div className="text-lg leading-none">{chest.icon}</div>
                          <div className="text-[10px] font-black mt-1">{chest.label}</div>
                          <div className="text-[9.5px] font-bold">
                            {claimed ? 'Claimed ✓' : unlocked ? `Claim +${chest.reward}` : `+${chest.reward} IOIS`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Daily Missions Overview + Milestone Bonus Chests */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-amber-400/35 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white play-keep-white flex items-center gap-2">
                        <Target className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Daily Mission Bonus Hub</span>
                      </div>
                      <div className="text-xs text-slate-300 font-semibold tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2">
                        <span>{completedMissions}/{totalMissions} Missions Complete</span>
                        <span>·</span>
                        <span className="text-amber-300 font-bold">Earn up to +550 IOIS Coins Today</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-[11px] font-bold text-amber-200 flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>{formatResetCountdown(missionResetAt, missionClockMs)} IST</span>
                      </div>
                      {totalClaimableCoins > 0 && onClaimAllMissions && (
                        <button
                          type="button"
                          disabled={busyClaimAll}
                          onClick={async () => {
                            if (busyClaimAll) return;
                            setBusyClaimAll(true);
                            try {
                              await onClaimAllMissions();
                              triggerCelebration();
                            } finally {
                              setBusyClaimAll(false);
                            }
                          }}
                          className="btn-3d-gold text-slate-950 px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer tabular-nums"
                        >
                          {busyClaimAll
                            ? 'Claiming...'
                            : `Claim All (+${totalClaimableCoins} IOIS · +${totalClaimableXp} XP)`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Overall Daily Progress Fill */}
                  <div className="space-y-1">
                    <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden border border-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 transition-all duration-500"
                        style={{ width: `${missionPct}%` }}
                      />
                    </div>
                  </div>

                  {/* 3 Bonus Coin Milestone Chests */}
                  {milestones.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {milestones.map((m) => {
                        const ready = m.unlocked && !m.claimed;
                        return (
                          <div
                            key={m.id}
                            className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 transition ${
                              m.claimed
                                ? 'bg-emerald-950/50 border-emerald-500/40'
                                : ready
                                ? 'bg-amber-400/15 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                                : 'bg-slate-950/60 border-white/10'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                                {m.tierLabel}
                              </div>
                              <div className="text-xs font-black text-white leading-snug break-words">{m.title}</div>
                              <div className="text-[11px] font-bold text-amber-200 tabular-nums mt-0.5 flex items-center gap-1">
                                <IoisCoin3D
                                  variant={m.requiredCount >= 6 ? 'diamond' : m.requiredCount >= 4 ? 'gold' : 'silver'}
                                  size={14}
                                />
                                <span>+{m.bonusCoins} IOIS · +{m.bonusXp} XP</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={!ready || busyMilestoneId === m.id}
                              onClick={async () => {
                                if (!ready || !onClaimMilestone) return;
                                setBusyMilestoneId(m.id);
                                try {
                                  await onClaimMilestone(m.id);
                                  triggerCelebration();
                                } finally {
                                  setBusyMilestoneId(null);
                                }
                              }}
                              className={`px-3 py-2 rounded-xl text-[11px] font-black whitespace-nowrap shrink-0 ${
                                m.claimed
                                  ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-500/40'
                                  : ready
                                  ? 'btn-3d-gold text-slate-950 cursor-pointer'
                                  : 'bg-slate-800 text-slate-400 cursor-not-allowed tabular-nums'
                              }`}
                            >
                              {m.claimed
                                ? 'Claimed ✓'
                                : busyMilestoneId === m.id
                                ? '...'
                                : ready
                                ? 'Open Chest'
                                : `${Math.min(completedMissions, m.requiredCount)}/${m.requiredCount}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 6 Interactive Daily Missions List */}
                <div className="space-y-2.5">
                  {tasks.map((t) => {
                    const targetVal = t.targetValue || 1;
                    const currVal = t.currentValue ?? (t.completed ? targetVal : 0);
                    const pct = Math.min(100, Math.round((currVal / targetVal) * 100));
                    return (
                      <div
                        key={t.id}
                        className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                          t.claimed
                            ? 'bg-slate-900/60 border-slate-800/80 opacity-85'
                            : t.completed
                            ? 'bg-slate-900 border-amber-400/50 shadow-[0_0_18px_rgba(251,191,36,0.12)]'
                            : 'bg-slate-900 border-slate-800'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="w-10 h-10 rounded-2xl bg-slate-800 border border-white/10 flex items-center justify-center text-lg shrink-0">
                            {t.icon || '🎯'}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-black text-white">{t.title}</span>
                              <span className="text-xs font-black text-indigo-300 tabular-nums shrink-0">
                                {t.progressLabel}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300">{t.description}</p>
                            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  t.claimed
                                    ? 'bg-emerald-500'
                                    : t.completed
                                    ? 'bg-amber-400'
                                    : 'bg-indigo-400'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-amber-300 font-bold tabular-nums">
                              Reward: +{t.rewardCoins} IOIS Coins · +{t.rewardXp} XP
                            </div>
                          </div>
                        </div>

                        {t.claimed ? (
                          <span className="px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 text-center">
                            Claimed ✓
                          </span>
                        ) : t.completed ? (
                          <button
                            type="button"
                            onClick={() => {
                              triggerCelebration();
                              onClaimTask(t.id);
                            }}
                            className="btn-3d-rainbow text-black px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                          >
                            Claim +{t.rewardCoins} IOIS
                          </button>
                        ) : onMissionQuickAction ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (t.actionType === 'checkin' && canDailyCheckIn) {
                                soundFx.coin();
                                triggerCelebration();
                                onDailyCheckIn();
                              } else if (t.actionType) {
                                onMissionQuickAction(t.actionType);
                              }
                            }}
                            className="px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition flex items-center justify-center gap-1"
                          >
                            <span>{quickJumpLabel(t.actionType)}</span>
                            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        ) : (
                          <span className="px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 bg-slate-800 text-slate-400 text-center">
                            In Progress
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Daily Check-In + 7-Day Streak Bar */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-black text-white play-keep-white">
                        🔥 {playerStats?.streakDays || 1} Day Streak Check-In Bonus
                      </div>
                      <div className="text-xs text-emerald-100 play-keep-white">
                        रोज़ लॉगिन पर +45 XP और स्ट्रीक बोनस IOIS Coins पाएं
                      </div>
                    </div>
                    {canDailyCheckIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.coin();
                          triggerCelebration();
                          onDailyCheckIn();
                        }}
                        className="px-3.5 py-2 rounded-xl font-black text-xs whitespace-nowrap shrink-0 cursor-pointer btn-3d-gold text-slate-950"
                      >
                        Check-In Now
                      </button>
                    ) : (
                      <span className="px-3 py-1.5 rounded-xl bg-white/15 text-emerald-100 font-black text-[11px] whitespace-nowrap shrink-0">
                        आज का बोनस क्रेडिट ✓
                      </span>
                    )}
                  </div>

                  {/* 7-Day Streak Visual Calendar */}
                  <div className="grid grid-cols-7 gap-1.5 text-center">
                    {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                      const streak = playerStats?.streakDays || 1;
                      const done = day <= ((streak - 1) % 7) + 1;
                      return (
                        <div
                          key={day}
                          className={`py-1.5 rounded-xl border text-[10px] font-black transition tabular-nums ${
                            done
                              ? 'bg-amber-400 text-slate-950 border-white/70 shadow-sm'
                              : 'bg-black/25 text-emerald-100 border-white/15'
                          }`}
                        >
                          <div>D{day}</div>
                          <div className="text-[9px]">{done ? '✓' : `+${25 + day * 10}`}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Daily Lucky Spin Wheel */}
                {onDailySpin && (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-900 border border-amber-400/40 flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative shrink-0 w-36 h-36 flex items-center justify-center">
                      {/* Top Pointer Triangle */}
                      <div
                        className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0"
                        style={{
                          borderLeft: '8px solid transparent',
                          borderRight: '8px solid transparent',
                          borderTop: '14px solid #facc15',
                        }}
                      />
                      <div
                        className="w-34 h-34 rounded-full border-4 border-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.45)] relative overflow-hidden"
                        style={{
                          background: `conic-gradient(${SPIN_SEGMENTS.map(
                            (s, idx) =>
                              `${s.color} ${(idx * 100) / SPIN_SEGMENTS.length}% ${((idx + 1) * 100) / SPIN_SEGMENTS.length}%`
                          ).join(', ')})`,
                          transform: `rotate(${wheelDeg}deg)`,
                          transition: 'transform 3.1s cubic-bezier(0.12, 0.8, 0.18, 1)',
                        }}
                      >
                        {SPIN_SEGMENTS.map((seg, idx) => {
                          const deg = idx * 45 + 22.5;
                          return (
                            <span
                              key={seg.label + idx}
                              className="absolute left-1/2 top-1/2 text-[8.5px] font-black text-slate-950 origin-left whitespace-nowrap select-none"
                              style={{
                                transform: `rotate(${deg - 90}deg) translateX(22px)`,
                              }}
                            >
                              {seg.label}
                            </span>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={!canDailySpin || spinning}
                        onClick={handleSpinClick}
                        className={`absolute z-10 w-11 h-11 rounded-full font-black text-[10px] border-2 border-white shadow-lg flex items-center justify-center cursor-pointer transition active:scale-90 ${
                          canDailySpin && !spinning
                            ? 'bg-slate-950 text-amber-300 hover:bg-slate-900'
                            : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {spinning ? '...' : canDailySpin ? 'SPIN' : '✓'}
                      </button>
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
                      <div className="text-xs font-black text-amber-300 uppercase tracking-wide">
                        🎡 Daily Free Lucky Spin (₹0)
                      </div>
                      <h4 className="text-sm font-black text-white play-keep-white">
                        स्पिन करें और तुरंत 120 Jackpot IOIS Coins तक जीतें!
                      </h4>
                      {spinResultText && (
                        <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-black">
                          {spinResultText}
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={!canDailySpin || spinning}
                        onClick={handleSpinClick}
                        className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${
                          canDailySpin && !spinning
                            ? 'btn-3d-rainbow text-black'
                            : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {spinning ? 'घूम रहा है...' : canDailySpin ? '🎡 Spin Wheel Now' : 'आज का स्पिन हो गया ✓'}
                      </button>
                    </div>
                  </div>
                )}
                </>
                )}
              </div>
            );
          })()}

          {/* 3. FUN CARD MODAL */}
          {activeModal === 'fun_card' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-fuchsia-600 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase font-black tracking-wider text-amber-200 play-keep-white">
                      IOIS GAMING INDIA OFFICIAL PASS
                    </div>
                    <div className="text-xl font-black text-white play-keep-white mt-0.5">
                      {playerStats?.fullName || 'Guest Gamer'}
                    </div>
                    <div className="text-xs font-bold text-indigo-100 play-keep-white">
                      Lv.{playerStats?.level || 1} · {playerStats?.rankTitle || 'Rookie Gamer'}
                    </div>
                  </div>
                  <AvatarCharacter
                    preset={playerStats?.avatarPreset}
                    photoUrl={playerStats?.photoUrl}
                    size={58}
                    preferAvatar
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  <div className="p-2 rounded-xl bg-black/25">
                    <div className="text-[10px] text-white/80 play-keep-white">Total XP</div>
                    <div className="text-sm font-black text-amber-300 tabular-nums">{playerStats?.xp ?? 0}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-black/25">
                    <div className="text-[10px] text-white/80 play-keep-white">IOIS Coins</div>
                    <div className="text-sm font-black text-yellow-300 tabular-nums">{playerStats?.coins ?? 0}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-black/25">
                    <div className="text-[10px] text-white/80 play-keep-white">Victories</div>
                    <div className="text-sm font-black text-emerald-300 tabular-nums">{playerStats?.wins || 0}</div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-black text-amber-300 uppercase mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4" /> Unlocked Growth Badges
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'free_gamer_pass', title: 'Free Gamer Pass', icon: '🎮' },
                    { id: 'iois_member', title: 'Verified IOIS Member', icon: '👑' },
                    { id: 'level_3_challenger', title: 'Squad Challenger Lv.3', icon: '⚡' },
                    { id: 'level_5_captain', title: 'Party Captain Lv.5', icon: '🔥' },
                    { id: 'five_wins_champ', title: '5 Wins Champion', icon: '🏆' },
                    { id: 'tile_master', title: 'Tile Connect Pro', icon: '🧩' },
                    { id: 'fast_thinker', title: 'Speed Math Wizard', icon: '🧠' },
                    { id: 'streak_3_days', title: '3-Day Streak Fire', icon: '📅' },
                    { id: 'lucky_jackpot', title: 'Spin Jackpot Star', icon: '🎡' },
                    { id: 'daily_mission_champ', title: 'Daily Mission Champion', icon: '🎯' },
                  ].map((b) => {
                    const unlocked = (playerStats?.badges || []).includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-2xl border text-center ${
                          unlocked
                            ? 'bg-emerald-950/60 border-emerald-400/60 text-white'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 opacity-70'
                        }`}
                      >
                        <div className="text-2xl mb-1">{b.icon}</div>
                        <div className="text-xs font-black">{b.title}</div>
                        <div className="text-[10px] mt-0.5">
                          {unlocked ? 'Unlocked ✓' : 'Locked'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. GOLD SHOP & TOKENS STORE MODAL */}
          {activeModal === 'shop' && (
            <div className="space-y-4">
              {onOpenFullShop && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFullShop();
                  }}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-amber-500 text-white text-xs font-black flex items-center justify-between shadow-lg hover:brightness-105 cursor-pointer"
                >
                  <span>✨ Open Full IOIS Boutique (Frames, Rings, Mounts, Room Themes & My Bag)</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )}
              {/* Store Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setShopSectionTab('gold_recharge')}
                  className={`py-2 rounded-xl text-xs font-black cursor-pointer transition flex items-center justify-center gap-1.5 ${
                    shopSectionTab === 'gold_recharge'
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <IoisCoin3D variant="gold" size={16} />
                  <span>IOIS Coins Shop (₹49–₹5999)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShopSectionTab('token_swap')}
                  className={`py-2 rounded-xl text-xs font-black cursor-pointer transition ${
                    shopSectionTab === 'token_swap'
                      ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  🎟️ Tokens &amp; Charms Swap
                </button>
              </div>

              {shopSectionTab === 'gold_recharge' ? (
                <GoldRechargeSection
                  playerStats={playerStats}
                  onRecharged={(nextProg, msg) => {
                    triggerCelebration();
                    onProgressSynced?.(nextProg, msg);
                  }}
                />
              ) : (
                <>
                  {/* Live Wallet Strip */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-400/40">
                      <div className="text-[11px] font-bold text-amber-200 flex items-center justify-center gap-1">
                        <IoisCoin3D variant="gold" size={14} />
                        <span>IOIS Coins</span>
                      </div>
                      <div className="text-base sm:text-lg font-black text-amber-300 tabular-nums">
                        {playerStats?.coins ?? 0}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-slate-900 border border-cyan-400/40">
                      <div className="text-[11px] font-bold text-cyan-200">🎟️ Tokens</div>
                      <div className="text-base sm:text-lg font-black text-cyan-300 tabular-nums">
                        {playerStats?.tokens ?? 0}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-pink-500/20 to-slate-900 border border-pink-400/40">
                      <div className="text-[11px] font-bold text-pink-200">✨ Charms</div>
                      <div className="text-base sm:text-lg font-black text-pink-300 tabular-nums">
                        {playerStats?.charms ?? 0}
                      </div>
                    </div>
                  </div>

                  {/* Coin Vault Packs (Redeem using Club Tokens) */}
                  <div className="space-y-2">
                    <div className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
                      <IoisCoin3D variant="gold" size={16} />
                      <span>Buy IOIS Coins Packs (Tokens → IOIS Coins)</span>
                    </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'coin_starter',
                      title: 'IOIS Coins Starter Pack',
                      reward: '+200 IOIS Coins · +15 XP',
                      cost: '10 Tokens',
                      gradient: 'from-slate-600/30 to-slate-900 border-slate-400/40',
                    },
                    {
                      id: 'coin_pro',
                      title: 'IOIS Coins Pro Vault',
                      reward: '+520 IOIS Coins · +4 Charms · +30 XP',
                      cost: '22 Tokens',
                      gradient: 'from-amber-600/30 to-slate-900 border-amber-400/40',
                    },
                    {
                      id: 'coin_royal',
                      title: 'IOIS Coins Jackpot Vault',
                      reward: '+1,200 IOIS Coins · +12 Charms · +60 XP',
                      cost: '45 Tokens',
                      gradient: 'from-cyan-500/30 to-slate-900 border-cyan-400/50',
                    },
                    {
                      id: 'swap_tokens_to_coins',
                      title: 'Quick Token → IOIS Swap',
                      reward: '+180 IOIS Coins · +10 XP',
                      cost: '10 Tokens',
                      gradient: 'from-indigo-600/30 to-slate-900 border-indigo-400/40',
                    },
                  ].map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-2xl bg-gradient-to-br ${item.gradient} border flex items-center justify-between gap-2.5`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white leading-snug break-words">{item.title}</div>
                        <div className="text-[11px] font-bold text-emerald-300 leading-snug break-words">{item.reward}</div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(shopBusyId) || !onBuyShopItem}
                        onClick={async () => {
                          if (!onBuyShopItem) return;
                          setShopBusyId(item.id);
                          try {
                            await onBuyShopItem(item.id);
                            triggerCelebration();
                          } finally {
                            setShopBusyId(null);
                          }
                        }}
                        className="btn-3d-gold px-3 py-1.5 rounded-xl text-[11px] font-black text-slate-950 shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {shopBusyId === item.id ? '...' : item.cost}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Token Packs & Charms Bouquet (Buy with Coins) */}
              <div className="space-y-2">
                <div className="text-xs font-black text-cyan-300 uppercase">
                  🎟️ Buy Club Tokens &amp; Charms Packs
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'token_bundle',
                      title: 'Club Token Pass',
                      reward: '+25 Tokens · +20 XP',
                      cost: '90 IOIS Coins',
                    },
                    {
                      id: 'token_vip',
                      title: 'VIP Token Chest',
                      reward: '+65 Tokens · +6 Charms · +40 XP',
                      cost: '210 IOIS Coins',
                    },
                    {
                      id: 'charm_bouquet',
                      title: 'Royal Charms Bouquet',
                      reward: '+25 Charms · +25 XP',
                      cost: '60 IOIS Coins',
                    },
                    {
                      id: 'starter_grant',
                      title: 'Free Booster Drop',
                      reward: '+15 Tokens · +50 IOIS Coins',
                      cost: 'Free (Low Bal)',
                    },
                  ].map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-slate-900 border border-cyan-500/35 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white leading-snug break-words">{item.title}</div>
                        <div className="text-[11px] font-bold text-cyan-300 leading-snug break-words">{item.reward}</div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(shopBusyId) || !onBuyShopItem}
                        onClick={async () => {
                          if (!onBuyShopItem) return;
                          setShopBusyId(item.id);
                          try {
                            await onBuyShopItem(item.id);
                            triggerCelebration();
                          } finally {
                            setShopBusyId(null);
                          }
                        }}
                        className="btn-3d-emerald px-3 py-1.5 rounded-xl text-[11px] font-black text-white shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {shopBusyId === item.id ? '...' : item.cost}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
                </>
              )}
            </div>
          )}

          {activeModal === 'partner_gifts' && (
            <div className="space-y-4">
              {/* Showcase Banner + Live Charms Counter */}
              <div className="relative overflow-hidden rounded-2xl p-4 bg-gradient-to-br from-rose-500 via-amber-500 to-purple-700 text-white shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AvatarCharacter
                      preset={playerStats?.avatarPreset}
                      photoUrl={playerStats?.photoUrl}
                      size={48}
                      preferAvatar
                    />
                    <div className="w-8 h-8 rounded-full bg-white/25 flex items-center justify-center text-lg shadow">
                      💖
                    </div>
                    <AvatarCharacter
                      preset={{
                        style: 'queen',
                        hairColor: '#92400e',
                        shirtColor: '#f43f5e',
                        accessory: 'crown',
                        bg: '#fce7f3',
                      }}
                      size={48}
                      preferAvatar
                    />
                  </div>
                  <div className="text-right space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 text-[11px] font-black play-keep-white">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      ✨ {playerStats?.charms ?? 0} Charms
                      <span className="text-rose-200">· {playerStats?.giftsSent?.length || 0} Sent / {playerStats?.giftsReceived?.length || 0} Rcvd</span>
                    </div>
                    <div className="text-xs font-bold play-keep-white">
                      {playerStats?.partnerName
                        ? `${playerStats.fullName} & ${playerStats.partnerName}`
                        : 'Partner / Bestie Tag किसी भी प्रोफाइल कार्ड से सेट करें!'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Select Receiver + Send Rings & Gifts */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
                    <Crown className="w-4 h-4 shrink-0" /> Send Gifts &amp; Earn Charms
                  </h4>
                  <select
                    value={giftTargetId || leaderboard.find((p) => p.userId !== playerStats?.userId)?.userId || ''}
                    onChange={(e) => setGiftTargetId(e.target.value)}
                    className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-white max-w-[200px]"
                  >
                    {leaderboard
                      .filter((p) => p.userId !== playerStats?.userId)
                      .slice(0, 12)
                      .map((p) => (
                        <option key={p.userId} value={p.userId}>
                          To: {p.fullName}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {(Object.entries(giftsCatalog) as Array<[string, PartyGiftMeta]>).map(([gid, g]) => {
                    const resolvedTarget =
                      giftTargetId ||
                      leaderboard.find((p) => p.userId !== playerStats?.userId)?.userId ||
                      playerStats?.userId ||
                      'IOIS88AN01';
                    const charmGain = Math.max(5, Math.round(g.costCoins * 1.5));
                    return (
                      <button
                        key={gid}
                        type="button"
                        onClick={() => onSendGiftToUser(resolvedTarget, gid)}
                        className="p-2.5 rounded-2xl bg-gradient-to-b from-indigo-900/70 to-slate-900 border border-indigo-400/40 hover:border-amber-400 transition text-center cursor-pointer active:scale-95"
                      >
                        <div className="text-2xl sm:text-3xl mb-1">{g.icon}</div>
                        <div className="text-[11px] font-black text-white leading-snug break-words">{g.label}</div>
                        <div className="text-[10px] font-bold text-amber-300 inline-flex items-center justify-center gap-1 tabular-nums">
                          <IoisCoin3D variant="gold" size={12} />
                          <span>{g.costCoins} IOIS</span>
                        </div>
                        <div className="text-[9px] font-bold text-pink-300">+{charmGain} Charms</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chronological Tabs: Received History / Sent History / Relationship Bonds */}
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'received', label: `🎁 Received (${playerStats?.giftsReceived?.length || 0})` },
                      { id: 'sent', label: `📤 Sent History (${playerStats?.giftsSent?.length || 0})` },
                      {
                        id: 'bonds',
                        label: `💞 Bonds (${Object.keys(playerStats?.relationships || {}).length})`,
                      },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGiftHistoryTab(t.id)}
                      className={`px-3 py-1 rounded-xl text-[11px] font-black cursor-pointer transition ${
                        giftHistoryTab === t.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {giftHistoryTab === 'received' && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {(!playerStats?.giftsReceived || playerStats.giftsReceived.length === 0) ? (
                      <p className="text-xs text-slate-400">
                        अभी कोई गिफ्ट प्राप्त नहीं हुआ है — पार्टी रूम में दोस्तों के साथ जुड़ें!
                      </p>
                    ) : (
                      playerStats.giftsReceived.slice(0, 15).map((gr) => (
                        <div
                          key={gr.id}
                          className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-800/70 last:border-0"
                        >
                          <div className="min-w-0 font-bold text-white leading-snug break-words">
                            {gr.giftIcon} <span className="text-amber-300">{gr.fromName}</span> sent {gr.giftLabel}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-[10px]">
                            {gr.charmsDelta ? (
                              <span className="text-pink-300 font-black">+{gr.charmsDelta} ✨</span>
                            ) : null}
                            <span className="text-slate-400">
                              {new Date(gr.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {giftHistoryTab === 'sent' && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {(!playerStats?.giftsSent || playerStats.giftsSent.length === 0) ? (
                      <p className="text-xs text-slate-400">
                        आपने अभी तक कोई गिफ्ट नहीं भेजा है — ऊपर से कोई भी गिफ्ट चुनकर भेजें!
                      </p>
                    ) : (
                      playerStats.giftsSent.slice(0, 15).map((gs) => (
                        <div
                          key={gs.id}
                          className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-800/70 last:border-0"
                        >
                          <div className="min-w-0 font-bold text-white leading-snug break-words">
                            {gs.giftIcon} To <span className="text-cyan-300">{gs.toName}</span> · {gs.giftLabel}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-[10px]">
                            <span className="text-amber-300 font-bold tabular-nums">-{gs.costCoins} IOIS</span>
                            <span className="text-pink-300 font-black">+{gs.charmsAwarded} ✨</span>
                            <span className="text-slate-400">
                              {new Date(gs.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {giftHistoryTab === 'bonds' && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {(Object.values(playerStats?.relationships || {}) as RelationshipRecord[]).length === 0 ? (
                      <p className="text-xs text-slate-400">
                        किसी खिलाड़ी के Profile Card पर जाकर Bestie, Crush, Partner या Royal Duo टैग लगाएं!
                      </p>
                    ) : (
                      (Object.values(playerStats?.relationships || {}) as RelationshipRecord[]).map((bond) => (
                        <div
                          key={bond.targetUserId}
                          className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-800/70 last:border-0"
                        >
                          <div className="font-bold text-white leading-snug break-words">
                            {bond.targetName} <span className="text-[10px] text-slate-400">({bond.targetUserId})</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-[10px] font-black text-rose-200">
                              {bond.tag}
                            </span>
                            <span className="text-[10px] font-black text-pink-300">✨ {bond.charmScore ?? 10}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. GAMER PROFILE & AVATAR STUDIO MODAL */}
          {activeModal === 'profile' && (
            <div className="space-y-4">
              {/* Top Sky Gradient Avatar Banner */}
              <div className="relative rounded-2xl p-5 bg-gradient-to-b from-sky-400 to-sky-200 flex flex-col items-center">
                {isOwnProfile && (
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {onOpenEditProfile && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenEditProfile('qr_card')}
                          className="w-8 h-8 rounded-full bg-slate-950/75 text-white flex items-center justify-center cursor-pointer hover:bg-slate-950"
                          title="QR Contact Card"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEditProfile('menu')}
                          className="px-3 py-1 rounded-full bg-slate-950/75 text-white text-xs font-black flex items-center gap-1 cursor-pointer hover:bg-slate-950"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Full Edit</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingAvatar(!editingAvatar)}
                      className="px-3 py-1 rounded-full bg-slate-950/75 text-white text-xs font-black flex items-center gap-1 cursor-pointer hover:bg-slate-950"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{editingAvatar ? 'Cancel' : '3D Look'}</span>
                    </button>
                  </div>
                )}

                <AvatarCharacter
                  preset={editingAvatar ? draftPreset : shownProfile.avatarPreset}
                  photoUrl={editingAvatar ? undefined : shownProfile.photoUrl}
                  name={shownProfile.fullName}
                  size={104}
                  preferAvatar={editingAvatar || !shownProfile.photoUrl}
                  className="ring-4 ring-white shadow-xl"
                />
              </div>

              {editingAvatar && isOwnProfile ? (
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-700 space-y-3 text-xs">
                  <div className="font-black text-amber-300">Customize 3D Avatar Look</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Style</label>
                      <select
                        value={draftPreset.style}
                        onChange={(e) => setDraftPreset({ ...draftPreset, style: e.target.value as any })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
                      >
                        <option value="cool">Cool Gamer</option>
                        <option value="queen">Party Queen</option>
                        <option value="cyber">Cyber Beat</option>
                        <option value="detective">Spy Detective</option>
                        <option value="star">Stage Star</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Accessory</label>
                      <select
                        value={draftPreset.accessory}
                        onChange={(e) => setDraftPreset({ ...draftPreset, accessory: e.target.value as any })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
                      >
                        <option value="none">None</option>
                        <option value="glasses">Stylish Glasses</option>
                        <option value="crown">Gold Crown</option>
                        <option value="headphones">Studio Headphones</option>
                        <option value="hat">Spy Fedora Hat</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Outfit Color</label>
                      <input
                        type="color"
                        value={draftPreset.shirtColor}
                        onChange={(e) => setDraftPreset({ ...draftPreset, shirtColor: e.target.value })}
                        className="w-full h-9 rounded-lg cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Background Glow</label>
                      <input
                        type="color"
                        value={draftPreset.bg}
                        onChange={(e) => setDraftPreset({ ...draftPreset, bg: e.target.value })}
                        className="w-full h-9 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">Bio / Signature</label>
                    <input
                      type="text"
                      value={draftBio}
                      onChange={(e) => setDraftBio(e.target.value)}
                      maxLength={100}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
                      placeholder="Write your gaming signature..."
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">Bestie / Partner Name (Optional)</label>
                    <input
                      type="text"
                      value={draftPartner}
                      onChange={(e) => setDraftPartner(e.target.value)}
                      maxLength={40}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
                      placeholder="Enter partner name..."
                    />
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="btn-3d-emerald w-full py-2.5 rounded-xl font-black text-white cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Avatar & Profile ✓'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="text-lg font-black text-white flex items-center gap-2 flex-wrap">
                        <span>{shownProfile.fullName}</span>
                        {shownProfile.ageGroup && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-black">
                            {shownProfile.gender === 'male' ? '♂️' : '♀️'} {shownProfile.ageGroup}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white font-black text-[11px]">
                          Lv.{shownProfile.level}
                        </span>
                        <span className="text-xs text-amber-300 font-bold">{shownProfile.rankTitle}</span>
                      </div>
                    </div>
                    <div className="text-right text-xs text-slate-400">
                      <div>ID: {shownProfile.userId}</div>
                      <div className="text-emerald-300 font-bold">🇮🇳 India · IOIS Club</div>
                    </div>
                  </div>

                  {/* Relationship Tag Picker on Other Player Profile */}
                  {!isOwnProfile && onSetRelationship && (
                    <div className="p-3 rounded-2xl bg-slate-900 border border-rose-500/35 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-rose-300">💞 Relationship Bond Tag</span>
                        {playerStats?.relationships?.[shownProfile.userId.toUpperCase()]?.tag && (
                          <button
                            type="button"
                            disabled={Boolean(relBusyTag)}
                            onClick={async () => {
                              setRelBusyTag('clear');
                              try {
                                await onSetRelationship(shownProfile.userId, null);
                              } finally {
                                setRelBusyTag(null);
                              }
                            }}
                            className="text-[10px] font-bold text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            Remove Tag ✕
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {RELATIONSHIP_TAGS.map(({ tag, icon, badgeClass }) => {
                          const currentTag =
                            playerStats?.relationships?.[shownProfile.userId.toUpperCase()]?.tag;
                          const isActive = currentTag === tag;
                          return (
                            <button
                              key={tag}
                              type="button"
                              disabled={Boolean(relBusyTag)}
                              onClick={async () => {
                                setRelBusyTag(tag);
                                try {
                                  await onSetRelationship(shownProfile.userId, isActive ? null : tag);
                                  soundFx.pop();
                                } finally {
                                  setRelBusyTag(null);
                                }
                              }}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-black transition cursor-pointer ${
                                isActive
                                  ? `bg-gradient-to-r ${badgeClass} ring-2 ring-white shadow`
                                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                              }`}
                            >
                              {icon} {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Rich Gamer Achievement Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-[10px] font-black text-slate-950 shadow-sm">
                      ⚡ Shining King
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 text-[10px] font-black text-white shadow-sm">
                      💎 Popular Idol
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-[10px] font-black text-white shadow-sm">
                      ✨ Charms {shownProfile.charms ?? 0}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                    <div className="text-[11px] font-bold text-slate-400">Signature</div>
                    <div className="text-xs sm:text-sm text-white mt-0.5">
                      {shownProfile.bio || 'Ready to play, sing & vibe on IOIS GAMING INDIA!'}
                    </div>
                  </div>

                  <div className={`grid ${isOwnProfile ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2 text-center`}>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-[11px] text-slate-400">XP</div>
                      <div className="text-sm font-black text-emerald-300 tabular-nums">{shownProfile.xp}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Wins</div>
                      <div className="text-sm font-black text-amber-300 tabular-nums">{shownProfile.wins}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Charms</div>
                      <div className="text-sm font-black text-pink-300 tabular-nums">✨ {shownProfile.charms ?? 0}</div>
                    </div>
                    {isOwnProfile && (
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-[11px] text-slate-400">IOIS Coins / Tokens</div>
                        <div className="text-xs sm:text-sm font-black text-yellow-300 tabular-nums inline-flex items-center justify-center gap-1">
                          <IoisCoin3D variant="gold" size={14} />
                          <span>{playerStats?.coins ?? 0} · 🎟️ {playerStats?.tokens ?? 0}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Moments Gallery Strip */}
                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Moments {profileMoments.length}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      {isOwnProfile && (
                        <button
                          type="button"
                          onClick={() => setShowMomentForm((v) => !v)}
                          className="px-2.5 py-1 rounded-full bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-[10px] font-black text-cyan-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{showMomentForm ? 'Close' : 'Add Moment'}</span>
                        </button>
                      )}
                    </div>

                    {isOwnProfile && showMomentForm && (
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-700 space-y-2">
                        <input
                          type="text"
                          value={momentCaption}
                          onChange={(e) => setMomentCaption(e.target.value)}
                          placeholder="कोई नया गेमिंग मोमेंट लिखें..."
                          maxLength={140}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            value={momentImgUrl}
                            onChange={(e) => setMomentImgUrl(e.target.value)}
                            placeholder="Photo URL (https://... optional)"
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                          <button
                            type="button"
                            disabled={momentBusy || (!momentCaption.trim() && !momentImgUrl.trim())}
                            onClick={async () => {
                              if (!playerStats?.userId) return;
                              setMomentBusy(true);
                              try {
                                const res = await fetch('/api/gaming/moments', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
                                  credentials: 'include',
                                  body: JSON.stringify({
                                    userId: playerStats.userId,
                                    caption: momentCaption.trim(),
                                    imageUrl: momentImgUrl.trim() || undefined,
                                  }),
                                });
                                const data = await res.json().catch(() => null);
                                if (res.ok && data?.success && Array.isArray(data.moments)) {
                                  setProfileMoments(data.moments);
                                  setMomentCaption('');
                                  setMomentImgUrl('');
                                  setMomentError(null);
                                  setShowMomentForm(false);
                                  soundFx.pop();
                                } else {
                                  setMomentError(data?.error || 'Moment post failed.');
                                }
                              } catch {
                                setMomentError('Network error while posting moment.');
                              } finally {
                                setMomentBusy(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs cursor-pointer"
                          >
                            {momentBusy ? '...' : 'Post'}
                          </button>
                        </div>
                        {momentError && (
                          <div className="text-[11px] font-bold text-rose-400">{momentError}</div>
                        )}
                      </div>
                    )}

                    {profileMoments.length === 0 ? (
                      <div className="text-[11px] text-slate-400">
                        {isOwnProfile
                          ? 'अपना पहला गेमिंग मोमेंट फोटो या पोस्ट अभी जोड़ें!'
                          : 'इस खिलाड़ी के अभी कोई Moments पोस्ट नहीं हैं।'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {profileMoments.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              if (m.imageUrl) {
                                setPreviewMoment({ imageUrl: m.imageUrl, caption: m.caption });
                              }
                            }}
                            className={`aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-700 relative flex items-center justify-center p-1 text-center ${
                              m.imageUrl ? 'cursor-zoom-in' : 'cursor-default'
                            }`}
                            title={m.caption}
                          >
                            {m.imageUrl ? (
                              <img
                                src={m.imageUrl}
                                alt={m.caption || 'Moment photo'}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span className="text-[10px] font-bold text-slate-100 line-clamp-3 leading-tight px-1">
                                {m.caption}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                    {previewMoment && (
                      <div
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setPreviewMoment(null)}
                        className="fixed inset-0 z-[160] bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-4"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewMoment(null)}
                          aria-label="Close preview"
                          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-bold flex items-center justify-center cursor-pointer"
                        >
                          ✕
                        </button>
                        <img
                          src={previewMoment.imageUrl}
                          alt={previewMoment.caption || 'Moment photo'}
                          onClick={(e) => e.stopPropagation()}
                          className="max-w-[95vw] max-h-[82dvh] object-contain rounded-xl"
                        />
                        {previewMoment.caption && (
                          <p
                            onClick={(e) => e.stopPropagation()}
                            className="mt-3 max-w-md text-center text-sm text-white/95"
                          >
                            {previewMoment.caption}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Gift Wall Summary */}
                  {(() => {
                    const summary: Array<{ giftId: string; giftLabel: string; giftIcon: string; count: number }> =
                      !isOwnProfile && selectedProfile?.giftsSummary?.length
                        ? selectedProfile.giftsSummary
                        : (() => {
                            const counts = new Map<string, { giftId: string; giftLabel: string; giftIcon: string; count: number }>();
                            (playerStats?.giftsReceived || []).forEach((g) => {
                              const cur = counts.get(g.giftId) || {
                                giftId: g.giftId,
                                giftLabel: g.giftLabel,
                                giftIcon: g.giftIcon,
                                count: 0,
                              };
                              cur.count += 1;
                              counts.set(g.giftId, cur);
                            });
                            return Array.from(counts.values());
                          })();
                    return (
                      <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-black text-white flex items-center gap-1.5">
                            <Gift className="w-3.5 h-3.5 text-pink-400" />
                            <span>Gift Wall</span>
                          </div>
                          <span className="text-[10px] font-bold text-slate-400">
                            {summary.reduce((acc, g) => acc + g.count, 0)} Gifts
                          </span>
                        </div>
                        {summary.length === 0 ? (
                          <div className="text-[11px] text-slate-400">
                            पार्टी रूम में मिले गिफ्ट्स यहाँ काउंट (x1, x4, x6) के साथ दिखेंगे!
                          </div>
                        ) : (
                          <div className="grid grid-cols-4 gap-2 text-center">
                            {summary.slice(0, 4).map((g) => (
                              <div key={g.giftId} className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                                <div className="text-xl leading-none">{g.giftIcon}</div>
                                <div className="text-[10px] font-black text-amber-300 mt-1">x{g.count}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="space-y-2.5 pt-1">
                    {!isOwnProfile && currentUser && shownProfile.userId !== 'SYSTEM' && (() => {
                      const myUid = currentUser.userId.toUpperCase();
                      const tgtUid = shownProfile.userId.toUpperCase();
                      const rel = friendRequests.find(
                        (r) =>
                          (r.fromUserId?.toUpperCase() === myUid && r.toUserId?.toUpperCase() === tgtUid) ||
                          (r.fromUserId?.toUpperCase() === tgtUid && r.toUserId?.toUpperCase() === myUid)
                      );
                      const isFriend = rel?.status === 'accepted';
                      const incomingPending = rel?.status === 'pending' && rel.toUserId?.toUpperCase() === myUid;
                      const outgoingPending = rel?.status === 'pending' && rel.fromUserId?.toUpperCase() === myUid;
                      const isOnlineNow = shownProfile.online || shownProfile.isCompanion || isUserOnlineRealtime(shownProfile.userId);

                      const actFriend = async (act: 'send' | 'accept' | 'reject' | 'cancel' | 'unfriend') => {
                        setFriendBusy(true);
                        const res = await handleFriendActionAsync(act, currentUser, shownProfile.userId);
                        if (res.success && res.friendRequests) setFriendRequests(res.friendRequests);
                        soundFx.pop();
                        setFriendBusy(false);
                      };

                      return (
                        <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${isOnlineNow ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                            <span>{isOnlineNow ? 'Live Online Now' : 'Social Friend Sync'}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isFriend ? (
                              <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-black">
                                ✓ Friend Connected
                              </span>
                            ) : incomingPending ? (
                              <>
                                <button
                                  type="button"
                                  disabled={friendBusy}
                                  onClick={() => actFriend('accept')}
                                  className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                                >
                                  ✓ स्वीकारें (Agree)
                                </button>
                                <button
                                  type="button"
                                  disabled={friendBusy}
                                  onClick={() => actFriend('reject')}
                                  className="px-2.5 py-1 rounded-xl bg-slate-700 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  ✕ Reject
                                </button>
                              </>
                            ) : outgoingPending ? (
                              <button
                                type="button"
                                disabled={friendBusy}
                                onClick={() => actFriend('cancel')}
                                className="px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-black cursor-pointer"
                              >
                                ⏳ Request Sent (Cancel)
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={friendBusy}
                                onClick={() => actFriend('send')}
                                className="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black cursor-pointer"
                              >
                                + Add Live Friend
                              </button>
                            )}
                            {onOpenPublicProfile && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenPublicProfile(shownProfile.userId);
                                }}
                                className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-200 text-xs font-bold cursor-pointer"
                              >
                                Full Profile
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSendGiftToUser(shownProfile.userId, 'rocket')}
                        className="py-2.5 px-4 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95"
                      >
                        <Gift className="w-4 h-4 shrink-0" />
                        <span>Send Gift</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (onStartChatWithUser) onStartChatWithUser(shownProfile.userId);
                          onClose();
                        }}
                        className="py-2.5 px-4 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>Live Chat</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
