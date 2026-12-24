import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  Crown,
  HelpCircle,
  Lock,
  Medal,
  Pin,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  BADGES_CATALOG,
  BADGE_RARITY_POINTS,
  CHARM_LEVEL_TIERS,
  TITLES_CATALOG,
} from '../../data/ioisEcosystemCatalog';
import { equipTitleApi, GuardRankingEntry, protectGuardApi } from '../../services/ecosystemClient';
import { getCurrentUser, updateUserProfileAsync } from '../../services/userService';
import { GamerProgressClient, LeaderboardEntryClient } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import { soundFx } from '../../utils/soundFx';
import { emitLiveToast } from '../../utils/celebrationBus';

interface TitlesAndBadgesModalProps {
  open: boolean;
  onClose: () => void;
  initialView?: 'titles' | 'badges' | 'badge_ranking' | 'charm' | 'guards';
  userId: string;
  playerStats: GamerProgressClient | null;
  leaderboard: LeaderboardEntryClient[];
  badgeRankings: Array<{
    userId: string;
    fullName: string;
    photoUrl?: string;
    level: number;
    badgePoints: number;
    vipLevel?: number;
    rank: number;
  }>;
  guardRankings: GuardRankingEntry[];
  onStatsUpdated: (next: GamerProgressClient) => void;
  onGuardRankingsUpdated: (next: GuardRankingEntry[]) => void;
}

type GalleryView = 'titles' | 'badges' | 'badge_ranking' | 'charm' | 'guards';

const TABS: Array<{ id: GalleryView; label: string; icon: React.ReactNode }> = [
  { id: 'titles', label: 'Titles', icon: <Crown className="w-3.5 h-3.5" /> },
  { id: 'badges', label: 'Badges', icon: <Medal className="w-3.5 h-3.5" /> },
  { id: 'badge_ranking', label: 'Rank', icon: <Trophy className="w-3.5 h-3.5" /> },
  { id: 'charm', label: 'Charm', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'guards', label: 'Guards', icon: <Shield className="w-3.5 h-3.5" /> },
];

const readLocalTitle = (userId?: string): string => {
  if (!userId || typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(`iois_user_title_${userId.toUpperCase()}`) || '';
  } catch {
    return '';
  }
};

const readLocalBadge = (userId?: string): string => {
  if (!userId || typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(`iois_user_badge_${userId.toUpperCase()}`) || '';
  } catch {
    return '';
  }
};

