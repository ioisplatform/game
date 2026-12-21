import React, { useEffect, useRef, useState } from 'react';
import { PageType, UserProfile } from '../types';
import { PartyGameId } from '../types/playHub';
import {
  MessageCircle,
  Gamepad2,
  Mic,
  Compass,
  User,
  DoorOpen,
  LayoutGrid,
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
import { emitStatsRewardDiff } from '../utils/celebrationBus';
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
  roomId: string;
}

const HOME_GRID_GAMES: HomeGameCard[] = [
  {
    id: 'tricksters',
    gameId: 'bomb_cats',
    artId: 'bomb_cats',
    title: "Trickster's Cafe",
    subtitle: 'BOMB & Bluff Party',
    gradient: 'from-amber-800 via-amber-700 to-yellow-700',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'hide_seek',
    gameId: 'space_werewolf',
    artId: 'hide_seek',
    title: 'Hide And Seek',
    subtitle: 'Run & Escape Live',
    gradient: 'from-cyan-500 via-teal-500 to-sky-500',
    roomId: 'club-spy-werewolf',
  },
  {
    id: 'space_werewolf',
    gameId: 'space_werewolf',
    artId: 'space_werewolf',
    title: 'Space Werewolf',
    subtitle: 'Find the Killer',
    gradient: 'from-indigo-600 via-violet-600 to-purple-700',
    roomId: 'club-spy-werewolf',
  },
  {
    id: 'oh_my_card',
    gameId: 'oh_my_card',
    artId: 'oh_my_card',
    title: 'Oh My Card',
    subtitle: 'Action +2 & Wilds',
    gradient: 'from-lime-600 via-green-600 to-emerald-600',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'ludo_dice',
    gameId: 'ludo_dice',
    artId: 'ludo_dice',
    title: 'Ludo',
    subtitle: 'Classic Dice Sprint',
    gradient: 'from-violet-600 via-purple-600 to-fuchsia-600',
    roomId: 'club-cinema-royal',
  },
  {
    id: 'draw_guess',
    gameId: 'draw_guess',
    artId: 'draw_guess',
    title: 'Guess My Drawing',
    subtitle: 'Live Sketch & Guess',
    gradient: 'from-emerald-500 via-green-500 to-teal-600',
    roomId: 'club-draw-guess',
  },
  {
    id: 'tile_connect',
    gameId: 'tile_connect',
    artId: 'tile_connect',
    title: 'Bingo',
    subtitle: 'Tile Pair Match Race',
    gradient: 'from-blue-600 via-indigo-600 to-violet-700',
    roomId: 'club-official-voice',
  },
  {
    id: 'mic_grab',
    gameId: 'mic_grab',
    artId: 'mic_grab',
    title: 'Mic Grab',
    subtitle: 'Live Karaoke Stage',
    gradient: 'from-rose-500 via-pink-500 to-fuchsia-600',
    roomId: 'club-mic-karaoke',
  },
];

