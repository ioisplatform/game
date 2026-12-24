import React, { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2, Sparkles, Gift, Loader2, Lock, Clock } from 'lucide-react';
import { WeeklyRewardsStatus, WeeklyRewardTier } from '../../types/playHub';
import { UserProfile } from '../../types';
import { getAuthHeaders } from '../../services/userService';
import { soundFx } from '../../utils/soundFx';
import { ConfettiBurst } from './ConfettiBurst';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { triggerRewardCelebration, emitBalanceSync } from '../../utils/celebrationBus';

interface WeeklyRewardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  initialStatus?: WeeklyRewardsStatus | null;
  onClaimed?: (payload: {
    coins: number;
    xp: number;
    streakDays: number;
    weeklyStreakDay: number;
    lastWeeklyClaimDate: string;
    rewardCoins: number;
    claimedDay: number;
    isMystery: boolean;
    today: string;
    nextResetAt?: string;
  }) => void;
  onOpenGamingJoin?: () => void;
}

const DEFAULT_TIERS: WeeklyRewardTier[] = [
  { day: 1, coins: 15, label: '15', isMystery: false },
  { day: 2, coins: 20, label: '20', isMystery: false },
  { day: 3, coins: 25, label: '25', isMystery: false },
  { day: 4, coins: 30, label: '30', isMystery: false },
  { day: 5, coins: 35, label: '35', isMystery: false },
  { day: 6, coins: 40, label: '40', isMystery: false },
  { day: 7, coins: 100, label: 'Mystery Gift', isMystery: true },
];

function getTodayISTClient(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date(Date.now() + 5.5 * 3600 * 1000);
    return now.toISOString().slice(0, 10);
  }
}

function getNextISTMidnightMsFallback(): number {
  const istOffsetMs = 5.5 * 3600 * 1000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  nowIst.setUTCHours(24, 0, 0, 0);
  return nowIst.getTime() - istOffsetMs;
}