const PASTEL_RARITY_STYLE: Record<string, string> = {
  A: 'bg-slate-100 text-slate-600 border-slate-200',
  'A+': 'bg-sky-50 text-sky-700 border-sky-200',
  S: 'bg-amber-50 text-amber-700 border-amber-200',
  'S+': 'bg-orange-50 text-orange-700 border-orange-200',
  SS: 'bg-violet-50 text-violet-700 border-violet-200',
  SSS: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const TitlesAndBadgesModal: React.FC<TitlesAndBadgesModalProps> = ({
  open,
  onClose,
  initialView = 'titles',
  userId,
  playerStats,
  leaderboard,
  badgeRankings,
  guardRankings,
  onStatsUpdated,
  onGuardRankingsUpdated,
}) => {
  const [view, setView] = useState<GalleryView>(initialView);
  const [titleFilter, setTitleFilter] = useState<'all' | 'acquired'>('all');
  const [titleCat, setTitleCat] = useState<'all' | 'event' | 'customization' | 'voice_room'>('all');
  const [showRules, setShowRules] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [localTitle, setLocalTitle] = useState<string>(() => readLocalTitle(userId));
  const [localBadgeId, setLocalBadgeId] = useState<string>(() => readLocalBadge(userId));

  useEffect(() => {
    if (open) {
      setView(initialView);
      setNotice(null);
      setLocalTitle(readLocalTitle(userId));
      setLocalBadgeId(readLocalBadge(userId));
    }
  }, [open, initialView, userId]);

  const ownedTitles = useMemo(
    () => new Set(playerStats?.ownedTitles || []),
    [playerStats?.ownedTitles]
  );
  const ownedBadges = useMemo(() => new Set(playerStats?.badges || []), [playerStats?.badges]);

  const filteredTitles = useMemo(() => {
    return TITLES_CATALOG.filter((t) => {
      if (titleFilter === 'acquired' && !ownedTitles.has(t.id)) return false;
      if (titleCat !== 'all' && t.category !== titleCat) return false;
      return true;
    });
  }, [titleFilter, titleCat, ownedTitles]);

  const currentUser = useMemo(() => (open ? getCurrentUser() : null), [open, localTitle, localBadgeId]);
  const userPhoto = currentUser?.photoUrl || playerStats?.photoUrl || null;
  const userName = currentUser?.fullName || playerStats?.fullName || 'IOIS Player';
  const equippedTitleLabel = localTitle || playerStats?.activeTitle || currentUser?.activeTitle || '';
  const activeTitleMeta = useMemo(
    () => TITLES_CATALOG.find((t) => t.label === equippedTitleLabel) || null,
    [equippedTitleLabel]
  );
  const featuredBadgeMeta = useMemo(
    () => BADGES_CATALOG.find((b) => b.id === localBadgeId) || null,
    [localBadgeId]
  );

  if (!open) return null;

  const userCharms = playerStats?.charms || 0;
  const coinsBalance = playerStats?.coins ?? 0;

  const syncGlobalTitle = async (label: string) => {
    const upper = userId.toUpperCase();
    try {
      if (label) window.localStorage.setItem(`iois_user_title_${upper}`, label);
      else window.localStorage.removeItem(`iois_user_title_${upper}`);
    } catch {
      // ignore
    }
    setLocalTitle(label);
    const u = getCurrentUser();
    if (u) {
      try {
        await updateUserProfileAsync({ ...u, activeTitle: label });
      } catch {
        // non-fatal
      }
    }
    window.dispatchEvent(new Event('iois_user_frame_updated'));
  };

  const handleEquipTitle = async (titleId: string, label: string) => {
    if (!userId || busyId) return;
    setBusyId(titleId);
    setNotice(null);
    const isActive = equippedTitleLabel === label;
    const nextId = isActive ? '' : titleId;
    const nextLabel = isActive ? '' : label;
    try {
      const res = await equipTitleApi(userId, nextId);
      if (res.success && res.progress) {
        soundFx.click();
        await syncGlobalTitle(nextLabel);
        onStatsUpdated(res.progress);
        const msg = isActive
          ? `Title "${label}" removed.`
          : `"${label}" is now live on your Profile & Voice Room!`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({
          kind: isActive ? 'info' : 'moment',
          title: isActive ? 'Title Removed' : 'Title Equipped Live',
          message: msg,
        });
      } else {
        setNotice({ text: res.error || 'Could not update title.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeaturedBadge = (badgeId: string, name: string) => {
    const upper = userId.toUpperCase();
    const isPinned = localBadgeId === badgeId;
    const next = isPinned ? '' : badgeId;
    try {
      if (next) window.localStorage.setItem(`iois_user_badge_${upper}`, next);
      else window.localStorage.removeItem(`iois_user_badge_${upper}`);
    } catch {
      // ignore
    }
    setLocalBadgeId(next);
    window.dispatchEvent(new Event('iois_user_frame_updated'));
    soundFx.click();
    const msg = isPinned
      ? `Badge "${name}" unpinned.`
      : `"${name}" pinned live to your Profile & Voice Room!`;
    setNotice({ text: msg, ok: true });
    emitLiveToast({
      kind: isPinned ? 'info' : 'moment',
      title: isPinned ? 'Badge Unpinned' : 'Badge Pinned Live',
      message: msg,
    });
  };

  const handleProtectUser = async (targetUid: string) => {
    if (!userId || busyId) return;
    if (coinsBalance < 100) {
      setNotice({ text: `Not enough Gold! Need ${100 - coinsBalance} more Gold.`, ok: false });
      return;
    }
    setBusyId(targetUid);
    setNotice(null);
    try {
      const res = await protectGuardApi(userId, targetUid, 100);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.guardRankings) onGuardRankingsUpdated(res.guardRankings);
        const leftCoins = Number(res.progress.coins ?? 0).toLocaleString();
        const msg = `${res.message || 'Guard protection activated (100 Gold)!'} · Left: ${leftCoins} Gold`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({ kind: 'gift', title: 'Guard Active', message: msg });
      } else {
        setNotice({ text: res.error || 'Could not protect player.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl h-[92vh] sm:h-[88vh] flex flex-col bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden text-slate-900 border border-slate-100">
        {/* Clean White Header */}
        <div className="px-4 py-3 bg-white flex items-center justify-between border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-800 transition cursor-pointer"
            aria-label="Close Titles and Badges"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-extrabold text-slate-900 tracking-tight">
              Titles &amp; Badges
            </h2>
            <span className="px-2 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-black tabular-nums">
              {playerStats?.badgePoints || 0} pts
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              showRules
                ? 'bg-sky-50 text-sky-600'
                : 'hover:bg-slate-100 text-slate-500'
            }`}
            title="Rules & Points Guide"
            aria-label="Rules"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Underline Tabs */}
        <div className="px-3 bg-white border-b border-slate-100 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {TABS.map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundFx.click();
                  setView(tab.id);
                }}
                className={`relative px-3 py-2.5 text-[12.5px] whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  active
                    ? 'font-extrabold text-sky-500'
                    : 'font-semibold text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-sky-500" />
                )}
              </button>
            );
          })}
        </div>

        {/* Rules Banner */}
        {showRules && (
          <div className="mx-4 mt-2.5 p-3 rounded-2xl bg-sky-50 border border-sky-200/80 text-[11px] text-slate-600 space-y-1 shrink-0">
            <div className="font-extrabold text-sky-800">Points &amp; Live Sync Guide</div>
            <p>
              Rarity Points: <strong>A (50)</strong> · <strong>A+ (100)</strong> ·{' '}
              <strong>S (300)</strong> · <strong>S+ (500)</strong> · <strong>SS (1250)</strong> ·{' '}
              <strong>SSS (2000)</strong>.
            </p>
            <p>
              Equipped Titles and pinned Badges show live on your Profile &amp; Voice Room seat. Guard uses strict Gold with no extra free EXP.
            </p>
          </div>
        )}

        {/* Notice Toast */}
        {notice && (
          <div
            className={`mx-4 mt-2.5 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between shrink-0 border ${
              notice.ok
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-600 border-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="ml-2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main Scroll Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4 bg-white">
          {/* Live Profile & Room Sync Preview Card (on Titles & Badges) */}
          {(view === 'titles' || view === 'badges') && (
            <div className="rounded-3xl bg-gradient-to-r from-sky-50 via-indigo-50/70 to-rose-50 border border-sky-100 p-3.5 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-white shadow-xs bg-gradient-to-br from-sky-200 to-indigo-200 shrink-0 flex items-center justify-center">
                {userPhoto ? (
                  <img src={userPhoto} alt={userName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-black text-slate-700">
                    {userName.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-extrabold text-slate-900 truncate">
                    {userName}
                  </span>
                  {featuredBadgeMeta && (
                    <span
                      title={featuredBadgeMeta.name}
                      className="px-1.5 py-0.5 rounded-md bg-white border border-amber-200 text-[10px] font-bold text-amber-700 inline-flex items-center gap-0.5 shadow-xs"
                    >
                      <span>{featuredBadgeMeta.icon}</span>
                      <span className="hidden sm:inline">{featuredBadgeMeta.name}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeTitleMeta ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r ${activeTitleMeta.gradient} text-white text-[10px] font-black shadow-xs`}
                    >
                      <span>{activeTitleMeta.icon}</span>
                      <span>{activeTitleMeta.label}</span>
                    </span>
                  ) : equippedTitleLabel ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-500 text-white text-[10px] font-bold">
                      <Sparkles className="w-2.5 h-2.5" />
                      {equippedTitleLabel}
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400">
                      No title equipped — tap a title below
                    </span>
                  )}
                  <span className="text-[9.5px] font-bold text-sky-600">· Live on Profile &amp; Room</span>
                </div>
              </div>
            </div>
          )}

          {/* TITLES TAB */}
          {view === 'titles' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(['all', 'acquired'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setTitleFilter(f);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        titleFilter === f
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f === 'all' ? 'All Titles' : `Unlocked (${ownedTitles.size})`}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'event', label: 'Event' },
                    { id: 'customization', label: 'Custom' },
                    { id: 'voice_room', label: 'Room' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setTitleCat(c.id as typeof titleCat)}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                        titleCat === c.id
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTitles.length === 0 ? (
                <div className="py-12 text-center rounded-3xl bg-slate-50 border border-dashed border-slate-200">
                  <Award className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-500">
                    No titles unlocked in this filter yet.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredTitles.map((t) => {
                    const unlocked = ownedTitles.has(t.id);
                    const equipped = equippedTitleLabel === t.label;
                    return (
                      <div
                        key={t.id}
                        className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 transition ${
                          equipped
                            ? 'bg-sky-50/70 border-sky-300 ring-1 ring-sky-200'
                            : unlocked
                            ? 'bg-white border-slate-200/80 shadow-xs'
                            : 'bg-slate-50/80 border-slate-100'
                        }`}
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r ${t.gradient} text-white text-[11px] font-black shadow-xs ${
                              !unlocked ? 'opacity-65' : ''
                            }`}
                          >
                            <span>{t.icon}</span>
                            <span className="truncate">{t.label}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-snug">
                            {t.requirement}
                          </p>
                          <div className="text-[9.5px] font-semibold text-slate-400 tabular-nums">
                            {t.awardedCount.toLocaleString()} players awarded
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!unlocked || busyId === t.id}
                          onClick={() => void handleEquipTitle(t.id, t.label)}
                          className={`px-3 py-2 rounded-xl text-[11px] font-extrabold shrink-0 transition cursor-pointer ${
                            !unlocked
                              ? 'bg-slate-200/70 text-slate-400 cursor-not-allowed inline-flex items-center gap-1'
                              : equipped
                              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              : 'bg-sky-500 text-white hover:bg-sky-600 shadow-xs'
                          }`}
                        >
                          {!unlocked ? (
                            <>
                              <Lock className="w-3 h-3" /> Locked
                            </>
                          ) : equipped ? (
                            'Equipped'
                          ) : (
                            'Use Live'
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* BADGES TAB (Crisp 3-Column Pastel Grid) */}
          {view === 'badges' && (
            <div className="grid grid-cols-3 gap-2.5">
              {BADGES_CATALOG.map((b) => {
                const has = ownedBadges.has(b.id);
                const pinned = localBadgeId === b.id;
                const rarityCls = PASTEL_RARITY_STYLE[b.rarity] || PASTEL_RARITY_STYLE.A;
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!has}
                    onClick={() => has && handleToggleFeaturedBadge(b.id, b.name)}
                    className={`relative rounded-2xl p-2.5 border flex flex-col items-center text-center gap-1.5 transition ${
                      pinned
                        ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-200 cursor-pointer'
                        : has
                        ? 'bg-white border-slate-200/80 shadow-xs hover:border-sky-300 cursor-pointer'
                        : 'bg-slate-50 border-slate-100 opacity-70 cursor-not-allowed'
                    }`}
                  >
                    {pinned && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center">
                        <Pin className="w-2.5 h-2.5" />
                      </span>
                    )}
                    {has && !pinned && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}

                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${b.gradient} flex items-center justify-center text-2xl shadow-sm ${
                        !has ? 'grayscale opacity-60' : ''
                      }`}
                    >
                      <span>{b.icon}</span>
                    </div>

                    <span className={`px-1.5 py-[1px] rounded-md border text-[8.5px] font-black tabular-nums ${rarityCls}`}>
                      {b.rarity} · {b.points || BADGE_RARITY_POINTS[b.rarity]}
                    </span>

                    <div className="text-[10.5px] font-extrabold text-slate-800 leading-tight line-clamp-2">
                      {b.name}
                    </div>

                    <div className="text-[9px] text-slate-400 leading-tight line-clamp-2">
                      {pinned ? 'Pinned Live' : has ? 'Tap to Pin' : b.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* BADGE RANKING TAB */}
          {view === 'badge_ranking' && (
            <div className="space-y-2">
              {badgeRankings.slice(0, 20).map((entry, idx) => (
                <div
                  key={entry.userId}
                  className="rounded-2xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-[11px] font-black shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-900'
                          : idx === 2
                          ? 'bg-orange-300 text-slate-950'
                          : 'bg-white border border-slate-200 text-slate-500'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <LiveAnimatedAvatar
                      src={entry.photoUrl}
                      alt={entry.fullName}
                      seed={entry.userId || entry.fullName}
                      size={40}
                      isLive
                      level={entry.level}
                      rank={idx + 1}
                      showLiveDot
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-800 truncate">
                        {entry.fullName}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        Lv.{entry.level}
                      </div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="text-xs font-black text-violet-600">
                      {entry.badgePoints.toLocaleString()} pts
                    </div>
                    <div className="text-[9.5px] text-slate-400">Badge Score</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CHARM LEVELS TAB */}
          {view === 'charm' && (
            <div className="space-y-3.5">
              <div className="rounded-3xl bg-gradient-to-r from-rose-50 via-pink-50 to-fuchsia-50 border border-pink-200/80 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-pink-600">Current Charm Score</div>
                  <div className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">
                    {userCharms.toLocaleString()} pts
                  </div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-white border border-pink-200 flex items-center justify-center text-2xl shadow-xs">
                  ✨
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CHARM_LEVEL_TIERS.map((tier) => {
                  const unlocked = userCharms >= tier.minCharms;
                  const pct = Math.min(100, Math.round((userCharms / tier.minCharms) * 100));
                  return (
                    <div
                      key={tier.level}
                      className={`rounded-2xl p-3.5 border space-y-2 ${
                        unlocked
                          ? 'bg-pink-50/60 border-pink-200'
                          : 'bg-white border-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-800">
                          {tier.icon} Charm Lv.{tier.level} · {tier.label}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold tabular-nums ${
                            unlocked ? 'text-emerald-600' : 'text-pink-500'
                          }`}
                        >
                          {unlocked ? 'Unlocked' : `${tier.minCharms.toLocaleString()}+`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-pink-400 to-fuchsia-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* GUARDS TAB */}
          {view === 'guards' && (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-indigo-50 border border-indigo-200/70 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-black text-indigo-900">
                    Guard Protection Board
                  </div>
                  <p className="text-[11px] text-indigo-700/80 mt-0.5">
                    Protect a player for 100 Gold (strict Gold cost, 0 extra free EXP).
                  </p>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-amber-200 text-xs font-black text-amber-600 tabular-nums shrink-0">
                  <IoisCoin3D variant="gold" size={14} />
                  {coinsBalance.toLocaleString()}
                </div>
              </div>

              <div className="space-y-2">
                {guardRankings.map((g, idx) => (
                  <div
                    key={`${g.targetUserId}_${g.guardUserId}_${idx}`}
                    className="rounded-2xl bg-white border border-slate-200/70 px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 text-[10.5px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          {g.guardName}{' '}
                          <span className="text-slate-400 font-normal">guards</span>{' '}
                          <span className="text-amber-600">{g.targetName}</span>
                        </div>
                        <div className="text-[10px] font-semibold text-slate-400 tabular-nums">
                          {g.guardCoins.toLocaleString()} Gold value
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === g.targetUserId || coinsBalance < 100}
                      onClick={() => void handleProtectUser(g.targetUserId)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:opacity-45 text-white text-[10.5px] font-extrabold transition cursor-pointer shrink-0"
                    >
                      100 Gold
                    </button>
                  </div>
                ))}
              </div>

              {leaderboard.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-500">Quick Protect</div>
                  <div className="flex flex-wrap gap-1.5">
                    {leaderboard
                      .filter((p) => p.userId.toUpperCase() !== userId.toUpperCase())
                      .slice(0, 6)
                      .map((p) => (
                        <button
                          key={p.userId}
                          type="button"
                          disabled={busyId === p.userId || coinsBalance < 100}
                          onClick={() => void handleProtectUser(p.userId)}
                          className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-45 border border-slate-200/70 text-[11px] font-bold text-slate-700 transition cursor-pointer"
                        >
                          {p.fullName}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <p className="pt-1 pb-3 text-center text-[10px] text-slate-400">
            Equipped Titles &amp; pinned Badges sync live across Profile, Edit Profile &amp; Voice Room.
          </p>
        </div>
      </div>
    </div>
  );
};
