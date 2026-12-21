import React, { useMemo, useState } from 'react';
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import {
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  HelpCircle,
  LogOut,
  Plus,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  claimFamilyChestApi,
  claimFamilyMissionApi,
  createFamilyApi,
  FamilyMissionStatus,
  joinFamilyApi,
  leaveFamilyApi,
  rollFamilyGachaApi,
} from '../../services/ecosystemClient';
import { FamilyGachaResult, FamilyRecord, GamerProgressClient } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { soundFx } from '../../utils/soundFx';

interface FamilyHubModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  playerStats: GamerProgressClient | null;
  families: FamilyRecord[];
  familyMissions: FamilyMissionStatus[];
  onStatsUpdated: (next: GamerProgressClient) => void;
  onFamiliesUpdated: (next: FamilyRecord[]) => void;
  onFamilyMissionsUpdated: (next: FamilyMissionStatus[]) => void;
}

const EMBLEM_CHOICES = ['🏰', '👑', '🎶', '⚔️', '🔥', '🦁', '🌸', '💎'];

export const FamilyHubModal: React.FC<FamilyHubModalProps> = ({
  open,
  onClose,
  userId,
  playerStats,
  families,
  familyMissions,
  onStatsUpdated,
  onFamiliesUpdated,
  onFamilyMissionsUpdated,
}) => {
  const myFamily = useMemo(
    () => families.find((f) => f.id === playerStats?.familyId) || null,
    [families, playerStats?.familyId]
  );

  const [tab, setTab] = useState<'my_family' | 'rankings' | 'gacha' | 'create'>(
    myFamily ? 'my_family' : 'rankings'
  );
  const [selectedFamily, setSelectedFamily] = useState<FamilyRecord | null>(myFamily);
  const [searchQuery, setSearchQuery] = useState('');
  const [showGuide, setShowGuide] = useState(false);

  // Create form
  const [newName, setNewName] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newIntro, setNewIntro] = useState('');
  const [newEmblem, setNewEmblem] = useState('🏰');

  // Gacha results
  const [gachaResults, setGachaResults] = useState<FamilyGachaResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const filteredFamilies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return families;
    return families.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.tagline.toLowerCase().includes(q) ||
        f.leaderName.toLowerCase().includes(q)
    );
  }, [families, searchQuery]);

  if (!open) return null;

  const activeFamilyView = selectedFamily || myFamily || families[0] || null;

  const handleJoin = async (famId: string) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await joinFamilyApi(userId, famId);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.families) onFamiliesUpdated(res.families);
        if (res.family) setSelectedFamily(res.family);
        setTab('my_family');
        setNotice({ text: `🏰 आप "${res.family?.name}" में शामिल हो गए! (+50 IOIS Coins)`, ok: true });
      } else {
        setNotice({ text: res.error || 'शामिल नहीं हो सके।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await leaveFamilyApi(userId);
      if (res.success && res.progress) {
        onStatsUpdated(res.progress);
        if (res.families) onFamiliesUpdated(res.families);
        setSelectedFamily(null);
        setTab('rankings');
        setNotice({ text: 'आपने Family छोड़ दी है।', ok: true });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await createFamilyApi(userId, newName, newTagline, newEmblem, newIntro);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.families) onFamiliesUpdated(res.families);
        if (res.family) setSelectedFamily(res.family);
        setNewName('');
        setNewTagline('');
        setNewIntro('');
        setTab('my_family');
        setNotice({ text: `👑 "${res.family?.name}" स्थापित हो गई!`, ok: true });
      } else {
        setNotice({ text: res.error || 'Family बनाने में समस्या।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleClaimChest = async (threshold: number) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await claimFamilyChestApi(userId, threshold);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.families) onFamiliesUpdated(res.families);
        setNotice({
          text: `🎁 Chest ${threshold} अनलॉक! +${(res.bonusIoisCoins || 0) + (res.bonusFamilyCoins || 0)} IOIS Coins!`,
          ok: true,
        });
      } else {
        setNotice({ text: res.error || 'Chest क्लेम नहीं हो सका।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleClaimFamMission = async (missionId: string) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await claimFamilyMissionApi(userId, missionId);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.familyMissions) onFamilyMissionsUpdated(res.familyMissions);
        if (res.families) onFamiliesUpdated(res.families);
        setNotice({ text: '✅ Family मिशन रिवॉर्ड क्लेम हुआ!', ok: true });
      } else {
        setNotice({ text: res.error || 'क्लेम करने में समस्या।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleGacha = async (count: 1 | 10) => {
    if (!userId || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await rollFamilyGachaApi(userId, count);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        setGachaResults(res.results || []);
        setNotice({
          text: `🎰 Gacha x${count} पूरा! जीते: ${(res.coinsWon || 0) + (res.familyCoinsWon || 0)} IOIS Coins!`,
          ok: true,
        });
      } else {
        setNotice({ text: res.error || 'Gacha रोल नहीं हो सका।', ok: false });
      }
    } catch {
      setNotice({ text: 'नेटवर्क त्रुटि।', ok: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-orange-900/90 via-rose-900/80 to-slate-900 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center text-2xl shadow-lg">
              🏰
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                IOIS Family Club
                <button
                  onClick={() => setShowGuide((v) => !v)}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20"
                  title="Family Guide"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </h2>
              <p className="text-xs text-slate-200">
                IOIS Coins: <strong className="text-amber-300 tabular-nums">{(playerStats?.coins || 0).toLocaleString()}</strong> · Weekly Rankings · Chests & Gacha
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
            aria-label="Close family"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <div className="px-4 py-2.5 bg-slate-950/60 border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'my_family', label: myFamily ? 'My Family' : 'Family Details' },
            { id: 'rankings', label: `Rankings (${families.length})` },
            { id: 'gacha', label: 'Family Gacha 🎰' },
            { id: 'create', label: '+ Create Family' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                tab === t.id
                  ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {showGuide && (
          <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-100 space-y-1">
            <div className="font-extrabold">📖 IOIS Family Guide:</div>
            <p>• Family में जुड़कर वॉइस रूम व गेम्स खेलें, Activeness बढ़ाएं और 20/60/100 Chest खोलें।</p>
            <p>• प्राप्त IOIS Coins से <strong>Family Gacha</strong> घुमाएं या Shop के Family Tab में एक्सक्लूसिव आइटम खरीदें!</p>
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
          {tab === 'my_family' && activeFamilyView && (
            <>
              {/* Hero Banner */}
              <div
                className={`rounded-3xl p-5 bg-gradient-to-br ${activeFamilyView.coverGradient} text-white shadow-xl`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-4xl shadow-inner">
                      {activeFamilyView.emblem}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-black">{activeFamilyView.name}</h3>
                        <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-black/30">
                          Lv.{activeFamilyView.level}
                        </span>
                      </div>
                      <p className="text-xs text-white/90 mt-0.5">{activeFamilyView.tagline}</p>
                      <div className="flex flex-wrap gap-3 text-[11px] font-bold mt-2 text-white/90 tabular-nums">
                        <span>👑 Leader: {activeFamilyView.leaderName}</span>
                        <span>👥 Members: {activeFamilyView.members.length}</span>
                        <span>🔥 Weekly: {activeFamilyView.weeklyActiveness.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {myFamily?.id === activeFamilyView.id ? (
                      <button
                        disabled={busy}
                        onClick={handleLeave}
                        className="min-h-[42px] px-4 rounded-xl bg-black/35 hover:bg-black/50 text-xs font-bold flex items-center gap-1.5"
                      >
                        <LogOut className="w-4 h-4" /> Leave
                      </button>
                    ) : (
                      <button
                        disabled={busy}
                        onClick={() => handleJoin(activeFamilyView.id)}
                        className="min-h-[42px] px-5 rounded-xl bg-white text-slate-950 text-xs font-black hover:bg-amber-200 transition shadow"
                      >
                        Join Family
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-xs bg-black/25 rounded-xl p-3 text-white/95">
                  {activeFamilyView.introduction}
                </p>
              </div>

              {/* Today Activeness Chests 20 / 60 / 100 */}
              <div className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-extrabold flex items-center gap-2">
                    <Flame className="w-4 h-4 text-orange-400" />
                    Today&apos;s Family Activeness Chests
                  </div>
                  <span className="text-xs font-black text-amber-300 tabular-nums">
                    {activeFamilyView.todayActiveness}/100
                  </span>
                </div>
                <div className="h-2.5 bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                    style={{ width: `${Math.min(100, activeFamilyView.todayActiveness)}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[20, 60, 100].map((th) => {
                    const unlocked = activeFamilyView.todayActiveness >= th;
                    const claimed = activeFamilyView.claimedChests.includes(th);
                    return (
                      <button
                        key={th}
                        disabled={!unlocked || claimed || myFamily?.id !== activeFamilyView.id || busy}
                        onClick={() => handleClaimChest(th)}
                        className={`p-3 rounded-xl border text-center transition ${
                          claimed
                            ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                            : unlocked && myFamily?.id === activeFamilyView.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 hover:bg-amber-400/30'
                            : 'bg-slate-950/50 border-white/10 text-slate-400'
                        }`}
                      >
                        <div className="text-xl">🎁</div>
                        <div className="text-xs font-black mt-1">Chest {th}</div>
                        <div className="text-[10px]">
                          {claimed ? 'Claimed' : unlocked ? 'Claim Now' : `Need ${th}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Family Missions */}
              {familyMissions.length > 0 && (
                <div className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 space-y-2.5">
                  <div className="text-sm font-extrabold">Family Daily Tasks</div>
                  {familyMissions.map((fm) => (
                    <div
                      key={fm.id}
                      className="rounded-xl bg-slate-950/60 border border-white/10 p-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-extrabold">{fm.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {fm.description} ·{' '}
                          <span className="text-amber-300">+{fm.rewardFamilyCoins} IOIS Coins</span> ·{' '}
                          <span className="text-orange-300">+{fm.rewardActiveness} Act</span>
                        </div>
                      </div>
                      <button
                        disabled={!fm.completed || fm.claimed || busy}
                        onClick={() => handleClaimFamMission(fm.id)}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold ${
                          fm.claimed
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : fm.completed
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        {fm.claimed ? 'Claimed' : `${fm.currentValue}/${fm.targetValue}`}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Members */}
              <div className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 space-y-2.5">
                <div className="text-sm font-extrabold flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-300" />
                  Major & Active Members ({activeFamilyView.members.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeFamilyView.members.map((m) => (
                    <div
                      key={m.userId}
                      className="rounded-xl bg-slate-950/60 border border-white/10 p-3 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <LiveAnimatedAvatar
                          src={m.photoUrl}
                          alt={m.fullName}
                          seed={m.userId || m.fullName}
                          size={40}
                          isLive
                          level={m.level}
                          showLiveDot
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold leading-snug break-words">{m.fullName}</div>
                          <div className="text-[10px] text-amber-300 uppercase font-extrabold">
                            {m.role} · Lv.{m.level}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-cyan-300 tabular-nums">
                        {m.contribution.toLocaleString()} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'rankings' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Family नाम, लीडर या टैगलाइन खोजें..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {filteredFamilies.map((fam, idx) => {
                const isMine = myFamily?.id === fam.id;
                return (
                  <div
                    key={fam.id}
                    className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-300 font-black text-xs flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-2xl shrink-0">
                        {fam.emblem}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold flex items-center gap-2">
                          {fam.name}
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10">Lv.{fam.level}</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-snug break-words">{fam.tagline}</p>
                        <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                          👥 {fam.members.length} · 🔥 {fam.weeklyActiveness.toLocaleString()} weekly pts
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedFamily(fam);
                          setTab('my_family');
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
                      >
                        Details
                      </button>
                      {!isMine ? (
                        <button
                          disabled={busy}
                          onClick={() => handleJoin(fam.id)}
                          className="min-h-[38px] px-4 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 text-xs font-black"
                        >
                          Join
                        </button>
                      ) : (
                        <span className="min-h-[38px] px-3 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Joined
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'gacha' && (
            <div className="space-y-4">
              <div className="rounded-3xl bg-gradient-to-br from-indigo-900 via-purple-900 to-rose-900 border border-amber-400/30 p-5 text-center space-y-3">
                <div className="text-4xl">🎰</div>
                <h3 className="text-xl font-black">IOIS Family Lucky Gacha</h3>
                <p className="text-xs text-slate-200 max-w-md mx-auto">
                  अपने IOIS Coins से स्पिन करें और 180 IOIS Jackpot, Family Crest Frame व Sakura Room Bubble जीतें!
                </p>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-black/40 border border-amber-400/35 text-xs font-extrabold text-amber-300 tabular-nums">
                  <IoisCoin3D variant="gold" size={16} /> Available: {(playerStats?.coins || 0).toLocaleString()} IOIS Coins
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    disabled={busy}
                    onClick={() => handleGacha(1)}
                    className="min-h-[46px] px-6 rounded-xl bg-white text-slate-950 text-xs font-black hover:bg-amber-200 transition"
                  >
                    Roll x1 (25 IOIS Coins)
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleGacha(10)}
                    className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black hover:brightness-105 transition"
                  >
                    Roll x10 (225 IOIS Coins · 10% Off)
                  </button>
                </div>
              </div>

              {gachaResults.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {gachaResults.map((r, i) => (
                    <div
                      key={`${r.id}_${i}`}
                      className="rounded-2xl bg-slate-800/80 border border-amber-400/30 p-3 text-center"
                    >
                      <div className="text-2xl">{r.icon}</div>
                      <div className="text-xs font-extrabold mt-1">{r.label}</div>
                      <div className="text-[10px] text-amber-300 font-bold">{r.rarity}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'create' && (
            <form onSubmit={handleCreate} className="rounded-2xl bg-slate-800/70 border border-white/10 p-5 space-y-4">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Plus className="w-4 h-4 text-amber-300" />
                  Create Your Own IOIS Family
                </h3>
                <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1.5">
                  Creation Fee: <IoisCoin3D variant="gold" size={16} /> <strong>200 IOIS Coins</strong> (Includes +100 IOIS Coins Cashback!)
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Choose Emblem</label>
                <div className="flex flex-wrap gap-2">
                  {EMBLEM_CHOICES.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => setNewEmblem(em)}
                      className={`w-11 h-11 rounded-xl text-2xl border transition ${
                        newEmblem === em ? 'bg-amber-400/25 border-amber-400' : 'bg-slate-950 border-white/10'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Family Name *</label>
                  <input
                    required
                    minLength={3}
                    maxLength={28}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Royal Legends"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Tagline</label>
                  <input
                    value={newTagline}
                    onChange={(e) => setNewTagline(e.target.value)}
                    placeholder="Play, Sing & Rise Together!"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Introduction</label>
                <textarea
                  rows={3}
                  value={newIntro}
                  onChange={(e) => setNewIntro(e.target.value)}
                  placeholder="अपने परिवार के नियम और स्वागत संदेश लिखें..."
                  className="w-full p-3.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 text-sm font-black hover:brightness-105 disabled:opacity-50"
              >
                {busy ? 'Creating...' : 'Create Family (200 IOIS Coins)'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
