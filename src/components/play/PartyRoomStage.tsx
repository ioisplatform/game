import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Crown,
  Edit3,
  Gamepad2,
  Gift,
  Hand,
  Headphones,
  Heart,
  LayoutGrid,
  Link2,
  Lock,
  Mic,
  MicOff,
  Moon,
  MoreHorizontal,
  Music2,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Swords,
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
  GamerProgressClient,
  PartyGameId,
  PartyGiftMeta,
  PartyRoomDetailClient,
  RoomLiveEffect,
  RoomThemeId,
} from '../../types/playHub';
import { AvatarCharacter, GameCardArtwork, RoomThemeBackdrop } from './PlayArtworks';
import { PARTY_MUSIC_TRACKS } from '../../utils/partyMusicSync';
import {
  RoomDrawerTab,
  RoomEcoSnapshot,
  RoomEcosystemControls,
} from './RoomEcosystemDrawers';
import { IoisCoin3D } from './IoisCoin3D';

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
  playerStats?: GamerProgressClient | null;
  onStatsUpdated?: (next: GamerProgressClient) => void;
  onOpenGiftDrawer?: () => void;
}

const VOICE_ROOM_QUICK_GAMES: Array<{ id: PartyGameId; icon: string; label: string }> = [
  { id: 'draw_guess', icon: '🎨', label: 'Draw & Guess' },
  { id: 'whos_spy', icon: '🕵️', label: "Who's Spy" },
  { id: 'space_werewolf', icon: '🐺', label: 'Werewolf' },
  { id: 'mic_grab', icon: '🎙️', label: 'Mic Grab' },
  { id: 'ludo_dice', icon: '🎲', label: 'Ludo Dice' },
  { id: 'bomb_cats', icon: '💣', label: 'BOMB Cats' },
  { id: 'oh_my_card', icon: '🃏', label: 'Oh My Card' },
  { id: 'gobang', icon: '⚫', label: 'Gobang' },
  { id: 'tic_tac_toe', icon: '❌', label: 'Tic-Tac-Toe' },
  { id: 'quiz_battle', icon: '⚡', label: 'Quiz Battle' },
  { id: 'kbc_crorepati', icon: '🏆', label: 'IOIS Coins KBC' },
  { id: 'color_arena', icon: '🌈', label: 'Color Arena' },
  { id: 'tile_connect', icon: '🧩', label: 'Tile Connect' },
  { id: 'reflex_math', icon: '🧮', label: 'Speed Math' },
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

const AcousticBridgeWave: React.FC<{ active: boolean; compact?: boolean }> = ({
  active,
  compact = false,
}) => (
  <svg
    viewBox="0 0 48 26"
    aria-hidden="true"
    className={`${compact ? 'w-6 sm:w-8 h-4' : 'w-10 sm:w-12 h-6'} shrink-0 transition-opacity ${
      active ? 'iois-acoustic-bridge-live opacity-100' : 'opacity-45'
    }`}
  >
    <path
      d="M 1 13 L 11 13 L 16 4 L 21 22 L 26 7 L 31 19 L 36 13 L 47 13"
      fill="none"
      stroke={active ? '#5eead4' : '#cbd5e1'}
      strokeWidth={active ? 2.2 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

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
  playerStats,
  onStatsUpdated,
  onOpenGiftDrawer,
}) => {
  const [chatText, setChatText] = useState('');
  const [ytInput, setYtInput] = useState('');
  const [ytError, setYtError] = useState('');
  const [showGiftTray, setShowGiftTray] = useState(false);
  const [showGamesFxDrawer, setShowGamesFxDrawer] = useState(false);
  const [showThemesBar, setShowThemesBar] = useState(false);
  const [showMediaDock, setShowMediaDock] = useState(room.theme === 'cinema_watch');
  const [mediaDockTab, setMediaDockTab] = useState<'music' | 'youtube'>(
    room.mediaState?.mode === 'music' ? 'music' : 'youtube'
  );
  const [editingTopic, setEditingTopic] = useState(false);
  const [topicDraft, setTopicDraft] = useState(room.topic || '');
  const [ecoTrigger, setEcoTrigger] = useState<{ tab: RoomDrawerTab; seq: number } | null>(null);
  const [ecoSnap, setEcoSnap] = useState<RoomEcoSnapshot>({
    roomLevel: 1,
    isAdvanced: false,
    roomMode: 'normal',
    biddingActive: false,
    biddingPool: 0,
    redPacketCount: 0,
    pkActive: false,
  });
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

  const openEcoDrawer = (tab: RoomDrawerTab) => {
    setEcoTrigger((prev) => ({ tab, seq: (prev?.seq || 0) + 1 }));
  };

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

  const renderCircularMicPod = (seat: PartyRoomDetailClient['seats'][number], hero = false) => {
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

    const avatarSize = hero ? 66 : 52;
    const shellDimClass = hero ? 'w-[68px] h-[68px]' : 'w-[54px] h-[54px]';

    return (
      <div
        key={seat.seatIndex}
        data-seat-index={seat.seatIndex}
        data-seat-user={seat.userId || ''}
        data-speaking={isTalking ? 'true' : 'false'}
        onClick={() => {
          if (isMe) onLeaveSeat();
          else if (!occupied && !seat.locked) onTakeSeat(seat.seatIndex);
          else if (occupied && onViewMemberProfile && seat.userId) onViewMemberProfile(seat.userId);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isMe) onLeaveSeat();
            else if (!occupied && !seat.locked) onTakeSeat(seat.seatIndex);
            else if (occupied && onViewMemberProfile && seat.userId) onViewMemberProfile(seat.userId);
          }
        }}
        className={`iois-seat-card relative group flex flex-col items-center cursor-pointer select-none ${
          hero ? 'min-w-[88px] max-w-[120px]' : 'min-w-[66px] max-w-[92px]'
        } ${seatStateClass}`}
      >
        {/* Host Seat Moderation Floating Actions */}
        {isHost && !isMe && (
          <div
            className="absolute -top-1.5 right-0 flex items-center gap-0.5 z-20 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            {!occupied && onLockSeat && (
              <button
                type="button"
                onClick={() => onLockSeat(seat.seatIndex, !seat.locked)}
                className="w-5 h-5 rounded-full bg-slate-950/85 hover:bg-amber-400 hover:text-slate-950 text-white border border-white/25 flex items-center justify-center cursor-pointer"
                title={seat.locked ? 'Unlock Seat' : 'Lock Seat'}
              >
                {seat.locked ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
              </button>
            )}
            {occupied && onMuteSeat && (
              <button
                type="button"
                onClick={() => onMuteSeat(seat.seatIndex, !seat.muted)}
                className="w-5 h-5 rounded-full bg-slate-950/85 hover:bg-amber-400 hover:text-slate-950 text-white border border-white/25 flex items-center justify-center cursor-pointer"
                title={seat.muted ? 'Unmute Speaker' : 'Mute Speaker'}
              >
                {seat.muted ? <Mic className="w-2.5 h-2.5" /> : <MicOff className="w-2.5 h-2.5" />}
              </button>
            )}
            {occupied && !isSeatHost && onKickSeat && (
              <button
                type="button"
                onClick={() => onKickSeat(seat.seatIndex)}
                className="w-5 h-5 rounded-full bg-rose-600/90 hover:bg-rose-500 text-white border border-white/25 flex items-center justify-center cursor-pointer"
                title="Remove Speaker from Seat"
              >
                <UserMinus className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        )}

        {/* Circular Avatar Halo Shell */}
        <div className="relative">
          {isTalking && (
            <>
              <span className="iois-speaker-ring" />
              <span className="iois-speaker-ring iois-speaker-ring-delayed" />
            </>
          )}

          {/* Host Crown Frame Crest */}
          {occupied && (seat.seatIndex === 0 || seat.isHost) && (
            <span
              title="Room Host Spotlight"
              className="absolute -top-2.5 -left-1 z-10 w-6 h-6 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-slate-950 text-xs flex items-center justify-center border border-white shadow-lg"
            >
              👑
            </span>
          )}

          <div
            className={`iois-mic-avatar-shell relative ${shellDimClass} rounded-full flex items-center justify-center overflow-hidden ${
              occupied
                ? isSeatHost
                  ? 'ring-2 ring-amber-300/90 bg-slate-900'
                  : hero
                  ? 'ring-2 ring-cyan-300/80 bg-slate-900'
                  : 'bg-slate-900'
                : seat.locked
                ? 'bg-slate-950/55 border border-white/15'
                : 'bg-white/10 border border-dashed border-white/35'
            }`}
          >
            {occupied ? (
              <>
                <AvatarCharacter
                  preset={seat.avatarPreset}
                  photoUrl={seat.photoUrl}
                  name={seat.fullName}
                  size={avatarSize}
                />
                {isMe && (
                  <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-black text-white">
                    Leave
                  </span>
                )}
              </>
            ) : seat.locked ? (
              <Lock className="w-4 h-4 text-white/60" />
            ) : (
              <div className="flex flex-col items-center justify-center text-white/65">
                <Plus className="w-4 h-4" />
                <span className="text-[9px] font-black leading-none">{seat.seatIndex + 1}</span>
              </div>
            )}
          </div>

          {/* Crisp White-Bordered Circular Mic Status Pill (Bottom-Right) */}
          {occupied && (
            <span
              className={`absolute -bottom-0.5 -right-0.5 z-10 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-md transition ${
                seat.muted
                  ? 'bg-rose-500'
                  : isTalking
                  ? 'bg-cyan-400 scale-110 shadow-[0_0_10px_rgba(34,211,238,0.95)]'
                  : 'bg-cyan-500'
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

        {/* Full Participant Label Underneath (Never Clipped) */}
        <div className="mt-1.5 flex items-center justify-center gap-1 text-center w-full">
          {isTalking && (
            <span className="flex items-end gap-[1.5px] h-2.5 shrink-0" aria-hidden="true">
              <span className="iois-voice-wave-bar !h-2.5 !w-[2px]" />
              <span className="iois-voice-wave-bar iois-voice-wave-bar-2 !h-2.5 !w-[2px]" />
              <span className="iois-voice-wave-bar iois-voice-wave-bar-3 !h-2.5 !w-[2px]" />
            </span>
          )}
          <span
            className={`text-[11px] font-bold leading-tight break-words ${
              isTalking
                ? 'text-emerald-200 font-black'
                : occupied
                ? 'text-white play-keep-white'
                : 'text-white/60'
            }`}
          >
            {occupied
              ? isMe
                ? 'You'
                : seat.fullName
              : seat.locked
              ? 'Locked'
              : `Seat ${seat.seatIndex + 1}`}
          </span>
        </div>

        {/* Subtle Acoustic Bar when talking */}
        {isTalking && (
          <div className="mt-0.5 w-10 h-1 rounded-full bg-black/45 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-amber-300 transition-all duration-150"
              style={{ width: `${liveIntensity}%` }}
            />
          </div>
        )}
      </div>
    );
  };

  const heroLeft = room.seats[0];
  const heroRight = room.seats[1];
  const lowerSeats = room.seats.slice(2);
  const isAuctionVipLayout =
    ecoSnap.roomMode === 'auction' || ecoSnap.roomMode === 'dating' || ecoSnap.biddingActive;

  const floatingSpeaker = primarySpeaker || room.participants[0];

  return (
    <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-slate-950 keep-dark text-white shadow-2xl flex flex-col">
      {/* Main Scenic Voice Stage */}
      <div
        className={`relative p-3 sm:p-4 transition-all duration-300 ${
          hasDiscoPulse ? 'ring-2 ring-amber-300/75 shadow-[inset_0_0_40px_rgba(236,72,153,0.45)]' : ''
        }`}
      >
        <RoomThemeBackdrop theme={room.theme} />

        {/* Real-Time Stage Effect Broadcast Overlay */}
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

        <div className="relative z-10 space-y-3.5">
          {/* 1. CLEAN WEPLAY-STYLE TOP ROOM HEADER BAR */}
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            {/* Left Room Identity + Back Arrow */}
            <div className="flex items-start gap-2 min-w-0 flex-1">
              {onSwitchRooms && (
                <button
                  type="button"
                  onClick={onSwitchRooms}
                  aria-label="Back to All Voice Rooms"
                  className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 border border-white/15 flex items-center justify-center text-white shrink-0 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEcoDrawer('room_level')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 border border-white/15 hover:border-amber-300/50 cursor-pointer"
                  >
                    <span className="w-5 h-5 rounded-md bg-gradient-to-br from-sky-400 to-indigo-600 text-white text-[10px] font-black flex items-center justify-center shadow">
                      {ecoSnap.roomLevel}
                    </span>
                    <span className="text-sm sm:text-base font-black text-white play-keep-white leading-snug break-words text-left">
                      {room.name}
                    </span>
                  </button>

                  {onShareRoomLink && (
                    <button
                      type="button"
                      onClick={() => onShareRoomLink(room.roomId, room.name, room.inviteCode)}
                      className="w-8 h-8 rounded-full bg-sky-500/85 hover:bg-sky-400 text-white flex items-center justify-center shadow cursor-pointer shrink-0"
                      title="Invite Friends to This Room"
                    >
                      <Heart className="w-4 h-4 fill-white" />
                    </button>
                  )}
                </div>

                {/* Room Mode · ID · Quick Group Pill · Topic */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/85">
                  <span className="capitalize font-bold text-amber-200">{ecoSnap.roomMode}</span>
                  <span>·</span>
                  {room.inviteCode && (
                    <button
                      type="button"
                      onClick={() => onCopyInvite(room.inviteCode!)}
                      className="inline-flex items-center gap-1 font-mono text-white/90 hover:text-amber-300 cursor-pointer"
                    >
                      <span>ID:{room.inviteCode}</span>
                      <Link2 className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEcoDrawer('member_group')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/45 border border-white/15 hover:bg-black/65 text-[10.5px] font-bold text-white cursor-pointer"
                  >
                    <Users className="w-3 h-3 text-sky-300" />
                    <span>Group</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Top Audience Stack + Online Pill + Settings/Themes */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="hidden sm:flex items-center -space-x-1.5 mr-1">
                {room.participants.slice(0, 3).map((p) => (
                  <button
                    key={p.userId}
                    type="button"
                    onClick={() => onViewMemberProfile?.(p.userId)}
                    className="relative rounded-full ring-2 ring-slate-900 cursor-pointer hover:z-10"
                    title={p.fullName}
                  >
                    <AvatarCharacter
                      preset={p.avatarPreset}
                      photoUrl={p.photoUrl}
                      name={p.fullName}
                      size={28}
                    />
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black leading-tight">
                      Lv{p.level}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => openEcoDrawer('member_group')}
                className="px-2.5 py-1 rounded-full bg-black/50 border border-white/15 text-[11px] font-black text-emerald-300 tabular-nums cursor-pointer"
              >
                {room.participants.length} Live
              </button>

              <button
                type="button"
                onClick={() => setShowMediaDock((v) => !v)}
                aria-label="Music and YouTube Sync"
                className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer transition ${
                  room.mediaState?.playing
                    ? 'bg-emerald-500/30 border-emerald-300 text-emerald-200 animate-pulse'
                    : showMediaDock
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                }`}
                title="Music & YouTube Watch Sync"
              >
                <Music2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowThemesBar((v) => !v)}
                aria-label="Room Themes and Settings"
                className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer transition ${
                  showThemesBar
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                }`}
                title="Stage Themes & Room Topic"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Room Topic Line (Compact, Clean, Editable by Host) */}
          {editingTopic && isHost ? (
            <form onSubmit={handleSaveTopic} className="flex items-center gap-1.5 max-w-md">
              <input
                type="text"
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                maxLength={80}
                placeholder="Room topic..."
                className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-amber-400/50 text-xs text-white"
              />
              <button type="submit" className="p-1.5 rounded-lg bg-emerald-500 text-slate-950 cursor-pointer">
                <Check className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setEditingTopic(false)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : room.topic ? (
            <div className="flex items-center gap-1.5 text-[11px] text-white/80">
              <span className="leading-snug break-words">{room.topic}</span>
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
          ) : null}

          {/* Collapsible Theme Switcher Drawer */}
          {showThemesBar && (
            <div className="p-2.5 rounded-2xl bg-black/55 border border-white/15 backdrop-blur-md space-y-2">
              <div className="flex items-center justify-between text-[11px] font-black text-amber-200">
                <span className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" />
                  <span>Select Voice Stage Theme</span>
                </span>
                <span className="text-emerald-300 tabular-nums">
                  {room.seats.filter((s) => Boolean(s.userId)).length}/8 Mic Occupied
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {themeOptions.map((t) => {
                  const Icon = t.icon;
                  const active = room.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChangeTheme(t.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition ${
                        active
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Synchronized Music & YouTube Watch Together Dock */}
          {(showMediaDock || room.theme === 'cinema_watch') && (
            <div className="rounded-2xl bg-black/65 border border-white/20 p-3 space-y-2.5 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMediaDockTab('music')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition ${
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
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition ${
                      mediaDockTab === 'youtube'
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Youtube className="w-3.5 h-3.5" />
                    <span>Watch Video Together</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {room.mediaState?.updatedBy && (
                    <span className="text-[10.5px] font-bold text-amber-300 leading-snug break-words">
                      ⚡ Synced by {room.mediaState.updatedBy}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowMediaDock(false)}
                    className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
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
                            onSyncMedia?.({
                              mode: 'music',
                              trackId: trk.id,
                              title: trk.title,
                              playing: !isThisTrackPlaying,
                              positionSec: 0,
                            });
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition ${
                            isThisTrackPlaying
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow'
                              : 'bg-white/10 border-white/15 hover:bg-white/15 text-white'
                          }`}
                        >
                          <span className="text-[11px] font-black leading-snug break-words">{trk.title}</span>
                          <span className="px-2 py-0.5 rounded-md bg-black/50 text-[10px] font-black shrink-0 flex items-center gap-1">
                            {isThisTrackPlaying ? (
                              <Pause className="w-3 h-3 text-emerald-300" />
                            ) : (
                              <Play className="w-3 h-3 text-amber-300" />
                            )}
                            <span>{isThisTrackPlaying ? 'Pause' : 'Play'}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {onChangeMusicVolume && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px] text-slate-300">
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
                    <div className="py-3 text-center space-y-1.5">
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
                    <span className="text-[10px] font-black text-amber-300 uppercase mr-1">
                      Quick Playlist:
                    </span>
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

          {/* 2. HERO DUAL HOST SPOTLIGHT + FLOATING LIVE SPEAKER PILL */}
          <div className="relative pt-2 pb-1">
            {/* Hidden telemetry hooks preserved cleanly */}
            <div
              data-active-speaker={primarySpeaker?.userId || ''}
              data-speaker-count={activeSpeakers.length}
              className="sr-only"
            />

            {floatingSpeaker && (
              <button
                type="button"
                onClick={() => onViewMemberProfile?.(floatingSpeaker.userId)}
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 border border-white/15 hover:border-emerald-300/60 absolute right-0 top-1 z-20 cursor-pointer"
              >
                <AvatarCharacter
                  preset={floatingSpeaker.avatarPreset}
                  photoUrl={floatingSpeaker.photoUrl}
                  name={floatingSpeaker.fullName}
                  size={22}
                  className={primarySpeaker ? 'ring-2 ring-emerald-300' : ''}
                />
                <span className="text-[10.5px] font-bold text-white play-keep-white">
                  {floatingSpeaker.fullName}
                </span>
                {primarySpeaker && (
                  <span className="flex items-end gap-[1.5px] h-2.5" aria-hidden="true">
                    <span className="iois-voice-wave-bar !h-2.5 !w-[2px]" />
                    <span className="iois-voice-wave-bar iois-voice-wave-bar-2 !h-2.5 !w-[2px]" />
                  </span>
                )}
              </button>
            )}

            <div className="flex items-start justify-center gap-2 sm:gap-5">
              {heroLeft && renderCircularMicPod(heroLeft, true)}
              <div className="pt-6">
                <AcousticBridgeWave
                  active={Boolean(
                    (heroLeft?.speaking && !heroLeft.muted) ||
                      (heroRight?.speaking && !heroRight.muted)
                  )}
                />
              </div>
              {heroRight && renderCircularMicPod(heroRight, true)}
            </div>
          </div>

          {/* 3. AUCTION / RELATIONSHIP VIP 3-SEAT POD OR CLEAN PAIRED MIC SEATS (2..7) */}
          {isAuctionVipLayout ? (
            <div className="space-y-4">
              {/* Relationship / Intimacy Bar */}
              <button
                type="button"
                onClick={() => openEcoDrawer('bidding')}
                className="w-full max-w-md mx-auto block space-y-1 cursor-pointer text-center"
              >
                <div className="text-[11px] font-bold text-white/90">
                  Only BFF can have more intimate relationships · Pool{' '}
                  <span className="text-amber-300 font-black tabular-nums">
                    {ecoSnap.biddingPool.toLocaleString()}
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-black/50 border border-amber-300/35 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-amber-400 to-cyan-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(12, Math.round((ecoSnap.biddingPool / 100000) * 100))
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-black text-amber-200 tabular-nums px-1">
                  <span>6,000</span>
                  <span>40,000</span>
                  <span>💎 100,000</span>
                </div>
              </button>

              {/* Framed VIP 3-Seat Pod */}
              <div className="relative max-w-lg mx-auto pt-4 pb-3 px-4 rounded-[28px] iois-vip-stage-frame">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 text-[10.5px] font-black shadow-lg flex items-center gap-1 border border-white">
                  <span>👑</span>
                  <span>VIP</span>
                </div>
                <div className="flex items-start justify-around gap-3">
                  {lowerSeats.slice(0, 3).map((s) => renderCircularMicPod(s, false))}
                </div>
              </div>

              {/* Remaining Lower Seats */}
              {lowerSeats.slice(3).length > 0 && (
                <div className="flex items-start justify-center gap-4 sm:gap-8">
                  {lowerSeats.slice(3).map((s) => renderCircularMicPod(s, false))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-4 gap-x-3 pt-1 max-w-3xl mx-auto">
              {[0, 2, 4].map((offset) => {
                const pairA = lowerSeats[offset];
                const pairB = lowerSeats[offset + 1];
                if (!pairA && !pairB) return null;
                const pairLive = Boolean(
                  (pairA?.speaking && !pairA.muted) || (pairB?.speaking && !pairB.muted)
                );
                return (
                  <div
                    key={offset}
                    className="flex items-start justify-center gap-1.5 sm:gap-2"
                  >
                    {pairA && renderCircularMicPod(pairA, false)}
                    {pairA && pairB && (
                      <div className="pt-5">
                        <AcousticBridgeWave active={pairLive} compact />
                      </div>
                    )}
                    {pairB && renderCircularMicPod(pairB, false)}
                  </div>
                );
              })}
            </div>
          )}

          {/* Active PK & Bidding Stage Banners (Managed cleanly by RoomEcosystemControls) */}
          <RoomEcosystemControls
            room={room}
            currentUserId={currentUserId}
            playerStats={playerStats || null}
            onStatsUpdated={onStatsUpdated}
            onOpenGiftDrawer={onOpenGiftDrawer}
            onSendEffect={onSendEffect}
            hideStrip
            drawerTrigger={ecoTrigger}
            onEcoSnapshot={setEcoSnap}
          />
        </div>
      </div>

      {/* 4. SLEEK LIVE CHAT STREAM + FLOATING RIGHT RED PACKET CARD */}
      <div className="relative bg-slate-950/95 border-t border-white/10 px-3 pt-2.5 pb-2">
        {/* Floating Red Packet Widget on Right Edge (WePlay-Style) */}
        <button
          type="button"
          onClick={() => openEcoDrawer('red_packet')}
          className={`absolute right-3 top-2.5 z-20 flex flex-col items-center justify-center px-2 py-1.5 rounded-xl border shadow-xl cursor-pointer transition ${
            ecoSnap.redPacketCount > 0
              ? 'bg-gradient-to-b from-rose-600 to-red-700 border-amber-300 text-white animate-bounce'
              : 'bg-slate-900/90 border-white/15 text-amber-300 hover:bg-slate-800'
          }`}
          title="Open Red Packets"
        >
          <span className="text-lg leading-none">🧧</span>
          <span className="text-[9.5px] font-black mt-0.5 tabular-nums">
            {ecoSnap.redPacketCount > 0 ? `${ecoSnap.redPacketCount} Grab` : 'Packet'}
          </span>
        </button>

        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-16">
          {room.messages.map((m) => (
            <div
              key={m.id}
              className={`inline-flex flex-wrap items-baseline gap-1.5 text-xs px-2.5 py-1.5 rounded-2xl max-w-full ${
                m.type === 'gift'
                  ? 'bg-gradient-to-r from-amber-500/25 to-pink-500/25 border border-amber-400/40 text-amber-200 font-bold'
                  : m.type === 'system'
                  ? 'bg-slate-900/90 border border-white/10 text-amber-200 font-semibold'
                  : 'bg-slate-900/80 text-slate-100'
              }`}
            >
              {m.type === 'system' ? (
                <span className="font-black text-amber-300">🔔 system:</span>
              ) : (
                <span className="inline-flex items-center gap-1 font-black text-amber-300">
                  <span className="px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-400/35 text-[9.5px] text-amber-200 tabular-nums">
                    Lv.{m.level}
                  </span>
                  <span className="leading-snug break-words">{m.fullName}:</span>
                </span>
              )}
              <span className="leading-snug break-words">{m.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 5. EXPANDABLE GIFT DRAWER OR 4-SQUARE GAMES & FX DRAWER */}
      {showGiftTray && (
        <div className="bg-slate-900/95 border-t border-amber-400/30 p-3 grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(Object.entries(giftsCatalog) as Array<[string, PartyGiftMeta]>).map(([gid, g]) => (
            <button
              key={gid}
              type="button"
              onClick={() => onSendGift(gid, room.hostUserId)}
              className="p-2.5 rounded-2xl bg-white/10 hover:bg-amber-400/25 border border-white/15 text-center cursor-pointer transition active:scale-95 flex flex-col items-center gap-1"
            >
              <div className="text-xl">{g.icon}</div>
              <div className="text-[11px] font-black text-white play-keep-white leading-snug break-words">
                {g.label}
              </div>
              <div className="text-[10px] text-amber-300 font-bold tabular-nums flex items-center gap-1">
                <IoisCoin3D variant="gold" size={14} />
                <span>{g.costCoins} Gold</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {showGamesFxDrawer && (
        <div className="bg-slate-900/95 border-t border-white/15 p-3.5 space-y-3.5">
          {/* Quick Mini-Games Grid (Screenshot 2 Style) */}
          {onSelectGameInRoom && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-black text-amber-300">
                <span className="flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Voice Room Games &amp; Party Activities</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowGamesFxDrawer(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {VOICE_ROOM_QUICK_GAMES.map((g) => {
                  const isCurrent = room.gameState.activeGame === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onSelectGameInRoom(g.id);
                        setShowGamesFxDrawer(false);
                      }}
                      className={`p-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition ${
                        isCurrent
                          ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                          : 'bg-white/5 text-white border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <GameCardArtwork gameId={g.id} className="!w-11 !h-11" />
                      <span className="text-[10.5px] font-bold leading-tight break-words">
                        {g.label}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => openEcoDrawer('bingo')}
                  className="p-2 rounded-2xl border bg-white/5 text-white border-white/10 hover:bg-white/15 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition"
                >
                  <span className="text-xl leading-none">🎰</span>
                  <span className="text-[10.5px] font-bold leading-tight break-words">Bingo</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEcoDrawer('lottery')}
                  className="p-2 rounded-2xl border bg-white/5 text-white border-white/10 hover:bg-white/15 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition"
                >
                  <span className="text-xl leading-none">🍀</span>
                  <span className="text-[10.5px] font-bold leading-tight break-words">Lottery</span>
                </button>
              </div>
            </div>
          )}

          {/* Live Stage FX Bar */}
          {onSendEffect && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
              <span className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Live Room FX Broadcast</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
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
                    className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-amber-400/30 border border-white/15 text-xs font-black text-white cursor-pointer transition active:scale-90 flex items-center gap-1"
                  >
                    <span>{fx.emoji}</span>
                    <span className="text-[10.5px]">{fx.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Audience Online Strip */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-[10.5px] font-black text-slate-300 mb-1.5">
              <span className="flex items-center gap-1">
                <Headphones className="w-3.5 h-3.5 text-emerald-300" />
                <span>Audience Online ({room.participants.length})</span>
              </span>
              <span className="text-amber-300">Tap member for Card</span>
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
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border shrink-0 cursor-pointer transition ${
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
                    <span className="text-[11px] font-bold text-white play-keep-white">
                      {p.userId.toUpperCase() === normalizedUid ? 'You' : p.fullName}
                    </span>
                    <span className="text-[9.5px] font-black text-amber-300 tabular-nums">
                      Lv.{p.level}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 6. UNIFIED CLEAN WEPLAY-STYLE BOTTOM CONTROL BAR */}
      <div className="bg-slate-950 border-t border-white/15 px-3 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2">
        {/* Audio Speaker Toggle */}
        {onToggleSpeaker && (
          <button
            type="button"
            onClick={onToggleSpeaker}
            className={`w-10 h-10 rounded-full flex items-center justify-center border shrink-0 cursor-pointer transition ${
              speakerEnabled
                ? 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                : 'bg-rose-500/20 border-rose-400/40 text-rose-300'
            }`}
            title={
              connectedAudioPeers > 0
                ? `${connectedAudioPeers} Peers Connected`
                : speakerEnabled
                ? 'Mute Incoming Room Audio'
                : 'Turn On Room Audio'
            }
          >
            {speakerEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        )}

        {/* Join Mic / Live Mic Control */}
        {mySeat ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleMicMute}
              className={`h-10 px-3 rounded-full text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                micMuted
                  ? 'bg-rose-500 text-white'
                  : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{micMuted ? 'Muted' : micActive ? 'Live' : 'Mic On'}</span>
              {!micMuted && micActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-ping" />
              )}
            </button>
            <button
              type="button"
              onClick={onLeaveSeat}
              className="h-10 px-2.5 rounded-full bg-white/10 hover:bg-rose-500/30 border border-white/15 text-[11px] font-bold text-white cursor-pointer"
              title="Step Down From Mic"
            >
              Leave
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                const free = room.seats.find((s) => !s.userId && !s.locked);
                if (free) onTakeSeat(free.seatIndex);
              }}
              className="h-10 px-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Join Mic</span>
            </button>
            {onRaiseHand && (
              <button
                type="button"
                onClick={onRaiseHand}
                className="w-10 h-10 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200 flex items-center justify-center cursor-pointer hover:bg-amber-400/30"
                title="Raise Hand"
              >
                <Hand className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Chat Input Pill */}
        <form onSubmit={handleSend} className="flex-1 min-w-[140px] flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-full pl-3.5 pr-1.5 py-1">
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Type..."
            className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder:text-slate-400 outline-none"
          />
          <button
            type="submit"
            aria-label="Send Message"
            className="w-8 h-8 rounded-full bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Right Icon Buttons: Gift, Room Tools (+), 4-Square Games Grid */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowGiftTray((v) => !v);
              setShowGamesFxDrawer(false);
            }}
            aria-label="Send Gifts"
            className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition ${
              showGiftTray
                ? 'ring-2 ring-amber-300 btn-3d-rainbow text-black'
                : 'btn-3d-rainbow text-black'
            }`}
            title="Open Gift Box"
          >
            <Gift className="w-4 h-4 text-black" />
          </button>

          <button
            type="button"
            onClick={() => openEcoDrawer('toolbox')}
            aria-label="Room Features and PK"
            className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer transition ${
              ecoSnap.pkActive
                ? 'bg-rose-500 border-rose-300 text-white animate-pulse'
                : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
            }`}
            title="Room Ecosystem (PK, Songs, Events, Auction, Red Packets)"
          >
            {ecoSnap.pkActive ? <Swords className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowGamesFxDrawer((v) => !v);
              setShowGiftTray(false);
            }}
            aria-label="Games and Stage Effects"
            className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer transition ${
              showGamesFxDrawer
                ? 'bg-amber-400 border-amber-300 text-slate-950'
                : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
            }`}
            title="Games, Live FX & Audience"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
