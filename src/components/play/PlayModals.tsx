import React, { useEffect, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronRight,
  Coins,
  Crown,
  Edit3,
  Gift,
  Heart,
  MessageCircle,
  Plus,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  AvatarPreset,
  DailyTaskItem,
  GamerProgressClient,
  LeaderboardEntryClient,
  MomentPostItem,
  PartyGiftMeta,
} from '../../types/playHub';
import { AvatarCharacter, DEFAULT_AVATAR } from './PlayArtworks';
import { ConfettiBurst } from './ConfettiBurst';
import { soundFx } from '../../utils/soundFx';
import { getAuthHeaders } from '../../services/userService';

import { UserProfile, FriendRequest } from '../../types';
import { fetchSocialBootstrapAsync, handleFriendActionAsync } from '../../services/socialChatService';
import { isUserOnlineRealtime } from '../../services/realtimeSocialService';

interface PlayModalsProps {
  activeModal: 'ranking' | 'fun_card' | 'tasks' | 'partner_gifts' | 'profile' | null;
  onClose: () => void;
  currentUser?: UserProfile | null;
  playerStats: GamerProgressClient | null;
  selectedProfile: LeaderboardEntryClient | null;
  leaderboard: LeaderboardEntryClient[];
  tasks: DailyTaskItem[];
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
  onSaveAvatar: (preset: AvatarPreset, bio: string, partnerName: string) => Promise<void>;
  onSendGiftToUser: (targetUserId: string, giftId: string) => void;
  onStartChatWithUser?: (userId: string) => void;
  onOpenPublicProfile?: (userId: string) => void;
}

const SPIN_SEGMENTS = [
  { label: '+20 🪙', color: '#f59e0b' },
  { label: '+35 🪙', color: '#10b981' },
  { label: '+50 XP', color: '#38bdf8' },
  { label: '+60 🪙', color: '#ec4899' },
  { label: '+25 🪙', color: '#6366f1' },
  { label: '+85 🪙', color: '#f97316' },
  { label: '+40/+40', color: '#8b5cf6' },
  { label: '120 👑', color: '#eab308' },
];

