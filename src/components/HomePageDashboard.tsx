import React, { useEffect, useState } from 'react';
import { PageType, UserProfile } from '../types';
import { PartyGameId } from '../types/playHub';
import {
  MessageCircle,
  Gamepad2,
  Coins,
  Trophy,
  CheckSquare,
  Users,
  Mic,
  Gift,
  Compass,
  User,
  ExternalLink,
  DoorOpen,
  Lock,
  Bell,
  Sun,
  Moon,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import { IoisOfficialLogo } from './IoisOfficialLogo';
import { AdminHomePhotoPopup } from './AdminHomePhotoPopup';
import { GameCardArtwork } from './play/PlayArtworks';
import { getSafeAvatarUrl, MASKED_PRIVACY_AVATAR_SVG } from '../utils/defaultAvatar';
import { getAuthHeaders } from '../services/userService';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const IoisExplainerGuideModal = lazyWithRetry(() =>
  import('./IoisExplainerGuideModal').then((m) => ({ default: m.IoisExplainerGuideModal }))
);

interface HomePageDashboardProps {
  currentUser?: UserProfile | null;
  sponsorId?: string;
  sponsorUser?: UserProfile | null;
  onNavigate: (page: PageType) => void;
  onOpenLogin: () => void;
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
  sponsorId = '',
  sponsorUser = null,
  onNavigate,
  onOpenLogin,
  onOpenRegister,
  onOpenSponsorAddMember,
  onOpenChatHelp,
  onOpenDashboard,
  onOpenProfileEdit,
  onOpenPublicProfile,
  onOpenIdCard,
  onOpenSponsorCard,
  onClearSponsorId,
  onSelectPlanForRegister,
  onOpenPopupPage,
  suppressHomePopup = false,
  onOpenGamingJoin,
  onOpenVoiceRoom,
  onOpenGameRooms,
  onOpenRanking,
  onOpenWeeklyRewards,
  onOpenTasksHub,
  hasUnclaimedWeekly = false,
  onLaunchGame,
  currentMode = 'dark',
  onToggleMode,
  onOpenThemeModal,
  unreadCount = 0,
  onOpenNotifications,
  onOpenServicesModal,
}) => {
  const [isExplainerModalOpen, setIsExplainerModalOpen] = useState<boolean>(false);
  const [activeBottomTab, setActiveBottomTab] = useState<'games' | 'voice' | 'chats' | 'discover' | 'me'>('games');
  const [liveCatalog, setLiveCatalog] = useState<{
    totalLivePlayers: number;
    totalRooms: number;
    activeByGame: Record<string, { activePlayers: number; liveRooms: number }>;
  }>({ totalLivePlayers: 0, totalRooms: 7, activeByGame: {} });
  const [serverRecentIds, setServerRecentIds] = useState<string[] | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const syncLiveHomeCatalog = async () => {
      try {
        const res = await fetch('/api/gaming/catalog', { signal: controller.signal });
        const data = await res.json();
        if (active && data?.success) {
          setLiveCatalog({
            totalLivePlayers: Number(data.totalLivePlayers || 0),
            totalRooms: Number(data.totalRooms || 7),
            activeByGame: data.activeByGame || {},
          });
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
      return;
    }
    let active = true;
    const controller = new AbortController();
    fetch(`/api/gaming/bootstrap?userId=${encodeURIComponent(currentUser.userId)}`, {
      signal: controller.signal,
      headers: { ...getAuthHeaders(false) },
      credentials: 'include',
    })
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.playerStats?.recentlyPlayed)) {
          setServerRecentIds(data.playerStats.recentlyPlayed);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      controller.abort();
    };
  }, [currentUser?.userId]);

  const cleanSponsorId = (sponsorUser?.userId || sponsorId || '').trim().toUpperCase();
  const hasSponsor = Boolean(!currentUser && cleanSponsorId);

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

  const allowSponsorPhoto = Boolean(sponsorUser?.privacySettings?.showPhoto);
  const sponsorDisplayAvatar = allowSponsorPhoto
    ? getSafeAvatarUrl(sponsorUser?.photoUrl, MASKED_PRIVACY_AVATAR_SVG)
    : MASKED_PRIVACY_AVATAR_SVG;

  return (
    <div
      className="w-full max-w-7xl mx-auto flex-1 min-h-0 flex flex-col rounded-2xl sm:rounded-3xl border text-slate-900 dark:text-white shadow-[0_24px_60px_rgba(10,5,35,0.45)] overflow-hidden backdrop-blur-xl transition-colors duration-300"
      style={{
        backgroundColor: 'var(--card-bg)',
        borderColor: 'var(--border-color)',
      }}
    >
      <AdminHomePhotoPopup
        currentUser={currentUser}
        onNavigate={onNavigate}
        onOpenRegister={onOpenRegister}
        onOpenSponsorAddMember={onOpenSponsorAddMember}
        onOpenIdCard={onOpenIdCard}
        location="home"
        suppressAutoOpen={suppressHomePopup}
      />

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
                  className="w-full h-full rounded-full object-cover border border-white dark:border-slate-900"
                />
                <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-orange-500 text-[8px] font-black text-white">
                  Lv.{currentUser.gamerStats?.level || 1}
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenTasksOrEvents}
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/50 text-[11px] sm:text-xs font-black text-amber-800 dark:text-amber-300 cursor-pointer hover:brightness-105 shrink-0"
                title={hasUnclaimedWeekly ? 'Weekly Reward Claim करें' : 'आपके प्रोफाइल Coins'}
              >
                <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="tabular-nums font-mono">{currentUser.gamerStats?.coins ?? 0}</span>
                <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center leading-none">
                  +
                </span>
              </button>

              <div className="hidden md:block min-w-0">
                <div className="text-xs font-black truncate">{currentUser.fullName}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold truncate">
                  IOIS GAMING INDIA
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <IoisOfficialLogo size={32} variant="badge" className="shrink-0" />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black tracking-tight text-slate-900 dark:text-white truncate">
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
              onClick={handleOpenTasksOrEvents}
              className="relative px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/50 text-sky-600 dark:text-sky-300 text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title={hasUnclaimedWeekly ? 'Weekly Rewards (Claim Available)' : 'Live Events & Tasks'}
            >
              <Gift className="w-3.5 h-3.5 shrink-0" />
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
                aria-label="More Platform Services"
                title="सभी IOIS सेवाएं, Plans, Theme & Admin"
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
            className="flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 via-violet-600 to-fuchsia-600 flex items-center justify-center shadow-md border-2 border-amber-300">
              <Trophy className="w-4 h-4 text-amber-300" />
            </div>
            <span className="text-[10.5px] font-bold whitespace-nowrap">Ranking</span>
          </button>

          <button
            type="button"
            onClick={handleOpenTasksOrEvents}
            className="relative flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 via-blue-500 to-cyan-500 flex items-center justify-center shadow-md border-2 border-white/80">
              <CheckSquare className="w-4 h-4 text-white" />
            </div>
            {hasUnclaimedWeekly && (
              <span className="absolute top-1 right-3 sm:right-12 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
            )}
            <span className="text-[10.5px] font-bold whitespace-nowrap">Tasks</span>
          </button>

          <button
            type="button"
            onClick={handleOpenFriendsOrChats}
            className="flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 via-teal-600 to-slate-800 flex items-center justify-center shadow-md border-2 border-emerald-300">
              <Users className="w-4 h-4 text-white" />
            </div>
            <span className="text-[10.5px] font-bold whitespace-nowrap">Friends</span>
          </button>

          <button
            type="button"
            onClick={handleOpenVoice}
            className="flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shadow-md border-2 border-pink-300"
              style={{
                background: 'linear-gradient(135deg, #4338ca 0%, #9333ea 55%, #ec4899 100%)',
              }}
            >
              <Mic className="w-4 h-4 text-white" />
            </div>
            <span className="text-[10.5px] font-bold whitespace-nowrap">Voice Room</span>
          </button>
        </div>
      </header>

      {/* ==================== 2. INDEPENDENTLY SCROLLABLE MIDDLE GAMES SECTION ==================== */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3 space-y-3 custom-scrollbar">
        {!currentUser && hasSponsor && (
          <section className="rounded-2xl border border-amber-400/50 bg-slate-900/95 text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={sponsorDisplayAvatar}
                alt={sponsorUser?.fullName || cleanSponsorId}
                className="w-9 h-9 rounded-full object-cover border border-amber-400 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-black text-amber-300 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>Verified Sponsor Invite</span>
                </div>
                <div className="text-xs font-black truncate">
                  {sponsorUser?.fullName || 'IOIS Sponsor'} ·{' '}
                  <span className="text-sky-300 font-mono">
                    {sponsorUser?.username ? `@${sponsorUser.username}` : cleanSponsorId}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenSponsorCard && (
                <button
                  type="button"
                  onClick={onOpenSponsorCard}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-300 cursor-pointer"
                >
                  Sponsor Card
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenGamingJoin?.('Sponsor Gaming Join', 'register')}
                className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer"
              >
                Join ₹0
              </button>
              {onClearSponsorId && (
                <button
                  type="button"
                  onClick={onClearSponsorId}
                  className="text-xs text-slate-400 hover:text-white px-1 cursor-pointer"
                  title="Clear sponsor"
                >
                  ✕
                </button>
              )}
            </div>
          </section>
        )}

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
            className="group relative w-full overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 text-white text-left shadow-lg hover:brightness-105 active:scale-[0.99] transition cursor-pointer flex items-center justify-between gap-3 border-2 border-amber-200/70"
          >
            <div className="space-y-1 z-10 min-w-0">
              <span className="inline-block px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider">
                LIVE MULTIPLAYER
                {(liveCatalog.activeByGame?.whos_spy?.activePlayers || 0) > 0
                  ? ` · ${liveCatalog.activeByGame.whos_spy.activePlayers} PLAYING`
                  : ''}
              </span>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight drop-shadow truncate">
                Who&apos;s the Spy
              </h3>
              <p className="text-xs text-sky-50 font-semibold truncate">
                Secret Words, Clues &amp; Catch the Undercover Spy
              </p>
            </div>
            <div className="shrink-0 z-10 group-hover:scale-110 transition">
              <GameCardArtwork gameId="whos_spy" className="!w-16 !h-16 sm:!w-20 sm:!h-20" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleOpenGame('kbc_crorepati', 'कौन बनेगा IOIS COINS WINNER 🏆', 'club-kbc-hotseat')}
            className="group relative w-full overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-[#0b1546] via-indigo-900 to-amber-700 text-white text-left shadow-lg hover:brightness-110 active:scale-[0.99] transition cursor-pointer flex items-center justify-between gap-3 border-2 border-amber-300/80"
          >
            <div className="space-y-1 z-10 min-w-0">
              <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                3D VOICE STUDIO · LIVE GK API
                {(liveCatalog.activeByGame?.kbc_crorepati?.activePlayers || 0) > 0
                  ? ` · ${liveCatalog.activeByGame.kbc_crorepati.activePlayers} LIVE`
                  : ''}
              </span>
              <h3 className="text-lg sm:text-xl font-black tracking-tight text-amber-200 drop-shadow truncate">
                कौन बनेगा IOIS COINS WINNER 🏆
              </h3>
              <p className="text-xs text-indigo-100 font-semibold truncate">
                कंप्यूटर महाशय, 3D Seat Grab व Live Coins Q&amp;A
              </p>
            </div>
            <div className="shrink-0 z-10 group-hover:scale-110 transition">
              <GameCardArtwork gameId="kbc_crorepati" className="!w-16 !h-16 sm:!w-20 sm:!h-20" />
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
                className={`group relative overflow-hidden rounded-2xl p-3 sm:p-4 bg-gradient-to-br ${g.gradient} text-white text-left shadow-md hover:-translate-y-0.5 active:scale-95 transition cursor-pointer flex items-center justify-between gap-2 min-h-[82px] sm:min-h-[92px] border border-amber-200/60`}
              >
                <div className="min-w-0 z-10">
                  <h4 className="text-sm sm:text-base font-black leading-tight drop-shadow">
                    {g.title}
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-white/90 font-semibold truncate mt-0.5">
                    {liveCount > 0 ? `${liveCount} Live · ${g.subtitle}` : g.subtitle}
                  </p>
                </div>
                <div className="shrink-0 z-10 group-hover:scale-110 transition">
                  <GameCardArtwork gameId={g.artId} className="!w-12 !h-12 sm:!w-14 sm:!h-14" />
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
              className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-slate-200 dark:border-slate-700 text-[11px] font-black cursor-pointer transition"
            >
              🎮 {eg.label}
            </button>
          ))}
        </div>

        {/* Official Full IOIS Ecosystem Banner (IOISPLATFORM.github.io) */}
        <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/10 via-sky-500/10 to-emerald-500/10 p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="text-[11px] leading-snug">
            <strong className="text-amber-600 dark:text-amber-300 font-black block">
              असली IOIS प्लेटफार्म ज्वाइन करना चाहते हैं?
            </strong>
            <span className="text-slate-600 dark:text-slate-300">
              7 मास्टर प्लान्स, RTPS व इनकम पोर्टल के लिए आधिकारिक वेबसाइट पर जाएं:
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsExplainerModalOpen(true)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-[11px] font-bold cursor-pointer"
            >
              Guide
            </button>
            <a
              href="https://ioisplatform.github.io"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 shadow hover:brightness-105"
            >
              <span>IOISPLATFORM.github.io</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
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
            handleOpenTasksOrEvents();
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
            setActiveBottomTab('me');
            requireGamerAccess('My Profile', 'profile', () => {
              if (currentUser && onOpenPublicProfile) onOpenPublicProfile(currentUser);
              else if (onOpenProfileEdit) onOpenProfileEdit();
              else onOpenDashboard?.();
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

      {isExplainerModalOpen && (
        <React.Suspense fallback={null}>
          <IoisExplainerGuideModal
            isOpen={isExplainerModalOpen}
            onClose={() => setIsExplainerModalOpen(false)}
            currentUser={currentUser}
            onSelectPlanForRegister={onSelectPlanForRegister}
            onNavigateToPlans={() => onNavigate('plans')}
            onOpenRegister={onOpenRegister}
            onOpenSponsorAddMember={onOpenSponsorAddMember}
          />
        </React.Suspense>
      )}
    </div>
  );
};
