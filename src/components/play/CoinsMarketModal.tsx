import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Banknote,
  Camera,
  Check,
  Clock,
  Coins,
  Copy,
  Crown,
  ExternalLink,
  Gift,
  History,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  COIN_TIER_META,
  GOLD_RECHARGE_PACKS,
  IOIS_GIFTCARD_PACKS,
  OFFICIAL_UPI_RECEIVER,
  CoinRechargePackItem,
} from '../../data/playCountries';
import {
  buyIoisGiftCardApi,
  convertDiamondToGoldApi,
  convertSilverToFamilyApi,
  fetchMyCoinsOrdersApi,
  redeemIoisGiftCardApi,
  submitCoinBuyOrderApi,
  submitCoinSellOrderApi,
} from '../../services/coinsClient';
import type {
  CoinBuyOrder,
  CoinSellOrder,
  CoinTierType,
  CoinTransferLog,
  GamerProgressClient,
  IoisGiftCardRecord,
} from '../../types/playHub';
import { compressImageFileToDataUrl } from '../../utils/imageCompress';
import { soundFx } from '../../utils/soundFx';
import { IoisCoin3D, IoisCoinStack3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { emitStatsRewardDiff } from '../../utils/celebrationBus';

export type CoinsMarketTab = 'overview' | 'buy' | 'sell' | 'utilities' | 'orders';

interface CoinsMarketModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  playerStats: GamerProgressClient | null;
  onStatsUpdated: (next: GamerProgressClient) => void;
  initialTab?: CoinsMarketTab;
  onOpenShop?: () => void;
  onOpenVip?: () => void;
  onOpenFamily?: () => void;
  onOpenGiftWall?: () => void;
}

