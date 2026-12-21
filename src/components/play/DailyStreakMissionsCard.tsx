import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Flame, Gift, Sparkles, Target } from 'lucide-react';
import { StarterMissionItem } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';

interface DailyStreakMissionsCardProps {
  streakDays: number;
  checkedInToday: boolean;
  starterMissions: StarterMissionItem[];
  onCheckIn: () => Promise<void>;
  onClaimStarterMission: (missionId: string) => Promise<void>;
  onMissionAction?: (actionType: StarterMissionItem['actionType']) => void;
}

const STREAK_REWARDS = [40, 55, 70, 85, 100, 115, 140];

export const DailyStreakMissionsCard: React.FC<DailyStreakMissionsCardProps> = ({
  streakDays,
  checkedInToday,
  starterMissions,
  onCheckIn,
  onClaimStarterMission,
  onMissionAction,
}) => {
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [showMissions, setShowMissions] = useState(true);

  const cycleDay = useMemo(() => {
    if (streakDays <= 0) return 0;
    return ((streakDays - 1) % 7) + 1;
  }, [streakDays]);

  const unclaimedReadyCount = useMemo(
    () => starterMissions.filter((m) => m.completed && !m.claimed).length,
    [starterMissions]
  );

  const allStarterClaimed = useMemo(
    () => starterMissions.length > 0 && starterMissions.every((m) => m.claimed),
    [starterMissions]
  );

  const completedStarterCount = useMemo(
    () => starterMissions.filter((m) => m.completed || m.claimed).length,
    [starterMissions]
  );

  const nextDayIndex = checkedInToday ? cycleDay : cycleDay + 1;
  const activeRewardCoins = STREAK_REWARDS[Math.min(6, Math.max(0, nextDayIndex - 1))] || 40;

  const handleCheckIn = async () => {
    if (checkInBusy || checkedInToday) return;
    setCheckInBusy(true);
    try {
      await onCheckIn();
    } finally {
      setCheckInBusy(false);
    }
  };

  const handleClaim = async (id: string) => {
    if (claimingId) return;
    setClaimingId(id);
    try {
      await onClaimStarterMission(id);
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <section
      aria-label="Daily Check-In Streak and Starter Missions"
      className="rounded-2xl sm:rounded-3xl border border-amber-300/60 dark:border-amber-400/35 bg-gradient-to-br from-amber-50 via-white to-orange-50/80 dark:from-slate-900/95 dark:via-indigo-950/60 dark:to-slate-950 p-3 sm:p-4 shadow-[0_10px_28px_rgba(245,158,11,0.12)] space-y-3"
    >
      {/* Top Row: Streak Title + Check-In Button */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 text-white flex items-center justify-center shadow-md shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                Daily Streak
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-orange-500/15 border border-orange-400/40 text-[10px] font-black text-orange-600 dark:text-amber-300 tabular-nums">
                {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
              {checkedInToday
                ? 'Checked in today · Come back tomorrow'
                : `Tap to claim +${activeRewardCoins} IOIS Coins & XP`}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={checkedInToday || checkInBusy}
          onClick={handleCheckIn}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-black flex items-center gap-1.5 shrink-0 transition cursor-pointer active:scale-95 ${
            checkedInToday
              ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 cursor-default'
              : 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white shadow-[0_6px_16px_rgba(249,115,22,0.35)] hover:brightness-105'
          }`}
        >
          {checkedInToday ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </>
          ) : (
            <>
              <Gift className="w-3.5 h-3.5" />
              <span>{checkInBusy ? '...' : 'Check In'}</span>
            </>
          )}
        </button>
      </div>

      {/* 7-Day Streak Track */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {STREAK_REWARDS.map((coins, idx) => {
          const dayNum = idx + 1;
          const isClaimed = dayNum <= cycleDay;
          const isTodayTarget = !checkedInToday && dayNum === nextDayIndex;
          return (
            <div
              key={dayNum}
              className={`rounded-xl border px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 text-center transition ${
                isClaimed
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-700 dark:text-emerald-300'
                  : isTodayTarget
                  ? 'bg-amber-400/25 border-amber-500 text-amber-900 dark:text-amber-100 ring-1 ring-amber-400/60'
                  : 'bg-white/75 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-700/80 text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className="text-[9px] font-bold leading-none">D{dayNum}</span>
              <div className="my-0.5">
                {isClaimed ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" strokeWidth={3} />
                ) : (
                  <IoisCoin3D variant={dayNum === 7 ? 'diamond' : 'gold'} size={14} />
                )}
              </div>
              <span className="text-[9px] font-black tabular-nums leading-none">+{coins}</span>
            </div>
          );
        })}
      </div>

      {/* Starter Missions (Auto-hidden once all 5 are claimed) */}
      {starterMissions.length > 0 && !allStarterClaimed && (
        <div className="pt-2 border-t border-amber-200/80 dark:border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => setShowMissions((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Target className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span className="text-xs font-black text-slate-900 dark:text-white">
                Starter Missions
              </span>
              <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {completedStarterCount}/{starterMissions.length}
              </span>
              {unclaimedReadyCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black leading-none">
                  {unclaimedReadyCount} Ready
                </span>
              )}
            </div>
            {showMissions ? (
              <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>

          {showMissions && (
            <div className="space-y-1.5">
              {starterMissions.map((m) => {
                const canClaim = m.completed && !m.claimed;
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 transition ${
                      m.claimed
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/70 dark:border-emerald-500/25 opacity-75'
                        : canClaim
                        ? 'bg-amber-100/75 dark:bg-amber-500/15 border-amber-400/70 shadow-xs'
                        : 'bg-white/80 dark:bg-slate-900/65 border-slate-200/80 dark:border-slate-700/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-base leading-none shrink-0">{m.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {m.title}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-bold text-slate-500 dark:text-slate-300 tabular-nums mt-0.5">
                          <span className="text-amber-600 dark:text-amber-300">
                            +{m.rewardCoins} Coins
                          </span>
                          <span>·</span>
                          <span className="text-sky-600 dark:text-sky-300">+{m.rewardXp} XP</span>
                          <span>·</span>
                          <span className="text-pink-600 dark:text-pink-300 inline-flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" />+{m.rewardCharms} Charm
                          </span>
                        </div>
                      </div>
                    </div>

                    {m.claimed ? (
                      <span className="px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-black shrink-0 inline-flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Claimed
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        disabled={claimingId === m.id}
                        onClick={() => handleClaim(m.id)}
                        className="min-h-[32px] px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-[11px] font-black cursor-pointer shrink-0 shadow-xs active:scale-95 transition"
                      >
                        {claimingId === m.id ? '...' : 'Claim'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMissionAction?.(m.actionType)}
                        className="min-h-[32px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold cursor-pointer shrink-0 transition"
                      >
                        Go →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
