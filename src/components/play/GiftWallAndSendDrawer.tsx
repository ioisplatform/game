import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Crown,
  HelpCircle,
  Lock,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { GIFT_WALL_CATALOG } from '../../data/ioisEcosystemCatalog';
import { sendEcoGiftApi } from '../../services/ecosystemClient';
import {
  GamerProgressClient,
  GiftWallGiftItem,
  ReceivedGiftRecord,
} from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { GiftAboutView } from './GiftAboutView';
import { GiftRecordView } from './GiftRecordView';
import { soundFx } from '../../utils/soundFx';
import { emitGiftFx, emitLiveToast } from '../../utils/celebrationBus';
import giftWallHeaderBg from '../../assets/images/gift_wall_header_bg_1798085386991.jpg';
import giftShieldEmblem from '../../assets/images/gift_shield_emblem_1798085386945.jpg';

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

type ScreenView = 'main' | 'about' | 'history';
type MainTab = 'wall' | 'badge' | 'received';

const QUANTITIES = [1, 5, 10, 99] as const;

const FALLBACK_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#bae6fd"/><circle cx="40" cy="30" r="14" fill="#334155"/><path d="M16 70c2-16 14-24 24-24s22 8 24 24" fill="#1e293b"/></svg>'
  );

const BADGE_COLLECTIONS: Array<{
  id: string;
  title: string;
  icon: string;
  category: GiftWallGiftItem['category'];
  accent: string;
}> = [
  { id: 'col_blessing', title: 'Sweet Blessings', icon: '🌹', category: 'blessing', accent: 'from-rose-500/25 to-pink-500/10' },
  { id: 'col_gallery', title: 'Art Gallery', icon: '🦋', category: 'gallery', accent: 'from-sky-500/25 to-indigo-500/10' },
  { id: 'col_endorse', title: 'Stage Stars', icon: '🎙️', category: 'endorse', accent: 'from-amber-500/25 to-orange-500/10' },
  { id: 'col_lottery', title: 'Lucky Charms', icon: '🍀', category: 'lottery', accent: 'from-emerald-500/25 to-teal-500/10' },
  { id: 'col_event', title: 'Grand Events', icon: '🎆', category: 'event', accent: 'from-orange-500/25 to-rose-500/10' },
  { id: 'col_family', title: 'Family Pride', icon: '🏛️', category: 'family', accent: 'from-teal-500/25 to-cyan-500/10' },
  { id: 'col_special', title: 'Luxury Specials', icon: '🚀', category: 'special', accent: 'from-violet-500/25 to-fuchsia-500/10' },
  { id: 'col_vip', title: 'Royal VIP', icon: '👑', category: 'vip', accent: 'from-amber-400/30 to-rose-500/15' },
];