const EXTRA_GAMES: Array<{ id: PartyGameId; label: string; roomId: string }> = [
  { id: 'gobang', label: 'Gobang', roomId: 'club-cinema-royal' },
  { id: 'quiz_battle', label: 'Quiz Battle', roomId: 'club-official-voice' },
  { id: 'color_arena', label: 'Color Arena', roomId: 'club-cinema-royal' },
  { id: 'tic_tac_toe', label: 'Tic-Tac-Toe', roomId: 'club-official-voice' },
  { id: 'reflex_math', label: 'Speed Math', roomId: 'club-official-voice' },
  { id: 'kbc_crorepati', label: 'कौन बनेगा IOIS COINS WINNER 🏆', roomId: 'club-kbc-hotseat' },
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
  const walletPillRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onFrameUpdated = () => setFrameSyncTick((t) => t + 1);
    window.addEventListener('iois_user_frame_updated', onFrameUpdated);
    return () => window.removeEventListener('iois_user_frame_updated', onFrameUpdated);
  }, []);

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
        if (eco.playerStats) setHomePlayerStats(eco.playerStats);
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
      emitStatsRewardDiff(
        homePlayerStats ?? currentUser.gamerStats,
        data.progress,
        `Day ${data.streakDays || 1} Streak Bonus!`
      );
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
      emitStatsRewardDiff(
        homePlayerStats ?? currentUser.gamerStats,
        data.progress,
        'Starter Mission Reward!'
      );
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
    <div
      className="w-full max-w-7xl mx-auto flex-1 min-h-0 flex flex-col rounded-2xl sm:rounded-3xl border text-slate-900 dark:text-white shadow-[0_24px_60px_rgba(10,5,35,0.45)] overflow-hidden backdrop-blur-xl transition-colors duration-300"
      style={{
        backgroundColor: 'var(--card-bg)',
        borderColor: 'var(--border-color)',
      }}
    >

      {/* ==================== 1. PERMANENTLY LOCKED TOP HEADER (NEVER SCROLLS) ==================== */}
      <header
        className="shrink-0 border-b px-2.5 sm:px-5 pt-2 sm:pt-2.5 pb-1.5 sm:pb-2 z-20 backdrop-blur-xl transition-colors duration-300"
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          {/* Left: User Avatar + Coins Counter (Strictly Own) OR Guest Brand + Join */}
          {currentUser ? (
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => (onOpenPublicProfile ? onOpenPublicProfile(currentUser) : onOpenDashboard?.())}
                className="relative shrink-0 mb-1 cursor-pointer transition-transform hover:scale-105 active:scale-95"
                title={`${currentUser.fullName} • ${headerEquippedFrame.name} (${headerEquippedFrame.dimension})`}
              >
                <div
                  className={`relative p-[2.5px] flex items-center justify-center frame-bezel-tight ${
                    headerEquippedFrame.shape === 'circle' ? 'rounded-full' : ''
                  } ${headerEquippedFrame.cssClass || headerEquippedFrame.effectClass}`}
                >
                  <div
                    className={`relative z-10 w-[34px] h-[34px] overflow-hidden bg-slate-950 ${
                      headerEquippedFrame.shape === 'circle' ? 'rounded-full' : ''
                    }`}
                  >
                    <img
                      src={getSafeAvatarUrl(currentUser.photoUrl, DEFAULT_AVATAR_SVG)}
                      alt={currentUser.fullName}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (e.currentTarget.src !== DEFAULT_AVATAR_SVG) {
                          e.currentTarget.src = DEFAULT_AVATAR_SVG;
                        }
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-[2px] rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-[8.5px] font-black leading-none text-white whitespace-nowrap shadow-sm ring-1 ring-white/90 dark:ring-slate-900 tabular-nums">
                  Lv.{currentUser.gamerStats?.level || 1}
                </span>
              </button>

              <button
                ref={walletPillRef}
                type="button"
                onClick={handleOpenGoldShop}
                className="group inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/50 text-[11px] sm:text-xs font-black text-amber-800 dark:text-amber-300 cursor-pointer hover:brightness-105 shrink-0 transition"
                title={`IOIS Coins: ${(homePlayerStats?.coins ?? currentUser.gamerStats?.coins ?? 0).toLocaleString()} — Buy / Sell IOIS Coins`}
              >
                <IoisCoin3D variant="gold" size={18} />
                <AnimatedCounterTicker
                  value={homePlayerStats?.coins ?? currentUser.gamerStats?.coins ?? 0}
                  coinTier="gold"
                  burstAnchorRef={walletPillRef}
                  className="font-mono"
                  deltaClassName="text-amber-600 dark:text-amber-300"
                />
                <span
                  aria-label="Recharge IOIS Coins"
                  className="relative inline-flex items-center justify-center w-[18px] h-[18px] shrink-0 rounded-full transition-transform duration-150 group-hover:scale-110 group-active:scale-95"
                >
                  <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_2px_4px_rgba(180,83,9,0.45)] iois-svg-live-pulse-glow" fill="none">
                    <defs>
                      <linearGradient id="ioisPlusRim" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fef9c3" />
                        <stop offset="50%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#92400e" />
                      </linearGradient>
                      <radialGradient id="ioisPlusCore" cx="35%" cy="30%" r="75%">
                        <stop offset="0%" stopColor="#34d399" />
                        <stop offset="55%" stopColor="#059669" />
                        <stop offset="100%" stopColor="#064e3b" />
                      </radialGradient>
                    </defs>
                    <circle cx="12" cy="12.8" r="10.2" fill="#78350f" />
                    <circle cx="12" cy="12" r="10.2" fill="url(#ioisPlusRim)" />
                    <circle cx="12" cy="12" r="8" fill="url(#ioisPlusCore)" stroke="#a7f3d0" strokeOpacity="0.55" strokeWidth="0.8" />
                    <path
                      d="M12 8.1V15.9M8.1 12H15.9"
                      stroke="#022c22"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M12 8V15.8M8 11.9H15.8"
                      stroke="#ffffff"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </button>

              <div className="hidden md:block min-w-0">
                <div className="text-xs font-black leading-snug break-words">{currentUser.fullName}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-snug flex items-center gap-1.5 mt-0.5">
                  <IoisOfficialLogo size={20} variant="badge" className="shrink-0" />
                  <span className="tracking-[0.06em] font-extrabold text-amber-600 dark:text-amber-300">
                    IOIS GAMING INDIA
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <IoisOfficialLogo size={62} variant="full" className="shrink-0" />
              <div className="min-w-0 flex flex-col gap-1">
                <IoisBrandWordmark />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenGamingJoin?.('Free Gamer Account', 'register')}
                    className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-110 text-white text-[10px] font-black cursor-pointer shadow-sm whitespace-nowrap transition"
                  >
                    Join ₹0 Free
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="px-2.5 py-0.5 rounded-full bg-slate-200/90 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[10px] font-bold cursor-pointer whitespace-nowrap transition"
                  >
                    Login
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Right: Special Voice Room + Events + Compact Utility Icons */}
          <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 shrink-0 ml-auto">
            <button
              type="button"
              onClick={handleOpenVoice}
              className="relative px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl text-white text-[10.5px] sm:text-xs font-black flex items-center gap-1 sm:gap-1.5 cursor-pointer shadow-[0_4px_14px_rgba(124,58,237,0.4)] active:scale-95 border border-violet-300/60 overflow-hidden whitespace-nowrap"
              style={{
                background:
                  'radial-gradient(circle at 20% 20%, rgba(244,114,182,0.8) 0%, transparent 45%), linear-gradient(135deg, #312e81 0%, #6d28d9 55%, #0284c7 100%)',
              }}
            >
              <Mic className="w-3.5 h-3.5 text-pink-200 shrink-0" />
              <span>Voice Room</span>
            </button>

            <button
              type="button"
              onClick={handleOpenEventCenter}
              className="relative px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-gradient-to-b from-emerald-400 via-emerald-600 to-teal-900 hover:brightness-110 border border-amber-200/80 border-b-[2.5px] border-b-emerald-950/85 text-amber-50 text-[11px] sm:text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-[0_6px_16px_rgba(16,185,129,0.45),inset_0_1.5px_1px_rgba(255,255,255,0.65)] active:scale-95 transition overflow-hidden"
              title="IOIS Event Center & Special Rewards"
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-0.5 h-[36%] rounded-full bg-gradient-to-b from-white/40 to-transparent" />
              <svg viewBox="0 0 28 28" className="relative z-10 w-[17px] h-[17px] shrink-0 drop-shadow-[0_2px_4px_rgba(2,44,34,0.75)] iois-svg-live-twinkle" fill="none">
                <defs>
                  <linearGradient id="evJewelGold" x1="15%" y1="5%" x2="85%" y2="95%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="30%" stopColor="#fef08a" />
                    <stop offset="72%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#92400e" />
                  </linearGradient>
                </defs>
                <path
                  d="M14 4.2L17.2 10.6L24.2 11.6L19.1 16.5L20.3 23.5L14 20.1L7.7 23.5L8.9 16.5L3.8 11.6L10.8 10.6L14 4.2Z"
                  fill="#78350f"
                />
                <path
                  d="M14 2.2L17.2 8.8L24.2 9.8L19.1 14.8L20.3 21.8L14 18.5L7.7 21.8L8.9 14.8L3.8 9.8L10.8 8.8L14 2.2Z"
                  fill="url(#evJewelGold)"
                  stroke="#fffbeb"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <path d="M14 3.6V12.4L6.2 10.3L11.4 9.4L14 3.6Z" fill="#ffffff" fillOpacity="0.65" />
              </svg>
              <span className="relative z-10 hidden sm:inline drop-shadow-sm">Events</span>
              {hasUnclaimedWeekly && (
                <span className="relative z-10 w-2 h-2 rounded-full bg-rose-400 ring-1 ring-white shadow-[0_0_8px_rgba(251,113,133,0.95)]" />
              )}
            </button>

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-8 h-8 sm:w-[34px] sm:h-[34px] rounded-full bg-gradient-to-b from-amber-300 via-orange-500 to-rose-700 hover:brightness-110 border border-amber-100/85 border-b-[2.5px] border-b-rose-950/85 flex items-center justify-center cursor-pointer shrink-0 shadow-[0_6px_16px_rgba(244,63,94,0.42),inset_0_1.5px_1px_rgba(255,255,255,0.7)] active:scale-95 transition overflow-visible"
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[36%] rounded-full bg-gradient-to-b from-white/50 to-transparent" />
                <svg viewBox="0 0 28 28" className="relative z-10 w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] drop-shadow-[0_2px_4px_rgba(120,20,20,0.65)] iois-svg-live-bell" fill="none">
                  <defs>
                    <linearGradient id="bellJewel3d" x1="15%" y1="5%" x2="88%" y2="95%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="35%" stopColor="#fef08a" />
                      <stop offset="78%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#92400e" />
                    </linearGradient>
                  </defs>
                  <circle cx="14" cy="4.8" r="2.1" fill="#fef08a" stroke="#78350f" strokeWidth="1.2" />
                  <circle cx="14" cy="22.4" r="2.8" fill="#fef9c3" stroke="#92400e" strokeWidth="1.1" />
                  <path
                    d="M14 6.2C9.4 6.2 6.8 9.6 6.8 14.3V17.4L4.7 19.6H23.3L21.2 17.4V14.3C21.2 9.6 18.6 6.2 14 6.2Z"
                    fill="url(#bellJewel3d)"
                    stroke="#78350f"
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                  />
                  <path d="M10.4 9.2C9.2 10.6 8.8 12.6 8.8 15" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center shadow-[0_2px_8px_rgba(225,29,72,0.8)] ring-2 ring-white dark:ring-slate-900">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            {onOpenThemeModal && (
              <button
                type="button"
                onClick={onOpenThemeModal}
                aria-label="Theme Selector"
                title="प्लेटफॉर्म थीम (Starry Castle, Neon Heart, Royal Hall, Starry Pier)"
                className="relative w-8 h-8 sm:w-[34px] sm:h-[34px] rounded-full bg-gradient-to-b from-fuchsia-400 via-violet-600 to-indigo-950 hover:brightness-110 border border-fuchsia-100/85 border-b-[2.5px] border-b-indigo-950/90 flex items-center justify-center cursor-pointer shrink-0 shadow-[0_6px_16px_rgba(168,85,247,0.5),inset_0_1.5px_1px_rgba(255,255,255,0.72)] active:scale-95 transition overflow-hidden"
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[36%] rounded-full bg-gradient-to-b from-white/50 to-transparent" />
                <svg viewBox="0 0 28 28" className="relative z-10 w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] drop-shadow-[0_2px_6px_rgba(56,189,248,0.65)] iois-svg-live-twinkle" fill="none">
                  <defs>
                    <linearGradient id="spJewelMain" x1="10%" y1="0%" x2="90%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="45%" stopColor="#f5d0fe" />
                      <stop offset="100%" stopColor="#67e8f9" />
                    </linearGradient>
                    <linearGradient id="spJewelGold" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="100%" stopColor="#fde047" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M12.2 3.2L14.8 10.6L22.2 13.2L14.8 15.8L12.2 23.2L9.6 15.8L2.2 13.2L9.6 10.6L12.2 3.2Z"
                    fill="url(#spJewelMain)"
                    stroke="#ffffff"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M21.4 3.4L22.5 6.3L25.4 7.4L22.5 8.5L21.4 11.4L20.3 8.5L17.4 7.4L20.3 6.3L21.4 3.4Z"
                    fill="url(#spJewelGold)"
                  />
                  <circle cx="21.2" cy="20.8" r="1.8" fill="#67e8f9" />
                </svg>
              </button>
            )}

            {onToggleMode && (
              <button
                type="button"
                onClick={onToggleMode}
                aria-label="Toggle Theme"
                title={currentMode === 'light' ? 'डार्क मोड' : 'लाइट मोड'}
                className={`relative flex w-8 h-8 sm:w-[34px] sm:h-[34px] rounded-full hover:brightness-110 border border-b-[2.5px] items-center justify-center cursor-pointer shrink-0 active:scale-95 transition overflow-hidden ${
                  currentMode === 'light'
                    ? 'bg-gradient-to-b from-sky-400 via-indigo-600 to-slate-950 border-sky-100/80 border-b-slate-950/90 shadow-[0_6px_16px_rgba(79,70,229,0.45),inset_0_1.5px_1px_rgba(255,255,255,0.65)]'
                    : 'bg-gradient-to-b from-amber-200 via-amber-400 to-orange-700 border-amber-50/90 border-b-orange-950/85 shadow-[0_6px_16px_rgba(251,191,36,0.52),inset_0_1.5px_1px_rgba(255,255,255,0.85)]'
                }`}
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[36%] rounded-full bg-gradient-to-b from-white/50 to-transparent" />
                {currentMode === 'light' ? (
                  <svg viewBox="0 0 28 28" className="relative z-10 w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] drop-shadow-[0_2px_4px_rgba(15,23,42,0.65)] iois-svg-live-float" fill="none">
                    <path
                      d="M19.8 18.2A8.6 8.6 0 0 1 9.8 8.2A8.6 8.6 0 0 1 11.4 3.4A9.8 9.8 0 1 0 24.6 16.6A8.6 8.6 0 0 1 19.8 18.2Z"
                      fill="#fef9c3"
                      stroke="#bae6fd"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                    <path d="M20.2 5.2L21 7.2L23 8L21 8.8L20.2 10.8L19.4 8.8L17.4 8L19.4 7.2L20.2 5.2Z" fill="#fde047" className="iois-svg-live-twinkle" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 28 28" className="relative z-10 w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] drop-shadow-[0_2px_4px_rgba(120,53,15,0.5)] iois-svg-live-spin-slow" fill="none">
                    <g stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round">
                      <line x1="14" y1="2.8" x2="14" y2="5.4" />
                      <line x1="14" y1="22.6" x2="14" y2="25.2" />
                      <line x1="2.8" y1="14" x2="5.4" y2="14" />
                      <line x1="22.6" y1="14" x2="25.2" y2="14" />
                      <line x1="6.1" y1="6.1" x2="7.9" y2="7.9" />
                      <line x1="20.1" y1="20.1" x2="21.9" y2="21.9" />
                      <line x1="6.1" y1="21.9" x2="7.9" y2="20.1" />
                      <line x1="20.1" y1="7.9" x2="21.9" y2="6.1" />
                    </g>
                    <circle cx="14" cy="14" r="6" fill="#fffbeb" stroke="#f59e0b" strokeWidth="1.2" />
                  </svg>
                )}
              </button>
            )}

            {onOpenServicesModal && (
              <button
                type="button"
                onClick={onOpenServicesModal}
                aria-label="IOIS Gaming Menu"
                title="IOIS Gaming Menu, Coins, Voice Room & Admin"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400 hover:text-slate-950 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 transition"
              >
                <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 4 Premium 3D Quick Action Emblems inside Locked Header: Ranking, Tasks, Friends, Voice Room */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 pt-2.5 mt-2 border-t border-amber-400/20 dark:border-white/10">
          <button
            type="button"
            onClick={handleOpenRanking}
            className="group flex flex-col items-center gap-1 py-1 rounded-2xl hover:bg-violet-500/10 dark:hover:bg-violet-400/10 transition cursor-pointer"
          >
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 p-[2px] rounded-[16px] bg-gradient-to-br from-amber-200 via-amber-400 to-purple-600 shadow-[0_8px_18px_rgba(124,58,237,0.36)] group-hover:-translate-y-0.5 group-hover:scale-105 group-active:scale-95 transition-all duration-200">
              <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-br from-purple-700 to-indigo-950 flex items-center justify-center">
                {!failedQuickIcons.ranking ? (
                  <img
                    src={headerRankingIcon3d}
                    alt="Ranking"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedQuickIcons((prev) => ({ ...prev, ranking: true }))}
                    className="w-full h-full object-cover object-center scale-[1.18] contrast-[1.08] saturate-[1.12]"
                  />
                ) : (
                  <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow iois-svg-live-float" fill="none">
                    <path d="M7.5 6.5H20.5V12.2C20.5 15.9 17.6 18.8 14 18.8C10.4 18.8 7.5 15.9 7.5 12.2V6.5Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1.2" />
                    <path d="M14 18.8V22M10 22.5H18" stroke="#fef08a" strokeWidth="2.1" strokeLinecap="round" />
                  </svg>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-white/25 to-transparent"
                />
              </div>
            </div>
            <span className="text-[11px] font-extrabold tracking-tight text-slate-800 dark:text-slate-100 whitespace-nowrap">
              Ranking
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenTasksOrEvents}
            className="group flex flex-col items-center gap-1 py-1 rounded-2xl hover:bg-sky-500/10 dark:hover:bg-sky-400/10 transition cursor-pointer"
          >
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 p-[2px] rounded-[16px] bg-gradient-to-br from-sky-100 via-cyan-400 to-blue-700 shadow-[0_8px_18px_rgba(14,165,233,0.36)] group-hover:-translate-y-0.5 group-hover:scale-105 group-active:scale-95 transition-all duration-200">
              <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-br from-sky-600 to-blue-950 flex items-center justify-center">
                {!failedQuickIcons.tasks ? (
                  <img
                    src={headerTasksIcon3d}
                    alt="Tasks"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedQuickIcons((prev) => ({ ...prev, tasks: true }))}
                    className="w-full h-full object-cover object-center scale-[1.18] contrast-[1.08] saturate-[1.12]"
                  />
                ) : (
                  <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow iois-svg-live-float" fill="none">
                    <rect x="7" y="6" width="14" height="17" rx="3" fill="#ffffff" stroke="#0369a1" strokeWidth="1.2" />
                    <path d="M10.2 14.2L13 17L18.2 11.2" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-white/25 to-transparent"
                />
              </div>
              {hasUnclaimedWeekly && (
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900 shadow" />
              )}
            </div>
            <span className="text-[11px] font-extrabold tracking-tight text-slate-800 dark:text-slate-100 whitespace-nowrap">
              Tasks
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenFriendsOrChats}
            className="group flex flex-col items-center gap-1 py-1 rounded-2xl hover:bg-emerald-500/10 dark:hover:bg-emerald-400/10 transition cursor-pointer"
          >
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 p-[2px] rounded-[16px] bg-gradient-to-br from-emerald-100 via-teal-400 to-emerald-800 shadow-[0_8px_18px_rgba(16,185,129,0.34)] group-hover:-translate-y-0.5 group-hover:scale-105 group-active:scale-95 transition-all duration-200">
              <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-br from-emerald-600 to-teal-950 flex items-center justify-center">
                {!failedQuickIcons.friends ? (
                  <img
                    src={headerFriendsIcon3d}
                    alt="Friends"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedQuickIcons((prev) => ({ ...prev, friends: true }))}
                    className="w-full h-full object-cover object-center scale-[1.28] contrast-[1.08] saturate-[1.1]"
                  />
                ) : (
                  <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow iois-svg-live-float" fill="none">
                    <circle cx="11" cy="10.5" r="3.4" fill="#fef3c7" stroke="#065f46" strokeWidth="1.1" />
                    <path d="M5.5 21C5.5 17.6 8 15.5 11 15.5C14 15.5 16.5 17.6 16.5 21" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-white/25 to-transparent"
                />
              </div>
            </div>
            <span className="text-[11px] font-extrabold tracking-tight text-slate-800 dark:text-slate-100 whitespace-nowrap">
              Friends
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenVoice}
            className="group flex flex-col items-center gap-1 py-1 rounded-2xl hover:bg-fuchsia-500/10 dark:hover:bg-fuchsia-400/10 transition cursor-pointer"
          >
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 p-[2px] rounded-[16px] bg-gradient-to-br from-pink-200 via-fuchsia-400 to-indigo-700 shadow-[0_8px_18px_rgba(217,70,239,0.38)] group-hover:-translate-y-0.5 group-hover:scale-105 group-active:scale-95 transition-all duration-200">
              <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-br from-indigo-900 to-purple-950 flex items-center justify-center">
                {!failedQuickIcons.voice ? (
                  <img
                    src={headerVoiceIcon3d}
                    alt="Voice Room"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedQuickIcons((prev) => ({ ...prev, voice: true }))}
                    className="w-full h-full object-cover object-center scale-[1.18] contrast-[1.08] saturate-[1.14]"
                  />
                ) : (
                  <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow iois-svg-live-float" fill="none">
                    <rect x="10.5" y="5" width="7" height="11" rx="3.5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.2" />
                    <path d="M7.5 12.8C7.5 16.4 10.4 19.2 14 19.2C17.6 19.2 20.5 16.4 20.5 12.8" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-white/25 to-transparent"
                />
              </div>
            </div>
            <span className="text-[11px] font-extrabold tracking-tight text-slate-800 dark:text-slate-100 whitespace-nowrap">
              Voice Room
            </span>
          </button>
        </div>
      </header>

      {/* ==================== 2. INDEPENDENTLY SCROLLABLE MIDDLE SECTION ==================== */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3 sm:px-5 py-3.5 space-y-3.5 custom-scrollbar">
        {activeBottomTab === 'discover' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveBottomTab('games')}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black cursor-pointer"
              >
                ← Back to Games
              </button>
              <button
                type="button"
                onClick={handleOpenTasksOrEvents}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black cursor-pointer shadow"
              >
                🎯 Missions &amp; Event Center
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
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black cursor-pointer"
              >
                ← Back to Games
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicProfile?.(currentUser)}
                className="px-3 py-1.5 rounded-xl bg-sky-500 text-white text-xs font-black cursor-pointer"
              >
                View Public Profile Card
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
                emitStatsRewardDiff(homePlayerStats ?? currentUser.gamerStats, nextStats, 'Wallet & XP Updated!');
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

        {/* Games Title + Live API Room Count + One-Tap Quick Join */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-lg sm:text-xl font-black tracking-tight">Games</h2>
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-black text-emerald-600 dark:text-emerald-300 tabular-nums whitespace-nowrap">
              {liveCatalog.totalRooms} Live Rooms
              {liveCatalog.totalLivePlayers > 0 ? ` · ${liveCatalog.totalLivePlayers} Playing` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleQuickJoinRoom()}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-white text-xs font-black flex items-center gap-1 cursor-pointer transition active:scale-95 shadow-[0_4px_12px_rgba(16,185,129,0.32)] whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>Quick Join</span>
            </button>
            <button
              type="button"
              onClick={handleOpenGameRooms}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-violet-400/35 bg-slate-100 dark:bg-white/10 hover:border-sky-400 text-xs font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
            >
              <DoorOpen className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden xs:inline">Rooms</span>
            </button>
          </div>
        </div>

        {/* One-Tap Active Rooms Strip */}
        {liveCatalog.quickJoinRooms.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto touch-pan-x pb-0.5 custom-scrollbar">
            {liveCatalog.quickJoinRooms.map((rm) => (
              <button
                key={rm.roomId}
                type="button"
                onClick={() => handleQuickJoinRoom(rm)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-500/35 text-[11px] font-bold text-emerald-900 dark:text-emerald-100 shrink-0 cursor-pointer transition active:scale-95"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="max-w-[130px] truncate">{rm.name}</span>
                <span className="px-1.5 py-[1px] rounded-full bg-emerald-500/20 text-[9.5px] font-black tabular-nums">
                  {rm.participantsCount}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Recently Played Quick Chips */}
        <div className="flex items-center gap-2 overflow-x-auto touch-pan-x pb-0.5 custom-scrollbar">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
            Recently played:
          </span>
          {recentList.map((item, idx) => {
            const gid = (typeof item === 'string' ? item : item.id) as PartyGameId;
            const title =
              typeof item === 'string'
                ? GAME_NAME_MAP[gid] || gid
                : item.label || GAME_NAME_MAP[gid] || gid;
            const roomId = typeof item === 'string' ? undefined : item.roomId;
            return (
              <button
                key={`${gid}-${idx}`}
                type="button"
                onClick={() => handleOpenGame(gid, title, roomId)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 border border-slate-200 dark:border-slate-700 text-[11px] font-bold shrink-0 cursor-pointer transition"
              >
                <Gamepad2 className="w-3 h-3 text-sky-500" />
                <span>{title}</span>
              </button>
            );
          })}
        </div>

        {/* Dual Featured Live Shows: Who's the Spy & KBC ₹7 Crore */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleOpenGame('whos_spy', "Who's the Spy", 'club-spy-werewolf')}
            className="group relative w-full overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-700 text-white text-left shadow-[0_14px_34px_rgba(14,165,233,0.38),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:brightness-110 active:scale-[0.99] transition duration-300 cursor-pointer flex items-center justify-between gap-3 border-2 border-sky-200/75"
          >
            <div className="pointer-events-none absolute -right-6 -top-8 w-36 h-36 rounded-full bg-white/15 blur-2xl" />
            <div className="space-y-1.5 z-10 min-w-0 flex-1">
              {(liveCatalog.activeByGame?.whos_spy?.activePlayers || 0) > 0 && (
                <span className="inline-block px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider tabular-nums">
                  {liveCatalog.activeByGame.whos_spy.activePlayers} Playing
                </span>
              )}
              <h3 className="text-lg sm:text-2xl font-black tracking-tight leading-snug drop-shadow break-words">
                Who&apos;s the Spy
              </h3>
            </div>
            <div className="shrink-0 z-10 group-hover:scale-105 group-hover:-rotate-2 transition duration-300">
              <GameCardArtwork gameId="whos_spy" className="!w-20 !h-20 sm:!w-24 sm:!h-24" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleOpenGame('kbc_crorepati', 'कौन बनेगा IOIS COINS WINNER 🏆', 'club-kbc-hotseat')}
            className="group relative w-full overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-[#0b1546] via-indigo-900 to-amber-700 text-white text-left shadow-[0_14px_34px_rgba(245,158,11,0.38),inset_0_1px_1px_rgba(254,240,138,0.45)] hover:brightness-110 active:scale-[0.99] transition duration-300 cursor-pointer flex items-center justify-between gap-3 border-2 border-amber-300/85"
          >
            <div className="pointer-events-none absolute -right-6 -top-8 w-36 h-36 rounded-full bg-amber-300/20 blur-2xl" />
            <div className="space-y-1.5 z-10 min-w-0 flex-1">
              {(liveCatalog.activeByGame?.kbc_crorepati?.activePlayers || 0) > 0 && (
                <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider tabular-nums">
                  {liveCatalog.activeByGame.kbc_crorepati.activePlayers} Live
                </span>
              )}
              <h3 className="text-base sm:text-xl font-black tracking-tight leading-snug text-amber-200 drop-shadow break-words">
                कौन बनेगा IOIS COINS WINNER 🏆
              </h3>
            </div>
            <div className="shrink-0 z-10 group-hover:scale-105 group-hover:rotate-2 transition duration-300">
              <GameCardArtwork gameId="kbc_crorepati" className="!w-20 !h-20 sm:!w-24 sm:!h-24" />
            </div>
          </button>
        </div>

        {/* Vibrant 2-Col / 4-Col Desktop Game Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {HOME_GRID_GAMES.map((g) => {
            const liveCount = liveCatalog.activeByGame?.[g.gameId]?.activePlayers || 0;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleOpenGame(g.gameId, g.title, g.roomId)}
                className={`group relative overflow-hidden rounded-2xl p-3 sm:p-4 bg-gradient-to-br ${g.gradient} text-white text-left shadow-[0_14px_28px_rgba(2,6,23,0.42),inset_0_1.5px_1px_rgba(255,255,255,0.58),inset_0_-3px_8px_rgba(2,6,23,0.28)] hover:shadow-[0_18px_34px_rgba(2,6,23,0.52),inset_0_1.5px_1.5px_rgba(255,255,255,0.72)] hover:-translate-y-1 active:translate-y-0 active:scale-[0.98] transition-all duration-300 cursor-pointer flex items-center justify-between gap-2.5 min-h-[96px] sm:min-h-[106px] border border-amber-200/75 border-b-[3px] border-b-black/35`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_24%,rgba(255,255,255,0.26)_0%,transparent_48%),linear-gradient(160deg,rgba(255,255,255,0.2)_0%,transparent_38%,rgba(2,6,23,0.26)_100%)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent"
                />
                <div className="pointer-events-none absolute -right-4 -bottom-4 w-24 h-24 rounded-full bg-white/18 blur-xl" />
                <div className="min-w-0 flex-1 z-10">
                  <h4 className="text-xs sm:text-base font-black leading-snug drop-shadow-[0_2px_4px_rgba(2,6,23,0.45)] break-words">
                    {g.title}
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-white/95 font-semibold leading-snug break-words mt-0.5 drop-shadow-[0_1px_2px_rgba(2,6,23,0.35)]">
                    {liveCount > 0 ? `${liveCount} Live · ${g.subtitle}` : g.subtitle}
                  </p>
                </div>
                <div className="shrink-0 z-10 group-hover:scale-105 group-hover:-rotate-2 transition duration-300">
                  <GameCardArtwork gameId={g.artId} className="!w-16 !h-16 sm:!w-[72px] sm:!h-[72px]" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Extra Live Games Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {EXTRA_GAMES.map((eg) => (
            <button
              key={eg.id}
              type="button"
              onClick={() => handleOpenGame(eg.id, eg.label, eg.roomId)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-slate-200 dark:border-slate-700 text-[11px] font-black cursor-pointer transition shadow-sm"
            >
              <GameCardArtwork gameId={eg.id} className="!w-6 !h-6 !rounded-lg !p-[1px]" />
              <span>{eg.label}</span>
            </button>
          ))}
        </div>

        {/* Daily Check-In Streak & Starter Missions (Logged-in Users) */}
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

        {/* Explore Live Friends & Players Feed */}
        {explorePlayers.length > 0 && (
          <section className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight">Explore</h3>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Online Players near your club
                </span>
              </div>
              <button
                type="button"
                onClick={handleOpenRanking}
                className="text-xs font-black text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                All Rankings →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {explorePlayers.slice(0, 8).map((pl) => {
                const isFem = (pl.gender || '').toLowerCase() === 'female';
                const isLive = Boolean(pl.online || pl.isCompanion);
                const cardTint = isLive
                  ? 'bg-gradient-to-br from-emerald-50 via-white to-teal-50/90 dark:from-emerald-950/55 dark:via-slate-900/95 dark:to-slate-950 border-emerald-300/70 dark:border-emerald-400/35 border-b-emerald-600/45 dark:border-b-black/75 hover:border-emerald-400 shadow-[0_8px_20px_rgba(16,185,129,0.14),inset_0_1px_1px_rgba(255,255,255,0.85)] dark:shadow-[0_10px_24px_rgba(2,6,23,0.58),inset_0_1px_0_rgba(110,231,183,0.18)]'
                  : isFem
                    ? 'bg-gradient-to-br from-rose-50 via-white to-fuchsia-50/90 dark:from-fuchsia-950/45 dark:via-slate-900/95 dark:to-slate-950 border-rose-300/65 dark:border-pink-400/30 border-b-rose-500/40 dark:border-b-black/75 hover:border-pink-400 shadow-[0_8px_20px_rgba(244,114,182,0.14),inset_0_1px_1px_rgba(255,255,255,0.85)] dark:shadow-[0_10px_24px_rgba(2,6,23,0.58),inset_0_1px_0_rgba(249,168,212,0.18)]'
                    : 'bg-gradient-to-br from-sky-50 via-white to-indigo-50/90 dark:from-indigo-950/55 dark:via-slate-900/95 dark:to-slate-950 border-sky-300/65 dark:border-sky-400/30 border-b-sky-600/40 dark:border-b-black/75 hover:border-sky-400 shadow-[0_8px_20px_rgba(56,189,248,0.14),inset_0_1px_1px_rgba(255,255,255,0.85)] dark:shadow-[0_10px_24px_rgba(2,6,23,0.58),inset_0_1px_0_rgba(125,211,252,0.18)]';
                const glowDot = isLive ? 'bg-emerald-400/20' : isFem ? 'bg-pink-400/20' : 'bg-sky-400/20';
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
                    className={`group relative overflow-hidden p-2.5 rounded-[18px] border border-b-[3px] hover:-translate-y-0.5 active:translate-y-0 text-left flex items-center justify-between gap-2 cursor-pointer transition-all duration-200 ${cardTint}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -left-5 -top-5 w-16 h-16 rounded-full blur-xl ${glowDot}`}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent"
                    />
                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0 group-hover:scale-105 transition-transform duration-200">
                        <LiveAnimatedAvatar
                          src={pl.photoUrl}
                          alt={pl.fullName}
                          seed={pl.userId || pl.fullName}
                          size={46}
                          isLive={isLive}
                          isFemale={isFem}
                          level={pl.level}
                          rank={pl.rank}
                          showLiveDot
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 min-w-0 flex-wrap">
                          <span className="text-xs font-black leading-snug break-words text-slate-900 dark:text-white">{pl.fullName}</span>
                          <span
                            className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[8.5px] font-black text-white shrink-0 shadow-[0_2px_6px_rgba(2,6,23,0.3)] ring-1 ring-white/70 ${
                              isFem
                                ? 'bg-gradient-to-br from-pink-400 via-rose-500 to-fuchsia-700'
                                : 'bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-700'
                            }`}
                          >
                            {isFem ? '♀' : '♂'}
                          </span>
                        </div>
                        <div className="text-[10px] font-medium text-slate-600 dark:text-slate-300/85 leading-snug break-words mt-0.5">
                          {pl.signature || pl.bio || `Lv.${pl.level} · ✨ ${pl.charms ?? 0}`}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`relative z-10 px-2.5 py-0.5 rounded-full text-[9.5px] font-black shrink-0 border-b shadow-sm ${
                        isLive
                          ? 'bg-gradient-to-b from-emerald-400 to-teal-600 border-teal-800/70 text-white shadow-[0_3px_10px_rgba(16,185,129,0.38)]'
                          : 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-700/60 text-slate-950 shadow-[0_3px_10px_rgba(245,158,11,0.32)]'
                      }`}
                    >
                      {isLive ? 'Online' : `Lv.${pl.level}`}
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

      {/* ==================== 3. PERMANENTLY LOCKED BOTTOM 5-TAB FOOTER (NEVER SCROLLS) ==================== */}
      <nav
        aria-label="IOIS Gaming Navigation"
        className="shrink-0 border-t px-1.5 sm:px-3 py-1.5 pb-[max(6px,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 text-center z-20 backdrop-blur-xl transition-colors duration-300"
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: 'var(--border-color)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveBottomTab('games')}
          className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-black cursor-pointer transition whitespace-nowrap ${
            activeBottomTab === 'games'
              ? 'text-sky-500 bg-sky-500/10'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Gamepad2 className="w-4 h-4 shrink-0" />
          <span>IOIS Gaming</span>
        </button>

        <button
          type="button"
          onClick={handleOpenVoice}
          className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-black cursor-pointer transition whitespace-nowrap ${
            activeBottomTab === 'voice'
              ? 'text-violet-500 bg-violet-500/10'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Mic className="w-4 h-4 shrink-0" />
          <span>Voice Room</span>
        </button>

        <button
          type="button"
          onClick={handleOpenFriendsOrChats}
          className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-black cursor-pointer transition relative whitespace-nowrap ${
            activeBottomTab === 'chats'
              ? 'text-emerald-500 bg-emerald-500/10'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-4 sm:right-8 w-2 h-2 rounded-full bg-rose-500" />
          )}
          <span>Chats</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveBottomTab('discover');
          }}
          className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-black cursor-pointer transition relative whitespace-nowrap ${
            activeBottomTab === 'discover'
              ? 'text-orange-500 bg-orange-500/10'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" />
          {hasUnclaimedWeekly && (
            <span className="absolute top-1.5 right-4 sm:right-8 w-2 h-2 rounded-full bg-rose-500" />
          )}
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
          className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-black cursor-pointer transition whitespace-nowrap ${
            activeBottomTab === 'me'
              ? 'text-amber-500 bg-amber-500/10'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <User className="w-4 h-4 shrink-0" />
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
            emitStatsRewardDiff(homePlayerStats ?? currentUser.gamerStats, nextStats, 'Coins & XP Updated!');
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
