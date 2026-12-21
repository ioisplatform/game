import React, { useMemo, useState } from 'react';
import {
  Crown,
  Gift,
  Heart,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { GIFT_WALL_CATALOG } from '../../data/ioisEcosystemCatalog';
import { sendEcoGiftApi } from '../../services/ecosystemClient';
import { GamerProgressClient, GiftWallGiftItem } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { soundFx } from '../../utils/soundFx';

interface GiftWallAndSendDrawerProps {
  open: boolean;
  onClose: () => void;
  initialMode?: 'wall' | 'send';
  userId: string;
  targetUserId: string;
  targetName: string;
  roomId?: string;
  playerStats: GamerProgressClient | null;
  targetStats?: GamerProgressClient | null;
  onStatsUpdated: (next: GamerProgressClient) => void;
  onGiftSentSuccess?: (msg: string) => void;
}

const QUANTITIES = [1, 5, 10, 99] as const;

export const GiftWallAndSendDrawer: React.FC<GiftWallAndSendDrawerProps> = ({
  open,
  onClose,
  initialMode = 'wall',
  userId,
  targetUserId,
  targetName,
  roomId,
  playerStats,
  targetStats,
  onStatsUpdated,
  onGiftSentSuccess,
}) => {
  const [mode, setMode] = useState<'wall' | 'send'>(initialMode);
  const [giftTab, setGiftTab] = useState<'standard' | 'special' | 'vip'>('standard');
  const [selectedGiftId, setSelectedGiftId] = useState<string>(GIFT_WALL_CATALOG[0]?.id || 'gw_rose');
  const [quantity, setQuantity] = useState<number>(1);
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const wallSource = targetStats || playerStats;
  const wallProgress = (wallSource?.giftWallProgress || {}) as Record<
    string,
    { count: number; stars: number; lastReceivedAt?: string }
  >;
  const unlockedGifts = useMemo(
    () => Object.values(wallProgress).filter((v) => v.count > 0).length,
    [wallProgress]
  );
  const totalStars = useMemo(
    () => Object.values(wallProgress).reduce((sum, v) => sum + (v.stars || 0), 0),
    [wallProgress]
  );

  const visibleSendGifts = useMemo(() => {
    return GIFT_WALL_CATALOG.filter((g) => {
      if (giftTab === 'vip') return g.category === 'vip' || Boolean(g.vipRequired);
      if (giftTab === 'special') return g.category === 'special' || g.category === 'family' || g.category === 'event';
      return g.category === 'lottery' || g.category === 'blessing' || g.category === 'gallery' || g.category === 'endorse';
    });
  }, [giftTab]);

  const selectedGift: GiftWallGiftItem =
    GIFT_WALL_CATALOG.find((g) => g.id === selectedGiftId) || GIFT_WALL_CATALOG[0];

  if (!open) return null;

  const handleSend = async () => {
    if (!userId || !targetUserId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await sendEcoGiftApi({
        userId,
        targetUserId,
        giftId: selectedGift.id,
        count: quantity,
        anonymous,
        roomId,
      });
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        const isSelf = userId.toUpperCase() === targetUserId.toUpperCase();
        const msg = isSelf
          ? `🎁 Self-Gift ${selectedGift.icon} ${selectedGift.label} x${quantity} सफल! (+${res.charmsAwarded || 0} ✨ Charm)`
          : `🎁 ${selectedGift.icon} ${selectedGift.label} x${quantity} ${res.receiverName || targetName} को भेजा गया (+${res.charmsAwarded || 0} ✨)!`;
        setNotice({ text: msg, ok: true });
        onGiftSentSuccess?.(msg);
      } else {
        setNotice({ text: res.error || 'Gift भेजने में समस्या।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const isSelfTarget = userId.toUpperCase() === targetUserId.toUpperCase();

  return (
    <div className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-fuchsia-900/90 via-purple-900/90 to-slate-900 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-400 to-fuchsia-600 flex items-center justify-center shadow-lg">
              <Gift className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">
                {mode === 'wall'
                  ? `${wallSource?.fullName || targetName} · Gift Wall`
                  : isSelfTarget
                  ? 'Self-Gift (अपनी Charm बढ़ाएं ✨)'
                  : `Send Gift to ${targetName}`}
              </h2>
              <p className="text-xs text-slate-300 tabular-nums">
                {unlockedGifts}/{GIFT_WALL_CATALOG.length} Gifts Unlocked · {totalStars}/{GIFT_WALL_CATALOG.length * 3} ★ Stars
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/70 border border-amber-400/30 tabular-nums">
              <IoisCoin3D variant="gold" size={18} />
              <span className="text-xs font-extrabold text-amber-300">
                <AnimatedCounterTicker
                  value={playerStats?.coins || 0}
                  coinTier="gold"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-amber-300"
                />
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              aria-label="Close gifts"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="px-4 py-2.5 bg-slate-950/50 border-b border-white/10 flex items-center gap-2">
          <button
            onClick={() => setMode('wall')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition ${
              mode === 'wall' ? 'bg-pink-500 text-white' : 'bg-white/5 text-slate-300'
            }`}
          >
            🎁 Gift Wall ({unlockedGifts}/{GIFT_WALL_CATALOG.length})
          </button>
          <button
            onClick={() => setMode('send')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition ${
              mode === 'send' ? 'bg-amber-400 text-slate-950 font-black' : 'bg-white/5 text-slate-300'
            }`}
          >
            ✨ Send Gift Drawer
          </button>
        </div>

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

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {mode === 'wall' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {GIFT_WALL_CATALOG.map((g) => {
                const slot = wallProgress[g.id];
                const stars = slot?.stars || 0;
                const count = slot?.count || 0;
                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      setSelectedGiftId(g.id);
                      const isStd = g.category === 'lottery' || g.category === 'blessing' || g.category === 'gallery' || g.category === 'endorse';
                      setGiftTab(g.vipRequired || g.category === 'vip' ? 'vip' : isStd ? 'standard' : 'special');
                      setMode('send');
                    }}
                    className={`rounded-2xl p-3 border text-center transition ${
                      count > 0
                        ? 'bg-slate-800/80 border-pink-400/40'
                        : 'bg-slate-950/60 border-white/10 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-b from-white/15 to-slate-950/60 border border-white/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.35),0_6px_12px_rgba(2,6,23,0.45)] flex items-center justify-center text-3xl">
                      {g.icon}
                    </div>
                    <div className="text-[11px] font-extrabold mt-1.5 truncate">{g.label}</div>
                    <div className="flex justify-center gap-0.5 mt-1">
                      {[1, 2, 3].map((st) => (
                        <Star
                          key={st}
                          className={`w-3 h-3 ${
                            stars >= st ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                      {count > 0 ? `x${count}` : `${g.costCoins} IOIS`}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {[
                  { id: 'standard', label: 'Standard' },
                  { id: 'special', label: 'Special & Luxury' },
                  { id: 'vip', label: 'VIP Gifts 👑' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setGiftTab(t.id as any)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold ${
                      giftTab === t.id ? 'bg-white text-slate-950' : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {visibleSendGifts.map((g) => {
                  const selected = selectedGift.id === g.id;
                  return (
                    <button
                      key={g.id}
                      onClick={() => setSelectedGiftId(g.id)}
                      className={`rounded-2xl p-3 border text-center transition ${
                        selected
                          ? 'bg-pink-500/25 border-pink-400 shadow-lg'
                          : 'bg-slate-800/70 border-white/10 hover:bg-slate-800'
                      }`}
                    >
                      <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-b from-white/15 to-slate-950/60 border border-white/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.35),0_6px_12px_rgba(2,6,23,0.45)] flex items-center justify-center text-3xl">
                        {g.icon}
                      </div>
                      <div className="text-xs font-extrabold mt-1.5 truncate">{g.label}</div>
                      <div className="text-[11px] font-bold text-amber-300 mt-0.5 flex items-center justify-center gap-1 tabular-nums">
                        <IoisCoin3D variant="gold" size={14} /> {g.costCoins}
                      </div>
                      {g.vipRequired && (
                        <div className="text-[10px] text-fuchsia-300 font-bold">VIP {g.vipRequired}+</div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">Qty:</span>
                  {QUANTITIES.map((q) => (
                    <button
                      key={q}
                      onClick={() => setQuantity(q)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold ${
                        quantity === q ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      x{q}
                    </button>
                  ))}
                  <label className="ml-2 flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={anonymous}
                      onChange={(e) => setAnonymous(e.target.checked)}
                      className="rounded accent-pink-500"
                    />
                    Anonymous
                  </label>
                </div>

                <button
                  disabled={busy}
                  onClick={handleSend}
                  className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 text-slate-950 text-xs font-black flex items-center gap-2 hover:brightness-105 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  Send ({(selectedGift.costCoins * quantity).toLocaleString()} IOIS)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
