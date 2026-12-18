import React, { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  HelpCircle,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  EVENT_CENTER_ITEMS,
  EventCenterItem,
  GOLD_RECHARGE_PACKS,
  OFFICIAL_UPI_RECEIVER,
  RANKING_RULES_SECTIONS,
} from '../../data/playCountries';
import { GamerProgressClient } from '../../types/playHub';
import { getAuthHeaders } from '../../services/userService';
import { submitCoinBuyOrderApi } from '../../services/coinsClient';
import { compressImageFileToDataUrl } from '../../utils/imageCompress';
import { soundFx } from '../../utils/soundFx';
import { IoisCoin3D, IoisCoinStack3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';

interface EventCenterSectionProps {
  playerStats: GamerProgressClient | null;
  onClaimed: (updatedProgress: GamerProgressClient, msg: string) => void;
  onOpenShop: () => void;
  onOpenWeeklyRewards?: () => void;
}

export const EventCenterSection: React.FC<EventCenterSectionProps> = ({
  playerStats,
  onClaimed,
  onOpenShop,
  onOpenWeeklyRewards,
}) => {
  const [selectedEvent, setSelectedEvent] = useState<EventCenterItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const claimedSet = new Set(playerStats?.claimedEvents || []);
  const bonusEvents = EVENT_CENTER_ITEMS.filter((e) => e.section === 'bonus');
  const recommendEvents = EVENT_CENTER_ITEMS.filter((e) => e.section === 'recommend');

  const handleClaimEvent = async (ev: EventCenterItem) => {
    if (!playerStats?.userId) return;
    setBusyId(ev.id);
    setNotice(null);
    try {
      const res = await fetch('/api/gaming/events/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: playerStats.userId, eventId: ev.id }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setNotice(data?.error || 'इवेंट बोनस क्लेम नहीं हो सका।');
        return;
      }
      soundFx.win();
      setNotice(`🎉 ${ev.title}: +${data.rewardCoins} IOIS Coins क्रेडिट हुए!`);
      onClaimed(data.progress, `🎉 ${ev.title} से +${data.rewardCoins} IOIS Coins मिले!`);
    } catch {
      setNotice('नेटवर्क त्रुटि, कृपया पुनः प्रयास करें।');
    } finally {
      setBusyId(null);
    }
  };

  const renderCard = (ev: EventCenterItem) => {
    const isClaimed = claimedSet.has(ev.id);
    return (
      <button
        key={ev.id}
        type="button"
        onClick={() => {
          soundFx.click();
          setSelectedEvent(ev);
        }}
        className="text-left group cursor-pointer space-y-1.5"
      >
        <div
          className={`relative overflow-hidden rounded-2xl aspect-[16/9] bg-gradient-to-br ${ev.gradient} p-3 flex flex-col justify-between border border-white/15 shadow-md group-hover:scale-[1.02] transition`}
        >
          {/* Corner Ribbon */}
          <span
            className={`absolute top-2 -left-6 w-24 text-center -rotate-45 py-0.5 text-[9px] font-black text-white uppercase shadow ${ev.ribbonColor}`}
          >
            {ev.ribbon}
          </span>

          <div className="flex justify-end">
            {isClaimed ? (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/90 text-slate-950 text-[9px] font-black inline-flex items-center gap-0.5">
                <CheckCircle2 className="w-2.5 h-2.5" /> Claimed
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-amber-400/90 text-slate-950 text-[9px] font-black tabular-nums inline-flex items-center gap-1">
                <IoisCoin3D variant="gold" size={12} /> +{ev.rewardCoins} IOIS
              </span>
            )}
          </div>

          <div className="flex items-end justify-between gap-2 mt-auto">
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-black text-white leading-snug drop-shadow break-words">
                {ev.title}
              </div>
              <div className="text-[9.5px] text-white/85 font-semibold leading-snug break-words mt-0.5">{ev.subtitle}</div>
            </div>
            <span className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 shadow-[inset_0_2px_5px_rgba(255,255,255,0.45),0_6px_14px_rgba(2,6,23,0.4)] flex items-center justify-center text-2xl shrink-0 leading-none">
              {ev.icon}
            </span>
          </div>
        </div>
        <div className="text-[11px] font-bold text-slate-200 leading-snug break-words px-0.5">{ev.title}</div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {notice && (
        <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs font-black text-emerald-200 text-center">
          {notice}
        </div>
      )}

      {/* Bonus Section */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Bonus Events
        </h4>
        <div className="grid grid-cols-2 gap-3">{bonusEvents.map(renderCard)}</div>
      </div>

      {/* Recommend Section */}
      <div className="space-y-2.5 pt-1">
        <h4 className="text-xs font-black text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5" /> Recommend Live Shows
        </h4>
        <div className="grid grid-cols-2 gap-3">{recommendEvents.map(renderCard)}</div>
      </div>

      {/* Selected Event Detail Drawer */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedEvent(null);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border-2 border-amber-400/50 p-5 text-white space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-3xl">{selectedEvent.icon}</span>
                <div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black uppercase">
                    {selectedEvent.ribbon}
                  </span>
                  <h4 className="text-base font-black text-white mt-0.5">{selectedEvent.title}</h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedEvent.description}</p>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-around text-center">
              <div>
                <div className="text-[10px] text-slate-400">IOIS Coins</div>
                <div className="text-sm font-black text-amber-300 inline-flex items-center gap-1 tabular-nums">
                  <IoisCoin3D variant="gold" size={16} /> +{selectedEvent.rewardCoins}
                </div>
              </div>
              {selectedEvent.rewardCharms > 0 && (
                <div>
                  <div className="text-[10px] text-slate-400">Charms</div>
                  <div className="text-sm font-black text-pink-300">+{selectedEvent.rewardCharms} ✨</div>
                </div>
              )}
              {selectedEvent.rewardTokens && (
                <div>
                  <div className="text-[10px] text-slate-400">Tokens</div>
                  <div className="text-sm font-black text-cyan-300">+{selectedEvent.rewardTokens} 🎟️</div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {selectedEvent.actionType === 'shop' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEvent(null);
                    onOpenShop();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  Open IOIS Coins Shop
                </button>
              )}
              {selectedEvent.actionType === 'weekly' && onOpenWeeklyRewards && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEvent(null);
                    onOpenWeeklyRewards();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-xs font-black cursor-pointer"
                >
                  7-Day Rewards
                </button>
              )}
              <button
                type="button"
                disabled={busyId === selectedEvent.id || claimedSet.has(selectedEvent.id)}
                onClick={() => void handleClaimEvent(selectedEvent)}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
              >
                {claimedSet.has(selectedEvent.id)
                  ? 'Bonus Claimed ✓'
                  : busyId === selectedEvent.id
                  ? 'Claiming...'
                  : 'Claim Event Bonus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const RankingRulesView: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
      <div className="flex items-center gap-2">
        <HelpCircle className="w-4 h-4 text-amber-400" />
        <h4 className="text-sm font-black text-white">IOIS Ranking Rules</h4>
      </div>
      <button
        type="button"
        onClick={onBack}
        className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black text-amber-300 cursor-pointer"
      >
        ← Back to Rankings
      </button>
    </div>

    <div className="space-y-4">
      {RANKING_RULES_SECTIONS.map((sec) => (
        <div key={sec.title} className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
          <h5 className="text-sm font-black text-amber-300">{sec.title}</h5>
          <div className="space-y-1 text-xs text-slate-300 leading-relaxed">
            {sec.items.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

interface GoldRechargeSectionProps {
  playerStats: GamerProgressClient | null;
  onRecharged: (updatedProgress: GamerProgressClient, msg: string) => void;
}

export const GoldRechargeSection: React.FC<GoldRechargeSectionProps> = ({
  playerStats,
  onRecharged,
}) => {
  const [confirmPack, setConfirmPack] = useState<(typeof GOLD_RECHARGE_PACKS)[number] | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [isUploadingShot, setIsUploadingShot] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const shotInputRef = useRef<HTMLInputElement | null>(null);

  const handlePickScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('कृपया JPG / PNG / WebP स्क्रीनशॉट चुनें।');
      return;
    }
    setIsUploadingShot(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth: 1080,
        maxHeight: 1400,
        maxBytes: 300 * 1024,
        initialQuality: 0.85,
      });
      setScreenshotUrl(compressed);
      soundFx.click();
    } catch {
      setErrorMsg('स्क्रीनशॉट पढ़ने में त्रुटि आई।');
    } finally {
      setIsUploadingShot(false);
    }
  };

  const handleRecharge = async (pack: (typeof GOLD_RECHARGE_PACKS)[number]) => {
    if (!playerStats?.userId) return;
    const cleanUtr = utrInput.trim().toUpperCase();
    if (!/^[A-Za-z0-9_-]{6,36}$/.test(cleanUtr)) {
      setErrorMsg(`कृपया ${OFFICIAL_UPI_RECEIVER.upiId} (${OFFICIAL_UPI_RECEIVER.payeeName}) पर भुगतान के बाद सही UTR नंबर दर्ज करें।`);
      return;
    }
    if (!screenshotUrl) {
      setErrorMsg('कृपया भुगतान का स्क्रीनशॉट अपलोड करें ताकि एडमिन पैनल में देखकर तुरंत Coins ट्रांसफर कर सकें।');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const data = await submitCoinBuyOrderApi({
        userId: playerStats.userId,
        packId: pack.id,
        utr: cleanUtr,
        screenshotUrl,
      });
      if (!data?.success) {
        setErrorMsg(data?.error || 'रिक्वेस्ट विफल रही।');
        return;
      }
      soundFx.win();
      setConfirmPack(null);
      setUtrInput('');
      setScreenshotUrl('');
      onRecharged(
        data.progress || playerStats,
        data.message ||
          `✅ पेमेंट रिक्वेस्ट सबमिट! Admin ${OFFICIAL_UPI_RECEIVER.upiId} पर वेरिफाई करते ही ${pack.gold} ${pack.tierLabel} तुरंत ट्रांसफर होंगे।`
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क नहीं हो सका।');
    } finally {
      setBusy(false);
    }
  };

  const getPackCardStyle = (tier: 'silver' | 'gold' | 'diamond') => {
    if (tier === 'silver') {
      return {
        bg: 'from-slate-500 via-slate-600 to-slate-800 border-slate-300/60',
        btnText: 'text-slate-900',
        badge: 'text-slate-100',
      };
    }
    if (tier === 'diamond') {
      return {
        bg: 'from-sky-500 via-blue-600 to-indigo-800 border-cyan-300/60',
        btnText: 'text-blue-700',
        badge: 'text-cyan-100',
      };
    }
    return {
      bg: 'from-amber-500 via-orange-500 to-rose-600 border-amber-300/60',
      btnText: 'text-orange-700',
      badge: 'text-amber-100',
    };
  };

  return (
    <div className="space-y-3.5">
      {/* Balance Bar + 3D IOIS Coin Tiers Showcase */}
      <div className="px-3.5 py-2.5 rounded-2xl bg-slate-900 border border-amber-400/35 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black text-slate-200">IOIS Multi-Coin Wallet:</span>
          <span className="text-[11px] font-bold text-emerald-300">
            Official UPI: <strong className="font-mono">{OFFICIAL_UPI_RECEIVER.upiId}</strong>
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-white/10 text-center">
          <div className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl bg-slate-950/70 border border-slate-700/70">
            <div className="flex items-center gap-1">
              <IoisCoin3D variant="silver" size={18} />
              <span className="text-xs font-black text-white tabular-nums">
                <AnimatedCounterTicker
                  value={playerStats?.silverCoins ?? 0}
                  coinTier="silver"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-slate-200"
                />
              </span>
            </div>
            <span className="text-[9.5px] font-black text-slate-300 leading-tight break-words">IOIS Silver</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl bg-slate-950/70 border border-amber-500/40">
            <div className="flex items-center gap-1">
              <IoisCoin3D variant="gold" size={18} />
              <span className="text-xs font-black text-amber-300 tabular-nums">
                <AnimatedCounterTicker
                  value={playerStats?.coins ?? 0}
                  coinTier="gold"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-amber-300"
                />
              </span>
            </div>
            <span className="text-[9.5px] font-black text-amber-200 leading-tight break-words">IOIS Gold</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl bg-slate-950/70 border border-sky-400/40">
            <div className="flex items-center gap-1">
              <IoisCoin3D variant="diamond" size={18} />
              <span className="text-xs font-black text-cyan-300 tabular-nums">
                <AnimatedCounterTicker
                  value={playerStats?.diamondCoins ?? 0}
                  coinTier="diamond"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-cyan-300"
                />
              </span>
            </div>
            <span className="text-[9.5px] font-black text-cyan-200 leading-tight break-words">IOIS Diamond</span>
          </div>
        </div>
      </div>

      {/* First Recharge Benefits Banner */}
      <div className="relative overflow-hidden rounded-2xl p-4 bg-gradient-to-r from-[#22d3ee] via-[#0ea5e9] to-[#14b8a6] text-white shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="text-base font-black leading-tight drop-shadow">
              First Recharge Benefits
            </div>
            <div className="text-xs font-bold text-cyan-50">
              Gold Gifts, Silver Giftcards &amp; Diamond VIP — Admin Verified on {OFFICIAL_UPI_RECEIVER.upiId}
            </div>
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-white/25 text-[10px] font-black">
              {playerStats?.firstRechargeClaimed
                ? '✓ First Recharge Bonus Claimed'
                : 'Recharge 600 IOIS Gold or more to unlock +600 Bonus!'}
            </div>
          </div>
          <div className="shrink-0">
            <IoisCoin3D variant="diamond" size={44} />
          </div>
        </div>
      </div>

      {/* 9-Pack 3D IOIS Coins Grid (Silver -> Gold -> Diamond) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {GOLD_RECHARGE_PACKS.map((pack, idx) => {
          const style = getPackCardStyle(pack.tier);
          const packLevel = Math.min(6, Math.max(1, (idx % 3) * 2 + 2)) as 1 | 2 | 3 | 4 | 5 | 6;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => {
                soundFx.click();
                setErrorMsg('');
                setScreenshotUrl('');
                setConfirmPack(pack);
              }}
              className={`relative overflow-hidden rounded-2xl p-3 bg-gradient-to-b ${style.bg} border text-white text-center shadow-lg hover:brightness-105 active:scale-95 transition cursor-pointer flex flex-col items-center justify-between gap-1.5 min-h-[144px]`}
            >
              <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-24 h-12 rounded-full bg-white/20 blur-xl" />
              <div className="relative flex items-center justify-center mt-0.5">
                <IoisCoinStack3D tier={pack.tier} packLevel={packLevel} size={64} />
              </div>
              <div className={`text-[10px] font-black uppercase tracking-wider ${style.badge}`}>
                {pack.tierLabel}
                {pack.broadcast ? ' · Broadcast' : ''}
              </div>
              <div className="text-xs sm:text-sm font-black tabular-nums leading-tight">
                {pack.gold.toLocaleString()} Coins
              </div>
              <span className={`w-full py-1.5 rounded-full bg-white ${style.btnText} text-xs font-black shadow-sm tabular-nums`}>
                ₹{pack.inr}
              </span>
            </button>
          );
        })}
      </div>

      {/* Rules Footer */}
      <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800 text-[10.5px] text-slate-400 space-y-1 leading-relaxed">
        <p>1. केवल आधिकारिक UPI ({OFFICIAL_UPI_RECEIVER.upiId} · {OFFICIAL_UPI_RECEIVER.payeeName}) पर भुगतान करें और Screenshot + UTR सबमिट करें।</p>
        <p>2. Admin Verification के तुरंत बाद Coins आपके वॉलेट में ट्रांसफर हो जाते हैं।</p>
        <p>3. Gold (Gifts), Silver (Family/Giftcards) व Diamond (VIP/Mounts) अलग-अलग कार्य करते हैं।</p>
      </div>

      {/* Confirm Recharge Popup with Mandatory UTR + Screenshot Upload */}
      {confirmPack && (
        <div
          className="fixed inset-0 z-[125] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmPack(null);
          }}
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-900 border-2 border-amber-400/60 p-5 text-white space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-black text-amber-300 flex items-center gap-1.5">
                <Crown className="w-4 h-4" /> Pay &amp; Verify IOIS Coins
              </h4>
              <button
                type="button"
                onClick={() => setConfirmPack(null)}
                className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-center flex flex-col items-center">
              <IoisCoinStack3D tier={confirmPack.tier} packLevel={4} size={56} />
              <div className="text-lg font-black text-amber-300 tabular-nums">
                {confirmPack.gold.toLocaleString()} {confirmPack.tierLabel}
              </div>
              <div className="text-xs text-emerald-300 font-bold">
                Pay ₹{confirmPack.inr} · +{confirmPack.charms} Charms Bonus
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-amber-400/35 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] text-slate-400">Official UPI ({OFFICIAL_UPI_RECEIVER.payeeName})</div>
                  <div className="text-sm font-black font-mono text-amber-300 select-all">
                    {OFFICIAL_UPI_RECEIVER.upiId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(OFFICIAL_UPI_RECEIVER.upiId);
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 1600);
                    } catch {}
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[10.5px] font-black flex items-center gap-1 cursor-pointer"
                >
                  {copiedUpi ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <a
                href={`upi://pay?pa=${encodeURIComponent(OFFICIAL_UPI_RECEIVER.upiId)}&pn=${encodeURIComponent(
                  OFFICIAL_UPI_RECEIVER.payeeName
                )}&am=${confirmPack.inr}&cu=INR`}
                className="block w-full py-2 rounded-lg bg-emerald-500 text-slate-950 text-center text-[11px] font-black"
              >
                Open UPI App &amp; Pay ₹{confirmPack.inr}
              </a>
            </div>

            <div className="space-y-2 text-xs">
              <input
                type="text"
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                placeholder="Required: 12-Digit UPI / UTR Ref No."
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white outline-none focus:border-amber-400"
              />

              <input
                ref={shotInputRef}
                type="file"
                accept="image/*"
                onChange={handlePickScreenshot}
                className="hidden"
              />
              {screenshotUrl ? (
                <div className="p-2 rounded-xl bg-slate-950 border border-emerald-400/50 flex items-center gap-3">
                  <img
                    src={screenshotUrl}
                    alt="Payment Screenshot"
                    className="w-12 h-14 rounded-lg object-cover border border-white/20"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-black text-emerald-300">✓ Screenshot Attached</div>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => shotInputRef.current?.click()}
                        className="text-[10px] font-bold text-sky-300 underline cursor-pointer"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => setScreenshotUrl('')}
                        className="text-[10px] font-bold text-rose-300 flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isUploadingShot}
                  onClick={() => shotInputRef.current?.click()}
                  className="w-full py-3 rounded-xl border-2 border-dashed border-sky-400/50 bg-sky-500/10 text-sky-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isUploadingShot ? 'Uploading...' : '📸 Upload Payment Screenshot *'}</span>
                </button>
              )}
            </div>

            {errorMsg && <div className="text-xs font-bold text-rose-400">{errorMsg}</div>}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmPack(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || isUploadingShot}
                onClick={() => void handleRecharge(confirmPack)}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Submitting...' : 'Submit for Admin Verify'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
