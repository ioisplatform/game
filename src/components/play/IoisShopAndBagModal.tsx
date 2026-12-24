import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  ChevronLeft,
  Clock,
  Lock,
  Plus,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { ECOSYSTEM_SHOP_ITEMS } from '../../data/ioisEcosystemCatalog';
import {
  SHOWCASE_FRAMES,
  SHOWCASE_FRAME_MAP,
  ShowcaseFrameItem,
  checkShowcaseFrameStatus,
  formatFrameCountdown,
  getOwnedShowcaseFrames,
  saveOwnedShowcaseFrame,
} from '../../data/showcaseFramesCatalog';
import { buyShopItemApi, equipShopItemApi } from '../../services/ecosystemClient';
import { getCurrentUser, updateUserProfileAsync } from '../../services/userService';
import { GamerProgressClient, ShopCategoryTab, ShopItemCatalogEntry } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { GoldRechargeSection } from './EventCenterAndRules';
import {
  AvatarWithFramePreview,
  ShopCountdownBadge,
  ShopItemVisual,
  ShopSectionDivider,
} from './ShopFramePreviewTile';
import { soundFx } from '../../utils/soundFx';
import { emitLiveToast } from '../../utils/celebrationBus';

interface IoisShopAndBagModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  playerStats: GamerProgressClient | null;
  onStatsUpdated: (next: GamerProgressClient) => void;
  initialTab?: ShopCategoryTab | 'bag' | 'recharge';
}

type ShopViewTab = ShopCategoryTab | 'bag' | 'recharge';

const SHOP_TABS: Array<{ id: ShopCategoryTab; label: string }> = [
  { id: 'relationship', label: 'Relationship' },
  { id: 'decorations', label: 'Decorations' },
  { id: 'voice_room', label: 'Voice Room' },
  { id: 'items', label: 'Items' },
  { id: 'games', label: 'Games' },
  { id: 'family', label: 'Family' },
];

const BAG_FILTERS = ['All', 'Frames', 'Rings', 'Bubbles', 'Mounts', 'More'] as const;
type BagFilter = (typeof BAG_FILTERS)[number];

interface UnifiedShopEntry {
  id: string;
  name: string;
  category: ShopCategoryTab;
  subCategory: string;
  price?: number;
  durationDays?: number;
  icon: string;
  gradient: string;
  rarity: string;
  description: string;
  equipSlot?: ShopItemCatalogEntry['equipSlot'];
  badgePts?: number;
  rewardCoins?: number;
  sourceBadge?: string;
  isShowcaseFrame?: boolean;
  showcaseMeta?: ShowcaseFrameItem;
  catalogEntry?: ShopItemCatalogEntry;
  owned: boolean;
  unlocked: boolean;
  expiresAt?: number | null;
  expiryLabel?: string;
  isPermanent: boolean;
  isUrgent: boolean;
}

const shopExpiryKey = (userId: string) => `iois_owned_shop_expiry_${userId.toUpperCase()}`;

