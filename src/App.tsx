import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { HomePageDashboard } from './components/HomePageDashboard';
import { Footer } from './components/Footer';
import { 
  ThemeMode, 
  ThemePreset, 
  TextScalingMode,
  getSavedThemeMode, 
  getSavedThemePreset, 
  applyThemeToDocument,
  getSavedTextScaling,
  applyTextScalingToDocument,
  hydrateThemeFromUser
} from './services/themeService';
import { hydrateScreenBackgroundsFromUser } from './services/backgroundService';
import { ScreenBackgroundEngine } from './components/ScreenBackgroundEngine';

import { calculateLiveVedicPanchang } from './services/festivalPanchangService';
import { LockedFooterDock } from './components/LockedFooterDock';
import { AdminHomePhotoPopup } from './components/AdminHomePhotoPopup';
import { AuthModal } from './components/AuthModal';
import { RegistrationModal } from './components/RegistrationModal';
import { GuestPortalPopupModal } from './components/GuestPortalPopupModal';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { updateUserProfileAsync } from './services/userService';

// Lazy-Loaded Route Pages & Heavy Modals with Retry & Stale-Chunk Recovery
const ThemeSelectorModal = lazyWithRetry(() => import('./components/ThemeSelector').then((m) => ({ default: m.ThemeSelectorModal })));
const PageHeader = lazyWithRetry(() => import('./components/PageHeader').then((m) => ({ default: m.PageHeader })));
const LiveClockPanchang = lazyWithRetry(() => import('./components/LiveClockPanchang').then((m) => ({ default: m.LiveClockPanchang })));
const QuickPageShortcuts = lazyWithRetry(() => import('./components/QuickPageShortcuts').then((m) => ({ default: m.QuickPageShortcuts })));
const PlansGrid = lazyWithRetry(() => import('./components/PlansGrid').then((m) => ({ default: m.PlansGrid })));
const RtpsJaminServicesPage = lazyWithRetry(() => import('./components/RtpsJaminServicesPage').then((m) => ({ default: m.RtpsJaminServicesPage })));
const WeatherPage = lazyWithRetry(() => import('./components/WeatherPage').then((m) => ({ default: m.WeatherPage })));
const LiveNewsPage = lazyWithRetry(() => import('./components/LiveNewsPage').then((m) => ({ default: m.LiveNewsPage })));
const EntertainmentChatPage = lazyWithRetry(() => import('./components/EntertainmentChatPage').then((m) => ({ default: m.EntertainmentChatPage })));
const PanchangRashifalPage = lazyWithRetry(() => import('./components/PanchangRashifalPage').then((m) => ({ default: m.PanchangRashifalPage })));
const MandiMarketPage = lazyWithRetry(() => import('./components/MandiMarketPage').then((m) => ({ default: m.MandiMarketPage })));
const GovtSchemesPage = lazyWithRetry(() => import('./components/GovtSchemesPage').then((m) => ({ default: m.GovtSchemesPage })));
const JobAlertsPage = lazyWithRetry(() => import('./components/JobAlertsPage').then((m) => ({ default: m.JobAlertsPage })));
const PayoutCalculator = lazyWithRetry(() => import('./components/PayoutCalculator').then((m) => ({ default: m.PayoutCalculator })));
const ParentsPortal = lazyWithRetry(() => import('./components/ParentsPortal').then((m) => ({ default: m.ParentsPortal })));
const StudentStudyPage = lazyWithRetry(() => import('./components/StudentStudyPage').then((m) => ({ default: m.StudentStudyPage })));
const IDCardGenerator = lazyWithRetry(() => import('./components/IDCardGenerator').then((m) => ({ default: m.IDCardGenerator })));
const RegistrationPortal = lazyWithRetry(() => import('./components/RegistrationPortal').then((m) => ({ default: m.RegistrationPortal })));
const UserDashboard = lazyWithRetry(() => import('./components/UserDashboard').then((m) => ({ default: m.UserDashboard })));
const AdminPanel = lazyWithRetry(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const AssessmentPortal = lazyWithRetry(() => import('./components/AssessmentPortal').then((m) => ({ default: m.AssessmentPortal })));
const LegalPolicyPages = lazyWithRetry(() => import('./components/LegalPolicyPages').then((m) => ({ default: m.LegalPolicyPages })));
const ContactFaq = lazyWithRetry(() => import('./components/ContactFaq').then((m) => ({ default: m.ContactFaq })));
const PagePopupModal = lazyWithRetry(() => import('./components/PagePopupModal').then((m) => ({ default: m.PagePopupModal })));

const AIChatBot = lazyWithRetry(() => import('./components/AIChatBot').then((m) => ({ default: m.AIChatBot })));
const DashboardModal = lazyWithRetry(() => import('./components/DashboardModal').then((m) => ({ default: m.DashboardModal })));
const IdCardModal = lazyWithRetry(() => import('./components/IdCardModal').then((m) => ({ default: m.IdCardModal })));
const SponsorCardModal = lazyWithRetry(() => import('./components/SponsorCardModal').then((m) => ({ default: m.SponsorCardModal })));
const IoisServicesDrawerModal = lazyWithRetry(() => import('./components/IoisServicesDrawerModal').then((m) => ({ default: m.IoisServicesDrawerModal })));
const ReferralPromotionModal = lazyWithRetry(() => import('./components/ReferralPromotionModal').then((m) => ({ default: m.ReferralPromotionModal })));
const NotificationModal = lazyWithRetry(() => import('./components/NotificationModal').then((m) => ({ default: m.NotificationModal })));
const DailyFestivalWelcomeModal = lazyWithRetry(() => import('./components/DailyFestivalWelcomeModal').then((m) => ({ default: m.DailyFestivalWelcomeModal })));
const DailyRashifalModal = lazyWithRetry(() => import('./components/DailyRashifalModal').then((m) => ({ default: m.DailyRashifalModal })));
const PhotoCompressorModal = lazyWithRetry(() => import('./components/PhotoCompressorModal').then((m) => ({ default: m.PhotoCompressorModal })));
const ForcePasswordUpdateModal = lazyWithRetry(() => import('./components/ForcePasswordUpdateModal').then((m) => ({ default: m.ForcePasswordUpdateModal })));
const SessionSecurityAlertModal = lazyWithRetry(() => import('./components/SessionSecurityAlertModal').then((m) => ({ default: m.SessionSecurityAlertModal })));
const SponsorAddMemberModal = lazyWithRetry(() => import('./components/SponsorAddMemberModal').then((m) => ({ default: m.SponsorAddMemberModal })));
const PublicProfileModal = lazyWithRetry(() => import('./components/PublicProfileModal').then((m) => ({ default: m.PublicProfileModal })));
const IoisChatHelpHub = lazyWithRetry(() => import('./components/IoisChatHelpHub').then((m) => ({ default: m.IoisChatHelpHub })));
const GoogleMapsExplorer = lazyWithRetry(() => import('./components/GoogleMapsExplorer').then((m) => ({ default: m.GoogleMapsExplorer })));
const GamingPartyHub = lazyWithRetry(() => import('./components/GamingPartyHub').then((m) => ({ default: m.GamingPartyHub })));
const ScreenBackgroundStudioModal = lazyWithRetry(() => import('./components/ScreenBackgroundStudioModal').then((m) => ({ default: m.ScreenBackgroundStudioModal })));
const WeeklyRewardsModal = lazyWithRetry(() => import('./components/play/WeeklyRewardsModal').then((m) => ({ default: m.WeeklyRewardsModal })));
const GamingJoinPopupModal = lazyWithRetry(() => import('./components/GamingJoinPopupModal').then((m) => ({ default: m.GamingJoinPopupModal })));
import { ConfettiBurst } from './components/play/ConfettiBurst';
import { getAdminUnreadCount, getUserUnreadCount, markChatMessagesAsRead } from './services/notificationService';
import { fetchSocialBootstrapAsync, getSocialUnreadCache, handleFriendActionAsync } from './services/socialChatService';
import {
  connectRealtimeSocial,
  disconnectRealtimeSocial,
  RealtimeFriendRequestPayload,
  RealtimeSocialMessagePayload,
} from './services/realtimeSocialService';
import { soundFx } from './utils/soundFx';
import { DEFAULT_AVATAR_SVG } from './utils/defaultAvatar';
import { getProfileFrameById } from './data/profileFramesData';
import { Plan, UserProfile, PageType } from './types';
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
  getSponsorUserAsync,
  validateSponsorIdAsync,
  extractReferralFromUrl,
  subscribeToSessionValidity,
  isAdminLoggedIn,
  OFFICIAL_ROOT_SPONSOR_ID,
  OFFICIAL_ROOT_SPONSOR_USER
} from './services/userService';
import { Sparkles, ArrowLeft, Home, Crown, FileText, GraduationCap, CreditCard, LayoutDashboard, UserPlus, Share2, MessageSquare, Eye, Check, X, MessageCircle } from 'lucide-react';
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
  const [selectedPlanForRegister, setSelectedPlanForRegister] = useState<number>(1);
  const [popupPage, setPopupPage] = useState<PageType | null>(() => (extractRoomTargetFromUrl() ? 'gaming-club' : null));
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatInitialQuery, setChatInitialQuery] = useState<string>('');

  // Theme Customization & Light/Dark Mode State (Hydrated from UserProfile for cross-device consistency)
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedThemeMode());
  const [themePreset, setThemePreset] = useState<ThemePreset>(() => getSavedThemePreset());
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);
  const [isBackgroundStudioOpen, setIsBackgroundStudioOpen] = useState<boolean>(false);

  useEffect(() => {
    applyThemeToDocument(themeMode, themePreset);
    applyTextScalingToDocument(getSavedTextScaling());
  }, [themeMode, themePreset]);

  // Google Maps Platform Case A: Top-level Demo-Key Quota Exceeded Listener
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);
  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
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

  // Dedicated Dialog Box Popups (Registration, Dashboard, ID Card, Services, Referral Promotion, Sponsor Onboarding, Public Profile, Security Alert)
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState<boolean>(false);
  const [isDashboardModalOpen, setIsDashboardModalOpen] = useState<boolean>(false);
  const [dashboardInitialTab, setDashboardInitialTab] = useState<'referral' | 'idcard' | 'chat' | 'iois_chat' | 'posters' | 'marketing' | 'profile' | 'support'>('referral');
  const [isIdCardModalOpen, setIsIdCardModalOpen] = useState<boolean>(false);
  const [isServicesModalOpen, setIsServicesModalOpen] = useState<boolean>(false);
  const [isReferralModalOpen, setIsReferralModalOpen] = useState<boolean>(false);
  const [isSponsorAddMemberOpen, setIsSponsorAddMemberOpen] = useState<boolean>(false);
  const [sponsorAddInitialPlanId, setSponsorAddInitialPlanId] = useState<number>(1);
  const [publicProfileTarget, setPublicProfileTarget] = useState<UserProfile | string | null>(null);
  const [isPublicProfileOpen, setIsPublicProfileOpen] = useState<boolean>(false);
  const [securityAlertState, setSecurityAlertState] = useState<{ isOpen: boolean; newDevice?: string; newLoginAt?: string }>({ isOpen: false });

  // Daily Vedic Panchang & Festival / Rashifal Popups (auto-refreshed if IST date changes)
  const [dailyPanchang, setDailyPanchang] = useState(() => calculateLiveVedicPanchang());
  const [isFestivalWelcomeOpen, setIsFestivalWelcomeOpen] = useState<boolean>(false);
  const [isDailyRashifalOpen, setIsDailyRashifalOpen] = useState<boolean>(false);
  const [isPhotoCompressorOpen, setIsPhotoCompressorOpen] = useState<boolean>(false);
  const [isGuestWelcomeOpen, setIsGuestWelcomeOpen] = useState<boolean>(false);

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
        const alreadyClaimedLocally = Boolean(
          currentUser.gamerStats?.lastWeeklyClaimDate &&
            currentUser.gamerStats.lastWeeklyClaimDate === todayStr
        );
        const claimedToday = Boolean(data.claimedToday) || alreadyClaimedLocally;
        const statusObj: WeeklyRewardsStatus = {
          today: todayStr,
          claimedToday,
          canClaimToday: !claimedToday,
          shouldAutoPopupToday: !claimedToday && Boolean(data.shouldAutoPopupToday),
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

  useEffect(() => {
    if (isFestivalWelcomeOpen) {
      setDailyPanchang(calculateLiveVedicPanchang(new Date()));
    }
  }, [isFestivalWelcomeOpen]);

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
        setIsSponsorAddMemberOpen(false);
        setPopupPage(null);
        setIsIdCardModalOpen(false);
        setIsReferralModalOpen(false);
        setSecurityAlertState({ isOpen: true, newDevice, newLoginAt });
      },
      currentUser.lastLoginAt
    );
    return () => unsubscribe();
  }, [currentUser?.userId, currentUser?.lastLoginAt]);

  // Sponsor Referral Visitor State & Modal
  const [sponsorReferralId, setSponsorReferralId] = useState<string>(() => {
    try {
      const { ref } = extractReferralFromUrl();
      if (ref) {
        const local = findUserById(ref);
        return local?.userId || ref.replace(/^@/, '').toUpperCase();
      }
      return sessionStorage.getItem('iois_pending_sponsor_id') || '';
    } catch {
      return '';
    }
  });
  const [sponsorUser, setSponsorUser] = useState<UserProfile | null>(null);
  const [isSponsorModalOpen, setIsSponsorModalOpen] = useState<boolean>(false);
  const [isResolvingUrlReferral, setIsResolvingUrlReferral] = useState<boolean>(() => {
    try {
      return Boolean(extractReferralFromUrl().ref);
    } catch {
      return false;
    }
  });

  const dismissGuestWelcomePopup = () => {
    setIsGuestWelcomeOpen(false);
    try {
      sessionStorage.setItem('iois_guest_welcome_popup_seen_v1', '1');
    } catch {}
  };

  // Detect ?u= / ?profile= OR ?s= / ?ref= / ?sponsor= / ?sponsorId= (search + hash) on mount
  useEffect(() => {
    let isMounted = true;
    const checkUrlParams = async () => {
      try {
        const { ref, isRegisterRoute, profileHandle } = extractReferralFromUrl();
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

        if (!ref) {
          if (isRegisterRoute && !getCurrentUser() && isMounted) {
            setIsRegisterModalOpen(true);
          }
          return;
        }

        // Strict async lookup against Root Sponsor, local database, backend profile, and cloud Firestore
        const realSponsor = await getSponsorUserAsync(ref);
        if (!isMounted) return;

        if (realSponsor) {
          // Authentic registered sponsor found (works for both IOIS Unique ID and @username)
          setSponsorReferralId(realSponsor.userId);
          setSponsorUser(realSponsor);
          try {
            sessionStorage.setItem('iois_pending_sponsor_id', realSponsor.userId);
          } catch {}

          if (isRegisterRoute && !getCurrentUser()) {
            setIsRegisterModalOpen(true);
          } else if (!getCurrentUser() && !roomParam && !profileHandle) {
            let alreadySeen = false;
            try {
              alreadySeen = sessionStorage.getItem(`iois_sponsor_card_seen_${realSponsor.userId}`) === '1';
            } catch {}
            if (!alreadySeen) {
              setIsSponsorModalOpen(true);
            }
          }
        } else {
          // Strictly reject random/fake IDs: default to official root sponsor without fake cards
          setSponsorReferralId(OFFICIAL_ROOT_SPONSOR_ID);
          setSponsorUser(OFFICIAL_ROOT_SPONSOR_USER);
          try {
            sessionStorage.removeItem('iois_pending_sponsor_id');
          } catch {}
          if (isRegisterRoute && !getCurrentUser()) {
            setIsRegisterModalOpen(true);
          }
        }
      } catch {
        // ignore
      } finally {
        if (isMounted) setIsResolvingUrlReferral(false);
      }
    };

    checkUrlParams();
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

  const handleOpenSponsorAddMember = (planId?: number) => {
    if (!currentUser) {
      handleOpenRegister(planId);
      return;
    }
    setSponsorAddInitialPlanId(planId ?? 1);
    setIsSponsorAddMemberOpen(true);
  };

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
        handleOpenSponsorAddMember(1);
      } else {
        handleOpenRegister();
      }
    } else if (page === 'dashboard') {
      setDashboardInitialTab('referral');
      handleOpenDashboard();
    } else if (page === 'idcard') {
      handleOpenIdCard();
    } else if (page === 'chat-help') {
      handleOpenSocialChatHub();
    } else {
      // Instantly open page in modal popup window over current view (0ms delay)
      setPopupPage(page);
    }
  };

  const handleOpenChatWithQuery = (query: string) => {
    setChatInitialQuery(query);
    setIsChatOpen(true);
  };

  const handleOpenLogin = (
    mode: 'login' | 'forgot_user_id' | 'forgot_password' = 'login',
    prefill?: { identifier?: string; mobile?: string; userId?: string }
  ) => {
    if (currentUser && mode === 'login') {
      setDashboardInitialTab('referral');
      setIsDashboardModalOpen(true);
      return;
    }
    setAuthModalInitialMode(mode);
    setAuthModalPrefill(prefill || {});
    setIsAuthModalOpen(true);
  };

  const handleOpenRegister = (planId?: number) => {
    if (currentUser) {
      handleOpenSponsorAddMember(planId ?? 1);
      return;
    }
    if (planId !== undefined && planId !== null) setSelectedPlanForRegister(planId);
    setIsRegisterModalOpen(true);
  };

  const handleOpenRegisterWithSponsor = (sponsorId: string) => {
    if (currentUser) {
      handleOpenSponsorAddMember(1);
      return;
    }
    const cleanSp = (sponsorId || OFFICIAL_ROOT_SPONSOR_ID).trim().toUpperCase();
    setSponsorReferralId(cleanSp);
    try {
      sessionStorage.setItem('iois_pending_sponsor_id', cleanSp);
    } catch {}
    setSelectedPlanForRegister(1);
    setIsRegisterModalOpen(true);
  };

  const handleOpenDashboard = () => {
    if (!currentUser) {
      handleOpenLogin('login');
      return;
    }
    setIsDashboardModalOpen(true);
  };

  const handleOpenIdCard = () => {
    setIsIdCardModalOpen(true);
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
    hydrateScreenBackgroundsFromUser(null);
    setIsDashboardModalOpen(false);
    setIsSponsorAddMemberOpen(false);
    setIsBackgroundStudioOpen(false);
    navigateTo('home');
  };

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    applyHydratedUserVisuals(user);
    setIsAuthModalOpen(false);
    setIsGuestWelcomeOpen(false);
    // Block dashboard pop-up when account still requires first-login mandatory password change
    if (user.mustChangePassword) {
      setIsDashboardModalOpen(false);
      return;
    }
    setCurrentPage('home');
  };

  const handleRegisterSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    applyHydratedUserVisuals(user);
    setIsRegisterModalOpen(false);
    setIsGuestWelcomeOpen(false);
    setDashboardInitialTab('referral');
    setIsDashboardModalOpen(true);
  };

  const handleSelectPlanForRegister = (planId: number) => {
    if (currentUser) {
      handleOpenSponsorAddMember(planId);
      return;
    }
    setSelectedPlanForRegister(planId);
    setIsRegisterModalOpen(true);
  };

  const handleOpenGamingJoin = (
    targetLabel?: string,
    pendingTarget?: string,
    initialTab: 'register' | 'login' = 'register'
  ) => {
    setIsGuestWelcomeOpen(false);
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
      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* 1. Header & Navigation + Live News Ticker (Shown on sub-pages; Home renders its own crisp Locked Header) */}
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
            onOpenChat={() => {
              setChatInitialQuery('');
              setIsChatOpen(true);
            }}
            onOpenServices={() => setIsServicesModalOpen(true)}
            onOpenLogin={() => handleOpenLogin('login')}
            onOpenRegister={() => handleOpenRegister()}
            onOpenSponsorAddMember={handleOpenSponsorAddMember}
            onOpenSocialChatHub={handleOpenSocialChatHub}
            onOpenDashboard={handleOpenDashboard}
            onOpenIdCard={handleOpenIdCard}
            onOpenAdminLogin={() => navigateTo('admin')}
            onOpenNotifications={() => setIsAppNotificationModalOpen(true)}
            unreadCount={appUnreadCount}
            onLogout={handleLogout}
            currentMode={themeMode}
            onToggleMode={handleToggleMode}
            onOpenThemeModal={() => setIsThemeModalOpen(true)}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
            onOpenReferralModal={() => setIsReferralModalOpen(true)}
            onOpenPopupPage={(page) => setPopupPage(page)}
            onOpenFestivalModal={() => setIsFestivalWelcomeOpen(true)}
            onOpenRashifalModal={() => setIsDailyRashifalOpen(true)}
            onOpenPhotoCompressor={() => setIsPhotoCompressorOpen(true)}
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
      {/* 2.5 Active Verified Sponsor Invitation Bar (Sub-pages; Home renders compact strip inside scrollable body) */}
      {currentPage !== 'home' && sponsorUser && sponsorReferralId && !currentUser && (
        <div className="bg-gradient-to-r from-amber-950 via-slate-950 to-amber-950 border-y border-amber-500/40 py-2.5 px-3 text-xs text-white shadow-lg relative z-30 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <span className="bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                🤝 सत्यापित स्पॉन्सर आमंत्रण
              </span>
              <span className="text-slate-300">
                आमंत्रितकर्ता: <strong className="text-white font-bold">{sponsorUser.fullName}</strong>
              </span>
              <span className="font-mono text-amber-300 bg-slate-900 px-2 py-0.5 rounded-md border border-amber-500/40 font-bold tracking-wider">
                Sponsor ID: {sponsorReferralId}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-center">
              <button
                type="button"
                onClick={() => handleOpenRegisterWithSponsor(sponsorReferralId)}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 text-slate-950 font-black text-[11px] uppercase transition cursor-pointer shadow-md active:scale-95 flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>इस स्पॉन्सर से रजिस्टर करें →</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSponsorModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/50 text-amber-300 font-bold text-[11px] transition cursor-pointer flex items-center gap-1"
              >
                <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                <span>मास्क्ड ID कार्ड देखें</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Main Dynamic Content Area */}
      <main
        className={`w-full mx-auto flex-1 ${
          currentPage === 'home'
            ? 'max-w-7xl min-h-0 px-1 sm:px-4 py-1 sm:py-2 flex flex-col overflow-hidden'
            : 'max-w-7xl px-2 sm:px-4 md:px-6 py-4 sm:py-8 space-y-6 sm:space-y-10'
        }`}
      >
        <Suspense fallback={<PageFallbackLoader />}>
        
        {/* ================= PAGE 1: HOME PAGE (3 Role Screens fitting 1 Screen cleanly) ================= */}
        {currentPage === 'home' && (
          <HomePageDashboard
            currentUser={currentUser}
            sponsorId={sponsorReferralId}
            sponsorUser={sponsorUser}
            onNavigate={navigateTo}
            onOpenLogin={() => handleOpenLogin('login')}
            onOpenRegister={(planId, spId) => {
              if (spId) {
                setSponsorReferralId(spId.trim().toUpperCase());
              }
              handleOpenRegister(planId);
            }}
            onOpenSponsorAddMember={handleOpenSponsorAddMember}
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
            onOpenIdCard={handleOpenIdCard}
            onOpenSponsorCard={() => setIsSponsorModalOpen(true)}
            onSetSponsorId={async (newSponsorId) => {
              const resolved = await getSponsorUserAsync(newSponsorId);
              if (resolved) {
                setSponsorReferralId(resolved.userId);
                setSponsorUser(resolved);
                try {
                  sessionStorage.setItem('iois_pending_sponsor_id', resolved.userId);
                } catch {}
              }
            }}
            onClearSponsorId={() => {
              setSponsorReferralId('');
              setSponsorUser(null);
              try {
                sessionStorage.removeItem('iois_pending_sponsor_id');
              } catch {}
            }}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
            onOpenThemeModal={() => setIsThemeModalOpen(true)}
            onOpenAiChat={() => {
              setChatInitialQuery('');
              setIsChatOpen(true);
            }}
            onSelectPlanForRegister={handleSelectPlanForRegister}
            onOpenFestivalWelcome={() => setIsFestivalWelcomeOpen(true)}
            onOpenPopupPage={(page) => setPopupPage(page)}
            onOpenFestivalModal={() => setIsFestivalWelcomeOpen(true)}
            onOpenRashifalModal={() => setIsDailyRashifalOpen(true)}
            onOpenPhotoCompressor={() => setIsPhotoCompressorOpen(true)}
            onOpenGamingJoin={handleOpenGamingJoin}
            onOpenVoiceRoom={handleOpenVoiceRoom}
            onOpenGameRooms={() => executePendingGamingTarget('rooms')}
            onOpenRanking={() => executePendingGamingTarget('modal:ranking')}
            onOpenWeeklyRewards={handleOpenWeeklyRewardsSafe}
            onOpenTasksHub={handleOpenTasksHub}
            hasUnclaimedWeekly={!hasClaimedWeeklyToday && hasUnclaimedWeekly}
            onLaunchGame={handleLaunchGame}
            currentMode={themeMode}
            onToggleMode={handleToggleMode}
            unreadCount={appUnreadCount}
            onOpenNotifications={() => setIsAppNotificationModalOpen(true)}
            onOpenServicesModal={() => setIsServicesModalOpen(true)}
            suppressHomePopup={
              isSponsorModalOpen ||
              isResolvingUrlReferral ||
              isDashboardModalOpen ||
              popupPage !== null ||
              isAuthModalOpen ||
              isRegisterModalOpen ||
              isSponsorAddMemberOpen ||
              isPublicProfileOpen ||
              isIdCardModalOpen ||
              isServicesModalOpen ||
              isReferralModalOpen ||
              isThemeModalOpen ||
              isBackgroundStudioOpen ||
              isAppNotificationModalOpen ||
              isFestivalWelcomeOpen ||
              isDailyRashifalOpen ||
              isPhotoCompressorOpen ||
              isGuestWelcomeOpen ||
              isWeeklyRewardsOpen ||
              gamingJoinState.isOpen
            }
          />
        )}

        {/* ================= PAGE 2: 7 MASTER PLANS PAGE ================= */}
        {currentPage === 'plans' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="plans"
              onNavigate={navigateTo}
              title="7 मास्टर प्लांस (IOIS 7 Master Plans)"
              subtitle="₹10 से ₹999 तक के सभी आधिकारिक प्लांस, 50% से 70% इंसेंटिव व डिजिटल संसाधन"
            />
            <PlansGrid
              currentUser={currentUser}
              onAskAI={handleOpenChatWithQuery}
              onSelectPlanForRegister={handleSelectPlanForRegister}
              onOpenSponsorAddMember={handleOpenSponsorAddMember}
            />
          </div>
        )}

        {/* ================= PAGE 3: REGISTRATION PAGE (GUEST ONLY) ================= */}
        {currentPage === 'register' && (
          currentUser ? (
            <div className="space-y-8">
              <PageHeader
                currentPage="dashboard"
                onNavigate={navigateTo}
                title="सदस्य डैशबोर्ड व स्पॉन्सर नेटवर्क"
                subtitle="आप पहले से लॉगिन हैं — नीचे से अपने स्पॉन्सर ID के अंतर्गत नया सदस्य जोड़ें"
              />
              <UserDashboard
                user={currentUser}
                onUserUpdated={(updated) => setCurrentUser(updated)}
                onLogout={handleLogout}
                onScrollToCard={() => handleOpenIdCard()}
                onOpenSponsorAddMember={handleOpenSponsorAddMember}
                onOpenPublicProfile={handleOpenPublicProfile}
                onOpenGamingClub={() => navigateTo('gaming-club')}
              />
            </div>
          ) : (
            <div className="space-y-8">
              <PageHeader
                currentPage="register"
                onNavigate={navigateTo}
                title="नया सदस्य रजिस्ट्रेशन (Member Registration)"
                subtitle="3 आसान चरणों में पंजीकरण पूर्ण करें और तुरंत डिजिटल ID कार्ड प्राप्त करें"
              />
              <RegistrationPortal
                onRegisterSuccess={handleRegisterSuccess}
                onOpenLogin={handleOpenLogin}
                preSelectedPlanId={selectedPlanForRegister}
                initialSponsorId={sponsorReferralId}
              />
            </div>
          )
        )}

        {/* ================= PAGE 4: DIGITAL ID CARD PAGE ================= */}
        {currentPage === 'idcard' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="idcard"
              onNavigate={navigateTo}
              title="वेरिफाइड डिजिटल ID कार्ड जनरेटर (Digital ID Card)"
              subtitle="256-Bit एन्क्रिप्टेड स्मार्ट डिजिटल पहचान पत्र, आगे-पीछे का प्रिव्यू व HD PNG डाउनलोड"
            />
            <IDCardGenerator
              currentUser={currentUser}
              onOpenRegister={() => handleOpenRegister()}
            />
          </div>
        )}

        {/* ================= PAGE 5: PAYOUT CALCULATOR PAGE ================= */}
        {currentPage === 'calculator' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="calculator"
              onNavigate={navigateTo}
              title="इंसेंटिव व अर्निंग कैलकुलेटर (Payout Calculator)"
              subtitle="योजना अनुसार 50% से 70% दैनिक, साप्ताहिक व मासिक रेफरल आय का लाइव सिमुलेटर"
            />
            <PayoutCalculator />
          </div>
        )}

        {/* ================= PAGE 6: ASSESSMENT & INTERVIEW TEST PAGE ================= */}
        {currentPage === 'assessment' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="assessment"
              onNavigate={navigateTo}
              title="कैरियर व प्लान असेसमेंट टेस्ट (Interview & Assessment)"
              subtitle="2 मिनट का इंटरएक्टिव टेस्ट जो आपकी रुचि व लक्ष्य के अनुसार सही प्लान सुझाए"
            />
            <AssessmentPortal onAskAI={handleOpenChatWithQuery} />
          </div>
        )}

        {/* ================= PAGE 7: PARENTS PORTAL PAGE ================= */}
        {currentPage === 'parents' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="parents"
              onNavigate={navigateTo}
              title="अभिभावक सुरक्षा व सत्यापन (Parents Portal)"
              subtitle="100% सुरक्षित डिजिटल वातावरण, NCERT पाठ्यक्रम व बाल सुरक्षा नीतियां"
            />
            <ParentsPortal />
          </div>
        )}

        {/* ================= PAGE 7.2: STUDENT STUDY & CAREER PORTAL ================= */}
        {(currentPage === 'study' || currentPage === 'student-study') && (
          <div className="space-y-8">
            <PageHeader
              currentPage={currentPage}
              onNavigate={navigateTo}
              title="विद्यार्थी शिक्षा व करियर हब (Student Study & Career Portal)"
              subtitle="Class 1-12 & BA/BSc/BCom NCERT नोट्स, ADCA कंप्यूटर कोर्स, बोनाफाइड सर्टिफिकेट व संपूर्ण करियर गाइड"
            />
            <StudentStudyPage
              onNavigate={navigateTo}
              onOpenAiChatWithQuery={handleOpenChatWithQuery}
            />
          </div>
        )}

        {/* ================= PAGE 7.5: RTPS & JAMIN SUDHAR & SCHEMES PAGE ================= */}
        {currentPage === 'rtps-services' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="rtps-services"
              onNavigate={navigateTo}
              title="RTPS, जमीन सुधार, आधार-पैन व मुफ्त सरकारी योजनाएं (Citizen Services Guide)"
              subtitle="जाति, आय, निवास, दाखिल खारिज, परिमार्जन, LPC, instant e-PAN, पेंशन व छात्रवृत्ति के आवश्यक दस्तावेज, आवेदन विधि व सत्यापन प्रक्रिया"
            />
            <RtpsJaminServicesPage />
          </div>
        )}

        {/* ================= PAGE 8: LIVE WEATHER PAGE ================= */}
        {currentPage === 'weather' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="weather"
              onNavigate={navigateTo}
              title="लाइव मौसम, वर्षा अलर्ट व 7-दिवसीय पूर्वानुमान (Live Weather)"
              subtitle="सटीक शहरवार तापमान, बादलों की स्थिति, बारिश एनिमेशन व आधिकारिक मौसम अलर्ट"
            />
            <WeatherPage />
          </div>
        )}

        {/* ================= PAGE 9: LIVE NEWS & E-PAPER PAGE ================= */}
        {currentPage === 'news' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="news"
              onNavigate={navigateTo}
              title="लाइव 24x7 टीवी चैनल्स व ई-अखबार डायरेक्टरी (Live News & E-Papers)"
              subtitle="देश-दुनिया की ताजा खबरें, 6 प्रमुख टीवी लाइव स्ट्रीम व डिजिटल समाचार पत्र"
            />
            <LiveNewsPage
              currentUser={currentUser}
              onNavigate={navigateTo}
              onOpenRegister={handleOpenRegister}
              onOpenSponsorAddMember={handleOpenSponsorAddMember}
              onOpenAiChat={() => setIsChatOpen(true)}
            />
          </div>
        )}

        {/* ================= PAGE 9.5: ENTERTAINMENT, CHAT & AI TOOLS HUB ================= */}
        {(currentPage === 'entertainment' || currentPage === 'entertainment-chat') && (
          <div className="space-y-8">
            <PageHeader
              currentPage={currentPage}
              onNavigate={navigateTo}
              title="मनोरंजन, कम्युनिटी लाइव चैट व फ्री AI टूल्स हब (Entertainment & Chat Hub)"
              subtitle="बिना Ads के वीडियो व प्लेलिस्ट प्लेयर, सदस्यों के साथ फोटो/वॉइस/वीडियो चैट और गूगल सर्च व ChatGPT एआई टूल्स"
            />
            <EntertainmentChatPage
              currentUser={currentUser}
              onOpenLogin={() => handleOpenLogin('login')}
              onNavigateToPlans={() => navigateTo('plans')}
              onOpenGamingClub={() => navigateTo('gaming-club')}
            />
          </div>
        )}

        {/* ================= PAGE 10: PANCHANG & RASHIFAL PAGE ================= */}
        {currentPage === 'panchang-rashifal' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="panchang-rashifal"
              onNavigate={navigateTo}
              title="लाइव घड़ी, दैनिक पंचांग व 12 राशि भविष्य (Panchang & Daily Horoscope)"
              subtitle="सटीक भारतीय वैदिक पंचांग, शुभ मुहूर्त, राहु काल व 12 राशियों का लकी कलर व नंबर"
            />
            <PanchangRashifalPage />
          </div>
        )}

        {/* ================= PAGE 11: MANDI & BULLION MARKET PAGE ================= */}
        {currentPage === 'mandi-market' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="mandi-market"
              onNavigate={navigateTo}
              title="लाइव कृषि मंडी भाव, सोना-चांदी व स्मार्ट डील्स (Mandi & Bullion)"
              subtitle="फसलों के दैनिक मंडी भाव, 10 प्रमुख शहरों के 24K/22K गोल्ड रेट व आज क्या सस्ता क्या महंगा"
            />
            <MandiMarketPage />
          </div>
        )}

        {/* ================= PAGE 12: GOVT SCHEMES & WEBSITES PAGE ================= */}
        {currentPage === 'govt-schemes' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="govt-schemes"
              onNavigate={navigateTo}
              title="सरकारी योजनाएं, आवश्यक वेबसाइट्स व नागरिक कानून (Govt Directory)"
              subtitle="आधार, पैन, राशन, भूलेख, PF, आयुष्मान की पूरी जानकारी व इस्तेमाल का आसान तरीका"
            />
            <GovtSchemesPage />
          </div>
        )}

        {/* ================= PAGE 13: LIVE JOBS & CAREERS PAGE ================= */}
        {currentPage === 'jobs' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="jobs"
              onNavigate={navigateTo}
              title="लाइव सरकारी व प्राइवेट नौकरी अलर्ट (Jobs & Careers)"
              subtitle="SSC, रेलवे, बैंक, पुलिस की नई भर्तियां और IOIS में वर्क-फ्रॉम-होम डिजिटल इनकम के अवसर"
            />
            <JobAlertsPage
              currentUser={currentUser}
              onOpenRegister={() => handleOpenRegister()}
              onOpenSponsorAddMember={() => handleOpenSponsorAddMember(1)}
            />
          </div>
        )}

        {/* ================= PAGE 14: LIVE UTILITIES PAGE ================= */}
        {currentPage === 'utilities' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="utilities"
              onNavigate={navigateTo}
              title="लाइव घड़ी, पंचांग व स्मार्ट टीवी डिस्प्ले (Utilities)"
              subtitle="सटीक भारतीय पंचांग, डिजिटल एनालॉग क्लॉक व टीवी डिस्प्ले मोड"
            />
            <LiveClockPanchang />
          </div>
        )}

        {/* ================= PAGE 9: ADMIN APPROVAL PANEL PAGE ================= */}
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

        {/* ================= PAGE 10: USER DASHBOARD PAGE ================= */}
        {currentPage === 'dashboard' && (
          <div className="space-y-8">
            {currentUser && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-black tracking-wider text-amber-400">सुपर फास्ट एक्सेस</span>
                  <h4 className="text-sm font-black text-white">क्विक डैशबोर्ड पॉप-अप विंडो</h4>
                  <p className="text-xs text-slate-300">सीधे पॉप-अप में प्रोफाइल, ID कार्ड व सपोर्ट टिकट तेजी से मैनेज करें।</p>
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
              title="सदस्य प्रोफाइल व डैशबोर्ड (Member Dashboard)"
              subtitle="अपनी प्रोफाइल एडिट करें, वेरिफिकेशन स्टेटस देखें व सपोर्ट टिकट बनाएं"
            />
            {currentUser ? (
              <UserDashboard
                user={currentUser}
                onUserUpdated={(updated) => setCurrentUser(updated)}
                onLogout={handleLogout}
                onScrollToCard={() => handleOpenIdCard()}
                onOpenSponsorAddMember={handleOpenSponsorAddMember}
                onOpenPublicProfile={handleOpenPublicProfile}
                onOpenGamingClub={() => navigateTo('gaming-club')}
              />
            ) : (
              <div className="text-center py-16 bg-slate-900/60 rounded-3xl border border-slate-800 space-y-4">
                <p className="text-slate-300">डैशबोर्ड देखने के लिए कृपया लॉगिन करें या नया खाता रजिस्टर करें।</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => handleOpenLogin('login')}
                    className="px-6 py-2.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs hover:bg-amber-300 transition cursor-pointer"
                  >
                    लॉगिन करें
                  </button>
                  <button
                    onClick={() => handleOpenRegister()}
                    className="px-6 py-2.5 rounded-full bg-slate-800 text-white font-bold text-xs hover:bg-slate-700 transition cursor-pointer"
                  >
                    नया रजिस्ट्रेशन
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= PAGE 10.5: IOIS CHAT & HELP HUB ================= */}
        {currentPage === 'chat-help' && (
          <div className="space-y-6">
            <PageHeader
              currentPage="chat-help"
              onNavigate={navigateTo}
              title="IOIS CHAT & HELP (सोशल नेटवर्किंग व चैट हब)"
              subtitle="@username से प्रोफाइल खोजें, मित्र जोड़ें, फोटो/वीडियो/लिंक शेयर करें और ग्रुप चैट चलाएं"
            />
            <IoisChatHelpHub
              currentUser={currentUser}
              onOpenPublicProfile={handleOpenPublicProfile}
            />
          </div>
        )}

        {/* ================= PAGE 10.6: GOOGLE MAPS HUB LOCATOR ================= */}
        {currentPage === 'maps-explorer' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="maps-explorer"
              onNavigate={navigateTo}
              title="IOIS लोकेशन व केंद्र खोजक (Google Maps Locator)"
              subtitle="भारत में नजदीकी IOIS सहायता केंद्र, CSC हब, जिला शहर व लाइव मार्ग खोजें"
            />
            <GoogleMapsExplorer />
          </div>
        )}

        {/* ================= PAGE 10.7: MULTIPLAYER GAMING, VOICE ROOM & PARTY CLUB ================= */}
        {currentPage === 'gaming-club' && (
          <div className="space-y-6">
            <PageHeader
              currentPage="gaming-club"
              onNavigate={navigateTo}
              title="IOIS Gaming Arena, Voice Room & Party Club"
              subtitle="फ्री गेमर खाता (₹0), लाइव वॉइस रूम, मल्टीप्लेयर गेम्स, पार्टी गिफ्ट्स व रैंक/XP सिस्टम"
            />
            <GamingPartyHub
              currentUser={effectiveGamingUser}
              initialRoomTarget={initialRoomTarget}
              onUserUpdated={(updated) => {
                setCurrentUser(updated);
                persistCurrentUser(updated);
              }}
              onOpenFreeRegister={() => handleOpenGamingJoin('IOIS Gaming Club')}
              onOpenPaidRegister={() => handleOpenRegister(1)}
              onOpenLogin={() => handleOpenGamingJoin('IOIS Gaming Login', undefined, 'login')}
              onOpenEntertainmentPage={() => navigateTo('entertainment')}
              onOpenPublicProfile={handleOpenPublicProfile}
            />
          </div>
        )}

        {/* ================= PAGE 11: CONTACT & FAQ PAGE ================= */}
        {currentPage === 'contact' && (
          <div className="space-y-8">
            <PageHeader
              currentPage="contact"
              onNavigate={navigateTo}
              title="आधिकारिक संपर्क व अक्सर पूछे जाने वाले प्रश्न (Help & FAQs)"
              subtitle="🎧【『𝗡𝗘𝗪 𝗨𝗦𝗘𝗥 𝗛𝗘𝗟𝗣𝗟𝗜𝗡𝗘』】Telegram व Email सपोर्ट (newuserhelpline@gmail.com)"
            />
            <ContactFaq onAskAI={handleOpenChatWithQuery} />
          </div>
        )}

        {/* ================= PAGE 12: GOOGLE ADSENSE LEGAL POLICIES & ABOUT US ================= */}
        {(currentPage === 'privacy-policy' || currentPage === 'terms' || currentPage === 'disclaimer' || currentPage === 'about') && (
          <LegalPolicyPages
            initialTab={currentPage as 'about' | 'privacy-policy' | 'terms' | 'disclaimer'}
            onNavigate={navigateTo}
            currentUser={currentUser}
            onOpenSponsorAddMember={handleOpenSponsorAddMember}
          />
        )}

        {/* ================= STANDARD BOTTOM SHORTCUTS BAR FOR ALL SUB-PAGES ================= */}
        {currentPage !== 'home' && (
          <QuickPageShortcuts
            currentPage={currentPage}
            currentUser={currentUser}
            onNavigate={navigateTo}
            onOpenAiChat={() => {
              setChatInitialQuery('');
              setIsChatOpen(true);
            }}
            onOpenServicesModal={() => setIsServicesModalOpen(true)}
            onOpenRegister={handleOpenRegister}
            onOpenSponsorAddMember={() => handleOpenSponsorAddMember(1)}
            onOpenIdCard={handleOpenIdCard}
          />
        )}
        </Suspense>
      </main>

      {/* 4. Official Footer (Shown on sub-pages; Home displays its own Locked 5-Tab Bottom Bar) */}
      {currentPage !== 'home' && (
        <Footer 
          currentPage={currentPage}
          onNavigate={navigateTo}
          currentUser={currentUser}
          sponsorId={sponsorReferralId}
          onOpenLogin={handleOpenLogin}
          onOpenRegister={handleOpenRegister}
          onOpenSponsorAddMember={handleOpenSponsorAddMember}
          onOpenChatHelp={handleOpenSocialChatHub}
          onOpenDashboard={handleOpenDashboard}
          onOpenIdCard={handleOpenIdCard}
          onOpenSponsorCard={() => setIsSponsorModalOpen(true)}
        />
      )}
      </div>

      {/* 5. Permanently Locked Bottom Options Dock Bar (Sub-pages; Home has dedicated 5-Tab Footer) */}
      {currentPage !== 'home' && (
        <LockedFooterDock
          currentUser={currentUser}
          sponsorId={sponsorReferralId}
          currentPage={currentPage}
          onNavigate={navigateTo}
          onOpenLogin={handleOpenLogin}
          onOpenRegister={handleOpenRegister}
          onOpenSponsorAddMember={handleOpenSponsorAddMember}
          onOpenChatHelp={handleOpenSocialChatHub}
          onOpenGamingClub={() => {
            if (!effectiveGamingUser) {
              handleOpenGamingJoin('IOIS Gaming Club');
              return;
            }
            setPopupPage('gaming-club');
          }}
          onOpenDashboard={handleOpenDashboard}
          onOpenIdCard={handleOpenIdCard}
          onOpenSponsorCard={() => setIsSponsorModalOpen(true)}
          onOpenReferralModal={() => setIsReferralModalOpen(true)}
          onSetSponsorId={async (newSponsorId) => {
            const resolved = await getSponsorUserAsync(newSponsorId);
            if (resolved) {
              setSponsorReferralId(resolved.userId);
              setSponsorUser(resolved);
              try {
                sessionStorage.setItem('iois_pending_sponsor_id', resolved.userId);
              } catch {}
            } else {
              const cleanUpper = newSponsorId.trim().replace(/^@/, '').toUpperCase();
              setSponsorReferralId(cleanUpper);
              setSponsorUser(findUserById(cleanUpper) || OFFICIAL_ROOT_SPONSOR_USER);
            }
          }}
        />
      )}

      {/* 6. Floating AI Chatbot Launcher Button */}
      <div
        className={`fixed right-3 sm:right-6 z-40 flex items-center gap-2 ${
          currentPage === 'home' ? 'bottom-16 sm:bottom-20' : 'bottom-24'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setChatInitialQuery('आज कौन सा दिन व तारीख है?');
            setIsChatOpen(true);
          }}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border shadow-lg backdrop-blur-md transition transform hover:scale-105 cursor-pointer"
          style={{
            backgroundColor: themeMode === 'light' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.9)',
            borderColor: 'rgba(245, 158, 11, 0.4)',
            color: themeMode === 'light' ? '#0f172a' : '#f8fafc',
          }}
          title="आज का दिन तुरंत पूछें"
        >
          <span>📅 आज का दिन पूछें</span>
        </button>

        <button
          id="floating-ai-chat-launcher"
          onClick={() => {
            setChatInitialQuery('');
            setIsChatOpen(true);
          }}
          className="btn-3d-pulse-hover relative bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-full font-black text-xs sm:text-sm shadow-[0_10px_35px_rgba(212,175,55,0.45)] flex items-center gap-1.5 cursor-pointer border-2 border-white/60 group"
          title="Open Live AI Assistant (चिंटू AI)"
        >
          <Sparkles className="w-4 h-4 text-black shrink-0" />
          <span>Ask IOIS AI</span>
        </button>
      </div>

      {/* 7. Live AI Chatbot Modal / Drawer (Lazy-loaded on open) */}
      {isChatOpen && (
        <Suspense fallback={null}>
          <AIChatBot
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            initialQuery={chatInitialQuery}
            onNavigate={navigateTo}
            onOpenLogin={handleOpenLogin}
            onSelectPlanForRegister={handleSelectPlanForRegister}
            currentUser={currentUser}
          />
        </Suspense>
      )}

      {/* 8. Auth Modal (Login / Forgot ID / Forgot Password - Lazy loaded on open) */}
      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            onSuccessLogin={handleLoginSuccess}
            onSwitchToRegister={() => {
              setIsAuthModalOpen(false);
              if (!currentUser) setIsRegisterModalOpen(true);
            }}
            onSelectPlanAndRegister={(planId) => {
              setIsAuthModalOpen(false);
              handleSelectPlanForRegister(planId);
            }}
            initialMode={authModalInitialMode}
            initialIdentifier={authModalPrefill.identifier}
            initialMobile={authModalPrefill.mobile}
            initialUserId={authModalPrefill.userId}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>

      {/* 9. Dedicated Registration Pop-Up Dialog Box Modal (Guest Only) */}
      {!currentUser && isRegisterModalOpen && (
        <RegistrationModal
          isOpen={isRegisterModalOpen}
          onClose={() => setIsRegisterModalOpen(false)}
          onRegisterSuccess={handleRegisterSuccess}
          onOpenLogin={(mode, prefill) => {
            setIsRegisterModalOpen(false);
            handleOpenLogin(mode || 'login', prefill);
          }}
          onOpenGamingClub={() => {
            setIsRegisterModalOpen(false);
            navigateTo('gaming-club');
          }}
          initialPlanId={selectedPlanForRegister}
          initialSponsorId={sponsorReferralId}
        />
      )}

      {/* 9.5 Dedicated Sponsor Privacy-Protected ID Card Visitor Modal */}
      {isSponsorModalOpen && (
        <SponsorCardModal
          isOpen={isSponsorModalOpen}
          onClose={() => {
            setIsSponsorModalOpen(false);
            if (sponsorReferralId) {
              try {
                sessionStorage.setItem(`iois_sponsor_card_seen_${sponsorReferralId}`, '1');
              } catch {}
            }
          }}
          sponsorUser={sponsorUser}
          sponsorId={sponsorReferralId}
          onOpenRegisterWithSponsor={handleOpenRegisterWithSponsor}
          currentUser={currentUser}
        />
      )}

      {/* 10. Dedicated Member Dashboard Pop-Up Dialog Box Modal */}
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
          onOpenSponsorAddMember={handleOpenSponsorAddMember}
          onOpenPublicProfile={handleOpenPublicProfile}
          onOpenGamingClub={() => navigateTo('gaming-club')}
          initialDashboardTab={dashboardInitialTab}
        />
      )}

      {/* 11. Dedicated Digital ID Card Pop-Up Dialog Box Modal */}
      {isIdCardModalOpen && (
        <IdCardModal
          isOpen={isIdCardModalOpen}
          onClose={() => setIsIdCardModalOpen(false)}
          user={currentUser}
          onOpenRegister={() => {
            setIsIdCardModalOpen(false);
            handleOpenRegister();
          }}
          onOpenLogin={() => {
            setIsIdCardModalOpen(false);
            handleOpenLogin('login');
          }}
        />
      )}

      {/* 12. All IOIS Services & Portals Drawer Dialog Modal */}
      {isServicesModalOpen && (
        <IoisServicesDrawerModal
          isOpen={isServicesModalOpen}
          onClose={() => setIsServicesModalOpen(false)}
          currentPage={currentPage}
          currentUser={currentUser}
          onNavigate={navigateTo}
          onOpenAiChat={() => {
            setIsServicesModalOpen(false);
            setChatInitialQuery('');
            setIsChatOpen(true);
          }}
        />
      )}

      {/* 12.5 Dedicated Referral Hub, Posters & Income Breakdown Modal */}
      {isReferralModalOpen && (
        <ReferralPromotionModal
          isOpen={isReferralModalOpen}
          onClose={() => setIsReferralModalOpen(false)}
          currentUser={currentUser}
          onOpenRegister={handleOpenRegister}
          onOpenLogin={handleOpenLogin}
          onNavigate={navigateTo}
        />
      )}

      {/* 13. Dedicated Theme Customization & Light/Dark Mode Selector Modal */}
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

      {/* 13.5 Per-Screen Natural, Live & Custom Background Studio Modal */}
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

      {/* 14. Dedicated Universal Instant Page Popup Window (0ms Delay) */}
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
          onOpenRegister={(planId, sponsorId) => {
            setPopupPage(null);
            if (sponsorId) setSponsorReferralId(sponsorId);
            handleOpenRegister(planId);
          }}
          onOpenSponsorAddMember={(planId) => {
            setPopupPage(null);
            handleOpenSponsorAddMember(planId);
          }}
          onOpenPublicProfile={handleOpenPublicProfile}
          onOpenDashboard={() => {
            setPopupPage(null);
            handleOpenDashboard();
          }}
          onOpenIdCard={() => {
            setPopupPage(null);
            handleOpenIdCard();
          }}
          onOpenAiChat={() => {
            setPopupPage(null);
            setChatInitialQuery('');
            setIsChatOpen(true);
          }}
          onSelectPlanForRegister={(planId) => {
            setPopupPage(null);
            handleSelectPlanForRegister(planId);
          }}
          sponsorReferralId={sponsorReferralId}
          onRegisterSuccess={handleRegisterSuccess}
          onUserUpdated={(updated) => {
            setCurrentUser(updated);
            persistCurrentUser(updated);
          }}
        />
      )}

      {/* 15. Universal 3D Notification Modal (Direct Reply & IOIS CHAT & HELP Breakdown) */}
      {isAppNotificationModalOpen && (
        <NotificationModal
          isOpen={isAppNotificationModalOpen}
          onClose={() => setIsAppNotificationModalOpen(false)}
          role={currentUser ? 'user' : 'admin'}
          userId={currentUser?.userId}
          userName={currentUser?.fullName}
          onOpenChat={(targetUserId) => {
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

      {/* 16. Automatic Daily Festival & Divas Welcome Popup Window */}
      {isFestivalWelcomeOpen && (
        <DailyFestivalWelcomeModal
          isOpen={isFestivalWelcomeOpen}
          onClose={() => setIsFestivalWelcomeOpen(false)}
          festival={dailyPanchang.festivalsToday}
          userName={currentUser?.fullName}
          onOpenRashifal={() => {
            setIsFestivalWelcomeOpen(false);
            setIsDailyRashifalOpen(true);
          }}
          onNavigatePanchang={() => {
            setIsFestivalWelcomeOpen(false);
            navigateTo('panchang-rashifal');
          }}
        />
      )}

      {/* 17. Dedicated Daily 12 Rashi Forecast Popup Window */}
      {isDailyRashifalOpen && (
        <DailyRashifalModal
          isOpen={isDailyRashifalOpen}
          onClose={() => setIsDailyRashifalOpen(false)}
          onOpenFestival={() => {
            setIsDailyRashifalOpen(false);
            setIsFestivalWelcomeOpen(true);
          }}
          onNavigatePanchang={() => {
            setIsDailyRashifalOpen(false);
            navigateTo('panchang-rashifal');
          }}
        />
      )}

      {/* 18. Dedicated Photo & Signature Compressor Modal */}
      {isPhotoCompressorOpen && (
        <PhotoCompressorModal
          isOpen={isPhotoCompressorOpen}
          onClose={() => setIsPhotoCompressorOpen(false)}
        />
      )}

      {/* 19. Sponsor-Assisted New Member Joining Modal (Keeps Sponsor Logged In) */}
      {currentUser && isSponsorAddMemberOpen && (
        <SponsorAddMemberModal
          isOpen={isSponsorAddMemberOpen}
          sponsorUser={currentUser}
          initialPlanId={sponsorAddInitialPlanId}
          onClose={() => setIsSponsorAddMemberOpen(false)}
        />
      )}

      {/* 20. Mandatory First-Login Password Update Modal (Locks Sponsor Out of New Member's Account) */}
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

      {/* 21. Multi-Device Security Logout Warning Modal */}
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

      {/* 22. Member Public Profile Modal (?u=username / Visitor Counter / Likes / Friend Request / Chat) */}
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
        />
      )}

      {/* 22.1 IOIS GAMING INDIA: Once-Per-Day Live Weekly Rewards Modal + Canvas Confetti */}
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
            setWeeklyClaimConfetti(true);
            setHasUnclaimedWeekly(false);
            setWeeklyRewardsStatus((prev) => ({
              today: payload.today || prev?.today || getTodayISTClientStr(),
              claimedToday: true,
              canClaimToday: false,
              shouldAutoPopupToday: false,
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

      {/* 22.2 IOIS GAMING INDIA: Gaming-Only Registration / Login Popup (₹0 Free + IOISPLATFORM.github.io redirect) */}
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
            setIsGuestWelcomeOpen(false);
            if (pendingTarget) {
              executePendingGamingTarget(pendingTarget);
            }
          }}
        />
      )}
      </Suspense>

      {/* 22.5 Dedicated 1-Page Guest Welcome Popup (Shown when visiting without Login) */}
      {!currentUser && isGuestWelcomeOpen && (
        <Suspense fallback={null}>
          <GuestPortalPopupModal
            isOpen={isGuestWelcomeOpen}
            onClose={dismissGuestWelcomePopup}
            onOpenFreeRegister={() => {
              dismissGuestWelcomePopup();
              handleOpenRegister(0);
            }}
            onOpenPaidRegister={() => {
              dismissGuestWelcomePopup();
              handleOpenRegister(1);
            }}
            onOpenLogin={() => {
              dismissGuestWelcomePopup();
              handleOpenLogin('login');
            }}
            onOpenGamingClub={() => {
              dismissGuestWelcomePopup();
              setPopupPage('gaming-club');
            }}
            onOpenPlans={() => {
              dismissGuestWelcomePopup();
              setPopupPage('plans');
            }}
          />
        </Suspense>
      )}

      {/* 23. Global Celebration & Photo Popup for "All Pages" target (runs outside Home/Dashboard/Admin) */}
      <AdminHomePhotoPopup
        currentUser={currentUser}
        location="global"
        onNavigate={navigateTo}
        onOpenRegister={handleOpenRegister}
        onOpenSponsorAddMember={handleOpenSponsorAddMember}
        onOpenIdCard={handleOpenIdCard}
        suppressAutoOpen={
          isSponsorModalOpen ||
          isResolvingUrlReferral ||
          currentPage === 'home' ||
          currentPage === 'dashboard' ||
          currentPage === 'admin' ||
          popupPage === 'admin' ||
          isDashboardModalOpen ||
          isAuthModalOpen ||
          isRegisterModalOpen ||
          isSponsorAddMemberOpen ||
          isPublicProfileOpen ||
          isGuestWelcomeOpen
        }
      />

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
                <p className="text-xs font-black text-white truncate">
                  {liveSocialAlert.fromName}
                  {liveSocialAlert.fromUsername && (
                    <span className="text-sky-300 font-bold ml-1.5">@{liveSocialAlert.fromUsername}</span>
                  )}
                </p>
                <p className="text-[11px] text-slate-200 line-clamp-2 mt-0.5">{liveSocialAlert.text}</p>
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
    </div>
  );
}
