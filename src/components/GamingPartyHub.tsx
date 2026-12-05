import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckSquare,
  Coins,
  Crown,
  Gamepad2,
  Gift,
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
  DailyTaskItem,
  DrawStroke,
  GamerProgressClient,
  LeaderboardEntryClient,
  PartyGiftMeta,
  PartyRoomDetailClient,
  PartyRoomSummaryClient,
  PartyGameId,
  RoomThemeId,
} from '../types/playHub';
import {
  AvatarCharacter,
  DEFAULT_AVATAR,
  GameCardArtwork,
  GiftRocketOverlay,
} from './play/PlayArtworks';
import { PartyRoomStage } from './play/PartyRoomStage';
import { PlayGamesArena } from './play/PlayGamesArena';
import { PlayModals } from './play/PlayModals';
import { ConfettiBurst } from './play/ConfettiBurst';
import { isSoundEnabled, setSoundEnabled, soundFx } from '../utils/soundFx';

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

interface GameCatalogItem {
  id: PartyGameId | 'party_club';
  title: string;
  subtitle: string;
  gradient: string;
  defaultRoomId: string;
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
    hero: true,
    badge: 'LIVE VOICE',
  },
  {
    id: 'draw_guess',
    title: 'Draw & Guess',
    subtitle: 'Sketch Live on Canvas & Guess Words',
    gradient: 'from-emerald-500 via-green-500 to-teal-600',
    defaultRoomId: 'club-draw-guess',
    hero: true,
    badge: 'POPULAR',
  },
  {
    id: 'whos_spy',
    title: "Who's the Spy",
    subtitle: 'Secret Word Clues & Catch the Undercover Spy',
    gradient: 'from-sky-500 via-blue-600 to-indigo-600',
    defaultRoomId: 'club-spy-werewolf',
    hero: true,
    badge: 'DEDUCTION',
  },
  {
    id: 'mic_grab',
    title: 'Mic Grab',
    subtitle: 'Live Karaoke Lyrics Stage & Rocket Cheers',
    gradient: 'from-fuchsia-600 via-purple-600 to-indigo-700',
    defaultRoomId: 'club-mic-karaoke',
    hero: true,
    badge: 'SINGING',
  },
  {
    id: 'bomb_cats',
    title: 'BOMB Cats',
    subtitle: 'Pass the Ticking Fuse!',
    gradient: 'from-blue-500 to-indigo-600',
    defaultRoomId: 'club-cinema-royal',
  },
  {
    id: 'ludo_dice',
    title: 'Ludo Dice',
    subtitle: '30-Step Dice Sprint',
    gradient: 'from-sky-500 to-cyan-600',
    defaultRoomId: 'club-cinema-royal',
  },
  {
    id: 'gobang',
    title: 'Gobang',
    subtitle: '5-in-a-Row Strategy',
    gradient: 'from-amber-500 to-orange-600',
    defaultRoomId: 'club-cinema-royal',
  },
  {
    id: 'tile_connect',
    title: 'Tile Connect',
    subtitle: 'Match Cute Pairs',
    gradient: 'from-purple-600 to-violet-700',
    defaultRoomId: 'club-official-voice',
  },
  {
    id: 'space_werewolf',
    title: 'Space Werewolf',
    subtitle: 'Crewmates vs Killer',
    gradient: 'from-indigo-700 to-slate-900',
    defaultRoomId: 'club-spy-werewolf',
  },
  {
    id: 'oh_my_card',
    title: 'Oh My Card',
    subtitle: 'Color & +2 Action Cards',
    gradient: 'from-teal-500 to-emerald-600',
    defaultRoomId: 'club-cinema-royal',
  },
  {
    id: 'quiz_battle',
    title: 'Quiz Battle',
    subtitle: 'Live Hindi & GK Quiz',
    gradient: 'from-orange-500 to-rose-600',
    defaultRoomId: 'club-official-voice',
  },
  {
    id: 'color_arena',
    title: 'Color Arena',
    subtitle: 'Virtual Coins Lucky Spin',
    gradient: 'from-rose-500 to-pink-600',
    defaultRoomId: 'club-cinema-royal',
  },
  {
    id: 'tic_tac_toe',
    title: 'Tic-Tac-Toe',
    subtitle: '1v1 Classic Grid',
    gradient: 'from-emerald-600 to-cyan-700',
    defaultRoomId: 'club-official-voice',
  },
  {
    id: 'reflex_math',
    title: 'Speed Math',
    subtitle: '25s Brain Sprint',
    gradient: 'from-blue-600 to-sky-500',
    defaultRoomId: 'club-official-voice',
  },
];