function getShopItemExpiries(userId?: string): Record<string, number> {
  if (!userId || typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(shopExpiryKey(userId));
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

function saveShopItemExpiry(userId: string, itemId: string, durationDays?: number): void {
  if (!userId || !durationDays || typeof window === 'undefined') return;
  const next = getShopItemExpiries(userId);
  next[itemId] = Date.now() + durationDays * 24 * 60 * 60 * 1000;
  try {
    window.localStorage.setItem(shopExpiryKey(userId), JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

const SECTION_DOT_COLOR: Record<string, string> = {
  Frames: 'bg-rose-300',
  Mount: 'bg-sky-300',
  'Chat Bubbles': 'bg-indigo-300',
  'Profile Effects': 'bg-violet-300',
  'Moments Card': 'bg-amber-300',
  'Wedding Ring': 'bg-rose-300',
  "Single's Ring": 'bg-purple-300',
  'Love & BFF Token': 'bg-pink-300',
  'Room Background': 'bg-indigo-300',
  'Entrance Effects': 'bg-cyan-300',
  'Seat Effect': 'bg-emerald-300',
  'Room Bubbles': 'bg-pink-300',
  Functions: 'bg-sky-300',
  'Red Packet Cover': 'bg-rose-300',
  'Drawing Boards': 'bg-amber-300',
  'Ludo & Board Skins': 'bg-yellow-400',
  'Mic Animations': 'bg-fuchsia-300',
  'Family Frames': 'bg-emerald-300',
  'Family Chest': 'bg-amber-300',
};

const readLocalEquippedFrame = (userId?: string): string => {
  if (!userId || typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(`iois_user_frame_${userId.toUpperCase()}`) || '';
  } catch {
    return '';
  }
};

export const IoisShopAndBagModal: React.FC<IoisShopAndBagModalProps> = ({
  open,
  onClose,
  userId,
  playerStats,
  onStatsUpdated,
  initialTab = 'decorations',
}) => {
  const [activeTab, setActiveTab] = useState<ShopViewTab>(initialTab);
  const [subFilter, setSubFilter] = useState<string>('All');
  const [bagFilter, setBagFilter] = useState<BagFilter>('All');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<UnifiedShopEntry | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [ownedShowcaseVersion, setOwnedShowcaseVersion] = useState(0);
  const [localFrameId, setLocalFrameId] = useState<string>(() => readLocalEquippedFrame(userId));

  // Sync tab when modal re-opens with a different initialTab
  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setSubFilter('All');
      setSelectedItem(null);
      setNotice(null);
      setLocalFrameId(readLocalEquippedFrame(userId));
      setOwnedShowcaseVersion((v) => v + 1);
      setNowMs(Date.now());
    }
  }, [open, initialTab, userId]);

  // Live countdown ticker every 30 seconds while Shop/Bag is open
  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    const onFrameUpdate = () => {
      setLocalFrameId(readLocalEquippedFrame(userId));
      setOwnedShowcaseVersion((v) => v + 1);
    };
    window.addEventListener('iois_user_frame_updated', onFrameUpdate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('iois_user_frame_updated', onFrameUpdate);
    };
  }, [open, userId]);

  const currentUser = useMemo(() => {
    if (!open) return null;
    return getCurrentUser();
  }, [open, ownedShowcaseVersion]);

  const userPhoto = currentUser?.photoUrl || playerStats?.photoUrl || null;
  const userInitials = (currentUser?.fullName || playerStats?.fullName || 'IO').trim();
  const coinsBalance = playerStats?.coins ?? 0;

  const ownedServerSet = useMemo(
    () => new Set(playerStats?.ownedItems || []),
    [playerStats?.ownedItems]
  );

  const ownedShowcaseMap = useMemo(() => {
    void ownedShowcaseVersion;
    return getOwnedShowcaseFrames(userId);
  }, [userId, ownedShowcaseVersion]);

  const shopExpiries = useMemo(() => {
    void ownedShowcaseVersion;
    return getShopItemExpiries(userId);
  }, [userId, ownedShowcaseVersion]);

  const activeEquippedFrameId =
    localFrameId || currentUser?.profileFrameId || playerStats?.equippedFrameId || '';

  const isEquipped = (entry: Pick<UnifiedShopEntry, 'id' | 'equipSlot'>): boolean => {
    if (!entry.equipSlot) return false;
    if (entry.equipSlot === 'frame') return activeEquippedFrameId === entry.id;
    if (!playerStats) return false;
    if (entry.equipSlot === 'bubble') return playerStats.equippedBubbleId === entry.id;
    if (entry.equipSlot === 'mount') return playerStats.equippedMountId === entry.id;
    if (entry.equipSlot === 'room_bg') return playerStats.equippedRoomBgId === entry.id;
    if (entry.equipSlot === 'entrance') return playerStats.equippedEntranceId === entry.id;
    if (entry.equipSlot === 'seat_fx') return playerStats.equippedSeatFxId === entry.id;
    if (entry.equipSlot === 'profile_fx') return playerStats.equippedProfileFxId === entry.id;
    if (entry.equipSlot === 'moments_card') return playerStats.equippedMomentsCardId === entry.id;
    if (entry.equipSlot === 'ring') return playerStats.equippedRingId === entry.id;
    return false;
  };

  // Build unified entries combining server shop catalog + all 10 Showcase frames
  const unifiedEntries = useMemo<UnifiedShopEntry[]>(() => {
    const map = new Map<string, UnifiedShopEntry>();

    // Helper for expiry badge
    const buildExpiry = (
      id: string,
      durationDays?: number,
      isShowcase?: boolean,
      owned?: boolean
    ) => {
      if (!owned) {
        return {
          expiresAt: null as number | null,
          expiryLabel: durationDays ? `${durationDays}d` : undefined,
          isPermanent: !durationDays,
          isUrgent: false,
        };
      }
      const scRec = isShowcase ? ownedShowcaseMap[id] : undefined;
      const expiresAt = scRec ? scRec.expiresAt ?? null : shopExpiries[id] ?? null;
      if (expiresAt) {
        const diffMs = expiresAt - nowMs;
        return {
          expiresAt,
          expiryLabel: formatFrameCountdown(expiresAt, nowMs) || 'Expired',
          isPermanent: false,
          isUrgent: diffMs < 24 * 60 * 60 * 1000,
        };
      }
      return {
        expiresAt: null,
        expiryLabel: durationDays && !scRec ? `${durationDays}d` : 'Permanent',
        isPermanent: !durationDays || Boolean(scRec && !scRec.expiresAt),
        isUrgent: false,
      };
    };

    // 1. Add all 10 Showcase frames first (so they lead Decorations > Frames)
    for (const sc of SHOWCASE_FRAMES) {
      const catalogMatch = ECOSYSTEM_SHOP_ITEMS.find((i) => i.id === sc.id);
      const status = checkShowcaseFrameStatus(sc, {
        coins: coinsBalance,
        level: playerStats?.level || 1,
        wins: playerStats?.wins || 0,
        voiceMinutes: playerStats?.voiceMinutes || 0,
        ownedMap: ownedShowcaseMap,
      });
      const owned =
        ownedServerSet.has(sc.id) ||
        ownedServerSet.has(`frame_${sc.id}`) ||
        status.owned;
      const exp = buildExpiry(sc.id, undefined, true, owned);
      map.set(sc.id, {
        id: sc.id,
        name: sc.name,
        category: 'decorations',
        subCategory: 'Frames',
        price: catalogMatch?.price ?? sc.priceGold,
        durationDays: sc.durationDays,
        icon: catalogMatch?.icon || '✨',
        gradient: catalogMatch?.gradient || 'from-sky-200 to-indigo-200',
        rarity: catalogMatch?.rarity || 'S',
        description: sc.conditionDetail,
        equipSlot: 'frame',
        sourceBadge: sc.category === 'shop' ? undefined : sc.sourceBadge,
        isShowcaseFrame: true,
        showcaseMeta: sc,
        catalogEntry: catalogMatch,
        owned,
        unlocked: owned || status.unlocked,
        ...exp,
      });
    }

    // 2. Add remaining ECOSYSTEM_SHOP_ITEMS
    for (const item of ECOSYSTEM_SHOP_ITEMS) {
      if (map.has(item.id)) continue;
      const owned = ownedServerSet.has(item.id) && !item.rewardCoins;
      const exp = buildExpiry(item.id, item.durationDays, false, owned);
      map.set(item.id, {
        id: item.id,
        name: item.name,
        category: item.category,
        subCategory: item.subCategory,
        price: item.price,
        durationDays: item.durationDays,
        icon: item.icon,
        gradient: item.gradient,
        rarity: item.rarity,
        description: item.description,
        equipSlot: item.equipSlot,
        badgePts: item.badgePts,
        rewardCoins: item.rewardCoins,
        catalogEntry: item,
        owned,
        unlocked: owned,
        ...exp,
      });
    }

    return Array.from(map.values());
  }, [ownedServerSet, ownedShowcaseMap, shopExpiries, coinsBalance, playerStats, nowMs]);

  const bagItems = useMemo(() => {
    const ownedList = unifiedEntries.filter((e) => e.owned);
    if (bagFilter === 'All') return ownedList;
    if (bagFilter === 'Frames') {
      return ownedList.filter(
        (e) => e.equipSlot === 'frame' || e.subCategory.toLowerCase().includes('frame')
      );
    }
    if (bagFilter === 'Rings') {
      return ownedList.filter(
        (e) => e.equipSlot === 'ring' || e.subCategory.toLowerCase().includes('ring')
      );
    }
    if (bagFilter === 'Bubbles') {
      return ownedList.filter(
        (e) => e.equipSlot === 'bubble' || e.subCategory.toLowerCase().includes('bubble')
      );
    }
    if (bagFilter === 'Mounts') {
      return ownedList.filter(
        (e) => e.equipSlot === 'mount' || e.subCategory.toLowerCase().includes('mount')
      );
    }
    return ownedList.filter(
      (e) =>
        e.equipSlot !== 'frame' &&
        e.equipSlot !== 'ring' &&
        e.equipSlot !== 'bubble' &&
        e.equipSlot !== 'mount'
    );
  }, [unifiedEntries, bagFilter]);

  const totalOwnedCount = useMemo(
    () => unifiedEntries.filter((e) => e.owned).length,
    [unifiedEntries]
  );
  const totalTimedOwnedCount = useMemo(
    () => unifiedEntries.filter((e) => e.owned && e.expiresAt && e.expiresAt > nowMs).length,
    [unifiedEntries, nowMs]
  );
  const totalEquippedCount = useMemo(
    () => unifiedEntries.filter((e) => e.owned && isEquipped(e)).length,
    [unifiedEntries, activeEquippedFrameId, playerStats]
  );

  const tabItems = useMemo(() => {
    if (activeTab === 'bag' || activeTab === 'recharge') return [];
    return unifiedEntries.filter((i) => i.category === activeTab);
  }, [activeTab, unifiedEntries]);

  const subCategories = useMemo(() => {
    const subs = Array.from(new Set(tabItems.map((i) => i.subCategory)));
    return ['All', ...subs];
  }, [tabItems]);

  const groupedSections = useMemo(() => {
    const groups = new Map<string, UnifiedShopEntry[]>();
    const list =
      subFilter === 'All' ? tabItems : tabItems.filter((i) => i.subCategory === subFilter);
    for (const item of list) {
      const arr = groups.get(item.subCategory) || [];
      arr.push(item);
      groups.set(item.subCategory, arr);
    }
    return Array.from(groups.entries());
  }, [tabItems, subFilter]);

  if (!open) return null;

  const persistGlobalFrame = async (frameId: string) => {
    if (!userId) return;
    const upper = userId.toUpperCase();
    try {
      if (frameId) window.localStorage.setItem(`iois_user_frame_${upper}`, frameId);
      else window.localStorage.removeItem(`iois_user_frame_${upper}`);
    } catch {
      // ignore
    }
    setLocalFrameId(frameId);
    const u = getCurrentUser();
    if (u) {
      try {
        await updateUserProfileAsync({ ...u, profileFrameId: frameId });
      } catch {
        // non-fatal local sync fallback
      }
    }
    window.dispatchEvent(new Event('iois_user_frame_updated'));
  };

  const handleEquip = async (entry: UnifiedShopEntry, forceEquip = false) => {
    if (!userId || !entry.equipSlot || busyId) return;
    setBusyId(entry.id);
    setNotice(null);
    const currentlyEquipped = isEquipped(entry);
    const nextId = forceEquip ? entry.id : currentlyEquipped ? '' : entry.id;

    try {
      // Showcase frames sync instantly to profile & voice room seats too
      if (entry.equipSlot === 'frame' && SHOWCASE_FRAME_MAP[entry.id]) {
        if (ownedServerSet.has(entry.id)) {
          try {
            const res = await equipShopItemApi(userId, 'frame', nextId);
            if (res.success && res.progress) {
              onStatsUpdated(res.progress);
            }
          } catch {
            // proceed with global profile frame sync
          }
        }
        await persistGlobalFrame(nextId);
        soundFx.click();
        const msg = nextId ? `${entry.name} equipped live!` : `${entry.name} removed`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({
          kind: nextId ? 'moment' : 'info',
          title: nextId ? 'Frame Equipped' : 'Frame Removed',
          message: msg,
        });
        setSelectedItem((prev) => (prev && prev.id === entry.id ? { ...prev } : prev));
        return;
      }

      const res = await equipShopItemApi(userId, entry.equipSlot, nextId);
      if (res.success && res.progress) {
        soundFx.click();
        onStatsUpdated(res.progress);
        if (entry.equipSlot === 'frame') {
          await persistGlobalFrame(nextId);
        }
        const msg = nextId ? `${entry.name} equipped live!` : `${entry.name} removed`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({
          kind: 'moment',
          title: nextId ? 'Item Equipped' : 'Item Unequipped',
          message: msg,
        });
      } else {
        setNotice({ text: res.error || 'Could not equip this item.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  const handleBuy = async (entry: UnifiedShopEntry, autoEquip = true) => {
    if (!userId || busyId || !entry.catalogEntry) return;
    if ((playerStats?.coins ?? 0) < entry.catalogEntry.price) {
      setNotice({
        text: `Not enough Gold! Need ${(entry.catalogEntry.price - (playerStats?.coins ?? 0)).toLocaleString()} more Gold.`,
        ok: false,
      });
      return;
    }

    setBusyId(entry.id);
    setNotice(null);
    try {
      const res = await buyShopItemApi(userId, entry.id);
      if (res.success && res.progress) {
        soundFx.win();
        let latestProgress = res.progress;

        // Track expiry timestamp for timed shop items & permanent ownership for showcase frames
        if (entry.isShowcaseFrame) {
          saveOwnedShowcaseFrame(userId, entry.id, 'shop');
          setOwnedShowcaseVersion((v) => v + 1);
        } else if (entry.durationDays && !entry.rewardCoins) {
          saveShopItemExpiry(userId, entry.id, entry.durationDays);
          setOwnedShowcaseVersion((v) => v + 1);
        }

        // Instant live equip on purchase when requested
        if (autoEquip && entry.equipSlot && !entry.rewardCoins) {
          try {
            const eqRes = await equipShopItemApi(userId, entry.equipSlot, entry.id);
            if (eqRes.success && eqRes.progress) {
              latestProgress = eqRes.progress;
            }
          } catch {
            // keep bought progress
          }
          if (entry.equipSlot === 'frame') {
            await persistGlobalFrame(entry.id);
          }
        }

        onStatsUpdated(latestProgress);
        const leftCoins = Number(latestProgress.coins ?? 0).toLocaleString();
        const msg = entry.rewardCoins
          ? `${entry.name} redeemed (+${entry.rewardCoins} Gold)! Left: ${leftCoins} Gold`
          : autoEquip && entry.equipSlot
          ? `${entry.name} purchased & equipped! Left: ${leftCoins} Gold`
          : `${entry.name} added to your Bag! Left: ${leftCoins} Gold`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({
          kind: 'gift',
          title: 'Purchase Successful',
          message: msg,
        });
        setSelectedItem(null);
      } else {
        setNotice({ text: res.error || 'Purchase failed.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  const renderCard = (entry: UnifiedShopEntry, showBagActions = false) => {
    const equipped = isEquipped(entry);
    const isBusy = busyId === entry.id;
    const isTimedActive = Boolean(entry.owned && entry.expiresAt && entry.expiresAt > nowMs);

    return (
      <div
        key={`${showBagActions ? 'bag' : 'shop'}_${entry.id}`}
        onClick={() => {
          soundFx.click();
          setSelectedItem(entry);
        }}
        className="group cursor-pointer flex flex-col text-left"
      >
        <div
          className={`relative rounded-2xl transition-transform duration-150 group-hover:scale-[1.02] group-active:scale-[0.98] ${
            equipped
              ? 'ring-2 ring-sky-500 ring-offset-2 ring-offset-white'
              : 'ring-1 ring-slate-200/70'
          }`}
        >
          <ShopItemVisual
            item={entry}
            photoUrl={userPhoto}
            initials={userInitials}
          />

          {/* Top-left subtle status badge */}
          {equipped ? (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-[2px] rounded-md bg-sky-500 text-white text-[9px] font-black shadow-sm inline-flex items-center gap-0.5">
              <Check className="w-2.5 h-2.5" /> On
            </span>
          ) : isTimedActive && entry.expiryLabel ? (
            <span
              className={`absolute top-1.5 left-1.5 px-1.5 py-[2px] rounded-md text-[9px] font-extrabold shadow-sm inline-flex items-center gap-0.5 tabular-nums ${
                entry.isUrgent
                  ? 'bg-rose-500 text-white'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              <Clock className="w-2.5 h-2.5" />
              {entry.expiryLabel.replace(' left', '')}
            </span>
          ) : entry.owned ? (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-[2px] rounded-md bg-emerald-500 text-white text-[9px] font-extrabold shadow-sm">
              Owned
            </span>
          ) : null}

          {/* Top-right rarity tag */}
          {!entry.isShowcaseFrame && entry.rarity && (
            <span className="absolute top-1.5 right-1.5 px-1.5 py-[2px] rounded-md bg-white/85 backdrop-blur-sm text-slate-700 text-[8.5px] font-black border border-slate-200/70">
              {entry.rarity}
            </span>
          )}
        </div>

        <div className="mt-1.5 px-0.5 space-y-1">
          <div className="text-[11.5px] font-bold text-slate-800 leading-tight truncate">
            {entry.name}
          </div>

          {showBagActions ? (
            <div className="flex flex-col gap-1">
              <ShopCountdownBadge
                label={isTimedActive && entry.expiryLabel ? entry.expiryLabel : 'Permanent'}
                isPermanent={!isTimedActive}
                isUrgent={entry.isUrgent}
                compact
              />
              {entry.equipSlot && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleEquip(entry);
                  }}
                  className={`w-full py-1.5 rounded-xl text-[10.5px] font-extrabold transition cursor-pointer ${
                    equipped
                      ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      : 'bg-sky-500 text-white hover:bg-sky-600 shadow-sm'
                  }`}
                >
                  {isBusy ? '...' : equipped ? 'Unequip' : 'Equip'}
                </button>
              )}
            </div>
          ) : entry.owned ? (
            <div className="flex items-center justify-between gap-1">
              <ShopCountdownBadge
                label={
                  isTimedActive && entry.expiryLabel
                    ? entry.expiryLabel.replace(' left', '')
                    : 'Permanent'
                }
                isPermanent={!isTimedActive}
                isUrgent={entry.isUrgent}
                compact
              />
              {entry.equipSlot && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleEquip(entry);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[9.5px] font-extrabold cursor-pointer transition ${
                    equipped
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-sky-500 text-white hover:bg-sky-600'
                  }`}
                >
                  {equipped ? 'On' : 'Wear'}
                </button>
              )}
            </div>
          ) : entry.price ? (
            <div className="inline-flex items-center gap-1 tabular-nums">
              <IoisCoin3D variant="gold" size={14} />
              <span className="text-[11.5px] font-extrabold text-amber-600">
                {entry.price.toLocaleString()}
              </span>
            </div>
          ) : (
            <span className="inline-block px-1.5 py-[2px] rounded-md border border-sky-200 bg-sky-50 text-sky-600 text-[9.5px] font-bold leading-none">
              {entry.sourceBadge || 'Event Activity'}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !selectedItem) onClose();
      }}
    >
      <div className="w-full max-w-2xl h-[92vh] sm:h-[88vh] flex flex-col bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden text-slate-900 border border-slate-100">
        {/* Clean White Header (Screenshot Matched) */}
        <div className="px-4 py-3 bg-white flex items-center justify-between border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-800 transition cursor-pointer"
            aria-label="Close shop"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <h2 className="text-[16px] font-extrabold text-slate-900 tracking-tight">
            {activeTab === 'bag' ? 'My Bag' : activeTab === 'recharge' ? 'Top-Up Gold' : 'Shop'}
          </h2>

          <button
            type="button"
            onClick={() => {
              soundFx.click();
              setActiveTab(activeTab === 'bag' ? 'decorations' : 'bag');
            }}
            className={`relative w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              activeTab === 'bag'
                ? 'bg-sky-50 text-sky-600'
                : 'bg-amber-50 text-amber-500 hover:bg-amber-100'
            }`}
            aria-label="Toggle My Bag"
            title={activeTab === 'bag' ? 'Back to Shop' : 'Open My Bag'}
          >
            {activeTab === 'bag' ? (
              <ShoppingBag className="w-5 h-5" />
            ) : (
              <Backpack className="w-5 h-5" />
            )}
            {activeTab !== 'bag' && totalOwnedCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center tabular-nums">
                {totalOwnedCount}
              </span>
            )}
          </button>
        </div>

        {/* Balance Strip */}
        <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-500">Balance</span>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-amber-200/80 shadow-xs tabular-nums">
              <IoisCoin3D variant="gold" size={16} />
              <span className="text-xs font-black text-amber-600">
                <AnimatedCounterTicker
                  value={coinsBalance}
                  coinTier="gold"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-amber-600"
                />
              </span>
              <span className="text-[10px] font-bold text-slate-400">Gold</span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setActiveTab('recharge');
              }}
              className="w-7 h-7 rounded-full bg-amber-400 hover:bg-amber-500 text-slate-950 flex items-center justify-center shadow-xs transition cursor-pointer"
              aria-label="Top up Gold"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Clean Underline Tabs */}
        {activeTab !== 'recharge' && (
          <div className="px-3 bg-white border-b border-slate-100 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
            {SHOP_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setActiveTab(t.id);
                    setSubFilter('All');
                  }}
                  className={`relative px-3 py-2.5 text-[12.5px] whitespace-nowrap transition cursor-pointer shrink-0 ${
                    active ? 'font-extrabold text-sky-500' : 'font-semibold text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-sky-500" />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setActiveTab('bag');
              }}
              className={`relative px-3 py-2.5 text-[12.5px] whitespace-nowrap transition cursor-pointer shrink-0 ml-auto ${
                activeTab === 'bag'
                  ? 'font-extrabold text-sky-500'
                  : 'font-semibold text-slate-500 hover:text-slate-800'
              }`}
            >
              Bag ({totalOwnedCount})
              {activeTab === 'bag' && (
                <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-sky-500" />
              )}
            </button>
          </div>
        )}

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
          {activeTab === 'recharge' ? (
            <div className="rounded-3xl bg-slate-950 p-4 border border-slate-200 shadow-sm">
              <GoldRechargeSection
                playerStats={playerStats}
                onRecharged={(nextProg, msg) => {
                  onStatsUpdated(nextProg);
                  setNotice({ text: msg, ok: true });
                }}
              />
            </div>
          ) : activeTab === 'bag' ? (
            <>
              {/* Bag Summary Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-sky-50 border border-sky-100 px-3 py-2.5 text-center">
                  <div className="text-base font-black text-sky-600 tabular-nums">
                    {totalOwnedCount}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">Owned Items</div>
                </div>
                <div className="rounded-2xl bg-emerald-50 border border-emerald-100 px-3 py-2.5 text-center">
                  <div className="text-base font-black text-emerald-600 tabular-nums">
                    {totalEquippedCount}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">Equipped</div>
                </div>
                <div className="rounded-2xl bg-amber-50 border border-amber-100 px-3 py-2.5 text-center">
                  <div className="text-base font-black text-amber-600 tabular-nums">
                    {totalTimedOwnedCount}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">Timed Active</div>
                </div>
              </div>

              {/* Bag Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {BAG_FILTERS.map((f) => {
                  const active = bagFilter === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setBagFilter(f);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-sky-500 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>

              {bagItems.length === 0 ? (
                <div className="py-14 px-6 text-center rounded-3xl bg-slate-50 border border-dashed border-slate-200 space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center">
                    <Backpack className="w-7 h-7 text-slate-300" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-slate-700">Your Bag is empty here</p>
                    <p className="text-xs text-slate-400">
                      Unlock frames, rings, and mounts from Shop or Family Gacha.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('decorations')}
                    className="px-5 py-2 rounded-full bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                  >
                    Browse Decorations
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 pb-2">
                  {bagItems.map((entry) => renderCard(entry, true))}
                </div>
              )}
            </>
          ) : (
            <>
              {/* Bright Pastel Promo Banner (Screenshot Matched) */}
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setActiveTab('decorations');
                  setSubFilter('Frames');
                }}
                className="w-full text-left relative overflow-hidden rounded-2xl bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500 px-4 py-3.5 shadow-sm flex items-center justify-between gap-3 cursor-pointer hover:brightness-[1.03] transition"
              >
                <div className="pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full bg-white/20 blur-xl" />
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-11 h-11 relative flex items-center justify-center">
                    <AvatarWithFramePreview
                      photoUrl={userPhoto}
                      initials={userInitials}
                      frameId="sc-rainbow-unicorn"
                      sizeClass="w-8 h-8"
                    />
                  </div>
                  <div className="w-11 h-11 -ml-4 relative flex items-center justify-center">
                    <AvatarWithFramePreview
                      photoUrl={userPhoto}
                      initials={userInitials}
                      frameId="sc-picnic"
                      sizeClass="w-8 h-8"
                    />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-black text-white leading-tight drop-shadow-xs">
                    Live Frame Showcase
                  </div>
                  <div className="mt-0.5 inline-block px-2 py-0.5 rounded-md bg-amber-300 text-slate-950 text-[9.5px] font-black">
                    Try Frames On Your Photo
                  </div>
                </div>
              </button>

              {/* Sub-category filter chips */}
              {subCategories.length > 2 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {subCategories.map((sub) => {
                    const active = subFilter === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setSubFilter(sub);
                        }}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Grouped 3-Column Pastel Sections */}
              <div className="space-y-5 pb-3">
                {groupedSections.map(([sectionName, entries]) => (
                  <section key={sectionName} className="space-y-2.5">
                    <ShopSectionDivider
                      title={sectionName}
                      dotColor={SECTION_DOT_COLOR[sectionName] || 'bg-sky-300'}
                    />
                    <div className="grid grid-cols-3 gap-x-2.5 gap-y-3.5">
                      {entries.map((entry) => renderCard(entry, false))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}

          {/* Clean Light Footer Note (Screenshot Matched) */}
          <p className="pt-2 pb-4 text-center text-[10px] text-slate-400 leading-relaxed px-4">
            Virtual items in the Shop are for in-app use only. Spend Gold responsibly.
          </p>
        </div>
      </div>

      {/* Live Preview & Strict Purchase / Equip Bottom Sheet */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedItem(null);
          }}
        >
          <div className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-base font-black text-slate-900 truncate">
                    {selectedItem.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                    {selectedItem.subCategory}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {selectedItem.owned ? (
                    <ShopCountdownBadge
                      label={
                        selectedItem.expiresAt && selectedItem.expiresAt > nowMs && selectedItem.expiryLabel
                          ? selectedItem.expiryLabel
                          : 'Permanent'
                      }
                      isPermanent={!selectedItem.expiresAt || selectedItem.expiresAt <= nowMs}
                      isUrgent={selectedItem.isUrgent}
                    />
                  ) : selectedItem.durationDays ? (
                    <span className="text-[11px] font-bold text-slate-400">
                      Duration: {selectedItem.durationDays} days
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-emerald-600">
                      Permanent Decoration
                    </span>
                  )}
                  {selectedItem.badgePts && (
                    <span className="text-[11px] font-bold text-amber-600">
                      +{selectedItem.badgePts} Badge Pts
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Large Live Preview */}
            <div className="flex justify-center">
              <div className="w-40 h-40">
                <ShopItemVisual
                  item={selectedItem}
                  photoUrl={userPhoto}
                  initials={userInitials}
                  large
                />
              </div>
            </div>

            <p className="text-xs text-slate-500 text-center leading-relaxed px-2">
              {selectedItem.description}
            </p>

            {/* Action Area */}
            {selectedItem.owned && selectedItem.equipSlot ? (
              <button
                type="button"
                disabled={busyId === selectedItem.id}
                onClick={() => void handleEquip(selectedItem)}
                className={`w-full py-3 rounded-2xl text-sm font-black transition cursor-pointer flex items-center justify-center gap-2 ${
                  isEquipped(selectedItem)
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'bg-sky-500 text-white hover:bg-sky-600 shadow-md shadow-sky-500/25'
                }`}
              >
                {isEquipped(selectedItem) ? (
                  <>
                    <Check className="w-4 h-4" /> Equipped (Tap to Remove)
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Equip Live Now
                  </>
                )}
              </button>
            ) : selectedItem.owned ? (
              <div className="w-full py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-extrabold text-center flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4" /> Already in Your Bag
              </div>
            ) : selectedItem.catalogEntry && selectedItem.price ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                  <span className="font-bold text-slate-500">Strict Gold Price</span>
                  <span className="font-black text-amber-600 inline-flex items-center gap-1 tabular-nums">
                    <IoisCoin3D variant="gold" size={16} />
                    {selectedItem.price.toLocaleString()} Gold
                  </span>
                </div>
                {coinsBalance < selectedItem.price ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 py-3 px-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-extrabold text-center">
                      Need {(selectedItem.price - coinsBalance).toLocaleString()} more Gold
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(null);
                        setActiveTab('recharge');
                      }}
                      className="py-3 px-4 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                    >
                      Top-Up
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === selectedItem.id}
                    onClick={() => void handleBuy(selectedItem, Boolean(selectedItem.equipSlot))}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105 text-slate-950 text-sm font-black shadow-md shadow-amber-400/25 disabled:opacity-50 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {busyId === selectedItem.id ? (
                      'Processing...'
                    ) : selectedItem.rewardCoins ? (
                      `Redeem for ${selectedItem.price.toLocaleString()} Gold`
                    ) : selectedItem.equipSlot ? (
                      `Buy & Equip · ${selectedItem.price.toLocaleString()} Gold`
                    ) : (
                      `Buy Now · ${selectedItem.price.toLocaleString()} Gold`
                    )}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="w-full py-2.5 px-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Source: {selectedItem.sourceBadge || 'Special Event'}</span>
                </div>
                {selectedItem.unlocked && selectedItem.equipSlot ? (
                  <button
                    type="button"
                    disabled={busyId === selectedItem.id}
                    onClick={() => void handleEquip(selectedItem)}
                    className="w-full py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-black shadow-md cursor-pointer"
                  >
                    {isEquipped(selectedItem) ? 'Equipped (Tap to Remove)' : 'Equip Unlocked Frame'}
                  </button>
                ) : (
                  <p className="text-[11px] text-center text-slate-400 font-semibold">
                    {selectedItem.showcaseMeta?.actionHint ||
                      'Complete the activity above to unlock this item.'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
