import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Crown,
  Gift,
  Lock,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { VIP_TIERS } from '../../data/ioisEcosystemCatalog';
import {
  formatFrameCountdown,
  getOwnedShowcaseFrames,
  saveOwnedShowcaseFrame,
} from '../../data/showcaseFramesCatalog';
import { activateVipApi, claimVipDailyApi, equipShopItemApi } from '../../services/ecosystemClient';
import { getCurrentUser, updateUserProfileAsync } from '../../services/userService';
import { GamerProgressClient, LeaderboardEntryClient } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import { AvatarWithFramePreview, ShopCountdownBadge } from './ShopFramePreviewTile';
import { soundFx } from '../../utils/soundFx';
import { emitLiveToast } from '../../utils/celebrationBus';

interface VipCenterModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  playerStats: GamerProgressClient | null;
  leaderboard: LeaderboardEntryClient[];
  onStatsUpdated: (next: GamerProgressClient) => void;
}

const PRIVILEGE_GRID = [
  { icon: '👑', label: 'VIP Crown Frame', desc: 'Exclusive golden Royal Crown frame synced live to Profile & Voice Room.' },
  { icon: '🏷️', label: 'VIP Profile Badge', desc: 'Glowing golden VIP level badge right beside your Lv. on Profile.' },
  { icon: '💬', label: 'VIP Chat Bubble', desc: 'Distinctive speech bubble style inside party rooms & chat.' },
  { icon: '🚀', label: 'Special Entrance', desc: 'Golden welcome banner whenever you step into a Voice Room.' },
  { icon: '🤫', label: 'Incognito Visit', desc: 'Browse player profiles without leaving footprints (VIP 6+).' },
  { icon: '🛡️', label: 'Anti-Kick Shield', desc: 'Extra room seat protection while hosting or speaking (VIP 10+).' },
  { icon: '📢', label: 'Broadcast Horn', desc: 'Room & server-wide announcement megaphone (VIP 4+).' },
  { icon: '🪙', label: 'Daily Gold Bonus', desc: 'Claim daily VIP Gold reward inside VIP Center (0 extra free EXP).' },
];

const readLocalEquippedFrame = (userId?: string): string => {
  if (!userId || typeof window === 'undefined') return '';
  try {
    return (
      window.localStorage.getItem(`iois_user_frame_${userId.toUpperCase()}`) ||
      window.localStorage.getItem(`iois_user_frame_${userId}`) ||
      ''
    );
  } catch {
    return '';
  }
};

