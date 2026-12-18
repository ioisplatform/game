import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  Crown,
  Gift,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { ECOSYSTEM_SHOP_ITEMS } from '../../data/ioisEcosystemCatalog';
import { buyShopItemApi, equipShopItemApi } from '../../services/ecosystemClient';
import { GamerProgressClient, ShopCategoryTab, ShopItemCatalogEntry } from '../../types/playHub';
import { IoisCoin3D, IoisCoinStack3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { GoldRechargeSection } from './EventCenterAndRules';
import { soundFx } from '../../utils/soundFx';

interface IoisShopAndBagModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  playerStats: GamerProgressClient | null;
  onStatsUpdated: (next: GamerProgressClient) => void;
  initialTab?: ShopCategoryTab | 'bag' | 'recharge';
}

const SHOP_TABS: Array<{ id: ShopCategoryTab; label: string; badge?: string }> = [
  { id: 'relationship', label: 'Relationship', badge: 'Ring' },
  { id: 'decorations', label: 'Decorations' },
  { id: 'voice_room', label: 'Voice Room' },
  { id: 'items', label: 'Items' },
  { id: 'games', label: 'Games' },
  { id: 'family', label: 'Family' },
];

export const IoisShopAndBagModal: React.FC<IoisShopAndBagModalProps> = ({
  open,
  onClose,
  userId,
  playerStats,
  onStatsUpdated,
  initialTab = 'relationship',
}) => {
  const [activeTab, setActiveTab] = useState<ShopCategoryTab | 'bag' | 'recharge'>(initialTab);
  const [subFilter, setSubFilter] = useState<string>('All');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const ownedSet = useMemo(() => new Set(playerStats?.ownedItems || []), [playerStats?.ownedItems]);

  const isEquipped = (item: ShopItemCatalogEntry) => {
    if (!item.equipSlot || !playerStats) return false;
    if (item.equipSlot === 'frame') return playerStats.equippedFrameId === item.id;
    if (item.equipSlot === 'bubble') return playerStats.equippedBubbleId === item.id;
    if (item.equipSlot === 'mount') return playerStats.equippedMountId === item.id;
    if (item.equipSlot === 'room_bg') return playerStats.equippedRoomBgId === item.id;
    if (item.equipSlot === 'entrance') return playerStats.equippedEntranceId === item.id;
    if (item.equipSlot === 'seat_fx') return playerStats.equippedSeatFxId === item.id;
    if (item.equipSlot === 'profile_fx') return playerStats.equippedProfileFxId === item.id;
    if (item.equipSlot === 'moments_card') return playerStats.equippedMomentsCardId === item.id;
    if (item.equipSlot === 'ring') return playerStats.equippedRingId === item.id;
    return false;
  };

  const tabItems = useMemo(() => {
    if (activeTab === 'bag') {
      return ECOSYSTEM_SHOP_ITEMS.filter((i) => ownedSet.has(i.id));
    }
    if (activeTab === 'recharge') return [];
    return ECOSYSTEM_SHOP_ITEMS.filter((i) => i.category === activeTab);
  }, [activeTab, ownedSet]);

  const subCategories = useMemo(() => {
    const subs = Array.from(new Set(tabItems.map((i) => i.subCategory)));
    return ['All', ...subs];
  }, [tabItems]);

  const visibleItems = useMemo(() => {
    if (subFilter === 'All') return tabItems;
    return tabItems.filter((i) => i.subCategory === subFilter);
  }, [tabItems, subFilter]);

  if (!open) return null;

  const handleBuy = async (item: ShopItemCatalogEntry) => {
    if (!userId || busyId) return;
    setBusyId(item.id);
    setNotice(null);
    try {
      const res = await buyShopItemApi(userId, item.id);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        setNotice({ text: res.message || `${item.name} खरीदा गया!`, ok: true });
      } else {
        setNotice({ text: res.error || 'खरीद विफल रही।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  const handleEquip = async (item: ShopItemCatalogEntry) => {
    if (!userId || !item.equipSlot || busyId) return;
    setBusyId(item.id);
    setNotice(null);
    const currentlyEquipped = isEquipped(item);
    try {
      const res = await equipShopItemApi(userId, item.equipSlot, currentlyEquipped ? '' : item.id);
      if (res.success && res.progress) {
        soundFx.click();
        onStatsUpdated(res.progress);
        setNotice({
          text: currentlyEquipped ? `${item.name} हटाया गया` : `✨ ${item.name} पहना (Equip) गया!`,
          ok: true,
        });
      } else {
        setNotice({ text: res.error || 'Equip करने में समस्या आई।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-900/90 via-purple-900/90 to-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
              <ShoppingBag className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                IOIS Boutique & Backpack
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  Official Store
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Frames, Wedding Rings, Voice Mounts, Room Themes & Family Store
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/70 border border-amber-400/30 tabular-nums">
              <IoisCoin3D variant="gold" size={16} />
              <span className="text-xs font-extrabold text-amber-300">
                <AnimatedCounterTicker
                  value={playerStats?.coins || 0}
                  coinTier="gold"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-amber-300"
                />
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/70 border border-slate-300/35 tabular-nums">
              <IoisCoin3D variant="silver" size={16} />
              <span className="text-xs font-extrabold text-slate-200">
                <AnimatedCounterTicker
                  value={playerStats?.silverCoins ?? 0}
                  coinTier="silver"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-slate-200"
                />
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/70 border border-cyan-400/35 tabular-nums">
              <IoisCoin3D variant="diamond" size={16} />
              <span className="text-xs font-extrabold text-cyan-300">
                <AnimatedCounterTicker
                  value={playerStats?.diamondCoins ?? 0}
                  coinTier="diamond"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-cyan-300"
                />
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/70 border border-emerald-400/30 tabular-nums">
              <IoisCoin3D variant="family" size={16} />
              <span className="text-xs font-extrabold text-emerald-300">
                <AnimatedCounterTicker
                  value={playerStats?.familyCoins || 0}
                  coinTier="family"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-emerald-300"
                />
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
              aria-label="Close shop"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="px-4 py-2.5 bg-slate-950/50 border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {SHOP_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTab(t.id);
                  setSubFilter('All');
                }}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  active
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span>{t.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => {
              setActiveTab('bag');
              setSubFilter('All');
            }}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ml-auto ${
              activeTab === 'bag'
                ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 shadow-md'
                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25'
            }`}
          >
            <Backpack className="w-4 h-4" />
            <span>My Bag ({ownedSet.size})</span>
          </button>
          <button
            onClick={() => setActiveTab('recharge')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
              activeTab === 'recharge'
                ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-md'
                : 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 hover:bg-cyan-500/25'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Top-Up IOIS</span>
          </button>
        </div>

        {/* Notice Banner */}
        {notice && (
          <div
            className={`mx-4 mt-3 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between ${
              notice.ok
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
            }`}
          >
            <span>{notice.text}</span>
            <button onClick={() => setNotice(null)} className="ml-3 opacity-75 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {activeTab === 'recharge' ? (
            <div className="bg-slate-950/60 rounded-2xl p-4 border border-white/10">
              <GoldRechargeSection
                playerStats={playerStats}
                onRecharged={(nextProg, msg) => {
                  onStatsUpdated(nextProg);
                  setNotice({ text: msg, ok: true });
                }}
              />
            </div>
          ) : (
            <>
              {/* First Recharge Gift Pack Banner inside Shop */}
              {activeTab !== 'bag' && (
                <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-rose-500/20 border border-amber-400/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <IoisCoinStack3D tier="diamond" packLevel={6} size={46} className="shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-amber-200">
                        First Recharge Gift Pack · IOIS Exclusive
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Top-up IOIS Coins करें और एक्सक्लूसिव Avatar Frame + Mount बोनस अनलॉक करें!
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('recharge')}
                    className="min-h-[38px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 transition"
                  >
                    Recharge IOIS
                  </button>
                </div>
              )}

              {/* Sub-category filter */}
              {subCategories.length > 2 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {subCategories.map((sub) => (
                    <button
                      key={sub}
                      onClick={() => setSubFilter(sub)}
                      className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                        subFilter === sub
                          ? 'bg-white text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              )}

              {visibleItems.length === 0 ? (
                <div className="py-12 text-center bg-white/5 rounded-2xl border border-white/10">
                  <Gift className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-300">
                    {activeTab === 'bag'
                      ? 'आपका Backpack अभी खाली है — Shop से फ्रेम, माउंट या रिंग खरीदें!'
                      : 'इस श्रेणी में कोई आइटम नहीं मिला।'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {visibleItems.map((item) => {
                    const owned = ownedSet.has(item.id) && !item.rewardCoins;
                    const equipped = isEquipped(item);
                    const isBusy = busyId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 flex flex-col justify-between gap-3 hover:border-amber-400/40 transition"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className={`relative overflow-hidden w-14 h-14 rounded-2xl bg-gradient-to-br ${item.gradient} border border-white/30 flex items-center justify-center text-3xl shadow-[inset_0_2px_6px_rgba(255,255,255,0.48),0_10px_20px_rgba(2,6,23,0.45)]`}
                            >
                              <div className="pointer-events-none absolute -top-2 -left-2 w-10 h-6 rounded-full bg-white/30 blur-[2px] -rotate-12" />
                              <span className="relative drop-shadow-md">{item.icon}</span>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-white/10 text-amber-300 border border-white/15">
                                {item.rarity}
                              </span>
                              <span className="text-[10px] text-slate-400">{item.subCategory}</span>
                            </div>
                          </div>

                          <h3 className="mt-3 text-sm font-extrabold text-white flex items-center gap-1.5">
                            {item.name}
                            {equipped && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                                Equipped
                              </span>
                            )}
                          </h3>
                          <p className="mt-1 text-[11px] text-slate-300 leading-relaxed">
                            {item.description}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                            {item.durationDays && <span>⏳ {item.durationDays}d</span>}
                            {item.badgePts && (
                              <span className="text-amber-300 font-bold">
                                +{item.badgePts} Badge Pts
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 tabular-nums">
                            {item.currency === 'family_coins' ? (
                              <>
                                <span className="text-base">🏰</span>
                                <span className="text-sm font-extrabold text-emerald-300">
                                  {item.price}
                                </span>
                                <span className="text-[10px] text-slate-400">Fam</span>
                              </>
                            ) : item.currency === 'silver_coins' ? (
                              <>
                                <IoisCoin3D variant="silver" size={18} />
                                <span className="text-sm font-extrabold text-slate-200">
                                  {item.price}
                                </span>
                                <span className="text-[10px] text-slate-400">Silver</span>
                              </>
                            ) : item.currency === 'diamond_coins' ? (
                              <>
                                <IoisCoin3D variant="diamond" size={18} />
                                <span className="text-sm font-extrabold text-cyan-300">
                                  {item.price}
                                </span>
                                <span className="text-[10px] text-slate-400">Diamond</span>
                              </>
                            ) : (
                              <>
                                <IoisCoin3D variant="gold" size={18} />
                                <span className="text-sm font-extrabold text-amber-300">
                                  {item.price}
                                </span>
                                <span className="text-[10px] text-slate-400">Gold</span>
                              </>
                            )}
                          </div>

                          {owned && item.equipSlot ? (
                            <button
                              disabled={isBusy}
                              onClick={() => handleEquip(item)}
                              className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 ${
                                equipped
                                  ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                                  : 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 hover:opacity-95'
                              }`}
                            >
                              {equipped ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> Unequip
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5" /> Equip
                                </>
                              )}
                            </button>
                          ) : owned ? (
                            <span className="min-h-[40px] px-3.5 rounded-xl bg-white/10 text-emerald-300 text-xs font-bold inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Owned
                            </span>
                          ) : (
                            <button
                              disabled={isBusy}
                              onClick={() => handleBuy(item)}
                              className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-extrabold hover:brightness-105 disabled:opacity-50 transition flex items-center gap-1.5"
                            >
                              {isBusy ? '...' : item.rewardCoins ? 'Redeem' : 'Buy Now'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
