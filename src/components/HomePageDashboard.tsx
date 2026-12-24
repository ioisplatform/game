import React, { useEffect, useRef, useState } from 'react';
import { PageType, UserProfile } from '../types';
import { PartyGameId } from '../types/playHub';
import {
  Bell,
  ChevronRight,
  MessageCircle,
  Gamepad2,
  Home,
  Mic,
  Compass,
  User,
  DoorOpen,
  LayoutGrid,
  Radio,
  Zap,
} from 'lucide-react';
import { IoisOfficialLogo, IoisBrandWordmark } from './IoisOfficialLogo';
import { GameCardArtwork } from './play/PlayArtworks';
import headerRankingIcon3d from '../assets/images/header_icon_ranking_3d_1797671755218.jpg';
import headerTasksIcon3d from '../assets/images/header_icon_tasks_3d_1797671751701.jpg';
import headerFriendsIcon3d from '../assets/images/header_icon_friends_3d_1797671755723.jpg';
import headerVoiceIcon3d from '../assets/images/header_icon_voiceroom_3d_1797671754360.jpg';
import { IoisCoin3D } from './play/IoisCoin3D';
import { LiveAnimatedAvatar } from './play/LiveAnimatedAvatar';
import { AnimatedCounterTicker } from './play/AnimatedCounterTicker';
import { DailyStreakMissionsCard } from './play/DailyStreakMissionsCard';
import { OnlineFriendsRow } from './play/OnlineFriendsRow';
import {
  emitStatsRewardDiff,
  emitBalanceSync,
  IOIS_BALANCE_SYNC_EVENT,
  BalanceSyncPayload,
} from '../utils/celebrationBus';
import { getAuthHeaders } from '../services/userService';
import {
  GamerProgressClient,
  LeaderboardEntryClient,
  QuickJoinRoomSummary,
  StarterMissionItem,
} from '../types/playHub';
import { EcosystemBootstrapResponse, fetchEcosystemBootstrap } from '../services/ecosystemClient';
import { HELP_FAQ_ARTICLES, INVITE_REWARD_TIERS } from '../data/ioisEcosystemCatalog';
import { DiscoverHubPanel, MeAccountHub } from './play/MeAccountAndSupportSuite';
import { EcosystemModalsHost, EcosystemModalKind } from './play/EcosystemModalsHost';
import { getProfileFrameById } from '../data/profileFramesData';
import { DEFAULT_AVATAR_SVG, getSafeAvatarUrl } from '../utils/defaultAvatar';

interface HomePageDashboardProps {
  currentUser?: UserProfile | null;
  sponsorId?: string;
  sponsorUser?: UserProfile | null;
  onNavigate: (page: PageType) => void;
  onOpenLogin: () => void;
  onLogout?: () => void;
  onUserUpdated?: (user: UserProfile) => void;
  onOpenAiChat: () => void;
  onOpenRegister?: (planId?: number, sponsorId?: string) => void;
  onOpenSponsorAddMember?: (planId?: number) => void;
  onOpenChatHelp?: () => void;
  onOpenDashboard?: () => void;
  onOpenProfileEdit?: () => void;
  onOpenPublicProfile?: (target: UserProfile | string) => void;
  onOpenIdCard?: () => void;
  onOpenSponsorCard?: () => void;
  onSetSponsorId?: (id: string) => void;
  onClearSponsorId?: () => void;
  onOpenBackgroundStudio?: () => void;
  onOpenThemeModal?: () => void;
  onSelectPlanForRegister?: (planId: number) => void;
  onOpenFestivalWelcome?: () => void;
  onOpenPopupPage?: (page: PageType) => void;
  onOpenFestivalModal?: () => void;
  onOpenRashifalModal?: () => void;
  onOpenPhotoCompressor?: () => void;
  suppressHomePopup?: boolean;
  // IOIS GAMING INDIA callbacks & locked shell controls
  onOpenGamingJoin?: (targetLabel?: string, pendingTarget?: string) => void;
  onOpenVoiceRoom?: () => void;
  onOpenGameRooms?: () => void;
  onOpenRanking?: () => void;
  onOpenWeeklyRewards?: () => void;
  onOpenTasksHub?: () => void;
  onOpenEvents?: () => void;
  onOpenGoldShop?: () => void;
  hasUnclaimedWeekly?: boolean;
  onLaunchGame?: (gameId: PartyGameId | 'party_club', roomId?: string) => void;
  currentMode?: 'dark' | 'light';
  onToggleMode?: () => void;
  unreadCount?: number;
  onOpenNotifications?: () => void;
  onOpenServicesModal?: () => void;
}

interface HomeGameCard {
  id: string;
  gameId: PartyGameId;
  artId: PartyGameId | 'hide_seek';
  title: string;
  subtitle: string;
  gradient: string;
  tag?: 'HOT' | 'NEW';
  roomId: string;
}

