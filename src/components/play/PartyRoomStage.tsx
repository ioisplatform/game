import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Edit3,
  Gamepad2,
  Gift,
  Hand,
  Headphones,
  Heart,
  Link2,
  Lock,
  Mic,
  MicOff,
  Moon,
  Music2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Trophy,
  Tv,
  Unlock,
  UserMinus,
  Users,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import {
  PartyGameId,
  PartyGiftMeta,
  PartyRoomDetailClient,
  RoomLiveEffect,
  RoomThemeId,
} from '../../types/playHub';
import { AvatarCharacter, RoomThemeBackdrop } from './PlayArtworks';
import { PARTY_MUSIC_TRACKS } from '../../utils/partyMusicSync';

interface PartyRoomStageProps {
  room: PartyRoomDetailClient;
  currentUserId: string;
  micActive: boolean;
  micMuted: boolean;
  micLevel?: number;
  speakerEnabled?: boolean;
  connectedAudioPeers?: number;
  giftsCatalog: Record<string, PartyGiftMeta>;
  activeEffects?: RoomLiveEffect[];
  musicVolume?: number;
  onChangeMusicVolume?: (vol: number) => void;
  onChangeTheme: (theme: RoomThemeId) => void;
  onTakeSeat: (seatIndex: number) => void;
  onLeaveSeat: () => void;
  onToggleMicMute: () => void;
  onToggleSpeaker?: () => void;
  onKickSeat?: (seatIndex: number) => void;
  onLockSeat?: (seatIndex: number, locked: boolean) => void;
  onMuteSeat?: (seatIndex: number, muted: boolean) => void;
  onRaiseHand?: () => void;
  onUpdateTopic?: (topic: string) => void;
  onSelectGameInRoom?: (gameId: PartyGameId) => void;
  onSwitchRooms?: () => void;
  onViewMemberProfile?: (userId: string) => void;
  onSendChat: (text: string) => void;
  onSendGift: (giftId: string, targetUserId?: string) => void;
  onSendEffect?: (effectType: RoomLiveEffect['effectType'], emoji: string, label: string) => void;
  onSyncYouTube: (youtubeId: string, title: string) => void;
  onSyncMedia?: (payload: {
    mode: 'music' | 'youtube';
    trackId?: string;
    youtubeId?: string;
    title?: string;
    playing: boolean;
    positionSec?: number;
    announce?: boolean;
  }) => void;
  onCopyInvite: (code: string) => void;
  onShareRoomLink?: (roomId: string, roomName: string, inviteCode?: string) => void;
}

const VOICE_ROOM_QUICK_GAMES: Array<{ id: PartyGameId; label: string }> = [
  { id: 'draw_guess', label: 'Draw & Guess' },
  { id: 'whos_spy', label: "Who's Spy" },
  { id: 'space_werewolf', label: 'Werewolf' },
  { id: 'mic_grab', label: 'Mic Grab' },
  { id: 'ludo_dice', label: 'Ludo Dice' },
  { id: 'bomb_cats', label: 'BOMB Cats' },
  { id: 'oh_my_card', label: 'Oh My Card' },
  { id: 'gobang', label: 'Gobang' },
  { id: 'tic_tac_toe', label: 'Tic-Tac-Toe' },
  { id: 'quiz_battle', label: 'Quiz Battle' },
  { id: 'kbc_crorepati', label: 'IOIS Coins KBC 🏆' },
  { id: 'color_arena', label: 'Color Arena' },
  { id: 'tile_connect', label: 'Tile Connect' },
  { id: 'reflex_math', label: 'Speed Math' },
];

function extractYouTubeId(input: string): string | null {
  const clean = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;
  try {
    const u = new URL(clean);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  } catch {
    return null;
  }
  return null;
}

