import React, { useMemo, useState } from 'react';
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import {
  CheckCircle2,
  Coins,
  Flame,
  HelpCircle,
  LogOut,
  Plus,
  Search,
  Sparkles,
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
import {
  FamilyGachaResult,
  FamilyRecord,
  GamerProgressClient,
  UnlockedFrameDrop,
} from '../../types/playHub';
import { saveOwnedShowcaseFrame } from '../../data/showcaseFramesCatalog';
import { updateUserProfileAsync, getCurrentUser } from '../../services/userService';
import { emitLiveToast } from '../../utils/celebrationBus';
import { soundFx } from '../../utils/soundFx';
import { AdvancedChestPopup, AdvancedGachaPanel } from './FamilyGachaAndChestViews';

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
  initialTab?: 'my_family' | 'tasks' | 'rankings' | 'gacha' | 'create';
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
  initialTab,
}) => {
  const myFamily = useMemo(
    () => families.find((f) => f.id === playerStats?.familyId) || null,
    [families, playerStats?.familyId]
  );

  const [tab, setTab] = useState<'my_family' | 'tasks' | 'rankings' | 'gacha' | 'create'>(
    initialTab || (myFamily ? 'my_family' : 'rankings')
  );
  const [selectedFamily, setSelectedFamily] = useState<FamilyRecord | null>(myFamily);
  const [searchQuery, setSearchQuery] = useState('');
  const [showGuide, setShowGuide] = useState(false);

  // Create form
  const [newName, setNewName] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newIntro, setNewIntro] = useState('');
  const [newEmblem, setNewEmblem] = useState('🏰');

  // Gacha & Chest state
  const [gachaResults, setGachaResults] = useState<FamilyGachaResult[]>([]);
  const [gachaUnlockedFrames, setGachaUnlockedFrames] = useState<UnlockedFrameDrop[]>([]);
  const [rolling, setRolling] = useState(false);
  const [chestModalThreshold, setChestModalThreshold] = useState<number | null>(null);
  const [chestUnlockedDrop, setChestUnlockedDrop] = useState<UnlockedFrameDrop | null>(null);
  const [equippedFrameId, setEquippedFrameId] = useState<string>(() => {
    if (typeof window !== 'undefined' && userId) {
      return window.localStorage.getItem(`iois_user_frame_${userId}`) || '';
    }
    return '';
  });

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
  const userAvatar = playerStats?.photoUrl || '';

  const handleEquipUnlockedFrame = async (frameId: string, name: string) => {
    if (!userId) return;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`iois_user_frame_${userId}`, frameId);
        window.dispatchEvent(new Event('iois_user_frame_updated'));
      }
      setEquippedFrameId(frameId);
      const sessionUser = getCurrentUser();
      if (sessionUser && sessionUser.userId?.toUpperCase() === userId.toUpperCase()) {
        await updateUserProfileAsync({ ...sessionUser, profileFrameId: frameId });
      }
      soundFx.pop();
      emitLiveToast({ kind: 'gift', title: `${name} frame equipped!` });
      setNotice({ text: `${name} frame is now active on your profile!`, ok: true });
    } catch {
      setNotice({ text: 'Could not equip frame right now.', ok: false });
    }
  };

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
        setNotice({ text: `Joined "${res.family?.name}"!`, ok: true });
      } else {
        setNotice({ text: res.error || 'Could not join family.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error.', ok: false });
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
        setNotice({ text: 'You left the family.', ok: true });
      }
    } catch {
      setNotice({ text: 'Network error.', ok: false });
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
        setNotice({ text: `Created "${res.family?.name}"!`, ok: true });
      } else {
        setNotice({ text: res.error || 'Could not create family.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error.', ok: false });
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
        const drops = res.unlockedFrames || [];
        if (drops.length > 0) {
          drops.forEach((d) => {
            saveOwnedShowcaseFrame(userId, d.frameId, 'chest', d.durationDays);
          });
          setChestUnlockedDrop(drops[0]);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('iois_user_frame_updated'));
          }
        }
        const totalCoins = (res.bonusIoisCoins || 0) + (res.bonusFamilyCoins || 0);
        setNotice({
          text:
            drops.length > 0
              ? `Chest ${threshold} opened! +${totalCoins} Gold & ${drops[0].name} (${drops[0].durationDays}d) unlocked!`
              : `Chest ${threshold} opened! +${totalCoins} Gold Coins!`,
          ok: true,
        });
      } else {
        setNotice({ text: res.error || 'Could not claim chest.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error.', ok: false });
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
        setNotice({ text: 'Family task reward claimed!', ok: true });
      } else {
        setNotice({ text: res.error || 'Could not claim task.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error.', ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleGacha = async (count: 1 | 10, mode: 'advanced' | 'super') => {
    if (!userId || busy || rolling) return;
    setBusy(true);
    setRolling(true);
    setNotice(null);
    try {
      // Brief playful capsule bounce before revealing
      const [res] = await Promise.all([
        rollFamilyGachaApi(userId, count, mode),
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        setGachaResults(res.results || []);
        const drops = res.unlockedFrames || [];
        setGachaUnlockedFrames(drops);
        if (drops.length > 0) {
          drops.forEach((d) => {
            saveOwnedShowcaseFrame(userId, d.frameId, 'gacha', d.durationDays);
          });
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('iois_user_frame_updated'));
          }
          emitLiveToast({
            kind: 'gift',
            title: `Unlocked ${drops[0].name} (${drops[0].durationDays}d)!`,
          });
        }
        setNotice({
          text:
            drops.length > 0
              ? `Gacha x${count} complete! Won ${(res.coinsWon || 0).toLocaleString()} Gold & ${drops.length} frame${drops.length > 1 ? 's' : ''}!`
              : `Gacha x${count} complete! Won ${(res.coinsWon || 0).toLocaleString()} Gold Coins.`,
          ok: true,
        });
      } else {
        setNotice({ text: res.error || 'Could not roll Gacha.', ok: false });
      }
    } catch {
      setNotice({ text: 'Network error.', ok: false });
    } finally {
      setRolling(false);
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1080] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[460px] h-[94dvh] sm:h-[88dvh] sm:max-h-[800px] flex flex-col bg-[#f5f8fc] border border-slate-200 rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden text-slate-900">
        {/* Pastel Light Header */}
        <div
          className="px-4 py-3.5 border-b border-sky-100 flex items-center justify-between gap-2 shrink-0"
          style={{
            background: 'linear-gradient(135deg, #fff5eb 0%, #eef7ff 55%, #ffffff 100%)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#ff9a52] to-[#ff6338] flex items-center justify-center text-xl shadow-sm shrink-0">
              🏰
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[15.5px] font-black text-slate-900 truncate">Family Club</h2>
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className="p-1 rounded-full bg-white/80 hover:bg-sky-100 text-slate-500 cursor-pointer"
                  title="Family Guide"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 tabular-nums">
                <Coins className="w-3 h-3 text-amber-500" />
                <span className="text-amber-600">{(playerStats?.coins || 0).toLocaleString()}</span>
                <span>Gold · Chests &amp; Gacha</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            aria-label="Close family"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crisp Segmented Pastel Tabs */}
        <div className="px-3 py-2 bg-white border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {[
            { id: 'my_family', label: myFamily ? 'Profile' : 'Family' },
            { id: 'tasks', label: 'Tasks' },
            { id: 'gacha', label: 'Gacha' },
            { id: 'rankings', label: `Rank (${families.length})` },
            { id: 'create', label: '+ Create' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 rounded-full text-[11.5px] font-black whitespace-nowrap cursor-pointer transition shrink-0 ${
                tab === t.id
                  ? t.id === 'gacha'
                    ? 'bg-gradient-to-r from-[#ff8a4c] to-[#ff5e3a] text-white shadow-xs'
                    : 'bg-sky-500 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {showGuide && (
          <div className="mx-3 mt-2.5 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1 shrink-0">
            <div className="font-black">Family &amp; Frame Rules</div>
            <p>• Complete Family Tasks to boost Activeness and unlock Normal (20), Advanced (60) &amp; Rare (100) Chests.</p>
            <p>• Advanced &amp; Rare Chests unlock the <strong>Fire</strong> frame (3/7 days). Roll <strong>Family Gacha</strong> for 1/3/7 day frames!</p>
          </div>
        )}

        {notice && (
          <div
            className={`mx-3 mt-2.5 px-3 py-2 rounded-xl text-[11.5px] font-bold flex items-center justify-between gap-2 shrink-0 ${
              notice.ok
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-3.5 space-y-3.5">
          {tab === 'my_family' && activeFamilyView && (
            <>
              {/* Crisp Pastel Family Hero Card */}
              <div className="rounded-3xl bg-white border border-slate-200/80 p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${activeFamilyView.coverGradient} flex items-center justify-center text-3xl shadow-sm shrink-0`}
                    >
                      {activeFamilyView.emblem}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-[16px] font-black text-slate-900 truncate">
                          {activeFamilyView.name}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-black">
                          Lv.{activeFamilyView.level}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-slate-500 mt-0.5 line-clamp-1">
                        {activeFamilyView.tagline}
                      </p>
                      <div className="flex items-center gap-2.5 text-[10.5px] font-bold text-slate-500 mt-1 tabular-nums">
                        <span>👑 {activeFamilyView.leaderName}</span>
                        <span>👥 {activeFamilyView.members.length}</span>
                        <span>🔥 {activeFamilyView.weeklyActiveness.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {myFamily?.id === activeFamilyView.id ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleLeave}
                      className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Leave
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJoin(activeFamilyView.id)}
                      className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#1cc4f8] text-white text-[11.5px] font-black shadow-xs cursor-pointer shrink-0"
                    >
                      Join
                    </button>
                  )}
                </div>

                {activeFamilyView.introduction && (
                  <p className="text-[11.5px] text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                    {activeFamilyView.introduction}
                  </p>
                )}
              </div>

              {/* Today Activeness Chests — tapping opens AdvancedChestPopup! */}
              <div className="rounded-3xl bg-white border border-slate-200/80 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[13px] font-black text-slate-900 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-500" />
                    <span>Activeness Chests</span>
                  </div>
                  <span className="text-[11.5px] font-black text-orange-500 tabular-nums">
                    {activeFamilyView.todayActiveness}/100
                  </span>
                </div>

                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all"
                    style={{ width: `${Math.min(100, activeFamilyView.todayActiveness)}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { th: 20, label: 'Normal', icon: '🎁', bg: '#eff8ff', border: '#bae6fd' },
                    { th: 60, label: 'Advanced', icon: '🧰', bg: '#fff7ed', border: '#fed7aa' },
                    { th: 100, label: 'Rare', icon: '👑', bg: '#faf5ff', border: '#e9d5ff' },
                  ].map(({ th, label, icon, bg, border }) => {
                    const unlocked = activeFamilyView.todayActiveness >= th;
                    const claimed = activeFamilyView.claimedChests.includes(th);
                    return (
                      <button
                        key={th}
                        type="button"
                        onClick={() => {
                          setChestUnlockedDrop(null);
                          setChestModalThreshold(th);
                        }}
                        className="rounded-2xl p-2.5 text-center border cursor-pointer transition hover:scale-[1.03] active:scale-[0.97]"
                        style={{
                          background: claimed ? '#ecfdf5' : bg,
                          borderColor: claimed ? '#a7f3d0' : unlocked ? '#fb923c' : border,
                        }}
                      >
                        <div className="text-2xl leading-none">{icon}</div>
                        <div className="text-[11px] font-black text-slate-800 mt-1">{label}</div>
                        <div
                          className={`text-[9.5px] font-bold mt-0.5 ${
                            claimed
                              ? 'text-emerald-600'
                              : unlocked
                              ? 'text-orange-600'
                              : 'text-slate-400'
                          }`}
                        >
                          {claimed ? 'Claimed ✓' : unlocked ? 'Open Now' : `Act ${th}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Jump to Family Gacha */}
              <button
                type="button"
                onClick={() => setTab('gacha')}
                className="w-full rounded-2xl p-3.5 border border-orange-200 flex items-center justify-between gap-3 cursor-pointer shadow-xs transition hover:brightness-[0.99]"
                style={{
                  background: 'linear-gradient(135deg, #fff5eb 0%, #e0f2fe 100%)',
                }}
              >
                <div className="flex items-center gap-2.5 text-left">
                  <span className="text-2xl">🎰</span>
                  <div>
                    <div className="text-[13px] font-black text-slate-900">
                      Advanced &amp; Super Family Gacha
                    </div>
                    <div className="text-[10.5px] font-semibold text-slate-500">
                      Roll to unlock 1/3/7 day showcase frames
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#ff8a4c] to-[#ff5e3a] text-white text-[11px] font-black shrink-0 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Roll
                </span>
              </button>

              {/* Members */}
              <div className="rounded-3xl bg-white border border-slate-200/80 p-4 shadow-xs space-y-2.5">
                <div className="text-[13px] font-black text-slate-900 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-sky-500" />
                  <span>Members ({activeFamilyView.members.length})</span>
                </div>
                <div className="space-y-2">
                  {activeFamilyView.members.map((m) => (
                    <div
                      key={m.userId}
                      className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <LiveAnimatedAvatar
                          src={m.photoUrl}
                          alt={m.fullName}
                          seed={m.userId || m.fullName}
                          size={38}
                          isLive
                          level={m.level}
                          showLiveDot
                        />
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-slate-900 truncate">
                            {m.fullName}
                          </div>
                          <div className="text-[10px] font-bold text-amber-600 uppercase">
                            {m.role} · Lv.{m.level}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-black text-sky-600 tabular-nums">
                        {m.contribution.toLocaleString()} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'tasks' && (
            <div className="space-y-2.5">
              {familyMissions.length === 0 ? (
                <div className="rounded-3xl bg-white border border-slate-200 p-6 text-center text-[12.5px] text-slate-400">
                  Join a Family to unlock daily Family Tasks.
                </div>
              ) : (
                familyMissions.map((fm) => (
                  <div
                    key={fm.id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-3.5 flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-black text-slate-900">{fm.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{fm.description}</div>
                      <div className="mt-1.5 flex items-center gap-2 text-[10.5px] font-bold">
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          +{fm.rewardFamilyCoins} Gold
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200">
                          +{fm.rewardActiveness} Act
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!fm.completed || fm.claimed || busy}
                      onClick={() => handleClaimFamMission(fm.id)}
                      className={`px-3.5 py-2 rounded-full text-[11.5px] font-black shrink-0 cursor-pointer transition ${
                        fm.claimed
                          ? 'bg-emerald-100 text-emerald-700 cursor-default'
                          : fm.completed
                          ? 'bg-gradient-to-r from-[#ff8a4c] to-[#ff5e3a] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-400 cursor-default'
                      }`}
                    >
                      {fm.claimed ? 'Claimed' : `${fm.currentValue}/${fm.targetValue}`}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'gacha' && (
            <AdvancedGachaPanel
              coins={playerStats?.coins || 0}
              familyFund={activeFamilyView?.weeklyActiveness || 0}
              avatarSrc={userAvatar}
              busy={busy}
              rolling={rolling}
              results={gachaResults}
              unlockedFrames={gachaUnlockedFrames}
              equippedFrameId={equippedFrameId}
              onRoll={handleGacha}
              onEquipFrame={handleEquipUnlockedFrame}
              onClearResults={() => {
                setGachaResults([]);
                setGachaUnlockedFrames([]);
              }}
            />
          )}

          {tab === 'rankings' && (
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search family name or leader..."
                  className="w-full py-2.5 pl-10 pr-4 rounded-2xl bg-white border border-slate-200 text-[12.5px] text-slate-900 outline-none focus:border-sky-400"
                />
              </div>

              {filteredFamilies.map((fam, idx) => {
                const isMine = myFamily?.id === fam.id;
                return (
                  <div
                    key={fam.id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-3 flex items-center justify-between gap-2.5 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-black text-[11px] flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                        {fam.emblem}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-black text-slate-900 flex items-center gap-1.5 truncate">
                          <span className="truncate">{fam.name}</span>
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                            Lv.{fam.level}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 tabular-nums mt-0.5">
                          👥 {fam.members.length} · 🔥 {fam.weeklyActiveness.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFamily(fam);
                          setTab('my_family');
                        }}
                        className="px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold cursor-pointer"
                      >
                        View
                      </button>
                      {!isMine ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleJoin(fam.id)}
                          className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#1cc4f8] text-white text-[10.5px] font-black cursor-pointer"
                        >
                          Join
                        </button>
                      ) : (
                        <span className="px-2.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-black inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> In
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'create' && (
            <form
              onSubmit={handleCreate}
              className="rounded-3xl bg-white border border-slate-200/80 p-4 space-y-3.5 shadow-xs"
            >
              <div>
                <h3 className="text-[15px] font-black text-slate-900 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-sky-500" />
                  <span>Create Your Family</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Creation Fee: <strong className="text-amber-600">200 Gold Coins</strong>
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                  Choose Emblem
                </label>
                <div className="flex flex-wrap gap-2">
                  {EMBLEM_CHOICES.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => setNewEmblem(em)}
                      className={`w-10 h-10 rounded-xl text-xl border cursor-pointer transition ${
                        newEmblem === em
                          ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <input
                required
                minLength={3}
                maxLength={28}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Family Name *"
                className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[12.5px] text-slate-900 outline-none focus:border-sky-400"
              />

              <input
                value={newTagline}
                onChange={(e) => setNewTagline(e.target.value)}
                placeholder="Tagline (e.g. Play & Win Together!)"
                className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[12.5px] text-slate-900 outline-none focus:border-sky-400"
              />

              <textarea
                rows={3}
                value={newIntro}
                onChange={(e) => setNewIntro(e.target.value)}
                placeholder="Family rules & welcome message..."
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-[12.5px] text-slate-900 outline-none focus:border-sky-400 resize-none"
              />

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-full bg-gradient-to-r from-[#ff8a4c] to-[#ff5e3a] text-white text-[13px] font-black shadow-sm cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Creating...' : 'Create Family (200 Gold)'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Pastel-Light Advanced Chest Popup */}
      <AdvancedChestPopup
        open={chestModalThreshold !== null}
        threshold={chestModalThreshold ?? 60}
        todayActiveness={activeFamilyView?.todayActiveness || 0}
        isMember={Boolean(myFamily && activeFamilyView && myFamily.id === activeFamilyView.id)}
        claimed={Boolean(
          chestModalThreshold !== null &&
            activeFamilyView?.claimedChests.includes(chestModalThreshold)
        )}
        busy={busy}
        avatarSrc={userAvatar}
        unlockedDrop={chestUnlockedDrop}
        equippedFrameId={equippedFrameId}
        onClose={() => setChestModalThreshold(null)}
        onClaim={handleClaimChest}
        onEquipFrame={handleEquipUnlockedFrame}
      />
    </div>
  );
};