const HOME_GRID_GAMES: HomeGameCard[] = [
  {
    id: 'quiz_battle',
    gameId: 'quiz_battle',
    artId: 'quiz_battle',
    title: 'Quiz Battle',
    subtitle: 'Fast Trivia',
    gradient: 'from-[#f6a623] via-[#f5b42e] to-[#e68a00]',
    tag: 'HOT',
    roomId: 'club-official-voice',
  },
  {
    id: 'reflex_math',
    gameId: 'reflex_math',
    artId: 'reflex_math',
    title: 'Race to Win',
    subtitle: 'Speed Math',
    gradient: 'from-[#ffc83d] via-[#ffb72b] to-[#f29f05]',
    tag: 'NEW',
    roomId: 'club-official-voice',
  },
  {
    id: 'tricksters',
    gameId: 'bomb_cats',
    artId: 'bomb_cats',
    title: "Trickster's Cafe",
    subtitle: 'Bluff & Bomb',
    gradient: 'from-[#9c6238] via-[#8b542f] to-[#6d3f20]',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'hide_seek',
    gameId: 'space_werewolf',
    artId: 'hide_seek',
    title: 'Hide And Seek',
    subtitle: 'Escape Live',
    gradient: 'from-[#28c5d9] via-[#1ab5c8] to-[#0c95a8]',
    roomId: 'club-spy-werewolf',
  },
  {
    id: 'space_werewolf',
    gameId: 'space_werewolf',
    artId: 'space_werewolf',
    title: 'Space Werewolf',
    subtitle: 'Find Impostor',
    gradient: 'from-[#8179f7] via-[#7167eb] to-[#584cd4]',
    roomId: 'club-spy-werewolf',
  },
  {
    id: 'oh_my_card',
    gameId: 'oh_my_card',
    artId: 'oh_my_card',
    title: 'Oh My Card',
    subtitle: '+2 & Wilds',
    gradient: 'from-[#83cf4f] via-[#70c03e] to-[#52a327]',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'ludo_dice',
    gameId: 'ludo_dice',
    artId: 'ludo_dice',
    title: 'Ludo',
    subtitle: 'Dice Sprint',
    gradient: 'from-[#a66df0] via-[#9052e0] to-[#7436c7]',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'draw_guess',
    gameId: 'draw_guess',
    artId: 'draw_guess',
    title: 'Guess My Drawing',
    subtitle: 'Live Sketch',
    gradient: 'from-[#95d654] via-[#82c941] to-[#64ad27]',
    roomId: 'club-draw-guess',
  },
  {
    id: 'mic_grab',
    gameId: 'mic_grab',
    artId: 'mic_grab',
    title: 'Mic Grab',
    subtitle: 'Karaoke Stage',
    gradient: 'from-[#ff648b] via-[#fa4b78] to-[#e63363]',
    roomId: 'club-mic-karaoke',
  },
  {
    id: 'gobang',
    gameId: 'gobang',
    artId: 'gobang',
    title: 'Gobang',
    subtitle: '5-in-a-Row',
    gradient: 'from-[#a8cf3a] via-[#93bf28] to-[#76a114]',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'color_arena',
    gameId: 'color_arena',
    artId: 'color_arena',
    title: 'Color Arena',
    subtitle: 'Color Rush',
    gradient: 'from-[#f9b23c] via-[#f29f24] to-[#de8210]',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'tile_connect',
    gameId: 'tile_connect',
    artId: 'tile_connect',
    title: 'Bingo',
    subtitle: 'Tile Match',
    gradient: 'from-[#6f7ced] via-[#5c68df] to-[#4550c7]',
    tag: 'NEW',
    roomId: 'club-official-voice',
  },
];

const EXTRA_GAMES: Array<{ id: PartyGameId; label: string; roomId: string }> = [
  { id: 'tic_tac_toe', label: 'Tic-Tac-Toe', roomId: 'club-official-voice' },
  { id: 'whos_spy', label: "Who's the Spy", roomId: 'club-spy-werewolf' },
  { id: 'kbc_crorepati', label: 'कौन बनेगा IOIS WINNER 🏆', roomId: 'club-kbc-hotseat' },
];

const GAME_NAME_MAP: Record<string, string> = {
  whos_spy: "Who's the Spy",
  draw_guess: 'Guess My Drawing',
  space_werewolf: 'Space Werewolf',
  oh_my_card: 'Oh My Card',
  ludo_dice: 'Ludo',
  tile_connect: 'Bingo',
  mic_grab: 'Mic Grab',
  bomb_cats: "Trickster's Cafe",
  gobang: 'Gobang',
  quiz_battle: 'Quiz Battle',
  color_arena: 'Color Arena',
  tic_tac_toe: 'Tic-Tac-Toe',
  reflex_math: 'Speed Math',
  kbc_crorepati: 'कौन बनेगा IOIS COINS WINNER 🏆',
};

