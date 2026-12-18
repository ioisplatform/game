import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Clock, Gift, Sparkles, Target, Trophy } from 'lucide-react';
import { DailyMissionMilestone, DailyTaskItem } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';

interface DailyMissionsBannerProps {
  tasks: DailyTaskItem[];
  milestones: DailyMissionMilestone[];
  missionResetAt?: string;
  canDailyCheckIn: boolean;
  canDailySpin: boolean;
  onOpenMissions: () => void;
  onClaimAll: () => Promise<void>;
  onClaimMilestone: (milestoneId: string) => Promise<void>;
}

export function formatResetCountdown(resetIso?: string, nowMs?: number): string {
  const now = nowMs ?? Date.now();
  let targetMs = resetIso ? new Date(resetIso).getTime() : NaN;
  if (!Number.isFinite(targetMs) || targetMs <= now) {
    // Compute next IST midnight locally as fallback
    const istOffsetMs = 5.5 * 3600_000;
    const nowIst = new Date(now + istOffsetMs);
    targetMs =
      Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() + 1, 0, 0, 0, 0) -
      istOffsetMs;
  }
  const diffSec = Math.max(0, Math.floor((targetMs - now) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const DailyMissionsBanner: React.FC<DailyMissionsBannerProps> = ({
  tasks,
  milestones,
  missionResetAt,
  canDailyCheckIn,
  canDailySpin,
  onOpenMissions,
  onClaimAll,
  onClaimMilestone,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyAll, setBusyAll] = useState(false);
  const [busyChestId, setBusyChestId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const totalTasks = tasks.length || 6;
  const completedCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const progressPct = totalTasks > 0 ? Math.min(100, Math.round((completedCount / totalTasks) * 100)) : 0;

  const claimableCoins = useMemo(() => {
    const taskCoins = tasks
      .filter((t) => t.completed && !t.claimed)
      .reduce((acc, t) => acc + t.rewardCoins, 0);
    const chestCoins = milestones
      .filter((m) => m.unlocked && !m.claimed)
      .reduce((acc, m) => acc + m.bonusCoins, 0);
    return taskCoins + chestCoins;
  }, [tasks, milestones]);

  const claimableXp = useMemo(() => {
    const taskXp = tasks
      .filter((t) => t.completed && !t.claimed)
      .reduce((acc, t) => acc + t.rewardXp, 0);
    const chestXp = milestones
      .filter((m) => m.unlocked && !m.claimed)
      .reduce((acc, m) => acc + m.bonusXp, 0);
    return taskXp + chestXp;
  }, [tasks, milestones]);

  const nextTask = useMemo(
    () => tasks.find((t) => !t.completed) || tasks.find((t) => t.completed && !t.claimed) || null,
    [tasks]
  );

  const countdownLabel = formatResetCountdown(missionResetAt, nowMs);

  const handleClaimAllClick = async () => {
    if (busyAll || claimableCoins <= 0) return;
    setBusyAll(true);
    try {
      await onClaimAll();
    } finally {
      setBusyAll(false);
    }
  };

  const handleChestClick = async (m: DailyMissionMilestone) => {
    if (!m.unlocked || m.claimed || busyChestId) {
      onOpenMissions();
      return;
    }
    setBusyChestId(m.id);
    try {
      await onClaimMilestone(m.id);
    } finally {
      setBusyChestId(null);
    }
  };

  return (
    <section
      aria-label="Daily Missions and IOIS Coin Bonuses"
      className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-slate-900 via-indigo-950/95 to-slate-900 p-4 sm:p-5 text-white shadow-[0_14px_40px_rgba(15,23,42,0.45)]"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Title + Progress + Next Mission */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow shrink-0">
                <Target className="w-5 h-5 text-slate-950" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-white play-keep-white leading-snug break-words">
                  Daily Missions &amp; IOIS Coin Bonuses
                </h3>
                <p className="text-[11px] sm:text-xs font-bold text-slate-300 tabular-nums leading-snug break-words">
                  {completedCount}/{totalTasks} Completed · Up to +550 IOIS Coins Daily
                  {(canDailyCheckIn || canDailySpin) && ' · Free Check-In / Spin Ready'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-200 tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Resets in {countdownLabel}</span>
            </div>
          </div>

          {/* Progress Bar & 3 Milestone Bonus Chest Track */}
          <div className="space-y-2">
            <div className="h-2.5 w-full rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(milestones.length > 0
                ? milestones
                : [
                    {
                      id: 'milestone_2',
                      title: 'Bronze Chest',
                      tierLabel: '2 Missions',
                      requiredCount: 2,
                      bonusCoins: 40,
                      bonusXp: 25,
                      unlocked: completedCount >= 2,
                      claimed: false,
                    },
                    {
                      id: 'milestone_4',
                      title: 'Silver Chest',
                      tierLabel: '4 Missions',
                      requiredCount: 4,
                      bonusCoins: 90,
                      bonusXp: 50,
                      unlocked: completedCount >= 4,
                      claimed: false,
                    },
                    {
                      id: 'milestone_6',
                      title: 'Royal Chest',
                      tierLabel: 'All 6',
                      requiredCount: 6,
                      bonusCoins: 180,
                      bonusXp: 100,
                      unlocked: completedCount >= 6,
                      claimed: false,
                    },
                  ]
              ).map((m) => {
                const isReady = m.unlocked && !m.claimed;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={busyChestId === m.id}
                    onClick={() => handleChestClick(m)}
                    className={`px-2.5 py-2 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2 min-w-0 ${
                      m.claimed
                        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                        : isReady
                        ? 'bg-amber-400/20 border-amber-300 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.25)] hover:bg-amber-400/30'
                        : 'bg-slate-950/60 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wide opacity-80 leading-snug break-words">
                        {m.tierLabel}
                      </div>
                      <div className="text-xs font-black tabular-nums flex items-center gap-1">
                        <IoisCoin3D
                          variant={m.requiredCount >= 6 ? 'diamond' : m.requiredCount >= 4 ? 'gold' : 'silver'}
                          size={16}
                        />
                        <span>+{m.bonusCoins}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black whitespace-nowrap shrink-0">
                      {m.claimed
                        ? 'Done ✓'
                        : busyChestId === m.id
                        ? '...'
                        : isReady
                        ? 'Claim'
                        : `${Math.min(completedCount, m.requiredCount)}/${m.requiredCount}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {nextTask && (
            <div className="text-xs text-slate-300 flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-snug break-words">
                Next: <strong className="text-white">{nextTask.title}</strong> ({nextTask.progressLabel}) · +
                {nextTask.rewardCoins} IOIS Coins
              </span>
            </div>
          )}
        </div>

        {/* Right: Single-Line Action CTAs */}
        <div className="flex flex-wrap sm:flex-nowrap lg:flex-col items-stretch justify-end gap-2 shrink-0">
          {claimableCoins > 0 && (
            <button
              type="button"
              disabled={busyAll}
              onClick={handleClaimAllClick}
              className="btn-3d-gold text-slate-950 px-4 py-2.5 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[42px]"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                {busyAll ? (
                  'Claiming...'
                ) : (
                  <>
                    Claim +<AnimatedCounterTicker value={claimableCoins} showDeltaPopup={false} /> IOIS Coins (+
                    <AnimatedCounterTicker value={claimableXp} showDeltaPopup={false} /> XP)
                  </>
                )}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenMissions}
            className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition min-h-[42px] ${
              claimableCoins > 0
                ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-600'
                : 'btn-3d-emerald text-white'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>{claimableCoins > 0 ? 'All Missions' : 'View Daily Missions'}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
};
