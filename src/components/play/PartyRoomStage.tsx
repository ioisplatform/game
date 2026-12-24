import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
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
  ShoppingBag,
  Smile,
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
  RoomEcosystemState,
  RoomLiveEffect,
  RoomThemeId,
} from '../../types/playHub';
import { updateRoomModeApi } from '../../services/ecosystemClient';
import { BADGES_CATALOG, TITLES_CATALOG } from '../../data/ioisEcosystemCatalog';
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
  onSendEffect?: (
    effectType: RoomLiveEffect['effectType'],
    emoji: string,
    label: string,
    seatIndex?: number,
    targetUserId?: string
  ) => void;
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
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showHallOfFameBadge, setShowHallOfFameBadge] = useState(true);
  const [stageToast, setStageToast] = useState<string | null>(null);
  const [activeModeTab, setActiveModeTab] = useState<'bidding' | 'relationship' | 'party'>('bidding');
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
    roomMode: 'auction',
    biddingActive: false,
    biddingPool: 0,
    redPacketCount: 0,
    pkActive: false,
  });
  const stageToastTimerRef = useRef<number | null>(null);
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
  const [globalFrameTick, setGlobalFrameTick] = useState<number>(0);
  useEffect(() => {
    const syncGlobalFrame = () => setGlobalFrameTick((t) => t + 1);
    window.addEventListener('iois_user_frame_updated', syncGlobalFrame);
    return () => window.removeEventListener('iois_user_frame_updated', syncGlobalFrame);
  }, []);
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

  // Cleanup combo & toast timers
  useEffect(() => {
    return () => {
      if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
      if (stageToastTimerRef.current) window.clearTimeout(stageToastTimerRef.current);
    };
  }, []);

  const flashStageToast = (msg: string) => {
    setStageToast(msg);
    if (stageToastTimerRef.current) window.clearTimeout(stageToastTimerRef.current);
    stageToastTimerRef.current = window.setTimeout(() => setStageToast(null), 1900);
  };

  const handleSwitchStageMode = async (mode: 'bidding' | 'relationship' | 'party') => {
    setActiveModeTab(mode);
    const apiMode: RoomEcosystemState['roomMode'] =
      mode === 'bidding' ? 'Auction' : mode === 'relationship' ? 'Acquaint' : 'Normal';
    setEcoSnap((prev) => ({ ...prev, roomMode: apiMode }));
    flashStageToast('Operation successful');
    try {
      await updateRoomModeApi(room.roomId, currentUserId, { roomMode: apiMode });
    } catch {
      // keep optimistic visual mode
    }
  };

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
    void globalFrameTick;
    const seatUid = seat.userId?.toUpperCase() || '';
    if (seatUid && typeof window !== 'undefined') {
      try {
        const globalSaved =
          window.localStorage.getItem(`iois_user_frame_${seatUid}`) ||
          (seat.userId ? window.localStorage.getItem(`iois_user_frame_${seat.userId}`) : null);
        if (globalSaved) {
          return globalSaved as AvatarFrameThemeId;
        }
      } catch {}
    }
    if (Object.prototype.hasOwnProperty.call(seatFrames, seat.seatIndex)) {
      return seatFrames[seat.seatIndex];
    }
    const isSeatHost = seatUid === room.hostUserId.toUpperCase();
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

    const avatarSize = hero ? 64 : 42;
    const shellDimClass = hero ? 'w-[66px] h-[66px]' : 'w-[42px] h-[42px] sm:w-[46px] sm:h-[46px]';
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
        className={`iois-seat-card relative group flex flex-col items-center cursor-pointer select-none rounded-2xl px-0.5 py-0.5 transition-all ${
          hero ? 'min-w-[82px]' : 'min-w-[44px]'
        } ${isReceiverSelected ? 'ring-1 ring-[#ebcc82]/65 bg-amber-300/5' : ''} ${seatStateClass}`}
      >
        {/* Floating Emoji Reactions Over This Voice Seat */}
        {(() => {
          const seatReactions = activeEffects.filter((fx) => {
            if (typeof fx.seatIndex === 'number') return fx.seatIndex === seat.seatIndex;
            if (fx.targetUserId && seat.userId) {
              return fx.targetUserId.toUpperCase() === seat.userId.toUpperCase();
            }
            return (
              occupied &&
              seat.userId &&
              fx.userId &&
              fx.userId.toUpperCase() === seat.userId.toUpperCase()
            );
          });
          if (seatReactions.length === 0) return null;
          return (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-40 flex items-center justify-center"
            >
              {seatReactions.slice(-3).map((fx, rIdx) => (
                <span
                  key={`${fx.id}-${rIdx}`}
                  className="iois-gift-float-up text-2xl sm:text-3xl leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
                  style={
                    {
                      animationDelay: `${rIdx * 70}ms`,
                      '--gift-drift-x': `${(rIdx - 1) * 16}px`,
                    } as React.CSSProperties
                  }
                >
                  {fx.emoji}
                </span>
              ))}
            </div>
          );
        })()}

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
              className={`iois-mic-avatar-shell relative ${shellDimClass} rounded-full flex items-center justify-center overflow-hidden transition ${
                seat.locked
                  ? 'bg-[#12062a]/70 border border-white/20'
                  : 'bg-[#19083a]/55 border-[1.35px] border-[#ebcc82]/75 hover:border-[#fde68a] hover:bg-[#2d1262]/65'
              }`}
            >
              {seat.locked ? (
                <Lock className="w-3.5 h-3.5 text-white/55" />
              ) : (
                <Plus className={`${hero ? 'w-5 h-5' : 'w-4 h-4'} text-white/80 stroke-[1.6]`} />
              )}
            </div>
          )}

          {/* Host Crown Frame Crest */}
          {occupied && (seat.seatIndex === 0 || isSeatHost) && (
            <span
              title="Room Host Spotlight"
              className="absolute -top-2 -left-1 z-20 w-5 h-5 rounded-full bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 text-slate-950 text-[10px] flex items-center justify-center border border-white shadow-lg"
            >
              👑
            </span>
          )}

          {/* Crisp White-Bordered Circular Mic Status Pill (Bottom-Right) */}
          {occupied && (
            <span
              className={`absolute -bottom-0.5 -right-0.5 z-20 w-4 h-4 rounded-full flex items-center justify-center border-[1.5px] border-white shadow-md transition ${
                seat.muted
                  ? 'bg-rose-500'
                  : isTalking
                  ? 'bg-cyan-400 scale-110 shadow-[0_0_10px_rgba(34,211,238,0.95)]'
                  : 'bg-cyan-500'
              }`}
            >
              {seat.muted ? (
                <MicOff className="w-2 h-2 text-white" />
              ) : (
                <Mic className="w-2 h-2 text-white" />
              )}
            </span>
          )}
        </div>

        {/* Tiny Charm Counter Tag when gifted */}
        {occupied && seatBonusCharm > 0 && (
          <span className="mt-0.5 px-1.5 rounded-full bg-amber-500/25 border border-amber-300/40 text-[8.5px] font-black text-amber-200 tabular-nums">
            ✨ {seatBonusCharm.toLocaleString()}
          </span>
        )}

        {/* Minimal Label Underneath (matches clean screenshot look) */}
        {(hero || occupied || seat.locked) && (
          <div className="mt-1 flex items-center justify-center gap-0.5 text-center w-full">
            {isTalking && (
              <span className="flex items-end gap-[1px] h-2 shrink-0" aria-hidden="true">
                <span className="iois-voice-wave-bar !h-2 !w-[1.5px]" />
                <span className="iois-voice-wave-bar iois-voice-wave-bar-2 !h-2 !w-[1.5px]" />
              </span>
            )}
            <span
              className={`leading-tight truncate max-w-[78px] ${
                hero ? 'text-[10.5px]' : 'text-[9px]'
              } ${
                isTalking
                  ? 'text-emerald-200 font-black'
                  : occupied
                  ? 'text-white font-bold play-keep-white'
                  : 'text-white/75 font-medium'
              }`}
            >
              {occupied
                ? isMe
                  ? 'You'
                  : seat.fullName
                : seat.locked
                ? 'Locked'
                : 'Empty'}
            </span>
          </div>
        )}
        {occupied && seat.userId && (() => {
          void globalFrameTick;
          let seatTitle = '';
          let seatBadgeId = '';
          try {
            const upper = seat.userId.toUpperCase();
            seatTitle = window.localStorage.getItem(`iois_user_title_${upper}`) || '';
            seatBadgeId = window.localStorage.getItem(`iois_user_badge_${upper}`) || '';
          } catch {}
          if (!seatTitle && !seatBadgeId) return null;
          const bMeta = seatBadgeId ? BADGES_CATALOG.find((b) => b.id === seatBadgeId) : null;
          const tMeta = seatTitle ? TITLES_CATALOG.find((t) => t.label === seatTitle) : null;
          return (
            <div className="mt-0.5 flex items-center justify-center gap-0.5 max-w-full">
              {bMeta && <span className="text-[9px] leading-none">{bMeta.icon}</span>}
              {seatTitle && (
                <span
                  className={`px-1.5 py-[1px] rounded-full bg-gradient-to-r ${
                    tMeta?.gradient || 'from-sky-500 to-indigo-500'
                  } text-white text-[7.5px] font-black leading-none truncate max-w-[66px] shadow-xs`}
                >
                  {seatTitle}
                </span>
              )}
            </div>
          );
        })()}

        {/* Subtle Acoustic Bar when talking */}
        {isTalking && (
          <div className="mt-0.5 w-8 h-[3px] rounded-full bg-black/45 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-amber-300 transition-all duration-150"
              style={{ width: `${liveIntensity}%` }}
            />
          </div>
        )}
      </div>
    );
  };

  const centerHeroSeat = room.seats[0];
  const vipSeats = [room.seats[1], room.seats[2], room.seats[3]].filter(Boolean);
  const lowerRealSeats = room.seats.slice(4, 10);
  const lowerPlaceholderCount = Math.max(0, 6 - lowerRealSeats.length);
  const hostParticipant =
    room.participants.find((p) => p.userId.toUpperCase() === room.hostUserId.toUpperCase()) ||
    room.seats.find((s) => s.userId?.toUpperCase() === room.hostUserId.toUpperCase()) ||
    room.participants[0];
  const useCustomThemeBackdrop =
    room.theme === 'neon_heart' || room.theme === 'cinema_watch' || room.theme === 'kbc_studio';

  const modeDisplayLabel =
    activeModeTab === 'bidding'
      ? 'Auction'
      : activeModeTab === 'relationship'
      ? 'Relation'
      : 'Party';

  return (
    <div className="relative rounded-[26px] overflow-hidden border border-[#e8c67c]/28 iois-concert-stage-bg keep-dark text-white shadow-[0_18px_46px_rgba(8,3,24,0.72)] flex flex-col">
      {/* Subtle Spotlight Concert Backdrop */}
      <div className="relative px-3 pt-2.5 pb-2 transition-all duration-300">
        {useCustomThemeBackdrop && (
          <div className="opacity-45">
            <RoomThemeBackdrop theme={room.theme} />
          </div>
        )}

        {/* Center Spotlight Beam & Podium Silhouette (Matches Screenshot) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="iois-concert-spotlight-beam absolute top-0 left-1/2 -translate-x-1/2 w-[56%] h-[62%]" />
          <div className="absolute top-12 left-10 w-1 h-1 rounded-full bg-white/60 animate-pulse" />
          <div className="absolute top-24 right-14 w-1.5 h-1.5 rounded-full bg-amber-200/50 animate-pulse" />
          <div className="absolute top-40 left-20 w-1 h-1 rounded-full bg-violet-200/55" />
          <div className="absolute top-32 right-24 w-1 h-1 rounded-full bg-fuchsia-200/45" />
          <svg
            viewBox="0 0 400 120"
            className="absolute bottom-[98px] left-1/2 -translate-x-1/2 w-[92%] max-w-[380px] opacity-60"
          >
            <defs>
              <radialGradient id="ioisConcertPodiumGlow" cx="50%" cy="55%" r="50%">
                <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#6d28d9" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#1b0b3c" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="200" cy="86" rx="155" ry="28" fill="url(#ioisConcertPodiumGlow)" />
            <ellipse cx="200" cy="70" rx="96" ry="12" fill="#170833" stroke="rgba(221,214,254,0.32)" strokeWidth="1" />
            <path d="M128 72 L134 90 Q200 100 266 90 L272 72 Z" fill="#110528" opacity="0.9" />
            <ellipse cx="200" cy="90" rx="112" ry="12" fill="none" stroke="rgba(196,181,253,0.28)" strokeWidth="1.2" />
          </svg>
        </div>

        {/* Floating Stage Toast ("Operation successful") */}
        {stageToast && (
          <div className="pointer-events-none fixed sm:absolute inset-x-0 top-1/2 -translate-y-1/2 z-50 flex justify-center px-4">
            <div className="px-5 py-2.5 rounded-xl bg-black/75 border border-white/15 backdrop-blur-md text-[13px] font-semibold text-white shadow-2xl">
              {stageToast}
            </div>
          </div>
        )}

        {/* Real-Time Stage Effect Broadcast Overlay */}
        {activeEffects.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-12 z-30 flex flex-col items-center gap-1 overflow-hidden px-3">
            {activeEffects.slice(-2).map((fx) => (
              <div key={fx.id} className="iois-gift-slide-in">
                <div className="px-3 py-1 rounded-full bg-slate-950/85 border border-amber-300/45 shadow-xl flex items-center gap-1.5 backdrop-blur-md">
                  <span className="text-base leading-none">{fx.emoji}</span>
                  <span className="text-[10.5px] font-bold text-amber-100 whitespace-nowrap">
                    {fx.fullName}: {fx.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Hidden accessibility/telemetry speaker hook */}
        <div
          data-active-speaker={primarySpeaker?.userId || ''}
          data-speaker-count={activeSpeakers.length}
          className="sr-only"
        />

        <div className="relative z-10 space-y-2.5">
          {/* 1. COMPACT SCREENSHOT-EXACT TOP HEADER BAR */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {onSwitchRooms && (
                <button
                  type="button"
                  onClick={onSwitchRooms}
                  aria-label="Back to All Voice Rooms"
                  className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-white shrink-0 cursor-pointer transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div className="min-w-0 px-2.5 py-1 rounded-full bg-black/38 border border-white/10 backdrop-blur-sm">
                <div className="text-[12px] font-bold text-white play-keep-white leading-tight truncate max-w-[165px]">
                  {room.name}
                </div>
                <div className="flex items-center gap-1 text-[9.5px] leading-tight text-white/75 mt-0.5">
                  <span className="font-semibold text-white/90">{modeDisplayLabel}</span>
                  {room.inviteCode && (
                    <button
                      type="button"
                      onClick={() => {
                        onCopyInvite(room.inviteCode!);
                        flashStageToast('Room ID copied');
                      }}
                      className="font-mono text-white/70 hover:text-amber-200 cursor-pointer"
                    >
                      ID:{room.inviteCode}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="relative flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openEcoDrawer('member_group')}
                className="min-w-[28px] h-7 px-2.5 rounded-full bg-black/38 border border-white/12 text-[11px] font-bold text-white tabular-nums cursor-pointer hover:bg-black/55"
                title="Room Members"
              >
                {room.participants.length}
              </button>

              <button
                type="button"
                onClick={() => setShowMoreMenu((v) => !v)}
                aria-label="More Room Controls"
                className="w-7 h-7 rounded-full bg-black/38 border border-white/12 hover:bg-black/55 flex items-center justify-center text-white cursor-pointer"
                title="Themes, Music, Sound & Settings"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {/* Clean Overflow Menu keeping the stage spotless */}
              {showMoreMenu && (
                <div className="absolute right-0 top-9 z-40 w-48 rounded-2xl bg-[#160932]/95 border border-[#e8c67c]/30 shadow-2xl backdrop-blur-xl p-1.5 space-y-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowThemesBar((v) => !v);
                      setShowMoreMenu(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-left flex items-center gap-2 text-white cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5 text-amber-300" />
                    <span>Stage Themes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMediaDock((v) => !v);
                      setShowMoreMenu(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-left flex items-center gap-2 text-white cursor-pointer"
                  >
                    <Music2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Music &amp; YouTube Sync</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleSound();
                      setShowMoreMenu(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-left flex items-center gap-2 text-white cursor-pointer"
                  >
                    {soundMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-300" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
                    )}
                    <span>{soundMuted ? 'Unmute Chimes' : 'Mute Chimes'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleLiteFx();
                      setShowMoreMenu(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-left flex items-center gap-2 text-white cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                    <span>{liteFxMode ? 'Enable Full FX' : 'Lite FX Mode'}</span>
                  </button>
                  {isHost && onUpdateTopic && (
                    <button
                      type="button"
                      onClick={() => {
                        setTopicDraft(room.topic || '');
                        setEditingTopic(true);
                        setShowMoreMenu(false);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-left flex items-center gap-2 text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-200" />
                      <span>Edit Room Topic</span>
                    </button>
                  )}
                  {onShareRoomLink && (
                    <button
                      type="button"
                      onClick={() => {
                        onShareRoomLink(room.roomId, room.name, room.inviteCode);
                        setShowMoreMenu(false);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-left flex items-center gap-2 text-white cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-sky-300" />
                      <span>Share Room Invite</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      openEcoDrawer('room_level');
                      setShowMoreMenu(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-left flex items-center gap-2 text-amber-200 cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-300" />
                    <span>Room Level (Lv.{ecoSnap.roomLevel})</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Inline Topic Editor (only when triggered by host from ••• menu) */}
          {editingTopic && isHost && (
            <form onSubmit={handleSaveTopic} className="flex items-center gap-1.5">
              <input
                type="text"
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                maxLength={80}
                placeholder="Room topic..."
                className="flex-1 min-w-0 px-2.5 py-1 rounded-full bg-black/50 border border-[#e8c67c]/40 text-xs text-white outline-none"
              />
              <button type="submit" className="p-1.5 rounded-full bg-emerald-500 text-slate-950 cursor-pointer">
                <Check className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setEditingTopic(false)} className="p-1.5 rounded-full bg-white/10 text-white cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {/* Collapsible Theme Switcher Drawer */}
          {showThemesBar && (
            <div className="p-2 rounded-2xl bg-black/55 border border-white/15 backdrop-blur-md space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-amber-200">
                <span className="flex items-center gap-1">
                  <Palette className="w-3 h-3" />
                  <span>Select Stage Theme</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowThemesBar(false)}
                  className="text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {themeOptions.map((t) => {
                  const Icon = t.icon;
                  const active = room.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onChangeTheme(t.id);
                        flashStageToast('Operation successful');
                      }}
                      className={`px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer transition ${
                        active
                          ? 'bg-[#7c63ff] text-white shadow'
                          : 'bg-white/10 text-white/85 hover:bg-white/20'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Synchronized Music & YouTube Watch Together Dock */}
          {(showMediaDock || room.theme === 'cinema_watch') && (
            <div className="rounded-2xl bg-black/65 border border-white/20 p-2.5 space-y-2 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMediaDockTab('music')}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition ${
                      mediaDockTab === 'music'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Music2 className="w-3 h-3" />
                    <span>Music</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaDockTab('youtube')}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition ${
                      mediaDockTab === 'youtube'
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Youtube className="w-3 h-3" />
                    <span>Watch Video</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMediaDock(false)}
                  className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {mediaDockTab === 'music' ? (
                <div className="space-y-1.5">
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
                          className={`px-2.5 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition ${
                            isThisTrackPlaying
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                              : 'bg-white/10 border-white/15 hover:bg-white/15 text-white'
                          }`}
                        >
                          <span className="text-[10.5px] font-bold truncate">{trk.title}</span>
                          <span className="shrink-0">
                            {isThisTrackPlaying ? (
                              <Pause className="w-3 h-3 text-emerald-300" />
                            ) : (
                              <Play className="w-3 h-3 text-amber-300" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {onChangeMusicVolume && (
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
                      <span className="font-bold">Music Vol:</span>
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
                <div className="space-y-2">
                  {room.mediaState.youtubeId && (
                    <div className="aspect-video w-full max-h-48 rounded-xl overflow-hidden bg-black border border-white/10">
                      <iframe
                        ref={ytIframeRef}
                        src={`https://www.youtube.com/embed/${room.mediaState.youtubeId}?enablejsapi=1&playsinline=1&rel=0`}
                        title="IOIS GAMING INDIA Watch Party"
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}
                  <form onSubmit={handleLoadYoutube} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={ytInput}
                      onChange={(e) => setYtInput(e.target.value)}
                      placeholder="YouTube URL or Video ID..."
                      className="flex-1 min-w-0 px-2.5 py-1 rounded-full bg-slate-900/90 border border-white/20 text-[11px] text-white placeholder:text-slate-400"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-full bg-rose-500 hover:bg-rose-400 text-white text-[10.5px] font-bold whitespace-nowrap cursor-pointer"
                    >
                      Sync
                    </button>
                  </form>
                  {ytError && <div className="text-[10px] text-rose-300 font-bold">{ytError}</div>}
                </div>
              )}
            </div>
          )}

          {/* 2. HOST AVATAR + MODE SWITCHER PILLS + WINGED TOP CREST */}
          <div className="flex items-start justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => hostParticipant?.userId && onViewMemberProfile?.(hostParticipant.userId)}
              className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
            >
              <div className="rounded-full p-[1.5px] bg-gradient-to-br from-sky-300/80 via-white/70 to-violet-400/80 shadow-lg">
                <AvatarCharacter
                  preset={hostParticipant?.avatarPreset}
                  photoUrl={hostParticipant?.photoUrl}
                  name={hostParticipant?.fullName || 'Host'}
                  size={44}
                  className="!border-0"
                />
              </div>
              <span className="text-[10px] font-bold text-white/95 max-w-[54px] truncate">
                {hostParticipant?.fullName || 'Host'}
              </span>
            </button>

            <div className="flex-1 min-w-0 pt-1 text-center space-y-1.5">
              <div className="text-[10.5px] text-white/75 leading-tight truncate">
                You can choose to switch the room mode
              </div>
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => void handleSwitchStageMode('bidding')}
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                    activeModeTab === 'bidding'
                      ? 'bg-gradient-to-r from-[#8b72ff] to-[#6366f1] text-white shadow-[0_2px_10px_rgba(124,99,255,0.55)]'
                      : 'bg-white/10 text-white/75 hover:bg-white/18'
                  }`}
                >
                  Bidding
                </button>
                <button
                  type="button"
                  onClick={() => void handleSwitchStageMode('relationship')}
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                    activeModeTab === 'relationship'
                      ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow'
                      : 'bg-white/10 text-white/75 hover:bg-white/18'
                  }`}
                >
                  Relationship Advancement
                </button>
              </div>
            </div>

            {/* Winged TOP Crest Badge */}
            <button
              type="button"
              onClick={() => openEcoDrawer('room_level')}
              className="shrink-0 flex flex-col items-center cursor-pointer hover:scale-105 transition pt-0.5"
              title="Room Ranking & Top Contributors"
            >
              <svg viewBox="0 0 64 40" className="w-12 h-8 drop-shadow-[0_2px_8px_rgba(245,208,122,0.45)]">
                {/* Left Wing */}
                <path d="M22 20 L4 14 L10 21 L6 24 L18 26 Z" fill="#f2d28b" opacity="0.92" />
                {/* Right Wing */}
                <path d="M42 20 L60 14 L54 21 L58 24 L46 26 Z" fill="#f2d28b" opacity="0.92" />
                {/* Emblem Circle */}
                <circle cx="32" cy="21" r="12" fill="#2e1859" stroke="#f2d28b" strokeWidth="2" />
                <circle cx="28" cy="20" r="1.4" fill="#fde68a" />
                <circle cx="36" cy="20" r="1.4" fill="#fde68a" />
                <path d="M29 25 Q32 27.5 35 25" fill="none" stroke="#fde68a" strokeWidth="1.2" strokeLinecap="round" />
                {/* Top Banner */}
                <rect x="20" y="5" width="24" height="9" rx="4.5" fill="url(#ioisTopGold)" />
                <defs>
                  <linearGradient id="ioisTopGold" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#fde68a" />
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#fef08a" />
                  </linearGradient>
                </defs>
                <text x="32" y="11.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#1e1038">
                  TOP
                </text>
              </svg>
            </button>
          </div>

          {/* 3. HERO 3-SLOT ROW (No relationship set | Center Large + Mic | No price set) */}
          <div className="flex items-start justify-around gap-2 pt-2 pb-4">
            {/* Left Gold Square */}
            <button
              type="button"
              onClick={() => openEcoDrawer('bidding')}
              className="flex flex-col items-center gap-1.5 cursor-pointer group pt-2"
            >
              <div className="w-11 h-11 rounded-[13px] iois-gold-square-slot flex items-center justify-center group-hover:border-[#fde68a] transition">
                {activeModeTab === 'relationship' ? (
                  <Heart className="w-4 h-4 text-pink-300/80" />
                ) : null}
              </div>
              <span className="text-[9.5px] text-white/70 font-medium whitespace-nowrap">
                {activeModeTab === 'relationship' ? 'BFF / Couple' : 'No relationship set'}
              </span>
            </button>

            {/* Center Large Gold-Ring Mic Seat */}
            <div className="flex justify-center">
              {centerHeroSeat && renderCircularMicPod(centerHeroSeat, true)}
            </div>

            {/* Right Gold Square */}
            <button
              type="button"
              onClick={() => openEcoDrawer('bidding')}
              className="flex flex-col items-center gap-1.5 cursor-pointer group pt-2"
            >
              <div className="w-11 h-11 rounded-[13px] iois-gold-square-slot flex items-center justify-center group-hover:border-[#fde68a] transition">
                {ecoSnap.biddingPool > 0 && (
                  <span className="text-[9.5px] font-black text-amber-200 tabular-nums">
                    {ecoSnap.biddingPool}
                  </span>
                )}
              </div>
              <span className="text-[9.5px] text-white/70 font-medium whitespace-nowrap">
                {ecoSnap.biddingPool > 0 ? `Pool ${ecoSnap.biddingPool}` : 'No price set'}
              </span>
            </button>
          </div>

          {/* 4. FRAMED DOUBLE-GOLD STADIUM PILL VIP ROW (3 MIC SEATS) */}
          <div className="relative pt-5 pb-3 px-4 rounded-full iois-vip-stage-frame mx-0.5 mt-4">
            {/* Winged Gold Crown VIP Crest */}
            <button
              type="button"
              onClick={() => openEcoDrawer('bidding')}
              className="absolute -top-4 left-1/2 -translate-x-1/2 cursor-pointer"
              title="VIP Seats & Bidding Pool"
            >
              <svg viewBox="0 0 110 34" className="w-24 h-8 drop-shadow-[0_3px_10px_rgba(245,208,122,0.45)]">
                <defs>
                  <linearGradient id="ioisVipWing" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#fde68a" />
                    <stop offset="50%" stopColor="#f2c97d" />
                    <stop offset="100%" stopColor="#fef3c7" />
                  </linearGradient>
                </defs>
                {/* Wings */}
                <path d="M36 16 L8 12 L18 19 L12 22 L34 23 Z" fill="url(#ioisVipWing)" opacity="0.92" />
                <path d="M74 16 L102 12 L92 19 L98 22 L76 23 Z" fill="url(#ioisVipWing)" opacity="0.92" />
                {/* Crown */}
                <path d="M47 11 L49 3 L55 8 L61 3 L63 11 Z" fill="#fbbf24" stroke="#fff7ed" strokeWidth="0.6" />
                <circle cx="55" cy="9" r="1.4" fill="#fb7185" />
                {/* Center VIP Ribbon */}
                <rect x="35" y="11" width="40" height="14" rx="5" fill="url(#ioisVipWing)" stroke="#78350f" strokeWidth="0.6" />
                <text x="55" y="21" textAnchor="middle" fontSize="10" fontWeight="900" fill="#2e1065" letterSpacing="1">
                  VIP
                </text>
              </svg>
            </button>

            <div className="flex items-start justify-around gap-2">
              {vipSeats.map((s) => renderCircularMicPod(s, false))}
            </div>
          </div>

          {/* 5. LOWER 6-SEAT TIGHT CIRCULAR ROW */}
          <div className="grid grid-cols-6 gap-1 pt-2 pb-1 items-start justify-items-center">
            {lowerRealSeats.map((s) => renderCircularMicPod(s, false))}
            {Array.from({ length: lowerPlaceholderCount }).map((_, idx) => (
              <button
                key={`extra-slot-${idx}`}
                type="button"
                onClick={() => {
                  const firstFree = room.seats.find((s) => !s.userId && !s.locked);
                  if (firstFree) onTakeSeat(firstFree.seatIndex);
                  else onRaiseHand?.();
                }}
                aria-label="Join Available Mic Seat"
                className="w-[42px] h-[42px] sm:w-[46px] sm:h-[46px] rounded-full bg-[#19083a]/55 border-[1.35px] border-[#ebcc82]/75 hover:border-[#fde68a] hover:bg-[#2d1262]/65 flex items-center justify-center cursor-pointer transition"
              >
                <Plus className="w-4 h-4 text-white/80 stroke-[1.6]" />
              </button>
            ))}
          </div>

          {/* Subtle Selected Seat Quick Action Bar (only when an occupied seat is selected) */}
          {(() => {
            const selSeat = room.seats.find(
              (s) => s.seatIndex === selectedReceiverSeatIdx && Boolean(s.userId)
            );
            if (!selSeat) return null;
            const isSelMe = selSeat.userId?.toUpperCase() === normalizedUid;
            return (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-full bg-black/45 border border-[#ebcc82]/35 text-[10px]">
                <span className="font-bold text-amber-100 truncate">
                  Selected: {isSelMe ? 'You' : selSeat.fullName}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('frames');
                      setShowGiftTray(true);
                      setShowGamesFxDrawer(false);
                    }}
                    className="px-2 py-0.5 rounded-full bg-amber-300/20 text-amber-200 font-bold cursor-pointer"
                  >
                    Frame
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('gifts');
                      setShowGiftTray(true);
                      setShowGamesFxDrawer(false);
                    }}
                    className="px-2 py-0.5 rounded-full bg-pink-500/80 text-white font-bold cursor-pointer"
                  >
                    Gift
                  </button>
                  {onViewMemberProfile && selSeat.userId && (
                    <button
                      type="button"
                      onClick={() => onViewMemberProfile(selSeat.userId!)}
                      className="px-2 py-0.5 rounded-full bg-white/15 text-white font-bold cursor-pointer"
                    >
                      Card
                    </button>
                  )}
                  {isSelMe && (
                    <button
                      type="button"
                      onClick={onLeaveSeat}
                      className="px-2 py-0.5 rounded-full bg-rose-500/70 text-white font-bold cursor-pointer"
                    >
                      Leave
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Active PK & Bidding Drawers (Managed silently by RoomEcosystemControls) */}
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

      {/* 6. REGULATIONS BOX + SYSTEM/CHAT PILLS + FLOATING HALL OF FAME BADGE */}
      <div className="relative px-3 pt-1 pb-2 space-y-1.5">
        {/* Right Edge Floating Badges (Hall of Fame + Red Packet/Mini Icon) */}
        <div className="absolute right-2.5 bottom-3 z-20 flex flex-col items-center gap-2">
          {showHallOfFameBadge && (
            <div className="relative flex flex-col items-center">
              <button
                type="button"
                onClick={() => setShowHallOfFameBadge(false)}
                aria-label="Dismiss Hall of Fame"
                className="absolute -top-1 -right-0.5 z-10 w-4 h-4 rounded-full bg-black/75 border border-white/30 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
              <button
                type="button"
                onClick={() => openEcoDrawer('room_level')}
                className="flex flex-col items-center cursor-pointer hover:scale-105 transition"
                title="Hall of Fame"
              >
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-rose-700 border-2 border-amber-200/80 shadow-[0_4px_14px_rgba(251,191,36,0.45)] flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-slate-950" />
                </div>
                <span className="mt-0.5 px-1.5 py-[1px] rounded-full bg-black/70 text-[8.5px] font-bold text-amber-100 whitespace-nowrap leading-none">
                  Hall of fame
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => openEcoDrawer('red_packet')}
            className={`relative w-10 h-10 rounded-2xl border shadow-xl flex items-center justify-center cursor-pointer transition ${
              ecoSnap.redPacketCount > 0
                ? 'bg-gradient-to-br from-rose-500 to-amber-500 border-amber-200 animate-bounce'
                : 'bg-gradient-to-br from-sky-400/85 to-emerald-500/85 border-white/30 hover:brightness-110'
            }`}
            title="Red Packets & Room Chest"
          >
            <span className="text-lg leading-none">🧧</span>
            {ecoSnap.redPacketCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-1 ring-white" />
            )}
          </button>
        </div>

        {/* Clean Dark Translucent Regulations Box */}
        <div className="rounded-xl bg-black/32 border border-white/8 px-2.5 py-2 pr-14 text-[10.5px] leading-snug text-white/85">
          <p className="line-clamp-4">
            We advocate healthy gaming and respectful voice chat. Cursing, scams, and illegal
            content are strictly forbidden. Protect personal privacy and report violations.
          </p>
          <div className="text-[9.5px] text-white/55 mt-0.5">
            by <span className="font-semibold text-white/75">Regulations Of The Voice Room</span>
          </div>
        </div>

        {/* Compact Dark Pill Chat & System Messages */}
        <div className="max-h-24 overflow-y-auto space-y-1 pr-14">
          {room.messages.slice(-12).map((m) => (
            <div key={m.id}>
              <div
                className={`inline-flex flex-wrap items-baseline gap-1 text-[10.5px] px-2.5 py-1 rounded-xl max-w-full ${
                  m.type === 'gift'
                    ? 'bg-gradient-to-r from-amber-500/25 to-pink-500/25 border border-amber-300/35 text-amber-100 font-semibold'
                    : m.type === 'system'
                    ? 'bg-black/35 text-amber-200 font-medium'
                    : 'bg-black/32 text-white/90'
                }`}
              >
                {m.type === 'system' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                    <Bell className="w-2.5 h-2.5 fill-amber-300" />
                    <span>system:</span>
                  </span>
                ) : (
                  <span className="font-bold text-amber-200">
                    {m.fullName}:
                  </span>
                )}
                <span className="break-words">{m.text}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Emoji Reactions Strip (Toggled by Smile button in bottom dock) */}
      {showEmojiPicker && (
        <div className="px-3 py-2 bg-[#14082b]/95 border-t border-white/10 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { type: 'hearts', emoji: '💖', label: 'Love!' },
                { type: 'fire', emoji: '🔥', label: 'Fire!' },
                { type: 'clap', emoji: '👏', label: 'Clap!' },
                { type: 'confetti', emoji: '🎉', label: 'Party!' },
                { type: 'star', emoji: '😂', label: 'Haha!' },
                { type: 'disco', emoji: '👑', label: 'King!' },
              ] as const
            ).map((fx) => (
              <button
                key={`${fx.type}-${fx.emoji}`}
                type="button"
                onClick={() => {
                  const targetSeat =
                    room.seats.find((s) => s.seatIndex === selectedReceiverSeatIdx && Boolean(s.userId)) ||
                    room.seats.find((s) => Boolean(s.userId));
                  onSendEffect?.(
                    fx.type,
                    fx.emoji,
                    fx.label,
                    targetSeat?.seatIndex,
                    targetSeat?.userId
                  );
                  setShowEmojiPicker(false);
                }}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-400/30 border border-white/15 text-base flex items-center justify-center cursor-pointer transition active:scale-125 shrink-0"
                title={`Send ${fx.label} over seat`}
              >
                {fx.emoji}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowEmojiPicker(false)}
            className="w-6 h-6 rounded-full bg-white/10 text-white/70 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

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

          {/* Live Stage FX & Quick Seat Emoji Reactions Bar */}
          {onSendEffect && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quick Seat Reactions</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { type: 'fire', emoji: '🔥', label: 'Fire!' },
                      { type: 'hearts', emoji: '💖', label: 'Love!' },
                      { type: 'clap', emoji: '👏', label: 'Clap!' },
                      { type: 'confetti', emoji: '🎉', label: 'Party!' },
                      { type: 'star', emoji: '😂', label: 'Haha!' },
                      { type: 'disco', emoji: '👑', label: 'King!' },
                    ] as const
                  ).map((fx) => (
                    <button
                      key={`${fx.type}-${fx.emoji}`}
                      type="button"
                      onClick={() => {
                        const targetSeat =
                          room.seats.find((s) => s.seatIndex === selectedReceiverSeatIdx && Boolean(s.userId)) ||
                          room.seats.find((s) => Boolean(s.userId));
                        onSendEffect(
                          fx.type,
                          fx.emoji,
                          fx.label,
                          targetSeat?.seatIndex,
                          targetSeat?.userId
                        );
                      }}
                      title={`React ${fx.emoji} on selected seat`}
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-400/35 border border-white/15 text-base flex items-center justify-center cursor-pointer transition active:scale-125"
                    >
                      {fx.emoji}
                    </button>
                  ))}
                </div>
              </div>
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

      {/* 7. SCREENSHOT-EXACT SINGLE-ROW BOTTOM CONTROL DOCK */}
      <div className="bg-[#120726]/95 border-t border-white/8 px-2.5 py-2 flex items-center gap-1.5">
        {/* Speaker Mute / Unmute */}
        {onToggleSpeaker && (
          <button
            type="button"
            onClick={onToggleSpeaker}
            className={`w-8 h-8 rounded-full flex items-center justify-center border shrink-0 cursor-pointer transition ${
              speakerEnabled
                ? 'bg-white/8 border-white/15 text-white hover:bg-white/18'
                : 'bg-white/5 border-white/15 text-white/55'
            }`}
            title={
              connectedAudioPeers > 0
                ? `${connectedAudioPeers} Peers Connected`
                : speakerEnabled
                ? 'Mute Room Audio'
                : 'Unmute Room Audio'
            }
          >
            {speakerEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        )}

        {/* Mic Mute / Join Mic Icon Button */}
        {mySeat ? (
          <button
            type="button"
            onClick={onToggleMicMute}
            className={`w-8 h-8 rounded-full flex items-center justify-center border shrink-0 cursor-pointer transition ${
              micMuted
                ? 'bg-white/8 border-white/15 text-white/65'
                : 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
            }`}
            title={micMuted ? 'Unmute Mic' : micActive ? 'Mic Live (Click to Mute)' : 'Mute Mic'}
          >
            {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              const free = room.seats.find((s) => !s.userId && !s.locked);
              if (free) onTakeSeat(free.seatIndex);
              else onRaiseHand?.();
            }}
            className="w-8 h-8 rounded-full bg-white/8 border border-white/15 hover:bg-emerald-500/25 hover:border-emerald-300 text-white/80 flex items-center justify-center shrink-0 cursor-pointer transition"
            title="Join Mic"
          >
            <MicOff className="w-4 h-4" />
          </button>
        )}

        {/* Compact "Type..." Pill Input */}
        <form
          onSubmit={handleSend}
          className="flex-1 min-w-[90px] flex items-center bg-white/10 border border-white/12 rounded-full px-3 h-8"
        >
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Type..."
            className="flex-1 min-w-0 bg-transparent text-[11.5px] text-white placeholder:text-white/50 outline-none"
          />
          {chatText.trim() && (
            <button
              type="submit"
              aria-label="Send Message"
              className="ml-1 text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Emoji Reactions Button */}
        <button
          type="button"
          onClick={() => {
            setShowEmojiPicker((v) => !v);
            setShowGiftTray(false);
            setShowGamesFxDrawer(false);
          }}
          aria-label="Seat Emoji Reactions"
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition ${
            showEmojiPicker ? 'bg-white/20 text-amber-200' : 'text-white/85 hover:bg-white/10'
          }`}
          title="Quick Seat Reactions"
        >
          <Smile className="w-[18px] h-[18px]" />
        </button>

        {/* Gift Box Button */}
        <button
          type="button"
          onClick={() => {
            setShowGiftTray((v) => !v);
            setShowGamesFxDrawer(false);
            setShowEmojiPicker(false);
          }}
          aria-label="Send Gifts"
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition ${
            showGiftTray
              ? 'bg-pink-500/30 ring-1 ring-amber-300'
              : 'hover:bg-white/10'
          }`}
          title="Gifts & Avatar Frames"
        >
          <Gift className="w-[18px] h-[18px] text-amber-300" />
        </button>

        {/* Toolbox / Bag Button */}
        <button
          type="button"
          onClick={() => openEcoDrawer('toolbox')}
          aria-label="Room Features and Toolbox"
          className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition ${
            ecoSnap.pkActive
              ? 'bg-rose-500/30 border-rose-300 text-rose-200 animate-pulse'
              : 'bg-white/8 border-white/25 text-white hover:bg-white/18'
          }`}
          title="Room Toolbox (PK, Songs, Events, Auction, Red Packets)"
        >
          {ecoSnap.pkActive ? (
            <Swords className="w-4 h-4" />
          ) : (
            <ShoppingBag className="w-4 h-4" />
          )}
        </button>

        {/* 4-Square Games & Audience Grid Button with Tiny Red Dot */}
        <button
          type="button"
          onClick={() => {
            setShowGamesFxDrawer((v) => !v);
            setShowGiftTray(false);
            setShowEmojiPicker(false);
          }}
          aria-label="Games and Stage Effects"
          className={`relative w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition ${
            showGamesFxDrawer
              ? 'bg-[#7c63ff] text-white'
              : 'text-white/90 hover:bg-white/10'
          }`}
          title="Games, Stage FX & Audience"
        >
          <LayoutGrid className="w-[18px] h-[18px]" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-1 ring-[#120726]" />
        </button>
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