function computePreviewStars(count: number): number {
  if (count >= 30) return 3;
  if (count >= 10) return 2;
  if (count >= 1) return 1;
  return 0;
}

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
  const [view, setView] = useState<ScreenView>('main');
  const [activeTab, setActiveTab] = useState<MainTab>('wall');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sheetGiftId, setSheetGiftId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  // Luxury-first sorting to match the iconic Gift Wall screenshot layout
  const sortedCatalog = useMemo(
    () => [...GIFT_WALL_CATALOG].sort((a, b) => b.costCoins - a.costCoins),
    []
  );

  useEffect(() => {
    if (open) {
      setView('main');
      setActiveTab('wall');
      setSelectedCategory('all');
      setNotice(null);
      setQuantity(1);
      if (initialMode === 'send') {
        setSheetGiftId(sortedCatalog[sortedCatalog.length - 1]?.id || 'rose');
      } else {
        setSheetGiftId(null);
      }
    }
  }, [open, initialMode, sortedCatalog]);

  const wallSource = targetStats || playerStats;
  const wallProgress = (wallSource?.giftWallProgress || {}) as Record<
    string,
    { count: number; stars: number }
  >;
  const receivedRecords: ReceivedGiftRecord[] = wallSource?.giftsReceived || [];
  const sentRecords = playerStats?.giftsSent || [];

  // Map top sender per giftId for corner avatar badge (Rule 07)
  const topSenderByGift = useMemo(() => {
    const map = new Map<string, { name: string; count: number; userId: string }>();
    const counts = new Map<string, Map<string, { name: string; count: number; userId: string }>>();
    for (const r of receivedRecords) {
      if (!r.giftId || !r.fromUserId) continue;
      if (!counts.has(r.giftId)) counts.set(r.giftId, new Map());
      const byUser = counts.get(r.giftId)!;
      const key = r.fromUserId.toUpperCase();
      const prev = byUser.get(key) || { name: r.fromName || key, count: 0, userId: key };
      prev.count += 1;
      byUser.set(key, prev);
    }
    for (const [giftId, byUser] of counts.entries()) {
      let best: { name: string; count: number; userId: string } | null = null;
      for (const entry of byUser.values()) {
        if (!best || entry.count >= best.count) best = entry;
      }
      if (best) map.set(giftId, best);
    }
    return map;
  }, [receivedRecords]);

  // Top senders overall for Received tab
  const topOverallSenders = useMemo(() => {
    const agg = new Map<string, { userId: string; name: string; coins: number; count: number }>();
    for (const r of receivedRecords) {
      const key = (r.fromUserId || 'ANON').toUpperCase();
      const prev = agg.get(key) || { userId: key, name: r.fromName || key, coins: 0, count: 0 };
      prev.coins += Number(r.costCoins || 0);
      prev.count += 1;
      agg.set(key, prev);
    }
    return Array.from(agg.values())
      .sort((a, b) => b.coins - a.coins || b.count - a.count)
      .slice(0, 6);
  }, [receivedRecords]);

  const unlockedGifts = useMemo(
    () => Object.values(wallProgress).filter((v) => v.count > 0).length,
    [wallProgress]
  );
  const totalStars = useMemo(
    () => Object.values(wallProgress).reduce((sum, v) => sum + (v.stars || 0), 0),
    [wallProgress]
  );
  const maxStars = GIFT_WALL_CATALOG.length * 3;
  const userVip = playerStats?.vipLevel || 0;
  const coinsBalance = playerStats?.coins ?? 0;
  const charmsTotal = wallSource?.charms || 0;
  const charmLevel = Math.floor(charmsTotal / 1000);
  const charmInLevel = charmsTotal % 1000;
  const charmNeeded = Math.max(0, 1000 - charmInLevel);
  const charmPct = Math.min(100, Math.round((charmInLevel / 1000) * 100));

  const visibleWallGifts = useMemo(() => {
    if (selectedCategory === 'all') return sortedCatalog;
    return sortedCatalog.filter((g) => g.category === selectedCategory);
  }, [sortedCatalog, selectedCategory]);

  const sheetGift = useMemo(
    () => (sheetGiftId ? GIFT_WALL_CATALOG.find((g) => g.id === sheetGiftId) || null : null),
    [sheetGiftId]
  );

  if (!open) return null;

  const isSelfTarget = userId.toUpperCase() === targetUserId.toUpperCase();
  const displayName = wallSource?.fullName || targetName || 'IOIS Player';
  const displayPhoto = wallSource?.photoUrl?.trim() || FALLBACK_AVATAR;

  const triggerPreviewFx = (gift: GiftWallGiftItem, qty: number) => {
    soundFx.win();
    emitGiftFx({
      giftId: gift.id,
      giftLabel: gift.label,
      giftIcon: gift.icon,
      count: qty,
      costCoins: gift.costCoins,
      senderName: playerStats?.fullName || 'You',
      receiverName: isSelfTarget ? displayName : targetName,
      isAnonymous: anonymous,
      isPreview: true,
    });
  };

  const handleSend = async (giftToSend: GiftWallGiftItem, qty: number) => {
    if (!userId || !targetUserId || busy) return;
    const cost = giftToSend.costCoins * qty;
    if (giftToSend.vipRequired && userVip < giftToSend.vipRequired) {
      setSheetGiftId(giftToSend.id);
      setNotice({
        text: `Requires VIP ${giftToSend.vipRequired}+ to send ${giftToSend.label}.`,
        ok: false,
      });
      return;
    }
    if (coinsBalance < cost) {
      setSheetGiftId(giftToSend.id);
      setNotice({
        text: `Need ${(cost - coinsBalance).toLocaleString()} more Gold to send ${giftToSend.label}.`,
        ok: false,
      });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const res = await sendEcoGiftApi({
        userId,
        targetUserId,
        giftId: giftToSend.id,
        count: qty,
        anonymous,
        roomId,
      });
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        const rName = res.receiverName || targetName;
        emitGiftFx({
          giftId: giftToSend.id,
          giftLabel: giftToSend.label,
          giftIcon: giftToSend.icon,
          count: qty,
          costCoins: giftToSend.costCoins,
          senderName: playerStats?.fullName || 'You',
          receiverName: isSelfTarget ? displayName : rName,
          charmsAwarded: res.charmsAwarded || 0,
          isAnonymous: anonymous,
        });
        const leftCoins = Number(res.progress.coins ?? 0).toLocaleString();
        const msg = isSelfTarget
          ? `Lit ${giftToSend.label} ×${qty} (+${res.charmsAwarded || 0} Charm) · Left: ${leftCoins} Gold`
          : `Sent ${giftToSend.label} ×${qty} to ${rName} (+${res.charmsAwarded || 0} Charm) · Left: ${leftCoins} Gold`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({
          kind: 'gift',
          title: 'Gift Sent!',
          message: msg,
        });
        onGiftSentSuccess?.(msg);
      } else {
        setNotice({ text: res.error || 'Could not send gift.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[460px] sm:max-w-xl h-[96dvh] sm:h-[90vh] flex flex-col rounded-t-[26px] sm:rounded-[26px] overflow-hidden shadow-2xl border border-white/10 bg-[#121326]">
        {view === 'about' ? (
          <GiftAboutView onBack={() => setView('main')} />
        ) : view === 'history' ? (
          <GiftRecordView
            onBack={() => setView('main')}
            userName={displayName}
            userPhotoUrl={wallSource?.photoUrl}
            sentRecords={sentRecords}
            receivedRecords={receivedRecords}
          />
        ) : (
          <div className="relative flex flex-col h-full bg-[#121326] text-white overflow-hidden">
            {/* Subtle Cosmic Arc Header Backdrop */}
            <img
              src={giftWallHeaderBg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute top-0 inset-x-0 w-full h-72 object-cover object-top opacity-90"
            />
            <div className="pointer-events-none absolute top-0 inset-x-0 h-72 bg-gradient-to-b from-transparent via-[#121326]/40 to-[#121326]" />

            {/* Top Bar */}
            <div className="relative z-10 px-3 pt-2.5 pb-1.5 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Gift"
                className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="text-[16.5px] font-bold tracking-tight text-white">Gift</h2>
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setView('about');
                }}
                aria-label="About Gift"
                className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white/90 transition cursor-pointer"
              >
                <HelpCircle className="w-[21px] h-[21px]" />
              </button>
            </div>

            {/* Scrollable Main Content */}
            <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain custom-scrollbar">
              {/* Profile Row + History Button */}
              <div className="px-4 pt-3 pb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={displayPhoto}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (e.currentTarget.src !== FALLBACK_AVATAR) {
                        e.currentTarget.src = FALLBACK_AVATAR;
                      }
                    }}
                    className="w-11 h-11 rounded-full object-cover object-top border border-white/25 bg-sky-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[15.5px] font-bold text-white truncate">{displayName}</div>
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-semibold tabular-nums">
                      <IoisCoin3D variant="gold" size={12} />
                      <AnimatedCounterTicker
                        value={coinsBalance}
                        coinTier="gold"
                        isReady={Boolean(playerStats)}
                        deltaClassName="text-amber-300"
                      />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setView('history');
                  }}
                  className="px-4 py-1.5 rounded-full border border-white/25 bg-white/[0.06] hover:bg-white/[0.12] text-[12px] font-semibold text-white/95 transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  History
                </button>
              </div>

              {/* Star & Charm Progress Card with Metallic Shield Emblem */}
              <div className="mx-3.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/[0.09] px-4 pt-3.5 pb-3 relative overflow-hidden">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-8 sm:gap-11">
                    <div>
                      <div className="text-[20px] font-extrabold text-white tabular-nums leading-none">
                        {unlockedGifts}
                        <span className="text-[13px] font-medium text-slate-400">
                          /{GIFT_WALL_CATALOG.length}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">Gift</div>
                    </div>
                    <div>
                      <div className="text-[20px] font-extrabold text-white tabular-nums leading-none">
                        {totalStars}
                        <span className="text-[13px] font-medium text-slate-400">/{maxStars}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">Star</div>
                    </div>
                  </div>

                  {/* Silver Shield Emblem with Live Charm Tier */}
                  <div className="relative w-16 h-16 shrink-0 -my-1">
                    <img
                      src={giftShieldEmblem}
                      alt="Gift level shield"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-xl mix-blend-lighten"
                    />
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 min-w-[20px] px-1.5 py-[1px] rounded bg-[#141628] border border-slate-400/50 text-[10px] font-black text-white text-center tabular-nums leading-none">
                      {charmLevel}
                    </span>
                  </div>
                </div>

                {/* Charm Progress Bar */}
                <div className="mt-2.5 space-y-1.5">
                  <div className="h-[5px] w-full rounded-full bg-white/[0.1] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#ff6a85] via-[#ff8fa3] to-[#c084fc] transition-all duration-500"
                      style={{ width: `${Math.max(charmPct, charmInLevel > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                    <span>
                      <strong className="text-white font-semibold">
                        {charmInLevel.toLocaleString()}
                      </strong>
                      /1000
                    </span>
                    <span>
                      Need{' '}
                      <span className="text-[#ff5c77] font-bold">
                        {charmNeeded.toLocaleString()}
                      </span>{' '}
                      more Charm to level up
                    </span>
                  </div>
                </div>
              </div>

              {/* Inline Toast Notice */}
              {notice && (
                <div
                  className={`mx-3.5 mt-2.5 px-3 py-2 rounded-xl text-[11.5px] font-semibold flex items-center justify-between border ${
                    notice.ok
                      ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30'
                      : 'bg-rose-500/15 text-rose-200 border-rose-400/30'
                  }`}
                >
                  <span className="truncate">{notice.text}</span>
                  <button
                    type="button"
                    onClick={() => setNotice(null)}
                    className="ml-2 text-white/60 hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Underline Tabs */}
              <div className="px-4 mt-4 border-b border-white/[0.06] flex items-center gap-6">
                {(
                  [
                    { id: 'wall', label: 'Gift Wall' },
                    { id: 'badge', label: 'Gift Badge' },
                    { id: 'received', label: 'Received' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setActiveTab(t.id);
                    }}
                    className={`relative pb-2.5 text-[14px] transition cursor-pointer whitespace-nowrap ${
                      activeTab === t.id
                        ? 'font-bold text-white'
                        : 'font-medium text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                    {activeTab === t.id && (
                      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-[2.5px] rounded-full bg-[#ff5c77]" />
                    )}
                  </button>
                ))}
              </div>

              {/* TAB 1: Gift Wall (4-Column Dark Luxury Grid matching Screenshot 1) */}
              {activeTab === 'wall' && (
                <div className="px-3 pt-3 pb-6 space-y-3">
                  {/* Divider Line */}
                  <div className="flex items-center justify-center gap-2 text-[11.5px] text-slate-300/90">
                    <span className="flex-1 max-w-[60px] h-px bg-white/15" />
                    <span className="text-slate-300 text-[10px]">✦</span>
                    <span>
                      {selectedCategory === 'all'
                        ? 'The gift is waiting to be lit'
                        : `${selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)} collection`}
                    </span>
                    <span className="text-slate-300 text-[10px]">✦</span>
                    <span className="flex-1 max-w-[60px] h-px bg-white/15" />
                  </div>

                  {selectedCategory !== 'all' && (
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className="text-[11px] font-semibold text-[#ff7a92] hover:text-white cursor-pointer"
                      >
                        Show all {GIFT_WALL_CATALOG.length} gifts
                      </button>
                    </div>
                  )}

                  {/* 4-Column Dark Gift Card Grid */}
                  <div className="grid grid-cols-4 gap-2">
                    {visibleWallGifts.map((g) => {
                      const slot = wallProgress[g.id];
                      const count = slot?.count || 0;
                      const stars = slot?.stars || 0;
                      const isLit = count > 0;
                      const topSender = topSenderByGift.get(g.id);
                      const vipLocked = Boolean(g.vipRequired && userVip < g.vipRequired);

                      return (
                        <div
                          key={g.id}
                          onClick={() => {
                            soundFx.click();
                            setQuantity(1);
                            setSheetGiftId(g.id);
                          }}
                          className={`relative rounded-xl px-1.5 pt-2.5 pb-2 border flex flex-col items-center text-center cursor-pointer transition active:scale-[0.97] ${
                            isLit
                              ? 'bg-gradient-to-b from-[#252343] to-[#1a1a32] border-amber-300/35 shadow-[0_4px_16px_rgba(255,106,133,0.12)]'
                              : 'bg-[#1a1b30] border-white/[0.06] hover:border-white/15'
                          }`}
                        >
                          {/* Top-right VIP tag or Top Sender avatar initial (Rule 07) */}
                          {isLit && topSender ? (
                            <span
                              title={`Top sender: ${topSender.name} (${topSender.count})`}
                              className="absolute top-1 right-1 w-4 h-4 rounded-full bg-gradient-to-br from-amber-300 to-rose-400 text-[#121326] text-[8px] font-black flex items-center justify-center shadow-xs"
                            >
                              {topSender.name.charAt(0).toUpperCase()}
                            </span>
                          ) : g.vipRequired ? (
                            <span
                              className={`absolute top-1 right-1 px-1 py-[1px] rounded text-[7.5px] font-black leading-none ${
                                vipLocked
                                  ? 'bg-white/10 text-slate-400'
                                  : 'bg-amber-400 text-slate-950'
                              }`}
                            >
                              V{g.vipRequired}
                            </span>
                          ) : null}

                          {/* Icon Stage: Monochrome when unlit -> Glowing vibrant when lit */}
                          <div className="relative w-12 h-12 flex items-center justify-center">
                            {isLit && (
                              <span className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-rose-400/30 via-amber-300/30 to-violet-400/25 blur-md" />
                            )}
                            <span
                              className={`relative text-[31px] leading-none transition-transform duration-200 ${
                                isLit
                                  ? 'drop-shadow-[0_4px_10px_rgba(255,190,85,0.4)]'
                                  : 'grayscale opacity-80 brightness-95'
                              }`}
                            >
                              {g.icon}
                            </span>
                          </div>

                          {/* Stars indicator for lit gifts */}
                          {isLit ? (
                            <div className="flex items-center justify-center gap-[1px] mt-0.5">
                              {[1, 2, 3].map((st) => (
                                <Star
                                  key={st}
                                  className={`w-2 h-2 ${
                                    stars >= st
                                      ? 'text-amber-300 fill-amber-300'
                                      : 'text-white/20'
                                  }`}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="h-[10px]" aria-hidden="true" />
                          )}

                          <div className="text-[10.5px] font-semibold text-white/95 truncate w-full leading-tight mt-0.5">
                            {g.label}
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleSend(g, 1);
                            }}
                            className="mt-1.5 w-full py-1 rounded-full bg-gradient-to-r from-[#ff7b94] to-[#ff4e74] hover:brightness-110 disabled:opacity-50 text-white text-[10.5px] font-bold leading-none transition cursor-pointer shadow-[0_2px_10px_rgba(255,78,116,0.3)]"
                          >
                            Send
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: Gift Badge (Themed Collections) */}
              {activeTab === 'badge' && (
                <div className="px-3.5 pt-3.5 pb-6 grid grid-cols-2 gap-2.5">
                  {BADGE_COLLECTIONS.map((col) => {
                    const items = GIFT_WALL_CATALOG.filter((g) => g.category === col.category);
                    const lit = items.filter((g) => (wallProgress[g.id]?.count || 0) > 0).length;
                    const done = items.length > 0 && lit >= items.length;
                    const pct = Math.round((lit / Math.max(1, items.length)) * 100);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setSelectedCategory(col.category);
                          setActiveTab('wall');
                        }}
                        className={`rounded-2xl p-3.5 border text-left bg-gradient-to-br ${col.accent} transition hover:border-white/25 cursor-pointer ${
                          done ? 'border-amber-300/50' : 'border-white/[0.08]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-3xl leading-none ${
                              lit > 0 ? '' : 'grayscale opacity-70'
                            }`}
                          >
                            {col.icon}
                          </span>
                          <span
                            className={`text-[10.5px] font-bold tabular-nums ${
                              done ? 'text-amber-300' : 'text-slate-300'
                            }`}
                          >
                            {lit}/{items.length}
                          </span>
                        </div>
                        <div className="text-[12.5px] font-bold text-white mt-2 truncate">
                          {col.title}
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mt-2">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              done
                                ? 'bg-gradient-to-r from-amber-300 to-yellow-400'
                                : 'bg-gradient-to-r from-[#ff6a85] to-violet-400'
                            }`}
                            style={{ width: `${Math.max(pct, lit > 0 ? 6 : 0)}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-300/80 mt-1.5">
                          {done ? 'Badge unlocked!' : `Tap to light remaining gifts`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TAB 3: Received */}
              {activeTab === 'received' && (
                <div className="px-3.5 pt-3.5 pb-6 space-y-3">
                  {topOverallSenders.length > 0 && (
                    <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-3 space-y-2">
                      <div className="text-[11.5px] font-bold text-slate-300">Top Senders</div>
                      <div className="space-y-1.5">
                        {topOverallSenders.map((s, idx) => (
                          <div
                            key={s.userId}
                            className="flex items-center justify-between gap-2 py-1 text-[12px]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-5 text-center font-black tabular-nums ${
                                  idx === 0
                                    ? 'text-amber-300'
                                    : idx === 1
                                    ? 'text-slate-300'
                                    : idx === 2
                                    ? 'text-orange-300'
                                    : 'text-slate-500'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="font-semibold text-white truncate">{s.name}</span>
                            </div>
                            <span className="text-[11px] font-bold text-amber-300 tabular-nums shrink-0">
                              {s.coins.toLocaleString()} Gold · {s.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {receivedRecords.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-[12.5px]">
                      No gifts received yet. Send a gift to light up the wall!
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {receivedRecords.slice(0, 30).map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]"
                        >
                          <div className="w-10 h-10 rounded-xl bg-[#272945] flex items-center justify-center text-2xl shrink-0">
                            {r.giftIcon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[12.5px] font-bold text-white truncate">
                              {r.giftLabel}
                            </div>
                            <div className="text-[10.5px] text-slate-400 truncate">
                              From {r.fromName} · {new Date(r.sentAt).toLocaleDateString()}
                            </div>
                          </div>
                          {r.charmsDelta ? (
                            <span className="text-[11px] font-bold text-pink-300 tabular-nums shrink-0">
                              +{r.charmsDelta} Charm
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Send & Real-Time Effect Preview Bottom Sheet */}
            {sheetGift && (() => {
              const curCount = wallProgress[sheetGift.id]?.count || 0;
              const curStars = wallProgress[sheetGift.id]?.stars || 0;
              const afterCount = curCount + quantity;
              const afterStars = computePreviewStars(afterCount);
              const totalCost = sheetGift.costCoins * quantity;
              const vipLocked = Boolean(sheetGift.vipRequired && userVip < sheetGift.vipRequired);
              const insufficientGold = coinsBalance < totalCost;

              return (
                <div
                  className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[2px] flex items-end"
                  onClick={() => setSheetGiftId(null)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full rounded-t-[26px] bg-[#1b1c32] border-t border-white/15 px-4 pt-3 pb-5 space-y-3.5 shadow-2xl"
                  >
                    <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

                    <div className="flex items-center gap-3">
                      <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#29274d] to-[#1a1a32] border border-white/15 flex items-center justify-center text-4xl shrink-0">
                        <span>{sheetGift.icon}</span>
                        {sheetGift.vipRequired && (
                          <span className="absolute -top-1.5 -right-1.5 px-1.5 py-[2px] rounded-full bg-amber-400 text-slate-950 text-[8.5px] font-black inline-flex items-center gap-0.5 leading-none">
                            <Crown className="w-2.5 h-2.5" />V{sheetGift.vipRequired}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-[16px] font-extrabold text-white truncate">
                          {sheetGift.label}
                        </div>
                        <div className="flex items-center gap-2 text-[11.5px] text-amber-300 font-bold tabular-nums mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <IoisCoin3D variant="gold" size={13} />
                            {sheetGift.costCoins} Gold
                          </span>
                          <span className="text-white/25">·</span>
                          <span className="text-slate-300">
                            ★{curStars} →{' '}
                            <strong
                              className={
                                afterStars > curStars ? 'text-amber-300' : 'text-white'
                              }
                            >
                              ★{afterStars}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => triggerPreviewFx(sheetGift, quantity)}
                        className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Preview FX</span>
                      </button>
                    </div>

                    {/* Quantity + Private toggle */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {QUANTITIES.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => {
                              soundFx.click();
                              setQuantity(q);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[12px] font-bold transition cursor-pointer tabular-nums ${
                              quantity === q
                                ? 'bg-[#ff5c77] text-white'
                                : 'bg-white/[0.08] text-slate-300 hover:bg-white/[0.14]'
                            }`}
                          >
                            ×{q}
                          </button>
                        ))}
                      </div>

                      <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={anonymous}
                          onChange={(e) => setAnonymous(e.target.checked)}
                          className="accent-[#ff5c77] rounded"
                        />
                        <span>Private</span>
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={busy || vipLocked || insufficientGold}
                      onClick={() => void handleSend(sheetGift, quantity)}
                      className={`w-full py-3 rounded-full text-[14px] font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        vipLocked || insufficientGold
                          ? 'bg-white/10 text-slate-400 cursor-not-allowed'
                          : 'bg-gradient-to-r from-[#ff7a92] to-[#ff4d72] hover:brightness-110 text-white shadow-[0_6px_22px_rgba(255,77,114,0.38)]'
                      }`}
                    >
                      {vipLocked ? (
                        <>
                          <Lock className="w-4 h-4" /> Requires VIP {sheetGift.vipRequired}+
                        </>
                      ) : insufficientGold ? (
                        `Need ${(totalCost - coinsBalance).toLocaleString()} more Gold`
                      ) : busy ? (
                        'Sending...'
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>
                            Send {isSelfTarget ? 'Gift' : `to ${targetName}`} ·{' '}
                            {totalCost.toLocaleString()} Gold
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};