export const HomePageDashboard: React.FC<HomePageDashboardProps> = ({
  currentUser,
  onNavigate,
  onOpenLogin,
  onLogout,
  onUserUpdated,
  onOpenRegister,
  onOpenChatHelp,
  onOpenDashboard,
  onOpenProfileEdit,
  onOpenPublicProfile,
  onOpenPopupPage,
  onOpenGamingJoin,
  onOpenVoiceRoom,
  onOpenGameRooms,
  onOpenRanking,
  onOpenWeeklyRewards,
  onOpenTasksHub,
  onOpenEvents,
  onOpenGoldShop,
  hasUnclaimedWeekly = false,
  onLaunchGame,
  currentMode = 'dark',
  onToggleMode,
  onOpenThemeModal,
  unreadCount = 0,
  onOpenNotifications,
  onOpenServicesModal,
}) => {
  const [activeBottomTab, setActiveBottomTab] = useState<'games' | 'voice' | 'chats' | 'discover' | 'me'>('games');
  const [liveCatalog, setLiveCatalog] = useState<{
    totalLivePlayers: number;
    totalRooms: number;
    activeByGame: Record<string, { activePlayers: number; liveRooms: number }>;
    quickJoinRooms: QuickJoinRoomSummary[];
  }>({ totalLivePlayers: 0, totalRooms: 7, activeByGame: {}, quickJoinRooms: [] });
  const [serverRecentIds, setServerRecentIds] = useState<string[] | null>(null);
  const [explorePlayers, setExplorePlayers] = useState<LeaderboardEntryClient[]>([]);
  const [homePlayerStats, setHomePlayerStats] = useState<GamerProgressClient | null>(null);
  const [starterMissions, setStarterMissions] = useState<StarterMissionItem[]>([]);
  const [canDailyCheckIn, setCanDailyCheckIn] = useState(false);
  const [ecoBootstrap, setEcoBootstrap] = useState<EcosystemBootstrapResponse | null>(null);
  const [ecoModal, setEcoModal] = useState<EcosystemModalKind>(null);
  const [failedQuickIcons, setFailedQuickIcons] = useState<Record<string, boolean>>({});
  const [frameSyncTick, setFrameSyncTick] = useState(0);
  const [liveCoinsOverride, setLiveCoinsOverride] = useState<number | null>(null);
  const [balanceDeltaBadge, setBalanceDeltaBadge] = useState<{ key: number; delta: number } | null>(null);
  const walletPillRef = useRef<HTMLButtonElement | null>(null);
  const deltaBadgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onFrameUpdated = () => setFrameSyncTick((t) => t + 1);
    window.addEventListener('iois_user_frame_updated', onFrameUpdated);
    return () => window.removeEventListener('iois_user_frame_updated', onFrameUpdated);
  }, []);

  useEffect(() => {
    if (!currentUser?.userId) {
      setLiveCoinsOverride(null);
      return;
    }
    const uid = currentUser.userId.toUpperCase();
    const onBalanceSync = (ev: Event) => {
      const detail = (ev as CustomEvent<BalanceSyncPayload>).detail;
      if (!detail) return;
      if (detail.userId && detail.userId.toUpperCase() !== uid) return;
      const nextCoins = Math.max(0, Math.round(Number(detail.coins ?? 0)));
      setLiveCoinsOverride(nextCoins);
      setHomePlayerStats((prev) =>
        prev
          ? {
              ...prev,
              ...(detail.progress || {}),
              coins: nextCoins,
              ...(detail.xp !== undefined ? { xp: detail.xp } : {}),
              ...(detail.charms !== undefined ? { charms: detail.charms } : {}),
            }
          : prev
      );
      setEcoBootstrap((prev) =>
        prev?.playerStats
          ? {
              ...prev,
              playerStats: {
                ...prev.playerStats,
                coins: nextCoins,
              },
            }
          : prev
      );
      if (detail.delta && detail.delta !== 0) {
        setBalanceDeltaBadge({ key: Date.now() + Math.random(), delta: detail.delta });
        if (deltaBadgeTimerRef.current) window.clearTimeout(deltaBadgeTimerRef.current);
        deltaBadgeTimerRef.current = window.setTimeout(() => setBalanceDeltaBadge(null), 2200);
      }
    };
    window.addEventListener(IOIS_BALANCE_SYNC_EVENT, onBalanceSync);
    return () => {
      window.removeEventListener(IOIS_BALANCE_SYNC_EVENT, onBalanceSync);
      if (deltaBadgeTimerRef.current) window.clearTimeout(deltaBadgeTimerRef.current);
    };
  }, [currentUser?.userId]);

  const effectiveHeaderCoins = liveCoinsOverride ?? homePlayerStats?.coins ?? currentUser?.gamerStats?.coins ?? 0;

  const headerEquippedFrame = React.useMemo(() => {
    let cached: string | null = null;
    try {
      cached = currentUser?.userId
        ? localStorage.getItem(`iois_user_frame_${currentUser.userId}`)
        : null;
    } catch {}
    return getProfileFrameById(cached || currentUser?.profileFrameId || 'quantum-16d-hypercube');
  }, [currentUser?.userId, currentUser?.profileFrameId, frameSyncTick]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const syncLiveHomeCatalog = async () => {
      try {
        const [res, rankRes] = await Promise.all([
          fetch('/api/gaming/catalog', { signal: controller.signal }),
          fetch('/api/gaming/rankings?category=popularity&limit=16', { signal: controller.signal }).catch(() => null),
        ]);
        const data = await res.json();
        if (active && data?.success) {
          setLiveCatalog({
            totalLivePlayers: Number(data.totalLivePlayers || 0),
            totalRooms: Number(data.totalRooms || 7),
            activeByGame: data.activeByGame || {},
            quickJoinRooms: Array.isArray(data.quickJoinRooms) ? data.quickJoinRooms : [],
          });
        }
        if (rankRes && rankRes.ok) {
          const rData = await rankRes.json();
          if (active && rData?.success && Array.isArray(rData.rankings)) {
            setExplorePlayers(rData.rankings);
          }
        }
      } catch {
        // ignore transient network errors
      }
    };

    syncLiveHomeCatalog();
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        void syncLiveHomeCatalog();
      }
    }, 30000);
    const onVis = () => {
      if (!document.hidden) void syncLiveHomeCatalog();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => {
    if (!currentUser?.userId) {
      setServerRecentIds(null);
      setHomePlayerStats(null);
      return;
    }
    let active = true;
    const controller = new AbortController();
    Promise.all([
      fetch(`/api/gaming/bootstrap?userId=${encodeURIComponent(currentUser.userId)}&lite=1`, {
        signal: controller.signal,
        headers: { ...getAuthHeaders(false) },
        credentials: 'include',
      })
        .then((r) => r.json())
        .catch(() => null),
      fetchEcosystemBootstrap(currentUser.userId, { lite: true }).catch(() => null),
    ]).then(([data, eco]) => {
      if (!active) return;
      if (data?.success && data.playerStats) {
        setHomePlayerStats(data.playerStats);
        setLiveCoinsOverride(Number(data.playerStats.coins ?? 0));
        if (Array.isArray(data.playerStats.recentlyPlayed)) {
          setServerRecentIds(data.playerStats.recentlyPlayed);
        }
        if (Array.isArray(data.starterMissions)) {
          setStarterMissions(data.starterMissions);
        }
        if (typeof data.canDailyCheckIn === 'boolean') {
          setCanDailyCheckIn(data.canDailyCheckIn);
        }
      }
      if (eco?.success) {
        setEcoBootstrap(eco);
        if (eco.playerStats) {
          setHomePlayerStats(eco.playerStats);
          setLiveCoinsOverride(Number(eco.playerStats.coins ?? 0));
        }
      }
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [currentUser?.userId]);

  const requireGamerAccess = (label: string, pendingTarget: string, actionWhenAuthed: () => void) => {
    if (!currentUser) {
      if (onOpenGamingJoin) {
        onOpenGamingJoin(label, pendingTarget);
      } else {
        onOpenRegister?.(0);
      }
      return;
    }
    actionWhenAuthed();
  };

  const handleOpenGame = (gameId: PartyGameId | 'party_club', label: string, roomId?: string) => {
    setActiveBottomTab('games');
    const pendingToken =
      gameId === 'party_club'
        ? roomId || 'club-official-voice'
        : roomId
        ? `game:${gameId}@${roomId}`
        : `game:${gameId}`;
    requireGamerAccess(label, pendingToken, () => {
      if (currentUser?.userId && gameId !== 'party_club') {
        setServerRecentIds((prev) => [gameId, ...(prev || []).filter((x) => x !== gameId)].slice(0, 6));
        fetch('/api/gaming/recently-played', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
          credentials: 'include',
          body: JSON.stringify({ userId: currentUser.userId, gameId }),
        }).catch(() => {});
      }
      if (onLaunchGame) {
        onLaunchGame(gameId, roomId);
      } else if (onOpenPopupPage) {
        onOpenPopupPage('gaming-club');
      } else {
        onNavigate('gaming-club');
      }
    });
  };

  const handleOpenVoice = () => {
    setActiveBottomTab('voice');
    requireGamerAccess('Voice Room', 'club-official-voice', () => {
      if (onOpenVoiceRoom) {
        onOpenVoiceRoom();
      } else if (onOpenPopupPage) {
        onOpenPopupPage('gaming-club');
      } else {
        onNavigate('gaming-club');
      }
    });
  };

  const handleOpenGameRooms = () => {
    setActiveBottomTab('voice');
    requireGamerAccess('Game Rooms', 'rooms', () => {
      if (onOpenGameRooms) {
        onOpenGameRooms();
      } else if (onOpenVoiceRoom) {
        onOpenVoiceRoom();
      } else if (onOpenPopupPage) {
        onOpenPopupPage('gaming-club');
      } else {
        onNavigate('gaming-club');
      }
    });
  };

  const handleOpenRanking = () => {
    requireGamerAccess('Ranking', 'modal:ranking', () => {
      if (onOpenRanking) onOpenRanking();
      else if (onLaunchGame) onLaunchGame('party_club', 'club-official-voice');
      else if (onOpenPopupPage) onOpenPopupPage('gaming-club');
      else onNavigate('gaming-club');
    });
  };

  // Once claimed for today (`hasUnclaimedWeekly === false`), clicking Tasks/Events opens Live Arena Tasks instead of Weekly Rewards popup
  const handleOpenTasksOrEvents = () => {
    requireGamerAccess('Tasks & Rewards', hasUnclaimedWeekly ? 'modal:weekly_rewards' : 'modal:tasks', () => {
      if (hasUnclaimedWeekly && onOpenWeeklyRewards) {
        onOpenWeeklyRewards();
      } else if (onOpenTasksHub) {
        onOpenTasksHub();
      } else if (onOpenPopupPage) {
        onOpenPopupPage('gaming-club');
      } else {
        onNavigate('gaming-club');
      }
    });
  };

  const handleOpenEventCenter = () => {
    requireGamerAccess('Event Center', 'modal:events', () => {
      if (onOpenEvents) {
        onOpenEvents();
      } else if (onOpenTasksHub) {
        onOpenTasksHub();
      } else if (onOpenPopupPage) {
        onOpenPopupPage('gaming-club');
      } else {
        onNavigate('gaming-club');
      }
    });
  };

  const handleOpenGoldShop = () => {
    requireGamerAccess('IOIS Coins Exchange', 'modal:shop', () => {
      setEcoModal('coins_market');
    });
  };

  const handleOpenFriendsOrChats = () => {
    setActiveBottomTab('chats');
    requireGamerAccess('Friends & Chats', 'chat-help', () => {
      if (onOpenChatHelp) onOpenChatHelp();
      else if (onOpenPopupPage) onOpenPopupPage('chat-help');
      else onNavigate('chat-help');
    });
  };

  const handleHomeCheckIn = async () => {
    if (!currentUser?.userId) {
      onOpenLogin();
      return;
    }
    const res = await fetch('/api/gaming/daily-checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: currentUser.userId, fullName: currentUser.fullName }),
    });
    const data = await res.json();
    if (data?.success && data.progress) {
      const prevCoins = effectiveHeaderCoins;
      const nextCoins = Number(data.progress.coins ?? prevCoins);
      emitStatsRewardDiff(
        homePlayerStats ?? currentUser.gamerStats,
        data.progress,
        `Day ${data.streakDays || 1} Streak! Left: ${nextCoins.toLocaleString()} Gold`
      );
      emitBalanceSync({
        userId: currentUser.userId,
        coins: nextCoins,
        delta: nextCoins - prevCoins,
        xp: data.progress.xp,
        charms: data.progress.charms,
        sourceLabel: 'Daily Check-In',
        progress: data.progress,
      });
      setHomePlayerStats(data.progress);
      setCanDailyCheckIn(false);
      if (Array.isArray(data.starterMissions)) setStarterMissions(data.starterMissions);
      if (onUserUpdated) {
        onUserUpdated({
          ...currentUser,
          gamerStats: { ...(currentUser.gamerStats || {}), ...data.progress },
        });
      }
    }
  };

  const handleClaimStarterMission = async (missionId: string) => {
    if (!currentUser?.userId) return;
    const res = await fetch('/api/gaming/starter-missions/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: currentUser.userId, missionId }),
    });
    const data = await res.json();
    if (data?.success && data.progress) {
      const prevCoins = effectiveHeaderCoins;
      const nextCoins = Number(data.remainingCoins ?? data.progress.coins ?? prevCoins);
      emitStatsRewardDiff(
        homePlayerStats ?? currentUser.gamerStats,
        data.progress,
        `Mission Claimed! Left: ${nextCoins.toLocaleString()} Gold`
      );
      emitBalanceSync({
        userId: currentUser.userId,
        coins: nextCoins,
        delta: nextCoins - prevCoins,
        xp: data.progress.xp,
        charms: data.progress.charms,
        sourceLabel: 'Starter Mission',
        progress: data.progress,
      });
      setHomePlayerStats(data.progress);
      if (Array.isArray(data.starterMissions)) setStarterMissions(data.starterMissions);
      if (onUserUpdated) {
        onUserUpdated({
          ...currentUser,
          gamerStats: { ...(currentUser.gamerStats || {}), ...data.progress },
        });
      }
    }
  };

  const handleQuickJoinRoom = (room?: QuickJoinRoomSummary) => {
    const target = room || liveCatalog.quickJoinRooms[0];
    if (!target) {
      handleOpenGameRooms();
      return;
    }
    const gid = (target.activeGame || 'party_club') as PartyGameId | 'party_club';
    handleOpenGame(gid, target.name, target.roomId);
  };

  const liveRecentSource =
    serverRecentIds && serverRecentIds.length > 0
      ? serverRecentIds
      : currentUser?.gamerStats?.recentlyPlayed;

  const recentList =
    liveRecentSource && liveRecentSource.length > 0
      ? liveRecentSource.slice(0, 3)
      : [
          { id: 'oh_my_card', label: 'Oh My Card', roomId: 'club-cinema-royal' },
          { id: 'tile_connect', label: 'Bingo', roomId: 'club-official-voice' },
          { id: 'space_werewolf', label: 'Hide And Seek', roomId: 'club-spy-werewolf' },
        ];

  return (
    <div className="w-full max-w-[920px] mx-auto flex-1 min-h-0 flex flex-col rounded-2xl sm:rounded-[28px] bg-white text-[#1f2937] shadow-[0_18px_50px_rgba(15,23,42,0.16)] border border-slate-200/80 overflow-hidden">

      {/* ==================== 1. CLEAN LOCKED WHITE HEADER (EXACT PIC RHYTHM) ==================== */}
      <header className="shrink-0 bg-white px-3.5 sm:px-6 pt-2.5 pb-2 border-b border-slate-100 z-20">
        {/* Top Row: Avatar + Coins (Left) | Clean Voice Room Icon + Subtle Tools (Right) */}
        <div className="flex items-center justify-between gap-2">
          {currentUser ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => (onOpenPublicProfile ? onOpenPublicProfile(currentUser) : onOpenDashboard?.())}
                className="relative shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95"
                title={`${currentUser.fullName} — Open Profile`}
              >
                <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-br from-sky-300 via-sky-400 to-cyan-500 shadow-sm">
                  <img
                    src={getSafeAvatarUrl(currentUser.photoUrl, DEFAULT_AVATAR_SVG)}
                    alt={currentUser.fullName}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (e.currentTarget.src !== DEFAULT_AVATAR_SVG) {
                        e.currentTarget.src = DEFAULT_AVATAR_SVG;
                      }
                    }}
                    className="w-full h-full rounded-full object-cover object-top bg-sky-100"
                  />
                </div>
              </button>

              <button
                ref={walletPillRef}
                type="button"
                onClick={handleOpenGoldShop}
                className="relative inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-amber-50/70 hover:bg-amber-50 border border-amber-200/70 text-xs font-extrabold text-[#374151] cursor-pointer shrink-0 transition"
                title={`Remaining Gold Balance: ${effectiveHeaderCoins.toLocaleString()}`}
              >
                <IoisCoin3D variant="gold" size={18} />
                <AnimatedCounterTicker
                  value={effectiveHeaderCoins}
                  coinTier="gold"
                  burstAnchorRef={walletPillRef}
                  className="font-mono text-[13px] font-black text-[#1f2937] tabular-nums"
                  deltaClassName="text-amber-600"
                />
                {balanceDeltaBadge && (
                  <span
                    key={balanceDeltaBadge.key}
                    className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-black leading-none tabular-nums shadow-xs ${
                      balanceDeltaBadge.delta > 0
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {balanceDeltaBadge.delta > 0 ? `+${balanceDeltaBadge.delta}` : balanceDeltaBadge.delta}
                  </span>
                )}
                <span className="text-[11px] font-black text-amber-500 leading-none">+</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <IoisOfficialLogo size={34} variant="badge" className="shrink-0" />
              <div className="min-w-0 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenGamingJoin?.('Free Gamer Account', 'register')}
                  className="px-2.5 py-1 rounded-full bg-[#38bdf8] hover:brightness-105 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap transition shadow-xs"
                >
                  Join Free
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer whitespace-nowrap transition"
                >
                  Login
                </button>
              </div>
            </div>
          )}

          {/* Right: Clean Top-Right Voice Room Icon (Exact Pic Match) + Quiet Bell / Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer transition"
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={2} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose-500 text-white text-[8.5px] font-black flex items-center justify-center ring-2 ring-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenVoice}
              className="group flex flex-col items-center justify-center gap-0.5 px-1 py-0.5 rounded-xl hover:bg-sky-50 cursor-pointer transition"
              title="Open Voice Room"
            >
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#5eead4] via-[#38bdf8] to-[#0ea5e9] text-white flex items-center justify-center shadow-[0_3px_10px_rgba(56,189,248,0.34)] group-hover:scale-105 transition">
                <Home className="w-4 h-4" strokeWidth={2.4} />
              </span>
              <span className="text-[9px] font-semibold text-[#8e95a2] leading-none whitespace-nowrap">
                Voice Room
              </span>
            </button>

            {onOpenServicesModal && (
              <button
                type="button"
                onClick={onOpenServicesModal}
                aria-label="IOIS Menu"
                title="IOIS Menu & Tools"
                className="w-7 h-7 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer transition"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Centered 3 Circular Medallions — Ranking · Tasks · Friends (Exact Pic Match) */}
        <div className="grid grid-cols-3 gap-2 pt-3 pb-0.5 max-w-[360px] mx-auto">
          <button
            type="button"
            onClick={handleOpenRanking}
            className="group flex flex-col items-center gap-1 cursor-pointer"
          >
            <div className="relative w-11 h-11 rounded-full p-[2px] bg-gradient-to-br from-amber-200 via-purple-500 to-indigo-600 shadow-[0_6px_14px_rgba(124,58,237,0.28)] group-hover:-translate-y-0.5 transition">
              <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-purple-700 to-indigo-950 flex items-center justify-center">
                {!failedQuickIcons.ranking ? (
                  <img
                    src={headerRankingIcon3d}
                    alt="Ranking"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedQuickIcons((prev) => ({ ...prev, ranking: true }))}
                    className="w-full h-full object-cover object-center scale-[1.16]"
                  />
                ) : (
                  <span className="text-lg leading-none">🏆</span>
                )}
              </div>
              <span className="absolute -top-1 -right-0.5 text-[10px] leading-none">✨</span>
            </div>
            <span className="text-[11px] font-medium text-[#4b5563] leading-none">Ranking</span>
          </button>

          <button
            type="button"
            onClick={handleOpenTasksOrEvents}
            className="group flex flex-col items-center gap-1 cursor-pointer"
          >
            <div className="relative w-11 h-11 rounded-full p-[2px] bg-gradient-to-br from-sky-200 via-cyan-400 to-blue-500 shadow-[0_6px_14px_rgba(14,165,233,0.28)] group-hover:-translate-y-0.5 transition">
              <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center">
                {!failedQuickIcons.tasks ? (
                  <img
                    src={headerTasksIcon3d}
                    alt="Tasks"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedQuickIcons((prev) => ({ ...prev, tasks: true }))}
                    className="w-full h-full object-cover object-center scale-[1.16]"
                  />
                ) : (
                  <span className="text-lg leading-none">📋</span>
                )}
              </div>
              {hasUnclaimedWeekly && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </div>
            <span className="text-[11px] font-medium text-[#4b5563] leading-none">Tasks</span>
          </button>

          <button
            type="button"
            onClick={handleOpenFriendsOrChats}
            className="group flex flex-col items-center gap-1 cursor-pointer"
          >
            <div className="relative w-11 h-11 rounded-full p-[2px] bg-gradient-to-br from-emerald-200 via-teal-400 to-emerald-600 shadow-[0_6px_14px_rgba(16,185,129,0.28)] group-hover:-translate-y-0.5 transition">
              <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center">
                {!failedQuickIcons.friends ? (
                  <img
                    src={headerFriendsIcon3d}
                    alt="Friends"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedQuickIcons((prev) => ({ ...prev, friends: true }))}
                    className="w-full h-full object-cover object-center scale-[1.28]"
                  />
                ) : (
                  <span className="text-lg leading-none">👥</span>
                )}
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#4b5563] leading-none">Friends</span>
          </button>
        </div>
      </header>

      {/* ==================== 2. CLEAN SCROLLABLE WHITE MIDDLE SECTION ==================== */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y bg-white px-3 sm:px-5 py-3 space-y-3 custom-scrollbar">
        {activeBottomTab === 'discover' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveBottomTab('games')}
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
              >
                ← Back to Games
              </button>
              <button
                type="button"
                onClick={handleOpenTasksOrEvents}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-bold cursor-pointer shadow-xs"
              >
                🎯 Missions &amp; Events
              </button>
            </div>
            <DiscoverHubPanel
              leaderboard={explorePlayers}
              onOpenMoments={() =>
                requireGamerAccess('Moments', 'profile', () => {
                  if (currentUser && onOpenPublicProfile) onOpenPublicProfile(currentUser);
                })
              }
              onOpenChurch={() =>
                requireGamerAccess('Mysterious Church', 'modal:church', () => setEcoModal('church'))
              }
              onOpenFamily={() =>
                requireGamerAccess('Family Club', 'modal:family', () => setEcoModal('family'))
              }
              onSelectPlayer={(pl) => {
                if (onOpenPublicProfile) onOpenPublicProfile(pl.userId);
              }}
            />
          </div>
        ) : activeBottomTab === 'me' && currentUser ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveBottomTab('games')}
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
              >
                ← Back to Games
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicProfile?.(currentUser)}
                className="px-3 py-1.5 rounded-xl bg-[#38bdf8] text-white text-xs font-bold cursor-pointer"
              >
                Open Profile Card
              </button>
            </div>
            <MeAccountHub
              currentUser={currentUser}
              playerStats={homePlayerStats}
              leaderboard={explorePlayers}
              inviteTiers={ecoBootstrap?.inviteTiers || INVITE_REWARD_TIERS}
              helpFaq={ecoBootstrap?.helpFaq || HELP_FAQ_ARTICLES}
              feedbackTickets={ecoBootstrap?.feedbackTickets || []}
              contributionsLog={ecoBootstrap?.contributionsLog || []}
              onStatsUpdated={(nextStats) => {
                const prevCoins = effectiveHeaderCoins;
                const nextCoins = Number(nextStats.coins ?? prevCoins);
                emitStatsRewardDiff(homePlayerStats ?? currentUser.gamerStats, nextStats, `Left: ${nextCoins.toLocaleString()} Gold`);
                emitBalanceSync({
                  userId: currentUser.userId,
                  coins: nextCoins,
                  delta: nextCoins - prevCoins,
                  xp: nextStats.xp,
                  charms: nextStats.charms,
                  progress: nextStats,
                });
                setHomePlayerStats(nextStats);
                setEcoBootstrap((prev) => (prev ? { ...prev, playerStats: nextStats } : prev));
                if (onUserUpdated) {
                  onUserUpdated({
                    ...currentUser,
                    gamerStats: { ...(currentUser.gamerStats || {}), ...nextStats },
                  });
                }
              }}
              onFeedbackUpdated={(nextTickets) =>
                setEcoBootstrap((prev) => (prev ? { ...prev, feedbackTickets: nextTickets } : prev))
              }
              onContributionsUpdated={(nextLogs) =>
                setEcoBootstrap((prev) => (prev ? { ...prev, contributionsLog: nextLogs } : prev))
              }
              onOpenVip={() => setEcoModal('vip')}
              onOpenShop={() => setEcoModal('shop')}
              onOpenMyHome={() => setEcoModal('my_home')}
              onOpenBadges={() => setEcoModal('badges')}
              onOpenGiftWall={() => setEcoModal('gift_wall')}
              onOpenEditProfile={() => onOpenProfileEdit?.()}
              onOpenMoments={() => onOpenPublicProfile?.(currentUser)}
              onOpenCoinsMarket={() => setEcoModal('coins_market')}
              onLogout={() => onLogout?.()}
              onSwitchAccount={onOpenLogin}
            />
          </div>
        ) : (
          <>
            {/* Games Header Row: "Games" (Left) | Subtle "Game Room ›" Pill (Right) */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <h2 className="text-[19px] font-semibold tracking-tight text-[#1f2937] leading-none">
                Games
              </h2>
              <button
                type="button"
                onClick={handleOpenGameRooms}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-slate-100 text-[11.5px] font-medium text-[#8e95a2] cursor-pointer transition"
              >
                <DoorOpen className="w-3.5 h-3.5 text-[#9aa1ad]" />
                <span>Game Room</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#b4bcc8]" />
              </button>
            </div>

            {/* 2 FULL-WIDTH SIGNATURE RIBBON HERO BANNERS (Exact Pic Match!) */}
            <div className="space-y-2">
              {/* Hero 1: Warm Terracotta / Brick-Red Ribbon Banner */}
              <button
                type="button"
                onClick={() => handleOpenGame('kbc_crorepati', 'कौन बनेगा IOIS COINS WINNER 🏆', 'club-kbc-hotseat')}
                className="iois-ribbon-card group w-full h-[64px] sm:h-[74px] px-4 sm:px-5 bg-gradient-to-r from-[#b8674c] via-[#b0593e] to-[#98452c] text-white text-left shadow-[0_6px_16px_rgba(160,79,54,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-105 active:scale-[0.99] transition cursor-pointer flex items-center justify-between gap-3"
              >
                <span className="absolute top-0 left-0 px-2 py-[2px] rounded-br-lg bg-[#ff4d4f] text-[9px] font-black uppercase tracking-wider text-white shadow-xs">
                  HOT
                </span>
                <div className="min-w-0 z-10 pl-1">
                  <h3 className="text-[15px] sm:text-[17px] font-extrabold tracking-tight leading-tight drop-shadow-sm truncate">
                    KBC Movie &amp; Quiz Fun
                  </h3>
                  {(liveCatalog.activeByGame?.kbc_crorepati?.activePlayers || 0) > 0 && (
                    <span className="text-[10px] font-bold text-amber-100 tabular-nums">
                      {liveCatalog.activeByGame.kbc_crorepati.activePlayers} Playing Live
                    </span>
                  )}
                </div>
                <div className="shrink-0 z-10 mr-1 group-hover:scale-105 group-hover:-rotate-2 transition duration-200">
                  <GameCardArtwork gameId="kbc_crorepati" className="!w-14 !h-14 sm:!w-16 sm:!h-16 !rounded-xl" />
                </div>
              </button>

              {/* Hero 2: Vibrant Sky-Blue Ribbon Banner */}
              <button
                type="button"
                onClick={() => handleOpenGame('whos_spy', "Who's the Spy", 'club-spy-werewolf')}
                className="iois-ribbon-card group w-full h-[64px] sm:h-[74px] px-4 sm:px-5 bg-gradient-to-r from-[#4cc3ff] via-[#34b2fa] to-[#1d9be8] text-white text-left shadow-[0_6px_16px_rgba(29,155,232,0.28),inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-105 active:scale-[0.99] transition cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0 z-10 pl-1">
                  <h3 className="text-[15px] sm:text-[17px] font-extrabold tracking-tight leading-tight drop-shadow-sm truncate">
                    Who&apos;s the Spy
                  </h3>
                  {(liveCatalog.activeByGame?.whos_spy?.activePlayers || 0) > 0 && (
                    <span className="text-[10px] font-bold text-sky-50 tabular-nums">
                      {liveCatalog.activeByGame.whos_spy.activePlayers} Playing Live
                    </span>
                  )}
                </div>
                <div className="shrink-0 z-10 mr-1 group-hover:scale-105 group-hover:rotate-2 transition duration-200">
                  <GameCardArtwork gameId="whos_spy" className="!w-14 !h-14 sm:!w-16 sm:!h-16 !rounded-xl" />
                </div>
              </button>
            </div>

            {/* 2-COLUMN PAIRED NOTCHED RIBBON GAME CARDS (Exact Pic Colors & Rhythm!) */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              {HOME_GRID_GAMES.map((g) => {
                const liveCount = liveCatalog.activeByGame?.[g.gameId]?.activePlayers || 0;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleOpenGame(g.gameId, g.title, g.roomId)}
                    className={`iois-ribbon-card group w-full h-[58px] sm:h-[64px] px-3 sm:px-3.5 bg-gradient-to-r ${g.gradient} text-white text-left shadow-[0_5px_12px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.34)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer flex items-center justify-between gap-1.5`}
                  >
                    {g.tag && (
                      <span
                        className={`absolute top-0 left-0 px-1.5 py-[1px] rounded-br-md text-[8px] font-black uppercase tracking-wide text-white shadow-xs ${
                          g.tag === 'HOT' ? 'bg-[#ff4d4f]' : 'bg-[#f59e0b]'
                        }`}
                      >
                        {g.tag}
                      </span>
                    )}
                    <div className="min-w-0 flex-1 z-10 pl-0.5">
                      <h4 className="text-[12px] sm:text-[13px] font-extrabold leading-tight drop-shadow-[0_1px_2px_rgba(15,23,42,0.28)] line-clamp-2">
                        {g.title}
                      </h4>
                      {liveCount > 0 && (
                        <span className="block text-[9px] font-bold text-white/90 tabular-nums mt-0.5">
                          {liveCount} Live
                        </span>
                      )}
                    </div>
                    <div className="shrink-0 z-10 group-hover:scale-105 transition duration-200">
                      <GameCardArtwork gameId={g.artId} className="!w-11 !h-11 sm:!w-12 sm:!h-12 !rounded-xl" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick Extra Games Pill Row (Tic-Tac-Toe, KBC, Quick Join) */}
            <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x pt-0.5 pb-0.5 custom-scrollbar">
              <button
                type="button"
                onClick={() => handleQuickJoinRoom()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e9fbf2] hover:bg-[#d1fae5] text-[#10b981] text-[10.5px] font-bold shrink-0 cursor-pointer transition"
              >
                <Zap className="w-3 h-3 fill-[#10b981]" />
                <span>Quick Join ({liveCatalog.totalRooms} Live)</span>
              </button>
              {EXTRA_GAMES.map((eg) => (
                <button
                  key={eg.id}
                  type="button"
                  onClick={() => handleOpenGame(eg.id, eg.label, eg.roomId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-sky-50 text-slate-700 text-[10.5px] font-semibold shrink-0 cursor-pointer transition"
                >
                  <span>{eg.label}</span>
                </button>
              ))}
            </div>

            {/* Live Online Friends Row (Clean White Theme) */}
            {currentUser && (
              <OnlineFriendsRow
                currentUser={currentUser}
                activeRoomId={liveCatalog.quickJoinRooms[0]?.roomId || 'club-official-voice'}
                activeRoomName={liveCatalog.quickJoinRooms[0]?.name || 'IOIS Party Club'}
                onOpenPublicProfile={onOpenPublicProfile}
                onOpenChatHelp={onOpenChatHelp}
              />
            )}

            {/* Compact Daily Streak Card (Collapsed Missions by Default) */}
            {currentUser && (
              <DailyStreakMissionsCard
                streakDays={homePlayerStats?.streakDays ?? currentUser.gamerStats?.streakDays ?? 0}
                checkedInToday={!canDailyCheckIn && Boolean(homePlayerStats?.lastCheckInDate)}
                starterMissions={starterMissions}
                onCheckIn={handleHomeCheckIn}
                onClaimStarterMission={handleClaimStarterMission}
                onMissionAction={(actionType) => {
                  if (actionType === 'checkin') void handleHomeCheckIn();
                  else if (actionType === 'profile' || actionType === 'bff') {
                    onOpenPublicProfile?.(currentUser);
                  } else if (actionType === 'play') {
                    handleQuickJoinRoom();
                  } else if (actionType === 'gift') {
                    setEcoModal('gift_send');
                  }
                }}
              />
            )}

            {/* ==================== EXPLORE LIST (EXACT CLEAN WHITE ROWS FROM PIC) ==================== */}
            {explorePlayers.length > 0 && (
              <section className="pt-2 space-y-1">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <h3 className="text-[19px] font-semibold tracking-tight text-[#1f2937] leading-none">
                    Explore
                  </h3>
                  <button
                    type="button"
                    onClick={handleOpenRanking}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#9aa1ad] hover:text-[#38bdf8] cursor-pointer transition"
                  >
                    <span>Explore all the online players</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {explorePlayers.slice(0, 12).map((pl) => {
                    const isFem = (pl.gender || '').toLowerCase() === 'female';
                    const isLive = Boolean(pl.online || pl.isCompanion);
                    return (
                      <button
                        key={pl.userId}
                        type="button"
                        onClick={() => {
                          if (onOpenPublicProfile) {
                            onOpenPublicProfile(pl.userId);
                          } else {
                            requireGamerAccess(pl.fullName, 'modal:ranking', () => handleOpenRanking());
                          }
                        }}
                        className="w-full py-2.5 px-0.5 hover:bg-slate-50/90 flex items-center justify-between gap-3 text-left cursor-pointer transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="shrink-0">
                            <LiveAnimatedAvatar
                              src={pl.photoUrl}
                              alt={pl.fullName}
                              seed={pl.userId || pl.fullName}
                              size={42}
                              isLive={isLive}
                              isFemale={isFem}
                              level={pl.level}
                              rank={pl.rank}
                              showLiveDot={false}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-[13.5px] font-semibold text-[#1f2937] truncate">
                                {pl.fullName}
                              </span>
                              <span
                                className={`text-[12px] font-bold leading-none shrink-0 ${
                                  isFem ? 'text-pink-400' : 'text-sky-400'
                                }`}
                              >
                                {isFem ? '♀' : '♂'}
                              </span>
                            </div>
                            <p className="text-[11.5px] text-[#9aa1ad] truncate mt-0.5">
                              {pl.signature || pl.bio || 'This user is your type'}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e9fbf2] text-[#22c55e] text-[10.5px] font-semibold whitespace-nowrap">
                          {isLive ? (
                            <>
                              <Radio className="w-3 h-3" />
                              <span>Online</span>
                            </>
                          ) : (
                            <span>Lv.{pl.level}</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* ==================== 3. CLEAN PURE WHITE BOTTOM 5-TAB BAR (EXACT PIC MATCH) ==================== */}
      <nav
        aria-label="IOIS Gaming Navigation"
        className="shrink-0 bg-white border-t border-slate-100 px-1 sm:px-3 py-1.5 pb-[max(6px,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 text-center z-20"
      >
        <button
          type="button"
          onClick={() => setActiveBottomTab('games')}
          className={`min-h-[38px] py-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition whitespace-nowrap ${
            activeBottomTab === 'games' ? 'text-[#29b6f6]' : 'text-[#9aa1ad] hover:text-slate-700'
          }`}
        >
          <Gamepad2 className={`w-[18px] h-[18px] shrink-0 ${activeBottomTab === 'games' ? 'fill-[#29b6f6]/15' : ''}`} />
          <span>IOIS Gaming</span>
        </button>

        <button
          type="button"
          onClick={handleOpenVoice}
          className={`min-h-[38px] py-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition whitespace-nowrap ${
            activeBottomTab === 'voice' ? 'text-[#29b6f6]' : 'text-[#9aa1ad] hover:text-slate-700'
          }`}
        >
          <Mic className="w-[18px] h-[18px] shrink-0" />
          <span>Voice Room</span>
        </button>

        <button
          type="button"
          onClick={handleOpenFriendsOrChats}
          className={`min-h-[38px] py-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition relative whitespace-nowrap ${
            activeBottomTab === 'chats' ? 'text-[#29b6f6]' : 'text-[#9aa1ad] hover:text-slate-700'
          }`}
        >
          <MessageCircle className="w-[18px] h-[18px] shrink-0" />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-4 sm:right-9 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose-500 text-white text-[8.5px] font-black flex items-center justify-center ring-2 ring-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
          <span>Chats</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveBottomTab('discover')}
          className={`min-h-[38px] py-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition relative whitespace-nowrap ${
            activeBottomTab === 'discover' ? 'text-[#29b6f6]' : 'text-[#9aa1ad] hover:text-slate-700'
          }`}
        >
          <Compass className="w-[18px] h-[18px] shrink-0" />
          <span>Discover</span>
        </button>

        <button
          type="button"
          onClick={() => {
            requireGamerAccess('My IOIS Account', 'profile', () => {
              if (currentUser && onOpenPublicProfile) {
                onOpenPublicProfile(currentUser);
              } else {
                setActiveBottomTab('me');
              }
            });
          }}
          className={`min-h-[38px] py-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition relative whitespace-nowrap ${
            activeBottomTab === 'me' ? 'text-[#29b6f6]' : 'text-[#9aa1ad] hover:text-slate-700'
          }`}
        >
          <User className="w-[18px] h-[18px] shrink-0" />
          {hasUnclaimedWeekly && (
            <span className="absolute top-1 right-4 sm:right-9 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
          )}
          <span>Me</span>
        </button>
      </nav>

      {currentUser && (
        <EcosystemModalsHost
          activeModal={ecoModal}
          onClose={() => setEcoModal(null)}
          userId={currentUser.userId}
          playerStats={homePlayerStats}
          leaderboard={explorePlayers}
          ecoBootstrap={ecoBootstrap}
          onUpdateEcoBootstrap={setEcoBootstrap}
          onStatsUpdated={(nextStats) => {
            const prevCoins = effectiveHeaderCoins;
            const nextCoins = Number(nextStats.coins ?? prevCoins);
            emitStatsRewardDiff(homePlayerStats ?? currentUser.gamerStats, nextStats, `Left: ${nextCoins.toLocaleString()} Gold`);
            emitBalanceSync({
              userId: currentUser.userId,
              coins: nextCoins,
              delta: nextCoins - prevCoins,
              xp: nextStats.xp,
              charms: nextStats.charms,
              progress: nextStats,
            });
            setHomePlayerStats(nextStats);
            setEcoBootstrap((prev) => (prev ? { ...prev, playerStats: nextStats } : prev));
            if (onUserUpdated) {
              onUserUpdated({
                ...currentUser,
                gamerStats: { ...(currentUser.gamerStats || {}), ...nextStats },
              });
            }
          }}
          targetUserId={currentUser.userId}
          targetName={currentUser.fullName}
          onSwitchModal={(nextModal) => setEcoModal(nextModal)}
        />
      )}

    </div>
  );
};
