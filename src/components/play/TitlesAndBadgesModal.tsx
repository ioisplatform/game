import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Crown,
  HelpCircle,
  Medal,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  BADGES_CATALOG,
  BADGE_RARITY_POINTS,
  CHARM_LEVEL_TIERS,
  TITLES_CATALOG,
} from '../../data/ioisEcosystemCatalog';
import { equipTitleApi, GuardRankingEntry, protectGuardApi } from '../../services/ecosystemClient';
import { GamerProgressClient, LeaderboardEntryClient } from '../../types/playHub';
import { soundFx } from '../../utils/soundFx';

interface TitlesAndBadgesModalProps {
  open: boolean;
  onClose: () => void;
  initialView?: 'titles' | 'badges' | 'badge_ranking' | 'charm' | 'guards';
  userId: string;
  playerStats: GamerProgressClient | null;
  leaderboard: LeaderboardEntryClient[];
  badgeRankings: Array<{
    userId: string;
    fullName: string;
    photoUrl?: string;
    level: number;
    badgePoints: number;
    vipLevel?: number;
    rank: number;
  }>;
  guardRankings: GuardRankingEntry[];
  onStatsUpdated: (next: GamerProgressClient) => void;
  onGuardRankingsUpdated: (next: GuardRankingEntry[]) => void;
}

