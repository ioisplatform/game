import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  Crown,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  Lock,
  Music,
  Plus,
  Search,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { LiveAnimatedAvatar } from './LiveAnimatedAvatar';
import { DEFAULT_SONG_QUEUE } from '../../data/ioisEcosystemCatalog';
import {
  buyRoomBingoApi,
  callRoomBingoApi,
  claimRedPacketApi,
  createRedPacketApi,
  createRoomEventApi,
  favoriteRoomSongApi,
  fetchRoomEcoState,
  joinRoomEventApi,
  markRoomBingoApi,
  orderRoomSongApi,
  roomBiddingActionApi,
  spinRoomLotteryApi,
  startRoomPkApi,
  submitLyricsApi,
  updateRoomModeApi,
  useBingoPowerupApi,
  voteRoomPkApi,
} from '../../services/ecosystemClient';
import {
  GamerProgressClient,
  LyricsTagItem,
  PartyRoomDetailClient,
  RoomEcosystemState,
  RoomEventItem,
  RoomPkSession,
} from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import { soundFx } from '../../utils/soundFx';

export type RoomDrawerTab =
  | null
  | 'toolbox'
  | 'pk'
  | 'red_packet'
  | 'songs'
  | 'events'
  | 'bingo'
  | 'bidding'
  | 'lottery'
  | 'room_level'
  | 'member_group';

export interface RoomEcoSnapshot {
  roomLevel: number;
  isAdvanced: boolean;
  roomMode: string;
  biddingActive: boolean;
  biddingPool: number;
  redPacketCount: number;
  pkActive: boolean;
}

interface RoomEcosystemControlsProps {
  room: PartyRoomDetailClient;
  currentUserId: string;
  playerStats: GamerProgressClient | null;
  onStatsUpdated?: (next: GamerProgressClient) => void;
  onOpenGiftDrawer?: () => void;
  onSendEffect?: (effectType: 'hearts' | 'confetti' | 'fire' | 'clap' | 'star' | 'disco', emoji: string, label: string) => void;
  onToast?: (msg: string) => void;
  hideStrip?: boolean;
  drawerTrigger?: { tab: RoomDrawerTab; seq: number } | null;
  onEcoSnapshot?: (snap: RoomEcoSnapshot) => void;
}

const ROOM_LEVEL_PRIVILEGES = [
  { lv: 1, xp: 0, cap: '15 Seats/Room', perk: 'Standard Room Badge + Basic Sound FX' },
  { lv: 2, xp: 300, cap: '25 Seats', perk: 'Unlock Song Order Queue & Room Events' },
  { lv: 3, xp: 800, cap: '40 Seats', perk: 'Unlock Code Red Packets & Custom Room Tags' },
  { lv: 5, xp: 2000, cap: '60 Seats', perk: 'Highlighted Room Title + PK Clash Boost' },
  { lv: 7, xp: 4500, cap: '80 Players Max', perk: 'Advanced Mode Free + Auction Stage 6k/40k/100k Chests' },
  { lv: 10, xp: 10000, cap: 'VIP Sovereign', perk: 'All Backgrounds Unlocked + Official Discovery Pin' },
];

