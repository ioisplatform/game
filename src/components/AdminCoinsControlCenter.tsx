import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  History,
  Image as ImageIcon,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { OFFICIAL_UPI_RECEIVER } from '../data/playCountries';
import {
  adminCancelScheduledCoinApi,
  adminDirectCoinTransferApi,
  adminProcessCoinSellOrderApi,
  adminVerifyCoinBuyOrderApi,
  fetchAdminCoinsOverviewApi,
} from '../services/coinsClient';
import type {
  AdminCoinsOverviewResponse,
  AdminGrantCoinType,
  CoinBuyOrder,
} from '../types/playHub';
import { IoisCoin3D } from './play/IoisCoin3D';
import { AnimatedCounterTicker } from './play/AnimatedCounterTicker';
import { triggerRewardCelebration } from '../utils/celebrationBus';

interface AdminCoinsControlCenterProps {
  onDataMutated?: () => void;
}

export const AdminCoinsControlCenter: React.FC<AdminCoinsControlCenterProps> = ({
  onDataMutated,
}) => {
  const [subTab, setSubTab] = useState<'verify_buy' | 'sell_payouts' | 'direct_grant' | 'wallets_ledger'>('verify_buy');
  const [overview, setOverview] = useState<AdminCoinsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  // Verify Buy filter & per-order inputs
  const [buyFilter, setBuyFilter] = useState<'all' | 'pending_verification' | 'verified' | 'rejected'>('pending_verification');
  const [bonusByOrder, setBonusByOrder] = useState<Record<string, string>>({});
  const [noteByOrder, setNoteByOrder] = useState<Record<string, string>>({});
  const [inspectedBuyOrder, setInspectedBuyOrder] = useState<CoinBuyOrder | null>(null);
  const [zoomedShot, setZoomedShot] = useState(false);

  // Sell payout inputs
  const [payoutUtrByOrder, setPayoutUtrByOrder] = useState<Record<string, string>>({});
  const [sellNoteByOrder, setSellNoteByOrder] = useState<Record<string, string>>({});

  // Direct / Scheduled Transfer ("Kisi user ko kab kitna coins dena hai")
  const [userSearch, setUserSearch] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [grantCoinType, setGrantCoinType] = useState<AdminGrantCoinType>('gold');
  const [grantMode, setGrantMode] = useState<'credit' | 'deduct' | 'schedule'>('credit');
  const [grantAmount, setGrantAmount] = useState('500');
  const [grantScheduledFor, setGrantScheduledFor] = useState(() => {
    const dt = new Date(Date.now() + 30 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(
      dt.getMinutes()
    )}`;
  });
  const [grantNote, setGrantNote] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminCoinsOverviewApi();
      if (res.success) {
        setOverview(res);
        if (!targetUserId && res.userWallets?.length) {
          setTargetUserId(res.userWallets[0].userId);
        }
      } else {
        setNotice({ text: res.error || 'Admin coins overview लोड नहीं हो सका।', ok: false });
      }
    } catch {
      setNotice({ text: 'सर्वर से संपर्क करने में त्रुटि।', ok: false });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
    const timer = setInterval(() => void loadOverview(), 20000);
    return () => clearInterval(timer);
  }, []);

  const copyVal = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedText(val);
      setTimeout(() => setCopiedText(null), 1500);
    } catch {
      // ignore
    }
  };

  const filteredBuyOrders = useMemo(() => {
    const list = overview?.buyOrders || [];
    if (buyFilter === 'all') return list;
    return list.filter((o) => o.status === buyFilter);
  }, [overview?.buyOrders, buyFilter]);

  const filteredWallets = useMemo(() => {
    const list = overview?.userWallets || [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.userId.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
    );
  }, [overview?.userWallets, userSearch]);

  const selectedWallet = useMemo(
    () => (overview?.userWallets || []).find((w) => w.userId === targetUserId) || null,
    [overview?.userWallets, targetUserId]
  );

  const handleVerifyBuy = async (order: CoinBuyOrder, action: 'verify' | 'reject') => {
    if (busyId) return;
    setBusyId(order.id);
    setNotice(null);
    try {
      const bonus = Math.max(0, Math.floor(Number(bonusByOrder[order.id] || 0) || 0));
      const adminNote = noteByOrder[order.id]?.trim() || undefined;
      const res = await adminVerifyCoinBuyOrderApi({
        orderId: order.id,
        action,
        bonusCoins: action === 'verify' ? bonus : undefined,
        adminNote,
      });
      if (res.success) {
        if (action === 'verify') {
          const totalCredited = Math.max(0, Math.round(Number(order.coinsAmount || 0) + bonus));
          triggerRewardCelebration({
            goldDelta: order.coinTier === 'gold' ? totalCredited : 0,
            silverDelta: order.coinTier === 'silver' ? totalCredited : 0,
            diamondDelta: order.coinTier === 'diamond' ? totalCredited : 0,
            sourceLabel: `UPI Verified · Coins Sent to ${order.userName || order.userId}`,
            variant: 'transfer',
          });
        }
        setNotice({ text: res.message || 'Order updated!', ok: true });
        setInspectedBuyOrder(null);
        await loadOverview();
        onDataMutated?.();
      } else {
        setNotice({ text: res.error || 'Verify करने में समस्या।', ok: false });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleProcessSell = async (orderId: string, action: 'paid' | 'reject') => {
    if (busyId) return;
    setBusyId(orderId);
    setNotice(null);
    try {
      const payoutUtr = payoutUtrByOrder[orderId]?.trim() || '';
      const adminNote = sellNoteByOrder[orderId]?.trim() || undefined;
      const res = await adminProcessCoinSellOrderApi({
        orderId,
        action,
        payoutUtr: action === 'paid' ? payoutUtr : undefined,
        adminNote,
      });
      if (res.success) {
        setNotice({ text: res.message || 'Sell order updated!', ok: true });
        await loadOverview();
        onDataMutated?.();
      } else {
        setNotice({ text: res.error || 'Sell order प्रोसेस विफल।', ok: false });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDirectGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId || busyId) return;
    const amt = Math.floor(Number(grantAmount) || 0);
    setBusyId('direct_grant');
    setNotice(null);
    try {
      const res = await adminDirectCoinTransferApi({
        userId: targetUserId,
        coinType: grantCoinType,
        mode: grantMode,
        amount: amt,
        scheduledFor: grantMode === 'schedule' ? new Date(grantScheduledFor).toISOString() : undefined,
        note: grantNote.trim() || undefined,
      });
      if (res.success) {
        if (grantMode === 'instant' && amt > 0) {
          triggerRewardCelebration({
            goldDelta: grantCoinType === 'gold' ? amt : 0,
            silverDelta: grantCoinType === 'silver' ? amt : 0,
            diamondDelta: grantCoinType === 'diamond' ? amt : 0,
            familyDelta: grantCoinType === 'family' ? amt : 0,
            sourceLabel: `Admin Instant Transfer → ${selectedWallet?.fullName || targetUserId}`,
            variant: 'transfer',
          });
        }
        setNotice({ text: res.message || 'Coins action completed!', ok: true });
        setGrantNote('');
        await loadOverview();
        onDataMutated?.();
      } else {
        setNotice({ text: res.error || 'ट्रांसफर विफल।', ok: false });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelSchedule = async (scheduleId: string) => {
    if (busyId) return;
    setBusyId(scheduleId);
    setNotice(null);
    try {
      const res = await adminCancelScheduledCoinApi(scheduleId);
      if (res.success) {
        setNotice({ text: res.message || 'Schedule cancelled.', ok: true });
        await loadOverview();
      } else {
        setNotice({ text: res.error || 'रद्द करने में समस्या।', ok: false });
      }
    } finally {
      setBusyId(null);
    }
  };

  const stats = overview?.stats;

  return (
    <div className="glass-card p-4 sm:p-6 rounded-3xl border border-amber-500/30 space-y-5 text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white flex items-center gap-2 flex-wrap">
              IOIS Coins Buy / Sell &amp; UPI Verification Control Center
              <span className="text-[10.5px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/35 font-mono">
                {OFFICIAL_UPI_RECEIVER.upiId} · {OFFICIAL_UPI_RECEIVER.payeeName}
              </span>
            </h3>
            <p className="text-xs text-slate-300">
              यूजर द्वारा अपलोड किया गया पेमेंट स्क्रीनशॉट व UTR सत्यापित करके तुरंत Coins ट्रांसफर करें, Sell पेआउट करें या किसी भी यूजर को Scheduled/Instant Coins दें।
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35">
          <div className="text-[10.5px] font-bold text-amber-300">Pending Buy Verification</div>
          <div className="text-xl font-black text-white tabular-nums mt-0.5">
            {stats?.pendingBuyCount ?? 0} Orders
          </div>
          <div className="text-[10.5px] text-amber-200/80">₹{(stats?.pendingBuyInr ?? 0).toLocaleString()} Pending</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/35">
          <div className="text-[10.5px] font-bold text-emerald-300">Pending Sell Payouts</div>
          <div className="text-xl font-black text-white tabular-nums mt-0.5">
            {stats?.pendingSellCount ?? 0} Orders
          </div>
          <div className="text-[10.5px] text-emerald-200/80">₹{(stats?.pendingSellInr ?? 0).toLocaleString()} Payout Due</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-400/35">
          <div className="text-[10.5px] font-bold text-sky-300">Verified Revenue &amp; Schedules</div>
          <div className="text-xl font-black text-white tabular-nums mt-0.5">
            ₹{(stats?.verifiedInrTotal ?? 0).toLocaleString()}
          </div>
          <div className="text-[10.5px] text-sky-200/80">{stats?.scheduledCount ?? 0} Scheduled Grants Active</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/15 space-y-1">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Circulating Coin Supply</div>
          <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] font-black tabular-nums">
            <span className="text-amber-300">
              G: <AnimatedCounterTicker value={stats?.circulatingGold ?? 0} showDeltaPopup={false} />
            </span>
            <span className="text-slate-200">
              S: <AnimatedCounterTicker value={stats?.circulatingSilver ?? 0} showDeltaPopup={false} />
            </span>
            <span className="text-cyan-300">
              D: <AnimatedCounterTicker value={stats?.circulatingDiamond ?? 0} showDeltaPopup={false} />
            </span>
            <span className="text-emerald-300">
              F: <AnimatedCounterTicker value={stats?.circulatingFamily ?? 0} showDeltaPopup={false} />
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {[
          {
            id: 'verify_buy' as const,
            label: `Payment Verification (${stats?.pendingBuyCount ?? 0})`,
            icon: <ImageIcon className="w-3.5 h-3.5" />,
          },
          {
            id: 'sell_payouts' as const,
            label: `Sell Payout Queue (${stats?.pendingSellCount ?? 0})`,
            icon: <Banknote className="w-3.5 h-3.5" />,
          },
          {
            id: 'direct_grant' as const,
            label: 'User Coin Control & Schedule',
            icon: <CalendarClock className="w-3.5 h-3.5" />,
          },
          {
            id: 'wallets_ledger' as const,
            label: 'Wallets & Full Ledger',
            icon: <History className="w-3.5 h-3.5" />,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition ${
              subTab === t.id
                ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
                : 'bg-slate-900 border border-white/10 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
            notice.ok
              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
              : 'bg-rose-500/20 text-rose-200 border border-rose-400/35'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUB-TAB 1: PAYMENT VERIFICATION WITH USER SCREENSHOT PREVIEW */}
      {subTab === 'verify_buy' && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'pending_verification' as const, label: 'Pending Verify' },
                { id: 'verified' as const, label: 'Verified & Credited' },
                { id: 'rejected' as const, label: 'Rejected' },
                { id: 'all' as const, label: 'All Buy Orders' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBuyFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer ${
                    buyFilter === f.id
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-900 text-slate-300 border border-white/10'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-slate-400">
              Showing {filteredBuyOrders.length} orders · Receiver: <strong className="text-amber-300">{OFFICIAL_UPI_RECEIVER.upiId}</strong>
            </div>
          </div>

          {filteredBuyOrders.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/70 border border-white/10 text-center text-xs text-slate-400">
              इस श्रेणी में कोई Buy Order नहीं है।
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBuyOrders.map((order) => {
                const isPending = order.status === 'pending_verification';
                const isBusy = busyId === order.id;
                return (
                  <div
                    key={order.id}
                    className={`p-4 rounded-2xl border flex flex-col lg:flex-row gap-4 justify-between ${
                      isPending
                        ? 'bg-slate-900/95 border-amber-400/45 shadow-lg'
                        : 'bg-slate-900/60 border-white/10'
                    }`}
                  >
                    {/* Left: Prominent User Payment Screenshot Card */}
                    <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                      <div className="shrink-0 flex flex-col items-center gap-1.5">
                        {order.screenshotUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              setZoomedShot(false);
                              setInspectedBuyOrder(order);
                            }}
                            className="group relative w-32 h-40 rounded-xl overflow-hidden border-2 border-sky-400/60 bg-black shadow-md cursor-pointer"
                            title="क्लिक करके बड़ा पेमेंट स्क्रीनशॉट देखें"
                          >
                            <img
                              src={order.screenshotUrl}
                              alt={`Payment proof ${order.utr}`}
                              className="w-full h-full object-contain"
                            />
                            <div className="absolute inset-x-0 bottom-0 py-1 px-2 bg-black/75 text-[10px] font-black text-sky-200 flex items-center justify-center gap-1">
                              <ZoomIn className="w-3 h-3" />
                              <span>Full Screenshot</span>
                            </div>
                          </button>
                        ) : (
                          <div className="w-32 h-40 rounded-xl border border-dashed border-slate-700 bg-slate-950/80 flex flex-col items-center justify-center text-center p-2 text-slate-500">
                            <ImageIcon className="w-6 h-6 mb-1 opacity-60" />
                            <span className="text-[10px] font-bold">No Screenshot Uploaded</span>
                          </div>
                        )}
                      </div>

                      {/* Middle: Order Details */}
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <IoisCoin3D variant={order.coinTier} size={26} />
                          <span className="text-sm font-black text-white">
                            {order.userName} ({order.userId})
                          </span>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                              order.status === 'verified'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                : order.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                            }`}
                          >
                            {order.status === 'verified'
                              ? '✓ Verified & Transferred'
                              : order.status === 'rejected'
                              ? '✕ Rejected'
                              : '⏳ Pending Verification'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="p-2 rounded-xl bg-slate-950 border border-white/10">
                            <div className="text-[9.5px] text-slate-400">Coin Pack</div>
                            <div className="font-black text-amber-300 truncate">{order.packLabel}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-950 border border-white/10">
                            <div className="text-[9.5px] text-slate-400">Paid Amount</div>
                            <div className="font-black text-emerald-300 tabular-nums">₹{order.inrAmount}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-950 border border-white/10">
                            <div className="text-[9.5px] text-slate-400">UTR / Ref No.</div>
                            <button
                              type="button"
                              onClick={() => void copyVal(order.utr)}
                              className="font-black font-mono text-sky-300 flex items-center gap-1 cursor-pointer truncate max-w-full"
                            >
                              <span className="truncate">{order.utr}</span>
                              {copiedText === order.utr ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                            </button>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-950 border border-white/10">
                            <div className="text-[9.5px] text-slate-400">UPI Receiver</div>
                            <div className="font-bold text-slate-200 truncate text-[10.5px]">
                              {order.upiReceiverId}
                            </div>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                          <span>Order ID: <strong className="text-slate-200 font-mono">{order.id}</strong></span>
                          <span>Time: {new Date(order.createdAt).toLocaleString()}</span>
                          {order.userNote && <span className="text-cyan-300">Buyer Note: &ldquo;{order.userNote}&rdquo;</span>}
                        </div>
                        {order.adminNote && (
                          <div className="text-[11px] text-emerald-300 font-bold">Admin Note: {order.adminNote}</div>
                        )}
                      </div>
                    </div>

                    {/* Right: Instant Verify & Transfer Actions */}
                    {isPending && (
                      <div className="w-full lg:w-64 shrink-0 flex flex-col justify-between gap-2 p-3 rounded-2xl bg-slate-950/90 border border-white/10">
                        <div className="space-y-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1">
                              Optional Extra Bonus Coins
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={bonusByOrder[order.id] ?? ''}
                              onChange={(e) =>
                                setBonusByOrder((prev) => ({ ...prev, [order.id]: e.target.value }))
                              }
                              placeholder="0"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                          </div>
                          <input
                            type="text"
                            value={noteByOrder[order.id] ?? ''}
                            onChange={(e) =>
                              setNoteByOrder((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            placeholder="Admin Remark (optional)"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleVerifyBuy(order, 'verify')}
                            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{isBusy ? 'Processing...' : 'Verify & Instant Transfer'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleVerifyBuy(order, 'reject')}
                            className="w-full py-2 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject Payment</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: SELL PAYOUT QUEUE */}
      {subTab === 'sell_payouts' && (
        <div className="space-y-3">
          {(overview?.sellOrders || []).length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/70 border border-white/10 text-center text-xs text-slate-400">
              अभी कोई Sell Order नहीं है।
            </div>
          ) : (
            (overview?.sellOrders || []).map((sell) => {
              const isPending = sell.status === 'pending_payout';
              const isBusy = busyId === sell.id;
              return (
                <div
                  key={sell.id}
                  className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-col lg:flex-row justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <IoisCoin3D variant={sell.coinTier} size={24} />
                      <span className="text-sm font-black text-white">
                        {sell.userName} ({sell.userId})
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                          sell.status === 'paid'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : sell.status === 'rejected'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {sell.status === 'paid'
                          ? '✓ Paid'
                          : sell.status === 'rejected'
                          ? '↩ Rejected & Refunded'
                          : '⏳ Pending Payout'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-200 flex flex-wrap gap-3">
                      <span>
                        Sold: <strong>{sell.coinsAmount.toLocaleString()} {sell.coinTier.toUpperCase()}</strong>
                      </span>
                      <span className="text-emerald-300 font-black">Payout: ₹{sell.inrPayout}</span>
                      <button
                        type="button"
                        onClick={() => void copyVal(sell.userUpiId)}
                        className="text-sky-300 font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        UPI: {sell.userUpiId}
                        <Copy className="w-3 h-3" />
                      </button>
                      {sell.accountHolderName && <span>Name: {sell.accountHolderName}</span>}
                    </div>

                    <div className="text-[10.5px] text-slate-400">
                      Order: {sell.id} · {new Date(sell.createdAt).toLocaleString()}
                      {sell.payoutUtr && ` · Payout UTR: ${sell.payoutUtr}`}
                    </div>
                  </div>

                  {isPending && (
                    <div className="w-full lg:w-72 flex flex-col gap-2 p-3 rounded-xl bg-slate-950 border border-white/10">
                      <input
                        type="text"
                        value={payoutUtrByOrder[sell.id] ?? ''}
                        onChange={(e) =>
                          setPayoutUtrByOrder((prev) => ({ ...prev, [sell.id]: e.target.value }))
                        }
                        placeholder="Required: Payout UTR / Ref No."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                      />
                      <input
                        type="text"
                        value={sellNoteByOrder[sell.id] ?? ''}
                        onChange={(e) =>
                          setSellNoteByOrder((prev) => ({ ...prev, [sell.id]: e.target.value }))
                        }
                        placeholder="Optional remark"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleProcessSell(sell.id, 'paid')}
                          className="flex-1 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                        >
                          Mark Paid
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleProcessSell(sell.id, 'reject')}
                          className="flex-1 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold cursor-pointer"
                        >
                          Reject &amp; Refund
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SUB-TAB 3: USER COIN CONTROL ("KISI USER KO KAB KITNA COINS DENA HAI") */}
      {subTab === 'direct_grant' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleDirectGrant}
            className="lg:col-span-7 p-4 rounded-2xl bg-slate-900 border border-amber-400/35 space-y-3.5"
          >
            <h4 className="text-sm font-black text-amber-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Direct &amp; Scheduled User Coin Control (किस यूजर को कब कितना Coins देना है)
            </h4>

            {/* Search & Pick User */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="User Name, Username या User ID खोजें..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <select
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
              >
                {filteredWallets.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.fullName} ({u.userId}) — G:{u.coins} | S:{u.silverCoins} | D:{u.diamondCoins} | F:{u.familyCoins}
                  </option>
                ))}
              </select>
            </div>

            {selectedWallet && (
              <div className="p-2.5 rounded-xl bg-slate-950 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-black text-white">{selectedWallet.fullName}</span>
                <div className="flex flex-wrap gap-2 tabular-nums text-[11px] font-bold">
                  <span className="text-amber-300">Gold: {selectedWallet.coins.toLocaleString()}</span>
                  <span className="text-slate-200">Silver: {selectedWallet.silverCoins.toLocaleString()}</span>
                  <span className="text-cyan-300">Diamond: {selectedWallet.diamondCoins.toLocaleString()}</span>
                  <span className="text-emerald-300">Family: {selectedWallet.familyCoins.toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Select Coin Type */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'gold' as const, label: 'IOIS Gold', icon: <IoisCoin3D variant="gold" size={22} /> },
                  { id: 'silver' as const, label: 'IOIS Silver', icon: <IoisCoin3D variant="silver" size={22} /> },
                  { id: 'diamond' as const, label: 'IOIS Diamond', icon: <IoisCoin3D variant="diamond" size={22} /> },
                  { id: 'family' as const, label: 'Family Coins', icon: <span className="text-lg">🏰</span> },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setGrantCoinType(c.id)}
                  className={`p-2.5 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer transition ${
                    grantCoinType === c.id
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-white/10 text-slate-300'
                  }`}
                >
                  {c.icon}
                  <span>{c.label}</span>
                </button>
              ))}
            </div>

            {/* Action Mode */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'credit' as const, label: 'Instant Credit', icon: <PlusCircle className="w-3.5 h-3.5" /> },
                { id: 'deduct' as const, label: 'Deduct Coins', icon: <MinusCircle className="w-3.5 h-3.5" /> },
                { id: 'schedule' as const, label: 'Schedule Date/Time', icon: <Clock className="w-3.5 h-3.5" /> },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setGrantMode(m.id)}
                  className={`py-2 px-2.5 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                    grantMode === m.id
                      ? 'bg-sky-500 text-white border-sky-400'
                      : 'bg-slate-950 border-white/10 text-slate-300'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Coins Quantity</label>
                <input
                  type="number"
                  min={1}
                  max={10000000}
                  value={grantAmount}
                  onChange={(e) => setGrantAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-black text-white"
                />
              </div>
              {grantMode === 'schedule' ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    कब देना है (Release Date &amp; Time)
                  </label>
                  <input
                    type="datetime-local"
                    value={grantScheduledFor}
                    onChange={(e) => setGrantScheduledFor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Reason / Remark</label>
                  <input
                    type="text"
                    value={grantNote}
                    onChange={(e) => setGrantNote(e.target.value)}
                    placeholder="जैसे: Event Winner Bonus / Adjustment"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              )}
            </div>

            {grantMode === 'schedule' && (
              <input
                type="text"
                value={grantNote}
                onChange={(e) => setGrantNote(e.target.value)}
                placeholder="Scheduled Release Note (जैसे: Monthly Salary Bonus)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            )}

            <button
              type="submit"
              disabled={busyId === 'direct_grant' || !targetUserId}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>
                {grantMode === 'schedule'
                  ? `Schedule ${grantAmount} ${grantCoinType.toUpperCase()} Coins`
                  : grantMode === 'deduct'
                  ? `Deduct ${grantAmount} ${grantCoinType.toUpperCase()} Coins Now`
                  : `Instant Transfer ${grantAmount} ${grantCoinType.toUpperCase()} Coins`}
              </span>
            </button>
          </form>

          {/* Scheduled Releases Queue */}
          <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-400" />
              Scheduled Releases ({(overview?.scheduledGrants || []).length})
            </h4>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {(overview?.scheduledGrants || []).length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-950 text-xs text-slate-400 text-center">
                  कोई Scheduled ट्रांसफर नहीं है।
                </div>
              ) : (
                (overview?.scheduledGrants || []).map((g) => (
                  <div
                    key={g.id}
                    className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">
                        {g.userName} ({g.userId}) · +{g.amount.toLocaleString()} {g.coinType.toUpperCase()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Due: {new Date(g.scheduledFor).toLocaleString()} ·{' '}
                        <span
                          className={
                            g.status === 'executed'
                              ? 'text-emerald-300 font-bold'
                              : g.status === 'cancelled'
                              ? 'text-rose-300'
                              : 'text-amber-300 font-bold'
                          }
                        >
                          {g.status.toUpperCase()}
                        </span>
                      </div>
                      {g.note && <div className="text-[10px] text-sky-300 truncate">{g.note}</div>}
                    </div>
                    {g.status === 'scheduled' && (
                      <button
                        type="button"
                        disabled={busyId === g.id}
                        onClick={() => void handleCancelSchedule(g.id)}
                        className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer shrink-0"
                        title="Cancel Schedule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: WALLETS & FULL LEDGER */}
      {subTab === 'wallets_ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-black text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-300" />
                User Coin Wallets ({filteredWallets.length})
              </h4>
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Filter user..."
                className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white w-36"
              />
            </div>
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
              {filteredWallets.map((w) => (
                <button
                  key={w.userId}
                  type="button"
                  onClick={() => {
                    setTargetUserId(w.userId);
                    setSubTab('direct_grant');
                  }}
                  className="w-full p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-white/10 flex items-center justify-between gap-2 text-left cursor-pointer transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">
                      {w.fullName} <span className="text-slate-400 font-mono">({w.userId})</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px] font-black tabular-nums shrink-0">
                    <span className="text-amber-300">G:{w.coins}</span>
                    <span className="text-slate-200">S:{w.silverCoins}</span>
                    <span className="text-cyan-300">D:{w.diamondCoins}</span>
                    <span className="text-emerald-300">F:{w.familyCoins}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
            <h4 className="text-sm font-black text-white flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-emerald-300" />
              Complete Coin Audit Ledger ({(overview?.ledger || []).length})
            </h4>
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
              {(overview?.ledger || []).map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-white/5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-100 truncate">
                      {log.userName} ({log.userId}) — {log.note}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {log.coinType.toUpperCase()} · {log.action} · By {log.actor} ·{' '}
                      {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div
                    className={`font-black tabular-nums shrink-0 ${
                      log.amountDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {log.amountDelta >= 0 ? `+${log.amountDelta}` : log.amountDelta}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN ZOOMABLE SCREENSHOT INSPECTION & INSTANT VERIFY MODAL */}
      {inspectedBuyOrder && (
        <div
          className="fixed inset-0 z-[150] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectedBuyOrder(null);
          }}
        >
          <div className="w-full max-w-4xl max-h-[92vh] bg-slate-950 border-2 border-amber-400/50 rounded-3xl overflow-hidden flex flex-col lg:flex-row shadow-2xl">
            {/* Image Viewer Pane */}
            <div className="flex-1 bg-black flex flex-col min-h-[280px] max-h-[60vh] lg:max-h-[92vh]">
              <div className="px-4 py-2.5 bg-slate-900 border-b border-white/10 flex items-center justify-between">
                <span className="text-xs font-black text-sky-300 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4" />
                  User Uploaded Payment Screenshot ({inspectedBuyOrder.utr})
                </span>
                <button
                  type="button"
                  onClick={() => setZoomedShot((z) => !z)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  {zoomedShot ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                  <span>{zoomedShot ? 'Fit Screen' : 'Zoom 100%'}</span>
                </button>
              </div>
              <div className="flex-1 overflow-auto p-3 flex items-center justify-center">
                {inspectedBuyOrder.screenshotUrl && (
                  <img
                    src={inspectedBuyOrder.screenshotUrl}
                    alt={`Screenshot for ${inspectedBuyOrder.id}`}
                    className={
                      zoomedShot
                        ? 'max-w-none w-auto h-auto rounded-lg'
                        : 'max-h-[74vh] w-auto object-contain rounded-lg'
                    }
                  />
                )}
              </div>
            </div>

            {/* Side Verification Details & Actions */}
            <div className="w-full lg:w-80 shrink-0 p-4 sm:p-5 bg-slate-900 border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col justify-between gap-4 overflow-y-auto">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-amber-300">Verify Payment Proof</h4>
                  <button
                    type="button"
                    onClick={() => setInspectedBuyOrder(null)}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 rounded-2xl bg-slate-950 border border-white/10 space-y-1.5 text-xs">
                  <div className="font-black text-white text-sm">
                    {inspectedBuyOrder.userName} ({inspectedBuyOrder.userId})
                  </div>
                  <div className="text-amber-300 font-bold">{inspectedBuyOrder.packLabel}</div>
                  <div className="text-emerald-300 font-black text-base tabular-nums">
                    Amount: ₹{inspectedBuyOrder.inrAmount}
                  </div>
                  <div className="font-mono text-sky-300 select-all">
                    UTR: {inspectedBuyOrder.utr}
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Paid To: {inspectedBuyOrder.upiReceiverId} ({inspectedBuyOrder.upiReceiverName})
                  </div>
                  {inspectedBuyOrder.userNote && (
                    <div className="text-cyan-200 text-[11px]">Note: {inspectedBuyOrder.userNote}</div>
                  )}
                </div>

                {inspectedBuyOrder.status === 'pending_verification' && (
                  <div className="space-y-2">
                    <div>
                      <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                        Extra Bonus Coins (Optional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={bonusByOrder[inspectedBuyOrder.id] ?? ''}
                        onChange={(e) =>
                          setBonusByOrder((prev) => ({ ...prev, [inspectedBuyOrder.id]: e.target.value }))
                        }
                        placeholder="0"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={noteByOrder[inspectedBuyOrder.id] ?? ''}
                      onChange={(e) =>
                        setNoteByOrder((prev) => ({ ...prev, [inspectedBuyOrder.id]: e.target.value }))
                      }
                      placeholder="Verification Note (optional)"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                )}
              </div>

              {inspectedBuyOrder.status === 'pending_verification' ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={busyId === inspectedBuyOrder.id}
                    onClick={() => void handleVerifyBuy(inspectedBuyOrder, 'verify')}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify &amp; Instant Transfer Coins</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === inspectedBuyOrder.id}
                    onClick={() => void handleVerifyBuy(inspectedBuyOrder, 'reject')}
                    className="w-full py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Reject Order
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-white/5 text-center text-xs font-bold text-slate-300">
                  Status: {inspectedBuyOrder.status.toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
