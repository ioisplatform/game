import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { HomePageDashboard } from './components/HomePageDashboard';
import {
  ThemeMode,
  ThemePreset,
  TextScalingMode,
  getSavedThemeMode,
  getSavedThemePreset,
  applyThemeToDocument,
  getSavedTextScaling,
  applyTextScalingToDocument,
  hydrateThemeFromUser,
} from './services/themeService';
import { hydrateScreenBackgroundsFromUser } from './services/backgroundService';
import { ScreenBackgroundEngine } from './components/ScreenBackgroundEngine';

import { OfflineIndicator } from './components/PWAInstallBanner';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { updateUserProfileAsync } from './services/userService';

// Lazy-Loaded Gaming Route Pages & Modals with Retry & Stale-Chunk Recovery
const AuthModal = lazyWithRetry(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })));
const ThemeSelectorModal = lazyWithRetry(() => import('./components/ThemeSelector').then((m) => ({ default: m.ThemeSelectorModal })));
const PageHeader = lazyWithRetry(() => import('./components/PageHeader').then((m) => ({ default: m.PageHeader })));
const UserDashboard = lazyWithRetry(() => import('./components/UserDashboard').then((m) => ({ default: m.UserDashboard })));
const AdminPanel = lazyWithRetry(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const LegalPolicyPages = lazyWithRetry(() => import('./components/LegalPolicyPages').then((m) => ({ default: m.LegalPolicyPages })));
const ContactFaq = lazyWithRetry(() => import('./components/ContactFaq').then((m) => ({ default: m.ContactFaq })));
const PagePopupModal = lazyWithRetry(() => import('./components/PagePopupModal').then((m) => ({ default: m.PagePopupModal })));

const DashboardModal = lazyWithRetry(() => import('./components/DashboardModal').then((m) => ({ default: m.DashboardModal })));
const IoisServicesDrawerModal = lazyWithRetry(() => import('./components/IoisServicesDrawerModal').then((m) => ({ default: m.IoisServicesDrawerModal })));
const NotificationModal = lazyWithRetry(() => import('./components/NotificationModal').then((m) => ({ default: m.NotificationModal })));
const ForcePasswordUpdateModal = lazyWithRetry(() => import('./components/ForcePasswordUpdateModal').then((m) => ({ default: m.ForcePasswordUpdateModal })));
const SessionSecurityAlertModal = lazyWithRetry(() => import('./components/SessionSecurityAlertModal').then((m) => ({ default: m.SessionSecurityAlertModal })));
const PublicProfileModal = lazyWithRetry(() => import('./components/PublicProfileModal').then((m) => ({ default: m.PublicProfileModal })));
const IoisChatHelpHub = lazyWithRetry(() => import('./components/IoisChatHelpHub').then((m) => ({ default: m.IoisChatHelpHub })));
const GamingPartyHub = lazyWithRetry(() => import('./components/GamingPartyHub').then((m) => ({ default: m.GamingPartyHub })));
const ScreenBackgroundStudioModal = lazyWithRetry(() => import('./components/ScreenBackgroundStudioModal').then((m) => ({ default: m.ScreenBackgroundStudioModal })));
const WeeklyRewardsModal = lazyWithRetry(() => import('./components/play/WeeklyRewardsModal').then((m) => ({ default: m.WeeklyRewardsModal })));
const GamingJoinPopupModal = lazyWithRetry(() => import('./components/GamingJoinPopupModal').then((m) => ({ default: m.GamingJoinPopupModal })));
const GamerOnboardingModal = lazyWithRetry(() => import('./components/play/GamerOnboardingModal').then((m) => ({ default: m.GamerOnboardingModal })));
import { ConfettiBurst } from './components/play/ConfettiBurst';
import { RewardParticleCelebration } from './components/play/RewardParticleCelebration';
import { LiveSocialToastHost } from './components/LiveSocialToastHost';
import { GiftEffectOverlay } from './components/play/GiftEffectOverlay';
import {
  emitStatsRewardDiff,
  MinimalCoinXpStats,
  IOIS_BALANCE_SYNC_EVENT,
  BalanceSyncPayload,
} from './utils/celebrationBus';
import { getAdminUnreadCount, getUserUnreadCount } from './services/notificationService';
import { fetchSocialBootstrapAsync, getSocialUnreadCache, handleFriendActionAsync } from './services/socialChatService';
import {
  connectRealtimeSocial,
  disconnectRealtimeSocial,
  RealtimeFriendRequestPayload,
  RealtimeSocialMessagePayload,
} from './services/realtimeSocialService';
import { soundFx } from './utils/soundFx';
import { DEFAULT_AVATAR_SVG } from './utils/defaultAvatar';
import { UserProfile, PageType } from './types';
import { PartyGameId, WeeklyRewardsStatus } from './types/playHub';
import {
  getCurrentUser,
  hydrateCurrentUserAsync,
  logoutUser,
  fetchUsersFromServer,
  refreshCurrentUserFullAsync,
  flushPendingUserSyncsAsync,
  mergeUserLists,
  setCurrentUser as persistCurrentUser,
  findUserById,
  getAuthHeaders,
  extractReferralFromUrl,
  subscribeToSessionValidity,
  isAdminLoggedIn,
  OFFICIAL_ROOT_SPONSOR_ID,
  OFFICIAL_ROOT_SPONSOR_USER,
} from './services/userService';
import { LayoutDashboard, UserPlus, Eye, Check, X, MessageCircle } from 'lucide-react';
import { scrollAppToTop } from './utils/scrollUtils';

const PageFallbackLoader = () => (
  <div className="max-w-4xl mx-auto w-full p-4 sm:p-6 space-y-4 animate-fadeIn">
    <div className="rounded-3xl border border-amber-500/20 p-5 sm:p-7 space-y-4 bg-slate-900/20">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl iois-skeleton-shimmer shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded-lg iois-skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded-lg iois-skeleton-shimmer" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div className="h-24 rounded-2xl iois-skeleton-shimmer" />
        <div className="h-24 rounded-2xl iois-skeleton-shimmer" />
        <div className="h-24 rounded-2xl iois-skeleton-shimmer" />
      </div>
      <div className="text-center text-amber-500 font-bold text-xs tracking-wide pt-1">
        पेज लोड हो रहा है, कृपया प्रतीक्षा करें...
      </div>
    </div>
  </div>
);

function extractRoomTargetFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const rawSearch = searchParams.get('room') || searchParams.get('club');
    if (rawSearch && rawSearch.trim()) return rawSearch.trim();
    if (window.location.hash && window.location.hash.includes('?')) {
      const hashQuery = window.location.hash.split('?')[1];
      const hashParams = new URLSearchParams(hashQuery);
      const rawHash = hashParams.get('room') || hashParams.get('club');
      if (rawHash && rawHash.trim()) return rawHash.trim();
    }
  } catch {}
  return null;
}

