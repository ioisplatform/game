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
import { LiveAvatarFrame } from './LiveAvatarFrame';
import { VoiceRoomGiftFxHandle, VoiceRoomGiftFxLayer } from './VoiceRoomGiftFxLayer';
import {
  AvatarFrameThemeId,
  classifyGiftTier,
  FRAME_BY_ID,
  getDefaultSeatFrame,
  GIFT_TIER_META,
  VOICE_ROOM_FRAMES_CATALOG,
} from '../../data/voiceRoomFramesCatalog';
import { isSoundEnabled, setSoundEnabled, soundFx } from '../../utils/soundFx';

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
  const giftFxRef = useRef<VoiceRoomGiftFxHandle | null>(null);
  const giftSendBtnRef = useRef<HTMLButtonElement | null>(null);

  // WePlay-style Live Frames, Gift Combo & Effects State
  const [drawerTab, setDrawerTab] = useState<'gifts' | 'frames'>('gifts');
  const [selectedReceiverSeatIdx, setSelectedReceiverSeatIdx] = useState<number>(0);
  const [selectedGiftId, setSelectedGiftId] = useState<string>(() => Object.keys(giftsCatalog)[0] || '');
  const [seatFrames, setSeatFrames] = useState<Record<number, AvatarFrameThemeId | null>>(() => {
    try {
      const saved = window.localStorage.getItem(`iois_room_frames_${room.roomId}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });
  const [seatCharmBonus, setSeatCharmBonus] = useState<Record<number, number>>({});
  const [seatImpactSeq, setSeatImpactSeq] = useState<Record<number, number>>({});
  const [roomCharmPct, setRoomCharmPct] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(`iois_room_charm_${room.roomId}`));
      if (!Number.isNaN(saved) && saved >= 0 && saved <= 100) return saved;
    } catch {}
    return 35;
  });
  const [comboCount, setComboCount] = useState<number>(0);
  const [soundMuted, setSoundMuted] = useState<boolean>(() => !isSoundEnabled());
  const [liteFxMode, setLiteFxMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('iois_voice_lite_fx') === '1';
    } catch {
      return false;
    }
  });
  const [previewFrameId, setPreviewFrameId] = useState<AvatarFrameThemeId | null>(null);
  const [tickerText, setTickerText] = useState<string>('Tap any seat to pick receiver & send live gifts!');
  const comboTimerRef = useRef<number | null>(null);
  const lastGiftMsgIdRef = useRef<string | null>(null);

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

  // Keep selectedGiftId valid if giftsCatalog updates
  useEffect(() => {
    const keys = Object.keys(giftsCatalog);
    if (keys.length > 0 && !giftsCatalog[selectedGiftId]) {
      setSelectedGiftId(keys[0]);
    }
  }, [giftsCatalog, selectedGiftId]);

  // Keep selected receiver pointing at an occupied seat if available
  useEffect(() => {
    const chosen = room.seats.find((s) => s.seatIndex === selectedReceiverSeatIdx);
    if (!chosen?.userId) {
      const firstOccupied = room.seats.find((s) => Boolean(s.userId));
      if (firstOccupied) setSelectedReceiverSeatIdx(firstOccupied.seatIndex);
    }
  }, [room.seats, selectedReceiverSeatIdx]);

  // Cleanup combo timer
  useEffect(() => {
    return () => {
      if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
    };
  }, []);

  // Watch incoming real-time gift messages from other room members to trigger FX
  useEffect(() => {
    const giftMsgs = room.messages.filter((m) => m.type === 'gift');
    const latest = giftMsgs[giftMsgs.length - 1];
    if (!latest) return;
    if (lastGiftMsgIdRef.current === null) {
      lastGiftMsgIdRef.current = latest.id;
      return;
    }
    if (latest.id !== lastGiftMsgIdRef.current) {
      lastGiftMsgIdRef.current = latest.id;
      if (latest.userId?.toUpperCase() !== normalizedUid) {
        const hostEl = document.querySelector(`[data-seat-index="0"]`);
        setTickerText(`${latest.fullName}: ${latest.text}`);
        giftFxRef.current?.triggerGiftFlight({
          fromRect: null,
          toRect: hostEl ? hostEl.getBoundingClientRect() : null,
          emoji: '🎁',
          giftName: latest.text.slice(0, 28),
          tier: 'mid',
          combo: 1,
          senderName: latest.fullName,
          receiverName: 'Stage',
          liteMode: liteFxMode,
        });
      }
    }
  }, [room.messages, normalizedUid, liteFxMode]);

  const getSeatFrameId = (seat: PartyRoomDetailClient['seats'][number]): AvatarFrameThemeId | null => {
    if (Object.prototype.hasOwnProperty.call(seatFrames, seat.seatIndex)) {
      return seatFrames[seat.seatIndex];
    }
    const isSeatHost = seat.userId?.toUpperCase() === room.hostUserId.toUpperCase();
    return getDefaultSeatFrame(seat.seatIndex, isSeatHost);
  };

  const handleEquipFrame = (seatIndex: number, frameId: AvatarFrameThemeId | null) => {
    setSeatFrames((prev) => {
      const next = { ...prev, [seatIndex]: frameId };
      try {
        window.localStorage.setItem(`iois_room_frames_${room.roomId}`, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (!soundMuted) {
      soundFx.tone(frameId ? 680 : 420, 0.12, 'triangle');
    }
    const target = room.seats.find((s) => s.seatIndex === seatIndex);
    const label = frameId ? FRAME_BY_ID[frameId].name : 'Classic Ring';
    setTickerText(`✨ ${target?.fullName || `Seat ${seatIndex + 1}`} equipped ${label} frame!`);
  };

  const handleToggleSound = () => {
    const nextMuted = !soundMuted;
    setSoundMuted(nextMuted);
    setSoundEnabled(!nextMuted);
  };

  const handleToggleLiteFx = () => {
    setLiteFxMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('iois_voice_lite_fx', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const triggerLiveGiftSend = (giftId: string, overrideSeatIdx?: number) => {
    const meta = giftsCatalog[giftId];
    if (!meta) return;
    const seatIdx = overrideSeatIdx ?? selectedReceiverSeatIdx;
    const receiverSeat =
      room.seats.find((s) => s.seatIndex === seatIdx && Boolean(s.userId)) ||
      room.seats.find((s) => Boolean(s.userId)) ||
      room.seats[0];
    const targetUserId = receiverSeat?.userId || room.hostUserId;
    const receiverName =
      targetUserId.toUpperCase() === normalizedUid ? 'You' : receiverSeat?.fullName || 'Host';

    // Real backend gift send event
    onSendGift(giftId, targetUserId);

    // Update live combo multiplier with 2.6s decay timer
    const nextCombo = comboCount + 1;
    setComboCount(nextCombo);
    if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
    comboTimerRef.current = window.setTimeout(() => setComboCount(0), 2600);

    const tier = classifyGiftTier(meta.costCoins);
    const senderSeatIdx = mySeat?.seatIndex;
    const fromEl =
      senderSeatIdx !== undefined
        ? document.querySelector(`[data-seat-index="${senderSeatIdx}"]`)
        : giftSendBtnRef.current;
    const toEl = receiverSeat
      ? document.querySelector(`[data-seat-index="${receiverSeat.seatIndex}"]`)
      : null;

    const myName = mySeat?.fullName || playerStats?.fullName || 'You';
    setTickerText(`${myName} → ${receiverName}: ${meta.icon} ${meta.label} (x${nextCombo})`);

    const activeFrameId = receiverSeat ? getSeatFrameId(receiverSeat) : null;
    giftFxRef.current?.triggerGiftFlight({
      fromRect: fromEl ? fromEl.getBoundingClientRect() : null,
      toRect: toEl ? toEl.getBoundingClientRect() : null,
      emoji: meta.icon,
      giftName: meta.label,
      tier,
      combo: nextCombo,
      senderName: myName,
      receiverName,
      palette: activeFrameId ? FRAME_BY_ID[activeFrameId].particleColors : undefined,
      liteMode: liteFxMode,
      onArrive: () => {
        if (receiverSeat) {
          setSeatImpactSeq((prev) => ({
            ...prev,
            [receiverSeat.seatIndex]: (prev[receiverSeat.seatIndex] || 0) + 1,
          }));
          setSeatCharmBonus((prev) => ({
            ...prev,
            [receiverSeat.seatIndex]: (prev[receiverSeat.seatIndex] || 0) + meta.costCoins,
          }));
        }
        setRoomCharmPct((prev) => {
          const nextPct = Math.min(100, +(prev + Math.max(3, meta.costCoins / 35)).toFixed(1));
          try {
            window.localStorage.setItem(`iois_room_charm_${room.roomId}`, String(nextPct));
          } catch {}
          return nextPct;
        });
      },
    });
  };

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
    const isReceiverSelected = occupied && seat.seatIndex === selectedReceiverSeatIdx;
    const equippedFrameId = occupied ? getSeatFrameId(seat) : null;
    const seatBonusCharm = seatCharmBonus[seat.seatIndex] || 0;
    const seatImpact = seatImpactSeq[seat.seatIndex] || 0;

    return (
      <div
        key={seat.seatIndex}
        data-seat-index={seat.seatIndex}
        data-seat-user={seat.userId || ''}
        data-speaking={isTalking ? 'true' : 'false'}
        onClick={() => {
          if (!occupied && !seat.locked) {
            onTakeSeat(seat.seatIndex);
          } else if (occupied) {
            setSelectedReceiverSeatIdx(seat.seatIndex);
          }
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!occupied && !seat.locked) onTakeSeat(seat.seatIndex);
            else if (occupied) setSelectedReceiverSeatIdx(seat.seatIndex);
          }
        }}
        className={`iois-seat-card relative group flex flex-col items-center cursor-pointer select-none rounded-2xl px-1.5 py-1 transition-all ${
          hero ? 'min-w-[92px] max-w-[126px]' : 'min-w-[70px] max-w-[96px]'
        } ${isReceiverSelected ? 'bg-cyan-500/10 ring-1 ring-cyan-300/45' : ''} ${seatStateClass}`}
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

        {/* Circular Avatar Halo Shell with Live Animated Frame Engine */}
        <div className="relative flex items-center justify-center">
          {occupied ? (
            <LiveAvatarFrame
              frameId={equippedFrameId}
              size={avatarSize}
              isTalking={isTalking}
              isSelected={isReceiverSelected}
              impactSeq={seatImpact}
              liteMode={liteFxMode}
              showCrest={!isSeatHost}
            >
              <AvatarCharacter
                preset={seat.avatarPreset}
                photoUrl={seat.photoUrl}
                name={seat.fullName}
                size={avatarSize}
              />
              {isMe && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onLeaveSeat();
                  }}
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-black text-white cursor-pointer"
                >
                  Leave
                </button>
              )}
            </LiveAvatarFrame>
          ) : (
            <div
              className={`iois-mic-avatar-shell relative ${shellDimClass} rounded-full flex items-center justify-center overflow-hidden ${
                seat.locked
                  ? 'bg-slate-950/55 border border-white/15'
                  : 'bg-white/10 border border-dashed border-white/35 hover:border-amber-300/70'
              }`}
            >
              {seat.locked ? (
                <Lock className="w-4 h-4 text-white/60" />
              ) : (
                <div className="flex flex-col items-center justify-center text-white/65">
                  <Plus className="w-4 h-4" />
                  <span className="text-[9px] font-black leading-none">{seat.seatIndex + 1}</span>
                </div>
              )}
            </div>
          )}

          {/* Host Crown Frame Crest */}
          {occupied && (seat.seatIndex === 0 || isSeatHost) && (
            <span
              title="Room Host Spotlight"
              className="absolute -top-2 -left-1 z-20 w-6 h-6 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-slate-950 text-xs flex items-center justify-center border border-white shadow-lg"
            >
              👑
            </span>
          )}

          {/* Crisp White-Bordered Circular Mic Status Pill (Bottom-Right) */}
          {occupied && (
            <span
              className={`absolute -bottom-0.5 -right-0.5 z-20 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-md transition ${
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

        {/* Tiny Charm Counter Tag when gifted */}
        {occupied && seatBonusCharm > 0 && (
          <span className="mt-0.5 px-1.5 py-0.2 rounded-full bg-amber-500/25 border border-amber-300/40 text-[9px] font-black text-amber-200 tabular-nums">
            ✨ {seatBonusCharm.toLocaleString()}
          </span>
        )}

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
                onClick={handleToggleSound}
                aria-label="Toggle Sound FX"
                className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer transition ${
                  soundMuted
                    ? 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                    : 'bg-black/45 border-white/15 text-emerald-300 hover:bg-black/65'
                }`}
                title={soundMuted ? 'Unmute Gift Chimes' : 'Mute Gift Chimes'}
              >
                {soundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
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

          {/* Live Gift Ticker Banner + Room Charm Progress Strip */}
          <div className="rounded-2xl bg-gradient-to-r from-pink-500/20 via-purple-950/60 to-amber-500/20 border border-white/15 px-3 py-2 backdrop-blur-md space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-amber-100 leading-snug break-words flex-1 min-w-0">
                {tickerText}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {comboCount > 1 && (
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-500 to-amber-400 text-slate-950 text-[10px] font-black shadow">
                    Combo x{comboCount}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleToggleLiteFx}
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-black border cursor-pointer transition ${
                    liteFxMode
                      ? 'bg-cyan-500/25 border-cyan-300/60 text-cyan-100'
                      : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/20'
                  }`}
                  title="Low-end Android performance mode"
                >
                  {liteFxMode ? '⚡ Lite FX' : '✨ Full FX'}
                </button>
                <span className="px-2 py-0.5 rounded-full bg-black/45 border border-amber-300/35 text-[10px] font-black text-amber-200 tabular-nums">
                  {Math.round(roomCharmPct)}% Charm
                </span>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-pink-400 to-amber-300 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(4, roomCharmPct))}%` }}
              />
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

          {/* Selected Seat Quick Action Bar (Gift / Frame / Profile / Leave) */}
          {(() => {
            const selSeat = room.seats.find((s) => s.seatIndex === selectedReceiverSeatIdx && Boolean(s.userId));
            if (!selSeat) return null;
            const isSelMe = selSeat.userId?.toUpperCase() === normalizedUid;
            const selFrame = getSeatFrameId(selSeat);
            return (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-2xl bg-black/45 border border-cyan-300/30 backdrop-blur-md text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.9)] shrink-0" />
                  <span className="font-black text-cyan-100 truncate">
                    Selected: {isSelMe ? 'You' : selSeat.fullName}
                  </span>
                  <span className="text-[10px] text-amber-200/90 font-bold hidden sm:inline">
                    · {selFrame ? FRAME_BY_ID[selFrame].name : 'Classic Ring'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('frames');
                      setShowGiftTray(true);
                      setShowGamesFxDrawer(false);
                    }}
                    className="px-2.5 py-1 rounded-full bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/50 text-amber-200 font-black cursor-pointer"
                  >
                    ✨ Frame
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('gifts');
                      setShowGiftTray(true);
                      setShowGamesFxDrawer(false);
                    }}
                    className="px-2.5 py-1 rounded-full bg-gradient-to-r from-pink-500 to-amber-500 text-white font-black cursor-pointer shadow"
                  >
                    🎁 Gift
                  </button>
                  {onViewMemberProfile && selSeat.userId && (
                    <button
                      type="button"
                      onClick={() => onViewMemberProfile(selSeat.userId!)}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold cursor-pointer"
                    >
                      Profile
                    </button>
                  )}
                  {isSelMe && (
                    <button
                      type="button"
                      onClick={onLeaveSeat}
                      className="px-2.5 py-1 rounded-full bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/45 text-rose-100 font-bold cursor-pointer"
                    >
                      Leave
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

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

      {/* 5. EXPANDABLE LIVE GIFTS & ANIMATED AVATAR FRAMES STUDIO DRAWER */}
      {showGiftTray && (
        <div className="bg-slate-900/98 border-t border-amber-400/35 p-3 space-y-3 backdrop-blur-xl">
          {/* Drawer Tabs + Coin Balance + Close */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDrawerTab('gifts')}
                className={`px-3 py-1.5 rounded-full text-xs font-black cursor-pointer transition ${
                  drawerTab === 'gifts'
                    ? 'bg-gradient-to-r from-pink-500 to-amber-500 text-white shadow'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                🎁 Gifts
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('frames')}
                className={`px-3 py-1.5 rounded-full text-xs font-black cursor-pointer transition ${
                  drawerTab === 'frames'
                    ? 'bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950 shadow'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                ✨ Avatar Frames (6)
              </button>
            </div>
            <div className="flex items-center gap-2">
              {playerStats && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 border border-amber-400/35 text-[11px] font-black text-amber-200 tabular-nums">
                  <IoisCoin3D variant="gold" size={14} />
                  <span>{(playerStats.coins || 0).toLocaleString()}</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowGiftTray(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                aria-label="Close Gift Drawer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Target Receiver Seat Selector Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              Target:
            </span>
            {room.seats
              .filter((s) => Boolean(s.userId))
              .map((s) => {
                const active = s.seatIndex === selectedReceiverSeatIdx;
                return (
                  <button
                    key={s.seatIndex}
                    type="button"
                    onClick={() => setSelectedReceiverSeatIdx(s.seatIndex)}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-black shrink-0 cursor-pointer transition border ${
                      active
                        ? 'bg-cyan-400/25 border-cyan-300 text-cyan-100 shadow'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    {s.seatIndex === 0 ? '👑 ' : ''}
                    {s.userId?.toUpperCase() === normalizedUid ? 'You' : s.fullName}
                  </button>
                );
              })}
          </div>

          {drawerTab === 'gifts' ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-0.5">
                {(Object.entries(giftsCatalog) as Array<[string, PartyGiftMeta]>).map(([gid, g]) => {
                  const tier = classifyGiftTier(g.costCoins);
                  const tierMeta = GIFT_TIER_META[tier];
                  const active = selectedGiftId === gid;
                  return (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => setSelectedGiftId(gid)}
                      className={`relative p-2.5 rounded-2xl border text-center cursor-pointer transition active:scale-95 flex flex-col items-center gap-1 ${
                        active
                          ? 'bg-gradient-to-b from-pink-500/30 to-amber-500/20 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                          : 'bg-white/8 hover:bg-white/15 border-white/12'
                      }`}
                    >
                      <span
                        className={`px-1.5 py-0.2 rounded-full border text-[8.5px] font-black uppercase tracking-wider ${tierMeta.badgeClass}`}
                      >
                        {tierMeta.label}
                      </span>
                      <div className="text-2xl leading-none py-0.5">{g.icon}</div>
                      <div className="text-[11px] font-black text-white play-keep-white leading-snug break-words">
                        {g.label}
                      </div>
                      <div className="text-[10px] text-amber-300 font-bold tabular-nums flex items-center gap-1">
                        <IoisCoin3D variant="gold" size={13} />
                        <span>{g.costCoins}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  ref={giftSendBtnRef}
                  type="button"
                  onClick={() => selectedGiftId && triggerLiveGiftSend(selectedGiftId)}
                  className="flex-1 h-10 rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:brightness-110 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-[0_8px_22px_rgba(255,46,147,0.45)] active:scale-95 transition"
                >
                  <span>
                    {giftsCatalog[selectedGiftId]
                      ? `Send ${giftsCatalog[selectedGiftId].icon} ${giftsCatalog[selectedGiftId].label} (${giftsCatalog[selectedGiftId].costCoins} Gold)`
                      : 'Send Gift'}
                  </span>
                </button>
                {comboCount > 0 && (
                  <span className="px-3 h-10 rounded-full bg-pink-500/25 border border-pink-400/60 text-pink-100 text-xs font-black flex items-center justify-center tabular-nums">
                    x{comboCount}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {VOICE_ROOM_FRAMES_CATALOG.map((fr) => {
                  const selSeat = room.seats.find((s) => s.seatIndex === selectedReceiverSeatIdx);
                  const equipped = selSeat ? getSeatFrameId(selSeat) === fr.id : false;
                  return (
                    <div
                      key={fr.id}
                      className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 text-center transition ${
                        equipped
                          ? 'bg-amber-400/18 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                          : 'bg-white/6 border-white/12 hover:bg-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewFrameId(fr.id)}
                        className="cursor-pointer"
                        title={`Preview ${fr.name}`}
                      >
                        <LiveAvatarFrame frameId={fr.id} size={38} liteMode={liteFxMode}>
                          <span className="text-base leading-none">{fr.icon}</span>
                        </LiveAvatarFrame>
                      </button>
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-black text-white leading-tight">
                          {fr.name}
                        </div>
                        <div className="text-[9px] text-slate-300 leading-tight">{fr.unlockRule}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleEquipFrame(selectedReceiverSeatIdx, fr.id)}
                        className={`w-full py-1 rounded-full text-[10px] font-black cursor-pointer transition ${
                          equipped
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/15 hover:bg-amber-400/35 text-white'
                        }`}
                      >
                        {equipped ? '✓ Equipped' : 'Equip'}
                      </button>
                    </div>
                  );
                })}
                <div className="p-2.5 rounded-2xl border border-white/12 bg-white/5 flex flex-col items-center justify-center gap-1.5 text-center">
                  <div className="w-10 h-10 rounded-full border-2 border-slate-500 flex items-center justify-center text-slate-300 text-xs font-black">
                    Off
                  </div>
                  <div className="text-[11px] font-black text-slate-200">Classic Ring</div>
                  <button
                    type="button"
                    onClick={() => handleEquipFrame(selectedReceiverSeatIdx, null)}
                    className="w-full py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-black text-white cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-300 pt-1 border-t border-white/10">
                <span>Tap any frame preview to inspect full live ring &amp; art slot.</span>
                <button
                  type="button"
                  onClick={handleToggleLiteFx}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 font-black text-cyan-200 cursor-pointer"
                >
                  {liteFxMode ? 'Switch to Full 60fps FX' : 'Enable Lite FX (Battery Save)'}
                </button>
              </div>
            </div>
          )}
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

      {/* Frame Preview Modal */}
      {previewFrameId && (() => {
        const pf = FRAME_BY_ID[previewFrameId];
        const selSeat = room.seats.find((s) => s.seatIndex === selectedReceiverSeatIdx) || room.seats[0];
        return (
          <div
            className="fixed inset-0 z-[1280] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
            onClick={() => setPreviewFrameId(null)}
          >
            <div
              className="w-full max-w-xs rounded-3xl bg-slate-900 border border-amber-300/40 p-5 text-center text-white shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200 text-[10px] font-black uppercase">
                  {pf.tier} Frame
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewFrameId(null)}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex justify-center py-2">
                <LiveAvatarFrame frameId={pf.id} size={92} isTalking={!liteFxMode} liteMode={liteFxMode}>
                  <AvatarCharacter
                    preset={selSeat?.avatarPreset}
                    photoUrl={selSeat?.photoUrl}
                    name={selSeat?.fullName || 'Preview'}
                    size={92}
                  />
                </LiveAvatarFrame>
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-black text-amber-200">{pf.name}</h4>
                <p className="text-[11px] text-slate-300">{pf.unlockRule}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleEquipFrame(selectedReceiverSeatIdx, pf.id);
                    setPreviewFrameId(null);
                  }}
                  className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 text-xs font-black cursor-pointer shadow-lg"
                >
                  Equip on {selSeat?.userId?.toUpperCase() === normalizedUid ? 'You' : selSeat?.fullName || 'Seat'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Portal-based 60fps Canvas Gift Flight, Particle Burst & Top Ticker Overlay */}
      <VoiceRoomGiftFxLayer ref={giftFxRef} soundMuted={soundMuted} />
    </div>
  );
};
