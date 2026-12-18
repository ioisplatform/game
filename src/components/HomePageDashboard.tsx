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
  Bell,
  Sun,
  Moon,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import { IoisOfficialLogo } from './IoisOfficialLogo';
import { GameCardArtwork } from './play/PlayArtworks';
import { IoisCoin3D } from './play/IoisCoin3D';
import { AnimatedCounterTicker } from './play/AnimatedCounterTicker';
import { emitStatsRewardDiff } from '../utils/celebrationBus';
import { getSafeAvatarUrl } from '../utils/defaultAvatar';
import { getAuthHeaders } from '../services/userService';
import { GamerProgressClient, LeaderboardEntryClient } from '../types/playHub';
import { EcosystemBootstrapResponse, fetchEcosystemBootstrap } from '../services/ecosystemClient';
import { HELP_FAQ_ARTICLES, INVITE_REWARD_TIERS } from '../data/ioisEcosystemCatalog';
import { DiscoverHubPanel, MeAccountHub } from './play/MeAccountAndSupportSuite';
import { EcosystemModalsHost, EcosystemModalKind } from './play/EcosystemModalsHost';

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
  }>({ totalLivePlayers: 0, totalRooms: 7, activeByGame: {} });
  const [serverRecentIds, setServerRecentIds] = useState<string[] | null>(null);
  const [explorePlayers, setExplorePlayers] = useState<LeaderboardEntryClient[]>([]);
  const [homePlayerStats, setHomePlayerStats] = useState<GamerProgressClient | null>(null);
  const [ecoBootstrap, setEcoBootstrap] = useState<EcosystemBootstrapResponse | null>(null);
  const [ecoModal, setEcoModal] = useState<EcosystemModalKind>(null);
  const walletPillRef = useRef<HTMLButtonElement | null>(null);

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
    const timer = window.setInterval(syncLiveHomeCatalog, 15000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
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
      fetch(`/api/gaming/bootstrap?userId=${encodeURIComponent(currentUser.userId)}`, {
        signal: controller.signal,
        headers: { ...getAuthHeaders(false) },
        credentials: 'include',
      })
        .then((r) => r.json())
        .catch(() => null),
      fetchEcosystemBootstrap(currentUser.userId).catch(() => null),
    ]).then(([data, eco]) => {
      if (!active) return;
      if (data?.success && data.playerStats) {
        setHomePlayerStats(data.playerStats);
        if (Array.isArray(data.playerStats.recentlyPlayed)) {
          setServerRecentIds(data.playerStats.recentlyPlayed);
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
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-500 shrink-0 cursor-pointer shadow"
                title="मेरी प्रोफाइल देखें"
              >
                <img
                  src={getSafeAvatarUrl(currentUser.photoUrl)}
                  alt={currentUser.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover border border-white dark:border-slate-900"
                />
                <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-orange-500 text-[8px] font-black text-white">
                  Lv.{currentUser.gamerStats?.level || 1}
                </span>
              </button>

              <button
                ref={walletPillRef}
                type="button"
                onClick={handleOpenGoldShop}
                className="group inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/50 text-[11px] sm:text-xs font-black text-amber-800 dark:text-amber-300 cursor-pointer hover:brightness-105 shrink-0 transition"
                title={`Gold: ${homePlayerStats?.coins ?? currentUser.gamerStats?.coins ?? 0} · Silver: ${
                  homePlayerStats?.silverCoins ?? currentUser.gamerStats?.silverCoins ?? 0
                } · Diamond: ${homePlayerStats?.diamondCoins ?? currentUser.gamerStats?.diamondCoins ?? 0} — Buy / Sell Coins`}
              >
                <IoisCoin3D variant="gold" size={18} />
                <AnimatedCounterTicker
                  value={homePlayerStats?.coins ?? currentUser.gamerStats?.coins ?? 0}
                  coinTier="gold"
                  burstAnchorRef={walletPillRef}
                  className="font-mono"
                  deltaClassName="text-amber-600 dark:text-amber-300"
                />
                <span className="hidden sm:inline-flex items-center gap-1 pl-1.5 ml-0.5 border-l border-amber-400/40 text-[10px] font-black text-slate-700 dark:text-slate-200 tabular-nums">
                  <IoisCoin3D variant="silver" size={14} />
                  <AnimatedCounterTicker
                    value={homePlayerStats?.silverCoins ?? currentUser.gamerStats?.silverCoins ?? 0}
                    coinTier="silver"
                    burstAnchorRef={walletPillRef}
                    deltaClassName="text-slate-600 dark:text-slate-200"
                  />
                  <IoisCoin3D variant="diamond" size={14} />
                  <AnimatedCounterTicker
                    value={homePlayerStats?.diamondCoins ?? currentUser.gamerStats?.diamondCoins ?? 0}
                    coinTier="diamond"
                    burstAnchorRef={walletPillRef}
                    deltaClassName="text-cyan-600 dark:text-cyan-300"
                  />
                </span>
                <span className="inline sm:hidden text-[10px] font-black text-amber-700 dark:text-amber-200">
                  IOIS
                </span>
                <span
                  aria-label="Recharge IOIS Coins"
                  className="relative inline-flex items-center justify-center w-[18px] h-[18px] shrink-0 rounded-full transition-transform duration-150 group-hover:scale-110 group-active:scale-95"
                >
                  <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_2px_4px_rgba(180,83,9,0.45)]" fill="none">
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
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-snug flex items-center gap-1">
                  <IoisOfficialLogo size={16} variant="badge" className="shrink-0" />
                  <span>IOIS GAMING INDIA</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <IoisOfficialLogo size={40} variant="full" className="shrink-0" />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black tracking-tight text-slate-900 dark:text-white leading-tight break-words">
                  IOIS GAMING INDIA
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenGamingJoin?.('Free Gamer Account', 'register')}
                    className="px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-[10px] font-black cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    Join ₹0 Free
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[10px] font-bold cursor-pointer whitespace-nowrap"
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
              className="relative px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/50 text-sky-600 dark:text-sky-300 text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="IOIS Event Center & Special Rewards"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 drop-shadow" fill="none">
                <defs>
                  <linearGradient id="evStar" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6ee7b7" />
                    <stop offset="55%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#047857" />
                  </linearGradient>
                </defs>
                <path
                  d="M12 2.4L14.9 8.2L21.3 9.1L16.6 13.6L17.8 20L12 16.9L6.2 20L7.4 13.6L2.7 9.1L9.1 8.2L12 2.4Z"
                  fill="url(#evStar)"
                  stroke="#fef08a"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="9.5" r="1.4" fill="#ffffff" fillOpacity="0.85" />
              </svg>
              <span className="hidden sm:inline">Events</span>
              {hasUnclaimedWeekly && (
                <span className="w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
              >
                <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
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
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/40 flex items-center justify-center text-violet-600 dark:text-violet-300 cursor-pointer shrink-0 transition"
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}

            {onToggleMode && (
              <button
                type="button"
                onClick={onToggleMode}
                aria-label="Toggle Theme"
                title={currentMode === 'light' ? 'डार्क मोड' : 'लाइट मोड'}
                className="flex w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 items-center justify-center text-slate-700 dark:text-amber-300 cursor-pointer shrink-0"
              >
                {currentMode === 'light' ? <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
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

        {/* 4 Quick Action Circles inside Locked Header: Ranking, Tasks, Friends, Voice Room */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 pt-2 mt-2 border-t border-slate-200/70 dark:border-slate-800">
          <button
            type="button"
            onClick={handleOpenRanking}
            className="group flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 via-violet-600 to-fuchsia-600 flex items-center justify-center shadow-[0_6px_14px_rgba(147,51,234,0.38)] border-2 border-amber-300 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow" fill="none">
                <defs>
                  <linearGradient id="rankCup" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="50%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#b45309" />
                  </linearGradient>
                </defs>
                <path d="M7.5 6.5H20.5V12.2C20.5 15.9 17.6 18.8 14 18.8C10.4 18.8 7.5 15.9 7.5 12.2V6.5Z" fill="url(#rankCup)" stroke="#78350f" strokeWidth="1.2" />
                <path d="M7.5 8H4.8C4.8 11.2 5.9 13 7.5 13.5M20.5 8H23.2C23.2 11.2 22.1 13 20.5 13.5" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M14 18.8V22M10 22.5H18" stroke="#fef08a" strokeWidth="2.1" strokeLinecap="round" />
                <path d="M14 9.2L15 11.2L17.2 11.5L15.6 13L16 15.2L14 14.1L12 15.2L12.4 13L10.8 11.5L13 11.2L14 9.2Z" fill="#fffbeb" />
              </svg>
            </div>
            <span className="text-[10.5px] font-bold whitespace-nowrap">Ranking</span>
          </button>

          <button
            type="button"
            onClick={handleOpenTasksOrEvents}
            className="group flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 via-blue-500 to-cyan-500 flex items-center justify-center shadow-[0_6px_14px_rgba(14,165,233,0.38)] border-2 border-white/85 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow" fill="none">
                <rect x="7" y="6" width="14" height="17" rx="3" fill="#ffffff" stroke="#0369a1" strokeWidth="1.2" />
                <rect x="10.2" y="4.2" width="7.6" height="3.2" rx="1.4" fill="#fbbf24" stroke="#92400e" strokeWidth="1" />
                <path d="M10.2 14.2L13 17L18.2 11.2" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {hasUnclaimedWeekly && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
              )}
            </div>
            <span className="text-[10.5px] font-bold whitespace-nowrap">Tasks</span>
          </button>

          <button
            type="button"
            onClick={handleOpenFriendsOrChats}
            className="group flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 flex items-center justify-center shadow-[0_6px_14px_rgba(16,185,129,0.38)] border-2 border-emerald-300 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow" fill="none">
                <circle cx="11" cy="10.5" r="3.4" fill="#fef3c7" stroke="#065f46" strokeWidth="1.1" />
                <path d="M5.5 21C5.5 17.6 8 15.5 11 15.5C14 15.5 16.5 17.6 16.5 21" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
                <circle cx="18.2" cy="11.5" r="2.7" fill="#fde68a" stroke="#065f46" strokeWidth="1.1" />
                <path d="M16 20.8C16.3 18.2 17.9 16.6 20 16.6C21.8 16.6 23 18.1 23 20.8" fill="#f472b6" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-[10.5px] font-bold whitespace-nowrap">Friends</span>
          </button>

          <button
            type="button"
            onClick={handleOpenVoice}
            className="group flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shadow-[0_6px_14px_rgba(236,72,153,0.4)] border-2 border-pink-300 group-hover:scale-105 transition-transform"
              style={{
                background: 'linear-gradient(135deg, #4338ca 0%, #9333ea 55%, #ec4899 100%)',
              }}
            >
              <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow" fill="none">
                <rect x="10.5" y="5" width="7" height="11" rx="3.5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.2" />
                <path d="M10.5 9.5H17.5M10.5 12H17.5" stroke="#b45309" strokeWidth="1.1" />
                <path d="M7.5 12.8C7.5 16.4 10.4 19.2 14 19.2C17.6 19.2 20.5 16.4 20.5 12.8" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M14 19.2V22.5M10.8 22.8H17.2" stroke="#fbcfe8" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-[10.5px] font-bold whitespace-nowrap">Voice Room</span>
          </button>
        </div>
      </header>

      {/* ==================== 2. INDEPENDENTLY SCROLLABLE MIDDLE SECTION ==================== */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3 space-y-3 custom-scrollbar">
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

        {/* Games Title + Live API Room Count + Game Room Button */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-black tracking-tight">Games</h2>
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-black text-emerald-600 dark:text-emerald-300 tabular-nums">
              {liveCatalog.totalRooms} Live Rooms
              {liveCatalog.totalLivePlayers > 0 ? ` · ${liveCatalog.totalLivePlayers} Playing` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={handleOpenGameRooms}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-violet-400/35 bg-slate-100 dark:bg-white/10 hover:border-sky-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5 text-sky-400" />
            <span>Game Room</span>
          </button>
        </div>

        {/* Recently Played Quick Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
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
              <span className="inline-block px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider">
                LIVE MULTIPLAYER
                {(liveCatalog.activeByGame?.whos_spy?.activePlayers || 0) > 0
                  ? ` · ${liveCatalog.activeByGame.whos_spy.activePlayers} PLAYING`
                  : ''}
              </span>
              <h3 className="text-lg sm:text-2xl font-black tracking-tight leading-snug drop-shadow break-words">
                Who&apos;s the Spy
              </h3>
              <p className="text-[11px] sm:text-xs text-sky-50 font-semibold leading-snug break-words">
                Secret Words, Clues &amp; Catch the Undercover Spy
              </p>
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
              <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                3D VOICE STUDIO · LIVE GK API
                {(liveCatalog.activeByGame?.kbc_crorepati?.activePlayers || 0) > 0
                  ? ` · ${liveCatalog.activeByGame.kbc_crorepati.activePlayers} LIVE`
                  : ''}
              </span>
              <h3 className="text-base sm:text-xl font-black tracking-tight leading-snug text-amber-200 drop-shadow break-words">
                कौन बनेगा IOIS COINS WINNER 🏆
              </h3>
              <p className="text-[11px] sm:text-xs text-indigo-100 font-semibold leading-snug break-words">
                कंप्यूटर महाशय, 3D Seat Grab व Live IOIS Coins Q&amp;A
              </p>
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
                className={`group relative overflow-hidden rounded-2xl p-3 sm:p-4 bg-gradient-to-br ${g.gradient} text-white text-left shadow-[0_12px_26px_rgba(2,6,23,0.34),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:-translate-y-0.5 active:scale-95 transition duration-300 cursor-pointer flex items-center justify-between gap-2.5 min-h-[96px] sm:min-h-[106px] border border-amber-200/70`}
              >
                <div className="pointer-events-none absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-white/15 blur-xl" />
                <div className="min-w-0 flex-1 z-10">
                  <h4 className="text-xs sm:text-base font-black leading-snug drop-shadow break-words">
                    {g.title}
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-white/95 font-semibold leading-snug break-words mt-0.5">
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
                    className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/75 hover:border-sky-400 text-left flex items-center justify-between gap-2 cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={getSafeAvatarUrl(pl.photoUrl)}
                        alt={pl.fullName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-sky-400/50 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 min-w-0 flex-wrap">
                          <span className="text-xs font-black leading-snug break-words">{pl.fullName}</span>
                          <span
                            className={`w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[8px] font-black text-white shrink-0 ${
                              isFem ? 'bg-pink-500' : 'bg-sky-500'
                            }`}
                          >
                            {isFem ? '♀' : '♂'}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug break-words mt-0.5">
                          {pl.signature || pl.bio || `Lv.${pl.level} · ✨ ${pl.charms ?? 0}`}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[9.5px] font-black shrink-0">
                      {pl.online || pl.isCompanion ? 'Online' : `Lv.${pl.level}`}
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
        className="shrink-0 border-t px-1.5 sm:px-3 py-1.5 grid grid-cols-5 gap-1 text-center z-20 backdrop-blur-xl transition-colors duration-300"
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
              setActiveBottomTab('me');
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