export default function App() {
  const [initialRoomTarget, setInitialRoomTarget] = useState<string | null>(() => extractRoomTargetFromUrl());
  const [currentPage, setCurrentPage] = useState<PageType>('home');
  const [popupPage, setPopupPage] = useState<PageType | null>(() => (extractRoomTargetFromUrl() ? 'gaming-club' : null));

  // Theme Customization & Light/Dark Mode State (Hydrated from UserProfile for cross-device consistency)
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedThemeMode());
  const [themePreset, setThemePreset] = useState<ThemePreset>(() => getSavedThemePreset());
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);
  const [isBackgroundStudioOpen, setIsBackgroundStudioOpen] = useState<boolean>(false);

  useEffect(() => {
    applyThemeToDocument(themeMode, themePreset);
    applyTextScalingToDocument(getSavedTextScaling());
  }, [themeMode, themePreset]);

  // Silently preload heavy interactive chunks after Home renders so games & profiles open instantly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    let cancelled = false;
    const prefetch = () => {
      if (cancelled) return;
      void import('./components/GamingPartyHub').catch(() => {});
      void import('./components/PublicProfileModal').catch(() => {});
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(prefetch, { timeout: 2200 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(prefetch, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const syncThemePreferencesToAccount = (
    nextMode: ThemeMode,
    nextPreset: ThemePreset,
    nextScaling?: TextScalingMode
  ) => {
    if (!currentUser) return;
    void updateUserProfileAsync({
      ...currentUser,
      themeMode: nextMode,
      themePreset: nextPreset,
      ...(nextScaling ? { textScaling: nextScaling } : {}),
    })
      .then((updated) => {
        setCurrentUser(updated);
        persistCurrentUser(updated);
      })
      .catch(() => {});
  };

  const handleToggleMode = () => {
    const next: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
    applyThemeToDocument(next, themePreset);
    syncThemePreferencesToAccount(next, themePreset);
  };

  const handlePresetChange = (preset: ThemePreset) => {
    setThemePreset(preset);
    applyThemeToDocument(themeMode, preset);
    syncThemePreferencesToAccount(themeMode, preset);
  };

  // User Authentication & Session State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getCurrentUser());
  const prevRewardWatchRef = useRef<{ userId: string | null; stats: MinimalCoinXpStats }>({
    userId: null,
    stats: null,
  });

  // Global watcher: whenever the same logged-in user's IOIS Coins or XP increase
  // (from claims, admin UPI verifications, direct transfers, or live WS pushes), fire celebratory particles
  useEffect(() => {
    const uid = currentUser?.userId ? currentUser.userId.toUpperCase() : null;
    const nextStats: MinimalCoinXpStats = currentUser?.gamerStats
      ? {
          coins: currentUser.gamerStats.coins ?? 0,
          silverCoins: 0,
          diamondCoins: 0,
          familyCoins: 0,
          xp: currentUser.gamerStats.xp ?? 0,
          tokens: currentUser.gamerStats.tokens ?? 0,
          charms: currentUser.gamerStats.charms ?? 0,
        }
      : null;

    const prev = prevRewardWatchRef.current;
    if (uid && prev.userId === uid && prev.stats && nextStats) {
      emitStatsRewardDiff(prev.stats, nextStats, 'IOIS Coins & XP Updated!', {
        includeTokensAndCharms: false,
      });
    }
    prevRewardWatchRef.current = { userId: uid, stats: nextStats };
  }, [
    currentUser?.userId,
    currentUser?.gamerStats?.coins,
    currentUser?.gamerStats?.xp,
  ]);

  // Real-time global balance sync listener: keeps currentUser.gamerStats exact after every task, claim, gift, shop buy, VIP, or church action
  useEffect(() => {
    const onBalanceSync = (ev: Event) => {
      const detail = (ev as CustomEvent<BalanceSyncPayload>).detail;
      if (!detail) return;
      setCurrentUser((prev) => {
        if (!prev?.userId) return prev;
        if (detail.userId && detail.userId.toUpperCase() !== prev.userId.toUpperCase()) return prev;
        const nextGamerStats = {
          ...(prev.gamerStats || {}),
          ...(detail.progress || {}),
          coins: detail.coins,
          ...(detail.xp !== undefined ? { xp: detail.xp } : {}),
          ...(detail.level !== undefined ? { level: detail.level } : {}),
          ...(detail.charms !== undefined ? { charms: detail.charms } : {}),
          ...(detail.tokens !== undefined ? { tokens: detail.tokens } : {}),
          ...(detail.lastWeeklyClaimDate ? { lastWeeklyClaimDate: detail.lastWeeklyClaimDate } : {}),
          ...(detail.weeklyStreakDay !== undefined ? { weeklyStreakDay: detail.weeklyStreakDay } : {}),
        };
        const updated: UserProfile = { ...prev, gamerStats: nextGamerStats };
        persistCurrentUser(updated);
        return updated;
      });
    };
    window.addEventListener(IOIS_BALANCE_SYNC_EVENT, onBalanceSync);
    return () => window.removeEventListener(IOIS_BALANCE_SYNC_EVENT, onBalanceSync);
  }, []);
  const [adminLoggedIn, setAdminLoggedIn] = useState<boolean>(() => isAdminLoggedIn());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalInitialMode, setAuthModalInitialMode] = useState<'login' | 'forgot_user_id' | 'forgot_password'>('login');
  const [authModalPrefill, setAuthModalPrefill] = useState<{ identifier?: string; mobile?: string; userId?: string }>({});

  const applyHydratedUserVisuals = (user: UserProfile | null) => {
    if (!user) return;
    const syncedTheme = hydrateThemeFromUser(user);
    setThemeMode(syncedTheme.mode);
    setThemePreset(syncedTheme.preset);
    hydrateScreenBackgroundsFromUser(user);
  };

  useEffect(() => {
    let active = true;
    void hydrateCurrentUserAsync().then((restored) => {
      if (active && restored) {
        setCurrentUser((prev) => prev || restored);
        applyHydratedUserVisuals(restored);
      }
    });
    const refreshSessionFlags = () => {
      if (!active) return;
      setAdminLoggedIn(isAdminLoggedIn());
      const memOrLocal = getCurrentUser();
      if (memOrLocal) {
        setCurrentUser((prev) => prev || memOrLocal);
      }
    };
    window.addEventListener('storage', refreshSessionFlags);
    window.addEventListener('focus', refreshSessionFlags);
    return () => {
      active = false;
      window.removeEventListener('storage', refreshSessionFlags);
      window.removeEventListener('focus', refreshSessionFlags);
    };
  }, [popupPage, currentPage]);

  const effectiveGamingUser: UserProfile | null = React.useMemo(() => {
    if (currentUser) return currentUser;
    if (adminLoggedIn || isAdminLoggedIn()) {
      return {
        ...OFFICIAL_ROOT_SPONSOR_USER,
        fullName: 'IOIS Official Admin Host',
      };
    }
    return null;
  }, [currentUser, adminLoggedIn]);

  // Gaming Dialog Box Popups (Dashboard, Gaming Services Drawer, Public Profile, Security Alert)
  const [isDashboardModalOpen, setIsDashboardModalOpen] = useState<boolean>(false);
  const [dashboardInitialTab, setDashboardInitialTab] = useState<'profile' | 'chat' | 'iois_chat' | 'profile_showcase' | 'support'>('profile');
  const [isServicesModalOpen, setIsServicesModalOpen] = useState<boolean>(false);
  const [publicProfileTarget, setPublicProfileTarget] = useState<UserProfile | string | null>(null);
  const [isPublicProfileOpen, setIsPublicProfileOpen] = useState<boolean>(false);
  const [securityAlertState, setSecurityAlertState] = useState<{ isOpen: boolean; newDevice?: string; newLoginAt?: string }>({ isOpen: false });

  // Live Social Chat Target & Facebook/WhatsApp-Style Real-Time Popup State
  const [socialChatTarget, setSocialChatTarget] = useState<{
    threadId?: string;
    targetUserId?: string;
    subTab?: 'chats' | 'groups' | 'friends' | 'discover';
  } | null>(null);
  const [liveSocialAlert, setLiveSocialAlert] = useState<{
    id: string;
    kind: 'friend_request' | 'friend_accepted' | 'message';
    fromUserId: string;
    fromName: string;
    fromUsername?: string;
    fromPhotoUrl?: string;
    text: string;
    threadId?: string;
  } | null>(null);
  const [liveSocialActionBusy, setLiveSocialActionBusy] = useState<boolean>(false);
  const popupPageRef = useRef<PageType | null>(popupPage);
  useEffect(() => {
    popupPageRef.current = popupPage;
  }, [popupPage]);

  // IOIS GAMING INDIA: Live Once-Per-Day Weekly Rewards & Gaming-Only Join Popup State
  const getTodayISTClientStr = () => {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
    } catch {
      return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    }
  };

  const [isWeeklyRewardsOpen, setIsWeeklyRewardsOpen] = useState<boolean>(false);
  const [weeklyClaimConfetti, setWeeklyClaimConfetti] = useState<boolean>(false);
  const [weeklyRewardsStatus, setWeeklyRewardsStatus] = useState<WeeklyRewardsStatus | null>(null);
  const [hasUnclaimedWeekly, setHasUnclaimedWeekly] = useState<boolean>(false);
  const [gamingJoinState, setGamingJoinState] = useState<{
    isOpen: boolean;
    initialTab: 'register' | 'login';
    targetLabel: string | null;
    pendingTarget: string | null;
  }>({
    isOpen: false,
    initialTab: 'register',
    targetLabel: null,
    pendingTarget: null,
  });
  const [isGamerOnboardingOpen, setIsGamerOnboardingOpen] = useState<boolean>(false);
  const pendingOnboardingTargetRef = useRef<string | null>(null);

  const hasClaimedWeeklyToday = Boolean(
    currentUser &&
      (weeklyRewardsStatus?.claimedToday ||
        (currentUser.gamerStats?.lastWeeklyClaimDate &&
          currentUser.gamerStats.lastWeeklyClaimDate ===
            (weeklyRewardsStatus?.today || getTodayISTClientStr())))
  );

  // Live API check for once-per-day Weekly Rewards auto-popup (Never re-shows on same IST day after claim)
  useEffect(() => {
    if (!currentUser?.userId || currentUser.mustChangePassword) {
      if (!currentUser?.userId) {
        setWeeklyRewardsStatus(null);
        setHasUnclaimedWeekly(false);
        setIsWeeklyRewardsOpen(false);
      }
      return;
    }
    let active = true;
    const uid = currentUser.userId;
    fetch(`/api/gaming/weekly-rewards/status?userId=${encodeURIComponent(uid)}`, {
      credentials: 'include',
      headers: { ...getAuthHeaders(false) },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.success) return;
        const todayStr = String(data.today || getTodayISTClientStr());
        const claimKey = `iois_weekly_claimed_${uid.toUpperCase()}_${todayStr}`;
        let claimedFlagLocal = false;
        try {
          claimedFlagLocal = localStorage.getItem(claimKey) === '1';
        } catch {}
        const alreadyClaimedLocally = Boolean(
          claimedFlagLocal ||
            (currentUser.gamerStats?.lastWeeklyClaimDate &&
              currentUser.gamerStats.lastWeeklyClaimDate === todayStr)
        );
        const claimedToday = Boolean(data.claimedToday) || alreadyClaimedLocally;
        if (claimedToday) {
          try {
            localStorage.setItem(claimKey, '1');
          } catch {}
        }
        const statusObj: WeeklyRewardsStatus = {
          today: todayStr,
          claimedToday,
          canClaimToday: !claimedToday,
          shouldAutoPopupToday: !claimedToday && Boolean(data.shouldAutoPopupToday),
          lockedUntilNextDay: claimedToday,
          nextResetAt: data.nextResetAt,
          activeDay: Number(data.activeDay || 1),
          coins: Number(data.coins ?? 0),
          lastWeeklyClaimDate: data.lastWeeklyClaimDate,
          weeklyStreakDay: data.weeklyStreakDay,
          lastMysteryCoins: data.lastMysteryCoins,
          rewards: Array.isArray(data.rewards) ? data.rewards : [],
        };
        setWeeklyRewardsStatus(statusObj);
        setHasUnclaimedWeekly(!claimedToday);

        if (claimedToday) {
          setIsWeeklyRewardsOpen(false);
        } else if (statusObj.shouldAutoPopupToday) {
          setIsWeeklyRewardsOpen(true);
          fetch('/api/gaming/weekly-rewards/mark-seen', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
            credentials: 'include',
            body: JSON.stringify({ userId: uid }),
          }).catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [currentUser?.userId, currentUser?.mustChangePassword, currentUser?.gamerStats?.lastWeeklyClaimDate]);

  // 3D Universal Notification System State (Includes IOIS CHAT & HELP unread + pending friend requests)
  const [isAppNotificationModalOpen, setIsAppNotificationModalOpen] = useState<boolean>(false);
  const [appUnreadCount, setAppUnreadCount] = useState<number>(0);

  useEffect(() => {
    const updateCount = () => {
      if (currentUser) {
        const directUnread = getUserUnreadCount(currentUser.userId);
        const socialCache = getSocialUnreadCache(currentUser.userId);
        setAppUnreadCount(directUnread + (socialCache.totalUnreadCount || 0) + (socialCache.pendingFriendRequestsCount || 0));
      } else {
        setAppUnreadCount(isAdminLoggedIn() ? getAdminUnreadCount() : 0);
      }
    };
    const refreshSocialBadge = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (currentUser?.userId) {
        try {
          await fetchSocialBootstrapAsync(currentUser.userId);
        } catch {}
      }
      updateCount();
    };
    updateCount();
    refreshSocialBadge();
    window.addEventListener('iois_notifications_updated', updateCount);
    window.addEventListener('iois:social_bootstrap_refresh', updateCount);
    window.addEventListener('storage', updateCount);
    const interval = setInterval(refreshSocialBadge, 20000);
    return () => {
      window.removeEventListener('iois_notifications_updated', updateCount);
      window.removeEventListener('iois:social_bootstrap_refresh', updateCount);
      window.removeEventListener('storage', updateCount);
      clearInterval(interval);
    };
  }, [currentUser?.userId]);

  // Persistent Live WebSocket Presence, Instant Friend Requests, Typing & Messages (24x7 Facebook/WhatsApp Sync)
  useEffect(() => {
    if (currentUser?.userId) {
      connectRealtimeSocial(currentUser);
    } else {
      disconnectRealtimeSocial();
    }
  }, [currentUser?.userId, currentUser?.fullName, currentUser?.username, currentUser?.photoUrl]);

  useEffect(() => {
    return () => {
      disconnectRealtimeSocial();
    };
  }, []);

  useEffect(() => {
    if (!liveSocialAlert) return;
    const ttl = liveSocialAlert.kind === 'friend_request' ? 16000 : 8000;
    const timer = window.setTimeout(() => {
      setLiveSocialAlert((prev) => (prev?.id === liveSocialAlert.id ? null : prev));
    }, ttl);
    return () => window.clearTimeout(timer);
  }, [liveSocialAlert]);

  useEffect(() => {
    const onOpenSocialChatEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        targetUserId?: string;
        threadId?: string;
        subTab?: 'chats' | 'groups' | 'friends' | 'discover';
      }>).detail;
      if (!currentUser) {
        handleOpenLogin('login');
        return;
      }
      setSocialChatTarget({
        targetUserId: detail?.targetUserId,
        threadId: detail?.threadId,
        subTab: detail?.subTab || 'chats',
      });
      setPopupPage('chat-help');
    };

    const onFriendReqPush = (ev: Event) => {
      if (!currentUser?.userId) return;
      const detail = (ev as CustomEvent<RealtimeFriendRequestPayload>).detail;
      if (!detail) return;
      const myId = currentUser.userId.trim().toUpperCase();
      const fromUpper = String(detail.fromUserId || '').trim().toUpperCase();
      const toUpper = String(detail.toUserId || '').trim().toUpperCase();

      if (detail.action === 'send' && toUpper === myId && fromUpper && fromUpper !== myId) {
        soundFx.pop();
        setLiveSocialAlert({
          id: `fr-${Date.now()}`,
          kind: 'friend_request',
          fromUserId: fromUpper,
          fromName: detail.fromUserName || fromUpper,
          fromUsername: detail.fromUserUsername,
          fromPhotoUrl: detail.fromUserPhotoUrl,
          text: 'ने आपको लाइव फ्रेंड रिक्वेस्ट भेजा है! 1 क्लिक में Agree करें।',
        });
      } else if (detail.action === 'accept' && toUpper === myId && fromUpper && fromUpper !== myId) {
        soundFx.win();
        setLiveSocialAlert({
          id: `fa-${Date.now()}`,
          kind: 'friend_accepted',
          fromUserId: fromUpper,
          fromName: detail.fromUserName || fromUpper,
          fromUsername: detail.fromUserUsername,
          fromPhotoUrl: detail.fromUserPhotoUrl,
          text: 'ने आपका फ्रेंड रिक्वेस्ट Agree कर लिया है! 🤝',
        });
      }
    };

    const onSocialMessagePush = (ev: Event) => {
      if (!currentUser?.userId) return;
      const detail = (ev as CustomEvent<RealtimeSocialMessagePayload>).detail;
      const msg = detail?.message;
      if (!msg) return;
      const myId = currentUser.userId.trim().toUpperCase();
      const senderUpper = String(msg.senderId || '').trim().toUpperCase();
      if (!senderUpper || senderUpper === myId) return;

      soundFx.pop();
      if (popupPageRef.current === 'chat-help') return;
      const preview =
        msg.text ||
        (msg.mediaType === 'image'
          ? '📷 फोटो भेजा'
          : msg.mediaType === 'video'
          ? '🎬 वीडियो भेजा'
          : msg.linkUrl
          ? '🔗 लिंक शेयर किया'
          : 'नया लाइव संदेश');
      setLiveSocialAlert({
        id: `msg-${msg.id || Date.now()}`,
        kind: 'message',
        fromUserId: senderUpper,
        fromName: msg.senderName || senderUpper,
        fromUsername: msg.senderUsername,
        fromPhotoUrl: msg.senderPhoto,
        text: preview,
        threadId: msg.threadId,
      });
    };

    window.addEventListener('iois:open_social_chat', onOpenSocialChatEvent);
    window.addEventListener('iois:social_friend_request', onFriendReqPush);
    window.addEventListener('iois:social_message', onSocialMessagePush);
    return () => {
      window.removeEventListener('iois:open_social_chat', onOpenSocialChatEvent);
      window.removeEventListener('iois:social_friend_request', onFriendReqPush);
      window.removeEventListener('iois:social_message', onSocialMessagePush);
    };
  }, [currentUser?.userId]);

  // Single-Device Session Security Enforcement: auto-logout + warning modal on new-device login
  useEffect(() => {
    if (!currentUser?.userId) return;
    const unsubscribe = subscribeToSessionValidity(
      currentUser.userId,
      ({ newDevice, newLoginAt }) => {
        logoutUser();
        setCurrentUser(null);
        setIsDashboardModalOpen(false);
        setPopupPage(null);
        setSecurityAlertState({ isOpen: true, newDevice, newLoginAt });
      },
      currentUser.lastLoginAt
    );
    return () => unsubscribe();
  }, [currentUser?.userId, currentUser?.lastLoginAt]);

  // Referral / Room / Profile URL Support for Gaming Invites
  const [sponsorReferralId] = useState<string>(() => {
    try {
      const { ref } = extractReferralFromUrl();
      if (ref) {
        const local = findUserById(ref);
        return local?.userId || ref.replace(/^@/, '').toUpperCase();
      }
      return sessionStorage.getItem('iois_pending_sponsor_id') || OFFICIAL_ROOT_SPONSOR_ID;
    } catch {
      return OFFICIAL_ROOT_SPONSOR_ID;
    }
  });

  useEffect(() => {
    let isMounted = true;
    const checkUrlParams = async () => {
      try {
        const { isRegisterRoute, profileHandle } = extractReferralFromUrl();
        const roomParam = extractRoomTargetFromUrl();
        if (roomParam && isMounted) {
          setInitialRoomTarget(roomParam);
          setPopupPage('gaming-club');
        }

        if (profileHandle) {
          try {
            await fetchUsersFromServer();
          } catch {}
          if (isMounted) {
            setPublicProfileTarget(profileHandle);
            setIsPublicProfileOpen(true);
          }
        }

        if (isRegisterRoute && !getCurrentUser() && isMounted) {
          handleOpenGamingJoin('IOIS Gaming');
        }
      } catch {
        // ignore
      }
    };

    void checkUrlParams();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fast Non-Blocking Deferred Sync with backend (Zero Firestore polling storm + Non-Destructive Full Self Refresh)
  useEffect(() => {
    let isMounted = true;
    const handleOnlineFlush = () => {
      void flushPendingUserSyncsAsync();
    };
    window.addEventListener('online', handleOnlineFlush);

    const sync = async (skipFirestore = false) => {
      if (skipFirestore && typeof document !== 'undefined' && document.hidden) return;
      try {
        await flushPendingUserSyncsAsync();
        const freshUsers = await fetchUsersFromServer({ skipFirestore });
        if (isMounted && currentUser?.userId) {
          if (!skipFirestore) {
            const fullSelf = await refreshCurrentUserFullAsync(currentUser.userId);
            if (isMounted && fullSelf) {
              setCurrentUser(fullSelf);
              applyHydratedUserVisuals(fullSelf);
              return;
            }
          }
          const found = freshUsers.find((u) => u.userId.toUpperCase() === currentUser.userId.toUpperCase());
          if (found) {
            const base = getCurrentUser() || currentUser;
            const mergedSelf = mergeUserLists([base], [found])[0];
            if (mergedSelf) {
              const changed =
                mergedSelf.paymentStatus !== base.paymentStatus ||
                mergedSelf.selectedPlanId !== base.selectedPlanId ||
                mergedSelf.fullName !== base.fullName ||
                mergedSelf.username !== base.username ||
                mergedSelf.lastLoginAt !== base.lastLoginAt ||
                mergedSelf.photoUrl !== base.photoUrl ||
                mergedSelf.verifiedAt !== base.verifiedAt ||
                mergedSelf.payoutUpi !== base.payoutUpi ||
                mergedSelf.mustChangePassword !== base.mustChangePassword ||
                (mergedSelf.gamerStats?.coins ?? 0) !== (base.gamerStats?.coins ?? 0) ||
                (mergedSelf.gamerStats?.xp ?? 0) !== (base.gamerStats?.xp ?? 0) ||
                mergedSelf.gamerStats?.lastWeeklyClaimDate !== base.gamerStats?.lastWeeklyClaimDate ||
                (mergedSelf.editHistory?.length || 0) !== (base.editHistory?.length || 0) ||
                (mergedSelf.withdrawals?.length || 0) !== (base.withdrawals?.length || 0);
              if (changed) {
                setCurrentUser(mergedSelf);
                persistCurrentUser(mergedSelf);
              }
            }
          }
        }
      } catch {
        // Non-blocking fallback
      }
    };
    
    // First sync after 1800ms so initial paint completes immediately; background polling uses server endpoint only
    const initialTimer = setTimeout(() => void sync(false), 1800);
    const interval = setInterval(() => void sync(true), 45000);
    return () => {
      isMounted = false;
      window.removeEventListener('online', handleOnlineFlush);
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [currentUser?.userId]);

  const handleOpenPublicProfile = (target: UserProfile | string) => {
    setPublicProfileTarget(target);
    setIsPublicProfileOpen(true);
  };

  const handleOpenSocialChatHub = (target?: {
    threadId?: string;
    targetUserId?: string;
    subTab?: 'chats' | 'groups' | 'friends' | 'discover';
  }) => {
    if (!currentUser) {
      handleOpenLogin('login');
      return;
    }
    setSocialChatTarget(target || null);
    setPopupPage('chat-help');
  };

  const navigateTo = (page: PageType) => {
    if (page === 'home') {
      setCurrentPage('home');
      setPopupPage(null);
      scrollAppToTop();
    } else if (page === 'register') {
      if (currentUser) {
        setDashboardInitialTab('profile');
        handleOpenDashboard();
      } else {
        handleOpenGamingJoin('IOIS Gaming');
      }
    } else if (page === 'dashboard') {
      setDashboardInitialTab('profile');
      handleOpenDashboard();
    } else if (page === 'chat-help') {
      handleOpenSocialChatHub();
    } else if (
      page === 'gaming-club' ||
      page === 'admin' ||
      page === 'contact' ||
      page === 'about' ||
      page === 'privacy-policy' ||
      page === 'terms' ||
      page === 'disclaimer'
    ) {
      setPopupPage(page);
    } else {
      // Redirect any legacy non-gaming route directly back to Gaming Home
      setCurrentPage('home');
      setPopupPage(null);
      scrollAppToTop();
    }
  };

  const handleOpenLogin = (
    mode: 'login' | 'forgot_user_id' | 'forgot_password' = 'login',
    prefill?: { identifier?: string; mobile?: string; userId?: string }
  ) => {
    if (currentUser && mode === 'login') {
      setDashboardInitialTab('profile');
      setIsDashboardModalOpen(true);
      return;
    }
    setAuthModalInitialMode(mode);
    setAuthModalPrefill(prefill || {});
    setIsAuthModalOpen(true);
  };

  const handleOpenRegister = () => {
    if (currentUser) {
      setDashboardInitialTab('profile');
      handleOpenDashboard();
      return;
    }
    handleOpenGamingJoin('IOIS Gaming');
  };

  const handleOpenDashboard = () => {
    if (!currentUser) {
      handleOpenLogin('login');
      return;
    }
    setIsDashboardModalOpen(true);
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
    hydrateScreenBackgroundsFromUser(null);
    setIsDashboardModalOpen(false);
    setIsBackgroundStudioOpen(false);
    navigateTo('home');
  };

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    applyHydratedUserVisuals(user);
    setIsAuthModalOpen(false);
    if (user.mustChangePassword) {
      setIsDashboardModalOpen(false);
      return;
    }
    setCurrentPage('home');
    setPublicProfileTarget(user);
  };

  const handleOpenGamingJoin = (
    targetLabel?: string,
    pendingTarget?: string,
    initialTab: 'register' | 'login' = 'register'
  ) => {
    setGamingJoinState({
      isOpen: true,
      initialTab,
      targetLabel: targetLabel || null,
      pendingTarget: pendingTarget || null,
    });
  };

  const executePendingGamingTarget = (target?: string | null) => {
    if (!target) return;
    if (target === 'rooms') {
      setInitialRoomTarget('rooms');
      setPopupPage('gaming-club');
    } else if (target.startsWith('game:') || target.startsWith('modal:')) {
      setInitialRoomTarget(target);
      setPopupPage('gaming-club');
    } else if (target === 'chat-help') {
      setPopupPage('chat-help');
    } else if (target === 'profile') {
      setDashboardInitialTab('profile');
      setIsDashboardModalOpen(true);
    } else {
      setInitialRoomTarget(target);
      setPopupPage('gaming-club');
    }
  };

  const handleOpenVoiceRoom = () => {
    if (!effectiveGamingUser) {
      handleOpenGamingJoin('Voice Room', 'club-official-voice');
      return;
    }
    setInitialRoomTarget('club-official-voice');
    setPopupPage('gaming-club');
  };

  const handleOpenWeeklyRewardsSafe = () => {
    if (!currentUser) {
      handleOpenGamingJoin('Weekly Rewards');
      return;
    }
    if (hasClaimedWeeklyToday || weeklyRewardsStatus?.claimedToday) {
      setIsWeeklyRewardsOpen(false);
      setInitialRoomTarget('modal:tasks');
      setPopupPage('gaming-club');
      return;
    }
    setIsWeeklyRewardsOpen(true);
  };

  const handleOpenTasksHub = () => {
    if (!effectiveGamingUser) {
      handleOpenGamingJoin('Arena Tasks & Events', 'modal:tasks');
      return;
    }
    setInitialRoomTarget('modal:tasks');
    setPopupPage('gaming-club');
  };

  const handleLaunchGame = (gameId: PartyGameId | 'party_club', roomId?: string) => {
    const cleanRoom = roomId || 'club-official-voice';
    const targetToken = gameId === 'party_club' ? cleanRoom : `game:${gameId}@${cleanRoom}`;
    if (!effectiveGamingUser) {
      const label = gameId === 'party_club' ? 'Voice Room' : gameId.replace(/_/g, ' ');
      handleOpenGamingJoin(label, targetToken);
      return;
    }
    setInitialRoomTarget(targetToken);
    setPopupPage('gaming-club');
  };

  return (
    <div 
      className="relative h-screen h-dvh max-h-dvh w-full overflow-hidden flex flex-col transition-colors duration-300 selection:bg-amber-500 selection:text-black"
      style={{
        backgroundColor: 'var(--bg-main)',
        color: 'var(--text-primary)',
      }}
    >
      <ScreenBackgroundEngine
        currentPage={popupPage || currentPage}
        themeMode={themeMode}
        themePreset={themePreset}
        screenBackgrounds={currentUser?.screenBackgrounds}
      />
      <OfflineIndicator />
      {/* 1. Header & Navigation (Shown on sub-pages; Home renders its own crisp Locked Header) */}
      {currentPage !== 'home' && (
        <div
          className="shrink-0 w-full shadow-2xl border-b transition-colors duration-200"
          style={{
            backgroundColor: 'var(--surface-bg)',
            borderColor: 'var(--btn-border)',
          }}
        >
          <Navbar
            currentUser={currentUser}
            currentPage={currentPage}
            onNavigate={navigateTo}
            onOpenChat={() => handleOpenSocialChatHub()}
            onOpenServices={() => setIsServicesModalOpen(true)}
            onOpenLogin={() => handleOpenLogin('login')}
            onOpenRegister={() => handleOpenRegister()}
            onOpenSocialChatHub={handleOpenSocialChatHub}
            onOpenDashboard={handleOpenDashboard}
            onOpenAdminLogin={() => navigateTo('admin')}
            onOpenNotifications={() => setIsAppNotificationModalOpen(true)}
            unreadCount={appUnreadCount}
            onLogout={handleLogout}
            currentMode={themeMode}
            onToggleMode={handleToggleMode}
            onOpenThemeModal={() => setIsThemeModalOpen(true)}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
            onOpenPopupPage={(page) => setPopupPage(page)}
            onOpenGamingClub={() => {
              if (!effectiveGamingUser) {
                handleOpenGamingJoin('IOIS Gaming Arena');
                return;
              }
              setPopupPage('gaming-club');
            }}
            onOpenVoiceRoom={handleOpenVoiceRoom}
            onOpenWeeklyRewards={handleOpenWeeklyRewardsSafe}
            hasUnclaimedWeekly={!hasClaimedWeeklyToday && hasUnclaimedWeekly}
          />
        </div>
      )}

      {/* 2. Middle Content Shell (Home locks top header + bottom 5-tab bar and scrolls ONLY Games inside) */}
      <div
        id="app-scroll-container"
        className={`flex-1 min-h-0 w-full flex flex-col relative z-10 ${
          currentPage === 'home'
            ? 'overflow-hidden'
            : 'overflow-y-auto overflow-x-hidden scroll-smooth'
        }`}
      >
      {/* 3. Main Dynamic Content Area */}
      <main
        className={`w-full mx-auto flex-1 ${
          currentPage === 'home'
            ? 'max-w-7xl min-h-0 px-1 sm:px-4 py-1 sm:py-2 flex flex-col overflow-hidden'
            : 'max-w-7xl px-2 sm:px-4 md:px-6 py-4 sm:py-8 space-y-6 sm:space-y-10'
        }`}
      >
        <Suspense fallback={<PageFallbackLoader />}>

        {/* ================= PAGE 1: HOME PAGE (PURE GAMING LOBBY) ================= */}
        {currentPage === 'home' && (
          <HomePageDashboard
            currentUser={currentUser}
            onNavigate={navigateTo}
            onOpenLogin={() => handleOpenLogin('login')}
            onLogout={handleLogout}
            onUserUpdated={(updated) => {
              setCurrentUser(updated);
              persistCurrentUser(updated);
            }}
            onOpenRegister={() => handleOpenGamingJoin('IOIS Gaming')}
            onOpenChatHelp={handleOpenSocialChatHub}
            onOpenDashboard={handleOpenDashboard}
            onOpenProfileEdit={() => {
              if (!currentUser) {
                handleOpenLogin('login');
                return;
              }
              setDashboardInitialTab('profile');
              setIsDashboardModalOpen(true);
            }}
            onOpenPublicProfile={handleOpenPublicProfile}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
            onOpenThemeModal={() => setIsThemeModalOpen(true)}
            onOpenAiChat={() => {}}
            onOpenPopupPage={(page) => setPopupPage(page)}
            onOpenGamingJoin={handleOpenGamingJoin}
            onOpenVoiceRoom={handleOpenVoiceRoom}
            onOpenGameRooms={() => executePendingGamingTarget('rooms')}
            onOpenRanking={() => executePendingGamingTarget('modal:ranking')}
            onOpenWeeklyRewards={handleOpenWeeklyRewardsSafe}
            onOpenTasksHub={handleOpenTasksHub}
            onOpenEvents={() => executePendingGamingTarget('modal:events')}
            onOpenGoldShop={() => executePendingGamingTarget('modal:shop')}
            hasUnclaimedWeekly={!hasClaimedWeeklyToday && hasUnclaimedWeekly}
            onLaunchGame={handleLaunchGame}
            currentMode={themeMode}
            onToggleMode={handleToggleMode}
            unreadCount={appUnreadCount}
            onOpenNotifications={() => setIsAppNotificationModalOpen(true)}
            onOpenServicesModal={() => setIsServicesModalOpen(true)}
            suppressHomePopup={
              isDashboardModalOpen ||
              popupPage !== null ||
              isAuthModalOpen ||
              isPublicProfileOpen ||
              isServicesModalOpen ||
              isThemeModalOpen ||
              isBackgroundStudioOpen ||
              isAppNotificationModalOpen ||
              isWeeklyRewardsOpen ||
              gamingJoinState.isOpen
            }
          />
        )}

        {/* ================= ADMIN APPROVAL & COINS CONSOLE ================= */}
        {currentPage === 'admin' && (
          <div className="space-y-4">
            <AdminPanel
              onUserStatusChange={() => {
                const current = getCurrentUser();
                if (current) setCurrentUser(current);
              }}
            />
          </div>
        )}

        {/* ================= GAMER PROFILE & DASHBOARD PAGE ================= */}
        {currentPage === 'dashboard' && (
          <div className="space-y-8">
            {currentUser && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-black tracking-wider text-amber-400">सुपर फास्ट एक्सेस</span>
                  <h4 className="text-sm font-black text-white">क्विक गेमर डैशबोर्ड विंडो</h4>
                  <p className="text-xs text-slate-300">प्रोफाइल, 3D फ्रेम्स, Coins और चैट तुरंत मैनेज करें।</p>
                </div>
                <button
                  onClick={handleOpenDashboard}
                  className="shrink-0 px-4 py-2.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 hover:scale-105 transition cursor-pointer"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>डैशबोर्ड तुरंत खोलें</span>
                </button>
              </div>
            )}
            <PageHeader
              currentPage="dashboard"
              onNavigate={navigateTo}
              title="गेमर प्रोफाइल व डैशबोर्ड (Gamer Dashboard)"
              subtitle="अपनी प्रोफाइल एडिट करें, Coins वॉलेट देखें व सपोर्ट टिकट बनाएं"
            />
            {currentUser ? (
              <UserDashboard
                user={currentUser}
                onUserUpdated={(updated) => setCurrentUser(updated)}
                onLogout={handleLogout}
                onScrollToCard={() => {}}
                onOpenPublicProfile={handleOpenPublicProfile}
                onOpenGamingClub={() => navigateTo('gaming-club')}
              />
            ) : (
              <div className="text-center py-16 bg-slate-900/60 rounded-3xl border border-slate-800 space-y-4">
                <p className="text-slate-300">डैशबोर्ड देखने के लिए कृपया लॉगिन करें या ₹0 फ्री गेमिंग अकाउंट बनाएं।</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => handleOpenLogin('login')}
                    className="px-6 py-2.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs hover:bg-amber-300 transition cursor-pointer"
                  >
                    लॉगिन करें
                  </button>
                  <button
                    onClick={() => handleOpenGamingJoin('IOIS Gaming')}
                    className="px-6 py-2.5 rounded-full bg-slate-800 text-white font-bold text-xs hover:bg-slate-700 transition cursor-pointer"
                  >
                    फ्री ज्वाइन (₹0)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= IOIS FRIENDS & CHAT HUB ================= */}
        {currentPage === 'chat-help' && (
          <div className="space-y-6">
            <PageHeader
              currentPage="chat-help"
              onNavigate={navigateTo}
              title="IOIS Gaming Chat & Friends Hub"
              subtitle="@username से प्लेयर्स खोजें, मित्र जोड़ें, फोटो/वीडियो शेयर करें और ग्रुप चैट चलाएं"
            />
            <IoisChatHelpHub
              currentUser={currentUser}
              onOpenPublicProfile={handleOpenPublicProfile}
              onJoinGameRoom={(roomId, gameId) => {
                setInitialRoomTarget(`game:${gameId}@${roomId}`);
                navigateTo('gaming-club');
              }}
            />
          </div>
        )}

        {/* ================= MULTIPLAYER GAMING, VOICE ROOM & COINS ARENA ================= */}
        {currentPage === 'gaming-club' && (
          <div className="space-y-6">
            <PageHeader
              currentPage="gaming-club"
              onNavigate={navigateTo}
              title="IOIS Gaming Arena, Voice Room & Party Club"
              subtitle="फ्री गेमर खाता (₹0), लाइव वॉइस रूम, मल्टीप्लेयर गेम्स, Coins Market व रैंक/XP सिस्टम"
            />
            <GamingPartyHub
              currentUser={effectiveGamingUser}
              initialRoomTarget={initialRoomTarget}
              onUserUpdated={(updated) => {
                setCurrentUser(updated);
                persistCurrentUser(updated);
              }}
              onOpenFreeRegister={() => handleOpenGamingJoin('IOIS Gaming Club')}
              onOpenPaidRegister={() => handleOpenGamingJoin('IOIS Gaming Club')}
              onOpenLogin={() => handleOpenGamingJoin('IOIS Gaming Login', undefined, 'login')}
              onOpenPublicProfile={handleOpenPublicProfile}
            />
          </div>
        )}

        {/* ================= CONTACT & FAQ PAGE ================= */}
        {currentPage === 'contact' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="contact"
              onNavigate={navigateTo}
              title="आधिकारिक गेमिंग सहायता व FAQ"
              subtitle="🎧【『𝗡𝗘𝗪 𝗨𝗦𝗘𝗥 𝗛𝗘𝗟𝗣𝗟𝗜𝗡𝗘』】Telegram व Email सपोर्ट (newuserhelpline@gmail.com)"
            />
            <ContactFaq />
          </div>
        )}

        {/* ================= LEGAL POLICIES & ABOUT US ================= */}
        {(currentPage === 'privacy-policy' || currentPage === 'terms' || currentPage === 'disclaimer' || currentPage === 'about') && (
          <LegalPolicyPages
            initialTab={currentPage as 'about' | 'privacy-policy' | 'terms' | 'disclaimer'}
            onNavigate={navigateTo}
            currentUser={currentUser}
          />
        )}
        </Suspense>
      </main>
      </div>

      {/* Auth Modal (Login / Forgot ID / Forgot Password - Lazy loaded on open) */}
      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            onSuccessLogin={handleLoginSuccess}
            onSwitchToRegister={() => {
              setIsAuthModalOpen(false);
              if (!currentUser) handleOpenGamingJoin('IOIS Gaming');
            }}
            initialMode={authModalInitialMode}
            initialIdentifier={authModalPrefill.identifier}
            initialMobile={authModalPrefill.mobile}
            initialUserId={authModalPrefill.userId}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>

      {/* Dedicated Member Dashboard Pop-Up Dialog Box Modal */}
      {isDashboardModalOpen && (
        <DashboardModal
          isOpen={isDashboardModalOpen}
          onClose={() => setIsDashboardModalOpen(false)}
          user={currentUser}
          onUserUpdated={(updated) => setCurrentUser(updated)}
          onLogout={handleLogout}
          onOpenLogin={() => {
            setIsDashboardModalOpen(false);
            handleOpenLogin('login');
          }}
          onOpenPublicProfile={handleOpenPublicProfile}
          onOpenGamingClub={() => navigateTo('gaming-club')}
          initialDashboardTab={dashboardInitialTab}
        />
      )}

      {/* IOIS Gaming Menu & Navigation Drawer Modal */}
      {isServicesModalOpen && (
        <IoisServicesDrawerModal
          isOpen={isServicesModalOpen}
          onClose={() => setIsServicesModalOpen(false)}
          currentPage={currentPage}
          currentUser={currentUser}
          onNavigate={navigateTo}
          onOpenVoiceRoom={handleOpenVoiceRoom}
          onOpenCoinsMarket={() => executePendingGamingTarget('modal:shop')}
        />
      )}

      {/* Theme Customization & Light/Dark Mode Selector Modal */}
      {isThemeModalOpen && (
        <ThemeSelectorModal
          isOpen={isThemeModalOpen}
          onClose={() => setIsThemeModalOpen(false)}
          currentMode={themeMode}
          currentPreset={themePreset}
          onModeChange={(mode) => {
            setThemeMode(mode);
            applyThemeToDocument(mode, themePreset);
            syncThemePreferencesToAccount(mode, themePreset);
          }}
          onPresetChange={handlePresetChange}
          onScalingChange={(scaling) => {
            syncThemePreferencesToAccount(themeMode, themePreset, scaling);
          }}
        />
      )}

      {/* Per-Screen Background Studio Modal */}
      {isBackgroundStudioOpen && (
        <ScreenBackgroundStudioModal
          isOpen={isBackgroundStudioOpen}
          onClose={() => setIsBackgroundStudioOpen(false)}
          currentPage={popupPage || currentPage}
          currentUser={currentUser}
          onUserUpdated={(updated) => {
            setCurrentUser(updated);
            persistCurrentUser(updated);
            hydrateScreenBackgroundsFromUser(updated);
          }}
        />
      )}

      {/* Dedicated Universal Instant Page Popup Window (0ms Delay) */}
      {popupPage && (
        <PagePopupModal
          page={popupPage}
          onClose={() => {
            setPopupPage(null);
            setInitialRoomTarget(null);
            setSocialChatTarget(null);
          }}
          currentUser={popupPage === 'gaming-club' ? effectiveGamingUser : currentUser}
          initialRoomTarget={initialRoomTarget}
          socialChatTarget={socialChatTarget}
          onOpenLogin={(mode) => {
            setPopupPage(null);
            handleOpenLogin(mode);
          }}
          onOpenRegister={() => {
            setPopupPage(null);
            handleOpenGamingJoin('IOIS Gaming');
          }}
          onOpenPublicProfile={handleOpenPublicProfile}
          onOpenDashboard={() => {
            setPopupPage(null);
            handleOpenDashboard();
          }}
          sponsorReferralId={sponsorReferralId}
          onUserUpdated={(updated) => {
            setCurrentUser(updated);
            persistCurrentUser(updated);
          }}
        />
      )}

      {/* Universal 3D Notification Modal */}
      {isAppNotificationModalOpen && (
        <NotificationModal
          isOpen={isAppNotificationModalOpen}
          onClose={() => setIsAppNotificationModalOpen(false)}
          role={currentUser ? 'user' : 'admin'}
          userId={currentUser?.userId}
          userName={currentUser?.fullName}
          onOpenChat={() => {
            setIsAppNotificationModalOpen(false);
            if (currentUser) {
              setDashboardInitialTab('chat');
              handleOpenDashboard();
            } else {
              navigateTo('admin');
            }
          }}
          onOpenSocialChat={() => {
            setIsAppNotificationModalOpen(false);
            if (currentUser) {
              handleOpenSocialChatHub({ subTab: 'friends' });
            } else {
              handleOpenLogin('login');
            }
          }}
        />
      )}

      {/* Mandatory First-Login Password Update Modal */}
      {currentUser && currentUser.mustChangePassword && !isAdminLoggedIn() && (
        <ForcePasswordUpdateModal
          user={currentUser}
          onUpdated={(updatedUser) => {
            setCurrentUser(updatedUser);
            persistCurrentUser(updatedUser);
            setDashboardInitialTab('profile');
            setIsDashboardModalOpen(true);
          }}
          onSwitchAccount={handleLogout}
        />
      )}

      {/* Multi-Device Security Logout Warning Modal */}
      {securityAlertState.isOpen && (
        <SessionSecurityAlertModal
          isOpen={securityAlertState.isOpen}
          newDevice={securityAlertState.newDevice}
          newLoginAt={securityAlertState.newLoginAt}
          onClose={() => setSecurityAlertState({ isOpen: false })}
          onChangePassword={() => {
            setSecurityAlertState({ isOpen: false });
            handleOpenLogin('forgot_password');
          }}
        />
      )}

      {/* Member Public Profile Modal */}
      {isPublicProfileOpen && (
        <PublicProfileModal
          isOpen={isPublicProfileOpen}
          targetUserOrHandle={publicProfileTarget}
          currentUser={currentUser}
          onClose={() => {
            setIsPublicProfileOpen(false);
            setPublicProfileTarget(null);
          }}
          onStartChat={(targetUser) => {
            setIsPublicProfileOpen(false);
            if (currentUser) {
              handleOpenSocialChatHub({ targetUserId: targetUser.userId, subTab: 'chats' });
            } else {
              handleOpenLogin('login');
            }
          }}
          onOpenGamingClub={() => {
            setIsPublicProfileOpen(false);
            navigateTo('gaming-club');
          }}
          onUserUpdated={(updated) => setCurrentUser(updated)}
        />
      )}

      {/* IOIS GAMING INDIA: Once-Per-Day Live Weekly Rewards Modal + Canvas Confetti */}
      <ConfettiBurst
        active={weeklyClaimConfetti}
        durationMs={2600}
        onComplete={() => setWeeklyClaimConfetti(false)}
      />
      {isWeeklyRewardsOpen && (
        <WeeklyRewardsModal
          isOpen={isWeeklyRewardsOpen}
          onClose={() => setIsWeeklyRewardsOpen(false)}
          currentUser={currentUser}
          initialStatus={weeklyRewardsStatus}
          onOpenGamingJoin={() => {
            setIsWeeklyRewardsOpen(false);
            handleOpenGamingJoin('Weekly Rewards');
          }}
          onClaimed={(payload) => {
            const todayStr = payload.today || getTodayISTClientStr();
            if (currentUser?.userId) {
              try {
                localStorage.setItem(`iois_weekly_claimed_${currentUser.userId.toUpperCase()}_${todayStr}`, '1');
              } catch {}
            }
            setWeeklyClaimConfetti(true);
            setHasUnclaimedWeekly(false);
            setWeeklyRewardsStatus((prev) => ({
              today: todayStr,
              claimedToday: true,
              canClaimToday: false,
              shouldAutoPopupToday: false,
              lockedUntilNextDay: true,
              nextResetAt: payload.nextResetAt || prev?.nextResetAt,
              activeDay: payload.claimedDay,
              coins: payload.coins,
              weeklyStreakDay: payload.weeklyStreakDay,
              lastWeeklyClaimDate: payload.lastWeeklyClaimDate,
              lastMysteryCoins: prev?.lastMysteryCoins,
              rewards: prev?.rewards || [],
            }));
            if (currentUser) {
              const updated: UserProfile = {
                ...currentUser,
                gamerStats: {
                  ...(currentUser.gamerStats || {}),
                  coins: payload.coins,
                  xp: payload.xp,
                  streakDays: payload.streakDays,
                  weeklyStreakDay: payload.weeklyStreakDay,
                  lastWeeklyClaimDate: payload.lastWeeklyClaimDate,
                },
              };
              setCurrentUser(updated);
              persistCurrentUser(updated);
            }
            setPopupPage(null);
            setCurrentPage('home');
          }}
        />
      )}

      {/* IOIS GAMING INDIA: Gaming-Only Registration / Login Popup (₹0 Free) */}
      {gamingJoinState.isOpen && (
        <GamingJoinPopupModal
          isOpen={gamingJoinState.isOpen}
          onClose={() =>
            setGamingJoinState((prev) => ({
              ...prev,
              isOpen: false,
            }))
          }
          initialTab={gamingJoinState.initialTab}
          sponsorId={sponsorReferralId}
          targetLabel={gamingJoinState.targetLabel}
          pendingTarget={gamingJoinState.pendingTarget}
          onSuccess={(user, pendingTarget) => {
            setCurrentUser(user);
            persistCurrentUser(user);
            applyHydratedUserVisuals(user);
            setGamingJoinState({
              isOpen: false,
              initialTab: 'register',
              targetLabel: null,
              pendingTarget: null,
            });
            if (!user.onboardingDone && user.accountType === 'free_gamer') {
              pendingOnboardingTargetRef.current = pendingTarget || null;
              setIsGamerOnboardingOpen(true);
            } else if (pendingTarget) {
              executePendingGamingTarget(pendingTarget);
            } else {
              setPublicProfileTarget(user);
            }
          }}
        />
      )}

      {/* IOIS GAMING INDIA: 2-Step Birthday & Profile Onboarding Flow */}
      {currentUser && isGamerOnboardingOpen && (
        <GamerOnboardingModal
          isOpen={isGamerOnboardingOpen}
          currentUser={currentUser}
          playerStats={currentUser.gamerStats}
          onClose={() => {
            setIsGamerOnboardingOpen(false);
            const target = pendingOnboardingTargetRef.current;
            pendingOnboardingTargetRef.current = null;
            if (target) executePendingGamingTarget(target);
          }}
          onCompleted={(updatedUser, updatedProgress) => {
            const mergedUser: UserProfile = {
              ...updatedUser,
              onboardingDone: true,
              gamerStats: {
                ...(updatedUser.gamerStats || {}),
                ...(updatedProgress || {}),
              },
            };
            setCurrentUser(mergedUser);
            persistCurrentUser(mergedUser);
            setIsGamerOnboardingOpen(false);
            const target = pendingOnboardingTargetRef.current;
            pendingOnboardingTargetRef.current = null;
            if (target) executePendingGamingTarget(target);
            else setPublicProfileTarget(mergedUser);
          }}
        />
      )}
      </Suspense>

      {/* 24. Facebook/WhatsApp-Style Real-Time Floating Social & Friend Request Live Popup */}
      {currentUser && liveSocialAlert && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[400px] z-[1200] animate-fadeIn">
          <div className="rounded-2xl bg-slate-950/95 border-2 border-emerald-400/70 shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl p-3.5 text-white space-y-2.5">
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                <img
                  src={liveSocialAlert.fromPhotoUrl || DEFAULT_AVATAR_SVG}
                  alt={liveSocialAlert.fromName}
                  className="w-11 h-11 rounded-full object-cover border-2 border-emerald-400 bg-slate-800"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-slate-950" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                    {liveSocialAlert.kind === 'friend_request' ? (
                      <>
                        <UserPlus className="w-3 h-3" />
                        <span>LIVE FRIEND REQUEST</span>
                      </>
                    ) : liveSocialAlert.kind === 'friend_accepted' ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>FRIEND AGREED</span>
                      </>
                    ) : (
                      <>
                        <MessageCircle className="w-3 h-3" />
                        <span>LIVE MESSAGE</span>
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLiveSocialAlert(null)}
                    className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                    aria-label="बंद करें"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs font-black text-white leading-snug break-words">
                  {liveSocialAlert.fromName}
                  {liveSocialAlert.fromUsername && (
                    <span className="text-sky-300 font-bold ml-1.5">@{liveSocialAlert.fromUsername}</span>
                  )}
                </p>
                <p className="text-[11px] text-slate-200 leading-snug break-words mt-0.5">{liveSocialAlert.text}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {liveSocialAlert.kind === 'friend_request' && (
                <>
                  <button
                    type="button"
                    disabled={liveSocialActionBusy}
                    onClick={async () => {
                      if (!currentUser) return;
                      setLiveSocialActionBusy(true);
                      try {
                        await handleFriendActionAsync('accept', currentUser, liveSocialAlert.fromUserId);
                        soundFx.win();
                        setLiveSocialAlert({
                          id: `accepted-${Date.now()}`,
                          kind: 'friend_accepted',
                          fromUserId: liveSocialAlert.fromUserId,
                          fromName: liveSocialAlert.fromName,
                          fromUsername: liveSocialAlert.fromUsername,
                          fromPhotoUrl: liveSocialAlert.fromPhotoUrl,
                          text: 'अब आपके लाइव फ्रेंड बन चुके हैं! अभी चैट या वॉइस रूम में जुड़ें।',
                        });
                      } finally {
                        setLiveSocialActionBusy(false);
                      }
                    }}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1 shadow cursor-pointer disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>स्वीकार करें (Agree)</span>
                  </button>
                  <button
                    type="button"
                    disabled={liveSocialActionBusy}
                    onClick={async () => {
                      if (!currentUser) return;
                      setLiveSocialActionBusy(true);
                      try {
                        await handleFriendActionAsync('reject', currentUser, liveSocialAlert.fromUserId);
                        setLiveSocialAlert(null);
                      } finally {
                        setLiveSocialActionBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-black text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Ignore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const uid = liveSocialAlert.fromUserId;
                      setLiveSocialAlert(null);
                      handleOpenPublicProfile(uid);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-black text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>प्रोफाइल</span>
                  </button>
                </>
              )}

              {(liveSocialAlert.kind === 'friend_accepted' || liveSocialAlert.kind === 'message') && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = liveSocialAlert.fromUserId;
                      const threadId = liveSocialAlert.threadId;
                      setLiveSocialAlert(null);
                      handleOpenSocialChatHub({
                        targetUserId: targetId,
                        threadId,
                        subTab: 'chats',
                      });
                    }}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1.5 shadow cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{liveSocialAlert.kind === 'message' ? '↩️ तुरंत रिप्लाई करें' : '💬 अभी लाइव चैट करें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const uid = liveSocialAlert.fromUserId;
                      setLiveSocialAlert(null);
                      handleOpenPublicProfile(uid);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-black text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>प्रोफाइल</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* 25. Global Celebratory Coin & XP Particle Engine + Reward Ticker Banner */}
      <RewardParticleCelebration />
      <LiveSocialToastHost />
      <GiftEffectOverlay />
    </div>
  );
}
