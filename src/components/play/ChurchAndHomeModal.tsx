import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Heart,
  HeartHandshake,
  HelpCircle,
  Home,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ECOSYSTEM_SHOP_ITEMS } from '../../data/ioisEcosystemCatalog';
import {
  churchBlessApi,
  churchDivorceApi,
  churchProposeApi,
  churchRespondApi,
} from '../../services/ecosystemClient';
import {
  ChurchProposal,
  GamerProgressClient,
  LeaderboardEntryClient,
  WeddingCeremonyRecord,
} from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import { soundFx } from '../../utils/soundFx';
import { emitGiftFx, emitLiveToast } from '../../utils/celebrationBus';

interface ChurchAndHomeModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'propose' | 'weddings' | 'my_home' | 'bff';
  userId: string;
  playerStats: GamerProgressClient | null;
  leaderboard: LeaderboardEntryClient[];
  proposals: ChurchProposal[];
  weddings: WeddingCeremonyRecord[];
  onStatsUpdated: (next: GamerProgressClient) => void;
  onProposalsUpdated: (next: ChurchProposal[]) => void;
  onWeddingsUpdated: (next: WeddingCeremonyRecord[]) => void;
}

const BLESS_PACKS = [50, 100, 250] as const;

export const ChurchAndHomeModal: React.FC<ChurchAndHomeModalProps> = ({
  open,
  onClose,
  initialTab = 'propose',
  userId,
  playerStats,
  leaderboard,
  proposals,
  weddings,
  onStatsUpdated,
  onProposalsUpdated,
  onWeddingsUpdated,
}) => {
  const [tab, setTab] = useState<'propose' | 'weddings' | 'my_home' | 'bff'>(
    playerStats?.coupleSpace && initialTab === 'propose' ? 'my_home' : initialTab
  );
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [partnerSearch, setPartnerSearch] = useState<string>('');
  const [selectedRingId, setSelectedRingId] = useState<string>('ring_flower');
  const [blessAmount, setBlessAmount] = useState<number>(50);
  const [message, setMessage] = useState('Will you be my partner on IOIS GAMING INDIA?');
  const [showGuide, setShowGuide] = useState(false);
  const [confirmDivorce, setConfirmDivorce] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const rings = useMemo(
    () => ECOSYSTEM_SHOP_ITEMS.filter((i) => i.category === 'relationship' && i.subCategory === 'Wedding Ring'),
    []
  );
  const ownedSet = useMemo(() => new Set(playerStats?.ownedItems || []), [playerStats?.ownedItems]);
  const incomingProposals = useMemo(
    () => proposals.filter((p) => p.toUserId.toUpperCase() === userId.toUpperCase() && p.status === 'pending'),
    [proposals, userId]
  );
  const couple = playerStats?.coupleSpace || null;
  const bffList = useMemo(() => Object.values(playerStats?.relationships || {}), [playerStats?.relationships]);

  const candidates = useMemo(() => {
    const q = partnerSearch.trim().toLowerCase();
    return leaderboard
      .filter((p) => p.userId.toUpperCase() !== userId.toUpperCase())
      .filter((p) => !q || p.fullName.toLowerCase().includes(q) || p.userId.toLowerCase().includes(q))
      .slice(0, 18);
  }, [leaderboard, userId, partnerSearch]);

  const selectedRing = useMemo(
    () => rings.find((r) => r.id === selectedRingId) || rings[0],
    [rings, selectedRingId]
  );
  const selectedPartner = useMemo(
    () => leaderboard.find((p) => p.userId.toUpperCase() === targetUserId.toUpperCase()) || null,
    [leaderboard, targetUserId]
  );

  if (!open) return null;

  const coinsBalance = playerStats?.coins ?? 0;
  const ringOwned = Boolean(selectedRing && ownedSet.has(selectedRing.id));
  const ringCost = selectedRing ? (ringOwned ? 0 : selectedRing.price) : 0;
  const insufficientForRing = !ringOwned && coinsBalance < ringCost;

  const marriedDays = couple?.marriedAt
    ? Math.max(1, Math.ceil((Date.now() - new Date(couple.marriedAt).getTime()) / 86400000))
    : 1;

  const fireCeremonyFx = (opts: {
    ringId: string;
    ringName: string;
    ringIcon: string;
    partnerA: string;
    partnerB: string;
    isPreview?: boolean;
    tier?: 'epic' | 'luxury';
    costCoins?: number;
  }) => {
    soundFx.win();
    emitGiftFx({
      giftId: opts.ringId,
      giftLabel: opts.isPreview ? `${opts.ringName} Ceremony` : `${opts.ringName} Wedding!`,
      giftIcon: opts.ringIcon,
      count: 1,
      costCoins: opts.costCoins ?? (opts.tier === 'luxury' ? 500 : 120),
      senderName: opts.partnerA,
      receiverName: opts.partnerB,
      isPreview: opts.isPreview,
      tier: opts.tier || 'luxury',
    });
  };

  const syncPartnerBadge = (partnerName?: string) => {
    if (typeof window === 'undefined' || !userId) return;
    try {
      const key = `iois_user_partner_${userId.toUpperCase()}`;
      if (partnerName) window.localStorage.setItem(key, partnerName);
      else window.localStorage.removeItem(key);
      window.dispatchEvent(new Event('iois_user_frame_updated'));
    } catch {
      // ignore storage error
    }
  };

  const handlePropose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !targetUserId || busy) return;
    if (insufficientForRing) {
      setNotice({
        text: `Need ${(ringCost - coinsBalance).toLocaleString()} more Gold for ${selectedRing?.name}.`,
        ok: false,
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await churchProposeApi(userId, targetUserId, selectedRingId, message);
      if (res.success && res.progress) {
        onStatsUpdated(res.progress);
        if (res.weddings) onWeddingsUpdated(res.weddings);
        const marriedNow = Boolean(res.progress.coupleSpace);
        if (selectedRing) {
          fireCeremonyFx({
            ringId: selectedRing.id,
            ringName: selectedRing.name,
            ringIcon: selectedRing.icon,
            partnerA: playerStats?.fullName || 'You',
            partnerB: res.progress.coupleSpace?.partnerName || selectedPartner?.fullName || 'Partner',
            tier: marriedNow ? 'luxury' : 'epic',
          });
        }
        if (marriedNow) {
          syncPartnerBadge(res.progress.coupleSpace?.partnerName);
          setTab('my_home');
        }
        const leftCoins = Number(res.progress.coins ?? 0).toLocaleString();
        const msg = marriedNow
          ? `Wedding celebrated with ${res.progress.coupleSpace?.partnerName}! Left: ${leftCoins} Gold`
          : `Proposal sent with ${selectedRing?.name || 'Wedding Ring'}! Left: ${leftCoins} Gold`;
        setNotice({ text: msg, ok: true });
        emitLiveToast({ kind: 'gift', title: marriedNow ? 'Married!' : 'Proposal Sent', message: msg });
      } else {
        setNotice({ text: res.error || 'Could not send proposal.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleRespond = async (proposal: ChurchProposal, accept: boolean) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await churchRespondApi(userId, proposal.id, accept);
      if (res.success) {
        if (res.progress) onStatsUpdated(res.progress);
        if (res.proposals) onProposalsUpdated(res.proposals);
        if (res.weddings) onWeddingsUpdated(res.weddings);
        if (accept) {
          fireCeremonyFx({
            ringId: proposal.ringId,
            ringName: proposal.ringName,
            ringIcon: proposal.ringIcon,
            partnerA: proposal.fromName,
            partnerB: playerStats?.fullName || 'You',
            tier: 'luxury',
          });
          syncPartnerBadge(proposal.fromName);
          setTab('my_home');
        }
        const leftCoins = Number(res.progress?.coins ?? coinsBalance).toLocaleString();
        setNotice({
          text: accept
            ? `Wedding celebrated with ${proposal.fromName}! Balance: ${leftCoins} Gold`
            : `Proposal declined. Balance: ${leftCoins} Gold`,
          ok: true,
        });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleBless = async (w: WeddingCeremonyRecord) => {
    if (!userId || busy) return;
    if (coinsBalance < blessAmount) {
      setNotice({
        text: `Need ${(blessAmount - coinsBalance).toLocaleString()} more Gold to send a blessing.`,
        ok: false,
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await churchBlessApi(userId, w.id, blessAmount);
      if (res.success) {
        soundFx.win();
        if (res.progress) onStatsUpdated(res.progress);
        if (res.weddings) onWeddingsUpdated(res.weddings);
        emitGiftFx({
          giftId: `bless_${w.id}`,
          giftLabel: `Wedding Blessing (${blessAmount} Gold)`,
          giftIcon: '💐',
          count: 1,
          costCoins: blessAmount,
          senderName: playerStats?.fullName || 'You',
          receiverName: `${w.partnerAName} & ${w.partnerBName}`,
          tier: blessAmount >= 250 ? 'luxury' : blessAmount >= 100 ? 'epic' : 'standard',
        });
        const leftCoins = Number(res.progress?.coins ?? Math.max(0, coinsBalance - blessAmount)).toLocaleString();
        setNotice({
          text: `Sent ${blessAmount} Gold blessing to ${w.partnerAName} & ${w.partnerBName}! Left: ${leftCoins} Gold`,
          ok: true,
        });
      } else {
        setNotice({ text: res.error || 'Could not send blessing.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleDivorce = async () => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await churchDivorceApi(userId);
      if (res.success && res.progress) {
        onStatsUpdated(res.progress);
        syncPartnerBadge(undefined);
        setConfirmDivorce(false);
        const leftCoins = Number(res.progress.coins ?? 0).toLocaleString();
        setNotice({ text: `Marriage ended cleanly. Balance: ${leftCoins} Gold`, ok: true });
        setTab('propose');
      }
    } catch {
      setNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl h-[92dvh] sm:h-[88vh] flex flex-col bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden text-slate-900 border border-slate-100">
        {/* Clean White Pastel Header */}
        <div className="px-4 py-3 bg-white border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Church and Home"
            className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-800 transition cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center min-w-0">
            <h2 className="text-[16px] font-extrabold text-slate-900 tracking-tight truncate">
              Church &amp; My Home
            </h2>
            <p className="text-[10.5px] font-semibold text-slate-400">
              Partner Rings · Weddings · Couple Space
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              aria-label="Church guide"
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 tabular-nums">
              <IoisCoin3D variant="gold" size={14} />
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
        </div>

        {/* Underline Navigation Tabs */}
        <div className="px-4 bg-white border-b border-slate-100 flex items-center gap-5 overflow-x-auto no-scrollbar shrink-0">
          {(
            [
              { id: 'propose', label: 'Propose', icon: <Heart className="w-3.5 h-3.5" /> },
              { id: 'weddings', label: `Weddings (${weddings.length})`, icon: <Sparkles className="w-3.5 h-3.5" /> },
              { id: 'my_home', label: 'My Home', icon: <Home className="w-3.5 h-3.5" /> },
              { id: 'bff', label: `BFF (${bffList.length})`, icon: <Users className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundFx.click();
                setTab(t.id);
              }}
              className={`relative py-2.5 text-[13px] whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                tab === t.id
                  ? 'font-extrabold text-rose-500'
                  : 'font-semibold text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {tab === t.id && (
                <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-rose-500" />
              )}
            </button>
          ))}
        </div>

        {/* Collapsible Guide */}
        {showGuide && (
          <div className="mx-4 mt-3 p-3 rounded-2xl bg-rose-50 border border-rose-100 text-[11.5px] text-rose-900 space-y-1 shrink-0">
            <div className="font-extrabold">How Church &amp; My Home works</div>
            <p>Choose a Wedding Ring and propose to any player. Once accepted, your Couple Space unlocks automatically with live wedding ceremonies.</p>
            <p>Guests can send Blessings using Gold to grow Love &amp; Blessing points. Strict Gold pricing applies with no extra free EXP.</p>
          </div>
        )}

        {/* Notice */}
        {notice && (
          <div
            className={`mx-4 mt-2.5 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between border shrink-0 ${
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

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-3.5 bg-white">
          {/* Incoming Proposals Banner */}
          {incomingProposals.length > 0 && (
            <div className="rounded-2xl bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 border border-rose-200 p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-rose-600">
                Incoming Marriage Proposals ({incomingProposals.length})
              </div>
              {incomingProposals.map((prop) => (
                <div
                  key={prop.id}
                  className="rounded-xl bg-white border border-rose-100 p-3 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900">
                      {prop.ringIcon} {prop.fromName} proposed with {prop.ringName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                      &ldquo;{prop.message}&rdquo;
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRespond(prop, true)}
                      className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 hover:brightness-105 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRespond(prop, false)}
                      className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 1: PROPOSE */}
          {tab === 'propose' && (
            <form onSubmit={handlePropose} className="space-y-4 pb-3">
              {/* Live Partner Ring Preview Card */}
              <div className="rounded-3xl bg-gradient-to-br from-rose-50 via-pink-50/70 to-amber-50 border border-rose-100 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-bold text-rose-500">
                    Live Partner Ring Preview
                  </div>
                  {selectedRing && (
                    <button
                      type="button"
                      onClick={() =>
                        fireCeremonyFx({
                          ringId: selectedRing.id,
                          ringName: selectedRing.name,
                          ringIcon: selectedRing.icon,
                          partnerA: playerStats?.fullName || 'You',
                          partnerB: selectedPartner?.fullName || 'Your Partner',
                          isPreview: true,
                          tier: 'luxury',
                        })
                      }
                      className="px-3 py-1 rounded-full bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Preview Ceremony</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-center gap-4 sm:gap-7 py-1">
                  <div className="flex flex-col items-center gap-1 min-w-0 w-20">
                    <LiveAnimatedAvatar
                      src={playerStats?.photoUrl}
                      alt={playerStats?.fullName || 'You'}
                      seed={userId}
                      size={52}
                      isLive
                      level={playerStats?.level || 1}
                      variant="sakura_dream"
                    />
                    <span className="text-[10.5px] font-bold text-slate-800 truncate w-full text-center">
                      {playerStats?.fullName || 'You'}
                    </span>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-rose-200 shadow-sm flex items-center justify-center text-3xl">
                      {selectedRing?.icon || '💍'}
                    </div>
                    <span className="text-[9.5px] font-bold text-rose-500 mt-1 whitespace-nowrap">
                      {selectedRing?.name || 'Wedding Ring'}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1 min-w-0 w-20">
                    {selectedPartner ? (
                      <>
                        <LiveAnimatedAvatar
                          src={selectedPartner.photoUrl}
                          alt={selectedPartner.fullName}
                          seed={selectedPartner.userId}
                          size={52}
                          isLive={selectedPartner.online !== false}
                          level={selectedPartner.level}
                          variant="sakura_dream"
                        />
                        <span className="text-[10.5px] font-bold text-slate-800 truncate w-full text-center">
                          {selectedPartner.fullName}
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="w-[52px] h-[52px] rounded-full border-2 border-dashed border-rose-200 bg-white/80 flex items-center justify-center text-rose-300">
                          <Heart className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap">
                          Pick partner
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {couple && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 flex items-center justify-between gap-2">
                  <span>
                    Married to <strong>{couple.partnerName}</strong> ({couple.ringIcon} {couple.ringName})
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('my_home')}
                    className="text-emerald-700 font-extrabold underline cursor-pointer shrink-0"
                  >
                    Open Home
                  </button>
                </div>
              )}

              {/* Step 1: Select Wedding Ring */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-slate-800">1. Select Wedding Ring</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {rings.map((r) => {
                    const selected = selectedRingId === r.id;
                    const owned = ownedSet.has(r.id);
                    return (
                      <button
                        type="button"
                        key={r.id}
                        onClick={() => {
                          soundFx.click();
                          setSelectedRingId(r.id);
                        }}
                        className={`rounded-2xl p-3 border text-left transition cursor-pointer ${
                          selected
                            ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-100 shadow-xs'
                            : 'bg-slate-50/80 border-slate-100 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-2xl shadow-xs">
                            {r.icon}
                          </div>
                          {owned ? (
                            <span className="text-[10px] font-extrabold text-emerald-600">
                              Owned
                            </span>
                          ) : (
                            <span className="text-[11px] font-black text-amber-600 inline-flex items-center gap-0.5 tabular-nums">
                              <IoisCoin3D variant="gold" size={12} /> {r.price}
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] font-extrabold text-slate-800 mt-2 truncate">
                          {r.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Choose Partner */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-slate-800">2. Choose Partner</div>
                  <div className="relative w-44">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={partnerSearch}
                      onChange={(e) => setPartnerSearch(e.target.value)}
                      placeholder="Search player..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-full bg-slate-100 text-[11px] text-slate-800 outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto overscroll-contain pr-0.5">
                  {candidates.map((p) => {
                    const active = targetUserId === p.userId;
                    return (
                      <button
                        type="button"
                        key={p.userId}
                        onClick={() => {
                          soundFx.click();
                          setTargetUserId(p.userId);
                        }}
                        className={`p-2 rounded-2xl border flex items-center gap-2 text-left transition cursor-pointer ${
                          active
                            ? 'bg-rose-50 border-rose-400 ring-1 ring-rose-200'
                            : 'bg-slate-50/70 border-slate-100 hover:border-slate-200'
                        }`}
                      >
                        <LiveAnimatedAvatar
                          src={p.photoUrl}
                          alt={p.fullName}
                          seed={p.userId || p.fullName}
                          size={36}
                          isLive={p.online !== false}
                          level={p.level}
                          variant="sakura_dream"
                        />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold text-slate-900 truncate">
                            {p.fullName}
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            Lv.{p.level}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Proposal Vow */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-800">
                  3. Proposal Vow Message
                </label>
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={140}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 outline-none focus:border-rose-400"
                />
              </div>

              <button
                type="submit"
                disabled={!targetUserId || busy || insufficientForRing || Boolean(couple)}
                className="w-full py-3 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 hover:brightness-105 disabled:opacity-45 text-white text-sm font-extrabold transition shadow-lg shadow-rose-500/20 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Heart className="w-4 h-4 fill-white/30" />
                <span>
                  {busy
                    ? 'Sending...'
                    : couple
                    ? 'Already Married (See My Home)'
                    : insufficientForRing
                    ? `Need ${(ringCost - coinsBalance).toLocaleString()} more Gold`
                    : ringOwned
                    ? 'Send Proposal (Ring Owned)'
                    : `Send Proposal · ${ringCost.toLocaleString()} Gold`}
                </span>
              </button>
            </form>
          )}

          {/* TAB 2: WEDDINGS */}
          {tab === 'weddings' && (
            <div className="space-y-3 pb-3">
              {/* Strict Gold Blessing Amount Switch */}
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[11.5px] font-bold text-slate-600">Blessing Amount</span>
                <div className="flex items-center gap-1.5">
                  {BLESS_PACKS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setBlessAmount(amt);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer tabular-nums ${
                        blessAmount === amt
                          ? 'bg-rose-500 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {amt} Gold
                    </button>
                  ))}
                </div>
              </div>

              {weddings.length === 0 ? (
                <div className="py-12 text-center rounded-3xl bg-slate-50 border border-slate-100 text-xs text-slate-500">
                  No weddings celebrated yet. Send a proposal to start the first ceremony!
                </div>
              ) : (
                weddings.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl bg-gradient-to-r from-rose-50 via-white to-amber-50/70 border border-rose-100 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-rose-500 flex items-center gap-1">
                        <span>{w.ringIcon}</span>
                        <span className="truncate">{w.themeTitle}</span>
                      </div>
                      <div className="text-[14px] font-extrabold text-slate-900 mt-0.5 truncate">
                        {w.partnerAName} &amp; {w.partnerBName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        Popularity {w.popularity.toLocaleString()} · Blessings {w.blessingCount}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy || coinsBalance < blessAmount}
                      onClick={() => void handleBless(w)}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 to-rose-400 hover:brightness-105 disabled:opacity-45 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Bless · {blessAmount} Gold
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: MY HOME */}
          {tab === 'my_home' && (
            <div className="space-y-3.5 pb-3">
              {!couple ? (
                <div className="py-12 px-5 text-center rounded-3xl bg-gradient-to-br from-rose-50 via-white to-sky-50 border border-slate-100 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-white border border-rose-100 shadow-xs flex items-center justify-center text-3xl">
                    🏡
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">Your Couple Space is empty</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Propose to a friend with a Wedding Ring to unlock your Couple Space, live ring showcase, and wedding blessings.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('propose')}
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-extrabold cursor-pointer shadow-md shadow-rose-500/20"
                  >
                    Go to Propose
                  </button>
                </div>
              ) : (
                <>
                  {/* Married Couple Hero Card */}
                  <div className="rounded-3xl bg-gradient-to-br from-rose-50 via-pink-50/75 to-amber-50 border border-rose-200/80 p-5 space-y-4">
                    <div className="flex items-center justify-center gap-5">
                      <div className="flex flex-col items-center gap-1">
                        <LiveAnimatedAvatar
                          src={playerStats?.photoUrl}
                          alt={playerStats?.fullName || 'You'}
                          seed={userId}
                          size={58}
                          isLive
                          level={playerStats?.level || 1}
                          variant="sakura_dream"
                        />
                        <span className="text-xs font-extrabold text-slate-900">
                          {playerStats?.fullName || 'You'}
                        </span>
                      </div>

                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 rounded-2xl bg-white border border-rose-200 shadow-sm flex items-center justify-center text-3xl">
                          {couple.ringIcon}
                        </div>
                        <span className="text-[10px] font-bold text-rose-500 mt-1 tabular-nums">
                          Day {marriedDays}
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-1">
                        <LiveAnimatedAvatar
                          src={couple.partnerPhotoUrl}
                          alt={couple.partnerName}
                          seed={couple.partnerUserId}
                          size={58}
                          isLive
                          level={playerStats?.level || 1}
                          variant="sakura_dream"
                        />
                        <span className="text-xs font-extrabold text-slate-900">
                          {couple.partnerName}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                      <div className="rounded-2xl bg-white/90 border border-white py-2 px-1">
                        <div className="text-sm font-black text-rose-600">
                          {couple.lovePoints.toLocaleString()}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-500">Love</div>
                      </div>
                      <div className="rounded-2xl bg-white/90 border border-white py-2 px-1">
                        <div className="text-sm font-black text-amber-600">
                          {couple.blessingPoints.toLocaleString()}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-500">Blessing</div>
                      </div>
                      <div className="rounded-2xl bg-white/90 border border-white py-2 px-1">
                        <div className="text-xs font-extrabold text-slate-800 truncate px-1 mt-0.5">
                          {couple.ringName}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-500">Ring</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          fireCeremonyFx({
                            ringId: couple.ringId,
                            ringName: couple.ringName,
                            ringIcon: couple.ringIcon,
                            partnerA: playerStats?.fullName || 'You',
                            partnerB: couple.partnerName,
                            isPreview: true,
                            tier: 'luxury',
                          })
                        }
                        className="flex-1 py-2 rounded-full bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Celebrate Again</span>
                      </button>

                      {confirmDivorce ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDivorce()}
                            className="px-3.5 py-2 rounded-full bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDivorce(false)}
                            className="px-3 py-2 rounded-full bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDivorce(true)}
                          className="px-4 py-2 rounded-full bg-white/80 hover:bg-slate-100 border border-slate-200 text-slate-500 text-xs font-bold cursor-pointer"
                        >
                          Divorce
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Recent Couple Blessings */}
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-2.5">
                    <div className="text-xs font-extrabold text-slate-800">
                      Recent Blessings &amp; Gifts
                    </div>
                    {couple.recentGifts.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No wedding blessings yet. Invite guests from the Weddings tab!
                      </p>
                    ) : (
                      couple.recentGifts.map((g) => (
                        <div
                          key={g.id}
                          className="rounded-xl bg-white border border-slate-100 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate text-slate-700">
                            {g.giftIcon} <strong className="text-slate-900">{g.fromName}</strong> sent {g.giftLabel}
                          </span>
                          <span className="text-rose-500 font-extrabold tabular-nums shrink-0">
                            +{g.popularity} Pop
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: BFF SPACE */}
          {tab === 'bff' && (
            <div className="space-y-3 pb-3">
              <div className="rounded-2xl bg-sky-50 border border-sky-100 p-3.5 text-xs text-slate-700 flex items-start gap-2">
                <HeartHandshake className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  Create <strong>Bestie / Crush / Royal Duo / Sibling</strong> bonds from any player&apos;s profile to grow your BFF Space.
                </span>
              </div>

              {bffList.length === 0 ? (
                <div className="py-12 text-center rounded-3xl bg-slate-50 border border-slate-100 text-xs text-slate-400">
                  No active BFF or relationship slots yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {bffList.map((rel) => {
                    const affinityPct = Math.min(100, Math.round(((rel.affinity || 0) / 500) * 100));
                    return (
                      <div
                        key={rel.withUserId}
                        className="rounded-2xl bg-white border border-slate-200/80 p-3.5 space-y-2 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[13px] font-extrabold text-slate-900 truncate">
                              {rel.withName}
                            </div>
                            <div className="text-[11px] font-bold text-rose-500 tabular-nums">
                              {rel.tag} · Affinity {rel.affinity}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Active
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-400"
                            style={{ width: `${Math.max(affinityPct, rel.affinity > 0 ? 8 : 0)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