export const PlayModals: React.FC<PlayModalsProps> = ({
  activeModal,
  onClose,
  currentUser,
  playerStats,
  selectedProfile,
  leaderboard,
  tasks,
  giftsCatalog,
  canDailyCheckIn,
  canDailySpin = false,
  onDailyCheckIn,
  onDailySpin,
  onClaimTask,
  onSaveAvatar,
  onSendGiftToUser,
  onStartChatWithUser,
  onOpenPublicProfile,
}) => {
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
        wins: playerStats?.wins || 0,
        avatarPreset: playerStats?.avatarPreset || DEFAULT_AVATAR,
        bio: playerStats?.bio || 'Playing live on IOIS GAMING INDIA!',
        partnerName: playerStats?.partnerName,
        partnerDays: playerStats?.partnerDays || 1,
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

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[88dvh] overflow-y-auto overflow-x-hidden rounded-3xl border-2 border-amber-400/50 bg-slate-950 keep-dark text-white shadow-[0_25px_75px_rgba(0,0,0,0.85)]">
        {/* Top Close Strip */}
        <div className="sticky top-0 z-20 px-4 py-3 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-black text-white play-keep-white truncate">
              {activeModal === 'ranking' && 'IOIS GAMING INDIA — Top Champions'}
              {activeModal === 'fun_card' && 'IOIS Fun Cards & Growth Badges'}
              {activeModal === 'tasks' && 'Daily Missions & Coin Rewards'}
              {activeModal === 'partner_gifts' && 'Partner Showcase & Gift Vault'}
              {activeModal === 'profile' && `${shownProfile.fullName} — Gamer Card`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d-ruby w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* 1. RANKING MODAL */}
          {activeModal === 'ranking' && (
            <div className="space-y-2.5">
              {leaderboard.map((entry) => (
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
                    <AvatarCharacter
                      preset={entry.avatarPreset}
                      photoUrl={entry.photoUrl}
                      name={entry.fullName}
                      size={40}
                    />
                    <div className="min-w-0">
                      <div className="font-black text-sm text-white truncate">{entry.fullName}</div>
                      <div className="text-[11px] text-amber-300 font-bold truncate">
                        Lv.{entry.level} · {entry.rankTitle}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-black text-emerald-300">{entry.xp} XP</div>
                    <div className="text-[11px] text-amber-300 font-bold">
                      {entry.wins} Wins
                      {entry.userId === playerStats?.userId ? ` · 🪙 ${playerStats?.coins ?? 0}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 2. DAILY TASKS, 7-DAY STREAK & LUCKY SPIN MODAL */}
          {activeModal === 'tasks' && (
            <div className="space-y-3.5">
              <ConfettiBurst active={showConfetti} />

              {/* Daily Check-In + 7-Day Streak Bar */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-white play-keep-white">
                      🔥 {playerStats?.streakDays || 1} Day Streak Check-In Bonus
                    </div>
                    <div className="text-xs text-emerald-100 play-keep-white">
                      रोज़ लॉगिन पर +45 XP और स्ट्रीक बोनस Coins पाएं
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
                        className={`py-1.5 rounded-xl border text-[10px] font-black transition ${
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
                      स्पिन करें और तुरंत 120 Jackpot Coins तक जीतें!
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

              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-black text-white flex items-center gap-2">
                      <span>{t.title}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 tabular-nums">
                        {t.progressLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">{t.description}</p>
                    <div className="text-[11px] text-amber-300 font-bold mt-1">
                      Reward: +{t.rewardCoins} Coins · +{t.rewardXp} XP
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!t.completed || t.claimed}
                    onClick={() => onClaimTask(t.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 ${
                      t.claimed
                        ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                        : t.completed
                        ? 'btn-3d-rainbow text-black cursor-pointer'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {t.claimed ? 'Claimed ✓' : t.completed ? 'Claim Reward' : 'In Progress'}
                  </button>
                </div>
              ))}
            </div>
          )}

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
                    <div className="text-[10px] text-white/80 play-keep-white">Coins</div>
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

          {/* 4. PARTNER & GIFT WALL MODAL */}
          {activeModal === 'partner_gifts' && (
            <div className="space-y-4">
              {/* Sunset Partner Showcase Banner */}
              <div className="relative overflow-hidden rounded-2xl p-4 bg-gradient-to-br from-rose-500 via-amber-500 to-purple-700 text-white shadow-lg">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AvatarCharacter
                      preset={playerStats?.avatarPreset}
                      photoUrl={playerStats?.photoUrl}
                      size={50}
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
                      size={50}
                      preferAvatar
                    />
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/30 text-[11px] font-black play-keep-white">
                      <Heart className="w-3 h-3 text-rose-300 fill-rose-300" />
                      Together {playerStats?.partnerDays || 1} Days
                    </div>
                    <div className="text-xs font-bold mt-1 play-keep-white">
                      {playerStats?.partnerName
                        ? `${playerStats.fullName} & ${playerStats.partnerName}`
                        : 'Partner Slot Open (Profile से जोड़ें)'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Rings & Crowns Posted Collection */}
              <div>
                <h4 className="text-xs font-black text-amber-300 uppercase mb-2 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" /> Rings & Gifts Collection (Click to Launch Gift FX!)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {(Object.entries(giftsCatalog) as Array<[string, PartyGiftMeta]>).map(([gid, g]) => (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => onSendGiftToUser(playerStats?.userId || 'IOIS999VK01', gid)}
                      className="p-3 rounded-2xl bg-gradient-to-b from-indigo-900/70 to-slate-900 border border-indigo-400/40 hover:border-amber-400 transition text-center cursor-pointer active:scale-95"
                    >
                      <div className="text-2xl sm:text-3xl mb-1">{g.icon}</div>
                      <div className="text-[11px] font-black text-white truncate">{g.label}</div>
                      <div className="text-[10px] font-bold text-amber-300">🪙 {g.costCoins}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent Gifts */}
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="text-xs font-black text-slate-200">Recent Gifts Received</div>
                {(!playerStats?.giftsReceived || playerStats.giftsReceived.length === 0) ? (
                  <p className="text-xs text-slate-400">
                    पार्टी रूम में दोस्तों को गिफ्ट भेजें या प्राप्त करें — सभी रिंग्स और रॉकेट यहाँ दिखेंगे!
                  </p>
                ) : (
                  playerStats.giftsReceived.slice(0, 6).map((gr) => (
                    <div key={gr.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/70 last:border-0">
                      <span className="font-bold text-white">
                        {gr.giftIcon} {gr.fromName} sent {gr.giftLabel}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(gr.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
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
                  <button
                    type="button"
                    onClick={() => setEditingAvatar(!editingAvatar)}
                    className="absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-950/75 text-white text-xs font-black flex items-center gap-1 cursor-pointer hover:bg-slate-950"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{editingAvatar ? 'Cancel' : 'Edit Avatar'}</span>
                  </button>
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
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-lg font-black text-white">{shownProfile.fullName}</div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white font-black text-[11px]">
                          Lv.{shownProfile.level}
                        </span>
                        <span className="text-xs text-amber-300 font-bold">{shownProfile.rankTitle}</span>
                      </div>
                    </div>
                    <div className="text-right text-xs text-slate-400">
                      <div>ID: {shownProfile.userId}</div>
                      <div className="text-emerald-300 font-bold">🇮🇳 India · IOIS Gaming</div>
                    </div>
                  </div>

                  {/* Rich Gamer Achievement Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-[10px] font-black text-slate-950 shadow-sm">
                      ⚡ Shining King
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 text-[10px] font-black text-white shadow-sm">
                      💎 Popular Idol
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-[10px] font-black text-white shadow-sm">
                      👁️ All Eyes On
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                    <div className="text-[11px] font-bold text-slate-400">Signature</div>
                    <div className="text-xs sm:text-sm text-white mt-0.5">
                      {shownProfile.bio || 'Ready to play, sing & vibe on IOIS GAMING INDIA!'}
                    </div>
                  </div>

                  <div className={`grid ${isOwnProfile ? 'grid-cols-3' : 'grid-cols-2'} gap-2 text-center`}>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-[11px] text-slate-400">XP</div>
                      <div className="text-sm font-black text-emerald-300 tabular-nums">{shownProfile.xp}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Wins</div>
                      <div className="text-sm font-black text-amber-300 tabular-nums">{shownProfile.wins}</div>
                    </div>
                    {isOwnProfile && (
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-[11px] text-slate-400">Coins</div>
                        <div className="text-sm font-black text-yellow-300 tabular-nums">🪙 {playerStats?.coins ?? 0}</div>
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
                                const data = await res.json();
                                if (data?.success && Array.isArray(data.moments)) {
                                  setProfileMoments(data.moments);
                                  setMomentCaption('');
                                  setMomentImgUrl('');
                                  setShowMomentForm(false);
                                  soundFx.pop();
                                }
                              } finally {
                                setMomentBusy(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs cursor-pointer"
                          >
                            {momentBusy ? '...' : 'Post'}
                          </button>
                        </div>
                      </div>
                    )}

                    {profileMoments.length === 0 ? (
                      <div className="text-[11px] text-slate-400">
                        {isOwnProfile
                          ? 'अपना पहला गेमिंग मोमेंट फोटो या पोस्ट अभी जोड़ें!'
                          : 'इस खिलाड़ी के अभी कोई Moments पोस्ट नहीं हैं।'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {profileMoments.slice(0, 4).map((m) => (
                          <div
                            key={m.id}
                            className="aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-indigo-900 to-slate-800 border border-slate-700 relative flex items-center justify-center p-1.5 text-center"
                            title={m.caption}
                          >
                            {m.imageUrl ? (
                              <img src={m.imageUrl} alt={m.caption} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-bold text-slate-100 line-clamp-3 leading-tight">
                                {m.caption}
                              </span>
                            )}
                          </div>
                        ))}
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
                    {!isOwnProfile && currentUser && !shownProfile.userId.startsWith('BOT_') && (() => {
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
                      const isOnlineNow = shownProfile.online || isUserOnlineRealtime(shownProfile.userId);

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
                            <span className={`w-2 h-2 rounded-full ${isOnlineNow ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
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
