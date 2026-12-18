import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Gift,
  Send,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { VIP_TIERS } from '../../data/ioisEcosystemCatalog';
import { activateVipApi, claimVipDailyApi } from '../../services/ecosystemClient';
import { GamerProgressClient, LeaderboardEntryClient } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { soundFx } from '../../utils/soundFx';

interface VipCenterModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  playerStats: GamerProgressClient | null;
  leaderboard: LeaderboardEntryClient[];
  onStatsUpdated: (next: GamerProgressClient) => void;
}

const PRIVILEGE_GRID = [
  { icon: '👑', label: 'VIP Badge & Glow', desc: 'प्रोफाइल व लीडरबोर्ड पर एक्सक्लूसिव रॉयल चमक' },
  { icon: '💬', label: 'VIP Chat Bubble', desc: 'वॉइस रूम व चैट में प्रीमियम स्पीच बबल' },
  { icon: '🚀', label: 'Special Entrance', desc: 'रूम में एंट्री करते ही सभी को स्पेशल बैनर' },
  { icon: '🤫', label: 'Incognito Visit', desc: 'बिना विज़िटर फुटप्रिंट छोड़े प्रोफाइल देखें (VIP 6+)' },
  { icon: '🛡️', label: 'Anti-Kick Shield', desc: 'रूम से किक होने से अतिरिक्त सुरक्षा (VIP 10+)' },
  { icon: '📢', label: 'Broadcast Megaphone', desc: 'रूम व ग्लोबल सर्वर अनाउंसमेंट सुविधा (VIP 4+)' },
  { icon: '🎁', label: 'Exclusive VIP Gifts', desc: 'केवल VIP सदस्यों के लिए अनलॉक स्पेशल गिफ्ट्स' },
  { icon: '💰', label: 'Daily IOIS Bonus', desc: 'प्रतिदिन लॉगिन पर अतिरिक्त IOIS Coins (मासिक 3,000+ तक)' },
];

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
  const [payWith, setPayWith] = useState<'diamond_coins' | 'coins'>('diamond_coins');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const selectedTier = useMemo(
    () => VIP_TIERS.find((t) => t.level === selectedLevel) || VIP_TIERS[0],
    [selectedLevel]
  );

  const activePrice =
    payWith === 'diamond_coins'
      ? selectedTier.priceDiamondCoins ?? Math.max(10, Math.round(selectedTier.priceCoins / 10))
      : selectedTier.priceCoins;

  if (!open) return null;

  const handleActivate = async (targetUid?: string) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await activateVipApi(userId, selectedTier.level, targetUid, payWith);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        setShowGiftModal(false);
        setNotice({ text: res.message || `VIP ${selectedTier.level} सक्रिय हो गया!`, ok: true });
      } else {
        setNotice({ text: res.error || 'VIP सक्रिय नहीं हो सका।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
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
        setNotice({ text: `🎉 +${res.bonusCoins || 0} VIP Daily IOIS Coins क्लेम हुए!`, ok: true });
      } else {
        setNotice({ text: res.error || 'क्लेम करने में समस्या।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const daysClaimed = playerStats?.vipDailyDaysClaimed || 0;

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-950 border border-amber-400/25 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-600/30 via-slate-900 to-purple-900/40 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-500 to-orange-500 flex items-center justify-center shadow-lg">
              <Crown className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                IOIS Royal VIP Center
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950">
                  {currentVip > 0 ? `VIP ${currentVip} Active` : 'Free Tier'}
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                VIP 1–11 विशेषाधिकार, मासिक 3,000 IOIS Coins और मित्र को VIP उपहार भेजें
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/50 border border-cyan-400/35 tabular-nums">
              <IoisCoin3D variant="diamond" size={18} />
              <span className="text-xs font-extrabold text-cyan-300">
                {(playerStats?.diamondCoins ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/50 border border-amber-400/30 tabular-nums">
              <IoisCoin3D variant="gold" size={18} />
              <span className="text-xs font-extrabold text-amber-300">
                {(playerStats?.coins || 0).toLocaleString()}
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              aria-label="Close VIP"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notice */}
        {notice && (
          <div
            className={`mx-4 mt-3 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between ${
              notice.ok
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
            }`}
          >
            <span>{notice.text}</span>
            <button onClick={() => setNotice(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* VIP 1-11 Level Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {VIP_TIERS.map((tier) => {
              const selected = tier.level === selectedLevel;
              const unlocked = currentVip >= tier.level;
              return (
                <button
                  key={tier.level}
                  onClick={() => setSelectedLevel(tier.level)}
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap transition flex items-center gap-1.5 border ${
                    selected
                      ? `bg-gradient-to-r ${tier.accentGradient} text-slate-950 border-white/40 shadow-lg`
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>VIP {tier.level}</span>
                  {unlocked && <CheckCircle2 className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>

          {/* Hero Card */}
          <div
            className={`rounded-3xl p-5 bg-gradient-to-br ${selectedTier.accentGradient} text-slate-950 shadow-xl relative overflow-hidden`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <svg
                  viewBox="0 0 80 90"
                  className="w-14 h-16 shrink-0 drop-shadow-[0_8px_14px_rgba(2,6,23,0.45)]"
                  fill="none"
                  aria-label={`VIP ${selectedTier.level} Crest`}
                >
                  <defs>
                    <linearGradient id={`vipShieldRim_${selectedTier.level}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fffbeb" />
                      <stop offset="45%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#78350f" />
                    </linearGradient>
                    <radialGradient id={`vipShieldCore_${selectedTier.level}`} cx="38%" cy="30%" r="75%">
                      <stop offset="0%" stopColor="#312e81" />
                      <stop offset="65%" stopColor="#0f172a" />
                      <stop offset="100%" stopColor="#020617" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M40 7 L72 19 V44 C72 64 56 79 40 86 C24 79 8 64 8 44 V19 Z"
                    fill="#451a03"
                  />
                  <path
                    d="M40 4 L72 16 V41 C72 61 56 76 40 83 C24 76 8 61 8 41 V16 Z"
                    fill={`url(#vipShieldRim_${selectedTier.level})`}
                    stroke="#451a03"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M40 10 L66 20 V40 C66 56 53 69 40 75 C27 69 14 56 14 40 V20 Z"
                    fill={`url(#vipShieldCore_${selectedTier.level})`}
                    stroke="#fef08a"
                    strokeOpacity="0.6"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M27 33 L32 22 L40 28 L48 22 L53 33 Z"
                    fill={`url(#vipShieldRim_${selectedTier.level})`}
                  />
                  <text
                    x="40"
                    y="51"
                    textAnchor="middle"
                    fill="#fef08a"
                    fontSize="12"
                    fontWeight="900"
                    letterSpacing="1"
                  >
                    VIP {selectedTier.level}
                  </text>
                  <text
                    x="40"
                    y="62"
                    textAnchor="middle"
                    fill="#38bdf8"
                    fontSize="7"
                    fontWeight="900"
                    letterSpacing="1"
                  >
                    IOIS
                  </text>
                </svg>
                <div>
                  <div className="text-[11px] font-black uppercase tracking-widest opacity-80">
                    IOIS Exclusive Privilege Tier
                  </div>
                  <h3 className="text-2xl font-black mt-0.5">{selectedTier.name}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedTier.perks.map((perk) => (
                    <span
                      key={perk}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-950/20 text-slate-950 backdrop-blur-sm"
                    >
                      ✦ {perk}
                    </span>
                  ))}
                </div>
              </div>
              </div>

              <div className="bg-slate-950/85 text-white rounded-2xl p-4 min-w-[230px] border border-white/20">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] text-slate-300">Monthly Cost (30d)</span>
                  <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[10px] font-black">
                    <button
                      type="button"
                      onClick={() => setPayWith('diamond_coins')}
                      className={`px-2 py-0.5 rounded-md cursor-pointer ${
                        payWith === 'diamond_coins' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      Diamond
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayWith('coins')}
                      className={`px-2 py-0.5 rounded-md cursor-pointer ${
                        payWith === 'coins' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      Gold
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-1 tabular-nums">
                  <IoisCoin3D variant={payWith === 'diamond_coins' ? 'diamond' : 'gold'} size={22} />
                  <span
                    className={`text-xl font-black ${
                      payWith === 'diamond_coins' ? 'text-cyan-300' : 'text-amber-300'
                    }`}
                  >
                    {activePrice.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-400">
                    {payWith === 'diamond_coins' ? 'IOIS Diamond' : 'IOIS Gold'}
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    disabled={busy}
                    onClick={() => handleActivate(userId)}
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black hover:brightness-105 disabled:opacity-50"
                  >
                    {currentVip >= selectedTier.level ? 'Extend' : 'Activate'}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => setShowGiftModal(true)}
                    className="min-h-[42px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1"
                    title="Send VIP to Friend"
                  >
                    <Gift className="w-4 h-4" />
                    Gift
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Monthly 3,000 IOIS Coins Sign-In Tracker */}
          <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Daily VIP Check-In · Up to 3,000 IOIS Coins / Month
              </div>
              <p className="text-xs text-slate-300 mt-1">
                दिन क्लेम किए गए: <strong className="text-white tabular-nums">{daysClaimed}/30</strong> · प्रतिदिन{' '}
                <strong className="text-amber-300">+{selectedTier.dailyBonusCoins} IOIS Coins</strong>
              </p>
              <div className="mt-2 h-2 w-60 max-w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-500"
                  style={{ width: `${Math.min(100, (daysClaimed / 30) * 100)}%` }}
                />
              </div>
            </div>

            <button
              disabled={busy || currentVip < 1}
              onClick={handleDailyClaim}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-black disabled:opacity-40 hover:brightness-105 transition"
            >
              {currentVip < 1 ? 'VIP आवश्यक है' : 'Claim Daily IOIS'}
            </button>
          </div>

          {/* Privilege Icon Matrix */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
              VIP Privileges Showcase (Tap icon to inspect)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRIVILEGE_GRID.map((p) => {
                const selected = activePrivilege.label === p.label;
                return (
                  <button
                    key={p.label}
                    onClick={() => setActivePrivilege(p)}
                    className={`p-3 rounded-2xl border text-left transition min-h-[76px] ${
                      selected
                        ? 'bg-amber-400/15 border-amber-400/60'
                        : 'bg-slate-900 border-white/10 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-white/15 to-white/5 border border-white/20 shadow-[inset_0_1px_3px_rgba(255,255,255,0.35)] flex items-center justify-center text-2xl">
                      {p.icon}
                    </div>
                    <div className="text-xs font-bold text-white mt-2">{p.label}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200 flex items-center gap-2">
              <span className="text-lg">{activePrivilege.icon}</span>
              <span>
                <strong>{activePrivilege.label}:</strong> {activePrivilege.desc}
              </span>
            </div>
          </div>

          {/* Send VIP to Friend Picker */}
          {showGiftModal && (
            <div className="rounded-2xl bg-slate-900 border border-amber-400/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-300" />
                  मित्र को VIP {selectedTier.level} उपहार भेजें
                </h4>
                <button onClick={() => setShowGiftModal(false)} className="text-xs text-slate-400 hover:text-white">
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                {leaderboard
                  .filter((p) => p.userId.toUpperCase() !== userId.toUpperCase())
                  .slice(0, 12)
                  .map((p) => (
                    <button
                      key={p.userId}
                      onClick={() => setGiftTargetId(p.userId)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-left ${
                        giftTargetId === p.userId
                          ? 'bg-amber-400/20 border-amber-400'
                          : 'bg-slate-950/60 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold">
                          {p.photoUrl ? (
                            <img src={p.photoUrl} alt={p.fullName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : (
                            p.fullName.slice(0, 1)
                          )}
                        </div>
                        <div className="truncate">
                          <div className="text-xs font-bold truncate">{p.fullName}</div>
                          <div className="text-[10px] text-slate-400">Lv.{p.level}</div>
                        </div>
                      </div>
                      {giftTargetId === p.userId && <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />}
                    </button>
                  ))}
              </div>
              <button
                disabled={!giftTargetId || busy}
                onClick={() => handleActivate(giftTargetId)}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black disabled:opacity-40 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Send VIP {selectedTier.level} ({activePrice.toLocaleString()}{' '}
                {payWith === 'diamond_coins' ? 'Diamond' : 'Gold'})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