export const PartyRoomStage: React.FC<PartyRoomStageProps> = ({
  room,
  currentUserId,
  micActive,
  micMuted,
  micLevel = 0,
  speakerEnabled = true,
  connectedAudioPeers = 0,
  giftsCatalog,
  activeEffects = [],
  musicVolume = 0.28,
  onChangeMusicVolume,
  onChangeTheme,
  onTakeSeat,
  onLeaveSeat,
  onToggleMicMute,
  onToggleSpeaker,
  onKickSeat,
  onLockSeat,
  onMuteSeat,
  onRaiseHand,
  onUpdateTopic,
  onSelectGameInRoom,
  onSwitchRooms,
  onViewMemberProfile,
  onSendChat,
  onSendGift,
  onSendEffect,
  onSyncYouTube,
  onSyncMedia,
  onCopyInvite,
  onShareRoomLink,
}) => {
  const [chatText, setChatText] = useState('');
  const [ytInput, setYtInput] = useState('');
  const [ytError, setYtError] = useState('');
  const [showGiftTray, setShowGiftTray] = useState(false);
  const [showMediaDock, setShowMediaDock] = useState(room.theme === 'cinema_watch');
  const [mediaDockTab, setMediaDockTab] = useState<'music' | 'youtube'>(
    room.mediaState?.mode === 'music' ? 'music' : 'youtube'
  );
  const [editingTopic, setEditingTopic] = useState(false);
  const [topicDraft, setTopicDraft] = useState(room.topic || '');
  const ytIframeRef = useRef<HTMLIFrameElement>(null);

  const normalizedUid = currentUserId.toUpperCase();
  const isHost = room.hostUserId.toUpperCase() === normalizedUid;
  const mySeat = room.seats.find((s) => s.userId?.toUpperCase() === normalizedUid);
  const hasDiscoPulse = activeEffects.some((fx) => fx.effectType === 'disco');
  const activeSpeakers = room.seats
    .filter((s) => Boolean(s.userId) && s.speaking && !s.muted)
    .sort((a, b) => (b.lastSpokeAt || 0) - (a.lastSpokeAt || 0));
  const primarySpeaker = activeSpeakers[0] || null;
  const speakingUserIds = new Set(
    activeSpeakers.map((s) => String(s.userId || '').toUpperCase()).filter(Boolean)
  );

  useEffect(() => {
    if (room.theme === 'cinema_watch' || room.mediaState?.playing) {
      setShowMediaDock(true);
    }
    if (room.mediaState?.mode === 'music' || room.mediaState?.mode === 'youtube') {
      setMediaDockTab(room.mediaState.mode);
    }
  }, [room.theme, room.mediaState?.mode, room.mediaState?.playing]);

  // Synchronize YouTube IFrame play / pause / seek across all users in real time
  useEffect(() => {
    if (room.mediaState?.mode === 'music' || !room.mediaState?.youtubeId) return;
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    const targetSec =
      typeof room.mediaState.positionSec === 'number' ? room.mediaState.positionSec : 0;
    try {
      if (targetSec > 0) {
        win.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [targetSec, true] }),
          '*'
        );
      }
      win.postMessage(
        JSON.stringify({
          event: 'command',
          func: room.mediaState.playing ? 'playVideo' : 'pauseVideo',
          args: [],
        }),
        '*'
      );
    } catch {}
  }, [
    room.mediaState?.youtubeId,
    room.mediaState?.playing,
    room.mediaState?.playbackSeq,
    room.mediaState?.mode,
  ]);

  const themeOptions: Array<{ id: RoomThemeId; label: string; icon: any }> = [
    { id: 'starry_castle', label: 'Starry Castle', icon: Moon },
    { id: 'neon_heart', label: 'Neon Heart', icon: Heart },
    { id: 'royal_celebration', label: 'Royal Hall', icon: Crown },
    { id: 'cinema_watch', label: 'Watch Party', icon: Tv },
    { id: 'kbc_studio', label: 'KBC 3D Hall', icon: Trophy },
  ];

  const handleLoadYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(ytInput);
    if (!id) {
      setYtError('सही YouTube लिंक या 11-अक्षर Video ID डालें');
      return;
    }
    setYtError('');
    if (onSyncMedia) {
      onSyncMedia({
        mode: 'youtube',
        youtubeId: id,
        title: 'YouTube Watch Party',
        playing: true,
        positionSec: 0,
      });
    } else {
      onSyncYouTube(id, 'YouTube Watch Party');
    }
    setYtInput('');
  };

  const handleSaveTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = topicDraft.trim();
    if (clean && onUpdateTopic) {
      onUpdateTopic(clean);
    }
    setEditingTopic(false);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText.trim());
    setChatText('');
  };

  return (
    <div className="space-y-3">
      {/* Main Scenic Party Room Stage */}
      <div
        className={`relative rounded-2xl overflow-hidden border keep-dark text-white shadow-2xl p-3 sm:p-4 transition-all duration-300 ${
          hasDiscoPulse
            ? 'border-fuchsia-400 ring-2 ring-amber-300/70 shadow-[0_0_35px_rgba(236,72,153,0.6)]'
            : 'border-white/15'
        }`}
      >
        <RoomThemeBackdrop theme={room.theme} />

        {/* Real-Time Stage Effect & Emoji Broadcast Layer (Visible to All Room Members Simultaneously) */}
        {activeEffects.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
            {activeEffects.map((fx, idx) => (
              <div
                key={fx.id}
                className="absolute inset-x-3 flex justify-center animate-bounce"
                style={{ top: `${14 + (idx % 4) * 18}%` }}
              >
                <div className="px-3.5 py-1.5 rounded-full bg-slate-950/85 border border-amber-300/60 shadow-2xl flex items-center gap-2 backdrop-blur-md">
                  <span className="text-xl leading-none">{fx.emoji}</span>
                  <span className="text-[11px] font-black text-amber-200 whitespace-nowrap">
                    {fx.fullName}: {fx.label}
                  </span>
                  <span className="text-xl leading-none">{fx.emoji}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="relative z-10 space-y-3">
          {/* Room Header & Theme Switcher */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm sm:text-base font-black text-white play-keep-white truncate">
                  {room.name}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/40 text-[10.5px] font-bold text-emerald-300 border border-white/15">
                  <Users className="w-3 h-3" />
                  {room.participants.length} Live
                </span>
                {room.inviteCode && (
                  <button
                    type="button"
                    onClick={() => onCopyInvite(room.inviteCode!)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10.5px] font-black text-amber-200 cursor-pointer hover:bg-amber-400/30"
                  >
                    <Link2 className="w-3 h-3" />
                    Code: {room.inviteCode}
                  </button>
                )}
                {onShareRoomLink && (
                  <button
                    type="button"
                    onClick={() => onShareRoomLink(room.roomId, room.name, room.inviteCode)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-[10.5px] font-black text-emerald-200 cursor-pointer hover:bg-emerald-500/40"
                    title="दोस्तों को इस वॉइस रूम का डायरेक्ट लिंक शेयर करें"
                  >
                    <Share2 className="w-3 h-3" />
                    Invite
                  </button>
                )}
                {onSwitchRooms && (
                  <button
                    type="button"
                    onClick={onSwitchRooms}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-300/40 text-[10.5px] font-black text-indigo-100 cursor-pointer hover:bg-indigo-500/50"
                  >
                    <Radio className="w-3 h-3" />
                    All Rooms
                  </button>
                )}
              </div>

              {/* Room Topic + Host Edit */}
              {editingTopic && isHost ? (
                <form onSubmit={handleSaveTopic} className="mt-1.5 flex items-center gap-1.5 max-w-sm">
                  <input
                    type="text"
                    value={topicDraft}
                    onChange={(e) => setTopicDraft(e.target.value)}
                    maxLength={80}
                    placeholder="Room topic..."
                    className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-amber-400/50 text-[11px] text-white"
                  />
                  <button
                    type="submit"
                    className="p-1 rounded-lg bg-emerald-500 text-slate-950 cursor-pointer"
                    title="Save Topic"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTopic(false)}
                    className="p-1 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className="text-[11px] text-white/85 play-keep-white truncate">{room.topic}</p>
                  {isHost && onUpdateTopic && (
                    <button
                      type="button"
                      onClick={() => {
                        setTopicDraft(room.topic || '');
                        setEditingTopic(true);
                      }}
                      className="text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
                      title="Edit Room Topic"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 4 Theme Switcher Pills */}
            <div className="flex flex-wrap items-center gap-1">
              {themeOptions.map((t) => {
                const Icon = t.icon;
                const active = room.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    className={`px-2 py-1 rounded-xl text-[10.5px] font-black flex items-center gap-1 whitespace-nowrap cursor-pointer transition ${
                      active
                        ? 'bg-amber-400 text-slate-950 shadow-md'
                        : 'bg-black/45 text-white/85 border border-white/15 hover:bg-black/65'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Theme Spotlight Strip + Live Synced Media Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-black/45 border border-white/15 backdrop-blur-sm text-[11px] font-black text-white">
            <span className="flex items-center gap-1.5 truncate min-w-0">
              {room.theme === 'starry_castle' && (
                <>
                  <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">🌙 Starry Castle Stage</span>
                </>
              )}
              {room.theme === 'neon_heart' && (
                <>
                  <Heart className="w-3.5 h-3.5 text-pink-400 fill-pink-400 shrink-0" />
                  <span className="truncate">💜 Neon Heart Stage</span>
                </>
              )}
              {room.theme === 'royal_celebration' && (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">👑 Royal VIP Hall</span>
                </>
              )}
              {room.theme === 'cinema_watch' && (
                <>
                  <Tv className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="truncate">🎬 Live Watch Party</span>
                </>
              )}
              {room.theme === 'kbc_studio' && (
                <>
                  <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">🏆 कौन बनेगा IOIS COINS WINNER · 3D Studio</span>
                </>
              )}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowMediaDock((v) => !v)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer border transition ${
                  room.mediaState?.playing
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200 animate-pulse'
                    : showMediaDock
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/10 text-amber-200 border-white/20 hover:bg-white/20'
                }`}
              >
                <Music2 className="w-3 h-3 shrink-0" />
                <span>{room.mediaState?.playing ? 'Live Sync ON' : 'Music & Video Sync'}</span>
              </button>
              <span className="text-[10px] font-bold text-emerald-300 tabular-nums">
                {room.seats.filter((s) => Boolean(s.userId)).length}/8 Mic
              </span>
            </div>
          </div>

          {/* Live Synchronized Music & YouTube Watch Together Dock (Synced Across All Users) */}
          {(showMediaDock || room.theme === 'cinema_watch') && (
            <div className="rounded-2xl bg-black/65 border border-white/20 p-3 space-y-2.5 backdrop-blur-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMediaDockTab('music')}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black flex items-center gap-1 cursor-pointer transition ${
                      mediaDockTab === 'music'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Music2 className="w-3.5 h-3.5" />
                    <span>Live Synced Music</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaDockTab('youtube')}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black flex items-center gap-1 cursor-pointer transition ${
                      mediaDockTab === 'youtube'
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Youtube className="w-3.5 h-3.5" />
                    <span>Watch Video Together</span>
                  </button>
                </div>

                {room.mediaState?.updatedBy && (
                  <span className="text-[10px] font-bold text-amber-300 truncate max-w-[180px]">
                    ⚡ Synced by {room.mediaState.updatedBy}
                  </span>
                )}
              </div>

              {mediaDockTab === 'music' ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {PARTY_MUSIC_TRACKS.map((trk) => {
                      const isThisTrackPlaying =
                        room.mediaState?.mode === 'music' &&
                        room.mediaState?.playing &&
                        room.mediaState?.trackId === trk.id;
                      return (
                        <button
                          key={trk.id}
                          type="button"
                          onClick={() => {
                            if (onSyncMedia) {
                              onSyncMedia({
                                mode: 'music',
                                trackId: trk.id,
                                title: trk.title,
                                playing: !isThisTrackPlaying,
                                positionSec: 0,
                              });
                            }
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition ${
                            isThisTrackPlaying
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow'
                              : 'bg-white/10 border-white/15 hover:bg-white/15 text-white'
                          }`}
                        >
                          <span className="text-[11px] font-black truncate">{trk.title}</span>
                          <span className="px-2 py-0.5 rounded-md bg-black/50 text-[10px] font-black shrink-0 flex items-center gap-1">
                            {isThisTrackPlaying ? <Pause className="w-3 h-3 text-emerald-300" /> : <Play className="w-3 h-3 text-amber-300" />}
                            <span>{isThisTrackPlaying ? 'Pause' : 'Play'}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {onChangeMusicVolume && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-[10px] text-slate-300">
                      <span className="font-bold">🔊 Room Music Volume (Voice Clear):</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(musicVolume * 100)}
                        onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                        className="w-28 accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {room.mediaState.youtubeId ? (
                    <div className="space-y-2">
                      <div className="aspect-video w-full max-h-60 rounded-xl overflow-hidden bg-black border border-white/10">
                        <iframe
                          ref={ytIframeRef}
                          src={`https://www.youtube.com/embed/${room.mediaState.youtubeId}?enablejsapi=1&playsinline=1&rel=0`}
                          title="IOIS GAMING INDIA Watch Party"
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                      {onSyncMedia && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onSyncMedia({
                                mode: 'youtube',
                                youtubeId: room.mediaState.youtubeId,
                                title: room.mediaState.title || 'YouTube Watch Party',
                                playing: !room.mediaState.playing,
                                positionSec: room.mediaState.positionSec || 0,
                              })
                            }
                            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black flex items-center gap-1 cursor-pointer ${
                              room.mediaState.playing
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            {room.mediaState.playing ? (
                              <>
                                <Pause className="w-3 h-3" />
                                <span>Pause for All</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3 h-3" />
                                <span>Play Together</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSyncMedia({
                                mode: 'youtube',
                                youtubeId: room.mediaState.youtubeId,
                                title: room.mediaState.title || 'YouTube Watch Party',
                                playing: true,
                                positionSec: 0,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[10.5px] font-bold text-white flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restart Sync 0:00</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-4 text-center space-y-1.5">
                      <Youtube className="w-8 h-8 text-rose-400 mx-auto" />
                      <div className="text-xs sm:text-sm font-black text-white play-keep-white">
                        Choose a YouTube Video to Watch &amp; Chat Together Live!
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleLoadYoutube} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ytInput}
                      onChange={(e) => setYtInput(e.target.value)}
                      placeholder="YouTube URL या Video ID पेस्ट करें..."
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-white/20 text-xs text-white placeholder:text-slate-400"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black whitespace-nowrap flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Sync Video</span>
                    </button>
                  </form>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-black text-amber-300 uppercase mr-1">Quick Playlist:</span>
                    {[
                      { id: 'jfKfPfyJRdk', label: '🎧 Lo-Fi Beats' },
                      { id: '5qap5aO4i9A', label: '🌙 Chill Radio' },
                      { id: 'LXb3EKWsInQ', label: '🌿 Nature 4K' },
                      { id: 'aqz-KE-bpKQ', label: '🎬 4K Demo' },
                    ].map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onSyncMedia
                            ? onSyncMedia({
                                mode: 'youtube',
                                youtubeId: preset.id,
                                title: preset.label,
                                playing: true,
                                positionSec: 0,
                              })
                            : onSyncYouTube(preset.id, preset.label)
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-amber-400/25 border border-white/15 text-[10.5px] font-bold text-white cursor-pointer transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {ytError && <div className="text-[11px] text-rose-300 font-bold">{ytError}</div>}
                </div>
              )}
            </div>
          )}

          {/* Real-Time Synchronized Active Speaker Spotlight Bar */}
          <div
            data-active-speaker={primarySpeaker?.userId || ''}
            data-speaker-count={activeSpeakers.length}
            className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border transition-all duration-150 ${
              primarySpeaker ? 'iois-speaker-banner-live' : 'iois-speaker-banner-idle'
            }`}
          >
            {primarySpeaker ? (
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="relative shrink-0">
                  <AvatarCharacter
                    preset={primarySpeaker.avatarPreset}
                    photoUrl={primarySpeaker.photoUrl}
                    name={primarySpeaker.fullName}
                    size={26}
                    className="ring-2 ring-emerald-300"
                  />
                  <span className="iois-speaker-ring" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 shrink-0">
                      🎙️ Talking Live
                    </span>
                    <span className="text-xs font-black text-white play-keep-white truncate">
                      {primarySpeaker.userId?.toUpperCase() === normalizedUid
                        ? 'You'
                        : primarySpeaker.fullName}
                    </span>
                    {activeSpeakers.length > 1 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/25 border border-emerald-300/60 text-[9.5px] font-black text-emerald-100 shrink-0">
                        +{activeSpeakers.length - 1} more
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                  <span className="iois-voice-wave-bar" />
                  <span className="iois-voice-wave-bar iois-voice-wave-bar-2" />
                  <span className="iois-voice-wave-bar iois-voice-wave-bar-3" />
                  <span className="iois-voice-wave-bar iois-voice-wave-bar-4" />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 w-full text-[10.5px] font-bold text-slate-300">
                <span className="flex items-center gap-1.5 truncate">
                  <Mic className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">Voice Stage Ready — बोलने पर Speaker Spotlight अपने आप जलेगा</span>
                </span>
                <span className="text-[9.5px] font-black text-emerald-300/80 uppercase shrink-0">Synced</span>
              </div>
            )}
          </div>

          {/* 8-Seat Voice Party Layout with Instant Active Speaker & Host Controls */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {room.seats.map((seat) => {
              const occupied = Boolean(seat.userId);
              const isMe = seat.userId?.toUpperCase() === normalizedUid;
              const isSeatHost = seat.userId?.toUpperCase() === room.hostUserId.toUpperCase();
              const isTalking = occupied && Boolean(seat.speaking) && !seat.muted;
              const liveIntensity = isTalking
                ? Math.max(22, Math.min(100, isMe && micLevel > 0 ? micLevel : seat.audioLevel || 68))
                : 0;
              const seatStateClass = isTalking
                ? 'iois-seat-active-speaker'
                : occupied
                ? 'iois-seat-occupied'
                : seat.locked
                ? 'iois-seat-locked'
                : 'iois-seat-empty';
              return (
                <div
                  key={seat.seatIndex}
                  data-seat-index={seat.seatIndex}
                  data-seat-user={seat.userId || ''}
                  data-speaking={isTalking ? 'true' : 'false'}
                  onClick={() => {
                    if (isMe) onLeaveSeat();
                    else if (!occupied && !seat.locked) onTakeSeat(seat.seatIndex);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isMe) onLeaveSeat();
                      else if (!occupied && !seat.locked) onTakeSeat(seat.seatIndex);
                    }
                  }}
                  className={`iois-seat-card relative group flex flex-col items-center p-2 rounded-2xl border cursor-pointer ${seatStateClass}`}
                >
                  {/* Host Seat Controls */}
                  {isHost && !isMe && (
                    <div
                      className="absolute top-1 right-1 flex items-center gap-0.5 z-10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!occupied && onLockSeat && (
                        <button
                          type="button"
                          onClick={() => onLockSeat(seat.seatIndex, !seat.locked)}
                          className="w-5 h-5 rounded-full bg-black/70 hover:bg-amber-400 hover:text-slate-950 text-white/85 flex items-center justify-center cursor-pointer"
                          title={seat.locked ? 'Unlock Seat' : 'Lock Seat'}
                        >
                          {seat.locked ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                        </button>
                      )}
                      {occupied && onMuteSeat && (
                        <button
                          type="button"
                          onClick={() => onMuteSeat(seat.seatIndex, !seat.muted)}
                          className="w-5 h-5 rounded-full bg-black/70 hover:bg-amber-400 hover:text-slate-950 text-white/85 flex items-center justify-center cursor-pointer"
                          title={seat.muted ? 'Unmute Speaker' : 'Mute Speaker'}
                        >
                          {seat.muted ? <Mic className="w-2.5 h-2.5" /> : <MicOff className="w-2.5 h-2.5" />}
                        </button>
                      )}
                      {occupied && !isSeatHost && onKickSeat && (
                        <button
                          type="button"
                          onClick={() => onKickSeat(seat.seatIndex)}
                          className="w-5 h-5 rounded-full bg-rose-600/80 hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer"
                          title="Remove Speaker from Seat"
                        >
                          <UserMinus className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  )}

                  <div className="relative">
                    {isTalking && (
                      <>
                        <span className="iois-speaker-ring" />
                        <span className="iois-speaker-ring iois-speaker-ring-delayed" />
                      </>
                    )}
                    {occupied ? (
                      <AvatarCharacter
                        preset={seat.avatarPreset}
                        photoUrl={seat.photoUrl}
                        name={seat.fullName}
                        size={40}
                        className={
                          isTalking
                            ? 'ring-2 ring-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.8)]'
                            : ''
                        }
                      />
                    ) : seat.locked ? (
                      <div className="w-10 h-10 rounded-full border-2 border-rose-400/50 bg-rose-950/50 flex items-center justify-center text-rose-300">
                        <Lock className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full border-2 border-dashed border-white/30 flex items-center justify-center text-white/60 text-xs font-black">
                        + {seat.seatIndex + 1}
                      </div>
                    )}

                    {occupied && (seat.seatIndex === 0 || seat.isHost) && (
                      <span
                        title="Room Host Spotlight"
                        className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black border border-white shadow"
                      >
                        👑
                      </span>
                    )}

                    {occupied && (
                      <span
                        className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 transition ${
                          seat.muted
                            ? 'bg-rose-500'
                            : isTalking
                            ? 'bg-emerald-400 scale-110 shadow-[0_0_8px_rgba(52,211,153,0.95)]'
                            : 'bg-emerald-500'
                        }`}
                      >
                        {seat.muted ? (
                          <MicOff className="w-2.5 h-2.5 text-white" />
                        ) : (
                          <Mic className="w-2.5 h-2.5 text-white" />
                        )}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-center gap-1 max-w-full">
                    {isTalking && (
                      <span className="flex items-end gap-[1.5px] h-2.5 shrink-0" aria-hidden="true">
                        <span className="iois-voice-wave-bar !h-2.5 !w-[2px]" />
                        <span className="iois-voice-wave-bar iois-voice-wave-bar-2 !h-2.5 !w-[2px]" />
                        <span className="iois-voice-wave-bar iois-voice-wave-bar-3 !h-2.5 !w-[2px]" />
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-bold truncate max-w-full ${
                        isTalking ? 'text-emerald-200 font-black' : 'text-white play-keep-white'
                      }`}
                    >
                      {occupied
                        ? isMe
                          ? 'You'
                          : seat.fullName?.split(' ')[0]
                        : seat.locked
                        ? 'Locked'
                        : `Seat ${seat.seatIndex + 1}`}
                    </span>
                  </div>

                  {occupied && (
                    <div className="mt-1 w-full h-1 rounded-full bg-black/40 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          isTalking
                            ? 'bg-gradient-to-r from-emerald-300 via-cyan-300 to-amber-300'
                            : 'bg-transparent'
                        }`}
                        style={{ width: `${liveIntensity}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Voice Mic, Live VU Level, Speaker Toggle & Party Gift Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {mySeat ? (
                <>
                  <button
                    type="button"
                    onClick={onToggleMicMute}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      micMuted
                        ? 'bg-rose-500/85 text-white'
                        : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>
                      {micMuted
                        ? 'Mic Muted'
                        : micActive
                        ? 'Mic Live'
                        : 'Mic On'}
                    </span>
                  </button>

                  {/* Live Microphone Audio Meter */}
                  {!micMuted && micActive && (
                    <div
                      className="w-12 h-2 rounded-full bg-black/50 border border-white/15 overflow-hidden"
                      title={`Mic Audio Level: ${micLevel}%`}
                    >
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-400 transition-all duration-150"
                        style={{ width: `${Math.max(10, micLevel)}%` }}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onLeaveSeat}
                    className="px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/20 text-[11px] font-bold text-white cursor-pointer hover:bg-black/65"
                  >
                    Leave
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const free = room.seats.find((s) => !s.userId && !s.locked);
                      if (free) onTakeSeat(free.seatIndex);
                    }}
                    className="btn-3d-emerald px-3 py-1.5 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Join Mic</span>
                  </button>

                  {onRaiseHand && (
                    <button
                      type="button"
                      onClick={onRaiseHand}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/45 text-[11px] font-black text-amber-200 flex items-center gap-1 cursor-pointer hover:bg-amber-400/30"
                    >
                      <Hand className="w-3.5 h-3.5" />
                      <span>Raise Hand</span>
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {onToggleSpeaker && (
                <button
                  type="button"
                  onClick={onToggleSpeaker}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 border cursor-pointer transition ${
                    speakerEnabled
                      ? 'bg-sky-500/25 border-sky-400/50 text-sky-200'
                      : 'bg-slate-800/80 border-white/15 text-slate-400'
                  }`}
                  title={speakerEnabled ? 'Mute Incoming Room Audio' : 'Turn On Room Audio'}
                >
                  {speakerEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span className="tabular-nums">
                    {connectedAudioPeers > 0 ? `${connectedAudioPeers} Peers` : speakerEnabled ? 'Audio On' : 'Muted'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowGiftTray(!showGiftTray)}
                className="btn-3d-rainbow px-3 py-1.5 rounded-xl text-xs font-black text-black flex items-center gap-1 cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5 text-black" />
                <span>Gift</span>
              </button>
            </div>
          </div>

          {/* Instant Free Live Reactions & Stage FX Bar (Visible Across Every Member Screen Live!) */}
          {onSendEffect && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10">
              <span className="text-[10px] font-black text-amber-300 flex items-center gap-1 shrink-0">
                <Sparkles className="w-3 h-3" />
                <span>Live Room FX:</span>
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { type: 'confetti', emoji: '🎉', label: 'Confetti Party!' },
                    { type: 'hearts', emoji: '💖', label: 'Heart Shower' },
                    { type: 'fire', emoji: '🔥', label: 'Super Fire!' },
                    { type: 'clap', emoji: '👏', label: 'Big Applause' },
                    { type: 'disco', emoji: '🪩', label: 'Disco Pulse!' },
                  ] as const
                ).map((fx) => (
                  <button
                    key={fx.type}
                    type="button"
                    onClick={() => onSendEffect(fx.type, fx.emoji, fx.label)}
                    className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-amber-400/30 border border-white/15 text-[11px] font-black text-white cursor-pointer transition active:scale-90"
                    title={`सभी रूम मेंबर्स को ${fx.label} भेजें`}
                  >
                    {fx.emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Expandable Gift Dock */}
          {showGiftTray && (
            <div className="p-2.5 rounded-2xl bg-black/60 border border-amber-400/40 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(Object.entries(giftsCatalog) as Array<[string, PartyGiftMeta]>).map(([gid, g]) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => onSendGift(gid, room.hostUserId)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-amber-400/25 border border-white/15 text-center cursor-pointer transition active:scale-95"
                >
                  <div className="text-xl">{g.icon}</div>
                  <div className="text-[10px] font-black text-white play-keep-white truncate">{g.label}</div>
                  <div className="text-[10px] text-amber-300 font-bold">🪙 {g.costCoins}</div>
                </button>
              ))}
            </div>
          )}

          {/* Online Audience & Members Strip (No other player coins shown) */}
          <div className="pt-1.5 border-t border-white/10">
            <div className="flex items-center justify-between text-[10px] font-black text-slate-300 mb-1.5">
              <span className="flex items-center gap-1">
                <Headphones className="w-3 h-3 text-emerald-300" />
                <span>Room Audience &amp; Players ({room.participants.length})</span>
              </span>
              <span className="text-amber-300/90">Tap member for Card</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {room.participants.map((p) => {
                const isSpeakingParticipant = speakingUserIds.has(p.userId.toUpperCase());
                return (
                  <button
                    key={p.userId}
                    type="button"
                    data-audience-speaking={isSpeakingParticipant ? 'true' : 'false'}
                    onClick={() => onViewMemberProfile && onViewMemberProfile(p.userId)}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-full border shrink-0 cursor-pointer transition ${
                      isSpeakingParticipant
                        ? 'iois-audience-speaking'
                        : 'iois-audience-idle hover:border-amber-400/50'
                    }`}
                  >
                    <AvatarCharacter
                      preset={p.avatarPreset}
                      photoUrl={p.photoUrl}
                      name={p.fullName}
                      size={22}
                      className={isSpeakingParticipant ? 'ring-2 ring-emerald-300' : ''}
                    />
                    <span className="text-[10.5px] font-bold text-white play-keep-white max-w-[80px] truncate">
                      {p.userId.toUpperCase() === normalizedUid ? 'You' : p.fullName.split(' ')[0]}
                    </span>
                    {isSpeakingParticipant ? (
                      <span className="flex items-end gap-[1.5px] h-2.5 shrink-0" aria-hidden="true">
                        <span className="iois-voice-wave-bar !h-2.5 !w-[2px]" />
                        <span className="iois-voice-wave-bar iois-voice-wave-bar-2 !h-2.5 !w-[2px]" />
                      </span>
                    ) : (
                      <span className="text-[9px] font-black text-amber-300 tabular-nums">Lv.{p.level}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1-Click Play Game in This Voice Room Strip */}
          {onSelectGameInRoom && (
            <div className="pt-1.5 border-t border-white/10">
              <div className="flex items-center gap-1 text-[10px] font-black text-amber-300 mb-1.5">
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Voice Room Live Games (Keep Voice Active &amp; Play Together):</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {VOICE_ROOM_QUICK_GAMES.map((g) => {
                  const isCurrent = room.gameState.activeGame === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onSelectGameInRoom(g.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black whitespace-nowrap shrink-0 cursor-pointer transition ${
                        isCurrent
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'bg-black/45 text-slate-100 border border-white/15 hover:border-amber-300/60'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Party Chat & System Stream */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 keep-dark text-white p-3 space-y-2.5">
        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
          {room.messages.map((m) => (
            <div
              key={m.id}
              className={`text-xs px-2.5 py-1.5 rounded-xl ${
                m.type === 'gift'
                  ? 'bg-gradient-to-r from-amber-500/25 to-pink-500/25 border border-amber-400/40 text-amber-200 font-bold'
                  : m.type === 'system'
                  ? 'bg-indigo-950/60 border border-indigo-500/30 text-sky-200 font-semibold'
                  : 'bg-slate-900/90 text-slate-100'
              }`}
            >
              <span className="font-black text-amber-300 mr-1.5">
                {m.type === 'system' ? '🔔 System:' : `[Lv.${m.level}] ${m.fullName}:`}
              </span>
              <span>{m.text}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="मैसेज लिखें या Draw & Guess का शब्द टाइप करें..."
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-400"
          />
          <button
            type="submit"
            className="btn-3d-sapphire px-3.5 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};

