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
  const [showMissions, setShowMissions] = useState(false);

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
      className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/50 p-2.5 shadow-[0_2px_10px_rgba(245,158,11,0.08)] space-y-2"
    >
      {/* Top Row: Streak Title + Check-In Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-orange-400 to-amber-400 text-white flex items-center justify-center shadow-sm shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 flex-wrap">
              <h3 className="text-xs font-extrabold text-[#1f2937] leading-tight">
                Daily Streak
              </h3>
              <span className="px-1.5 py-[1px] rounded-full bg-orange-100 border border-orange-200 text-[9px] font-black text-orange-600 tabular-nums">
                {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
              </span>
            </div>
            <p className="text-[10px] font-medium text-slate-500 truncate">
              {checkedInToday
                ? 'Checked in today · Come back tomorrow'
                : `Claim +${activeRewardCoins} Coins & XP`}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={checkedInToday || checkInBusy}
          onClick={handleCheckIn}
          className={`min-h-[28px] px-2.5 py-1 rounded-full text-[10.5px] font-black flex items-center gap-1 shrink-0 transition cursor-pointer active:scale-95 ${
            checkedInToday
              ? 'bg-[#e9fbf2] border border-emerald-200 text-emerald-600 cursor-default'
              : 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white shadow-sm hover:brightness-105'
          }`}
        >
          {checkedInToday ? (
            <>
              <Check className="w-3 h-3" />
              <span>Done</span>
            </>
          ) : (
            <>
              <Gift className="w-3 h-3" />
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
                  ? 'bg-[#e9fbf2] border-emerald-200 text-emerald-600'
                  : isTodayTarget
                  ? 'bg-amber-100/80 border-amber-400 text-amber-800 ring-1 ring-amber-300/70'
                  : 'bg-white border-slate-100 text-slate-500'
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
        <div className="pt-2 border-t border-amber-100 space-y-2">
          <button
            type="button"
            onClick={() => setShowMissions((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Target className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span className="text-xs font-extrabold text-[#1f2937]">
                Starter Missions
              </span>
              <span className="text-[10.5px] font-bold text-slate-400 tabular-nums">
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
                        ? 'bg-emerald-50/70 border-emerald-200/70 opacity-75'
                        : canClaim
                        ? 'bg-amber-50 border-amber-300 shadow-xs'
                        : 'bg-white border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-base leading-none shrink-0">{m.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f2937] truncate">
                          {m.title}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-bold text-slate-500 tabular-nums mt-0.5">
                          <span className="text-amber-600">
                            +{m.rewardCoins} Coins
                          </span>
                          <span>·</span>
                          <span className="text-sky-600">+{m.rewardXp} XP</span>
                          <span>·</span>
                          <span className="text-pink-600 inline-flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" />+{m.rewardCharms} Charm
                          </span>
                        </div>
                      </div>
                    </div>

                    {m.claimed ? (
                      <span className="px-2 py-1 rounded-full bg-[#e9fbf2] text-emerald-600 text-[10px] font-black shrink-0 inline-flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Claimed
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        disabled={claimingId === m.id}
                        onClick={() => handleClaim(m.id)}
                        className="min-h-[30px] px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-[11px] font-black cursor-pointer shrink-0 shadow-xs active:scale-95 transition"
                      >
                        {claimingId === m.id ? '...' : 'Claim'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMissionAction?.(m.actionType)}
                        className="min-h-[30px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-sky-100 text-slate-700 text-[10.5px] font-bold cursor-pointer shrink-0 transition"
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