export const TitlesAndBadgesModal: React.FC<TitlesAndBadgesModalProps> = ({
  open,
  onClose,
  initialView = 'titles',
  userId,
  playerStats,
  leaderboard,
  badgeRankings,
  guardRankings,
  onStatsUpdated,
  onGuardRankingsUpdated,
}) => {
  const [view, setView] = useState(initialView);
  const [titleFilter, setTitleFilter] = useState<'acquired' | 'all'>('all');
  const [titleCat, setTitleCat] = useState<'all' | 'event' | 'customization' | 'voice_room'>('all');
  const [showRules, setShowRules] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const ownedTitles = useMemo(() => new Set(playerStats?.ownedTitles || []), [playerStats?.ownedTitles]);
  const ownedBadges = useMemo(() => new Set(playerStats?.badges || []), [playerStats?.badges]);

  const filteredTitles = useMemo(() => {
    return TITLES_CATALOG.filter((t) => {
      if (titleFilter === 'acquired' && !ownedTitles.has(t.id)) return false;
      if (titleCat !== 'all' && t.category !== titleCat) return false;
      return true;
    });
  }, [titleFilter, titleCat, ownedTitles]);

  if (!open) return null;

  const handleEquipTitle = async (titleId: string, label: string) => {
    if (!userId || busyId) return;
    setBusyId(titleId);
    setNotice(null);
    const isActive = playerStats?.activeTitle === label;
    try {
      const res = await equipTitleApi(userId, isActive ? '' : titleId);
      if (res.success && res.progress) {
        soundFx.click();
        onStatsUpdated(res.progress);
        setNotice({ text: isActive ? 'Title हटाया गया' : `🏷️ "${label}" सक्रिय हो गया!`, ok: true });
      } else {
        setNotice({ text: res.error || 'Title सेट करने में त्रुटि।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  const handleProtectUser = async (targetUid: string) => {
    if (!userId || busyId) return;
    setBusyId(targetUid);
    setNotice(null);
    try {
      const res = await protectGuardApi(userId, targetUid, 100);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.guardRankings) onGuardRankingsUpdated(res.guardRankings);
        setNotice({ text: res.message || 'Guard Protection सफल!', ok: true });
      } else {
        setNotice({ text: res.error || 'Protect करने में त्रुटि।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusyId(null);
    }
  };

  const userCharms = playerStats?.charms || 0;

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-violet-900/90 via-indigo-900/90 to-slate-900 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-fuchsia-400 to-indigo-500 flex items-center justify-center shadow-lg">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                IOIS Glory Gallery
                <button
                  onClick={() => setShowRules((v) => !v)}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200"
                  title="Rules & Points Guide"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </h2>
              <p className="text-xs text-slate-300">
                Title Showroom · Badge Points ({playerStats?.badgePoints || 0} pts) · Charm Lv · Guard Board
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
        <div className="px-4 py-2.5 bg-slate-950/50 border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'titles', label: 'Title Showroom', icon: <Crown className="w-3.5 h-3.5" /> },
            { id: 'badges', label: 'Badges', icon: <Medal className="w-3.5 h-3.5" /> },
            { id: 'badge_ranking', label: 'Badge Pt Ranking', icon: <Trophy className="w-3.5 h-3.5" /> },
            { id: 'charm', label: 'Charm Levels', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'guards', label: 'Guard Board', icon: <Shield className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setView(tab.id as any)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                view === tab.id
                  ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {showRules && (
          <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-xs text-indigo-100 space-y-1">
            <div className="font-extrabold">📜 Rarity Points & Rules:</div>
            <p>
              • बैज दुर्लभता अंक: <strong>A (50)</strong> · <strong>A+ (100)</strong> ·{' '}
              <strong>S (200)</strong> · <strong>S+ (400)</strong> · <strong>SS (800)</strong> ·{' '}
              <strong>SSS (1600)</strong>.
            </p>
            <p>• Title Showroom में अनलॉक किए गए टाइटल को Equip करने पर वह प्रोफाइल, रूम व चैट में दिखता है।</p>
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
          {view === 'titles' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {(['all', 'acquired'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setTitleFilter(f)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                        titleFilter === f ? 'bg-white text-slate-950' : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      {f === 'all' ? 'All Titles' : `Acquired (${ownedTitles.size})`}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'event', label: 'Event' },
                    { id: 'customization', label: 'Customization' },
                    { id: 'voice_room', label: 'Voice Room' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setTitleCat(c.id as any)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold ${
                        titleCat === c.id ? 'bg-fuchsia-500 text-white' : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredTitles.map((t) => {
                  const unlocked = ownedTitles.has(t.id);
                  const equipped = playerStats?.activeTitle === t.label;
                  return (
                    <div
                      key={t.id}
                      className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div
                          className={`relative overflow-hidden inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r ${t.gradient} border border-white/35 text-white text-xs font-black shadow-[inset_0_1px_3px_rgba(255,255,255,0.5),0_6px_14px_rgba(2,6,23,0.45)]`}
                        >
                          <span className="drop-shadow">{t.icon}</span>
                          <span className="drop-shadow">{t.label}</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-2">{t.requirement}</p>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {t.awardedCount.toLocaleString()} players awarded
                        </div>
                      </div>
                      <button
                        disabled={!unlocked || busyId === t.id}
                        onClick={() => handleEquipTitle(t.id, t.label)}
                        className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold shrink-0 transition ${
                          !unlocked
                            ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                            : equipped
                            ? 'bg-slate-700 text-white'
                            : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                        }`}
                      >
                        {!unlocked ? 'Locked' : equipped ? 'Equipped' : 'Use Title'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {view === 'badges' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {BADGES_CATALOG.map((b) => {
                const has = ownedBadges.has(b.id);
                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl p-4 border transition ${
                      has
                        ? 'bg-slate-800/80 border-amber-400/40'
                        : 'bg-slate-950/60 border-white/10 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className={`relative overflow-hidden w-12 h-12 rounded-2xl bg-gradient-to-br ${b.gradient} border border-white/35 flex items-center justify-center text-2xl shadow-[inset_0_2px_5px_rgba(255,255,255,0.48),0_8px_16px_rgba(2,6,23,0.45)]`}
                      >
                        <div className="pointer-events-none absolute -top-2 -left-2 w-8 h-5 rounded-full bg-white/30 blur-[2px] -rotate-12" />
                        <span className="relative drop-shadow">{b.icon}</span>
                      </div>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white/10 text-amber-300">
                        {b.rarity} · {b.points || BADGE_RARITY_POINTS[b.rarity]} pts
                      </span>
                    </div>
                    <h4 className="mt-3 text-sm font-extrabold flex items-center gap-1.5">
                      {b.name}
                      {has && <Check className="w-4 h-4 text-emerald-400" />}
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-1">{b.hint}</p>
                  </div>
                );
              })}
            </div>
          )}

          {view === 'badge_ranking' && (
            <div className="space-y-2.5">
              {badgeRankings.slice(0, 20).map((entry, idx) => (
                <div
                  key={entry.userId}
                  className="rounded-2xl bg-slate-800/70 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-950'
                          : idx === 2
                          ? 'bg-orange-400 text-slate-950'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div className="w-10 h-10 rounded-full bg-slate-700 overflow-hidden shrink-0 flex items-center justify-center font-bold">
                      {entry.photoUrl ? (
                        <img src={entry.photoUrl} alt={entry.fullName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      ) : (
                        entry.fullName.slice(0, 1)
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold leading-snug break-words">{entry.fullName}</div>
                      <div className="text-[11px] text-slate-400">Lv.{entry.level}</div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-black text-amber-300">{entry.badgePoints} pts</div>
                    <div className="text-[10px] text-slate-400">Badge Score</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {view === 'charm' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-gradient-to-r from-pink-500/20 to-amber-500/20 border border-pink-400/30 p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-pink-200 font-bold">Your Current Charm Score</div>
                  <div className="text-2xl font-black text-white tabular-nums mt-0.5">
                    ✨ {userCharms.toLocaleString()} Charm Points
                  </div>
                </div>
                <span className="text-3xl">👑</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CHARM_LEVEL_TIERS.map((tier) => {
                  const unlocked = userCharms >= tier.minCharms;
                  return (
                    <div
                      key={tier.level}
                      className={`rounded-2xl p-4 border ${
                        unlocked
                          ? 'bg-slate-800/80 border-pink-400/50'
                          : 'bg-slate-950/60 border-white/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black">
                          {tier.icon} Charm Lv.{tier.level} · {tier.label}
                        </span>
                        <span className="text-xs font-bold text-pink-300 tabular-nums">
                          {tier.minCharms.toLocaleString()}+
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5">
                        Unlockable Charm Flair {tier.icon} · Profile Aura &amp; Showcase Distinction
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'guards' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-indigo-500/15 border border-indigo-400/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-extrabold">🛡️ Guard Protection Leaderboard</div>
                  <p className="text-xs text-slate-300">
                    100 IOIS Coins से अपने पसंदीदा खिलाड़ी को Protect करें और उनके Guard Board पर शीर्ष स्थान पाएं!
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {guardRankings.map((g, idx) => (
                  <div
                    key={`${g.targetUserId}_${g.guardUserId}_${idx}`}
                    className="rounded-2xl bg-slate-800/70 border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-black px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-200">
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-white">
                          🛡️ {g.guardName} <span className="text-slate-400">protects</span>{' '}
                          <span className="text-amber-300">{g.targetName}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          Guard Value: {g.guardCoins.toLocaleString()} IOIS
                        </div>
                      </div>
                    </div>
                    <button
                      disabled={busyId === g.targetUserId}
                      onClick={() => handleProtectUser(g.targetUserId)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-extrabold transition"
                    >
                      Protect (100 IOIS)
                    </button>
                  </div>
                ))}
              </div>

              {leaderboard.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-slate-400 mb-2">Quick Protect Players:</div>
                  <div className="flex flex-wrap gap-2">
                    {leaderboard
                      .filter((p) => p.userId.toUpperCase() !== userId.toUpperCase())
                      .slice(0, 6)
                      .map((p) => (
                        <button
                          key={p.userId}
                          disabled={busyId === p.userId}
                          onClick={() => handleProtectUser(p.userId)}
                          className="min-h-[38px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold"
                        >
                          🛡️ {p.fullName}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