function formatCountdown(targetIso?: string): string {
  const targetMs = targetIso ? Date.parse(targetIso) : NaN;
  const endMs = Number.isFinite(targetMs) ? targetMs : getNextISTMidnightMsFallback();
  const remSec = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
  const h = Math.floor(remSec / 3600);
  const m = Math.floor((remSec % 3600) / 60);
  const s = remSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function normalizeStatusFromApi(data: any, fallbackStatus?: WeeklyRewardsStatus | null): WeeklyRewardsStatus | null {
  if (!data || typeof data !== 'object') return fallbackStatus ?? null;
  const raw = data.status && typeof data.status === 'object' ? data.status : data;
  const progress = data.progress && typeof data.progress === 'object' ? data.progress : null;
  const rawRewards = Array.isArray(raw.rewards)
    ? raw.rewards
    : Array.isArray(raw.tiers)
    ? raw.tiers
    : fallbackStatus?.rewards || DEFAULT_TIERS;
  const claimed = Boolean(raw.claimedToday);

  return {
    today: String(raw.today || fallbackStatus?.today || getTodayISTClient()),
    claimedToday: claimed,
    canClaimToday: !claimed && Boolean(raw.canClaimToday ?? !raw.claimedToday),
    shouldAutoPopupToday: !claimed && Boolean(raw.shouldAutoPopupToday),
    lockedUntilNextDay: Boolean(raw.lockedUntilNextDay ?? claimed),
    nextResetAt: String(raw.nextResetAt || fallbackStatus?.nextResetAt || new Date(getNextISTMidnightMsFallback()).toISOString()),
    activeDay: Number(raw.activeDay || fallbackStatus?.activeDay || 1),
    coins: Number(raw.remainingCoins ?? raw.coins ?? progress?.coins ?? fallbackStatus?.coins ?? 0),
    lastWeeklyClaimDate: String(raw.lastWeeklyClaimDate ?? progress?.lastWeeklyClaimDate ?? fallbackStatus?.lastWeeklyClaimDate ?? ''),
    weeklyStreakDay: Number(raw.weeklyStreakDay ?? progress?.weeklyStreakDay ?? fallbackStatus?.weeklyStreakDay ?? 0),
    lastMysteryCoins: raw.lastMysteryCoins ?? progress?.lastMysteryCoins ?? fallbackStatus?.lastMysteryCoins,
    rewards: rawRewards,
  };
}


const MysteryGiftVector: React.FC = () => (
  <svg viewBox="0 0 64 56" className="w-12 h-11 sm:w-14 sm:h-12 drop-shadow-md" fill="none">
    <path d="M22 14 C16 6, 26 2, 32 13 C38 2, 48 6, 42 14 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.8" />
    <rect x="14" y="14" width="36" height="9" rx="3" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.8" />
    <rect x="16" y="23" width="32" height="25" rx="4" fill="#06b6d4" stroke="#0e7490" strokeWidth="1.8" />
    <rect x="29" y="14" width="6" height="34" fill="#fde047" />
    <g transform="rotate(-18 16 32)">
      <rect x="8" y="26" width="12" height="17" rx="2.5" fill="#fbcfe8" stroke="#f472b6" strokeWidth="1.4" />
      <circle cx="14" cy="34" r="2.2" fill="#f43f5e" />
    </g>
    <circle cx="10" cy="14" r="2" fill="#fb923c" />
    <circle cx="53" cy="11" r="2.2" fill="#facc15" />
    <circle cx="55" cy="24" r="1.6" fill="#38bdf8" />
  </svg>
);

export const WeeklyRewardsModal: React.FC<WeeklyRewardsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  initialStatus = null,
  onClaimed,
  onOpenGamingJoin,
}) => {
  const [status, setStatus] = useState<WeeklyRewardsStatus | null>(initialStatus);
  const [loading, setLoading] = useState<boolean>(false);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [claimBanner, setClaimBanner] = useState<string>('');
  const [justClaimed, setJustClaimed] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [countdownText, setCountdownText] = useState<string>(() => formatCountdown(initialStatus?.nextResetAt));
  const autoCloseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialStatus) {
      setStatus(initialStatus);
    }
  }, [initialStatus]);

  useEffect(() => {
    return () => {
      if (autoCloseTimerRef.current) {
        window.clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (autoCloseTimerRef.current) {
        window.clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
      setClaimBanner('');
      setJustClaimed(false);
      setErrorMsg('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !currentUser?.userId) return;
    let active = true;
    setLoading(true);
    setErrorMsg('');
    fetch(`/api/gaming/weekly-rewards/status?userId=${encodeURIComponent(currentUser.userId)}`, {
      headers: getAuthHeaders(false),
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const normalized = normalizeStatusFromApi(data, status);
        if (normalized) {
          setStatus(normalized);
          emitBalanceSync({
            userId: currentUser.userId,
            coins: normalized.coins,
            lastWeeklyClaimDate: normalized.lastWeeklyClaimDate,
            weeklyStreakDay: normalized.weeklyStreakDay,
          });
          if (normalized.claimedToday) {
            try {
              localStorage.setItem(`iois_weekly_claimed_${currentUser.userId.toUpperCase()}_${normalized.today}`, '1');
            } catch {}
          }
        }
      })
      .catch(() => {
        // fallback cleanly
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, currentUser?.userId]);

  useEffect(() => {
    if (!isOpen) return;
    setCountdownText(formatCountdown(status?.nextResetAt));
    const timer = window.setInterval(() => {
      setCountdownText(formatCountdown(status?.nextResetAt));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, status?.nextResetAt]);

  if (!isOpen) return null;

  const todayClient = status?.today || getTodayISTClient();
  const claimedFlagLocal = (() => {
    if (!currentUser?.userId) return false;
    try {
      return localStorage.getItem(`iois_weekly_claimed_${currentUser.userId.toUpperCase()}_${todayClient}`) === '1';
    } catch {
      return false;
    }
  })();
  const tiers = status?.rewards && status.rewards.length === 7 ? status.rewards : DEFAULT_TIERS;
  const claimedToday = Boolean(
    status?.claimedToday ||
      claimedFlagLocal ||
      (currentUser?.gamerStats?.lastWeeklyClaimDate &&
        currentUser.gamerStats.lastWeeklyClaimDate === todayClient)
  );
  const activeDay =
    status?.activeDay || Math.min(7, Math.max(1, (currentUser?.gamerStats?.weeklyStreakDay || 0) + (claimedToday ? 0 : 1)));

  const handleClaim = async () => {
    if (!currentUser?.userId) {
      onClose();
      onOpenGamingJoin?.();
      return;
    }
    if (claiming || claimedToday) {
      onClose();
      return;
    }
    setClaiming(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/gaming/weekly-rewards/claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(false),
        },
        credentials: 'include',
        body: JSON.stringify({
          userId: currentUser.userId,
          fullName: currentUser.fullName,
        }),
      });
      const data = await res.json();
      const normalized = normalizeStatusFromApi(data, status);
      if (normalized) {
        setStatus(normalized);
      }

      if (!res.ok) {
        setErrorMsg(data?.error || 'आज का रिवार्ड पहले ही क्लेम हो चुका है।');
        if (res.status === 409) {
          autoCloseTimerRef.current = window.setTimeout(() => {
            onClose();
          }, 900);
        }
        return;
      }

      const progress = data?.progress || {};
      const rewardCoins = Number(data?.awardedCoins ?? data?.rewardCoins ?? 0);
      const claimedDay = Number(data?.claimedDay ?? normalized?.activeDay ?? activeDay);
      const totalCoins = Number(data?.remainingCoins ?? data?.coins ?? progress?.coins ?? (currentUser.gamerStats?.coins ?? 0) + rewardCoins);
      const totalXp = Number(progress?.xp ?? data?.xp ?? currentUser.gamerStats?.xp ?? 0);
      const streakDays = Number(progress?.streakDays ?? data?.streakDays ?? 1);
      const weeklyStreakDay = Number(progress?.weeklyStreakDay ?? normalized?.weeklyStreakDay ?? claimedDay);
      const lastWeeklyClaimDate = String(
        progress?.lastWeeklyClaimDate ?? normalized?.lastWeeklyClaimDate ?? todayClient
      );
      const nextResetAt = String(data?.nextResetAt ?? normalized?.nextResetAt ?? new Date(getNextISTMidnightMsFallback()).toISOString());

      try {
        localStorage.setItem(`iois_weekly_claimed_${currentUser.userId.toUpperCase()}_${todayClient}`, '1');
      } catch {}

      setJustClaimed(true);
      setClaimBanner(
        data?.isMystery
          ? `Mystery Gift! +${rewardCoins} Gold · Balance: ${totalCoins.toLocaleString()} Gold`
          : `Day ${claimedDay} Claimed! +${rewardCoins} Gold · Balance: ${totalCoins.toLocaleString()} Gold`
      );
      soundFx.win();
      const prevXp = Number(currentUser.gamerStats?.xp ?? 0);
      const xpGain = Math.max(0, totalXp - prevXp);
      emitBalanceSync({
        userId: currentUser.userId,
        coins: totalCoins,
        delta: rewardCoins,
        xp: totalXp,
        lastWeeklyClaimDate,
        weeklyStreakDay,
        sourceLabel: `Weekly Day ${claimedDay} Reward`,
        progress,
      });
      triggerRewardCelebration({
        goldDelta: rewardCoins,
        xpDelta: xpGain,
        sourceLabel: data?.isMystery
          ? `Day ${claimedDay} Mystery! Left: ${totalCoins.toLocaleString()} Gold`
          : `Weekly Day ${claimedDay}! Left: ${totalCoins.toLocaleString()} Gold`,
        variant: data?.isMystery ? 'jackpot' : 'coin',
        playSound: false,
      });

      onClaimed?.({
        coins: totalCoins,
        xp: totalXp,
        streakDays,
        weeklyStreakDay,
        lastWeeklyClaimDate,
        rewardCoins,
        claimedDay,
        isMystery: Boolean(data?.isMystery),
        today: String(normalized?.today || todayClient),
        nextResetAt,
      });

      // Auto-cut popup after celebrating with canvas confetti so user lands cleanly on locked lobby
      if (autoCloseTimerRef.current) window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = window.setTimeout(() => {
        onClose();
      }, 1800);
    } catch {
      setErrorMsg('सर्वर से संपर्क नहीं हो पाया। कृपया पुनः प्रयास करें।');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <ConfettiBurst active={justClaimed} durationMs={2200} />
      <div className="relative w-full max-w-[385px] pt-10">
        {/* Top-Right Floating Circular Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Weekly Rewards"
          className="absolute top-6 right-1 z-30 w-9 h-9 rounded-full border-2 border-white/85 bg-black/55 hover:bg-rose-600 text-white flex items-center justify-center shadow-lg transition cursor-pointer active:scale-90"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Curved Lime-White Header Text + Cute Cyan Mascot with Balloons & Coins */}
        <div className="relative flex flex-col items-center -mb-5 z-20 pointer-events-none">
          <svg viewBox="0 0 340 62" className="w-[290px] sm:w-[320px] h-14 drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]">
            <defs>
              <path id="weeklyCurvePath" d="M 24 56 Q 170 4 316 56" fill="none" />
            </defs>
            <text
              fill="#d9f99d"
              stroke="#14532d"
              strokeWidth="4"
              paintOrder="stroke"
              fontSize="24"
              fontWeight="900"
              fontFamily="system-ui, sans-serif"
              letterSpacing="1.5"
            >
              <textPath href="#weeklyCurvePath" startOffset="50%" textAnchor="middle">
                THEN COLLECT THESE
              </textPath>
            </text>
          </svg>

          {/* Mascot + Balloons + Gift + Coins Stack */}
          <svg viewBox="0 0 260 95" className="w-[235px] h-[84px] -mt-2 drop-shadow-xl" fill="none">
            <g transform="translate(22, 6) rotate(-14)">
              <rect x="6" y="10" width="26" height="22" rx="4" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
              <rect x="16" y="10" width="6" height="22" fill="#f472b6" />
              <path d="M12 10 C10 2, 18 2, 19 10 C20 2, 28 2, 26 10" fill="#f472b6" />
            </g>
            <line x1="184" y1="36" x2="178" y2="74" stroke="#f8fafc" strokeWidth="1.5" />
            <ellipse cx="185" cy="24" rx="13" ry="16" fill="#fb7185" stroke="#be123c" strokeWidth="1.5" />
            <ellipse cx="180" cy="18" rx="3" ry="5" fill="#ffffff" opacity="0.5" />
            <line x1="204" y1="48" x2="188" y2="76" stroke="#f8fafc" strokeWidth="1.5" />
            <ellipse cx="206" cy="36" rx="12" ry="14" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />
            <ellipse cx="201" cy="30" rx="3" ry="4" fill="#ffffff" opacity="0.5" />
            <path
              d="M84 78 C82 40 98 20 128 20 C156 20 172 40 170 78 Z"
              fill="#0ea5e9"
              stroke="#e0f2fe"
              strokeWidth="2.5"
            />
            <rect x="103" y="34" width="50" height="30" rx="14" fill="#ffffff" />
            <circle cx="116" cy="48" r="4.5" fill="#0f172a" />
            <circle cx="115" cy="46.5" r="1.5" fill="#ffffff" />
            <path d="M135 45 L144 48 L135 51" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="122" y="54" width="12" height="7" rx="3.5" fill="#f43f5e" />
            <circle cx="72" cy="76" r="11" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
            <circle cx="88" cy="79" r="11" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />
            <circle cx="176" cy="77" r="11" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
            <circle cx="192" cy="79" r="11" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />
          </svg>
        </div>

        {/* Orange Foldout Ribbon Header: Weekly Rewards */}
        <div className="relative z-20 mx-auto w-[86%] -mb-4">
          <div className="bg-gradient-to-b from-orange-400 via-orange-500 to-amber-600 text-white font-black text-xl sm:text-[22px] tracking-wide text-center py-2 rounded-2xl border-2 border-orange-200 shadow-[0_6px_14px_rgba(234,88,12,0.5)]">
            Weekly Rewards
          </div>
        </div>

        {/* Main Cream Card Body */}
        <div className="relative z-10 bg-[#fffaf2] rounded-[28px] border-[4px] border-orange-200 shadow-[0_24px_60px_rgba(0,0,0,0.65)] px-4 pt-8 pb-5 text-slate-900">
          <Sparkles className="w-5 h-5 text-lime-500 absolute top-7 left-5 opacity-80" />
          <Sparkles className="w-4 h-4 text-lime-500 absolute bottom-20 right-4 opacity-80" />

          {claimBanner && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-100 border border-emerald-400 text-emerald-900 text-xs font-black text-center flex items-center justify-center gap-1.5 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{claimBanner}</span>
            </div>
          )}
          {errorMsg && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-amber-100 border border-amber-400 text-amber-950 text-xs font-bold text-center">
              {errorMsg}
            </div>
          )}

          {/* 7-Day Reward Grid */}
          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {tiers.map((tier) => {
              const isActive = tier.day === activeDay && !claimedToday;
              const isCompleted =
                (claimedToday && tier.day <= activeDay) || (!claimedToday && tier.day < activeDay);

              if (tier.isMystery) {
                return (
                  <div
                    key={tier.day}
                    className={`col-span-2 rounded-2xl p-2.5 flex flex-col justify-between transition border ${
                      isActive
                        ? 'bg-gradient-to-br from-orange-400 to-amber-500 text-white border-orange-300 shadow-lg ring-2 ring-orange-200'
                        : isCompleted
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-slate-50 border-slate-200/80 text-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold px-1">
                      <span>Day {tier.day}</span>
                      {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </div>
                    <div className="flex items-center justify-center gap-1.5 py-1">
                      <MysteryGiftVector />
                      <span
                        className={`text-xs font-black leading-tight ${
                          isActive ? 'text-white' : 'text-orange-500'
                        }`}
                      >
                        Mystery Gift
                      </span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={tier.day}
                  className={`rounded-2xl py-2.5 px-1.5 flex flex-col items-center justify-between gap-1.5 transition border ${
                    isActive
                      ? 'bg-gradient-to-b from-orange-400 to-amber-500 text-white border-orange-300 shadow-lg scale-[1.03]'
                      : isCompleted
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-slate-50 border-slate-200/80 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[11px] font-bold">
                    <span>Day {tier.day}</span>
                    {isCompleted && <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />}
                  </div>
                  <IoisCoin3D variant={tier.day >= 5 ? 'gold' : 'silver'} size={38} />
                  <span
                    className={`text-xs font-black ${
                      isActive ? 'text-white' : isCompleted ? 'text-emerald-700' : 'text-orange-500'
                    }`}
                  >
                    {tier.label} IOIS
                  </span>
                </div>
              );
            })}
          </div>

          {currentUser && (
            <div className="mt-3 px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>आपका प्रोफाइल बैलेंस:</span>
              <span className="font-mono font-black text-orange-600 inline-flex items-center gap-1.5">
                <IoisCoin3D variant="gold" size={16} />
                <span>
                  <AnimatedCounterTicker
                    value={status?.coins ?? currentUser.gamerStats?.coins ?? 0}
                    suffix=" IOIS Coins"
                    deltaClassName="text-orange-600"
                  />
                </span>
              </span>
            </div>
          )}

          {/* Claim CTA Pill Button: Hidden completely once claimed so no duplicate Claim option ever appears */}
          {!currentUser ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleClaim}
              className="mt-3.5 w-full py-3 rounded-full font-black text-base tracking-wide shadow-lg transition flex items-center justify-center gap-2 cursor-pointer active:scale-95 bg-gradient-to-r from-orange-400 via-orange-500 to-amber-500 hover:brightness-105 text-white shadow-orange-400/40"
            >
              <Gift className="w-4 h-4" />
              <span>फ्री गेमिंग जॉइन करके Claim करें</span>
            </button>
          ) : loading ? (
            <div className="mt-3.5 w-full py-3 rounded-full bg-orange-100 text-orange-800 font-black text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>रिवार्ड स्थिति जांची जा रही है...</span>
            </div>
          ) : !claimedToday && !justClaimed ? (
            <button
              type="button"
              disabled={claiming}
              onClick={handleClaim}
              className="mt-3.5 w-full py-3 rounded-full font-black text-base tracking-wide shadow-lg transition flex items-center justify-center gap-2 cursor-pointer active:scale-95 bg-gradient-to-r from-orange-400 via-orange-500 to-amber-500 hover:brightness-105 text-white shadow-orange-400/40"
            >
              {claiming ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>क्रेडिट हो रहा है...</span>
                </>
              ) : (
                <span>Claim</span>
              )}
            </button>
          ) : (
            <div className="mt-3.5 w-full py-2.5 px-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-black">
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Claimed Today</span>
              </div>
              <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-700 tabular-nums">
                <Clock className="w-3 h-3 shrink-0" />
                <span>Next reward in {countdownText} (IST)</span>
              </div>
            </div>
          )}

          <div className="mt-2.5 text-center">
            <span className="text-[11px] sm:text-xs font-black tracking-wider text-lime-700 uppercase">
              PLAYING REGULARLY INCENTIVE
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
