import React, { useMemo, useState } from 'react';
import {
  Check,
  Heart,
  HeartHandshake,
  HelpCircle,
  Home,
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
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import { soundFx } from '../../utils/soundFx';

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
  const [selectedRingId, setSelectedRingId] = useState<string>('ring_flower');
  const [message, setMessage] = useState('Will you be my partner on IOIS GAMING INDIA?');
  const [showGuide, setShowGuide] = useState(false);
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

  if (!open) return null;

  const marriedDays = couple?.marriedAt
    ? Math.max(1, Math.ceil((Date.now() - new Date(couple.marriedAt).getTime()) / 86400000))
    : 1;

  const handlePropose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !targetUserId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await churchProposeApi(userId, targetUserId, selectedRingId, message);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.weddings) onWeddingsUpdated(res.weddings);
        setNotice({ text: res.message || 'प्रस्ताव भेजा गया!', ok: true });
        if (res.progress.coupleSpace) setTab('my_home');
      } else {
        setNotice({ text: res.error || 'प्रस्ताव विफल रहा।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleRespond = async (proposalId: string, accept: boolean) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await churchRespondApi(userId, proposalId, accept);
      if (res.success) {
        soundFx.win();
        if (res.progress) onStatsUpdated(res.progress);
        if (res.proposals) onProposalsUpdated(res.proposals);
        if (res.weddings) onWeddingsUpdated(res.weddings);
        if (accept) setTab('my_home');
        setNotice({ text: accept ? '💒 शादी मुबारक हो!' : 'प्रस्ताव अस्वीकार किया गया।', ok: true });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleBless = async (weddingId: string) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await churchBlessApi(userId, weddingId, 50);
      if (res.success) {
        soundFx.win();
        if (res.progress) onStatsUpdated(res.progress);
        if (res.weddings) onWeddingsUpdated(res.weddings);
        setNotice({ text: res.message || '💐 आशीर्वाद भेजा गया!', ok: true });
      } else {
        setNotice({ text: res.error || 'आशीर्वाद भेजने में त्रुटि।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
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
        setNotice({ text: 'विवाह समाप्त किया गया।', ok: true });
        setTab('propose');
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-pink-400/25 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-rose-900/90 via-fuchsia-900/80 to-indigo-950 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-400 to-rose-600 flex items-center justify-center text-2xl shadow-lg">
              💒
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                Mysterious Church & My Home
                <button
                  onClick={() => setShowGuide((v) => !v)}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20"
                  title="Wedding Popularity & Rules"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </h2>
              <p className="text-xs text-pink-100">
                Propose with Ring · Celebrate Weddings · Couple Space & BFF Bonds
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="px-4 py-2.5 bg-slate-950/60 border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'propose', label: 'Propose 💍', icon: <Heart className="w-3.5 h-3.5" /> },
            { id: 'weddings', label: `Weddings (${weddings.length})`, icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'my_home', label: 'My Home 🏡', icon: <Home className="w-3.5 h-3.5" /> },
            { id: 'bff', label: `BFF Space (${bffList.length})`, icon: <Users className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                tab === t.id
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {showGuide && (
          <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-pink-500/15 border border-pink-400/30 text-xs text-pink-100 space-y-1">
            <div className="font-extrabold">💖 Wedding Popularity & My Home Rules:</div>
            <p>• Wedding Ring से Propose करें। साथी के स्वीकारते ही आपकी शादी चर्च में रजिस्टर हो जाती है।</p>
            <p>• मेहमानों के <strong>Blessing</strong> (50 IOIS Coins) भेजने पर दोनों पार्टनर के Love & Blessing पॉइंट्स बढ़ते हैं।</p>
          </div>
        )}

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
          {incomingProposals.length > 0 && (
            <div className="rounded-2xl bg-pink-500/20 border border-pink-400/40 p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-pink-200">💌 Incoming Marriage Proposals</div>
              {incomingProposals.map((prop) => (
                <div
                  key={prop.id}
                  className="rounded-xl bg-slate-950/70 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold">
                      {prop.ringIcon} {prop.fromName} proposed with <strong>{prop.ringName}</strong>!
                    </div>
                    <div className="text-[11px] text-slate-300">“{prop.message}”</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      disabled={busy}
                      onClick={() => handleRespond(prop.id, true)}
                      className="min-h-[36px] px-3.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-black"
                    >
                      Accept 💍
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleRespond(prop.id, false)}
                      className="min-h-[36px] px-3 rounded-xl bg-white/10 text-xs font-bold"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'propose' && (
            <form onSubmit={handlePropose} className="space-y-4">
              {couple && (
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-3.5 text-xs text-emerald-200">
                  आप पहले से <strong>{couple.partnerName}</strong> के साथ विवाहित हैं — My Home देखें या नया विवाह करने के लिए पहले Divorce चुनें।
                </div>
              )}

              <div>
                <div className="text-xs font-extrabold text-slate-300 mb-2">1. Select Wedding Ring</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {rings.map((r) => {
                    const selected = selectedRingId === r.id;
                    const owned = ownedSet.has(r.id);
                    return (
                      <button
                        type="button"
                        key={r.id}
                        onClick={() => setSelectedRingId(r.id)}
                        className={`p-3 rounded-2xl border text-left transition ${
                          selected ? 'bg-pink-500/20 border-pink-400' : 'bg-slate-800/70 border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-2xl">{r.icon}</span>
                          {owned ? (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                              Owned
                            </span>
                          ) : (
                            <span className="text-xs font-extrabold text-amber-300 flex items-center gap-1">
                              <IoisCoin3D variant="gold" size={14} /> {r.price}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-extrabold mt-1.5">{r.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-extrabold text-slate-300 mb-2">2. Choose Partner</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                  {leaderboard
                    .filter((p) => p.userId.toUpperCase() !== userId.toUpperCase())
                    .slice(0, 12)
                    .map((p) => (
                      <button
                        type="button"
                        key={p.userId}
                        onClick={() => setTargetUserId(p.userId)}
                        className={`p-2.5 rounded-xl border flex items-center gap-2 text-left ${
                          targetUserId === p.userId
                            ? 'bg-pink-500/25 border-pink-400'
                            : 'bg-slate-950/60 border-white/10'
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
                          <div className="text-xs font-bold truncate">{p.fullName}</div>
                          <div className="text-[10px] text-slate-400">Lv.{p.level}</div>
                        </div>
                      </button>
                    ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Proposal Vow Message</label>
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={!targetUserId || busy}
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-black disabled:opacity-40"
              >
                {busy ? 'Sending...' : 'Send Marriage Proposal 💍'}
              </button>
            </form>
          )}

          {tab === 'weddings' && (
            <div className="space-y-3">
              {weddings.map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl bg-gradient-to-r from-slate-800/80 via-rose-950/40 to-slate-800/80 border border-pink-400/20 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-black text-pink-300 flex items-center gap-1.5">
                      <span>{w.ringIcon}</span>
                      <span>{w.themeTitle}</span>
                    </div>
                    <div className="text-sm font-extrabold mt-1">
                      {w.partnerAName} ❤️ {w.partnerBName}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1 tabular-nums">
                      🔥 Popularity: {w.popularity.toLocaleString()} · 💐 Blessings: {w.blessingCount}
                    </div>
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => handleBless(w.id)}
                    className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 text-xs font-black flex items-center gap-1.5"
                  >
                    💐 Send Blessing (50 IOIS)
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'my_home' && (
            <div className="space-y-4">
              {!couple ? (
                <div className="py-12 text-center rounded-2xl bg-slate-800/50 border border-white/10 space-y-3">
                  <div className="text-4xl">🏡</div>
                  <h3 className="text-base font-extrabold">Couple Space अभी खाली है</h3>
                  <p className="text-xs text-slate-300 max-w-md mx-auto">
                    Mysterious Church में किसी साथी को Ring से Propose करें और अपना सुंदर IOIS Couple Space बनाएं!
                  </p>
                  <button
                    onClick={() => setTab('propose')}
                    className="min-h-[42px] px-5 rounded-xl bg-pink-500 text-white text-xs font-black"
                  >
                    Go to Propose 💍
                  </button>
                </div>
              ) : (
                <>
                  <div className="rounded-3xl bg-gradient-to-br from-pink-600/35 via-rose-600/25 to-indigo-900/50 border border-pink-400/35 p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold text-pink-200">
                        {couple.ringIcon} Married for {marriedDays} {marriedDays === 1 ? 'day' : 'days'}
                      </div>
                      <h3 className="text-xl font-black mt-1">
                        {playerStats?.fullName || 'You'} & {couple.partnerName}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold tabular-nums">
                        <span className="px-3 py-1 rounded-xl bg-black/30">💖 Love: {couple.lovePoints}</span>
                        <span className="px-3 py-1 rounded-xl bg-black/30">💐 Blessing: {couple.blessingPoints}</span>
                        <span className="px-3 py-1 rounded-xl bg-black/30">💍 Ring: {couple.ringName}</span>
                      </div>
                    </div>

                    <button
                      disabled={busy}
                      onClick={handleDivorce}
                      className="min-h-[40px] px-4 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 text-rose-200 text-xs font-bold"
                    >
                      Divorce
                    </button>
                  </div>

                  <div className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 space-y-2.5">
                    <div className="text-sm font-extrabold">Recent Couple Gifts & Blessings</div>
                    {couple.recentGifts.length === 0 ? (
                      <p className="text-xs text-slate-400">अभी कोई वेडिंग ब्लेसिंग नहीं आई है। Weddings टैब से आशीर्वाद पाएं!</p>
                    ) : (
                      couple.recentGifts.map((g) => (
                        <div
                          key={g.id}
                          className="rounded-xl bg-slate-950/60 p-3 flex items-center justify-between text-xs"
                        >
                          <span>
                            {g.giftIcon} <strong>{g.fromName}</strong> sent {g.giftLabel}
                          </span>
                          <span className="text-pink-300 font-bold">+{g.popularity} Pop</span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'bff' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-indigo-500/15 border border-indigo-400/30 p-4 text-xs text-indigo-100">
                <HeartHandshake className="w-4 h-4 inline mr-1.5 text-pink-300" />
                किसी भी खिलाड़ी की प्रोफाइल से <strong>Bestie / Crush / Royal Duo / Sibling</strong> बॉन्ड बनाकर यहां अपना BFF Space भरें!
              </div>
              {bffList.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  अभी कोई BFF / Relationship स्लॉट सक्रिय नहीं है।
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bffList.map((rel) => (
                    <div
                      key={rel.withUserId}
                      className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-sm font-extrabold">{rel.withName}</div>
                        <div className="text-xs text-pink-300 font-bold">{rel.tag} · Affinity {rel.affinity}</div>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white/10">
                        <Check className="w-3.5 h-3.5 inline mr-1 text-emerald-400" />
                        Active Bond
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
