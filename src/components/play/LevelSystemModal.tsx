import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ChevronRight,
  ClipboardList,
  Gamepad2,
  Gift,
  Heart,
  Trophy,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { GamerProgressClient } from '../../types/playHub';
import { DEFAULT_AVATAR_SVG } from '../../utils/defaultAvatar';

export interface LevelSystemModalProps {
  isOpen: boolean;
  initialTab?: 'charm' | 'active';
  user: UserProfile;
  gamerStats?: Partial<GamerProgressClient> | null;
  onClose: () => void;
  onGoToTasks?: () => void;
  onGoToGames?: () => void;
  onGoToGifts?: () => void;
}

const CHARM_TIERS = [
  { lv: 1, goal: 0, title: 'Newcomer' },
  { lv: 2, goal: 100, title: 'Rising Star' },
  { lv: 3, goal: 500, title: 'Popular' },
  { lv: 4, goal: 1000, title: 'Spotlight' },
  { lv: 5, goal: 2500, title: 'Idol' },
  { lv: 6, goal: 5000, title: 'Legend' },
];

const ACTIVE_LEVEL_TABLE = Array.from({ length: 10 }, (_, idx) => {
  const lv = idx + 1;
  const reqXp = lv <= 1 ? 0 : Math.round(50 * lv * (lv - 1));
  return { lv, reqXp };
});

function resolveCharmLevel(charms: number): {
  level: number;
  start: number;
  next: number;
  title: string;
} {
  let current = CHARM_TIERS[0];
  let nextTier = CHARM_TIERS[1];
  for (let i = 0; i < CHARM_TIERS.length; i++) {
    if (charms >= CHARM_TIERS[i].goal) {
      current = CHARM_TIERS[i];
      nextTier = CHARM_TIERS[i + 1] || {
        lv: current.lv + 1,
        goal: Math.ceil((charms + 1) / 5000) * 5000,
        title: 'Superstar',
      };
    }
  }
  return {
    level: current.lv,
    start: current.goal,
    next: nextTier.goal,
    title: current.title,
  };
}