export const RoomEcosystemControls: React.FC<RoomEcosystemControlsProps> = ({
  room,
  currentUserId,
  playerStats,
  onStatsUpdated,
  onOpenGiftDrawer,
  onSendEffect,
  onToast,
  hideStrip = false,
  drawerTrigger,
  onEcoSnapshot,
}) => {
  const [drawer, setDrawer] = useState<RoomDrawerTab>(null);
  const [roomExt, setRoomExt] = useState<RoomEcosystemState | null>(null);
  const [roomEvents, setRoomEvents] = useState<RoomEventItem[]>([]);
  const [lyricsTags, setLyricsTags] = useState<LyricsTagItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  // PK Form
  const [pkMode, setPkMode] = useState<RoomPkSession['mode']>('1v1');
  const [pkRule, setPkRule] = useState<RoomPkSession['rule']>('gifts');
  const [showPkRules, setShowPkRules] = useState(false);

  // Red Packet Form
  const [rpType, setRpType] = useState<'normal' | 'code'>('normal');
  const [rpCoins, setRpCoins] = useState(50);
  const [rpCount, setRpCount] = useState(5);
  const [rpPhrase, setRpPhrase] = useState('IOIS PARTY');
  const [rpClaimCode, setRpClaimCode] = useState('');

  // Song & Lyrics Form
  const [songTab, setSongTab] = useState<'shared' | 'favorite' | 'recent' | 'lyrics'>('shared');
  const [songQuery, setSongQuery] = useState('');
  const [lyricTitle, setLyricTitle] = useState('');
  const [lyricArtist, setLyricArtist] = useState('');
  const [lyricMood, setLyricMood] = useState('Party');
  const [lyricText, setLyricText] = useState('');

  // Events Form
  const [eventTab, setEventTab] = useState<'popular' | 'new' | 'my'>('popular');
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evType, setEvType] = useState<RoomEventItem['type']>('singing');

  // Bingo State
  const [showBingoRules, setShowBingoRules] = useState(false);

  // Bidding State
  const [showBiddingRules, setShowBiddingRules] = useState(false);

  // Member Group State
  const [memberTab, setMemberTab] = useState<'online' | 'members' | 'contribution' | 'privileges'>('online');
  const [contribPeriod, setContribPeriod] = useState<'daily' | 'weekly' | 'total'>('daily');

  // Room Mode State
  const [tagDraft, setTagDraft] = useState('Music & Chill');

  const isHost = room.hostUserId.toUpperCase() === currentUserId.toUpperCase();

  const refreshState = async () => {
    try {
      const res = await fetchRoomEcoState(room.roomId);
      if (res.success && res.roomExt) {
        setRoomExt(res.roomExt);
        if (Array.isArray(res.roomEvents)) setRoomEvents(res.roomEvents);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    void refreshState();
    const timer = window.setInterval(() => {
      void refreshState();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [room.roomId]);

  const showMsg = (text: string, ok = true) => {
    setNotice({ text, ok });
    onToast?.(text);
  };

  useEffect(() => {
    if (drawerTrigger && drawerTrigger.tab) {
      setDrawer(drawerTrigger.tab);
    }
  }, [drawerTrigger]);

  const activeRedPackets = useMemo(
    () => (roomExt?.redPackets || []).filter((p) => p.remainingCoins > 0 && p.claimedBy.length < p.packetCount),
    [roomExt?.redPackets]
  );

  useEffect(() => {
    onEcoSnapshot?.({
      roomLevel: roomExt?.roomLevel || 1,
      isAdvanced: Boolean(roomExt?.isAdvanced),
      roomMode: roomExt?.roomMode || 'normal',
      biddingActive: Boolean(roomExt?.bidding?.active),
      biddingPool: roomExt?.bidding?.totalPoolCoins || 0,
      redPacketCount: activeRedPackets.length,
      pkActive: Boolean(roomExt?.pk?.active),
    });
  }, [roomExt, activeRedPackets.length, onEcoSnapshot]);

  const filteredSongs = useMemo(() => {
    const q = songQuery.trim().toLowerCase();
    let base = DEFAULT_SONG_QUEUE;
    if (songTab === 'favorite') {
      const favIds = new Set(roomExt?.favoriteSongs || []);
      base = DEFAULT_SONG_QUEUE.filter((s) => favIds.has(s.id));
    } else if (songTab === 'recent') {
      const recentIds = new Set((roomExt?.songQueue || []).map((qItem) => qItem.songId));
      base = DEFAULT_SONG_QUEUE.filter((s) => recentIds.has(s.id));
    }
    if (!q) return base;
    return base.filter((s) => s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q));
  }, [songTab, songQuery, roomExt]);

  const myBingoCards = useMemo(
    () => (roomExt?.bingo?.cards || []).filter((c) => c.ownerUserId.toUpperCase() === currentUserId.toUpperCase()),
    [roomExt?.bingo?.cards, currentUserId]
  );

  const pkTotal = (roomExt?.pk?.teamAScore || 0) + (roomExt?.pk?.teamBScore || 0);
  const pkAPct = pkTotal > 0 ? Math.round(((roomExt?.pk?.teamAScore || 0) / pkTotal) * 100) : 50;

  return (
    <>
      {/* 1. COMPACT IN-STAGE ROOM ECOSYSTEM STRIP */}
      {(!hideStrip || roomExt?.pk?.active || roomExt?.bidding?.active) && (
      <div className="space-y-2 pt-1.5 border-t border-white/10">
        {/* Room Level + Mode + Member Group + Toolbox Row */}
        {!hideStrip && (
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDrawer('room_level')}
              className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500/30 to-orange-500/30 border border-amber-400/50 text-[10.5px] font-black text-amber-200 flex items-center gap-1 cursor-pointer hover:brightness-110"
            >
              <Crown className="w-3 h-3 text-amber-300" />
              <span>Lv.{roomExt?.roomLevel || 1}</span>
              {roomExt?.isAdvanced && (
                <span className="px-1 rounded bg-amber-400 text-slate-950 text-[9px] font-black">ADV</span>
              )}
              <span className="text-white/80">· {roomExt?.roomMode || 'normal'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawer('member_group')}
              className="px-2.5 py-1 rounded-xl bg-sky-500/20 border border-sky-400/40 text-[10.5px] font-black text-sky-200 flex items-center gap-1 cursor-pointer hover:bg-sky-500/30"
            >
              <Users className="w-3 h-3" />
              <span>Member Group</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDrawer('pk')}
              className={`px-2.5 py-1 rounded-xl text-[10.5px] font-black flex items-center gap-1 border cursor-pointer ${
                roomExt?.pk?.active
                  ? 'bg-rose-500 text-white border-rose-300 animate-pulse'
                  : 'bg-white/10 text-rose-200 border-white/15 hover:bg-rose-500/25'
              }`}
            >
              <Swords className="w-3 h-3" />
              <span>{roomExt?.pk?.active ? 'PK Live!' : 'PK'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawer('red_packet')}
              className={`px-2.5 py-1 rounded-xl text-[10.5px] font-black flex items-center gap-1 border cursor-pointer ${
                activeRedPackets.length > 0
                  ? 'bg-red-500 text-white border-amber-300 animate-bounce'
                  : 'bg-white/10 text-amber-200 border-white/15 hover:bg-red-500/25'
              }`}
            >
              <span>🧧</span>
              <span>{activeRedPackets.length > 0 ? `${activeRedPackets.length} Grab!` : 'Red Packet'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawer('songs')}
              className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-indigo-500/30 border border-white/15 text-[10.5px] font-black text-indigo-200 flex items-center gap-1 cursor-pointer"
            >
              <Music className="w-3 h-3" />
              <span>Songs</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawer('toolbox')}
              className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-600 text-white text-[10.5px] font-black flex items-center gap-1 shadow cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>More</span>
            </button>
          </div>
        </div>
        )}

        {/* Live Active PK Bar (Visible directly on Room Stage when PK running) */}
        {roomExt?.pk?.active && (
          <div className="p-2.5 rounded-xl bg-gradient-to-r from-rose-950/90 via-slate-900/90 to-sky-950/90 border border-amber-400/50 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-black">
              <span className="text-rose-300">
                🔥 {roomExt.pk.teamAName}: {roomExt.pk.teamAScore}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[9.5px] uppercase">
                {roomExt.pk.mode} · {roomExt.pk.rule}
              </span>
              <span className="text-sky-300">
                {roomExt.pk.teamBScore} :{roomExt.pk.teamBName} ⚡
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-sky-500 overflow-hidden flex border border-white/20">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-500"
                style={{ width: `${pkAPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const res = await voteRoomPkApi(room.roomId, currentUserId, 'A');
                    if (res.success && res.roomExt) setRoomExt(res.roomExt);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex-1 py-1 rounded-lg bg-rose-500/80 hover:bg-rose-500 text-white text-[10.5px] font-black cursor-pointer"
              >
                Vote Team A (+10)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const res = await voteRoomPkApi(room.roomId, currentUserId, 'B');
                    if (res.success && res.roomExt) setRoomExt(res.roomExt);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex-1 py-1 rounded-lg bg-sky-500/80 hover:bg-sky-500 text-white text-[10.5px] font-black cursor-pointer"
              >
                Vote Team B (+10)
              </button>
            </div>
          </div>
        )}

        {/* Live Bidding Banner if active */}
        {roomExt?.bidding?.active && (
          <button
            type="button"
            onClick={() => setDrawer('bidding')}
            className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-900/80 to-amber-900/70 border border-amber-300/50 flex items-center justify-between text-[11px] font-black text-amber-200 cursor-pointer"
          >
            <span>💎 Auction Stage Live · Pool: {(roomExt.bidding.totalPoolCoins || 0).toLocaleString()} IOIS Coins</span>
            <span className="underline">Bid Now ›</span>
          </button>
        )}
      </div>
      )}

      {/* 2. ROOM ECOSYSTEM DRAWER MODAL */}
      {drawer && (
        <div
          className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-slate-900 border border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
            {/* Drawer Header */}
            <div className="px-5 py-3.5 bg-slate-950/80 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {drawer !== 'toolbox' && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotice(null);
                      setDrawer('toolbox');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold hover:bg-white/20 cursor-pointer"
                  >
                    ← Dock
                  </button>
                )}
                <h3 className="text-sm sm:text-base font-black capitalize">
                  {drawer === 'toolbox'
                    ? 'IOIS Voice Room Features (+)'
                    : drawer.replace('_', ' ')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDrawer(null);
                  setNotice(null);
                }}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {notice && (
              <div
                className={`mx-4 mt-3 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between ${
                  notice.ok
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                    : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                }`}
              >
                <span>{notice.text}</span>
                <button type="button" onClick={() => setNotice(null)}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* + DOCK TOOLBOX */}
              {drawer === 'toolbox' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {[
                      { id: 'pk', icon: '⚔️', label: 'PK Mode', sub: '1v1 / Clash' },
                      { id: 'red_packet', icon: '🧧', label: 'Red Packets', sub: 'Normal / Code' },
                      { id: 'songs', icon: '🎵', label: 'Song Order', sub: 'Music & Lyrics' },
                      { id: 'events', icon: '📅', label: 'Room Events', sub: 'Create & Join' },
                      { id: 'bingo', icon: '🎰', label: 'Bingo Power', sub: 'Cards & Freeze' },
                      { id: 'bidding', icon: '💎', label: 'Auction Stage', sub: '6k/40k/100k' },
                      { id: 'lottery', icon: '🍀', label: 'Lucky Number', sub: 'Room Lottery' },
                      { id: 'room_level', icon: '👑', label: 'Room Mode', sub: `Lv.${roomExt?.roomLevel || 1}` },
                      { id: 'member_group', icon: '👥', label: 'Member Group', sub: 'Rank & Perks' },
                    ].map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setDrawer(tool.id as RoomDrawerTab)}
                        className="min-h-[82px] rounded-2xl bg-slate-800/75 hover:bg-slate-800 border border-white/10 p-2.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition"
                      >
                        <span className="text-2xl leading-none">{tool.icon}</span>
                        <span className="text-xs font-black text-white">{tool.label}</span>
                        <span className="text-[10px] text-slate-400">{tool.sub}</span>
                      </button>
                    ))}
                    {onOpenGiftDrawer && (
                      <button
                        type="button"
                        onClick={() => {
                          setDrawer(null);
                          onOpenGiftDrawer();
                        }}
                        className="min-h-[82px] rounded-2xl bg-gradient-to-br from-pink-500/25 to-rose-500/25 hover:brightness-110 border border-pink-400/40 p-2.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition"
                      >
                        <span className="text-2xl leading-none">🎁</span>
                        <span className="text-xs font-black text-pink-200">67-Gift Wall</span>
                        <span className="text-[10px] text-pink-100/80">Send & Unlock</span>
                      </button>
                    )}
                  </div>

                  {/* Quick Sound Effects Strip */}
                  <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-3.5 space-y-2">
                    <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4" /> Room Live Sound Effects
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { label: '👏 Clap', fx: 'clap' as const, emoji: '👏', desc: 'Big Applause!' },
                        { label: '🎉 Cheer', fx: 'confetti' as const, emoji: '🎉', desc: 'Victory Cheer!' },
                        { label: '🔥 Fire', fx: 'fire' as const, emoji: '🔥', desc: 'Stage Hype!' },
                        { label: '💖 Love', fx: 'hearts' as const, emoji: '💖', desc: 'Heart Shower!' },
                      ].map((s) => (
                        <button
                          key={s.label}
                          type="button"
                          onClick={() => {
                            soundFx.win();
                            onSendEffect?.(s.fx, s.emoji, s.desc);
                            showMsg(`${s.label} इफ़ेक्ट पूरे रूम में बजाया गया!`);
                          }}
                          className="min-h-[40px] rounded-xl bg-white/10 hover:bg-amber-400/25 text-xs font-bold cursor-pointer"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* PK MODE DRAWER */}
              {drawer === 'pk' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">Start 1v1, Multiplayer or Fun Clash PK</span>
                    <button
                      type="button"
                      onClick={() => setShowPkRules((v) => !v)}
                      className="text-xs font-bold text-amber-300 flex items-center gap-1 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" /> PK Rules
                    </button>
                  </div>

                  {showPkRules && (
                    <div className="rounded-2xl bg-slate-950 border border-white/10 p-3 text-xs text-slate-300 space-y-1">
                      <p>1. PK Mode में Team A और Team B के बीच लाइव मुकाबला होता है।</p>
                      <p>2. By Votes में हर सदस्य मुफ्त में अपनी पसंदीदा टीम को +10 वोट दे सकता है।</p>
                      <p>3. By Gifts में भेजे गए IOIS Coins गिफ्ट सीधे टीम का स्कोर बढ़ाते हैं।</p>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    {(['1v1', 'multiplayer', 'fun_clash'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPkMode(m)}
                        className={`min-h-[42px] rounded-xl text-xs font-black capitalize border cursor-pointer ${
                          pkMode === m
                            ? 'bg-rose-500 text-white border-rose-300'
                            : 'bg-slate-800 text-slate-300 border-white/10'
                        }`}
                      >
                        {m.replace('_', ' ')}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPkRule('gifts')}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                        pkRule === 'gifts' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-300 border-white/10'
                      }`}
                    >
                      🎁 By Gifts
                    </button>
                    <button
                      type="button"
                      onClick={() => setPkRule('votes')}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                        pkRule === 'votes' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-300 border-white/10'
                      }`}
                    >
                      👍 By Votes
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const res = await startRoomPkApi(room.roomId, currentUserId, pkMode, pkRule, 3);
                        if (res.success && res.roomExt) {
                          setRoomExt(res.roomExt);
                          soundFx.win();
                          showMsg(`⚔️ ${pkMode.toUpperCase()} PK Battle शुरू हो गया!`);
                        } else {
                          showMsg(res.error || 'PK शुरू नहीं हो सका।', false);
                        }
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-white text-sm font-black shadow-lg cursor-pointer"
                  >
                    {roomExt?.pk?.active ? 'Restart Live PK Battle' : 'Start Live PK Battle (3 Min)'}
                  </button>
                </div>
              )}

              {/* RED PACKETS DRAWER */}
              {drawer === 'red_packet' && (
                <div className="space-y-4">
                  {/* Active Claimable Packets */}
                  {activeRedPackets.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-black text-amber-300">🧧 Active Room Red Packets</div>
                      {activeRedPackets.map((rp) => {
                        const already = rp.claimedBy.some((c) => c.userId.toUpperCase() === currentUserId.toUpperCase());
                        return (
                          <div
                            key={rp.id}
                            className="rounded-2xl bg-gradient-to-r from-red-900/70 to-amber-900/60 border border-amber-400/50 p-3.5 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="text-sm font-black text-white">
                                  🧧 {rp.senderName}'s {rp.type === 'code' ? 'Code Red Packet' : 'Lucky Red Packet'}
                                </div>
                                <div className="text-xs text-amber-200 tabular-nums">
                                  Remaining: {rp.remainingCoins}/{rp.totalCoins} IOIS Coins · {rp.claimedBy.length}/{rp.packetCount} Grabbed
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={already || busy}
                                onClick={async () => {
                                  setBusy(true);
                                  try {
                                    const res = await claimRedPacketApi(room.roomId, currentUserId, rp.id, rpClaimCode);
                                    if (res.success && res.roomExt) {
                                      setRoomExt(res.roomExt);
                                      if (res.progress) onStatsUpdated?.(res.progress);
                                      soundFx.win();
                                      showMsg(`🧧 बधाई! आपको +${res.coinsWon || 0} IOIS Coins मिले!`);
                                    } else {
                                      showMsg(res.error || 'Red Packet क्लेम विफल।', false);
                                    }
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                                className="min-h-[40px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-black disabled:opacity-50 cursor-pointer"
                              >
                                {already ? 'Grabbed ✓' : 'Grab Now'}
                              </button>
                            </div>
                            {rp.type === 'code' && !already && (
                              <input
                                type="text"
                                value={rpClaimCode}
                                onChange={(e) => setRpClaimCode(e.target.value)}
                                placeholder={`Enter secret code (Hint: ${rp.codePhrase || 'IOIS PARTY'})`}
                                className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-amber-400/40 text-xs text-white"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Create Red Packet */}
                  <div className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 space-y-3">
                    <div className="text-xs font-black text-white">Send IOIS Coins Red Packet to Room</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRpType('normal')}
                        className={`min-h-[38px] rounded-xl text-xs font-bold border ${
                          rpType === 'normal' ? 'bg-red-500 text-white border-red-300' : 'bg-slate-950 text-slate-300 border-white/10'
                        }`}
                      >
                        🧧 Normal Packet
                      </button>
                      <button
                        type="button"
                        onClick={() => setRpType('code')}
                        className={`min-h-[38px] rounded-xl text-xs font-bold border ${
                          rpType === 'code' ? 'bg-red-500 text-white border-red-300' : 'bg-slate-950 text-slate-300 border-white/10'
                        }`}
                      >
                        🔐 Code Packet
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs space-y-1">
                        <span className="text-slate-400">Total IOIS Coins</span>
                        <input
                          type="number"
                          min={10}
                          max={5000}
                          value={rpCoins}
                          onChange={(e) => setRpCoins(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-white"
                        />
                      </label>
                      <label className="text-xs space-y-1">
                        <span className="text-slate-400">Packets Count</span>
                        <input
                          type="number"
                          min={2}
                          max={30}
                          value={rpCount}
                          onChange={(e) => setRpCount(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-white"
                        />
                      </label>
                    </div>
                    {rpType === 'code' && (
                      <input
                        type="text"
                        value={rpPhrase}
                        onChange={(e) => setRpPhrase(e.target.value)}
                        placeholder="Secret Code Phrase (e.g. IOIS PARTY)"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                      />
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const res = await createRedPacketApi(room.roomId, currentUserId, rpCoins, rpCount, rpType, rpPhrase);
                          if (res.success && res.roomExt) {
                            setRoomExt(res.roomExt);
                            if (res.progress) onStatsUpdated?.(res.progress);
                            soundFx.win();
                            showMsg(`🧧 ${rpCoins} IOIS Coins का Red Packet रूम में भेजा गया!`);
                          } else {
                            showMsg(res.error || 'पर्याप्त IOIS Coins नहीं हैं।', false);
                          }
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-red-500 to-amber-500 text-white text-xs font-black cursor-pointer"
                    >
                      Drop Red Packet ({rpCoins} IOIS Coins)
                    </button>
                  </div>
                </div>
              )}

              {/* SONG ORDER & LYRICS TAGS */}
              {drawer === 'songs' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'shared', label: 'Shared' },
                      { id: 'favorite', label: 'Favorite' },
                      { id: 'recent', label: 'Queue' },
                      { id: 'lyrics', label: 'Lyrics Tags' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSongTab(t.id as any)}
                        className={`min-h-[38px] rounded-xl text-xs font-bold ${
                          songTab === t.id ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {songTab === 'lyrics' ? (
                    <div className="space-y-3">
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!lyricTitle.trim() || !lyricText.trim()) return;
                          setBusy(true);
                          try {
                            const res = await submitLyricsApi(currentUserId, lyricTitle, lyricArtist, lyricMood, lyricText);
                            if (res.success && res.lyricsTags) {
                              setLyricsTags(res.lyricsTags);
                              setLyricTitle('');
                              setLyricText('');
                              showMsg('🎤 Lyrics Tag सफलतापूर्वक सबमिट हुआ!');
                            }
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="rounded-2xl bg-slate-800/70 border border-white/10 p-3.5 space-y-2.5"
                      >
                        <input
                          required
                          value={lyricTitle}
                          onChange={(e) => setLyricTitle(e.target.value)}
                          placeholder="Song Title"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={lyricArtist}
                            onChange={(e) => setLyricArtist(e.target.value)}
                            placeholder="Artist"
                            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs"
                          />
                          <select
                            value={lyricMood}
                            onChange={(e) => setLyricMood(e.target.value)}
                            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs"
                          >
                            <option value="Party">Party</option>
                            <option value="Romantic">Romantic</option>
                            <option value="Sad">Emotional</option>
                            <option value="Chill">Chill</option>
                          </select>
                        </div>
                        <textarea
                          required
                          rows={2}
                          value={lyricText}
                          onChange={(e) => setLyricText(e.target.value)}
                          placeholder="Paste 2–4 lines of synced lyrics..."
                          className="w-full p-3 rounded-xl bg-slate-950 border border-white/15 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full min-h-[40px] rounded-xl bg-indigo-500 text-white text-xs font-black"
                        >
                          Submit Lyrics Tag
                        </button>
                      </form>
                      {lyricsTags.map((lt) => (
                        <div key={lt.id} className="rounded-xl bg-slate-800/60 p-3 text-xs">
                          <div className="font-bold text-amber-300">
                            {lt.songTitle} · <span className="text-sky-300">#{lt.moodTag}</span>
                          </div>
                          <p className="text-slate-300 mt-1">{lt.lyricsSnippet}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          value={songQuery}
                          onChange={(e) => setSongQuery(e.target.value)}
                          placeholder="Search Bollywood / Party songs..."
                          className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-950 border border-white/15 text-xs"
                        />
                      </div>
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {filteredSongs.map((song) => {
                          const isFav = (roomExt?.favoriteSongs || []).includes(song.id);
                          return (
                            <div
                              key={song.id}
                              className="rounded-xl bg-slate-800/70 border border-white/10 p-3 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold leading-snug break-words">{song.title}</div>
                                <div className="text-[11px] text-slate-400">
                                  {song.artist} · {song.durationLabel}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await favoriteRoomSongApi(room.roomId, currentUserId, song.id);
                                    if (res.success && res.roomExt) setRoomExt(res.roomExt);
                                  }}
                                  className="w-9 h-9 rounded-lg bg-slate-950 border border-white/10 flex items-center justify-center cursor-pointer"
                                >
                                  <Heart className={`w-4 h-4 ${isFav ? 'text-rose-500 fill-rose-500' : 'text-slate-400'}`} />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={async () => {
                                    setBusy(true);
                                    try {
                                      const res = await orderRoomSongApi(room.roomId, currentUserId, song.id);
                                      if (res.success && res.roomExt) {
                                        setRoomExt(res.roomExt);
                                        showMsg(`🎵 "${song.title}" कतार में जोड़ा गया!`);
                                      }
                                    } finally {
                                      setBusy(false);
                                    }
                                  }}
                                  className="min-h-[36px] px-3 rounded-lg bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                                >
                                  Order
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ROOM EVENTS DRAWER */}
              {drawer === 'events' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['popular', 'new', 'my'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setEventTab(t)}
                        className={`min-h-[38px] rounded-xl text-xs font-bold capitalize ${
                          eventTab === t ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {t} Events
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!evTitle.trim()) return;
                      setBusy(true);
                      try {
                        const res = await createRoomEventApi(room.roomId, currentUserId, evType, evTitle, evDesc);
                        if (res.success && res.roomEvents) {
                          setRoomEvents(res.roomEvents);
                          setEvTitle('');
                          setEvDesc('');
                          showMsg('📅 नया Room Event लाइव हो गया!');
                        }
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="rounded-2xl bg-slate-800/70 border border-white/10 p-3.5 space-y-2"
                  >
                    <div className="text-xs font-black text-amber-300">Create New Room Event</div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={evTitle}
                        onChange={(e) => setEvTitle(e.target.value)}
                        placeholder="Event Title (e.g. Singing Night)"
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs"
                      />
                      <select
                        value={evType}
                        onChange={(e) => setEvType(e.target.value as any)}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs"
                      >
                        <option value="singing">Singing Show</option>
                        <option value="dating">Soulmate Match</option>
                        <option value="pk_clash">PK Clash</option>
                        <option value="celebration">Celebration</option>
                      </select>
                    </div>
                    <input
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      placeholder="Short rules or theme..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-[40px] rounded-xl bg-amber-400 text-slate-950 text-xs font-black"
                    >
                      Create Event
                    </button>
                  </form>

                  <div className="space-y-2">
                    {roomEvents
                      .filter((ev) =>
                        eventTab === 'my' ? ev.hostUserId.toUpperCase() === currentUserId.toUpperCase() : true
                      )
                      .map((ev) => {
                        const joined = ev.joinedUserIds.includes(currentUserId.toUpperCase());
                        return (
                          <div key={ev.id} className="rounded-xl bg-slate-800/70 border border-white/10 p-3 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold leading-snug break-words">{ev.title}</div>
                              <div className="text-[11px] text-slate-400">
                                {ev.hostName} · {ev.joinedUserIds.length} Joined
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={joined || busy}
                              onClick={async () => {
                                const res = await joinRoomEventApi(room.roomId, currentUserId, ev.id);
                                if (res.success && res.roomEvents) {
                                  setRoomEvents(res.roomEvents);
                                  showMsg('🎉 आपने Room Event जॉइन किया!');
                                }
                              }}
                              className="min-h-[36px] px-3.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black disabled:opacity-50"
                            >
                              {joined ? 'Joined ✓' : 'Join'}
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* BINGO POWER-UP MODE */}
              {drawer === 'bingo' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-black text-amber-300">Bingo Power-Up Mode</div>
                      <div className="text-[11px] text-slate-400">
                        Drawn Balls: {(roomExt?.bingo?.drawnNumbers || []).slice(-6).join(', ') || 'Waiting for draw...'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBingoRules((v) => !v)}
                      className="text-xs font-bold text-sky-300 flex items-center gap-1"
                    >
                      <HelpCircle className="w-3.5 h-3.5" /> Rules
                    </button>
                  </div>

                  {showBingoRules && (
                    <div className="rounded-xl bg-slate-950 border border-white/10 p-3 text-xs text-slate-300">
                      5x5 कार्ड खरीदें (15 IOIS Coins/Card), Draw Ball दबाएं और मैचिंग नंबर टैप करें। पूरी लाइन, कॉलम या डायगोनल भरते ही BINGO जीतें! Three Marks, Designated Mark और Freeze पावर-अप इस्तेमाल करें।
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const res = await buyRoomBingoApi(room.roomId, currentUserId, 1);
                          if (res.success && res.roomExt) {
                            setRoomExt(res.roomExt);
                            if (res.progress) onStatsUpdated?.(res.progress);
                            showMsg('🎟️ नया Bingo कार्ड खरीदा गया!');
                          } else {
                            showMsg(res.error || 'कार्ड खरीदने में त्रुटि।', false);
                          }
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Buy Card (15 IOIS)
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const res = await callRoomBingoApi(room.roomId);
                          if (res.success && res.roomExt) setRoomExt(res.roomExt);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-indigo-500 text-white text-xs font-black cursor-pointer"
                    >
                      🎲 Draw Next Number
                    </button>
                  </div>

                  {/* Power-ups */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'threeMarks' as const, label: '✨ 3 Marks' },
                      { key: 'designatedMark' as const, label: '🎯 Pick Mark' },
                      { key: 'freeze' as const, label: '❄️ Freeze' },
                    ].map((pu) => (
                      <button
                        key={pu.key}
                        type="button"
                        onClick={async () => {
                          const res = await useBingoPowerupApi(room.roomId, currentUserId, pu.key);
                          if (res.success && res.roomExt) {
                            setRoomExt(res.roomExt);
                            showMsg(`⚡ ${pu.label} पावर-अप सक्रिय!`);
                          }
                        }}
                        className="min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/30 text-xs font-bold text-cyan-200 cursor-pointer"
                      >
                        {pu.label}
                      </button>
                    ))}
                  </div>

                  {/* Player's Cards */}
                  {myBingoCards.map((card) => {
                    const marked = new Set(card.markedNumbers);
                    const drawn = new Set(roomExt?.bingo?.drawnNumbers || []);
                    return (
                      <div key={card.cardId} className="rounded-2xl bg-slate-950 border border-amber-400/40 p-3 space-y-2">
                        <div className="text-xs font-black text-amber-300">Card #{card.cardId}</div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {card.grid.map((num, idx) => {
                            const isMarked = marked.has(num);
                            const isDrawn = drawn.has(num);
                            return (
                              <button
                                key={`${card.cardId}_${idx}`}
                                type="button"
                                onClick={async () => {
                                  const res = await markRoomBingoApi(room.roomId, currentUserId, card.cardId, num);
                                  if (res.success && res.roomExt) {
                                    setRoomExt(res.roomExt);
                                    if (res.progress) onStatsUpdated?.(res.progress);
                                    if (res.wonNow) {
                                      soundFx.win();
                                      showMsg('🎉 BINGO! आपने बिंगो राउंड जीत लिया!');
                                    }
                                  } else if (res.error) {
                                    showMsg(res.error, false);
                                  }
                                }}
                                className={`h-10 rounded-lg text-xs font-black tabular-nums border cursor-pointer transition ${
                                  isMarked
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                    : isDrawn
                                    ? 'bg-amber-400/25 text-amber-200 border-amber-400 animate-pulse'
                                    : 'bg-slate-900 text-slate-300 border-white/10'
                                }`}
                              >
                                {num === 0 ? '★' : num}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* BIDDING / AUCTION STAGE */}
              {drawer === 'bidding' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-300">
                      Pool: <strong className="text-amber-300">{(roomExt?.bidding?.totalPoolCoins || 0).toLocaleString()} IOIS Coins</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBiddingRules((v) => !v)}
                      className="text-xs font-bold text-sky-300 flex items-center gap-1"
                    >
                      <HelpCircle className="w-3.5 h-3.5" /> Rules
                    </button>
                  </div>

                  {showBiddingRules && (
                    <div className="rounded-xl bg-slate-950 border border-white/10 p-3 text-xs text-slate-300">
                      Auction / Relationship Advancement Stage में बोली लगाने से रूम का ट्रेजर पूल बढ़ता है और 6k, 40k व 100k चेस्ट अनलॉक होते हैं!
                    </div>
                  )}

                  {/* 3 Chest Milestones: 6k, 40k, 100k */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: '6K Chest', target: 6000 },
                      { label: '40K Chest', target: 40000 },
                      { label: '100K Chest', target: 100000 },
                    ].map((ch) => {
                      const unlocked = (roomExt?.bidding?.totalPoolCoins || 0) >= ch.target;
                      return (
                        <div
                          key={ch.label}
                          className={`rounded-xl p-3 border text-center ${
                            unlocked ? 'bg-amber-400/20 border-amber-400 text-amber-200' : 'bg-slate-800/70 border-white/10 text-slate-400'
                          }`}
                        >
                          <div className="text-xl">{unlocked ? '🎁' : '🔒'}</div>
                          <div className="text-xs font-black mt-1">{ch.label}</div>
                        </div>
                      );
                    })}
                  </div>

                  {roomExt?.bidding?.highestBidderName && (
                    <div className="rounded-2xl bg-gradient-to-r from-fuchsia-600/30 to-amber-500/30 border border-amber-400/40 p-3.5 text-center">
                      <div className="text-[11px] text-amber-200 font-bold">Current Highest Bidder</div>
                      <div className="text-base font-black text-white mt-0.5">
                        👑 {roomExt.bidding.highestBidderName} · {roomExt.bidding.highestBid} IOIS Coins
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    {[50, 150, 500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            const res = await roomBiddingActionApi(room.roomId, currentUserId, 'bid', amt);
                            if (res.success && res.roomExt) {
                              setRoomExt(res.roomExt);
                              if (res.progress) onStatsUpdated?.(res.progress);
                              soundFx.win();
                              showMsg(`💎 आपने ${amt} IOIS Coins की बोली लगाई!`);
                            } else {
                              showMsg(res.error || 'पर्याप्त IOIS Coins नहीं हैं।', false);
                            }
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        Bid +{amt} IOIS
                      </button>
                    ))}
                  </div>

                  {isHost && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await roomBiddingActionApi(room.roomId, currentUserId, 'toggle_mode');
                        if (res.success && res.roomExt) setRoomExt(res.roomExt);
                      }}
                      className="w-full min-h-[40px] rounded-xl bg-slate-800 border border-white/15 text-xs font-bold cursor-pointer"
                    >
                      {roomExt?.bidding?.active ? 'Close Bidding Stage' : 'Activate Bidding Stage'}
                    </button>
                  )}
                </div>
              )}

              {/* LOTTERY / LUCKY NUMBER */}
              {drawer === 'lottery' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-br from-emerald-900/70 to-teal-950 border border-emerald-400/35 p-4 text-center space-y-2">
                    <div className="text-3xl">🍀</div>
                    <h4 className="text-base font-black">IOIS Room Lucky Draw</h4>
                    <p className="text-xs text-emerald-200">
                      10 IOIS Coins में Lucky Spin करें या Big Winner ड्रॉ में हिस्सा लें!
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { kind: 'lottery' as const, label: 'Room Lottery', icon: '🎰' },
                      { kind: 'lucky_number' as const, label: 'Lucky Number', icon: '🔢' },
                      { kind: 'big_winner' as const, label: 'Big Winner', icon: '🏆' },
                    ].map((btn) => (
                      <button
                        key={btn.kind}
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            const res = await spinRoomLotteryApi(room.roomId, currentUserId, btn.kind);
                            if (res.success && res.progress) {
                              onStatsUpdated?.(res.progress);
                              soundFx.win();
                              showMsg(res.message || `🍀 आप +${res.winCoins} IOIS Coins जीते!`);
                            } else {
                              showMsg(res.error || 'लॉटरी विफल।', false);
                            }
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="min-h-[68px] rounded-2xl bg-slate-800 hover:bg-slate-750 border border-emerald-400/30 p-3 flex flex-col items-center justify-center gap-1 cursor-pointer"
                      >
                        <span className="text-xl">{btn.icon}</span>
                        <span className="text-xs font-black">{btn.label}</span>
                        <span className="text-[10px] text-amber-300">10 IOIS</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ROOM LEVEL, MODE & ADVANCED ROOM */}
              {drawer === 'room_level' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 to-indigo-600/20 border border-amber-400/35 p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-amber-300">Room Level {roomExt?.roomLevel || 1}</div>
                      <div className="text-base font-black">{room.name}</div>
                      <div className="text-xs text-slate-300">
                        XP: {roomExt?.roomXp || 0} · {roomExt?.isAdvanced ? '⚡ Advanced 80-Player Room' : 'Standard Room'}
                      </div>
                    </div>
                    {!roomExt?.isAdvanced && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            const res = await updateRoomModeApi(room.roomId, currentUserId, { upgradeAdvanced: true });
                            if (res.success && res.roomExt) {
                              setRoomExt(res.roomExt);
                              if (res.progress) onStatsUpdated?.(res.progress);
                              showMsg('👑 रूम अब Advanced Mode में अपग्रेड हो गया!');
                            } else {
                              showMsg(res.error || 'अपग्रेड विफल (300 IOIS Coins आवश्यक)।', false);
                            }
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        Upgrade Advanced (300 IOIS)
                      </button>
                    )}
                  </div>

                  {/* Room Mode Selector */}
                  <div className="space-y-2">
                    <div className="text-xs font-black text-slate-300">Room Mode</div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {(['Normal', 'Acquaint', 'Auction', 'Video', 'Games'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={async () => {
                            const res = await updateRoomModeApi(room.roomId, currentUserId, { roomMode: m });
                            if (res.success && res.roomExt) {
                              setRoomExt(res.roomExt);
                              showMsg(`🎙️ Room Mode: ${m}`);
                            }
                          }}
                          className={`min-h-[38px] rounded-xl text-xs font-black border cursor-pointer ${
                            (roomExt?.roomMode || 'Normal') === m
                              ? 'bg-sky-500 text-white border-sky-300'
                              : 'bg-slate-800 text-slate-300 border-white/10'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Room Custom Tag */}
                  <div className="flex gap-2">
                    <input
                      value={tagDraft}
                      onChange={(e) => setTagDraft(e.target.value)}
                      placeholder="Custom Room Tag (e.g. Bollywood Singing)"
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-950 border border-white/15 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await updateRoomModeApi(room.roomId, currentUserId, { roomTag: tagDraft });
                        if (res.success && res.roomExt) {
                          setRoomExt(res.roomExt);
                          showMsg('🏷️ Room Tag अपडेट हुआ!');
                        }
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-indigo-500 text-white text-xs font-black cursor-pointer"
                    >
                      Save Tag
                    </button>
                  </div>
                </div>
              )}

              {/* MEMBER GROUP DRAWER */}
              {drawer === 'member_group' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'online', label: `Online (${room.participants.length})` },
                      { id: 'members', label: 'Members' },
                      { id: 'contribution', label: 'Contribution' },
                      { id: 'privileges', label: 'Lv.1–10' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMemberTab(t.id as any)}
                        className={`min-h-[38px] rounded-xl text-[11px] font-black ${
                          memberTab === t.id ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {(memberTab === 'online' || memberTab === 'members') && (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {room.participants.map((p) => (
                        <div key={p.userId} className="rounded-xl bg-slate-800/70 border border-white/10 p-3 flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <LiveAnimatedAvatar
                              src={p.photoUrl}
                              alt={p.fullName}
                              seed={p.userId || p.fullName}
                              size={38}
                              isLive
                              level={p.level}
                              variant={p.userId.toUpperCase() === room.hostUserId.toUpperCase() ? 'royal_gold' : 'auto'}
                              showLiveDot
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white truncate">
                                {p.fullName}{' '}
                                {p.userId.toUpperCase() === room.hostUserId.toUpperCase() && (
                                  <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px]">Owner</span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">Lv.{p.level} · {p.rankTitle}</div>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-300 shrink-0">Active</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {memberTab === 'contribution' && (
                    <div className="space-y-3">
                      <div className="flex gap-1.5">
                        {(['daily', 'weekly', 'total'] as const).map((pr) => (
                          <button
                            key={pr}
                            type="button"
                            onClick={() => setContribPeriod(pr)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold capitalize ${
                              contribPeriod === pr ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {pr}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-2">
                        {room.participants.map((p, i) => {
                          const baseScore = Math.max(10, (p.level * 120) + (room.participants.length - i) * 35);
                          const mult = contribPeriod === 'daily' ? 1 : contribPeriod === 'weekly' ? 4 : 12;
                          return (
                            <div key={p.userId} className="rounded-xl bg-slate-800/70 border border-white/10 p-3 flex items-center justify-between gap-2 tabular-nums">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 text-center text-xs font-black text-amber-300 shrink-0">#{i + 1}</span>
                                <LiveAnimatedAvatar
                                  src={p.photoUrl}
                                  alt={p.fullName}
                                  seed={p.userId || p.fullName}
                                  size={34}
                                  isLive
                                  level={p.level}
                                  rank={i + 1}
                                />
                                <span className="text-xs font-extrabold truncate">{p.fullName}</span>
                              </div>
                              <span className="text-xs font-black text-amber-300 flex items-center gap-1 shrink-0">
                                <IoisCoin3D variant="gold" size={14} /> {(baseScore * mult).toLocaleString()}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {memberTab === 'privileges' && (
                    <div className="space-y-2">
                      {ROOM_LEVEL_PRIVILEGES.map((lv) => (
                        <div key={lv.lv} className="rounded-xl bg-slate-800/70 border border-white/10 p-3 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-black text-amber-300">
                              Room Lv.{lv.lv} · {lv.cap}
                            </div>
                            <div className="text-[11px] text-slate-300">{lv.perk}</div>
                          </div>
                          <span className="text-[10px] font-bold text-slate-400 shrink-0">{lv.xp} XP</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
