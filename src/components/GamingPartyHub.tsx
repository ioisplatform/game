import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckSquare,
  Crown,
  ExternalLink,
  Gamepad2,
  Gift,
  Headphones,
  Heart,
  Layers,
  Lock,
  LogIn,
  Mic,
  Plus,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  AvatarPreset,
  DailyMissionMilestone,
  DailyTaskItem,
  DrawStroke,
  GamerProgressClient,
  LeaderboardEntryClient,
  MissionActionType,
  PartyGiftMeta,
  PartyRoomDetailClient,
  PartyRoomSummaryClient,
  PartyGameId,
  RelationshipTag,
  RoomLiveEffect,
  RoomThemeId,
} from '../types/playHub';
import {
  AvatarCharacter,
  DEFAULT_AVATAR,
  GameCardArtwork,
  GiftRocketOverlay,
} from './play/PlayArtworks';
import { DailyMissionsBanner } from './play/DailyMissionsBanner';
import { IoisCoin3D } from './play/IoisCoin3D';
import { IoisOfficialLogo } from './IoisOfficialLogo';
import { PartyRoomStage } from './play/PartyRoomStage';
import { PlayGamesArena } from './play/PlayGamesArena';
import { PlayModals, PlayModalKind } from './play/PlayModals';
import { GamerEditProfileModal, EditProfileSubView } from './play/GamerEditProfileModal';
import { EcosystemModalsHost, EcosystemModalKind } from './play/EcosystemModalsHost';
import {
  EcosystemBootstrapResponse,
  fetchEcosystemBootstrap,
  updateRoomModeApi,
} from '../services/ecosystemClient';
import { getCountryFlag } from '../data/playCountries';
import { ConfettiBurst } from './play/ConfettiBurst';
import { AnimatedCounterTicker } from './play/AnimatedCounterTicker';
import { emitStatsRewardDiff, emitBalanceSync, triggerRewardCelebration } from '../utils/celebrationBus';
import { isSoundEnabled, setSoundEnabled, soundFx } from '../utils/soundFx';
import { syncPartyMusicEngine, stopPartyMusicLoop } from '../utils/partyMusicSync';
import {
  playCompanionVoice,
  speakGameGuide,
  stopCompanionVoice,
} from '../utils/gameVoiceGuide';
import {
  getAuthHeaders,
  getCurrentUser,
  hydrateCurrentUserAsync,
  isAdminLoggedIn,
  OFFICIAL_ROOT_SPONSOR_USER,
} from '../services/userService';

const isCompanionClientUid = (uid?: string | null): boolean => {
  const clean = String(uid || '').trim().toUpperCase();
  if (!clean) return false;
  return (
    /^IOIS88(AN|RY|KV|TN|MR|AR|KB)\d+$/i.test(clean) ||
    /^IOIS00T(A|G|P)\d+$/i.test(clean) ||
    /^IOIS10(AG|KG|RG|VG)\d+$/i.test(clean) ||
    clean.startsWith('BOT_')
  );
};

interface GamingPartyHubProps {
  currentUser: UserProfile | null;
  onUserUpdated?: (user: UserProfile) => void;
  onOpenFreeRegister: () => void;
  onOpenPaidRegister?: () => void;
  onOpenLogin: () => void;
  onOpenEntertainmentPage?: () => void;
  onOpenPublicProfile?: (userOrHandle: UserProfile | string) => void;
  initialRoomTarget?: string | null;
}

type LobbyCategory = 'all' | 'voice_party' | 'board_cards' | 'brain_speed';

interface GameCatalogItem {
  id: PartyGameId | 'party_club';
  title: string;
  subtitle: string;
  gradient: string;
  defaultRoomId: string;
  category: Exclude<LobbyCategory, 'all'>;
  hero?: boolean;
  badge?: string;
}

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'party_club',
    title: 'IOIS Party Club',
    subtitle: '8-Seat Voice Chat, 4 Themes & Watch Party',
    gradient: 'from-indigo-600 via-violet-600 to-purple-700',
    defaultRoomId: 'club-official-voice',
    category: 'voice_party',
    hero: true,
    badge: 'LIVE VOICE',
  },
  {
    id: 'draw_guess',
    title: 'Draw & Guess',
    subtitle: 'Sketch Live on Canvas & Guess Words',
    gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
    defaultRoomId: 'club-draw-guess',
    category: 'voice_party',
    hero: true,
    badge: 'POPULAR',
  },
  {
    id: 'whos_spy',
    title: "Who's the Spy",
    subtitle: 'Secret Word Clues & Catch the Undercover Spy',
    gradient: 'from-sky-600 via-blue-700 to-indigo-800',
    defaultRoomId: 'club-spy-werewolf',
    category: 'voice_party',
    hero: true,
    badge: 'DEDUCTION',
  },
  {
    id: 'mic_grab',
    title: 'Mic Grab',
    subtitle: 'Live Karaoke Lyrics Stage & Rocket Cheers',
    gradient: 'from-fuchsia-600 via-purple-700 to-indigo-800',
    defaultRoomId: 'club-mic-karaoke',
    category: 'voice_party',
    hero: true,
    badge: 'SINGING',
  },
  {
    id: 'kbc_crorepati',
    title: 'कौन बनेगा IOIS COINS WINNER 🏆',
    subtitle: '3D Voice Seat Grab, कंप्यूटर महाशय Live GK & IOIS Coins',
    gradient: 'from-indigo-950 via-blue-900 to-amber-700',
    defaultRoomId: 'club-kbc-hotseat',
    category: 'brain_speed',
    hero: true,
    badge: 'IOIS COINS 🏆',
  },
  {
    id: 'bomb_cats',
    title: 'BOMB Cats',
    subtitle: 'Pass the Ticking Fuse!',
    gradient: 'from-rose-600 via-red-700 to-slate-900',
    defaultRoomId: 'club-cinema-royal',
    category: 'board_cards',
  },
  {
    id: 'ludo_dice',
    title: 'Ludo Dice',
    subtitle: '30-Step Dice Sprint',
    gradient: 'from-cyan-600 via-sky-700 to-slate-900',
    defaultRoomId: 'club-cinema-royal',
    category: 'board_cards',
  },
  {
    id: 'gobang',
    title: 'Gobang',
    subtitle: '5-in-a-Row Strategy',
    gradient: 'from-amber-600 via-orange-700 to-stone-900',
    defaultRoomId: 'club-cinema-royal',
    category: 'board_cards',
  },
  {
    id: 'tile_connect',
    title: 'Tile Connect',
    subtitle: 'Live Pair Match Race',
    gradient: 'from-violet-600 via-purple-700 to-slate-900',
    defaultRoomId: 'club-official-voice',
    category: 'brain_speed',
  },
  {
    id: 'space_werewolf',
    title: 'Space Werewolf',
    subtitle: 'Crewmates vs Killer',
    gradient: 'from-indigo-700 via-slate-800 to-slate-950',
    defaultRoomId: 'club-spy-werewolf',
    category: 'voice_party',
  },
  {
    id: 'oh_my_card',
    title: 'Oh My Card',
    subtitle: 'Color & +2 Action Cards',
    gradient: 'from-teal-600 via-emerald-700 to-slate-900',
    defaultRoomId: 'club-cinema-royal',
    category: 'board_cards',
  },
  {
    id: 'quiz_battle',
    title: 'Quiz Battle',
    subtitle: 'Live Hindi & GK Quiz',
    gradient: 'from-orange-600 via-rose-700 to-slate-900',
    defaultRoomId: 'club-official-voice',
    category: 'brain_speed',
  },
  {
    id: 'color_arena',
    title: 'Color Arena',
    subtitle: 'Virtual IOIS Coins Lucky Spin',
    gradient: 'from-rose-600 via-pink-700 to-slate-900',
    defaultRoomId: 'club-cinema-royal',
    category: 'board_cards',
  },
  {
    id: 'tic_tac_toe',
    title: 'Tic-Tac-Toe',
    subtitle: '1v1 Classic Grid',
    gradient: 'from-emerald-600 via-teal-700 to-slate-900',
    defaultRoomId: 'club-official-voice',
    category: 'board_cards',
  },
  {
    id: 'reflex_math',
    title: 'Speed Math',
    subtitle: '25s Live Brain Sprint',
    gradient: 'from-sky-600 via-blue-700 to-slate-900',
    defaultRoomId: 'club-official-voice',
    category: 'brain_speed',
  },
];