export const GamingPartyHub: React.FC<GamingPartyHubProps> = ({
  currentUser,
  onOpenFreeRegister,
  onOpenPaidRegister,
  onOpenLogin,
  onOpenPublicProfile,
  initialRoomTarget,
}) => {
  const [playerStats, setPlayerStats] = useState<GamerProgressClient | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryClient[]>([]);
  const [roomsList, setRoomsList] = useState<PartyRoomSummaryClient[]>([]);
  const [activeRoom, setActiveRoom] = useState<PartyRoomDetailClient | null>(null);
  const [tasks, setTasks] = useState<DailyTaskItem[]>([]);
  const [giftsCatalog, setGiftsCatalog] = useState<Record<string, PartyGiftMeta>>({});
  const [canDailyCheckIn, setCanDailyCheckIn] = useState(false);
  const [canDailySpin, setCanDailySpin] = useState(false);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [hubConfetti, setHubConfetti] = useState(false);

  const [viewMode, setViewMode] = useState<'lobby' | 'arena' | 'rooms'>('lobby');
  const [selectedGameId, setSelectedGameId] = useState<PartyGameId>('draw_guess');
  const [activeModal, setActiveModal] = useState<
    'ranking' | 'fun_card' | 'tasks' | 'partner_gifts' | 'profile' | null
  >(null);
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
  const [connectedAudioPeers, setConnectedAudioPeers] = useState(0);
  const [activeGiftFx, setActiveGiftFx] = useState<{
    sender: string;
    icon: string;
    label: string;
  } | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // Room Create & Invite Join Form
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomTheme, setNewRoomTheme] = useState<RoomThemeId>('starry_castle');
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadIntervalRef = useRef<number | null>(null);
  const wasSpeakingRef = useRef<boolean>(false);
  const micMutedRef = useRef<boolean>(false);
  const pendingLaunchGameRef = useRef<PartyGameId | null>(null);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  const showToast = useCallback((msg: string) => {
    setNoticeBanner(msg);
    setTimeout(() => setNoticeBanner((cur) => (cur === msg ? null : cur)), 3800);
  }, []);

  const triggerHubConfetti = useCallback(() => {
    setHubConfetti(true);
    window.setTimeout(() => setHubConfetti(false), 2100);
  }, []);

  const triggerGiftFx = useCallback((sender: string, icon: string, label: string) => {
    setActiveGiftFx({ sender, icon, label });
    soundFx.gift();
    setTimeout(() => setActiveGiftFx(null), 2600);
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

  const stopVoicePipeline = useCallback(() => {
    if (vadIntervalRef.current !== null) {
      window.clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (wasSpeakingRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ event: 'voice:speaking', payload: { speaking: false } }));
    }
    wasSpeakingRef.current = false;
    Array.from(peersRef.current.keys()).forEach((k) => closePeerConnection(k));
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setMicActive(false);
    setConnectedAudioPeers(0);
  }, [closePeerConnection]);

  const createOrGetPeerConnection = useCallback((peerUid: string): RTCPeerConnection => {
    const key = peerUid.toUpperCase();
    const existing = peersRef.current.get(key);
    if (existing && existing.signalingState !== 'closed') {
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
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        if (micMutedRef.current) {
          if (wasSpeakingRef.current) {
            wasSpeakingRef.current = false;
            wsRef.current.send(JSON.stringify({ event: 'voice:speaking', payload: { speaking: false } }));
          }
          return;
        }
        analyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) sum += buffer[i];
        const avg = sum / Math.max(1, buffer.length);
        const speaking = avg > 14;
        if (speaking !== wasSpeakingRef.current) {
          wasSpeakingRef.current = speaking;
          wsRef.current.send(JSON.stringify({ event: 'voice:speaking', payload: { speaking } }));
        }
      }, 260);
    } catch {
      // ignore if AudioContext blocked
    }
  }, []);

  // 1. Initial REST Bootstrap
  const loadBootstrap = useCallback(async () => {
    try {
      const uidParam = currentUser?.userId ? `?userId=${encodeURIComponent(currentUser.userId)}` : '';
      const res = await fetch(`/api/gaming/bootstrap${uidParam}`);
      const data = await res.json();
      if (data?.success) {
        if (data.leaderboard) setLeaderboard(data.leaderboard);
        if (data.rooms) setRoomsList(data.rooms);
        if (data.playerStats) setPlayerStats(data.playerStats);
        if (data.tasks) setTasks(data.tasks);
        if (data.gifts) setGiftsCatalog(data.gifts);
        setCanDailyCheckIn(Boolean(data.canDailyCheckIn));
        setCanDailySpin(Boolean(data.canDailySpin));
      }
    } catch {
      // ignore offline
    }
  }, [currentUser?.userId]);

  useEffect(() => {
    if (!currentUser?.userId) return;
    loadBootstrap();
  }, [currentUser?.userId, loadBootstrap]);

  // 2. Real-time WebSocket Connection on /ws/party (Authenticated Users Only)
  useEffect(() => {
    if (!currentUser?.userId) return;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws/party`);
    wsRef.current = ws;

    ws.onopen = () => {
      if (currentUser?.userId) {
        ws.send(
          JSON.stringify({
            event: 'auth:hello',
            payload: {
              userId: currentUser.userId,
              fullName: currentUser.fullName,
              username: currentUser.username,
              photoUrl: currentUser.photoUrl,
            },
          })
        );
        if (initialRoomTarget) {
          const clean = initialRoomTarget.trim();
          const isRoomId = clean.startsWith('club-') || clean.startsWith('room-');
          ws.send(
            JSON.stringify({
              event: 'room:join',
              payload: isRoomId ? { roomId: clean } : { inviteCode: clean.toUpperCase() },
            })
          );
          setViewMode('arena');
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
          setPlayerStats(payload.progress);
          if (payload.leveledUp) {
            soundFx.levelUp();
            triggerHubConfetti();
            showToast(`🎉 Level Up! आप Lv.${payload.progress.level} (${payload.progress.rankTitle}) बन गए!`);
          }
        } else if (event === 'room:state' || event === 'room:created') {
          const detail = payload as PartyRoomDetailClient;
          setActiveRoom(detail);
          setLiveStrokes(detail.gameState?.drawGuess?.strokes || []);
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
        } else if (event === 'voice:speaking' && payload) {
          setActiveRoom((prev) =>
            prev
              ? {
                  ...prev,
                  seats: prev.seats.map((s) =>
                    s.userId === payload.userId ? { ...s, speaking: payload.speaking } : s
                  ),
                }
              : prev
          );
        } else if (event === 'rtc:offer' && payload?.fromUserId && payload?.sdp) {
          const fromUid = String(payload.fromUserId).toUpperCase();
          (async () => {
            try {
              const pc = createOrGetPeerConnection(fromUid);
              await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
              const queued = pendingIceRef.current.get(fromUid) || [];
              for (const cand of queued) {
                await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
              }
              pendingIceRef.current.delete(fromUid);
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ event: 'rtc:answer', payload: { targetUserId: fromUid, sdp: answer } }));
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

    return () => {
      ws.close();
      wsRef.current = null;
      stopVoicePipeline();
    };
  }, [currentUser?.userId, currentUser?.fullName, currentUser?.username, currentUser?.photoUrl, showToast, triggerGiftFx, createOrGetPeerConnection, stopVoicePipeline]);

  // Synchronize P2P WebRTC connections among seated voice participants
  useEffect(() => {
    const myUid = currentUser?.userId?.toUpperCase();
    if (!myUid || !activeRoom) return;
    const seatedUids = new Set(
      activeRoom.seats
        .map((s) => s.userId?.toUpperCase())
        .filter((u): u is string => Boolean(u && u !== myUid && !u.startsWith('BOT_')))
    );
    const amSeated = activeRoom.seats.some((s) => s.userId?.toUpperCase() === myUid);

    // Close connections for peers no longer on seats
    Array.from(peersRef.current.keys()).forEach((peerKey) => {
      if (!seatedUids.has(peerKey)) {
        closePeerConnection(peerKey);
      }
    });

    if (!amSeated) return;

    // Deterministically initiate offer when myUid < peerKey
    seatedUids.forEach((peerKey) => {
      if (myUid < peerKey && !peersRef.current.has(peerKey)) {
        (async () => {
          try {
            const pc = createOrGetPeerConnection(peerKey);
            const offer = await pc.createOffer({ offerToReceiveAudio: true });
            await pc.setLocalDescription(offer);
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(
                JSON.stringify({
                  event: 'rtc:offer',
                  payload: { targetUserId: peerKey, sdp: offer },
                })
              );
            }
          } catch {
            // ignore offer failure
          }
        })();
      }
    });
  }, [activeRoom, currentUser?.userId, micActive, closePeerConnection, createOrGetPeerConnection]);

  const sendWsEvent = useCallback((event: string, payload: any = {}) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, payload }));
    }
  }, []);

  // Join room & optionally launch game right away
  const openGameOrRoom = (item: GameCatalogItem) => {
    if (!currentUser) {
      showToast('खेलने के लिए कृपया Free Gamer (₹0) खाता बनाएं या Login करें!');
      onOpenFreeRegister();
      return;
    }

    if (item.id === 'tile_connect' || item.id === 'reflex_math') {
      setSelectedGameId(item.id);
      setViewMode('arena');
      if (!activeRoom) {
        sendWsEvent('room:join', { roomId: item.defaultRoomId });
      }
      return;
    }

    const targetGame = item.id === 'party_club' ? 'mic_grab' : (item.id as PartyGameId);
    setSelectedGameId(targetGame);
    setViewMode('arena');

    if (!activeRoom || activeRoom.roomId !== item.defaultRoomId) {
      if (item.id !== 'party_club') {
        pendingLaunchGameRef.current = targetGame;
      }
      sendWsEvent('room:join', { roomId: item.defaultRoomId });
    } else if (item.id !== 'party_club') {
      if (activeRoom.gameState?.activeGame !== targetGame || activeRoom.gameState?.status === 'idle') {
        sendWsEvent('game:start', { gameType: targetGame });
      }
    }
  };

  const handleJoinRoomById = (roomId?: string, inviteCode?: string) => {
    if (!currentUser) {
      onOpenFreeRegister();
      return;
    }
    sendWsEvent('room:join', { roomId, inviteCode });
    setViewMode('arena');
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenFreeRegister();
      return;
    }
    sendWsEvent('room:create', {
      name: newRoomName.trim() || `${currentUser.fullName}'s Party Club`,
      theme: newRoomTheme,
      category: 'voice_party',
    });
    setNewRoomName('');
    setViewMode('arena');
  };

  const handleTakeSeat = async (seatIndex: number) => {
    if (!currentUser) {
      onOpenFreeRegister();
      return;
    }
    try {
      if (!localStreamRef.current && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        localStreamRef.current = stream;
        stream.getAudioTracks().forEach((tr) => (tr.enabled = !micMuted));
        setMicActive(true);
        startVoiceActivityDetection(stream);
        peersRef.current.forEach((pc) => {
          const hasSender = pc.getSenders().some((s) => s.track?.kind === 'audio');
          if (!hasSender) {
            stream.getAudioTracks().forEach((t) => pc.addTrack(t, stream));
          }
        });
      }
    } catch {
      // Proceed even if mic permission denied (text/stage mode works)
    }
    sendWsEvent('seat:take', { seatIndex, muted: micMuted });
  };

  const handleLeaveSeat = () => {
    stopVoicePipeline();
    sendWsEvent('seat:leave');
  };

  const handleToggleMute = () => {
    const next = !micMuted;
    setMicMuted(next);
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((tr) => (tr.enabled = !next));
    }
    if (next && wasSpeakingRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
      wasSpeakingRef.current = false;
      wsRef.current.send(JSON.stringify({ event: 'voice:speaking', payload: { speaking: false } }));
    }
    sendWsEvent('seat:mute', { muted: next });
  };

  const handleDailyCheckIn = async () => {
    if (!currentUser) {
      onOpenFreeRegister();
      return;
    }
    const res = await fetch('/api/gaming/daily-checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.userId }),
    });
    const data = await res.json();
    if (data?.success) {
      setPlayerStats(data.progress);
      if (data.tasks) setTasks(data.tasks);
      setCanDailyCheckIn(false);
      soundFx.coin();
      triggerHubConfetti();
      showToast(`🎁 +${data.bonusCoins} Coins & +${data.bonusXp} XP प्राप्त हुए!`);
    } else if (data?.error) {
      soundFx.error();
      showToast(data.error);
    }
  };

  const handleDailySpin = async () => {
    if (!currentUser) {
      onOpenFreeRegister();
      return null;
    }
    try {
      const res = await fetch('/api/gaming/lucky-spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.userId }),
      });
      const data = await res.json();
      if (data?.success) {
        setCanDailySpin(false);
        window.setTimeout(() => {
          setPlayerStats(data.progress);
          if (data.tasks) setTasks(data.tasks);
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
    if (!currentUser) {
      onOpenFreeRegister();
      return;
    }
    const res = await fetch('/api/gaming/free-coin-refill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.userId }),
    });
    const data = await res.json();
    if (data?.success) {
      setPlayerStats(data.progress);
      soundFx.coin();
      showToast(`🪙 +${data.addedCoins} Free Refill Coins मिल गए!`);
    } else if (data?.error) {
      showToast(data.error);
    }
  };

  const handleClaimTask = async (taskId: string) => {
    if (!currentUser) return;
    const res = await fetch('/api/gaming/claim-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.userId, taskId }),
    });
    const data = await res.json();
    if (data?.success) {
      setPlayerStats(data.progress);
      setTasks(data.tasks);
      soundFx.win();
      triggerHubConfetti();
      showToast('🎉 टास्क इनाम Coins & XP जुड़ गए!');
    } else if (data?.error) {
      showToast(data.error);
    }
  };

  const handleSaveAvatar = async (preset: AvatarPreset, bio: string, partnerName: string) => {
    if (!currentUser) return;
    const res = await fetch('/api/gaming/avatar-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.userId, avatarPreset: preset, bio, partnerName }),
    });
    const data = await res.json();
    if (data?.success) {
      setPlayerStats(data.progress);
      showToast('✨ आपका 3D अवतार और प्रोफाइल कार्ड सेव हो गया!');
    }
  };

  const handleSoloReward = async (gameId: 'tile_connect' | 'reflex_math', score: number) => {
    if (!currentUser) return;
    const res = await fetch('/api/gaming/solo-reward', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.userId, gameId, score }),
    });
    const data = await res.json();
    if (data?.success) {
      setPlayerStats(data.progress);
      if (data.tasks) setTasks(data.tasks);
      showToast(`🏆 +${data.xpEarned} XP और +${data.coinsEarned} Coins प्राप्त!`);
    }
  };

  const unclaimedTasksCount = useMemo(
    () => (canDailyCheckIn ? 1 : 0) + (canDailySpin ? 1 : 0) + tasks.filter((t) => t.completed && !t.claimed).length,
    [canDailyCheckIn, canDailySpin, tasks]
  );

  const heroGames = GAME_CATALOG.filter((g) => g.hero);
  const gridGames = GAME_CATALOG.filter((g) => !g.hero);

  // =========================================================================
  // PRE-LOGIN GUEST GATE: Only show full IOIS PLAY INDIA after user logs in
  // =========================================================================
  if (!currentUser) {
    return (
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-400/60 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 keep-dark text-white p-4 sm:p-6 shadow-[0_22px_70px_rgba(99,102,241,0.35)]">
          {/* Decorative Ambient Satrangi Glows */}
          <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-fuchsia-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-14 -left-14 w-44 h-44 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            {/* Top 3D Logo & Lock Badge */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl logo-3d-box-rainbow border-2 border-white/85 flex items-center justify-center shadow-[0_10px_30px_rgba(245,158,11,0.45)]">
                <Gamepad2 className="w-8 h-8 text-black" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/50 text-amber-300 text-[11px] font-black tracking-wide">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>लॉगिन आवश्यक · IOIS PLAY INDIA EXCLUSIVE</span>
              </span>

              <div className="space-y-1.5 max-w-md">
                <h2 className="text-xl sm:text-2xl font-black text-rainbow-glow-3d leading-tight">
                  IOIS PLAY INDIA में आपका स्वागत है!
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  गेम्स लॉबी, लाइव वॉइस पार्टी रूम, कॉइन्स व रैंक सिस्टम केवल लॉगिन के बाद खुलते हैं। शुरू करने के लिए अभी <strong className="text-emerald-300">Free रजिस्ट्रेशन (₹0)</strong> या <strong className="text-amber-300">Join / Login</strong> करें।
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
                  <div className="font-black text-emerald-300 truncate">Free Gamer ₹0</div>
                  <div className="text-[11px] text-slate-300 truncate">120 Coins + 50 XP बोनस</div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-900/60 to-slate-900/90 border border-sky-400/40 flex items-center gap-2.5 shadow-md">
                <div className="w-8 h-8 rounded-xl logo-3d-box-blue flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-sky-300 truncate">8-Seat वॉइस क्लब</div>
                  <div className="text-[11px] text-slate-300 truncate">Draw, Spy, Mic Grab</div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-900/60 to-slate-900/90 border border-amber-400/40 flex items-center gap-2.5 shadow-md">
                <div className="w-8 h-8 rounded-xl logo-3d-box flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4 text-slate-950" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-amber-300 truncate">रैंक व रॉकेट गिफ्ट</div>
                  <div className="text-[11px] text-slate-300 truncate">डेली मिशन व लीडरबोर्ड</div>
                </div>
              </div>
            </div>

            {/* 3D Satrangi Registration, Join & Login Buttons */}
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenFreeRegister}
                  className="btn-3d-rainbow-special w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 text-black whitespace-nowrap"
                >
                  <Zap className="w-4 h-4 text-black shrink-0" />
                  <span className="truncate">Free Gamer रजिस्टर (₹0)</span>
                </button>

                <button
                  type="button"
                  onClick={() => (onOpenPaidRegister ? onOpenPaidRegister() : onOpenFreeRegister())}
                  className="btn-3d-emerald w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 text-white whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">मेंबर Join Now (₹10+)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenLogin}
                className="btn-3d-gold w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 text-slate-950 whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 text-slate-950 shrink-0" />
                <span className="truncate">पहले से खाता है? अभी Login करें →</span>
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-center gap-2 text-[11px] text-emerald-300 font-bold text-center">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>लॉगिन करते ही आपका पूरा IOIS PLAY INDIA डैशबोर्ड तुरंत अनलॉक हो जाएगा</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ConfettiBurst active={hubConfetti} />
      <GiftRocketOverlay activeGift={activeGiftFx} />

      {/* Toast Notification Banner */}
      {noticeBanner && (
        <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white font-black text-xs sm:text-sm shadow-lg flex items-center justify-between gap-2 play-keep-white">
          <span>{noticeBanner}</span>
          <button type="button" onClick={() => setNoticeBanner(null)} className="cursor-pointer font-black">✕</button>
        </div>
      )}

      {/* ==================== TOP IOIS PLAY INDIA HEADER ==================== */}
      <div className="rounded-3xl p-3.5 sm:p-4 bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-950 keep-dark border-2 border-amber-400/50 shadow-xl text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: User Avatar + Brand */}
          <div className="flex items-center gap-3 min-w-0">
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
                photoUrl={currentUser?.photoUrl}
                name={currentUser?.fullName || 'Guest'}
                size={48}
                className="ring-2 ring-amber-400 group-hover:scale-105 transition"
              />
              <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black border border-slate-950">
                Lv.{playerStats?.level || 1}
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-xl font-black tracking-tight text-rainbow-glow-3d truncate">
                  IOIS PLAY INDIA
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 text-[10px] font-black whitespace-nowrap">
                  Play &amp; Chat with Friends
                </span>
              </div>
              <div className="text-xs text-slate-300 font-bold truncate">
                {currentUser
                  ? `${currentUser.fullName} · ${playerStats?.rankTitle || 'Rookie Gamer'}`
                  : '100% Free Gamer Mode (₹0) — जुड़ें व गेम्स खेलें!'}
              </div>
            </div>
          </div>

          {/* Right: Sound FX Toggle + Coins Counter + Quick Play + Events */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setSoundEnabled(next);
                if (next) soundFx.pop();
              }}
              className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center text-amber-300 cursor-pointer transition"
              title={soundOn ? 'गेम साउंड बंद करें (Mute)' : 'गेम साउंड चालू करें (Unmute)'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-amber-400/50 shadow-inner">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black text-amber-300 tabular-nums">
                {playerStats?.coins ?? 120}
              </span>
              <button
                type="button"
                onClick={handleFreeRefill}
                className="w-5 h-5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center cursor-pointer"
                title="Free Coins Refill (जब Coins 40 से कम हों)"
              >
                +
              </button>
            </div>

            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={handleQuickPlay}
                  className="btn-3d-rainbow px-3 py-1.5 rounded-full text-xs font-black text-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="1 क्लिक में सबसे लाइव रूम में खेलना शुरू करें"
                >
                  <Zap className="w-3.5 h-3.5 text-black" />
                  <span>Quick Play</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('tasks')}
                  className="btn-3d-emerald px-3 py-1.5 rounded-full text-xs font-black text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{canDailySpin ? 'Spin & Tasks' : 'Events'}</span>
                  {unclaimedTasksCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-[10px] font-black text-white">
                      {unclaimedTasksCount}
                    </span>
                  )}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenFreeRegister}
                  className="btn-3d-rainbow px-3 py-1.5 rounded-full text-xs font-black text-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 text-black" />
                  <span>Free Gamer ₹0</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="btn-3d-gold px-3 py-1.5 rounded-full text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Login</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ==================== QUICK 5 ACTION BAR ==================== */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-3 mt-4 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => setActiveModal('ranking')}
            className="flex flex-col items-center gap-1 p-2 rounded-2xl hover:bg-white/10 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
              <Trophy className="w-5 h-5 text-slate-950" />
            </div>
            <span className="text-[10px] sm:text-xs font-black text-white play-keep-white whitespace-nowrap">
              Ranking
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('fun_card')}
            className="flex flex-col items-center gap-1 p-2 rounded-2xl hover:bg-white/10 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center shadow-lg">
              <Layers className="w-5 h-5 text-slate-950" />
            </div>
            <span className="text-[10px] sm:text-xs font-black text-white play-keep-white whitespace-nowrap">
              Fun Card
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('tasks')}
            className="relative flex flex-col items-center gap-1 p-2 rounded-2xl hover:bg-white/10 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center shadow-lg">
              <CheckSquare className="w-5 h-5 text-white" />
            </div>
            {unclaimedTasksCount > 0 && (
              <span className="absolute top-1.5 right-3 sm:right-6 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-slate-950" />
            )}
            <span className="text-[10px] sm:text-xs font-black text-white play-keep-white whitespace-nowrap">
              Tasks
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'rooms' ? 'lobby' : 'rooms')}
            className="flex flex-col items-center gap-1 p-2 rounded-2xl hover:bg-white/10 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center shadow-lg">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <span className="text-[10px] sm:text-xs font-black text-white play-keep-white whitespace-nowrap">
              Game Room
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('partner_gifts')}
            className="flex flex-col items-center gap-1 p-2 rounded-2xl hover:bg-white/10 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-400 to-amber-400 flex items-center justify-center shadow-lg">
              <Heart className="w-5 h-5 text-white fill-white" />
            </div>
            <span className="text-[10px] sm:text-xs font-black text-white play-keep-white whitespace-nowrap">
              Activity
            </span>
          </button>
        </div>
      </div>

      {/* ==================== ACTIVE GAME & VOICE ARENA VIEW ==================== */}
      {viewMode === 'arena' && activeRoom && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setViewMode('lobby')}
              className="btn-3d-dark px-3.5 py-1.5 rounded-xl text-xs font-black text-amber-300 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to IOIS PLAY INDIA Lobby</span>
            </button>

            <div className="flex flex-wrap gap-1.5">
              {GAME_CATALOG.filter((g) => g.id !== 'party_club').slice(0, 6).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => openGameOrRoom(g)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition ${
                    selectedGameId === g.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {g.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7">
              <PlayGamesArena
                room={activeRoom}
                activeTabGame={selectedGameId}
                currentUserId={currentUser?.userId || ''}
                drawSecretWord={drawSecretWord}
                spySecret={spySecret}
                werewolfRole={werewolfRole}
                liveStrokes={liveStrokes}
                onStartGame={(gid) => sendWsEvent('game:start', { gameType: gid })}
                onGameAction={(action, payload) => sendWsEvent('game:action', { action, ...payload })}
                onSendDrawStroke={(stroke) => {
                  setLiveStrokes((prev) => [...prev, stroke]);
                  sendWsEvent('draw:stroke', stroke);
                }}
                onDrawControl={(cmd) => sendWsEvent(cmd)}
                onSendGift={(giftId) => sendWsEvent('party:gift', { giftId, targetUserId: activeRoom.hostUserId })}
                onSoloReward={handleSoloReward}
              />
            </div>

            <div className="lg:col-span-5">
              <PartyRoomStage
                room={activeRoom}
                currentUserId={currentUser?.userId || ''}
                micActive={micActive}
                micMuted={micMuted}
                connectedAudioPeers={connectedAudioPeers}
                giftsCatalog={giftsCatalog}
                onChangeTheme={(theme) => sendWsEvent('room:theme', { theme })}
                onTakeSeat={handleTakeSeat}
                onLeaveSeat={handleLeaveSeat}
                onToggleMicMute={handleToggleMute}
                onSendChat={(text) => sendWsEvent('chat:send', { text })}
                onSendGift={(giftId, targetUserId) => sendWsEvent('party:gift', { giftId, targetUserId })}
                onSyncYouTube={(youtubeId, title) =>
                  sendWsEvent('media:sync', { youtubeId, title, playing: true })
                }
                onCopyInvite={(code) => {
                  navigator.clipboard?.writeText(code).catch(() => {});
                  soundFx.pop();
                  showToast(`📋 Room Invite Code ${code} कॉपी हो गया!`);
                }}
                onShareRoomLink={handleShareRoomInvite}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== GAME ROOM DIRECTORY / CREATE ROOM VIEW ==================== */}
      {viewMode === 'rooms' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-black flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>Live Party Rooms &amp; Voice Clubs ({roomsList.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => setViewMode('lobby')}
              className="btn-3d-dark px-3 py-1.5 rounded-xl text-xs font-black text-amber-300 cursor-pointer"
            >
              ← Games Hub
            </button>
          </div>

          {/* Join by Invite Code + Create Custom Club */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <form onSubmit={handleCreateRoom} className="p-3.5 rounded-2xl bg-slate-900/90 keep-dark border border-slate-700 space-y-2.5 text-white">
              <div className="text-xs font-black text-amber-300">+ Create Custom IOIS Party Club</div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Club Room Name..."
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <select
                  value={newRoomTheme}
                  onChange={(e) => setNewRoomTheme(e.target.value as RoomThemeId)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="starry_castle">Starry Castle</option>
                  <option value="neon_heart">Neon Heart</option>
                  <option value="royal_celebration">Royal Hall</option>
                  <option value="cinema_watch">Watch Party</option>
                </select>
                <button type="submit" className="btn-3d-emerald px-3.5 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer">
                  Create
                </button>
              </div>
            </form>

            <div className="p-3.5 rounded-2xl bg-slate-900/90 keep-dark border border-slate-700 space-y-2.5 text-white">
              <div className="text-xs font-black text-sky-300">Join Private Club by Invite Code</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter 6-char code..."
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white uppercase"
                />
                <button
                  type="button"
                  onClick={() => handleJoinRoomById(undefined, inviteCodeInput)}
                  className="btn-3d-sapphire px-4 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer"
                >
                  Join Code
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {roomsList.map((r) => (
              <div
                key={r.roomId}
                className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 keep-dark border border-indigo-500/35 text-white flex flex-col justify-between gap-3 shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 text-[10px] font-black uppercase">
                      {r.theme.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-300">
                      🎙️ {r.activeSpeakers}/{r.maxSeats} · 👥 {r.activePlayers}
                    </span>
                  </div>
                  <h4 className="text-sm font-black text-white play-keep-white mt-2">{r.name}</h4>
                  <p className="text-xs text-slate-300 mt-0.5">{r.topic}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleJoinRoomById(r.roomId)}
                  className="btn-3d-rainbow w-full py-2 rounded-xl text-xs font-black text-black cursor-pointer"
                >
                  Enter Voice Room →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== MAIN IOIS PLAY INDIA GAMES LOBBY ==================== */}
      {viewMode === 'lobby' && (
        <div className="space-y-5">
          {/* Games Section Heading */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-amber-400" />
              <span>Games</span>
            </h3>
            <button
              type="button"
              onClick={() => setViewMode('rooms')}
              className="text-xs font-black text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              <span>Game Rooms ({roomsList.length}) →</span>
            </button>
          </div>

          {/* 4 Signature Full-Width Glossy Hero Game Banners (Matching Screenshots) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {heroGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => openGameOrRoom(game)}
                className={`group relative overflow-hidden rounded-3xl p-4 sm:p-5 bg-gradient-to-r ${game.gradient} text-left shadow-xl hover:scale-[1.01] active:scale-[0.99] transition cursor-pointer flex items-center justify-between gap-3 border border-white/25`}
              >
                <div className="min-w-0 z-10 space-y-1">
                  {game.badge && (
                    <span className="inline-block px-2 py-0.5 rounded-full bg-white/25 text-[10px] font-black text-white play-keep-white tracking-wider">
                      {game.badge}
                    </span>
                  )}
                  <h4 className="text-lg sm:text-xl font-black text-white play-keep-white truncate">
                    {game.title}
                  </h4>
                  <p className="text-xs text-white/90 play-keep-white font-semibold line-clamp-2">
                    {game.subtitle}
                  </p>
                </div>

                <div className="shrink-0 z-10 group-hover:scale-110 group-hover:-rotate-3 transition duration-300">
                  <GameCardArtwork gameId={game.id} />
                </div>

                <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 blur-xl pointer-events-none" />
              </button>
            ))}
          </div>

          {/* 2-Column Compact Vibrant Illustrated Game Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {gridGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => openGameOrRoom(game)}
                className={`group relative overflow-hidden rounded-2xl p-3 bg-gradient-to-br ${game.gradient} text-left shadow-lg hover:-translate-y-0.5 active:scale-95 transition cursor-pointer flex flex-col justify-between min-h-[116px] border border-white/20`}
              >
                <div className="z-10">
                  <h4 className="text-sm sm:text-base font-black text-white play-keep-white leading-tight">
                    {game.title}
                  </h4>
                  <p className="text-[10px] text-white/90 play-keep-white font-semibold mt-0.5 line-clamp-1">
                    {game.subtitle}
                  </p>
                </div>
                <div className="self-end -mr-1 -mb-1 z-10 group-hover:scale-110 transition">
                  <GameCardArtwork gameId={game.id} className="!w-14 !h-14" />
                </div>
              </button>
            ))}
          </div>

          {/* ==================== EXPLORE ONLINE FRIENDS ==================== */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-400" />
                <span>Explore</span>
                <span className="text-xs font-bold text-slate-400">Online Friends &amp; Players</span>
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal('ranking')}
                className="text-xs font-black text-amber-400 hover:underline cursor-pointer"
              >
                View All →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {leaderboard.slice(0, 6).map((player) => (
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
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <AvatarCharacter
                      preset={player.avatarPreset}
                      photoUrl={player.photoUrl}
                      name={player.fullName}
                      size={42}
                    />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-white truncate">
                        {player.fullName}
                      </div>
                      <div className="text-[10px] text-amber-300 font-bold truncate">
                        Lv.{player.level} · {player.rankTitle}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        player.online
                          ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {player.online ? 'Online' : `🪙 ${player.coins}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProfile(player);
                        setActiveModal('profile');
                      }}
                      className="px-2.5 py-1 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 text-sky-200 text-[10px] font-black cursor-pointer"
                    >
                      Card
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== POPUP MODALS (PROFILE / TASKS / PARTNER / RANKING) ==================== */}
      <PlayModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        playerStats={playerStats}
        selectedProfile={selectedProfile}
        leaderboard={leaderboard}
        tasks={tasks}
        giftsCatalog={giftsCatalog}
        canDailyCheckIn={canDailyCheckIn}
        canDailySpin={canDailySpin}
        onDailyCheckIn={handleDailyCheckIn}
        onDailySpin={handleDailySpin}
        onClaimTask={handleClaimTask}
        onSaveAvatar={handleSaveAvatar}
        onSendGiftToUser={(targetUserId, giftId) => {
          const gift = giftsCatalog[giftId] || { icon: '🚀', label: 'Galaxy Rocket FX' };
          triggerGiftFx(currentUser?.fullName || 'You', gift.icon, gift.label);
          if (activeRoom) {
            sendWsEvent('party:gift', { giftId, targetUserId });
          } else {
            showToast(`${gift.icon} ${gift.label} launched! किसी Party Club रूम में भेजकर Live XP कमाएं।`);
          }
        }}
        onStartChatWithUser={(uid) => {
          if (onOpenPublicProfile) {
            onOpenPublicProfile(uid);
          } else {
            setViewMode('rooms');
          }
        }}
      />
    </div>
  );
};

export default GamingPartyHub;