export const LevelSystemModal: React.FC<LevelSystemModalProps> = ({
  isOpen,
  initialTab = 'active',
  user,
  gamerStats,
  onClose,
  onGoToTasks,
  onGoToGames,
  onGoToGifts,
}) => {
  const [tab, setTab] = useState<'charm' | 'active'>(initialTab);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setShowResults(false);
  }, [isOpen, initialTab]);

  if (!isOpen || typeof document === 'undefined') return null;

  const level = Math.max(1, Number(gamerStats?.level ?? user.gamerStats?.level ?? 1));
  const xp = Math.max(0, Number(gamerStats?.xp ?? user.gamerStats?.xp ?? 0));
  const wins = Math.max(0, Number(gamerStats?.wins ?? user.gamerStats?.wins ?? 0));
  const gamesPlayed = Math.max(
    0,
    Number(gamerStats?.gamesPlayed ?? user.gamerStats?.gamesPlayed ?? 0)
  );
  const charms = Math.max(0, Number(gamerStats?.charms ?? user.gamerStats?.charms ?? 0));
  const voiceMinutes = Math.max(
    0,
    Number(gamerStats?.voiceMinutes ?? user.gamerStats?.voiceMinutes ?? 0)
  );
  const streakDays = Math.max(0, Number(gamerStats?.streakDays ?? user.gamerStats?.streakDays ?? 0));
  const winRate = gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * 100) : 0;

  // Active level math matching GamerShowcaseProfile
  const currentLvlXpStart = level <= 1 ? 0 : Math.round(50 * level * (level - 1));
  const nextLvlXpTarget = Math.round(50 * (level + 1) * level);
  const xpInLevel = Math.max(0, xp - currentLvlXpStart);
  const xpNeededInLevel = Math.max(60, nextLvlXpTarget - currentLvlXpStart);
  const remainingExp = Math.max(0, xpNeededInLevel - xpInLevel);
  const activePct = Math.min(100, Math.round((xpInLevel / xpNeededInLevel) * 100));

  // Charm level math
  const charmInfo = resolveCharmLevel(charms);
  const charmInTier = Math.max(0, charms - charmInfo.start);
  const charmTierSpan = Math.max(100, charmInfo.next - charmInfo.start);
  const remainingCharm = Math.max(0, charmInfo.next - charms);
  const charmPct = Math.min(100, Math.round((charmInTier / charmTierSpan) * 100));

  const avatarSrc = user.photoUrl?.trim() || DEFAULT_AVATAR_SVG;
  const isActive = tab === 'active';

  const handleOpenTasks = () => {
    if (onGoToTasks) {
      onClose();
      onGoToTasks();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('iois:open_tasks_hub'));
      onClose();
    }
  };

  const handleOpenGames = () => {
    if (onGoToGames) {
      onClose();
      onGoToGames();
    } else {
      onClose();
    }
  };

  const handleOpenGifts = () => {
    if (onGoToGifts) {
      onClose();
      onGoToGifts();
    } else {
      onClose();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1320] bg-black/70 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Level System & Rules"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[404px] h-[100dvh] sm:h-[88dvh] sm:max-h-[760px] sm:rounded-[28px] bg-white text-slate-900 shadow-2xl overflow-hidden flex flex-col">
        {/* Scrollable whole page matching uploaded screenshot */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar bg-white">
          {/* 1. Vibrant Sunset Orange (Active) / Rose Pink (Charm) Header */}
          <div
            className="relative px-4 pt-3.5 pb-16 overflow-hidden transition-all duration-300"
            style={{
              background: isActive
                ? 'linear-gradient(135deg, #ff6c3f 0%, #ff8552 48%, #ffa76b 100%)'
                : 'linear-gradient(135deg, #f1527d 0%, #ff7398 50%, #ffaac0 100%)',
            }}
          >
            {/* Subtle diagonal decorative light sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 right-[-18%] w-64 h-64 rotate-12 bg-white/12 rounded-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-[-10%] w-48 h-24 -rotate-6 bg-white/8 rounded-full blur-xl"
            />

            {/* Top bar: Back arrow + Centered Tabs */}
            <div className="relative z-10 flex items-center">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back"
                className="w-9 h-9 -ml-1.5 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition active:scale-95 shrink-0"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
              </button>

              <div className="flex-1 flex items-center justify-center gap-7 pr-7">
                <button
                  type="button"
                  onClick={() => {
                    setTab('charm');
                    setShowResults(false);
                  }}
                  className={`relative pb-1.5 text-[15px] cursor-pointer transition ${
                    !isActive
                      ? 'text-white font-semibold'
                      : 'text-white/75 font-normal hover:text-white'
                  }`}
                >
                  Charm Levels
                  {!isActive && (
                    <span className="absolute left-1/2 -translate-x-1/2 bottom-0 w-4 h-[2.5px] rounded-full bg-white" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTab('active');
                    setShowResults(false);
                  }}
                  className={`relative pb-1.5 text-[15px] cursor-pointer transition ${
                    isActive
                      ? 'text-white font-semibold'
                      : 'text-white/75 font-normal hover:text-white'
                  }`}
                >
                  Active Levels
                  {isActive && (
                    <span className="absolute left-1/2 -translate-x-1/2 bottom-0 w-4 h-[2.5px] rounded-full bg-white" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 2. Floating White Profile Progress Card + Soft Peach Ribbon */}
          <div className="px-4 -mt-12 relative z-10">
            <div className="bg-white rounded-2xl px-4 py-4 shadow-[0_10px_28px_rgba(249,115,22,0.12)] border border-slate-100/80 flex items-center gap-3.5">
              <div className="w-[58px] h-[58px] rounded-full overflow-hidden bg-[#9edcff] border-2 border-white shadow-sm shrink-0">
                <img
                  src={avatarSrc}
                  alt={user.fullName}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR_SVG;
                  }}
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-[15.5px] font-semibold text-slate-800 truncate">
                  {user.fullName}
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`px-1.5 py-[2px] rounded-[4px] text-white text-[9.5px] font-black italic leading-none shrink-0 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#ff6a3d] to-[#ff8248]'
                        : 'bg-gradient-to-r from-[#f1527d] to-[#ff7ba0]'
                    }`}
                  >
                    {isActive ? `LV ${level}` : `CL ${charmInfo.level}`}
                  </span>

                  <div className="flex-1 h-[5px] rounded-full bg-slate-200/85 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isActive
                          ? 'bg-gradient-to-r from-[#ff7043] to-[#ffa15c]'
                          : 'bg-gradient-to-r from-[#f1527d] to-[#ff8fb0]'
                      }`}
                      style={{ width: `${isActive ? activePct : charmPct}%` }}
                    />
                  </div>

                  <span className="text-[10.5px] text-slate-400 font-medium tabular-nums shrink-0">
                    {isActive
                      ? `${xpInLevel}/${xpNeededInLevel}`
                      : `${charmInTier}/${charmTierSpan}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Soft Peach / Rose Ribbon Directly Below Card */}
            <div
              className={`mx-2.5 -mt-1 pt-2.5 pb-1.5 px-3 rounded-b-xl text-center text-[11.5px] font-medium flex items-center justify-center gap-1.5 ${
                isActive ? 'bg-[#ffe9d6] text-[#9b6a4a]' : 'bg-[#ffe4ec] text-[#9b4f69]'
              }`}
            >
              {isActive ? (
                <>
                  <span>Need</span>
                  <span className="text-[#ff6a3d] font-bold tabular-nums">{remainingExp}</span>
                  <span>EXP to Upgrade to</span>
                  <span className="px-1.5 py-[1px] rounded-[4px] bg-[#ff6a3d] text-white text-[9px] font-black italic leading-tight">
                    LV {level + 1}
                  </span>
                </>
              ) : (
                <>
                  <span>Need</span>
                  <span className="text-[#f1527d] font-bold tabular-nums">{remainingCharm}</span>
                  <span>Charm to Upgrade to</span>
                  <span className="px-1.5 py-[1px] rounded-[4px] bg-[#f1527d] text-white text-[9px] font-black italic leading-tight">
                    CL {charmInfo.level + 1}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* 3. Main Pure-White Content Sections */}
          <div className="px-5 pt-6 pb-8 space-y-7">
            {isActive ? (
              <>
                {/* Active Levels Intro */}
                <section className="space-y-2">
                  <h4 className="text-[16px] font-semibold text-slate-900">Active Levels</h4>
                  <p className="text-[12.5px] text-slate-400 leading-relaxed">
                    Active Levels signify activeness in IOIS. You can get EXP by completing tasks,
                    play games (Who is the Spy, Draw &amp; Guess, Werewolf, KBC) and other ways to
                    increase your levels.
                  </p>
                </section>

                {/* How to Level Up */}
                <section className="space-y-4">
                  <h4 className="text-[16px] font-semibold text-slate-900">How to Level Up</h4>

                  {/* Row 1: Complete Tasks */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#fff1e6] flex items-center justify-center shrink-0">
                        <ClipboardList className="w-5 h-5 text-[#ff6f3d]" strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-slate-900">
                          Complete Tasks
                        </div>
                        <div className="text-[11.5px] text-slate-400 leading-snug">
                          Complete Everyday Task and Growth Task
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenTasks}
                      className="px-5 py-1.5 rounded-full bg-gradient-to-r from-[#ff7a45] to-[#ff6338] hover:brightness-105 text-white text-[13px] font-medium shadow-sm cursor-pointer shrink-0 transition active:scale-95"
                    >
                      Go
                    </button>
                  </div>

                  {/* Row 2: Play Board Games */}
                  <button
                    type="button"
                    onClick={handleOpenGames}
                    className="w-full flex items-center gap-3 text-left rounded-xl hover:bg-orange-50/40 -mx-1 px-1 py-1 cursor-pointer transition"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#fff1e6] flex items-center justify-center shrink-0">
                      <Gamepad2 className="w-5 h-5 text-[#ff6f3d]" strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-slate-900">Play Board Games</div>
                      <div className="text-[11.5px] text-slate-400 leading-snug">
                        Play Draw &amp; Guess, Werewolf, Who is the Spy, KBC
                      </div>
                    </div>
                  </button>
                </section>

                {/* Game Levels */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[16px] font-semibold text-slate-900">Game Levels</h4>
                    <button
                      type="button"
                      onClick={() => setShowResults((v) => !v)}
                      className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-[#ff7340] hover:text-[#e65c2e] cursor-pointer"
                    >
                      <span>{showResults ? 'Hide Results' : 'Check Results'}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          showResults ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <p className="text-[12.5px] text-slate-400 leading-relaxed">
                    Space Werewolf and other games have specific levels and you can become a Top
                    Player in a game that you like! Check details in Games or Results.
                  </p>

                  {showResults && (
                    <div className="pt-2 space-y-3">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="py-2.5 px-1.5 rounded-xl bg-orange-50 border border-orange-100">
                          <div className="text-[10px] font-semibold text-orange-700">Wins</div>
                          <div className="text-[15px] font-bold text-slate-900 tabular-nums mt-0.5">
                            {wins}
                          </div>
                        </div>
                        <div className="py-2.5 px-1.5 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="text-[10px] font-semibold text-slate-500">Played</div>
                          <div className="text-[15px] font-bold text-slate-900 tabular-nums mt-0.5">
                            {gamesPlayed}
                          </div>
                        </div>
                        <div className="py-2.5 px-1.5 rounded-xl bg-emerald-50 border border-emerald-100">
                          <div className="text-[10px] font-semibold text-emerald-700">Win Rate</div>
                          <div className="text-[15px] font-bold text-emerald-600 tabular-nums mt-0.5">
                            {winRate}%
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-100 overflow-hidden">
                        <div className="px-3 py-2 bg-[#fff6ef] text-[11px] font-semibold text-[#9b6a4a] flex items-center justify-between">
                          <span>Active Level Rules</span>
                          <span>Total EXP Required</span>
                        </div>
                        <div className="divide-y divide-slate-100 max-h-44 overflow-y-auto">
                          {ACTIVE_LEVEL_TABLE.map((row) => {
                            const reached = level >= row.lv;
                            return (
                              <div
                                key={row.lv}
                                className={`px-3 py-2 flex items-center justify-between text-[12px] ${
                                  level === row.lv ? 'bg-orange-50/70' : 'bg-white'
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className={`px-1.5 py-[1px] rounded-[4px] text-[9.5px] font-black italic ${
                                      reached
                                        ? 'bg-[#ff6a3d] text-white'
                                        : 'bg-slate-200 text-slate-500'
                                    }`}
                                  >
                                    LV {row.lv}
                                  </span>
                                  {level === row.lv && (
                                    <span className="text-[10px] font-bold text-[#ff6a3d]">
                                      Current
                                    </span>
                                  )}
                                </span>
                                <span className="font-semibold text-slate-700 tabular-nums">
                                  {row.reqXp.toLocaleString()} EXP
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-400 flex items-center justify-between px-1">
                        <span>Voice Time: {voiceMinutes}m</span>
                        <span>Login Streak: {streakDays}d</span>
                      </div>
                    </div>
                  )}
                </section>
              </>
            ) : (
              <>
                {/* Charm Levels Intro */}
                <section className="space-y-2">
                  <h4 className="text-[16px] font-semibold text-slate-900">Charm Levels</h4>
                  <p className="text-[12.5px] text-slate-400 leading-relaxed">
                    Charm Levels show your popularity in IOIS. Receive gifts in Voice Rooms, collect
                    likes on your profile and Moments to climb up the Charm leaderboard.
                  </p>
                </section>

                {/* How to Boost Charm */}
                <section className="space-y-4">
                  <h4 className="text-[16px] font-semibold text-slate-900">How to Boost Charm</h4>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#ffedf3] flex items-center justify-center shrink-0">
                        <Gift className="w-5 h-5 text-[#f1527d]" strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-slate-900">Receive Gifts</div>
                        <div className="text-[11.5px] text-slate-400 leading-snug">
                          Receive gifts in Voice Rooms &amp; Profile
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenGifts}
                      className="px-5 py-1.5 rounded-full bg-gradient-to-r from-[#ff6690] to-[#f1527d] hover:brightness-105 text-white text-[13px] font-medium shadow-sm cursor-pointer shrink-0 transition active:scale-95"
                    >
                      Go
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-[#ffedf3] flex items-center justify-center shrink-0">
                      <Heart className="w-5 h-5 text-[#f1527d]" strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-slate-900">Get Profile Likes</div>
                      <div className="text-[11.5px] text-slate-400 leading-snug">
                        Earn likes from friends &amp; Moments posts
                      </div>
                    </div>
                  </div>
                </section>

                {/* Charm Milestones Table */}
                <section className="space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-[#f1527d]" />
                    <h4 className="text-[16px] font-semibold text-slate-900">Charm Tiers</h4>
                  </div>
                  <div className="rounded-xl border border-slate-100 overflow-hidden divide-y divide-slate-100">
                    {CHARM_TIERS.map((tier) => {
                      const reached = charms >= tier.goal;
                      return (
                        <div
                          key={tier.lv}
                          className={`px-3.5 py-2.5 flex items-center justify-between text-[12.5px] ${
                            charmInfo.level === tier.lv ? 'bg-pink-50/70' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-1.5 py-[1px] rounded-[4px] text-[9.5px] font-black italic ${
                                reached ? 'bg-[#f1527d] text-white' : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              CL {tier.lv}
                            </span>
                            <span className="font-medium text-slate-800">{tier.title}</span>
                          </div>
                          <span className="text-slate-500 tabular-nums font-medium">
                            {tier.goal.toLocaleString()} Charm
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