export const VipCenterModal: React.FC<VipCenterModalProps> = ({
  open,
  onClose,
  userId,
  playerStats,
  leaderboard,
  onStatsUpdated,
}) => {
  const currentVip = playerStats?.vipLevel || 0;
  const [selectedLevel, setSelectedLevel] = useState<number>(Math.max(1, currentVip || 1));
  const [giftTargetId, setGiftTargetId] = useState<string>('');
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [activePrivilege, setActivePrivilege] = useState(PRIVILEGE_GRID[0]);
  const [busy, setBusy] = useState(false);
  const [frameBusy, setFrameBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [localFrameId, setLocalFrameId] = useState<string>(() => readLocalEquippedFrame(userId));
  const [frameVersion, setFrameVersion] = useState(0);

  useEffect(() => {
    if (!open) return;
    setSelectedLevel(Math.max(1, playerStats?.vipLevel || 1));
    setLocalFrameId(readLocalEquippedFrame(userId));
    setFrameVersion((v) => v + 1);
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    const sync = () => {
      setLocalFrameId(readLocalEquippedFrame(userId));
      setFrameVersion((v) => v + 1);
    };
    window.addEventListener('iois_user_frame_updated', sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('iois_user_frame_updated', sync);
    };
  }, [open, userId, playerStats?.vipLevel]);

  const selectedTier = useMemo(
    () => VIP_TIERS.find((t) => t.level === selectedLevel) || VIP_TIERS[0],
    [selectedLevel]
  );

  const currentUser = useMemo(() => {
    if (!open) return null;
    return getCurrentUser();
  }, [open, frameVersion]);

  const ownedShowcase = useMemo(() => {
    void frameVersion;
    return getOwnedShowcaseFrames(userId);
  }, [userId, frameVersion]);

  if (!open) return null;

  const userPhoto = currentUser?.photoUrl || playerStats?.photoUrl || null;
  const userInitials = (currentUser?.fullName || playerStats?.fullName || 'IO').trim();
  const coinsBalance = playerStats?.coins ?? 0;
  const activePrice = selectedTier.priceCoins;
  const daysClaimed = playerStats?.vipDailyDaysClaimed || 0;
  const activeCrownEquipped =
    (localFrameId || currentUser?.profileFrameId || playerStats?.equippedFrameId || '') ===
    'sc-royal-crown-vip';

  const vipExpiryMs = playerStats?.vipExpiry ? new Date(playerStats.vipExpiry).getTime() : null;
  const vipExpiryText = vipExpiryMs && vipExpiryMs > nowMs ? formatFrameCountdown(vipExpiryMs, nowMs) : undefined;
  const crownRec = ownedShowcase['sc-royal-crown-vip'];
  const crownExpiryText =
    crownRec?.expiresAt && crownRec.expiresAt > nowMs
      ? formatFrameCountdown(crownRec.expiresAt, nowMs)
      : vipExpiryText;

  const activeTierObj = currentVip >= 1 ? VIP_TIERS.find((t) => t.level === currentVip) : null;
  const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const dailyAlreadyClaimed = playerStats?.lastVipDailyClaimDate === todayStr;

  const persistGlobalCrownFrame = async (equip: boolean) => {
    const upper = userId.toUpperCase();
    const nextFrameId = equip ? 'sc-royal-crown-vip' : '';
    try {
      if (equip) window.localStorage.setItem(`iois_user_frame_${upper}`, nextFrameId);
      else window.localStorage.removeItem(`iois_user_frame_${upper}`);
    } catch {
      // ignore
    }
    setLocalFrameId(nextFrameId);
    const u = getCurrentUser();
    if (u) {
      try {
        await updateUserProfileAsync({ ...u, profileFrameId: nextFrameId });
      } catch {
        // non-fatal
      }
    }
    window.dispatchEvent(new Event('iois_user_frame_updated'));
  };

  const handleToggleCrownFrame = async () => {
    if (!userId || frameBusy) return;
    setFrameBusy(true);
    setNotice(null);
    const equip = !activeCrownEquipped;
    try {
      if ((playerStats?.ownedItems || []).includes('sc-royal-crown-vip')) {
        try {
          const eqRes = await equipShopItemApi(userId, 'frame', equip ? 'sc-royal-crown-vip' : '');
          if (eqRes.success && eqRes.progress) {
            onStatsUpdated(eqRes.progress);
          }
        } catch {
          // keep local sync fallback
        }
      }
      await persistGlobalCrownFrame(equip);
      soundFx.click();
      const msg = equip
        ? 'Royal Crown VIP frame equipped live on Profile & Voice Room!'
        : 'Royal Crown VIP frame removed.';
      setNotice({ text: msg, ok: true });
      emitLiveToast({
        kind: equip ? 'moment' : 'info',
        title: equip ? 'Crown Frame Live' : 'Frame Removed',
        message: msg,
      });
    } finally {
      setFrameBusy(false);
    }
  };

  const handleActivate = async (targetUid?: string) => {
    if (!userId || busy) return;
    if (coinsBalance < activePrice) {
      setNotice({
        text: `Not enough Gold! Need ${(activePrice - coinsBalance).toLocaleString()} more Gold.`,
        ok: false,
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await activateVipApi(userId, selectedTier.level, targetUid, 'coins');
      if (res.success && res.progress) {
        soundFx.win();
        const isSelf = !targetUid || targetUid.toUpperCase() === userId.toUpperCase();
        if (isSelf) {
          saveOwnedShowcaseFrame(
            userId,
            'sc-royal-crown-vip',
            'vip_event',
            selectedTier.monthlyDays
          );
          setFrameVersion((v) => v + 1);
          await persistGlobalCrownFrame(true);
          try {
            window.localStorage.setItem(
              `iois_user_vip_${userId.toUpperCase()}`,
              String(Math.max(currentVip, selectedTier.level))
            );
          } catch {
            // ignore
          }
          window.dispatchEvent(new Event('iois_user_frame_updated'));
        }
        onStatsUpdated(res.progress);
        setShowGiftModal(false);
        const leftCoins = Number(res.progress.coins ?? 0).toLocaleString();
        const msg = `${
          res.message ||
          (isSelf
            ? `VIP ${selectedTier.level} activated! Crown frame is live.`
            : `Sent VIP ${selectedTier.level} gift!`)
        } · Left: ${leftCoins} Gold`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({
          kind: 'gift',
          title: isSelf ? `VIP ${selectedTier.level} Activated` : 'VIP Gift Sent',
          message: msg,
        });
      } else {
        setNotice({ text: res.error || 'Could not activate VIP.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleDailyClaim = async () => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await claimVipDailyApi(userId);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        const leftCoins = Number(res.progress.coins ?? 0).toLocaleString();
        const msg = `+${res.bonusCoins || 0} daily VIP Gold claimed! Balance: ${leftCoins} Gold`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({ kind: 'gift', title: 'VIP Daily Gold', message: msg });
      } else {
        setNotice({ text: res.error || 'Could not claim daily VIP Gold.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusy(false);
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
        {/* Crisp White Header */}
        <div className="px-4 py-3 bg-white flex items-center justify-between border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-800 transition cursor-pointer"
            aria-label="Close VIP Center"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-extrabold text-slate-900 tracking-tight">
              VIP Center
            </h2>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                currentVip > 0
                  ? 'bg-amber-100 text-amber-700 border border-amber-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {currentVip > 0 ? `VIP ${currentVip}` : 'Free'}
            </span>
          </div>

          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 tabular-nums">
            <IoisCoin3D variant="gold" size={15} />
            <span className="text-xs font-black text-amber-600">
              <AnimatedCounterTicker
                value={coinsBalance}
                coinTier="gold"
                isReady={Boolean(playerStats)}
                deltaClassName="text-amber-600"
              />
            </span>
          </div>
        </div>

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
          {/* VIP 1-11 Pastel Pill Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {VIP_TIERS.map((tier) => {
              const selected = tier.level === selectedLevel;
              const unlocked = currentVip >= tier.level;
              return (
                <button
                  key={tier.level}
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setSelectedLevel(tier.level);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition flex items-center gap-1 border cursor-pointer shrink-0 ${
                    selected
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 border-amber-300 shadow-sm'
                      : unlocked
                      ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                      : 'bg-slate-100 text-slate-600 border-slate-200/70 hover:bg-slate-200'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>VIP {tier.level}</span>
                  {unlocked && <CheckCircle2 className="w-3 h-3" />}
                </button>
              );
            })}
          </div>

          {/* Pastel Gold Hero Card with Live Crown Frame Preview */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-50 via-yellow-50/90 to-orange-50 border border-amber-200/80 p-4 shadow-xs space-y-3.5">
            <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-amber-300/20 blur-2xl" />

            <div className="flex items-center gap-3.5">
              {/* Live User Avatar wearing Royal Crown VIP frame */}
              <div className="w-20 h-20 shrink-0 rounded-2xl bg-white/90 border border-amber-200/70 shadow-xs flex items-center justify-center">
                <AvatarWithFramePreview
                  photoUrl={userPhoto}
                  initials={userInitials}
                  frameId="sc-royal-crown-vip"
                  sizeClass="w-12 h-12"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">
                    Royal Tier · {selectedTier.monthlyDays}d
                  </span>
                  {vipExpiryText && currentVip >= selectedTier.level && (
                    <ShopCountdownBadge label={vipExpiryText} compact />
                  )}
                </div>
                <h3 className="text-lg font-black text-slate-900 leading-tight truncate">
                  {selectedTier.name}
                </h3>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-amber-200 text-amber-700 text-[11px] font-extrabold tabular-nums">
                    <IoisCoin3D variant="gold" size={13} />
                    {activePrice.toLocaleString()} Gold / mo
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                    +{selectedTier.dailyBonusCoins} Gold / day
                  </span>
                </div>
              </div>
            </div>

            {/* Tier Perks */}
            <div className="flex flex-wrap gap-1.5">
              {selectedTier.perks.map((perk) => (
                <span
                  key={perk}
                  className="text-[10.5px] font-bold px-2.5 py-1 rounded-full bg-white/90 text-slate-700 border border-amber-200/60"
                >
                  {perk}
                </span>
              ))}
            </div>

            {/* Primary Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleActivate(userId)}
                className={`flex-1 py-2.5 px-4 rounded-2xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  coinsBalance < activePrice
                    ? 'bg-rose-50 text-rose-600 border border-rose-200'
                    : 'bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105 text-slate-950 shadow-sm'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>
                  {busy
                    ? 'Processing...'
                    : coinsBalance < activePrice
                    ? `Need ${(activePrice - coinsBalance).toLocaleString()} Gold`
                    : currentVip >= selectedTier.level
                    ? `Extend VIP ${selectedTier.level} · ${activePrice.toLocaleString()} Gold`
                    : `Activate VIP ${selectedTier.level} · ${activePrice.toLocaleString()} Gold`}
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  soundFx.click();
                  setShowGiftModal((prev) => !prev);
                }}
                className="py-2.5 px-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-amber-200 text-amber-700 text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Gift className="w-4 h-4" />
                <span>Gift</span>
              </button>
            </div>
          </div>

          {/* Connected Live To Profile & Voice Room Strip */}
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Connected To Profile &amp; Voice Room
              </div>
              <span className="text-[10px] font-bold text-sky-600">Live Sync</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {/* Crown Frame Live Control */}
              <div className="rounded-2xl bg-white border border-slate-200/70 p-2.5 flex flex-col items-center text-center gap-1.5">
                <div className="w-11 h-11 flex items-center justify-center">
                  <AvatarWithFramePreview
                    photoUrl={userPhoto}
                    initials={userInitials}
                    frameId="sc-royal-crown-vip"
                    sizeClass="w-8 h-8"
                  />
                </div>
                <div className="text-[10.5px] font-extrabold text-slate-800 leading-tight">
                  Crown Frame
                </div>
                {crownExpiryText ? (
                  <ShopCountdownBadge label={crownExpiryText.replace(' left', '')} compact />
                ) : (
                  <span className="text-[9px] font-bold text-slate-400">VIP Unlock</span>
                )}
                <button
                  type="button"
                  disabled={frameBusy}
                  onClick={() => void handleToggleCrownFrame()}
                  className={`w-full py-1 rounded-xl text-[10px] font-extrabold transition cursor-pointer ${
                    activeCrownEquipped
                      ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      : 'bg-sky-500 text-white hover:bg-sky-600'
                  }`}
                >
                  {activeCrownEquipped ? 'Equipped' : 'Equip Live'}
                </button>
              </div>

              {/* VIP Profile Badge Status */}
              <div className="rounded-2xl bg-white border border-slate-200/70 p-2.5 flex flex-col items-center text-center gap-1.5 justify-between">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center ${
                    currentVip >= 1
                      ? 'bg-gradient-to-br from-amber-300 to-orange-400 text-slate-950 shadow-xs'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Crown className="w-5 h-5" />
                </div>
                <div className="text-[10.5px] font-extrabold text-slate-800 leading-tight">
                  VIP Badge
                </div>
                <span
                  className={`px-1.5 py-[2px] rounded-md text-[9px] font-black ${
                    currentVip >= 1
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {currentVip >= 1 ? `VIP ${currentVip} Live` : 'Locked'}
                </span>
                <div className="text-[9px] font-semibold text-slate-400 leading-tight">
                  Shows on Profile
                </div>
              </div>

              {/* VIP Title Sync Status */}
              <div className="rounded-2xl bg-white border border-slate-200/70 p-2.5 flex flex-col items-center text-center gap-1.5 justify-between">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center ${
                    currentVip >= 8
                      ? 'bg-gradient-to-br from-indigo-400 to-fuchsia-400 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {currentVip >= 8 ? (
                    <Sparkles className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div className="text-[10.5px] font-extrabold text-slate-800 leading-tight">
                  VIP 8 Title
                </div>
                <span
                  className={`px-1.5 py-[2px] rounded-md text-[9px] font-black ${
                    currentVip >= 8
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {currentVip >= 8 ? 'Unlocked' : 'Tier 8+'}
                </span>
                <div className="text-[9px] font-semibold text-slate-400 leading-tight">
                  Room &amp; Profile
                </div>
              </div>
            </div>
          </div>

          {/* Daily VIP Gold Check-In Card */}
          <div className="rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border border-emerald-200/80 p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xs font-black text-emerald-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Daily VIP Gold Check-In</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                Claimed <strong className="text-slate-900 tabular-nums">{daysClaimed}/30</strong> days ·{' '}
                <strong className="text-amber-600 tabular-nums">
                  +{(activeTierObj?.dailyBonusCoins ?? selectedTier.dailyBonusCoins)} Gold/day
                </strong>
              </p>
              <div className="h-1.5 w-full max-w-[200px] bg-white rounded-full overflow-hidden border border-emerald-200/70">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full"
                  style={{ width: `${Math.min(100, (daysClaimed / 30) * 100)}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={busy || currentVip < 1 || dailyAlreadyClaimed}
              onClick={() => void handleDailyClaim()}
              className={`px-4 py-2.5 rounded-2xl text-[11px] font-black shrink-0 transition cursor-pointer ${
                currentVip < 1 || dailyAlreadyClaimed
                  ? 'bg-white text-slate-400 border border-slate-200 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm'
              }`}
            >
              {currentVip < 1
                ? 'VIP Only'
                : dailyAlreadyClaimed
                ? 'Claimed'
                : 'Claim Gold'}
            </button>
          </div>

          {/* Gift VIP to Friend Picker */}
          {showGiftModal && (
            <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-amber-600" />
                  Gift VIP {selectedTier.level} to a Friend
                </h4>
                <button
                  type="button"
                  onClick={() => setShowGiftModal(false)}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                {leaderboard
                  .filter((p) => p.userId.toUpperCase() !== userId.toUpperCase())
                  .slice(0, 12)
                  .map((p) => (
                    <button
                      key={p.userId}
                      type="button"
                      onClick={() => setGiftTargetId(p.userId)}
                      className={`p-2 rounded-xl border flex items-center justify-between text-left cursor-pointer transition ${
                        giftTargetId === p.userId
                          ? 'bg-white border-amber-400 shadow-xs'
                          : 'bg-white/60 border-slate-200/70 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <LiveAnimatedAvatar
                          src={p.photoUrl}
                          alt={p.fullName}
                          seed={p.userId || p.fullName}
                          size={32}
                          isLive={p.online !== false}
                          level={p.level}
                          rank={p.rank}
                          showLiveDot
                        />
                        <div className="truncate">
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {p.fullName}
                          </div>
                          <div className="text-[10px] text-slate-400">Lv.{p.level}</div>
                        </div>
                      </div>
                      {giftTargetId === p.userId && (
                        <Check className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                    </button>
                  ))}
              </div>
              <button
                type="button"
                disabled={!giftTargetId || busy || coinsBalance < activePrice}
                onClick={() => void handleActivate(giftTargetId)}
                className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-xs font-black disabled:opacity-45 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  Send VIP {selectedTier.level} · {activePrice.toLocaleString()} Gold
                </span>
              </button>
            </div>
          )}

          {/* Pastel Privileges Grid */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              VIP Privileges
            </h4>
            <div className="grid grid-cols-4 gap-2">
              {PRIVILEGE_GRID.map((p) => {
                const selected = activePrivilege.label === p.label;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setActivePrivilege(p);
                    }}
                    className={`p-2.5 rounded-2xl border flex flex-col items-center text-center gap-1.5 transition cursor-pointer ${
                      selected
                        ? 'bg-amber-50 border-amber-300 shadow-xs'
                        : 'bg-slate-50/70 border-slate-100 hover:bg-slate-100/70'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/60 flex items-center justify-center text-lg shadow-xs">
                      {p.icon}
                    </div>
                    <span className="text-[10px] font-bold text-slate-700 leading-tight">
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 flex items-center gap-2">
              <span className="text-base shrink-0">{activePrivilege.icon}</span>
              <span>
                <strong className="text-slate-800">{activePrivilege.label}:</strong>{' '}
                {activePrivilege.desc}
              </span>
            </div>
          </div>

          <p className="pt-1 pb-3 text-center text-[10px] text-slate-400">
            VIP perks use strict Gold pricing with no extra free EXP. Equipped Crown frame syncs live to Profile &amp; Voice Room.
          </p>
        </div>
      </div>
    </div>
  );
};