export const GamingPartyHub: React.FC<GamingPartyHubProps> = ({
  currentUser,
  onUserUpdated,
  onOpenFreeRegister,
  onOpenPaidRegister,
  onOpenLogin,
  onOpenPublicProfile,
  initialRoomTarget,
}) => {
  const [hydratedMember, setHydratedMember] = useState<UserProfile | null>(() => getCurrentUser());

  useEffect(() => {
    let active = true;
    hydrateCurrentUserAsync().then((u) => {
      if (active && u) setHydratedMember(u);
    });
    return () => {
      active = false;
    };
  }, [currentUser?.userId]);

  const effectiveUser: UserProfile | null = useMemo(() => {
    if (currentUser?.userId) return currentUser;
    if (hydratedMember?.userId) return hydratedMember;
    if (isAdminLoggedIn()) {
      return {
        ...OFFICIAL_ROOT_SPONSOR_USER,
        fullName: 'IOIS Official Admin Host',
      };
    }
    return null;
  }, [currentUser, hydratedMember]);

  const [playerStats, setPlayerStats] = useState<GamerProgressClient | null>(null);
  const prevHubStatsRef = useRef<GamerProgressClient | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryClient[]>([]);
  const [roomsList, setRoomsList] = useState<PartyRoomSummaryClient[]>([]);
  const [activeRoom, setActiveRoom] = useState<PartyRoomDetailClient | null>(null);
  const [tasks, setTasks] = useState<DailyTaskItem[]>([]);
  const [missionMilestones, setMissionMilestones] = useState<DailyMissionMilestone[]>([]);
  const [missionResetAt, setMissionResetAt] = useState<string>('');
  const [giftsCatalog, setGiftsCatalog] = useState<Record<string, PartyGiftMeta>>({});
  const [catalogStats, setCatalogStats] = useState<{
    totalLivePlayers: number;
    totalRooms: number;
    activeByGame: Record<string, { activePlayers: number; liveRooms: number }>;
  } | null>(null);
  const [externalGames, setExternalGames] = useState<
    Array<{
      id: number;
      title: string;
      thumbnail: string;
      shortDescription: string;
      genre: string;
      platform: string;
      gameUrl: string;
    }>
  >([]);
  const [canDailyCheckIn, setCanDailyCheckIn] = useState(false);
  const [canDailySpin, setCanDailySpin] = useState(false);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [voiceGuideOn, setVoiceGuideOn] = useState<boolean>(true);
  const [hubConfetti, setHubConfetti] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);

  const [viewMode, setViewMode] = useState<'lobby' | 'arena' | 'rooms'>('lobby');
  const [lobbyCategory, setLobbyCategory] = useState<LobbyCategory>('all');
  const [exploreSearch, setExploreSearch] = useState<string>('');
  const [selectedGameId, setSelectedGameId] = useState<PartyGameId>('draw_guess');
  const [activeModal, setActiveModal] = useState<PlayModalKind>(null);
  const [ecoModal, setEcoModal] = useState<EcosystemModalKind>(null);
  const [ecoBootstrap, setEcoBootstrap] = useState<EcosystemBootstrapResponse | null>(null);
  const [editProfileState, setEditProfileState] = useState<{
    isOpen: boolean;
    subView: EditProfileSubView;
  }>({ isOpen: false, subView: 'menu' });
  const [selectedProfile, setSelectedProfile] = useState<LeaderboardEntryClient | null>(null);

  // Live Game Ephemeral State
  const [drawSecretWord, setDrawSecretWord] = useState<string | null>(null);
  const [liveStrokes, setLiveStrokes] = useState<DrawStroke[]>([]);
  const [spySecret, setSpySecret] = useState<{ word: string; role: 'spy' | 'civilian' } | null>(null);
  const [werewolfRole, setWerewolfRole] = useState<{
    role: 'killer' | 'detective' | 'crewmate';
    seatNo: number;
  } | null>(null);

  // Audio / Mic & Gift Rocket FX
  const [micActive, setMicActive] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [connectedAudioPeers, setConnectedAudioPeers] = useState(0);
  const [activeGiftFx, setActiveGiftFx] = useState<{
    id: string;
    sender: string;
    icon: string;
    label: string;
    combo: number;
  } | null>(null);
  const giftComboRef = useRef<{ key: string; count: number; lastAt: number }>({
    key: '',
    count: 0,
    lastAt: 0,
  });
  const giftFxTimerRef = useRef<number | null>(null);
  const [liveRoomEffects, setLiveRoomEffects] = useState<RoomLiveEffect[]>([]);
  const [musicVolume, setMusicVolume] = useState<number>(0.28);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // Room Create & Invite Join Form
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomTheme, setNewRoomTheme] = useState<RoomThemeId>('starry_castle');
  const [newRoomMode, setNewRoomMode] = useState<'Normal' | 'Acquaint' | 'Auction' | 'Video' | 'Games'>('Normal');
  const [newRoomPrivate, setNewRoomPrivate] = useState(false);
  const pendingRoomModeRef = useRef<'Normal' | 'Acquaint' | 'Auction' | 'Video' | 'Games' | null>(null);
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const arenaWalletRef = useRef<HTMLDivElement | null>(null);
  const wsQueueRef = useRef<Array<{ event: string; payload: any }>>([]);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const makingOfferRef = useRef<Set<string>>(new Set());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadIntervalRef = useRef<number | null>(null);
  const wasSpeakingRef = useRef<boolean>(false);
  const lastVoiceMsRef = useRef<number>(0);
  const lastSentLevelRef = useRef<number>(0);
  const lastSentLevelAtRef = useRef<number>(0);
  const effectiveUidRef = useRef<string>('');
  const micMutedRef = useRef<boolean>(false);
  const speakerEnabledRef = useRef<boolean>(true);
  const lastHandledTargetRef = useRef<string | null>(null);
  const lastWsJoinedTargetRef = useRef<string | null>(null);
  const pendingLaunchGameRef = useRef<PartyGameId | null>(null);
  const bootstrapInFlightRef = useRef<boolean>(false);
  const ecoFullLoadedRef = useRef<boolean>(false);
  const ecoFullLoadingRef = useRef<boolean>(false);
  const [arenaSlowLoad, setArenaSlowLoad] = useState(false);
  const [arenaRetryNonce, setArenaRetryNonce] = useState(0);

  useEffect(() => {
    effectiveUidRef.current = (effectiveUser?.userId || '').trim().toUpperCase();
  }, [effectiveUser?.userId]);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    speakerEnabledRef.current = speakerEnabled;
    audioElsRef.current.forEach((audioEl) => {
      audioEl.muted = !speakerEnabled;
      if (speakerEnabled) {
        audioEl.play().catch(() => {});
      }
    });
  }, [speakerEnabled]);

  useEffect(() => {
    const ms = activeRoom?.mediaState;
    if (viewMode === 'arena' && ms && ms.mode === 'music' && ms.playing && speakerEnabled) {
      syncPartyMusicEngine({
        trackId: ms.trackId,
        playing: true,
        updatedAt: ms.updatedAt,
        volume: musicVolume,
      });
    } else {
      stopPartyMusicLoop();
    }
  }, [
    viewMode,
    activeRoom?.mediaState?.mode,
    activeRoom?.mediaState?.trackId,
    activeRoom?.mediaState?.playing,
    activeRoom?.mediaState?.updatedAt,
    speakerEnabled,
    musicVolume,
  ]);

  useEffect(() => {
    return () => {
      stopPartyMusicLoop();
    };
  }, []);

  const syncProgressToUser = useCallback(
    (prog: GamerProgressClient) => {
      const prev = prevHubStatsRef.current;
      const prevCoins = prev && prev.userId?.toUpperCase() === prog.userId?.toUpperCase() ? Number(prev.coins ?? 0) : undefined;
      const nextCoins = Number(prog.coins ?? 0);
      if (prev && prev.userId?.toUpperCase() === prog.userId?.toUpperCase()) {
        emitStatsRewardDiff(prev, prog, `Left: ${nextCoins.toLocaleString()} Gold`);
      }
      emitBalanceSync({
        userId: prog.userId,
        coins: nextCoins,
        delta: prevCoins !== undefined && nextCoins !== prevCoins ? nextCoins - prevCoins : undefined,
        xp: prog.xp,
        level: prog.level,
        charms: prog.charms,
        tokens: prog.tokens,
        lastWeeklyClaimDate: prog.lastWeeklyClaimDate,
        weeklyStreakDay: prog.weeklyStreakDay,
        progress: prog,
      });
      prevHubStatsRef.current = prog;
      setPlayerStats(prog);
      if (
        currentUser &&
        onUserUpdated &&
        currentUser.userId?.toUpperCase() === prog.userId?.toUpperCase()
      ) {
        onUserUpdated({
          ...currentUser,
          fullName: prog.fullName || currentUser.fullName,
          photoUrl: prog.photoUrl ?? currentUser.photoUrl,
          gender: prog.gender ?? currentUser.gender,
          dob: prog.birthday ?? currentUser.dob,
          country: prog.country ?? currentUser.country,
          bio: prog.bio ?? currentUser.bio,
          signature: prog.signature ?? currentUser.signature,
          priceTagFlowers: prog.priceTagFlowers ?? currentUser.priceTagFlowers,
          friendRequiresGift: prog.friendRequiresGift ?? currentUser.friendRequiresGift,
          activeTitle: prog.activeTitle ?? currentUser.activeTitle,
          profileStyle: prog.profileStyle ?? currentUser.profileStyle,
          luckyId: prog.luckyId ?? currentUser.luckyId,
          onboardingDone: prog.onboardingDone ?? currentUser.onboardingDone,
          gamerStats: {
            ...(currentUser.gamerStats || {}),
            ...prog,
          },
        });
      }
    },
    [currentUser, onUserUpdated]
  );

  const showToast = useCallback((msg: string) => {
    setNoticeBanner(msg);
    setTimeout(() => setNoticeBanner((cur) => (cur === msg ? null : cur)), 3800);
  }, []);

  const triggerHubConfetti = useCallback(() => {
    setHubConfetti(true);
    window.setTimeout(() => setHubConfetti(false), 2100);
  }, []);

  const triggerGiftFx = useCallback((sender: string, icon: string, label: string) => {
    const now = Date.now();
    const key = `${sender.trim().toLowerCase()}|${label.trim().toLowerCase()}`;
    const prev = giftComboRef.current;
    const combo = prev.key === key && now - prev.lastAt <= 4500 ? prev.count + 1 : 1;
    giftComboRef.current = { key, count: combo, lastAt: now };

    setActiveGiftFx({
      id: `gfx-${now}-${combo}`,
      sender,
      icon,
      label,
      combo,
    });
    if (combo >= 2) {
      soundFx.tone(620 + Math.min(combo, 10) * 55, 0.14, 'triangle');
    } else {
      soundFx.gift();
    }
    if (giftFxTimerRef.current !== null) {
      window.clearTimeout(giftFxTimerRef.current);
    }
    giftFxTimerRef.current = window.setTimeout(() => {
      setActiveGiftFx(null);
      giftFxTimerRef.current = null;
    }, 3000);
  }, []);

  const refreshConnectedPeerCount = useCallback(() => {
    let active = 0;
    peersRef.current.forEach((pc) => {
      if (pc.connectionState === 'connected' || pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
        active++;
      }
    });
    setConnectedAudioPeers(active);
  }, []);

  const closePeerConnection = useCallback((peerUid: string) => {
    const key = peerUid.toUpperCase();
    makingOfferRef.current.delete(key);
    const pc = peersRef.current.get(key);
    if (pc) {
      try {
        pc.close();
      } catch {}
      peersRef.current.delete(key);
    }
    const audioEl = audioElsRef.current.get(key);
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.srcObject = null;
      } catch {}
      audioElsRef.current.delete(key);
    }
    pendingIceRef.current.delete(key);
    refreshConnectedPeerCount();
  }, [refreshConnectedPeerCount]);

  const stopLocalMicPipeline = useCallback(() => {
    if (vadIntervalRef.current !== null) {
      window.clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (wasSpeakingRef.current) {
      const myUid = effectiveUidRef.current;
      if (myUid) {
        setActiveRoom((prev) =>
          prev
            ? {
                ...prev,
                seats: prev.seats.map((s) =>
                  s.userId?.toUpperCase() === myUid ? { ...s, speaking: false, audioLevel: 0 } : s
                ),
              }
            : prev
        );
      }
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ event: 'voice:speaking', payload: { speaking: false, audioLevel: 0 } })
        );
      }
    }
    wasSpeakingRef.current = false;
    lastVoiceMsRef.current = 0;
    lastSentLevelRef.current = 0;
    peersRef.current.forEach((pc) => {
      pc.getSenders().forEach((sender) => {
        if (sender.track?.kind === 'audio') {
          try {
            pc.removeTrack(sender);
          } catch {}
        }
      });
    });
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setMicActive(false);
    setMicLevel(0);
  }, []);

  const stopVoicePipeline = useCallback(() => {
    stopLocalMicPipeline();
    Array.from(peersRef.current.keys()).forEach((k) => closePeerConnection(k));
    setConnectedAudioPeers(0);
  }, [closePeerConnection, stopLocalMicPipeline]);

  const unlockRoomAudio = useCallback(() => {
    audioElsRef.current.forEach((audioEl) => {
      audioEl.muted = !speakerEnabledRef.current;
      if (speakerEnabledRef.current) {
        audioEl.play().catch(() => {});
      }
    });
  }, []);

  const createOrGetPeerConnection = useCallback((peerUid: string): RTCPeerConnection => {
    const key = peerUid.toUpperCase();
    const existing = peersRef.current.get(key);
    if (existing && existing.signalingState !== 'closed') {
      if (localStreamRef.current) {
        const hasAudioSender = existing.getSenders().some((s) => s.track?.kind === 'audio');
        if (!hasAudioSender) {
          localStreamRef.current.getAudioTracks().forEach((track) => {
            existing.addTrack(track, localStreamRef.current!);
          });
        }
      }
      return existing;
    }
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    });
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }
    pc.onicecandidate = (ev) => {
      if (ev.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            event: 'rtc:ice',
            payload: { targetUserId: key, candidate: ev.candidate.toJSON() },
          })
        );
      }
    };
    pc.ontrack = (ev) => {
      const [stream] = ev.streams;
      if (!stream) return;
      let audioEl = audioElsRef.current.get(key);
      if (!audioEl) {
        audioEl = new Audio();
        audioEl.autoplay = true;
        (audioEl as any).playsInline = true;
        audioElsRef.current.set(key, audioEl);
      }
      audioEl.muted = !speakerEnabledRef.current;
      audioEl.srcObject = stream;
      audioEl.play().catch(() => {});
      refreshConnectedPeerCount();
    };
    pc.onconnectionstatechange = () => {
      refreshConnectedPeerCount();
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        closePeerConnection(key);
      }
    };
    pc.oniceconnectionstatechange = () => {
      refreshConnectedPeerCount();
    };
    peersRef.current.set(key, pc);
    return pc;
  }, [closePeerConnection, refreshConnectedPeerCount]);

  const renegotiatePeer = useCallback(async (peerUid: string) => {
    const key = peerUid.toUpperCase();
    const pc = peersRef.current.get(key);
    if (!pc || pc.signalingState === 'closed') return;
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    try {
      makingOfferRef.current.add(key);
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      if (pc.signalingState !== 'stable') return;
      await pc.setLocalDescription(offer);
      wsRef.current.send(
        JSON.stringify({
          event: 'rtc:offer',
          payload: { targetUserId: key, sdp: pc.localDescription },
        })
      );
    } catch {
      // ignore negotiation retry
    } finally {
      makingOfferRef.current.delete(key);
    }
  }, []);

  const startVoiceActivityDetection = useCallback((stream: MediaStream) => {
    if (vadIntervalRef.current !== null) {
      window.clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioCtxRef.current = ctx;

      const buffer = new Uint8Array(analyser.frequencyBinCount);
      vadIntervalRef.current = window.setInterval(() => {
        const now = Date.now();
        const myUid = effectiveUidRef.current;
        if (micMutedRef.current) {
          setMicLevel(0);
          if (wasSpeakingRef.current) {
            wasSpeakingRef.current = false;
            lastVoiceMsRef.current = 0;
            lastSentLevelRef.current = 0;
            if (myUid) {
              setActiveRoom((prev) =>
                prev
                  ? {
                      ...prev,
                      seats: prev.seats.map((s) =>
                        s.userId?.toUpperCase() === myUid ? { ...s, speaking: false, audioLevel: 0 } : s
                      ),
                    }
                  : prev
              );
            }
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(
                JSON.stringify({ event: 'voice:speaking', payload: { speaking: false, audioLevel: 0 } })
              );
            }
          }
          return;
        }
        analyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) sum += buffer[i];
        const avg = sum / Math.max(1, buffer.length);
        const pct = Math.min(100, Math.round((avg / 60) * 100));
        setMicLevel(pct);
        if (avg > 12) {
          lastVoiceMsRef.current = now;
        }
        const speaking = avg > 12 || (lastVoiceMsRef.current > 0 && now - lastVoiceMsRef.current < 450);
        const nextAudioLevel = speaking ? Math.max(16, pct) : 0;
        const stateFlipped = speaking !== wasSpeakingRef.current;
        const levelDelta =
          speaking &&
          now - lastSentLevelAtRef.current >= 240 &&
          Math.abs(nextAudioLevel - lastSentLevelRef.current) >= 18;

        if (stateFlipped || levelDelta) {
          wasSpeakingRef.current = speaking;
          lastSentLevelRef.current = nextAudioLevel;
          lastSentLevelAtRef.current = now;

          if (myUid) {
            setActiveRoom((prev) =>
              prev
                ? {
                    ...prev,
                    seats: prev.seats.map((s) =>
                      s.userId?.toUpperCase() === myUid
                        ? {
                            ...s,
                            speaking,
                            audioLevel: nextAudioLevel,
                            lastSpokeAt: speaking ? now : s.lastSpokeAt,
                          }
                        : s
                    ),
                  }
                : prev
            );
          }

          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({
                event: 'voice:speaking',
                payload: { speaking, audioLevel: nextAudioLevel },
              })
            );
          }
        }
      }, 140);
    } catch {
      // ignore if AudioContext blocked
    }
  }, []);

  // 1. Initial REST Bootstrap & Live Catalog Sync (lite ecosystem payload + visibility-aware polling)
  const loadBootstrap = useCallback(async () => {
    if (bootstrapInFlightRef.current) return;
    bootstrapInFlightRef.current = true;
    try {
      const params = new URLSearchParams();
      if (effectiveUser?.userId) params.set('userId', effectiveUser.userId);
      if (effectiveUser?.fullName) params.set('fullName', effectiveUser.fullName);
      if (effectiveUser?.username) params.set('username', effectiveUser.username);
      const q = params.toString() ? `?${params.toString()}` : '';
      const [bootRes, catRes, ecoRes] = await Promise.all([
        fetch(`/api/gaming/bootstrap${q}`, {
          headers: { ...getAuthHeaders(false) },
          credentials: 'include',
        }),
        fetch('/api/gaming/catalog').catch(() => null),
        fetchEcosystemBootstrap(effectiveUser?.userId, { lite: true }).catch(() => null),
      ]);
      const data = await bootRes.json();
      if (data?.success) {
        if (data.leaderboard) setLeaderboard(data.leaderboard);
        if (data.rooms) setRoomsList(data.rooms);
        if (data.playerStats) {
          const prev = prevHubStatsRef.current;
          if (
            prev &&
            prev.userId?.toUpperCase() === data.playerStats.userId?.toUpperCase()
          ) {
            emitStatsRewardDiff(prev, data.playerStats, 'Coins & XP Updated!');
          }
          prevHubStatsRef.current = data.playerStats;
          setPlayerStats(data.playerStats);
        }
        if (data.tasks) setTasks(data.tasks);
        if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
        if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
        if (data.gifts) setGiftsCatalog(data.gifts);
        setCanDailyCheckIn(Boolean(data.canDailyCheckIn));
        setCanDailySpin(Boolean(data.canDailySpin));
      }
      if (catRes && catRes.ok) {
        const cat = await catRes.json();
        if (cat?.success) {
          setCatalogStats({
            totalLivePlayers: Number(cat.totalLivePlayers || 0),
            totalRooms: Number(cat.totalRooms || 0),
            activeByGame: cat.activeByGame || {},
          });
        }
      }
      if (ecoRes && ecoRes.success) {
        setEcoBootstrap((prev) =>
          prev && ecoFullLoadedRef.current
            ? { ...prev, playerStats: ecoRes.playerStats || prev.playerStats }
            : ecoRes
        );
      }
    } catch {
      // ignore offline
    } finally {
      bootstrapInFlightRef.current = false;
    }
  }, [effectiveUser?.userId, effectiveUser?.fullName, effectiveUser?.username]);

  useEffect(() => {
    if (!effectiveUser?.userId) return;
    loadBootstrap();
    const onVisibility = () => {
      if (!document.hidden) void loadBootstrap();
    };
    const timer = window.setInterval(() => {
      if (!document.hidden) void loadBootstrap();
    }, 45000);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [effectiveUser?.userId, effectiveUser?.gamerStats?.lastWeeklyClaimDate, loadBootstrap]);

  // Lazy-load the full 186 KB ecosystem catalog only when an ecosystem modal is actually opened
  useEffect(() => {
    if (!ecoModal || !effectiveUser?.userId || ecoFullLoadedRef.current || ecoFullLoadingRef.current) return;
    let active = true;
    ecoFullLoadingRef.current = true;
    fetchEcosystemBootstrap(effectiveUser.userId)
      .then((fullRes) => {
        if (active && fullRes?.success) {
          ecoFullLoadedRef.current = true;
          setEcoBootstrap(fullRes);
        }
      })
      .catch(() => {})
      .finally(() => {
        ecoFullLoadingRef.current = false;
      });
    return () => {
      active = false;
    };
  }, [ecoModal, effectiveUser?.userId]);

  useEffect(() => {
    if (viewMode !== 'rooms' || externalGames.length > 0) return;
    let active = true;
    fetch('/api/gaming/live-external-games')
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.games)) {
          setExternalGames(data.games.slice(0, 8));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [viewMode, externalGames.length]);

  // 2. Real-time WebSocket Connection on /ws/party with Auto-Reconnect & Send Queue
  useEffect(() => {
    if (!effectiveUser?.userId) return;
    let disposed = false;
    let reconnectTimer: number | null = null;

    const connectWs = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${protocol}://${window.location.host}/ws/party`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            event: 'auth:hello',
            payload: {
              userId: effectiveUser.userId,
              fullName: effectiveUser.fullName,
              username: effectiveUser.username,
              photoUrl: effectiveUser.photoUrl,
            },
          })
        );
        if (wsQueueRef.current.length > 0) {
          const queued = [...wsQueueRef.current];
          wsQueueRef.current = [];
          for (const msg of queued) {
            ws.send(JSON.stringify(msg));
          }
        }
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data));
          const { event, payload } = msg;

          if (event === 'rooms:list' && payload?.rooms) {
            setRoomsList(payload.rooms);
          } else if (event === 'leaderboard:update' && payload?.leaderboard) {
            setLeaderboard(payload.leaderboard);
          } else if (event === 'player:growth' && payload?.progress) {
            const prev = prevHubStatsRef.current;
            if (prev && prev.userId?.toUpperCase() === payload.progress.userId?.toUpperCase()) {
              emitStatsRewardDiff(
                prev,
                payload.progress,
                payload.leveledUp
                  ? `Level Up! Lv.${payload.progress.level} Unlocked`
                  : 'Coins & XP Earned!',
                { variant: payload.leveledUp ? 'jackpot' : 'coin' }
              );
            }
            prevHubStatsRef.current = payload.progress;
            setPlayerStats(payload.progress);
            if (currentUser && onUserUpdated && currentUser.userId?.toUpperCase() === payload.progress.userId?.toUpperCase()) {
              onUserUpdated({
                ...currentUser,
                gamerStats: {
                  ...(currentUser.gamerStats || {}),
                  ...payload.progress,
                },
              });
            }
            if (Array.isArray(payload.tasks)) setTasks(payload.tasks);
            if (Array.isArray(payload.milestones)) setMissionMilestones(payload.milestones);
            if (payload.missionResetAt) setMissionResetAt(payload.missionResetAt);
            if (payload.leveledUp) {
              soundFx.levelUp();
              triggerHubConfetti();
              showToast(`🎉 Level Up! आप Lv.${payload.progress.level} (${payload.progress.rankTitle}) बन गए!`);
            }
          } else if (event === 'coins:updated' && payload) {
            if (payload.progress) {
              syncProgressToUser(payload.progress);
            } else if (Number(payload.amount || 0) > 0) {
              const amt = Number(payload.amount || 0);
              triggerRewardCelebration({
                goldDelta: amt,
                silverDelta: 0,
                diamondDelta: 0,
                familyDelta: 0,
                sourceLabel: 'IOIS Coins Credited!',
                variant: 'transfer',
              });
              void loadBootstrap();
            }
            if (payload.type === 'buy_rejected' && payload.reason) {
              showToast(`⚠️ Payment Note: ${payload.reason}`);
            }
          } else if (event === 'room:state' || event === 'room:created') {
            const detail = payload as PartyRoomDetailClient;
            setActiveRoom(detail);
            setLiveStrokes(detail.gameState?.drawGuess?.strokes || []);
            if (detail.gameState?.activeGame !== 'draw_guess') setDrawSecretWord(null);
            if (detail.gameState?.activeGame !== 'whos_spy') setSpySecret(null);
            if (detail.gameState?.activeGame !== 'space_werewolf') setWerewolfRole(null);
            if (event === 'room:created' && pendingRoomModeRef.current && effectiveUser?.userId) {
              const targetMode = pendingRoomModeRef.current;
              pendingRoomModeRef.current = null;
              if (targetMode !== 'Normal') {
                void updateRoomModeApi(detail.roomId, effectiveUser.userId, { roomMode: targetMode }).catch(() => {});
              }
            }
            if (pendingLaunchGameRef.current) {
              const toLaunch = pendingLaunchGameRef.current;
              pendingLaunchGameRef.current = null;
              if (detail.gameState?.activeGame !== toLaunch || detail.gameState?.status === 'idle') {
                ws.send(JSON.stringify({ event: 'game:start', payload: { gameType: toLaunch } }));
              }
            }
          } else if (event === 'draw:stroke' && payload?.stroke) {
            setLiveStrokes((prev) => [...prev, payload.stroke]);
          } else if (event === 'draw:secret' && payload?.secretWord) {
            setDrawSecretWord(payload.secretWord);
          } else if (event === 'spy:secret' && payload?.word) {
            setSpySecret({ word: payload.word, role: payload.role });
          } else if (event === 'werewolf:identity' && payload?.role) {
            setWerewolfRole({ role: payload.role, seatNo: payload.seatNo });
          } else if (event === 'chat:message' && payload) {
            setActiveRoom((prev) =>
              prev ? { ...prev, messages: [...prev.messages.slice(-59), payload] } : prev
            );
            if (payload.type === 'gift') {
              triggerGiftFx(payload.fullName, payload.giftIcon || '🚀', payload.giftLabel || 'Party Gift');
            }
          } else if (event === 'media:sync' && payload?.mediaState) {
            setActiveRoom((prev) =>
              prev ? { ...prev, mediaState: payload.mediaState } : prev
            );
          } else if (event === 'room:effect' && payload?.id) {
            const fx = payload as RoomLiveEffect;
            setLiveRoomEffects((prev) => [...prev.slice(-5), fx]);
            soundFx.pop();
            if (fx.effectType === 'confetti') {
              triggerHubConfetti();
            }
            window.setTimeout(() => {
              setLiveRoomEffects((prev) => prev.filter((item) => item.id !== fx.id));
            }, 3000);
          } else if (event === 'voice:speaking' && payload?.userId) {
            const targetUid = String(payload.userId).trim().toUpperCase();
            const nextSpeaking = Boolean(payload.speaking);
            const nextLevel =
              typeof payload.audioLevel === 'number'
                ? payload.audioLevel
                : nextSpeaking
                ? 65
                : 0;
            const nextSpokeAt = Number(payload.lastSpokeAt || Date.now());
            setActiveRoom((prev) =>
              prev
                ? {
                    ...prev,
                    seats: prev.seats.map((s) =>
                      s.userId && s.userId.toUpperCase() === targetUid
                        ? {
                            ...s,
                            speaking: nextSpeaking && !s.muted,
                            audioLevel: nextSpeaking && !s.muted ? nextLevel : 0,
                            lastSpokeAt: nextSpeaking ? nextSpokeAt : s.lastSpokeAt,
                          }
                        : s
                    ),
                  }
                : prev
            );
          } else if (event === 'companion:voice' && payload?.text) {
            if (speakerEnabledRef.current) {
              void playCompanionVoice(String(payload.text), {
                voicePreset: payload.voicePreset || 'Zephyr',
                speakerName: payload.fullName,
                ageGroup: payload.ageGroup || '19 yrs',
              });
            }
          } else if (event === 'rtc:offer' && payload?.fromUserId && payload?.sdp) {
            const myUid = effectiveUser.userId.toUpperCase();
            const fromUid = String(payload.fromUserId).toUpperCase();
            const polite = myUid > fromUid;
            (async () => {
              try {
                const pc = createOrGetPeerConnection(fromUid);
                const offerCollision = makingOfferRef.current.has(fromUid) || pc.signalingState !== 'stable';
                if (offerCollision && !polite) {
                  return;
                }
                if (offerCollision) {
                  await pc.setLocalDescription({ type: 'rollback' } as any).catch(() => {});
                }
                await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
                const queued = pendingIceRef.current.get(fromUid) || [];
                for (const cand of queued) {
                  await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
                }
                pendingIceRef.current.delete(fromUid);
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                if (ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ event: 'rtc:answer', payload: { targetUserId: fromUid, sdp: pc.localDescription } }));
                }
              } catch {
                // ignore signaling glitch
              }
            })();
          } else if (event === 'rtc:answer' && payload?.fromUserId && payload?.sdp) {
            const fromUid = String(payload.fromUserId).toUpperCase();
            (async () => {
              try {
                const pc = peersRef.current.get(fromUid);
                if (!pc) return;
                if (pc.signalingState === 'have-local-offer') {
                  await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
                  const queued = pendingIceRef.current.get(fromUid) || [];
                  for (const cand of queued) {
                    await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
                  }
                  pendingIceRef.current.delete(fromUid);
                }
              } catch {
                // ignore
              }
            })();
          } else if (event === 'rtc:ice' && payload?.fromUserId && payload?.candidate) {
            const fromUid = String(payload.fromUserId).toUpperCase();
            const pc = peersRef.current.get(fromUid);
            if (pc && pc.remoteDescription) {
              pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
            } else {
              const list = pendingIceRef.current.get(fromUid) || [];
              list.push(payload.candidate);
              pendingIceRef.current.set(fromUid, list.slice(-24));
            }
          } else if (event === 'error:notice' && payload?.message) {
            showToast(payload.message);
          }
        } catch {
          // ignore parse errors
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connectWs, 2200);
        }
      };
    };

    connectWs();

    return () => {
      disposed = true;
      setWsConnected(false);
      lastWsJoinedTargetRef.current = null;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }
      stopVoicePipeline();
    };
  }, [effectiveUser?.userId, effectiveUser?.fullName, effectiveUser?.username, effectiveUser?.photoUrl, showToast, triggerGiftFx, createOrGetPeerConnection, stopVoicePipeline, triggerHubConfetti]);

  // Show a retry option only if entering an arena ever takes longer than 2.5s
  useEffect(() => {
    if (viewMode !== 'arena' || activeRoom) {
      setArenaSlowLoad(false);
      return;
    }
    const timer = window.setTimeout(() => setArenaSlowLoad(true), 2500);
    return () => window.clearTimeout(timer);
  }, [viewMode, activeRoom, arenaRetryNonce]);

  // Apply deep-link room/game targets immediately via REST without blocking on WebSocket handshake
  useEffect(() => {
    if (!initialRoomTarget) return;
    const clean = initialRoomTarget.trim();
    if (!clean) return;

    const alreadyHandledRest = lastHandledTargetRef.current === clean;
    const ws = wsRef.current;
    const wsOpen = Boolean(ws && ws.readyState === WebSocket.OPEN);

    if (clean === 'rooms') {
      if (!alreadyHandledRest) {
        lastHandledTargetRef.current = clean;
        setViewMode('rooms');
      }
      return;
    }

    if (clean.startsWith('modal:')) {
      if (!alreadyHandledRest) {
        lastHandledTargetRef.current = clean;
        const modalKey = clean.slice('modal:'.length);
        if (['vip', 'bag', 'titles', 'badges', 'family', 'church', 'my_home', 'gift_wall', 'gift_send'].includes(modalKey)) {
          setEcoModal(modalKey as EcosystemModalKind);
        } else if (modalKey === 'shop') {
          setEcoModal('shop');
        } else if (modalKey) {
          setActiveModal(modalKey as PlayModalKind);
        }
      }
      return;
    }

    if (clean.startsWith('game:')) {
      const rest = clean.slice('game:'.length);
      const [gIdRaw, rIdRaw] = rest.split('@');
      const gId = (gIdRaw || 'draw_guess') as PartyGameId;
      const rId = rIdRaw || 'club-official-voice';

      setSelectedGameId(gId);
      pendingLaunchGameRef.current = gId;
      setViewMode('arena');
      if (effectiveUser?.userId && (!alreadyHandledRest || arenaRetryNonce > 0)) {
        lastHandledTargetRef.current = clean;
        // Hydrate immediately over REST so the room never stalls behind WS handshake
        void restJoinAndStart(rId, gId, { joinOnly: wsOpen && arenaRetryNonce === 0 });
      }
      if (wsOpen && lastWsJoinedTargetRef.current !== clean) {
        lastWsJoinedTargetRef.current = clean;
        ws!.send(JSON.stringify({ event: 'room:join', payload: { roomId: rId } }));
      }
      return;
    }

    const isRoomId = clean.startsWith('club-') || clean.startsWith('room-');
    setViewMode('arena');
    if (effectiveUser?.userId && (!alreadyHandledRest || arenaRetryNonce > 0)) {
      lastHandledTargetRef.current = clean;
      if (isRoomId) {
        void restJoinAndStart(clean, undefined, { joinOnly: true });
      }
    }
    if (wsOpen && lastWsJoinedTargetRef.current !== clean) {
      lastWsJoinedTargetRef.current = clean;
      ws!.send(
        JSON.stringify({
          event: 'room:join',
          payload: isRoomId ? { roomId: clean } : { inviteCode: clean.toUpperCase() },
        })
      );
    }
  }, [initialRoomTarget, wsConnected, arenaRetryNonce, effectiveUser?.userId]);

  useEffect(() => {
    const onOpenPlayModal = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        modal?: PlayModalKind;
        ecoModal?: EcosystemModalKind;
        editProfileSubView?: EditProfileSubView;
      }>).detail;
      if (detail?.modal) {
        setActiveModal(detail.modal);
      }
      if (detail?.ecoModal) {
        setEcoModal(detail.ecoModal);
      }
      if (detail?.editProfileSubView) {
        setEditProfileState({ isOpen: true, subView: detail.editProfileSubView });
      }
    };
    window.addEventListener('iois:open_play_modal', onOpenPlayModal);
    return () => window.removeEventListener('iois:open_play_modal', onOpenPlayModal);
  }, []);

  // Synchronize P2P WebRTC audio mesh for both seated speakers and room audience listeners
  useEffect(() => {
    const myUid = effectiveUser?.userId?.toUpperCase();
    if (!myUid || !activeRoom) return;

    const seatedUids = new Set(
      activeRoom.seats
        .map((s) => s.userId?.toUpperCase())
        .filter((u): u is string => Boolean(u && u !== myUid && !isCompanionClientUid(u)))
    );
    const allHumanParticipantUids = new Set(
      activeRoom.participants
        .map((p) => p.userId?.toUpperCase())
        .filter((u): u is string => Boolean(u && u !== myUid && !isCompanionClientUid(u)))
    );
    const amSeated = activeRoom.seats.some((s) => s.userId?.toUpperCase() === myUid);

    // Seated speakers connect to all human participants; audience listeners connect to seated human speakers
    const desiredPeerUids = amSeated ? allHumanParticipantUids : seatedUids;

    // Close peer connections no longer needed
    Array.from(peersRef.current.keys()).forEach((peerKey) => {
      if (!desiredPeerUids.has(peerKey)) {
        closePeerConnection(peerKey);
      }
    });

    // Deterministically initiate offer when myUid < peerKey
    desiredPeerUids.forEach((peerKey) => {
      if (myUid < peerKey && !peersRef.current.has(peerKey)) {
        (async () => {
          try {
            makingOfferRef.current.add(peerKey);
            const pc = createOrGetPeerConnection(peerKey);
            const offer = await pc.createOffer({ offerToReceiveAudio: true });
            await pc.setLocalDescription(offer);
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(
                JSON.stringify({
                  event: 'rtc:offer',
                  payload: { targetUserId: peerKey, sdp: pc.localDescription },
                })
              );
            }
          } catch {
            // ignore offer failure
          } finally {
            makingOfferRef.current.delete(peerKey);
          }
        })();
      }
    });
  }, [activeRoom, effectiveUser?.userId, micActive, closePeerConnection, createOrGetPeerConnection]);

  const sendWsEvent = useCallback((event: string, payload: any = {}) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, payload }));
    } else {
      wsQueueRef.current = [...wsQueueRef.current.slice(-19), { event, payload }];
    }
  }, []);

  const restJoinAndStart = useCallback(
    async (roomId: string, gameToStart?: PartyGameId, options?: { joinOnly?: boolean }) => {
      if (!effectiveUser?.userId) return;
      try {
        const joinRes = await fetch(`/api/gaming/rooms/${encodeURIComponent(roomId)}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
          credentials: 'include',
          body: JSON.stringify({
            userId: effectiveUser.userId,
            fullName: effectiveUser.fullName,
            username: effectiveUser.username,
            photoUrl: effectiveUser.photoUrl,
          }),
        });
        const joinData = await joinRes.json();
        if (joinData?.success && joinData.room) {
          setActiveRoom(joinData.room);
          setArenaSlowLoad(false);
        }
        if (gameToStart && !options?.joinOnly) {
          const startRes = await fetch(`/api/gaming/rooms/${encodeURIComponent(roomId)}/start-game`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
            credentials: 'include',
            body: JSON.stringify({
              userId: effectiveUser.userId,
              fullName: effectiveUser.fullName,
              gameType: gameToStart,
            }),
          });
          const startData = await startRes.json();
          if (startData?.success && startData.room) {
            setActiveRoom(startData.room);
            setArenaSlowLoad(false);
          }
        }
      } catch {
        // WS will sync once open
      }
    },
    [effectiveUser]
  );

  const dispatchStartGame = useCallback(
    async (gameType: PartyGameId) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        sendWsEvent('game:start', { gameType });
        return;
      }
      if (!activeRoom || !effectiveUser?.userId) return;
      try {
        const res = await fetch(`/api/gaming/rooms/${encodeURIComponent(activeRoom.roomId)}/start-game`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
          credentials: 'include',
          body: JSON.stringify({
            userId: effectiveUser.userId,
            fullName: effectiveUser.fullName,
            gameType,
          }),
        });
        const data = await res.json();
        if (data?.success && data.room) {
          setActiveRoom(data.room);
        } else if (data?.error) {
          showToast(data.error);
        }
      } catch {
        sendWsEvent('game:start', { gameType });
      }
    },
    [activeRoom, effectiveUser, sendWsEvent, showToast]
  );

  const dispatchGameAction = useCallback(
    async (action: string, payload: Record<string, any> = {}) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        sendWsEvent('game:action', { action, ...payload });
        return;
      }
      if (!activeRoom || !effectiveUser?.userId) return;
      try {
        const res = await fetch(`/api/gaming/rooms/${encodeURIComponent(activeRoom.roomId)}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
          credentials: 'include',
          body: JSON.stringify({
            userId: effectiveUser.userId,
            fullName: effectiveUser.fullName,
            action,
            ...payload,
          }),
        });
        const data = await res.json();
        if (data?.success && data.room) {
          setActiveRoom(data.room);
        } else if (data?.error) {
          showToast(data.error);
        }
      } catch {
        sendWsEvent('game:action', { action, ...payload });
      }
    },
    [activeRoom, effectiveUser, sendWsEvent, showToast]
  );

  // Join room & launch ANY game live over WebSocket (with instant REST API bridge)
  const openGameOrRoom = (item: GameCatalogItem) => {
    if (!effectiveUser) {
      showToast('खेलने के लिए कृपया Free Gamer (₹0) खाता बनाएं या Login करें!');
      onOpenFreeRegister();
      return;
    }

    const targetGame = item.id === 'party_club' ? 'mic_grab' : (item.id as PartyGameId);
    setSelectedGameId(targetGame);
    setViewMode('arena');

    if (effectiveUser?.userId && item.id !== 'party_club') {
      fetch('/api/gaming/recently-played', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: effectiveUser.userId, gameId: targetGame }),
      }).catch(() => {});
    }

    const isWsOpen = wsRef.current?.readyState === WebSocket.OPEN;
    if (!activeRoom || activeRoom.roomId !== item.defaultRoomId) {
      if (item.id !== 'party_club') {
        pendingLaunchGameRef.current = targetGame;
      }
      // Always hydrate room immediately over REST while WS joins in parallel
      void restJoinAndStart(
        item.defaultRoomId,
        item.id !== 'party_club' ? targetGame : undefined,
        { joinOnly: isWsOpen }
      );
      if (isWsOpen) {
        sendWsEvent('room:join', { roomId: item.defaultRoomId });
      }
    } else if (item.id !== 'party_club') {
      if (activeRoom.gameState?.activeGame !== targetGame || activeRoom.gameState?.status === 'idle') {
        dispatchStartGame(targetGame);
      }
    }
  };

  const handleJoinRoomById = (roomId?: string, inviteCode?: string) => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    const isWsOpen = wsRef.current?.readyState === WebSocket.OPEN;
    if (roomId) {
      // Immediate REST hydration so room opens instantaneously even if WS lags
      void restJoinAndStart(roomId, undefined, { joinOnly: true });
    }
    if (isWsOpen) {
      sendWsEvent('room:join', { roomId, inviteCode });
    } else if (!roomId) {
      sendWsEvent('room:join', { roomId, inviteCode });
    }
    setViewMode('arena');
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    pendingRoomModeRef.current = newRoomMode;
    sendWsEvent('room:create', {
      name: newRoomName.trim() || `${effectiveUser.fullName}'s Party Club`,
      theme: newRoomTheme,
      category: newRoomMode === 'Games' ? 'board_games' : 'voice_party',
      isPrivate: newRoomPrivate,
    });
    setNewRoomName('');
    setViewMode('arena');
  };

  const handleTakeSeat = async (seatIndex: number) => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    unlockRoomAudio();
    try {
      if (!localStreamRef.current && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        localStreamRef.current = stream;
        stream.getAudioTracks().forEach((tr) => (tr.enabled = !micMuted));
        setMicActive(true);
        startVoiceActivityDetection(stream);
        const renegotiateKeys: string[] = [];
        peersRef.current.forEach((pc, key) => {
          const hasSender = pc.getSenders().some((s) => s.track?.kind === 'audio');
          if (!hasSender) {
            stream.getAudioTracks().forEach((t) => pc.addTrack(t, stream));
            renegotiateKeys.push(key);
          }
        });
        renegotiateKeys.forEach((key) => {
          renegotiatePeer(key);
        });
      }
    } catch {
      // Proceed even if mic permission denied (text/stage mode works)
    }
    sendWsEvent('seat:take', { seatIndex, muted: micMuted });
  };

  const handleLeaveSeat = () => {
    stopLocalMicPipeline();
    sendWsEvent('seat:leave');
    Array.from(peersRef.current.keys()).forEach((key) => {
      renegotiatePeer(key);
    });
  };

  const handleToggleSpeaker = () => {
    setSpeakerEnabled((prev) => {
      const next = !prev;
      speakerEnabledRef.current = next;
      audioElsRef.current.forEach((audioEl) => {
        audioEl.muted = !next;
        if (next) audioEl.play().catch(() => {});
      });
      return next;
    });
  };

  const handleToggleMute = () => {
    const next = !micMuted;
    setMicMuted(next);
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((tr) => (tr.enabled = !next));
    }
    if (next) {
      if (wasSpeakingRef.current) {
        wasSpeakingRef.current = false;
        lastVoiceMsRef.current = 0;
        lastSentLevelRef.current = 0;
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({ event: 'voice:speaking', payload: { speaking: false, audioLevel: 0 } })
          );
        }
      }
      const myUid = effectiveUidRef.current;
      if (myUid) {
        setActiveRoom((prev) =>
          prev
            ? {
                ...prev,
                seats: prev.seats.map((s) =>
                  s.userId?.toUpperCase() === myUid ? { ...s, muted: true, speaking: false, audioLevel: 0 } : s
                ),
              }
            : prev
        );
      }
    }
    sendWsEvent('seat:mute', { muted: next });
  };

  const handleDailyCheckIn = async () => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    const res = await fetch('/api/gaming/daily-checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: effectiveUser.userId, fullName: effectiveUser.fullName }),
    });
    const data = await res.json();
    if (data?.success) {
      syncProgressToUser(data.progress);
      if (data.tasks) setTasks(data.tasks);
      if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
      if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
      setCanDailyCheckIn(false);
      const leftCoins = Number(data.remainingCoins ?? data.progress?.coins ?? 0);
      soundFx.coin();
      triggerHubConfetti();
      showToast(`🎁 Check-In Done! Balance: ${leftCoins.toLocaleString()} Gold`);
    } else if (data?.error) {
      soundFx.error();
      showToast(data.error);
    }
  };

  const handleDailySpin = async () => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return null;
    }
    try {
      const res = await fetch('/api/gaming/lucky-spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: effectiveUser.userId, fullName: effectiveUser.fullName }),
      });
      const data = await res.json();
      if (data?.success) {
        setCanDailySpin(false);
        window.setTimeout(() => {
          syncProgressToUser(data.progress);
          if (data.tasks) setTasks(data.tasks);
          if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
          if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
          if (data.leaderboard) setLeaderboard(data.leaderboard);
          showToast(`🎡 Lucky Spin: ${data.prize.label} जुड़ा!`);
        }, 3150);
        return {
          segmentIndex: data.segmentIndex,
          prize: data.prize,
          leveledUp: data.leveledUp,
        };
      } else if (data?.error) {
        showToast(data.error);
      }
    } catch {
      showToast('स्पिन करने में त्रुटि आई। पुनः प्रयास करें।');
    }
    return null;
  };

  const handleQuickPlay = () => {
    soundFx.pop();
    const hotRoom =
      [...roomsList].sort((a, b) => b.activePlayers - a.activePlayers)[0] || null;
    if (hotRoom) {
      const targetGame = (hotRoom.activeGame || 'draw_guess') as PartyGameId;
      setSelectedGameId(targetGame);
      handleJoinRoomById(hotRoom.roomId);
      showToast(`⚡ Quick Play: ${hotRoom.name} में प्रवेश!`);
    } else {
      openGameOrRoom(GAME_CATALOG[1]);
    }
  };

  const handleShareRoomInvite = (roomId: string, roomName: string, inviteCode?: string) => {
    const shareUrl = `${window.location.origin}/?room=${encodeURIComponent(
      inviteCode ? inviteCode : roomId
    )}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    soundFx.pop();
    showToast(`🔗 "${roomName}" का Invite Link कॉपी हो गया! दोस्तों को भेजें।`);
  };

  const handleFreeRefill = async () => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    const res = await fetch('/api/gaming/free-coin-refill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: effectiveUser.userId }),
    });
    const data = await res.json();
    if (data?.success) {
      syncProgressToUser(data.progress);
      const leftCoins = Number(data.progress?.coins ?? 0);
      soundFx.coin();
      showToast(`✨ +${data.addedCoins} Gold Added! Balance: ${leftCoins.toLocaleString()} Gold`);
    } else if (data?.error) {
      showToast(data.error);
    }
  };

  const handleClaimTask = async (taskId: string) => {
    if (!effectiveUser) return;
    const res = await fetch('/api/gaming/claim-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: effectiveUser.userId, taskId }),
    });
    const data = await res.json();
    if (data?.success) {
      syncProgressToUser(data.progress);
      setTasks(data.tasks);
      if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
      if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
      const leftCoins = Number(data.remainingCoins ?? data.progress?.coins ?? 0);
      const earnedCoins = Number(data.awardedCoins ?? 0);
      soundFx.win();
      triggerHubConfetti();
      showToast(
        earnedCoins > 0
          ? `🎉 +${earnedCoins} Gold Claimed! Balance: ${leftCoins.toLocaleString()} Gold`
          : `🎉 Task Claimed! Balance: ${leftCoins.toLocaleString()} Gold`
      );
    } else if (data?.error) {
      showToast(data.error);
    }
  };

  const handleClaimMilestone = async (milestoneId: string) => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    try {
      const res = await fetch('/api/gaming/missions/claim-milestone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: effectiveUser.userId, milestoneId }),
      });
      const data = await res.json();
      if (data?.success) {
        syncProgressToUser(data.progress);
        if (Array.isArray(data.tasks)) setTasks(data.tasks);
        if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
        if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
        const leftCoins = Number(data.remainingCoins ?? data.progress?.coins ?? 0);
        soundFx.win();
        triggerHubConfetti();
        showToast(`🎁 +${data.rewardCoins} Gold Chest! Balance: ${leftCoins.toLocaleString()} Gold`);
      } else if (data?.error) {
        soundFx.error();
        showToast(data.error);
      }
    } catch {
      showToast('बोनस चेस्ट क्लेम करने में त्रुटि आई।');
    }
  };

  const handleClaimAllMissions = async () => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    try {
      const res = await fetch('/api/gaming/missions/claim-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: effectiveUser.userId }),
      });
      const data = await res.json();
      if (data?.success) {
        syncProgressToUser(data.progress);
        if (Array.isArray(data.tasks)) setTasks(data.tasks);
        if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
        if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
        const leftCoins = Number(data.remainingCoins ?? data.progress?.coins ?? 0);
        soundFx.win();
        triggerHubConfetti();
        showToast(`🏆 +${data.totalCoinsEarned} Gold Claimed! Balance: ${leftCoins.toLocaleString()} Gold`);
      } else if (data?.error) {
        soundFx.error();
        showToast(data.error);
      }
    } catch {
      showToast('मिशन इनाम क्लेम करने में त्रुटि आई।');
    }
  };

  const handleMissionQuickAction = (actionType: MissionActionType) => {
    soundFx.pop();
    if (actionType === 'checkin') {
      if (canDailyCheckIn) {
        void handleDailyCheckIn();
      }
      return;
    }
    setActiveModal(null);
    if (actionType === 'gift') {
      setActiveModal('partner_gifts');
      return;
    }
    if (actionType === 'voice' || actionType === 'chat') {
      const voiceRoom = roomsList[0] || null;
      if (voiceRoom) {
        handleJoinRoomById(voiceRoom.roomId);
      } else {
        openGameOrRoom(GAME_CATALOG[0]);
      }
      return;
    }
    // 'games' or 'win' -> jump straight into KBC / Quick Play live match
    handleQuickPlay();
  };

  const handleSaveAvatar = async (preset: AvatarPreset, bio: string, partnerName: string) => {
    if (!effectiveUser) return;
    const res = await fetch('/api/gaming/avatar-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: effectiveUser.userId, avatarPreset: preset, bio, partnerName }),
    });
    const data = await res.json();
    if (data?.success) {
      syncProgressToUser(data.progress);
      loadBootstrap();
      soundFx.pop();
      showToast('✨ आपका 3D अवतार और प्रोफाइल कार्ड सेव हो गया!');
    }
  };

  const handleSoloReward = async (gameId: 'tile_connect' | 'reflex_math', score: number) => {
    if (!effectiveUser) return;
    const res = await fetch('/api/gaming/solo-reward', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: effectiveUser.userId, gameId, score }),
    });
    const data = await res.json();
    if (data?.success) {
      syncProgressToUser(data.progress);
      if (data.tasks) setTasks(data.tasks);
      if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
      if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
      if (data.leaderboard) setLeaderboard(data.leaderboard);
      soundFx.win();
      if (score >= 100) triggerHubConfetti();
      showToast(`🏆 +${data.xpEarned} XP और +${data.coinsEarned} IOIS Coins प्राप्त!`);
    }
  };

  const handleBuyShopItem = async (packId: string) => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    try {
      const res = await fetch('/api/gaming/shop/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: effectiveUser.userId, packId }),
      });
      const data = await res.json();
      if (data?.success && data.progress) {
        syncProgressToUser(data.progress);
        if (data.tasks) setTasks(data.tasks);
        soundFx.coin();
        triggerHubConfetti();
        showToast(`✅ ${data.packLabel} सफलतापूर्वक अनलॉक हो गया!`);
      } else if (data?.error) {
        soundFx.error();
        showToast(data.error);
      }
    } catch {
      showToast('खरीद पूरी नहीं हो पाई, कृपया पुनः प्रयास करें।');
    }
  };

  const handleSetRelationship = async (targetUserId: string, tag: RelationshipTag | null) => {
    if (!effectiveUser) {
      onOpenFreeRegister();
      return;
    }
    try {
      const res = await fetch('/api/gaming/relationship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: effectiveUser.userId, targetUserId, tag }),
      });
      const data = await res.json();
      if (data?.success && data.progress) {
        syncProgressToUser(data.progress);
        loadBootstrap();
        soundFx.pop();
        showToast(
          tag
            ? `💞 Relationship Tag "${tag}" सेट हो गया (+Charms)!`
            : 'Relationship Tag हटाया गया।'
        );
      } else if (data?.error) {
        showToast(data.error);
      }
    } catch {
      showToast('Relationship अपडेट करने में त्रुटि आई।');
    }
  };

  const unclaimedTasksCount = useMemo(
    () =>
      (canDailyCheckIn ? 1 : 0) +
      (canDailySpin ? 1 : 0) +
      tasks.filter((t) => t.completed && !t.claimed).length +
      missionMilestones.filter((m) => m.unlocked && !m.claimed).length,
    [canDailyCheckIn, canDailySpin, tasks, missionMilestones]
  );

  const filteredCatalog = useMemo(
    () => (lobbyCategory === 'all' ? GAME_CATALOG : GAME_CATALOG.filter((g) => g.category === lobbyCategory)),
    [lobbyCategory]
  );
  const heroGames = filteredCatalog.filter((g) => g.hero);
  const gridGames = filteredCatalog.filter((g) => !g.hero);

  // =========================================================================
  // PRE-LOGIN GUEST GATE: Only shown when truly logged out
  // =========================================================================
  if (!effectiveUser) {
    return (
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-400/60 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 keep-dark text-white p-4 sm:p-6 shadow-[0_22px_70px_rgba(99,102,241,0.35)]">
          {/* Decorative Ambient Satrangi Glows */}
          <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-fuchsia-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-14 -left-14 w-44 h-44 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            {/* Top 3D Logo & Lock Badge */}
            <div className="flex flex-col items-center text-center space-y-3">
              <IoisOfficialLogo
                size={88}
                variant="full"
                className="drop-shadow-[0_14px_34px_rgba(245,158,11,0.5)]"
              />

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/50 text-amber-300 text-[11px] font-black tracking-wide">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>लॉगिन आवश्यक · IOIS GAMING INDIA EXCLUSIVE</span>
              </span>

              <div className="space-y-1.5 max-w-md">
                <h2 className="text-xl sm:text-2xl font-black text-rainbow-glow-3d leading-tight">
                  IOIS GAMING INDIA में आपका स्वागत है!
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  गेम्स लॉबी, लाइव वॉइस रूम व Weekly Rewards अनलॉक करने के लिए{' '}
                  <strong className="text-emerald-300">Free Gaming Join (₹0)</strong> या{' '}
                  <strong className="text-amber-300">Login</strong> करें।
                </p>
              </div>
            </div>

            {/* 3D Jewel Teaser Highlight Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-900/60 to-slate-900/90 border border-emerald-400/40 flex items-center gap-2.5 shadow-md">
                <div className="w-8 h-8 rounded-xl logo-3d-box-emerald flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-emerald-300 leading-snug">Free Gamer ₹0</div>
                  <div className="text-[11px] text-slate-300 leading-snug break-words">0 IOIS Coins से शुरू · Daily Rewards</div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-900/60 to-slate-900/90 border border-sky-400/40 flex items-center gap-2.5 shadow-md">
                <div className="w-8 h-8 rounded-xl logo-3d-box-blue flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-sky-300 leading-snug">8-Seat वॉइस क्लब</div>
                  <div className="text-[11px] text-slate-300 leading-snug break-words">Draw, Spy, Mic Grab</div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-900/60 to-slate-900/90 border border-amber-400/40 flex items-center gap-2.5 shadow-md">
                <div className="w-8 h-8 rounded-xl logo-3d-box flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4 text-slate-950" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-amber-300 leading-snug">रैंक व रॉकेट गिफ्ट</div>
                  <div className="text-[11px] text-slate-300 leading-snug break-words">डेली मिशन व लीडरबोर्ड</div>
                </div>
              </div>
            </div>

            {/* 3D Satrangi Registration & Login Buttons */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenFreeRegister}
                className="btn-3d-rainbow-special w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 text-black text-center leading-snug"
              >
                <Zap className="w-4 h-4 text-black shrink-0" />
                <span>Free Gamer रजिस्टर (₹0)</span>
              </button>

              <button
                type="button"
                onClick={onOpenLogin}
                className="btn-3d-gold w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 text-slate-950 text-center leading-snug"
              >
                <LogIn className="w-4 h-4 text-slate-950 shrink-0" />
                <span>पहले से खाता है? अभी Login करें →</span>
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-center gap-2 text-[11px] text-emerald-300 font-bold text-center">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>लॉगिन करते ही आपका पूरा IOIS GAMING INDIA डैशबोर्ड तुरंत अनलॉक हो जाएगा</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <ConfettiBurst active={hubConfetti} />
      <GiftRocketOverlay activeGift={activeGiftFx} />

      {/* Toast Notification Banner */}
      {noticeBanner && (
        <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white font-black text-[11px] shadow-lg flex items-center justify-between gap-2 play-keep-white">
          <span>{noticeBanner}</span>
          <button type="button" onClick={() => setNoticeBanner(null)} className="cursor-pointer font-black">✕</button>
        </div>
      )}

      {/* ==================== TOP IOIS GAMING INDIA HEADER (COMPACT ROYAL VIOLET & GOLD) ==================== */}
      <div className="rounded-2xl p-2 sm:p-2.5 bg-gradient-to-r from-[#170b33] via-[#291358] to-[#120829] keep-dark border border-[#e8c67c]/30 shadow-xl text-white overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          {/* Left: User Avatar + Brand */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setSelectedProfile(null);
                setActiveModal('profile');
              }}
              className="relative cursor-pointer group shrink-0"
              title="अपना 3D अवतार और प्रोफाइल कार्ड बदलें"
            >
              <AvatarCharacter
                preset={playerStats?.avatarPreset || DEFAULT_AVATAR}
                photoUrl={effectiveUser?.photoUrl}
                name={effectiveUser?.fullName || 'Guest'}
                size={36}
                className="ring-2 ring-amber-400 group-hover:scale-105 transition"
              />
              <span className="absolute -bottom-1 -right-1 px-1 py-[1px] rounded-full bg-amber-400 text-slate-950 text-[8px] font-black leading-none border border-slate-950 tabular-nums">
                Lv.{playerStats?.level || 1}
              </span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <IoisOfficialLogo size={26} variant="badge" className="shrink-0" />
                <h2 className="text-sm sm:text-base font-black tracking-tight text-rainbow-glow-3d leading-tight break-words">
                  IOIS GAMING INDIA
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap border ${
                    wsConnected
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  }`}
                >
                  {wsConnected ? 'Live API Connected' : 'Connecting Live...'}
                </span>
              </div>
              <div className="text-xs text-slate-300 font-bold leading-snug break-words mt-0.5">
                {effectiveUser.fullName} · {playerStats?.rankTitle || 'Rookie Gamer'}
                {catalogStats ? ` · ${catalogStats.totalRooms} Live Rooms` : ''}
              </div>
            </div>
          </div>

          {/* Right: Clean Non-Overlapping Wallet + Audio/Guide + Quick Actions */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setSoundEnabled(next);
                if (next) soundFx.pop();
              }}
              className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center text-amber-300 cursor-pointer transition shrink-0"
              title={soundOn ? 'गेम साउंड बंद करें (Mute)' : 'गेम साउंड चालू करें (Unmute)'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !voiceGuideOn;
                setVoiceGuideOn(next);
                if (next) {
                  void speakGameGuide(viewMode === 'arena' ? selectedGameId : 'party_club');
                } else {
                  stopCompanionVoice();
                }
              }}
              className={`h-8 px-2.5 rounded-full border text-[11px] font-black flex items-center gap-1 cursor-pointer transition shrink-0 whitespace-nowrap ${
                voiceGuideOn
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              title="Voice Guide चालू/बंद करें या नियम सुनें"
            >
              <Headphones className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Guide</span>
            </button>

            <div
              ref={arenaWalletRef}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-amber-400/50 shadow-inner shrink-0 tabular-nums"
            >
              <IoisCoin3D variant="gold" size={18} />
              <span className="text-xs font-black text-amber-300">
                <AnimatedCounterTicker
                  value={playerStats?.coins ?? 0}
                  coinTier="gold"
                  burstAnchorRef={arenaWalletRef}
                  isReady={Boolean(playerStats)}
                  deltaClassName="text-amber-300"
                />
              </span>
              <span className="hidden sm:inline text-[10px] font-black text-amber-200/85">
                IOIS Coins
              </span>
              <button
                type="button"
                onClick={() => setActiveModal('shop')}
                className="px-1.5 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] leading-none cursor-pointer"
                title="IOIS Coins & Tokens Store खोलें"
              >
                Buy
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveModal('shop')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 border border-cyan-400/50 text-xs font-black text-cyan-300 cursor-pointer shrink-0 tabular-nums whitespace-nowrap"
              title="Club Tokens (स्टोर से IOIS Coins खरीदें)"
            >
              <span>
                🎟️ <AnimatedCounterTicker value={playerStats?.tokens ?? 0} deltaClassName="text-cyan-300" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('partner_gifts')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 border border-pink-400/50 text-xs font-black text-pink-300 cursor-pointer shrink-0 tabular-nums whitespace-nowrap"
              title="आपके Charms & Gift History"
            >
              <span>
                ✨ <AnimatedCounterTicker value={playerStats?.charms ?? 0} deltaClassName="text-pink-300" />
              </span>
            </button>

            <button
              type="button"
              onClick={handleQuickPlay}
              className="btn-3d-rainbow px-3 py-1.5 rounded-full text-xs font-black text-black flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              title="1 क्लिक में सबसे लाइव रूम में खेलना शुरू करें"
            >
              <Zap className="w-3.5 h-3.5 text-black shrink-0" />
              <span>Quick Play</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('events')}
              className="btn-3d-sapphire px-3 py-1.5 rounded-full text-xs font-black text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="IOIS Event Center & Special Rewards"
            >
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span>Events</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('tasks')}
              className="btn-3d-emerald px-3 py-1.5 rounded-full text-xs font-black text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{canDailySpin ? 'Spin & Missions' : 'Missions'}</span>
              {unclaimedTasksCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-[10px] leading-none font-black text-white tabular-nums">
                  {unclaimedTasksCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ==================== QUICK 7 ACTION BAR (ZERO OVERTEXT GRID) ==================== */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mt-4 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => setActiveModal('ranking')}
            className="flex flex-col items-center gap-0.5 p-1 rounded-xl hover:bg-white/10 transition cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow shrink-0">
              <Trophy className="w-4 h-4 text-slate-950" />
            </div>
            <span className="text-[9.5px] font-black text-white play-keep-white leading-tight text-center break-words">
              Ranking
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('fun_card')}
            className="flex flex-col items-center gap-0.5 p-1 rounded-xl hover:bg-white/10 transition cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center shadow shrink-0">
              <Layers className="w-4 h-4 text-slate-950" />
            </div>
            <span className="text-[9.5px] font-black text-white play-keep-white leading-tight text-center break-words">
              Fun Card
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('tasks')}
            className="flex flex-col items-center gap-0.5 p-1 rounded-xl hover:bg-white/10 transition cursor-pointer min-w-0"
          >
            <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center shadow shrink-0">
              <CheckSquare className="w-4 h-4 text-white" />
              {unclaimedTasksCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-500 text-[8.5px] font-black text-white flex items-center justify-center ring-1 ring-slate-950 tabular-nums">
                  {unclaimedTasksCount}
                </span>
              )}
            </div>
            <span className="text-[9.5px] font-black text-white play-keep-white leading-tight text-center break-words">
              Missions
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'rooms' ? 'lobby' : 'rooms')}
            className="flex flex-col items-center gap-0.5 p-1 rounded-xl hover:bg-white/10 transition cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center shadow shrink-0">
              <Mic className="w-4 h-4 text-white" />
            </div>
            <span className="text-[9.5px] font-black text-white play-keep-white leading-tight text-center break-words">
              Game Room
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('partner_gifts')}
            className="flex flex-col items-center gap-0.5 p-1 rounded-xl hover:bg-white/10 transition cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-400 to-amber-400 flex items-center justify-center shadow shrink-0">
              <Heart className="w-4 h-4 text-white fill-white" />
            </div>
            <span className="text-[9.5px] font-black text-white play-keep-white leading-tight text-center break-words">
              Charms &amp; Gifts
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('events')}
            className="flex flex-col items-center gap-0.5 p-1 rounded-xl hover:bg-white/10 transition cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow shrink-0">
              <Gift className="w-4 h-4 text-white" />
            </div>
            <span className="text-[9.5px] font-black text-white play-keep-white leading-tight text-center break-words">
              Event Center
            </span>
          </button>

          <button
            type="button"
            onClick={() => setEcoModal('shop')}
            className="flex flex-col items-center gap-0.5 p-1 rounded-xl hover:bg-white/10 transition cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-800 via-amber-950 to-slate-900 border border-amber-400/50 flex items-center justify-center shadow shrink-0">
              <IoisCoin3D variant="gold" size={20} />
            </div>
            <span className="text-[9.5px] font-black text-white play-keep-white leading-tight text-center break-words">
              IOIS Shop
            </span>
          </button>
        </div>

        {/* ==================== ECOSYSTEM 6-PILL LAUNCHER (VIP, BAG, TITLES, FAMILY, CHURCH, GIFT WALL) ==================== */}
        <div className="flex flex-wrap items-center gap-1 mt-1.5 pt-1.5 border-t border-white/10">
          {[
            { id: 'vip' as EcosystemModalKind, label: `👑 VIP ${playerStats?.vipLevel ? `Lv.${playerStats.vipLevel}` : 'Center'}`, cls: 'from-amber-400/25 to-orange-500/25 border-amber-400/50 text-amber-200' },
            { id: 'bag' as EcosystemModalKind, label: '🎒 Bag & Store', cls: 'from-sky-500/25 to-indigo-500/25 border-sky-400/45 text-sky-200' },
            { id: 'titles' as EcosystemModalKind, label: '🏅 Titles', cls: 'from-violet-500/25 to-purple-500/25 border-violet-400/45 text-violet-200' },
            { id: 'family' as EcosystemModalKind, label: '🏰 Family', cls: 'from-emerald-500/25 to-teal-500/25 border-emerald-400/45 text-emerald-200' },
            { id: 'church' as EcosystemModalKind, label: '💒 Church', cls: 'from-rose-500/25 to-pink-500/25 border-rose-400/45 text-rose-200' },
            { id: 'gift_wall' as EcosystemModalKind, label: '🎁 Gift Wall', cls: 'from-fuchsia-500/25 to-amber-500/25 border-fuchsia-400/45 text-fuchsia-200' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setEcoModal(pill.id)}
              className={`min-h-[28px] px-2 py-1 rounded-lg bg-gradient-to-r ${pill.cls} border text-[10px] font-black hover:brightness-110 active:scale-95 transition cursor-pointer whitespace-nowrap`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== ACTIVE GAME & VOICE ARENA VIEW ==================== */}
      {viewMode === 'arena' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl bg-[#160a30]/90 border border-[#e8c67c]/22 px-2 py-1.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setViewMode('lobby')}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Lobby</span>
            </button>

            <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5 flex-1">
              {GAME_CATALOG.filter((g) => g.id !== 'party_club').map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => openGameOrRoom(g)}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition whitespace-nowrap shrink-0 ${
                    selectedGameId === g.id
                      ? 'bg-gradient-to-r from-[#8b72ff] to-[#6366f1] text-white shadow-[0_2px_10px_rgba(124,99,255,0.5)]'
                      : 'bg-white/6 text-white/75 hover:bg-white/14 border border-white/8'
                  }`}
                >
                  {g.title}
                </button>
              ))}
            </div>
          </div>

          {!activeRoom ? (
            <div className="rounded-[24px] border border-[#e8c67c]/28 iois-concert-stage-bg p-8 text-center space-y-3">
              <div className="mx-auto h-9 w-9 rounded-full border-2 border-[#ebcc82]/35 border-t-[#fde68a] animate-spin" />
              <div className="text-sm font-black text-amber-300">
                Opening game room...
              </div>
              <p className="text-xs text-slate-400">
                Connecting fast — almost ready.
              </p>
              {arenaSlowLoad && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setArenaSlowLoad(false);
                      setArenaRetryNonce((n) => n + 1);
                      void restJoinAndStart('club-official-voice', selectedGameId);
                    }}
                    className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer hover:bg-amber-300 transition"
                  >
                    Retry Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('rooms')}
                    className="rounded-xl border border-white/15 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-200 cursor-pointer hover:bg-slate-800 transition"
                  >
                    Browse Rooms
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
              <div className="lg:col-span-7">
                <PlayGamesArena
                  room={activeRoom}
                  activeTabGame={selectedGameId}
                  currentUserId={effectiveUser.userId}
                  drawSecretWord={drawSecretWord}
                  spySecret={spySecret}
                  werewolfRole={werewolfRole}
                  liveStrokes={liveStrokes}
                  onStartGame={(gid) => dispatchStartGame(gid)}
                  onGameAction={(action, payload) => dispatchGameAction(action, payload || {})}
                  onSendDrawStroke={(stroke) => {
                    setLiveStrokes((prev) => [...prev, stroke]);
                    sendWsEvent('draw:stroke', stroke);
                  }}
                  onDrawControl={(cmd) => sendWsEvent(cmd)}
                  onSendGift={(giftId) => sendWsEvent('party:gift', { giftId, targetUserId: activeRoom.hostUserId })}
                  onSoloReward={handleSoloReward}
                  onTakeSeat={handleTakeSeat}
                  onLeaveSeat={handleLeaveSeat}
                  onSpeakGameGuide={(gid) => void speakGameGuide(gid)}
                  playerCoins={playerStats?.coins ?? effectiveUser.gamerStats?.coins ?? 0}
                  playerXp={playerStats?.xp ?? effectiveUser.gamerStats?.xp ?? 0}
                  playerWinStreak={playerStats?.wins ?? effectiveUser.gamerStats?.wins ?? 0}
                />
              </div>

              <div className="lg:col-span-5">
                <PartyRoomStage
                  room={activeRoom}
                  currentUserId={effectiveUser.userId}
                  micActive={micActive}
                  micMuted={micMuted}
                  micLevel={micLevel}
                  speakerEnabled={speakerEnabled}
                  connectedAudioPeers={connectedAudioPeers}
                  giftsCatalog={giftsCatalog}
                  activeEffects={liveRoomEffects}
                  musicVolume={musicVolume}
                  onChangeMusicVolume={setMusicVolume}
                  onChangeTheme={(theme) => sendWsEvent('room:theme', { theme })}
                  onTakeSeat={handleTakeSeat}
                  onLeaveSeat={handleLeaveSeat}
                  onToggleMicMute={handleToggleMute}
                  onToggleSpeaker={handleToggleSpeaker}
                  onKickSeat={(seatIndex) => sendWsEvent('seat:kick', { seatIndex })}
                  onLockSeat={(seatIndex, locked) => sendWsEvent('seat:lock', { seatIndex, locked })}
                  onMuteSeat={(seatIndex, muted) => sendWsEvent('seat:mute', { seatIndex, muted })}
                  onRaiseHand={() => sendWsEvent('seat:request')}
                  onUpdateTopic={(topic) => sendWsEvent('room:topic', { topic })}
                  onSelectGameInRoom={(gameId) => {
                    setSelectedGameId(gameId);
                    dispatchStartGame(gameId);
                  }}
                  onSwitchRooms={() => setViewMode('rooms')}
                  onViewMemberProfile={(uid) => {
                    const found = leaderboard.find(
                      (p) => p.userId.toUpperCase() === uid.toUpperCase()
                    );
                    if (found) {
                      setSelectedProfile(found);
                      setActiveModal('profile');
                    } else if (onOpenPublicProfile) {
                      onOpenPublicProfile(uid);
                    }
                  }}
                  onSendChat={(text) => sendWsEvent('chat:send', { text })}
                  onSendGift={(giftId, targetUserId) => sendWsEvent('party:gift', { giftId, targetUserId })}
                  onSendEffect={(effectType, emoji, label, seatIndex, targetUserId) =>
                    sendWsEvent('party:effect', {
                      effectType,
                      emoji,
                      label,
                      ...(typeof seatIndex === 'number' ? { seatIndex } : {}),
                      ...(targetUserId ? { targetUserId } : {}),
                    })
                  }
                  onSyncYouTube={(youtubeId, title) =>
                    sendWsEvent('media:sync', { mode: 'youtube', youtubeId, title, playing: true, positionSec: 0 })
                  }
                  onSyncMedia={(payload) => sendWsEvent('media:sync', payload)}
                  onCopyInvite={(code) => {
                    navigator.clipboard?.writeText(code).catch(() => {});
                    soundFx.pop();
                    showToast(`📋 Room Invite Code ${code} कॉपी हो गया!`);
                  }}
                  onShareRoomLink={handleShareRoomInvite}
                  playerStats={playerStats}
                  onStatsUpdated={syncProgressToUser}
                  onOpenGiftDrawer={() => setEcoModal('gift_send')}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== GAME ROOM DIRECTORY / CREATE ROOM VIEW ==================== */}
      {viewMode === 'rooms' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h3 className="text-sm sm:text-base font-black flex items-center gap-2">
              <Radio className="w-4 h-4 text-violet-400" />
              <span>Voice &amp; Gaming Rooms ({roomsList.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => setViewMode('lobby')}
              className="px-3 py-1 rounded-full bg-[#1b0b3c] hover:bg-[#2a1257] border border-[#e8c67c]/35 text-[11px] font-bold text-amber-200 cursor-pointer transition"
            >
              ← Games Hub
            </button>
          </div>

          {/* Join by Invite Code + Create Custom Club */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <form onSubmit={handleCreateRoom} className="p-3 rounded-2xl iois-concert-stage-bg keep-dark border border-[#e8c67c]/28 space-y-2 text-white shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11.5px] font-black text-amber-200">+ Create Custom Room</div>
                <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-white/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRoomPrivate}
                    onChange={(e) => setNewRoomPrivate(e.target.checked)}
                    className="rounded accent-violet-400"
                  />
                  <span>Private</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Room Name..."
                  className="flex-1 min-w-[130px] px-3 py-1.5 rounded-full bg-black/40 border border-white/15 text-[11px] text-white placeholder:text-white/45 outline-none"
                />
                <select
                  value={newRoomTheme}
                  onChange={(e) => setNewRoomTheme(e.target.value as RoomThemeId)}
                  className="px-2.5 py-1.5 rounded-full bg-black/45 border border-white/15 text-[11px] text-white outline-none"
                >
                  <option value="starry_castle">Royal Stage</option>
                  <option value="neon_heart">Neon Heart</option>
                  <option value="royal_celebration">Royal Hall</option>
                  <option value="cinema_watch">Watch Party</option>
                </select>
                <select
                  value={newRoomMode}
                  onChange={(e) => setNewRoomMode(e.target.value as 'Normal' | 'Acquaint' | 'Auction' | 'Video' | 'Games')}
                  className="px-2.5 py-1.5 rounded-full bg-black/45 border border-white/15 text-[11px] text-white outline-none"
                >
                  <option value="Auction">Bidding</option>
                  <option value="Acquaint">Relationship</option>
                  <option value="Games">Games Party</option>
                  <option value="Normal">Voice Chat</option>
                  <option value="Video">Watch Party</option>
                </select>
                <button type="submit" className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#8b72ff] to-[#6366f1] hover:brightness-110 text-[11px] font-black text-white cursor-pointer shadow">
                  Create
                </button>
              </div>
            </form>

            <div className="p-3 rounded-2xl iois-concert-stage-bg keep-dark border border-[#e8c67c]/28 space-y-2 text-white shadow-lg">
              <div className="text-[11.5px] font-black text-violet-200">Join Room by ID Code</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter 6-char room code..."
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-full bg-black/40 border border-white/15 text-[11px] text-white placeholder:text-white/45 uppercase outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleJoinRoomById(undefined, inviteCodeInput)}
                  className="px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 hover:brightness-110 text-[11px] font-black text-slate-950 cursor-pointer shadow"
                >
                  Join
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {roomsList.map((r) => (
              <div
                key={r.roomId}
                className="relative overflow-hidden p-3.5 rounded-[22px] iois-concert-stage-bg keep-dark border border-[#e8c67c]/32 text-white flex flex-col justify-between gap-2.5 shadow-xl"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none iois-concert-spotlight-beam absolute top-0 left-1/2 -translate-x-1/2 w-[55%] h-20 opacity-60"
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#7c63ff]/35 border border-violet-300/35 text-violet-100 text-[9.5px] font-bold uppercase tracking-wide">
                      {r.theme.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-black/40 border border-white/12 text-[10px] font-bold text-amber-200 tabular-nums">
                      🎙️ {r.activeSpeakers}/{r.maxSeats} · 👥 {r.activePlayers}
                    </span>
                  </div>
                  <h4 className="text-[13px] font-black text-white play-keep-white mt-2 truncate">{r.name}</h4>
                  <p className="text-[11px] text-white/70 mt-0.5 line-clamp-1">{r.topic}</p>
                  {/* Mini gold-ring seat preview row */}
                  <div className="flex items-center gap-1.5 mt-2.5">
                    {Array.from({ length: 5 }).map((_, sIdx) => {
                      const activeDot = sIdx < Math.min(5, r.activeSpeakers);
                      return (
                        <span
                          key={sIdx}
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] border ${
                            activeDot
                              ? 'bg-[#7c63ff]/40 border-[#fde68a] text-amber-200'
                              : 'bg-black/35 border-[#ebcc82]/45 text-white/55'
                          }`}
                        >
                          {activeDot ? '●' : '+'}
                        </span>
                      );
                    })}
                    <span className="ml-auto text-[9.5px] font-bold text-[#ebcc82]/90">VIP Stage</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleJoinRoomById(r.roomId)}
                  className="relative z-10 w-full py-1.5 rounded-full bg-gradient-to-r from-[#8b72ff] via-[#6366f1] to-[#7c3aed] hover:brightness-110 border border-white/20 text-[11.5px] font-black text-white cursor-pointer shadow transition"
                >
                  Enter Room
                </button>
              </div>
            ))}
          </div>

          {externalGames.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black flex items-center gap-1.5 text-amber-300">
                  <Gamepad2 className="w-4 h-4" />
                  <span>Global Free Browser Games (Live API Feed)</span>
                </h4>
                <span className="text-[10px] font-bold text-slate-400">FreeToGame Live</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {externalGames.map((eg) => (
                  <a
                    key={eg.id}
                    href={eg.gameUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl overflow-hidden bg-slate-900/95 border border-slate-700 hover:border-amber-400/70 transition flex flex-col justify-between"
                  >
                    <div className="aspect-video w-full bg-slate-950 overflow-hidden">
                      <img
                        src={eg.thumbnail}
                        alt={eg.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                    </div>
                    <div className="p-2.5 space-y-1">
                      <div className="text-xs font-black text-white leading-snug break-words">{eg.title}</div>
                      <div className="flex items-center justify-between text-[10px] text-amber-300 font-bold">
                        <span>{eg.genre}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== MAIN IOIS GAMING INDIA GAMES LOBBY ==================== */}
      {viewMode === 'lobby' && (
        <div className="space-y-5">
          {/* Daily Missions & Coin Bonus Hub Banner */}
          <DailyMissionsBanner
            tasks={tasks}
            milestones={missionMilestones}
            missionResetAt={missionResetAt}
            canDailyCheckIn={canDailyCheckIn}
            canDailySpin={canDailySpin}
            onOpenMissions={() => setActiveModal('tasks')}
            onClaimAll={handleClaimAllMissions}
            onClaimMilestone={handleClaimMilestone}
          />

          {/* Games Section Heading + Clean Segmented Category Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-amber-400 shrink-0" />
              <h3 className="text-base sm:text-lg font-black">Games ({filteredCatalog.length})</h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Games' },
                  { id: 'voice_party', label: 'Voice & Party' },
                  { id: 'board_cards', label: 'Board & Cards' },
                  { id: 'brain_speed', label: 'Brain & Speed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLobbyCategory(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer transition whitespace-nowrap shrink-0 ${
                    lobbyCategory === tab.id
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setViewMode('rooms')}
                className="px-3 py-1 rounded-lg bg-indigo-950/90 border border-indigo-400/40 text-xs font-black text-indigo-200 hover:border-indigo-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Radio className="w-3.5 h-3.5 text-emerald-400" />
                <span>Rooms ({roomsList.length})</span>
              </button>
            </div>
          </div>

          {/* Signature Full-Width Crisp Hero Game Banners */}
          {heroGames.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {heroGames.map((game) => {
                const liveCount =
                  catalogStats?.activeByGame?.[game.id]?.activePlayers ??
                  roomsList.find((r) => r.roomId === game.defaultRoomId)?.activePlayers ??
                  0;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => openGameOrRoom(game)}
                    className={`group relative overflow-hidden rounded-2xl p-2.5 sm:p-3 bg-gradient-to-r ${game.gradient} text-left shadow-[0_8px_20px_rgba(2,6,23,0.36),inset_0_1px_1px_rgba(255,255,255,0.4)] hover:scale-[1.01] active:scale-[0.99] transition duration-200 cursor-pointer flex items-center justify-between gap-2 border border-white/30`}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950/35 via-transparent to-transparent pointer-events-none" />
                    <div className="min-w-0 z-10 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[9px] font-black text-amber-200 tracking-wider uppercase">
                        <span>{game.badge || 'LIVE'}</span>
                        {liveCount > 0 && <span className="tabular-nums">· {liveCount}</span>}
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-white play-keep-white leading-tight break-words">
                        {game.title}
                      </h4>
                      <p className="text-[10px] text-white/90 play-keep-white font-semibold leading-tight break-words">
                        {game.subtitle}
                      </p>
                    </div>

                    <div className="shrink-0 z-10 group-hover:scale-105 group-hover:-rotate-2 transition duration-200">
                      <GameCardArtwork gameId={game.id} className="!w-12 !h-12 sm:!w-14 sm:!h-14" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Clean Illustrated Game Cards */}
          {gridGames.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2">
              {gridGames.map((game) => (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => openGameOrRoom(game)}
                  className={`group relative overflow-hidden rounded-xl p-2 bg-gradient-to-br ${game.gradient} text-left shadow-[0_8px_18px_rgba(2,6,23,0.34),inset_0_1px_1px_rgba(255,255,255,0.4)] hover:-translate-y-0.5 active:scale-95 transition duration-200 cursor-pointer flex items-center justify-between gap-1.5 min-h-[62px] border border-white/25`}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/15 pointer-events-none" />
                  <div className="z-10 min-w-0 flex-1">
                    <h4 className="text-[11px] sm:text-xs font-black text-white play-keep-white leading-tight break-words">
                      {game.title}
                    </h4>
                    <p className="text-[9px] text-white/90 play-keep-white font-semibold mt-0.5 leading-tight break-words">
                      {game.subtitle}
                    </p>
                  </div>
                  <div className="shrink-0 z-10 group-hover:scale-105 group-hover:-rotate-2 transition duration-200">
                    <GameCardArtwork gameId={game.id} className="!w-10 !h-10 sm:!w-11 sm:!h-11" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* ==================== EXPLORE ONLINE FRIENDS ==================== */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-400" />
                <span>Explore</span>
                <span className="text-xs font-bold text-slate-400">Online Friends &amp; Players</span>
              </h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={exploreSearch}
                    onChange={(e) => setExploreSearch(e.target.value)}
                    placeholder="Search players..."
                    className="pl-7 pr-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 outline-none w-36 sm:w-48"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal('ranking')}
                  className="text-xs font-black text-amber-400 hover:underline cursor-pointer shrink-0"
                >
                  View All →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {leaderboard
                .filter((player) => {
                  const q = exploreSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    player.fullName.toLowerCase().includes(q) ||
                    (player.userId || '').toLowerCase().includes(q) ||
                    (player.rankTitle || '').toLowerCase().includes(q)
                  );
                })
                .slice(0, 9)
                .map((player) => {
                  const bondTag = playerStats?.relationships?.[player.userId.toUpperCase()]?.tag;
                  const cFlag = getCountryFlag(player.country);
                  const isFemale = (player.gender || '').toLowerCase() === 'female';
                  return (
                    <div
                      key={player.userId}
                      className="p-3 rounded-2xl border border-slate-700/70 bg-slate-900/90 keep-dark text-white flex items-center justify-between gap-2.5 shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProfile(player);
                          setActiveModal('profile');
                        }}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer flex-1"
                      >
                        <AvatarCharacter
                          preset={player.avatarPreset}
                          photoUrl={player.photoUrl}
                          name={player.fullName}
                          size={44}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="text-xs sm:text-sm font-black text-white leading-snug break-words">
                              {player.fullName}
                            </span>
                            <span
                              className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-black text-white shrink-0 ${
                                isFemale ? 'bg-pink-500' : 'bg-sky-500'
                              }`}
                            >
                              {isFemale ? '♀' : '♂'}
                            </span>
                            {bondTag && (
                              <span className="px-1.5 py-0.5 rounded-full bg-rose-500/25 border border-rose-400/50 text-[9px] font-black text-rose-200 shrink-0">
                                {bondTag}
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-slate-300 leading-snug break-words mt-0.5">
                            {player.signature || player.bio || `Lv.${player.level} · ${player.rankTitle}`}
                          </div>
                          <div className="text-[10px] text-amber-300 font-bold flex items-center gap-1.5 mt-0.5">
                            <span>{cFlag} Lv.{player.level}</span>
                            <span>· ✨ {player.charms ?? 0}</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            player.online || player.isCompanion
                              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {player.online || player.isCompanion ? '● Online' : `${player.wins} Wins`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenPublicProfile) {
                              onOpenPublicProfile(player.userId);
                            } else {
                              setSelectedProfile(player);
                              setActiveModal('profile');
                            }
                          }}
                          className="px-2.5 py-1 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 text-sky-200 text-[10px] font-black cursor-pointer"
                        >
                          Card
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== POPUP MODALS (PROFILE / TASKS / EVENTS / PARTNER / SHOP / RANKING) ==================== */}
      <PlayModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        onSwitchModal={(nextModal) => setActiveModal(nextModal)}
        currentUser={effectiveUser}
        playerStats={playerStats}
        selectedProfile={selectedProfile}
        leaderboard={leaderboard}
        tasks={tasks}
        milestones={missionMilestones}
        missionResetAt={missionResetAt}
        giftsCatalog={giftsCatalog}
        canDailyCheckIn={canDailyCheckIn}
        canDailySpin={canDailySpin}
        onDailyCheckIn={handleDailyCheckIn}
        onDailySpin={handleDailySpin}
        onClaimTask={handleClaimTask}
        onClaimMilestone={handleClaimMilestone}
        onClaimAllMissions={handleClaimAllMissions}
        onMissionQuickAction={handleMissionQuickAction}
        onSaveAvatar={handleSaveAvatar}
        onBuyShopItem={handleBuyShopItem}
        onSetRelationship={handleSetRelationship}
        onProgressSynced={(nextProg, notice) => {
          syncProgressToUser(nextProg);
          void loadBootstrap();
          if (notice) showToast(notice);
        }}
        growthMissions={ecoBootstrap?.growthMissions}
        familyMissions={ecoBootstrap?.familyMissions}
        onOpenFullShop={() => {
          setActiveModal(null);
          setEcoModal('shop');
        }}
        onOpenFamilyHub={() => {
          setActiveModal(null);
          setEcoModal('family');
        }}
        onOpenEditProfile={(subView = 'menu') => {
          setActiveModal(null);
          setEditProfileState({ isOpen: true, subView });
        }}
        onSendGiftToUser={async (targetUserId, giftId) => {
          const gift = giftsCatalog[giftId] || { icon: '🚀', label: 'Galaxy Rocket FX' };
          if (activeRoom) {
            triggerGiftFx(effectiveUser?.fullName || 'You', gift.icon, gift.label);
            sendWsEvent('party:gift', { giftId, targetUserId });
            return;
          }
          if (!effectiveUser) {
            onOpenFreeRegister();
            return;
          }
          try {
            const res = await fetch('/api/gaming/gifts/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
              credentials: 'include',
              body: JSON.stringify({
                userId: effectiveUser.userId,
                targetUserId,
                giftId,
              }),
            });
            const data = await res.json();
            if (data?.success && data.progress) {
              syncProgressToUser(data.progress);
              if (Array.isArray(data.tasks)) setTasks(data.tasks);
              if (Array.isArray(data.milestones)) setMissionMilestones(data.milestones);
              if (data.missionResetAt) setMissionResetAt(data.missionResetAt);
              triggerGiftFx(effectiveUser.fullName || 'You', gift.icon, gift.label);
              soundFx.coin();
              showToast(`${gift.icon} ${data.receiverName} को ${gift.label} भेजा! (+${data.charmsAwarded} Charms)`);
            } else if (data?.error) {
              soundFx.error();
              showToast(data.error);
            }
          } catch {
            showToast('गिफ्ट भेजने में त्रुटि आई, कृपया पुनः प्रयास करें।');
          }
        }}
        onOpenPublicProfile={(uid) => {
          if (onOpenPublicProfile) onOpenPublicProfile(uid);
        }}
        onStartChatWithUser={(uid) => {
          window.dispatchEvent(
            new CustomEvent('iois:open_social_chat', { detail: { targetUserId: uid } })
          );
        }}
      />

      {effectiveUser && (
        <GamerEditProfileModal
          isOpen={editProfileState.isOpen}
          onClose={() => setEditProfileState((prev) => ({ ...prev, isOpen: false }))}
          currentUser={effectiveUser}
          playerStats={playerStats}
          initialSubView={editProfileState.subView}
          onUpdated={(updatedUser, updatedProgress) => {
            if (updatedProgress) {
              syncProgressToUser(updatedProgress);
            } else if (onUserUpdated && currentUser?.userId?.toUpperCase() === updatedUser.userId.toUpperCase()) {
              onUserUpdated(updatedUser);
            }
            void loadBootstrap();
            showToast('✅ आपका गेमर प्रोफाइल सफलतापूर्वक अपडेट हो गया!');
          }}
        />
      )}

      {effectiveUser && (
        <EcosystemModalsHost
          activeModal={ecoModal}
          onClose={() => setEcoModal(null)}
          userId={effectiveUser.userId}
          playerStats={playerStats}
          leaderboard={leaderboard}
          ecoBootstrap={ecoBootstrap}
          onUpdateEcoBootstrap={setEcoBootstrap}
          onStatsUpdated={(nextProg) => {
            syncProgressToUser(nextProg);
            void loadBootstrap();
          }}
          targetUserId={selectedProfile?.userId || activeRoom?.hostUserId || effectiveUser.userId}
          targetName={selectedProfile?.fullName || activeRoom?.hostName || effectiveUser.fullName}
          roomId={activeRoom?.roomId}
          onNotice={showToast}
        />
      )}
    </div>
  );
};

export default GamingPartyHub;