export const CoinsMarketModal: React.FC<CoinsMarketModalProps> = ({
  open,
  onClose,
  userId,
  playerStats,
  onStatsUpdated,
  initialTab = 'overview',
  onOpenShop,
  onOpenVip,
  onOpenFamily,
  onOpenGiftWall,
}) => {
  const [tab, setTab] = useState<CoinsMarketTab>(initialTab);
  const [buyTier, setBuyTier] = useState<CoinTierType>('gold');
  const [selectedPack, setSelectedPack] = useState<CoinRechargePackItem | null>(
    GOLD_RECHARGE_PACKS.find((p) => p.tier === 'gold') || GOLD_RECHARGE_PACKS[3]
  );
  const [useCustomBuy, setUseCustomBuy] = useState(false);
  const [customBuyInr, setCustomBuyInr] = useState<string>('100');
  const [utrInput, setUtrInput] = useState('');
  const [buyerNote, setBuyerNote] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState<string>('');
  const [isUploadingShot, setIsUploadingShot] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [previewShotUrl, setPreviewShotUrl] = useState<string | null>(null);

  // Sell State
  const [sellTier, setSellTier] = useState<CoinTierType>('gold');
  const [sellCoinsInput, setSellCoinsInput] = useState<string>('500');
  const [sellUpiId, setSellUpiId] = useState('');
  const [sellHolderName, setSellHolderName] = useState(playerStats?.fullName || '');

  // Utilities State
  const [silverToFamInput, setSilverToFamInput] = useState<string>('100');
  const [diamondToGoldInput, setDiamondToGoldInput] = useState<string>('20');
  const [giftCardNote, setGiftCardNote] = useState('');
  const [redeemCodeInput, setRedeemCodeInput] = useState('');

  // Orders & Ledger
  const [buyOrders, setBuyOrders] = useState<CoinBuyOrder[]>([]);
  const [sellOrders, setSellOrders] = useState<CoinSellOrder[]>([]);
  const [giftCards, setGiftCards] = useState<IoisGiftCardRecord[]>([]);
  const [ledger, setLedger] = useState<CoinTransferLog[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const screenshotFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  const loadMyOrders = async () => {
    if (!userId) return;
    setLoadingOrders(true);
    try {
      const res = await fetchMyCoinsOrdersApi(userId);
      if (res.success) {
        setBuyOrders(res.buyOrders || []);
        setSellOrders(res.sellOrders || []);
        setGiftCards(res.giftCards || []);
        setLedger(res.ledger || []);
        if (res.progress) onStatsUpdated(res.progress);
      }
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (open && userId) {
      void loadMyOrders();
    }
  }, [open, userId]);

  const tierPacks = useMemo(
    () => GOLD_RECHARGE_PACKS.filter((p) => p.tier === buyTier),
    [buyTier]
  );

  useEffect(() => {
    const first = tierPacks[0];
    if (first && (!selectedPack || selectedPack.tier !== buyTier)) {
      setSelectedPack(first);
    }
  }, [buyTier, tierPacks, selectedPack]);

  if (!open) return null;

  const goldBal = Number(playerStats?.coins || 0);
  const silverBal = Number(playerStats?.silverCoins ?? 0);
  const diamondBal = Number(playerStats?.diamondCoins ?? 0);
  const familyBal = Number(playerStats?.familyCoins ?? 0);

  const activeBuyInr = useCustomBuy
    ? Math.max(0, Math.floor(Number(customBuyInr) || 0))
    : selectedPack?.inr || 0;
  const activeBuyCoins = useCustomBuy
    ? Math.round(activeBuyInr * COIN_TIER_META[buyTier].buyCoinsPerInr)
    : selectedPack?.gold || 0;

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(OFFICIAL_UPI_RECEIVER.upiId)}&pn=${encodeURIComponent(
    OFFICIAL_UPI_RECEIVER.payeeName
  )}&am=${activeBuyInr > 0 ? activeBuyInr : 49}&cu=INR&tn=${encodeURIComponent(
    `IOIS ${buyTier.toUpperCase()} Coins ${userId}`
  )}`;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_UPI_RECEIVER.upiId);
      setCopiedUpi(true);
      soundFx.click();
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      soundFx.click();
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // ignore
    }
  };

  const handlePickScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice({ text: 'कृपया केवल JPG, PNG या WebP पेमेंट स्क्रीनशॉट चुनें।', ok: false });
      return;
    }
    setIsUploadingShot(true);
    setNotice(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth: 1080,
        maxHeight: 1400,
        maxBytes: 300 * 1024,
        initialQuality: 0.86,
      });
      setScreenshotUrl(compressed);
      soundFx.click();
    } catch {
      setNotice({ text: 'स्क्रीनशॉट पढ़ने में त्रुटि आई, कृपया पुनः प्रयास करें।', ok: false });
    } finally {
      setIsUploadingShot(false);
    }
  };

  const handleSubmitBuy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || busy) return;
    const cleanUtr = utrInput.trim().toUpperCase();
    if (!/^[A-Za-z0-9_-]{6,36}$/.test(cleanUtr)) {
      setNotice({
        text: '8877490845@spicepay (Vikas Kumar) पर भुगतान के बाद सही 6–36 अंकों का UTR / Ref नंबर दर्ज करें।',
        ok: false,
      });
      return;
    }
    if (!screenshotUrl) {
      setNotice({
        text: 'कृपया भुगतान का स्क्रीनशॉट अपलोड करें ताकि एडमिन पैनल में देखकर तुरंत Coins ट्रांसफर कर सकें।',
        ok: false,
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await submitCoinBuyOrderApi({
        userId,
        ...(useCustomBuy
          ? { coinTier: buyTier, inrAmount: activeBuyInr }
          : { packId: selectedPack?.id }),
        utr: cleanUtr,
        screenshotUrl,
        userNote: buyerNote.trim() || undefined,
      });
      if (res.success && res.order) {
        soundFx.win();
        setBuyOrders((prev) => [res.order!, ...prev]);
        setUtrInput('');
        setBuyerNote('');
        setScreenshotUrl('');
        setNotice({
          text:
            res.message ||
            `रिक्वेस्ट सबमिट! Admin ${OFFICIAL_UPI_RECEIVER.upiId} पर आपका स्क्रीनशॉट और UTR वेरिफाई होते ही Coins तुरंत क्रेडिट हो जाएंगे।`,
          ok: true,
        });
        setTab('orders');
      } else {
        setNotice({ text: res.error || 'Buy रिक्वेस्ट विफल रही।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const sellMeta = COIN_TIER_META[sellTier];
  const sellQty = Math.max(0, Math.floor(Number(sellCoinsInput) || 0));
  const sellPayoutInr = Math.round(sellQty * sellMeta.sellInrPerCoin * 100) / 100;

  const handleSubmitSell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await submitCoinSellOrderApi({
        userId,
        coinTier: sellTier,
        coinsAmount: sellQty,
        userUpiId: sellUpiId.trim(),
        accountHolderName: sellHolderName.trim() || undefined,
      });
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.order) setSellOrders((prev) => [res.order!, ...prev]);
        setNotice({ text: res.message || 'Sell Order सबमिट हो गया!', ok: true });
        setTab('orders');
      } else {
        setNotice({ text: res.error || 'Sell Order विफल रहा।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleConvertSilverFamily = async () => {
    if (!userId || busy) return;
    const amt = Math.floor(Number(silverToFamInput) || 0);
    setBusy(true);
    setNotice(null);
    try {
      const res = await convertSilverToFamilyApi(userId, amt);
      if (res.success && res.progress) {
        soundFx.win();
        emitStatsRewardDiff(playerStats, res.progress, 'Silver Converted to Family Coins!', {
          variant: 'transfer',
          playSound: false,
        });
        onStatsUpdated(res.progress);
        setNotice({ text: res.message || 'Family Coins प्राप्त हुए!', ok: true });
        void loadMyOrders();
      } else {
        setNotice({ text: res.error || 'कन्वर्जन विफल रहा।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBuyGiftCard = async (cardPackId: string) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await buyIoisGiftCardApi({
        userId,
        cardPackId,
        recipientNote: giftCardNote.trim() || undefined,
      });
      if (res.success && res.progress) {
        soundFx.win();
        emitStatsRewardDiff(playerStats, res.progress, 'IOIS Giftcard Purchased!', {
          playSound: false,
        });
        onStatsUpdated(res.progress);
        if (res.giftCard) setGiftCards((prev) => [res.giftCard!, ...prev]);
        setGiftCardNote('');
        setNotice({ text: res.message || 'IOIS Giftcard खरीदा गया!', ok: true });
      } else {
        setNotice({ text: res.error || 'Giftcard खरीद विफल।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRedeemGiftCard = async () => {
    if (!userId || busy || !redeemCodeInput.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await redeemIoisGiftCardApi(userId, redeemCodeInput.trim());
      if (res.success && res.progress) {
        soundFx.win();
        emitStatsRewardDiff(playerStats, res.progress, 'IOIS Giftcard Redeemed!', {
          variant: 'jackpot',
          playSound: false,
        });
        onStatsUpdated(res.progress);
        setRedeemCodeInput('');
        setNotice({ text: res.message || 'Giftcard रिडीम हो गया!', ok: true });
        void loadMyOrders();
      } else {
        setNotice({ text: res.error || 'Giftcard रिडीम विफल।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConvertDiamondGold = async () => {
    if (!userId || busy) return;
    const amt = Math.floor(Number(diamondToGoldInput) || 0);
    setBusy(true);
    setNotice(null);
    try {
      const res = await convertDiamondToGoldApi(userId, amt);
      if (res.success && res.progress) {
        soundFx.win();
        emitStatsRewardDiff(playerStats, res.progress, 'Diamond Swapped to IOIS Gold!', {
          variant: 'transfer',
          playSound: false,
        });
        onStatsUpdated(res.progress);
        setNotice({ text: res.message || 'Gold Coins प्राप्त हुए!', ok: true });
        void loadMyOrders();
      } else {
        setNotice({ text: res.error || 'एक्सचेंज विफल।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const pendingBuyCount = buyOrders.filter((o) => o.status === 'pending_verification').length;
  const pendingSellCount = sellOrders.filter((o) => o.status === 'pending_payout').length;

  return (
    <div
      className="fixed inset-0 z-[96] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[93vh] flex flex-col bg-slate-950 border border-amber-400/30 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IoisCoinStack3D tier="diamond" packLevel={5} size={46} className="shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                IOIS Coins Exchange &amp; 3D Wallet
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Admin Verified UPI
                </span>
              </h2>
              <p className="text-[11px] text-slate-300">
                Buy / Sell Gold, Silver &amp; Diamond Coins · Official UPI:{' '}
                <strong className="text-amber-300 font-mono">{OFFICIAL_UPI_RECEIVER.upiId}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Coins Wallet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Coin Live Balance Strip */}
        <div className="px-4 py-2.5 bg-slate-900/90 border-b border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/35 flex items-center gap-2">
            <IoisCoin3D variant="gold" size={24} />
            <div className="min-w-0">
              <div className="text-[9.5px] font-bold text-amber-300 uppercase">IOIS Gold</div>
              <div className="text-sm font-black text-white tabular-nums">
                <AnimatedCounterTicker
                  value={goldBal}
                  coinTier="gold"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-amber-300"
                />
              </div>
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-slate-400/10 border border-slate-300/35 flex items-center gap-2">
            <IoisCoin3D variant="silver" size={24} />
            <div className="min-w-0">
              <div className="text-[9.5px] font-bold text-slate-200 uppercase">IOIS Silver</div>
              <div className="text-sm font-black text-white tabular-nums">
                <AnimatedCounterTicker
                  value={silverBal}
                  coinTier="silver"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-slate-200"
                />
              </div>
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-cyan-500/10 border border-cyan-400/35 flex items-center gap-2">
            <IoisCoin3D variant="diamond" size={24} />
            <div className="min-w-0">
              <div className="text-[9.5px] font-bold text-cyan-300 uppercase">IOIS Diamond</div>
              <div className="text-sm font-black text-white tabular-nums">
                <AnimatedCounterTicker
                  value={diamondBal}
                  coinTier="diamond"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-cyan-300"
                />
              </div>
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-400/35 flex items-center gap-2">
            <IoisCoin3D variant="family" size={24} />
            <div className="min-w-0">
              <div className="text-[9.5px] font-bold text-emerald-300 uppercase">Family Coins</div>
              <div className="text-sm font-black text-white tabular-nums">
                <AnimatedCounterTicker
                  value={familyBal}
                  coinTier="family"
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-emerald-300"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-4 py-2 bg-slate-950 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'overview' as const, label: '3 Coin Roles', icon: <Coins className="w-3.5 h-3.5" /> },
            { id: 'buy' as const, label: 'Buy Coins (UPI)', icon: <Upload className="w-3.5 h-3.5" /> },
            { id: 'sell' as const, label: 'Sell Coins (₹)', icon: <Banknote className="w-3.5 h-3.5" /> },
            { id: 'utilities' as const, label: 'Giftcard & Swap', icon: <Ticket className="w-3.5 h-3.5" /> },
            {
              id: 'orders' as const,
              label: `Orders${pendingBuyCount + pendingSellCount > 0 ? ` (${pendingBuyCount + pendingSellCount})` : ''}`,
              icon: <History className="w-3.5 h-3.5" />,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setNotice(null);
              }}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition ${
                tab === item.id
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {notice && (
          <div
            className={`mx-4 mt-3 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
              notice.ok
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                : 'bg-rose-500/20 text-rose-200 border border-rose-400/35'
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} className="shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {(['gold', 'silver', 'diamond'] as CoinTierType[]).map((tKey) => {
                  const meta = COIN_TIER_META[tKey];
                  const bal = tKey === 'gold' ? goldBal : tKey === 'silver' ? silverBal : diamondBal;
                  return (
                    <div
                      key={tKey}
                      className="rounded-2xl bg-slate-900 border border-white/10 overflow-hidden flex flex-col justify-between"
                    >
                      <div className={`p-4 bg-gradient-to-br ${meta.accentGradient} text-white`}>
                        <div className="flex items-center justify-between gap-2">
                          <IoisCoin3D variant={tKey} size={46} />
                          <div className="text-right">
                            <div className="text-[10px] font-black uppercase tracking-wider opacity-85">
                              Balance
                            </div>
                            <div className="text-2xl font-black tabular-nums">
                              <AnimatedCounterTicker
                                value={bal}
                                coinTier={tKey}
                                isReady={Boolean(playerStats)}
                                deltaClassName="text-white"
                              />
                            </div>
                          </div>
                        </div>
                        <h3 className="mt-2.5 text-base font-black">{meta.title}</h3>
                        <p className="text-[11px] font-bold opacity-90">{meta.roleTitleHi}</p>
                      </div>

                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <p className="text-[11px] text-slate-300 leading-relaxed">{meta.roleDescHi}</p>
                          <div className="space-y-1 pt-1">
                            {meta.useCases.map((u) => (
                              <div
                                key={u}
                                className="text-[11px] font-semibold text-slate-200 bg-slate-950/70 px-2.5 py-1.5 rounded-lg border border-white/5"
                              >
                                {u}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setBuyTier(tKey);
                              setTab('buy');
                            }}
                            className="flex-1 py-2 px-2.5 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer hover:brightness-105"
                          >
                            Buy {meta.shortName}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSellTier(tKey);
                              setSellCoinsInput(String(meta.minSellCoins));
                              setTab('sell');
                            }}
                            className="flex-1 py-2 px-2.5 rounded-xl bg-white/10 text-white text-[11px] font-bold cursor-pointer hover:bg-white/20"
                          >
                            Sell (₹)
                          </button>
                          {tKey === 'gold' && onOpenGiftWall && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenGiftWall();
                              }}
                              className="w-full py-2 rounded-xl bg-rose-500/20 text-rose-200 border border-rose-400/30 text-[11px] font-extrabold cursor-pointer"
                            >
                              🎁 Send / Receive Gold Gifts
                            </button>
                          )}
                          {tKey === 'silver' && (
                            <button
                              type="button"
                              onClick={() => setTab('utilities')}
                              className="w-full py-2 px-2 rounded-xl bg-slate-700/70 text-slate-100 border border-slate-500/40 text-[11px] font-extrabold cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <IoisCoin3D variant="family" size={16} />
                              <span>Family Swap &amp; Buy Giftcard</span>
                            </button>
                          )}
                          {tKey === 'diamond' && onOpenVip && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenVip();
                              }}
                              className="w-full py-2 rounded-xl bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 text-[11px] font-extrabold cursor-pointer"
                            >
                              👑 Activate Royal VIP 1–11
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {onOpenShop && (
                <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-300">
                    <strong className="text-white">Shop Integration:</strong> Silver Coins से Frames/Bubbles, Diamond से Luxury Mounts और Family Coins से Family Boosts खरीदें।
                  </div>
                  <div className="flex items-center gap-2">
                    {onOpenFamily && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenFamily();
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
                        >
                          <IoisCoin3D variant="family" size={15} />
                          <span>Family Hub</span>
                        </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenShop();
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Open Boutique →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'buy' && (
            <form onSubmit={handleSubmitBuy} className="space-y-4">
              {/* Step 1: Select Coin Tier */}
              <div className="grid grid-cols-3 gap-2">
                {(['silver', 'gold', 'diamond'] as CoinTierType[]).map((t) => {
                  const active = buyTier === t;
                  const meta = COIN_TIER_META[t];
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setBuyTier(t);
                        setUseCustomBuy(false);
                        soundFx.click();
                      }}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                        active
                          ? `bg-gradient-to-br ${meta.accentGradient} border-white/50 text-white shadow-lg`
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <IoisCoin3D variant={t} size={32} />
                      <div className="min-w-0">
                        <div className="text-xs font-black leading-snug break-words">{meta.title}</div>
                        <div className="text-[10px] opacity-85">₹1 = {meta.buyCoinsPerInr} Coins</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Step 2: Select Pack or Custom Amount */}
              <div className="rounded-2xl bg-slate-900 border border-white/10 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-200">
                    1. पैक या कस्टम राशि चुनें ({COIN_TIER_META[buyTier].title})
                  </span>
                  <button
                    type="button"
                    onClick={() => setUseCustomBuy((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-amber-300 cursor-pointer"
                  >
                    {useCustomBuy ? 'Preset Packs चुनें' : 'Custom ₹ Amount'}
                  </button>
                </div>

                {!useCustomBuy ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {tierPacks.map((pack, i) => {
                      const active = selectedPack?.id === pack.id;
                      const level = (Math.min(6, Math.max(1, i * 2 + 2)) as 1 | 2 | 3 | 4 | 5 | 6);
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          onClick={() => {
                            setSelectedPack(pack);
                            soundFx.click();
                          }}
                          className={`p-3 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center gap-1.5 ${
                            active
                              ? 'bg-amber-400/20 border-amber-400 ring-1 ring-amber-400/50'
                              : 'bg-slate-950/70 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <IoisCoinStack3D tier={pack.tier} packLevel={level} size={52} />
                          <div className="text-sm font-black text-white tabular-nums">
                            {pack.gold.toLocaleString()} {pack.tierLabel}
                          </div>
                          <div className="text-[10px] text-emerald-300 font-bold">+{pack.charms} Charms</div>
                          <span className="px-3 py-1 rounded-full bg-white text-slate-950 text-xs font-black tabular-nums">
                            Pay ₹{pack.inr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-slate-950/70 p-3 rounded-xl border border-white/10">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        भुगतान राशि (₹20 – ₹1,00,000)
                      </label>
                      <input
                        type="number"
                        min={20}
                        max={100000}
                        value={customBuyInr}
                        onChange={(e) => setCustomBuyInr(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-black text-white outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center gap-2.5">
                      <IoisCoin3D variant={buyTier} size={32} />
                      <div>
                        <div className="text-[10px] text-amber-200 font-bold">मिलने वाले Coins</div>
                        <div className="text-base font-black text-white tabular-nums">
                          {activeBuyCoins.toLocaleString()} {COIN_TIER_META[buyTier].shortName}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Step 3: Official UPI Details (8877490845@spicepay - Vikas Kumar) + Screenshot & UTR */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950/80 border border-amber-400/40 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      2. Official UPI पर ₹{activeBuyInr} Pay करें
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      SpicePay Verified
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-slate-400">Official Receiver UPI ID</div>
                        <div className="text-sm font-black font-mono text-amber-300 select-all">
                          {OFFICIAL_UPI_RECEIVER.upiId}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedUpi ? 'Copied' : 'Copy UPI'}</span>
                      </button>
                    </div>
                    <div className="text-xs text-slate-200 flex items-center justify-between pt-1.5 border-t border-white/10">
                      <span className="text-slate-400">Payee / Account Name:</span>
                      <strong className="text-emerald-300">{OFFICIAL_UPI_RECEIVER.payeeName}</strong>
                    </div>
                    <div className="text-xs text-slate-200 flex items-center justify-between">
                      <span className="text-slate-400">Payable Amount:</span>
                      <strong className="text-white tabular-nums">₹{activeBuyInr}</strong>
                    </div>
                  </div>

                  <a
                    href={upiDeepLink}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 hover:brightness-105"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Open UPI App &amp; Pay ₹{activeBuyInr} to Vikas Kumar</span>
                  </a>

                  <p className="text-[10.5px] text-slate-300 leading-relaxed">
                    भुगतान करने के बाद दाईं ओर <strong>12-अंकों का UTR नंबर</strong> और{' '}
                    <strong>Payment Screenshot</strong> अपलोड करें। Admin द्वारा वेरिफाई करते ही Coins तुरंत आपके वॉलेट में जुड़ जाएंगे।
                  </p>
                </div>

                {/* Proof Upload + UTR */}
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-3">
                  <div className="text-xs font-black text-white flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-sky-400" />
                    3. UTR &amp; Payment Screenshot अपलोड करें
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      UPI / UTR Reference Number <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="जैसे: 435189023412 (6–36 अंक)"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Payment Screenshot (Admin Panel में दिखेगा) <span className="text-rose-400">*</span>
                    </label>
                    <input
                      ref={screenshotFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePickScreenshot}
                      className="hidden"
                    />
                    {screenshotUrl ? (
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-400/50 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setPreviewShotUrl(screenshotUrl)}
                          className="relative w-16 h-20 rounded-lg overflow-hidden border border-white/20 shrink-0 group cursor-pointer"
                        >
                          <img
                            src={screenshotUrl}
                            alt="Uploaded Payment Proof"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <ZoomIn className="w-4 h-4 text-white" />
                          </span>
                        </button>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Screenshot Ready
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => screenshotFileRef.current?.click()}
                              className="px-2.5 py-1 rounded-lg bg-white/10 text-[10.5px] font-bold text-white cursor-pointer"
                            >
                              Change Photo
                            </button>
                            <button
                              type="button"
                              onClick={() => setScreenshotUrl('')}
                              className="px-2 py-1 rounded-lg bg-rose-500/20 text-[10.5px] font-bold text-rose-300 cursor-pointer flex items-center gap-1"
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
                        onClick={() => screenshotFileRef.current?.click()}
                        className="w-full py-4 px-3 rounded-xl border-2 border-dashed border-sky-400/50 bg-sky-500/5 hover:bg-sky-500/10 text-center cursor-pointer transition flex flex-col items-center gap-1"
                      >
                        <Upload className="w-5 h-5 text-sky-400" />
                        <span className="text-xs font-extrabold text-sky-200">
                          {isUploadingShot ? 'स्क्रीनशॉट संपीड़ित हो रहा है...' : '📸 Tap to Upload Payment Screenshot'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          JPG / PNG / WebP · तुरंत Admin Verification के लिए
                        </span>
                      </button>
                    )}
                  </div>

                  <div>
                    <input
                      type="text"
                      value={buyerNote}
                      onChange={(e) => setBuyerNote(e.target.value)}
                      placeholder="Optional Note (जैसे: PhonePe से भेजा)"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy || isUploadingShot}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black shadow-lg hover:brightness-105 disabled:opacity-50 cursor-pointer"
                  >
                    {busy
                      ? 'Submitting Request...'
                      : `Submit Payment Proof (${activeBuyCoins.toLocaleString()} ${COIN_TIER_META[buyTier].shortName})`}
                  </button>
                </div>
              </div>
            </form>
          )}

          {tab === 'sell' && (
            <form onSubmit={handleSubmitSell} className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {(['gold', 'silver', 'diamond'] as CoinTierType[]).map((t) => {
                  const active = sellTier === t;
                  const meta = COIN_TIER_META[t];
                  const bal = t === 'gold' ? goldBal : t === 'silver' ? silverBal : diamondBal;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setSellTier(t);
                        setSellCoinsInput(String(meta.minSellCoins));
                        soundFx.click();
                      }}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                        active
                          ? `bg-gradient-to-br ${meta.accentGradient} border-white/50 text-white shadow-lg`
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <IoisCoin3D variant={t} size={32} />
                      <div className="min-w-0">
                        <div className="text-xs font-black leading-snug break-words">{meta.title}</div>
                        <div className="text-[10px] opacity-90 tabular-nums">
                          Bal: <AnimatedCounterTicker value={bal} showDeltaPopup={false} /> · Min {meta.minSellCoins}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      बेचने के लिए {sellMeta.title} मात्रा (Min: {sellMeta.minSellCoins.toLocaleString()})
                    </label>
                    <input
                      type="number"
                      min={sellMeta.minSellCoins}
                      value={sellCoinsInput}
                      onChange={(e) => setSellCoinsInput(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-black text-white outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/35 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-emerald-300">अनुमानित UPI पेआउट</div>
                      <div className="text-xl font-black text-white tabular-nums">₹{sellPayoutInr.toFixed(2)}</div>
                    </div>
                    <div className="text-right text-[10px] text-slate-300">
                      Rate: ₹{sellMeta.sellInrPerCoin}/coin
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      आपकी Payout UPI ID <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={sellUpiId}
                      onChange={(e) => setSellUpiId(e.target.value)}
                      placeholder="जैसे: yourname@okicici या 98xxxx@paytm"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={sellHolderName}
                      onChange={(e) => setSellHolderName(e.target.value)}
                      placeholder="बैंक / UPI धारक का नाम"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-black shadow-lg hover:brightness-105 disabled:opacity-50 cursor-pointer"
                  >
                    {busy ? 'Submitting...' : `Sell ${sellQty.toLocaleString()} ${sellMeta.shortName} for ₹${sellPayoutInr.toFixed(2)}`}
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-400">
                नोट: Sell Order सबमिट करते ही Coins सुरक्षित Escrow में होल्ड होते हैं। यदि Admin किसी कारण से ऑर्डर अस्वीकृत करता है, तो पूरे Coins तुरंत आपके वॉलेट में वापस (Refund) हो जाते हैं।
              </p>
            </form>
          )}

          {tab === 'utilities' && (
            <div className="space-y-4">
              {/* Silver Utility 1: Silver -> Family Coins & Diamond -> Gold */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      <IoisCoin3D variant="silver" size={24} />
                      Silver → Family Coins (1 : 2)
                    </h3>
                    <span className="text-[11px] font-bold text-emerald-300 tabular-nums">
                      Bal: <AnimatedCounterTicker value={silverBal} showDeltaPopup={false} /> Silver
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    IOIS Silver Coins को तुरंत दुगने Family Coins (1 Silver = 2 Family) में बदलें।
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={10}
                      value={silverToFamInput}
                      onChange={(e) => setSilverToFamInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-black text-white"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleConvertSilverFamily}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-black cursor-pointer inline-flex items-center gap-1.5 shrink-0"
                    >
                      <span>Get {(Math.max(0, Math.floor(Number(silverToFamInput) || 0)) * 2).toLocaleString()}</span>
                      <IoisCoin3D variant="family" size={16} />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900 border border-cyan-500/35 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-cyan-200 flex items-center gap-2">
                      <IoisCoin3D variant="diamond" size={24} />
                      Diamond → Gold Coins (1 : 10)
                    </h3>
                    <span className="text-[11px] font-bold text-cyan-300 tabular-nums">
                      Bal: <AnimatedCounterTicker value={diamondBal} showDeltaPopup={false} /> 💎
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    1 IOIS Diamond Coin को 10 IOIS Gold Coins में तुरंत एक्सचेंज करें।
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={diamondToGoldInput}
                      onChange={(e) => setDiamondToGoldInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-black text-white"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleConvertDiamondGold}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Get {(Math.max(0, Math.floor(Number(diamondToGoldInput) || 0)) * 10).toLocaleString()} Gold
                    </button>
                  </div>
                </div>
              </div>

              {/* Silver Utility 2: Buy & Redeem IOIS Giftcards */}
              <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Gift className="w-4 h-4 text-amber-300" />
                    IOIS Silver Giftcards (Buy &amp; Share / Redeem)
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={redeemCodeInput}
                      onChange={(e) => setRedeemCodeInput(e.target.value.toUpperCase())}
                      placeholder="IOIS-GC-XXXXXX"
                      className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white w-40"
                    />
                    <button
                      type="button"
                      disabled={busy || !redeemCodeInput.trim()}
                      onClick={handleRedeemGiftCard}
                      className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-40"
                    >
                      Redeem Code
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={giftCardNote}
                  onChange={(e) => setGiftCardNote(e.target.value)}
                  placeholder="Optional Gift Message (जैसे: Happy Birthday दोस्त!)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {IOIS_GIFTCARD_PACKS.map((gc) => (
                    <div
                      key={gc.id}
                      className={`p-3.5 rounded-2xl bg-gradient-to-br ${gc.gradient} border border-white/20 flex flex-col justify-between gap-2.5`}
                    >
                      <div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-black/30 text-amber-200">
                          {gc.badge}
                        </span>
                        <div className="mt-1.5 text-sm font-black text-white">{gc.title}</div>
                        <div className="mt-1 text-[11px] text-white/90 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <IoisCoin3D variant="gold" size={15} />
                            <span>+{gc.rewardGoldCoins} IOIS Gold</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <IoisCoin3D variant="family" size={15} />
                            <span>+{gc.rewardFamilyCoins} Family Coins</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleBuyGiftCard(gc.id)}
                        className="w-full py-2 rounded-xl bg-white text-slate-950 text-xs font-black flex items-center justify-center gap-1 cursor-pointer hover:brightness-95"
                      >
                        <IoisCoin3D variant="silver" size={16} />
                        <span>Buy · {gc.costSilverCoins} Silver</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">मेरी Buy / Sell रिक्वेस्ट, Giftcards और Coin Ledger</h3>
                <button
                  type="button"
                  onClick={() => void loadMyOrders()}
                  disabled={loadingOrders}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                >
                  {loadingOrders ? 'Loading...' : 'Refresh'}
                </button>
              </div>

              {/* Buy Orders */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-amber-300">
                  Buy Orders ({buyOrders.length}) · Receiver: {OFFICIAL_UPI_RECEIVER.upiId}
                </div>
                {buyOrders.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-900 border border-white/10 text-xs text-slate-400">
                    अभी कोई Coin Buy ऑर्डर नहीं है।
                  </div>
                ) : (
                  <div className="space-y-2">
                    {buyOrders.map((o) => (
                      <div
                        key={o.id}
                        className="p-3 rounded-2xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <IoisCoin3D variant={o.coinTier} size={30} />
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white flex items-center gap-2 flex-wrap">
                              <span>{o.packLabel}</span>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold ${
                                  o.status === 'verified'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : o.status === 'rejected'
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {o.status === 'verified'
                                  ? '✓ Verified & Credited'
                                  : o.status === 'rejected'
                                  ? '✕ Rejected'
                                  : '⏳ Pending Admin Verify'}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-slate-400 font-mono">
                              UTR: {o.utr} · ₹{o.inrAmount} · {new Date(o.createdAt).toLocaleString()}
                            </div>
                            {o.adminNote && <div className="text-[10.5px] text-sky-300 mt-0.5">{o.adminNote}</div>}
                          </div>
                        </div>

                        {o.screenshotUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewShotUrl(o.screenshotUrl!)}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                            <span>Screenshot</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sell Orders */}
              {sellOrders.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-emerald-300">Sell Orders ({sellOrders.length})</div>
                  <div className="space-y-2">
                    {sellOrders.map((s) => (
                      <div
                        key={s.id}
                        className="p-3 rounded-2xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-black text-white">
                            {s.coinsAmount.toLocaleString()} IOIS {s.coinTier.toUpperCase()} → ₹{s.inrPayout} ({s.userUpiId})
                          </div>
                          <div className="text-[10.5px] text-slate-400">
                            {s.payoutUtr ? `Payout UTR: ${s.payoutUtr} · ` : ''}
                            {new Date(s.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] px-2.5 py-1 rounded-lg font-extrabold ${
                            s.status === 'paid'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : s.status === 'rejected'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {s.status === 'paid'
                            ? '✓ Paid'
                            : s.status === 'rejected'
                            ? '↩ Rejected & Refunded'
                            : '⏳ Pending Payout'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Giftcards */}
              {giftCards.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-cyan-300">My IOIS Giftcards ({giftCards.length})</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {giftCards.map((gc) => (
                      <div
                        key={gc.id}
                        className="p-3 rounded-xl bg-slate-900 border border-cyan-500/30 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black font-mono text-amber-300">{gc.code}</div>
                          <div className="text-[10.5px] text-slate-300">
                            {gc.title} · +{gc.rewardGoldCoins} Gold, +{gc.rewardFamilyCoins} Fam
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Status: {gc.status === 'redeemed' ? `Redeemed by ${gc.redeemedByName}` : 'Active'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(gc.code)}
                          className="px-2.5 py-1 rounded-lg bg-white/10 text-[10.5px] font-bold cursor-pointer"
                        >
                          {copiedCode === gc.code ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ledger */}
              {ledger.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-slate-300">Recent Coin Activity Ledger</div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {ledger.map((l) => (
                      <div
                        key={l.id}
                        className="px-3 py-2 rounded-xl bg-slate-900/80 border border-white/5 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-200 leading-snug break-words">{l.note}</div>
                          <div className="text-[10px] text-slate-400">
                            {l.coinType.toUpperCase()} · {new Date(l.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <div
                          className={`font-black tabular-nums shrink-0 ${
                            l.amountDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {l.amountDelta >= 0 ? `+${l.amountDelta}` : l.amountDelta}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Screenshot Full-Screen Zoom Modal */}
      {previewShotUrl && (
        <div
          className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewShotUrl(null)}
        >
          <div className="relative max-w-2xl max-h-[88vh] flex flex-col items-center gap-3">
            <img
              src={previewShotUrl}
              alt="Payment Screenshot Preview"
              className="max-h-[80vh] w-auto rounded-2xl border border-white/20 shadow-2xl object-contain"
            />
            <button
              type="button"
              onClick={() => setPreviewShotUrl(null)}
              className="px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-black cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
