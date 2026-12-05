import React, { useState, useEffect, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { HomePageDashboard } from './components/HomePageDashboard';
import { Footer } from './components/Footer';
import { 
  ThemeMode, 
  ThemePreset, 
  getSavedThemeMode, 
  getSavedThemePreset, 
  applyThemeToDocument,
  getSavedTextScaling,
  applyTextScalingToDocument
} from './services/themeService';

import { calculateLiveVedicPanchang } from './services/festivalPanchangService';
import { LockedFooterDock } from './components/LockedFooterDock';
import { AdminHomePhotoPopup } from './components/AdminHomePhotoPopup';
import { AuthModal } from './components/AuthModal';
import { RegistrationModal } from './components/RegistrationModal';
import { GuestPortalPopupModal } from './components/GuestPortalPopupModal';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { lazyWithRetry } from './utils/lazyWithRetry';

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
import { getAdminUnreadCount, getUserUnreadCount, markChatMessagesAsRead } from './services/notificationService';
import { fetchSocialBootstrapAsync, getSocialUnreadCache } from './services/socialChatService';
import { getProfileFrameById } from './data/profileFramesData';
import { Plan, UserProfile, PageType } from './types';
import { 
  getCurrentUser, 
  logoutUser, 
  fetchUsersFromServer, 
  refreshCurrentUserFullAsync,
  flushPendingUserSyncsAsync,
  mergeUserLists,
  setCurrentUser as persistCurrentUser, 
  findUserById,
  getSponsorUserAsync,
  validateSponsorIdAsync,
  extractReferralFromUrl,
  subscribeToSessionValidity,
  isAdminLoggedIn,
  OFFICIAL_ROOT_SPONSOR_ID,
  OFFICIAL_ROOT_SPONSOR_USER
} from './services/userService';
import { Sparkles, ArrowLeft, Home, Crown, FileText, GraduationCap, CreditCard, LayoutDashboard, UserPlus, Share2, MessageSquare, Eye } from 'lucide-react';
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

  // Theme Customization & Light/Dark Mode State
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedThemeMode());
  const [themePreset, setThemePreset] = useState<ThemePreset>(() => getSavedThemePreset());
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);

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

  const handleToggleMode = () => {
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      applyThemeToDocument(next, themePreset);
      return next;
    });
  };

  const handlePresetChange = (preset: ThemePreset) => {
    setThemePreset(preset);
    applyThemeToDocument(themeMode, preset);
  };

  // User Authentication & Session State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getCurrentUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalInitialMode, setAuthModalInitialMode] = useState<'login' | 'forgot_user_id' | 'forgot_password'>('login');
  const [authModalPrefill, setAuthModalPrefill] = useState<{ identifier?: string; mobile?: string; userId?: string }>({});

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
    window.addEventListener('storage', updateCount);
    const interval = setInterval(refreshSocialBadge, 20000);
    return () => {
      window.removeEventListener('iois_notifications_updated', updateCount);
      window.removeEventListener('storage', updateCount);
      clearInterval(interval);
    };
  }, [currentUser?.userId]);

  // Single-Device Session Security Enforcement: auto-logout + warning modal on new-device login
  useEffect(() => {
    if (!currentUser?.userId) return;
    const unsubscribe = subscribeToSessionValidity(currentUser.userId, ({ newDevice, newLoginAt }) => {
      logoutUser();
      setCurrentUser(null);
      setIsDashboardModalOpen(false);
      setIsSponsorAddMemberOpen(false);
      setPopupPage(null);
      setIsIdCardModalOpen(false);
      setIsReferralModalOpen(false);
      setSecurityAlertState({ isOpen: true, newDevice, newLoginAt });
    });
    return () => unsubscribe();
  }, [currentUser?.userId]);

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

  // If a guest arrives without logging in, show the clean 1-page welcome popup once per session
  useEffect(() => {
    if (currentUser || isResolvingUrlReferral) return;
    try {
      if (sessionStorage.getItem('iois_guest_welcome_popup_seen_v1')) return;
    } catch {}
    const timer = window.setTimeout(() => {
      if (
        !currentUser &&
        !isSponsorModalOpen &&
        !isAuthModalOpen &&
        !isRegisterModalOpen &&
        !popupPage
      ) {
        setIsGuestWelcomeOpen(true);
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [currentUser, isResolvingUrlReferral, isSponsorModalOpen, isAuthModalOpen, isRegisterModalOpen, popupPage]);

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
          } else {
            setIsSponsorModalOpen(true);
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

  const handleOpenSocialChatHub = () => {
    if (!currentUser) {
      handleOpenLogin('login');
      return;
    }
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
    setIsDashboardModalOpen(false);
    setIsSponsorAddMemberOpen(false);
    navigateTo('home');
  };

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setIsAuthModalOpen(false);
    setDashboardInitialTab('referral');
    // Open the member dashboard dialog box window directly!
    setIsDashboardModalOpen(true);
  };

  const handleRegisterSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setIsRegisterModalOpen(false);
    setDashboardInitialTab('referral');
    // Open the member dashboard dialog box window directly!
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

  return (
    <div 
      className="h-screen h-dvh max-h-dvh w-full overflow-hidden flex flex-col transition-colors duration-300 selection:bg-amber-500 selection:text-black"
      style={{
        backgroundColor: 'var(--bg-main)',
        color: 'var(--text-primary)',
      }}
    >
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
      {/* 1. Header & Navigation + Live News Ticker (Locked Top Shell - Never Scrolls) */}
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
          onOpenReferralModal={() => setIsReferralModalOpen(true)}
          onOpenPopupPage={(page) => setPopupPage(page)}
          onOpenFestivalModal={() => setIsFestivalWelcomeOpen(true)}
          onOpenRashifalModal={() => setIsDailyRashifalOpen(true)}
          onOpenPhotoCompressor={() => setIsPhotoCompressorOpen(true)}
          onOpenGamingClub={() => setPopupPage('gaming-club')}
        />
      </div>

      {/* 2. Independently Scrollable Middle Content Viewport (Keeps Header & Dock Locked) */}
      <div
        id="app-scroll-container"
        className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden flex flex-col scroll-smooth relative z-10"
      >
      {/* 2.5 Active Verified Sponsor Invitation Bar (ACC India / SWACCDK01 Style) */}
      {sponsorUser && sponsorReferralId && !currentUser && (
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

      {/* 3. Main Dynamic Content Area based on Current Page - Full width & responsive */}
      <main className="w-full max-w-7xl mx-auto px-2 sm:px-4 md:px-6 py-4 sm:py-10 space-y-6 sm:space-y-12 flex-1 pb-6 sm:pb-10">
        <Suspense fallback={<PageFallbackLoader />}>
        
        {/* ================= PAGE 1: HOME PAGE (Central Dashboard with all section buttons) ================= */}
        {currentPage === 'home' && (
          <div className="space-y-12">
            {/* If logged in, show quick dashboard notice with 3D animated profile frame */}
            {currentUser && (() => {
              const homeFrame = getProfileFrameById(currentUser.profileFrameId || 'iois-spinning-orbit-rainbow');
              return (
                <div className="p-3.5 sm:p-5 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-3 text-center sm:text-left">
                    <div
                      onClick={() => handleOpenPublicProfile(currentUser)}
                      className={`relative p-1.5 rounded-full cursor-pointer shrink-0 ${homeFrame.cssClass || homeFrame.effectClass}`}
                      title={`${homeFrame.nameHi} (${homeFrame.dimension}) — अपनी पब्लिक प्रोफाइल देखें`}
                    >
                      <div className="relative z-10 w-12 h-12 rounded-full overflow-hidden border border-slate-900 bg-slate-900">
                        <img
                          src={currentUser.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80'}
                          alt={currentUser.fullName}
                          onError={(e) => {
                            e.currentTarget.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';
                          }}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      {homeFrame.badgeIcon && (
                        <span className="absolute -bottom-1 -right-1 z-20 w-5 h-5 rounded-full bg-slate-950 border border-amber-400 text-[10px] flex items-center justify-center shadow pointer-events-none">
                          {homeFrame.badgeIcon}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                        <span className="text-[11px] text-amber-500 font-bold">सक्रिय लॉगिन सत्र</span>
                        {currentUser.username && (
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${themeMode === 'light' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'}`}>
                            @{currentUser.username}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-lg font-black truncate" style={{ color: 'var(--text-primary)' }}>{currentUser.fullName} ({currentUser.userId})</h3>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => {
                        setDashboardInitialTab('referral');
                        handleOpenDashboard();
                      }}
                      className="btn-3d-rainbow-special px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs cursor-pointer shadow-md flex items-center gap-1.5 shrink-0 active:scale-95"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-black shrink-0" />
                      <span className="text-black font-black">मेरा डैशबोर्ड</span>
                    </button>
                    <button
                      onClick={handleOpenSocialChatHub}
                      className="btn-3d-gold px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs cursor-pointer shadow-md flex items-center gap-1.5 shrink-0 active:scale-95"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                      <span className="text-slate-950 font-black">IOIS CHAT & HELP</span>
                    </button>
                    <button
                      onClick={() => handleOpenSponsorAddMember(1)}
                      className="btn-3d-silver px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs cursor-pointer shadow-md flex items-center gap-1.5 shrink-0 active:scale-95"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                      <span className="text-slate-950 font-black">नया सदस्य जोड़ें</span>
                    </button>
                    <button
                      onClick={() => handleOpenPublicProfile(currentUser)}
                      className="btn-3d-platinum px-3 py-2 rounded-xl text-[11px] sm:text-xs cursor-pointer flex items-center gap-1 shrink-0 active:scale-95"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                      <span className="text-slate-950 font-black">मेरी प्रोफाइल</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Central Navigation Hub with Live Dual Clocks, Guided Purpose Welcome & Complete IOIS Overview */}
            <HomePageDashboard
              currentUser={currentUser}
              onNavigate={navigateTo}
              onOpenLogin={() => handleOpenLogin('login')}
              onOpenRegister={handleOpenRegister}
              onOpenSponsorAddMember={handleOpenSponsorAddMember}
              onOpenChatHelp={handleOpenSocialChatHub}
              onOpenDashboard={handleOpenDashboard}
              onOpenIdCard={handleOpenIdCard}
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
                isAppNotificationModalOpen ||
                isFestivalWelcomeOpen ||
                isDailyRashifalOpen ||
                isPhotoCompressorOpen ||
                isGuestWelcomeOpen
              }
            />
          </div>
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
              currentUser={currentUser}
              initialRoomTarget={initialRoomTarget}
              onUserUpdated={(updated) => setCurrentUser(updated)}
              onOpenFreeRegister={() => handleOpenRegister(0)}
              onOpenLogin={() => handleOpenLogin('login')}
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

      {/* 4. Official Footer with AdSense Compliance Navigation & Locked Options Hub */}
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
      </div>

      {/* 5. Permanently Locked Bottom Options Dock Bar (Outside Scroll Container - Never Scrolls) */}
      <LockedFooterDock
        currentUser={currentUser}
        sponsorId={sponsorReferralId}
        currentPage={currentPage}
        onNavigate={navigateTo}
        onOpenLogin={handleOpenLogin}
        onOpenRegister={handleOpenRegister}
        onOpenSponsorAddMember={handleOpenSponsorAddMember}
        onOpenChatHelp={handleOpenSocialChatHub}
        onOpenGamingClub={() => setPopupPage('gaming-club')}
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

      {/* 6. Floating AI Chatbot Launcher Button - Positioned safely above dock with full clearance */}
      <div className="fixed bottom-24 right-3 sm:right-6 z-40 flex items-center gap-2">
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
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <span>📅 आज का दिन पूछें</span>
        </button>

        <button
          id="floating-ai-chat-launcher"
          onClick={() => {
            setChatInitialQuery('');
            setIsChatOpen(true);
          }}
          className="btn-3d-pulse-hover relative bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 px-3.5 sm:px-4 py-2.5 sm:py-3.5 rounded-full font-black text-xs sm:text-sm shadow-[0_10px_35px_rgba(212,175,55,0.45)] flex items-center gap-1.5 sm:gap-2 cursor-pointer border-2 border-white/60 group"
          title="Open Live AI Assistant (चिंटू AI)"
        >
          <Sparkles className="w-4 h-4 text-black animate-spin" style={{ animationDuration: '4s' }} />
          <span>Ask IOIS AI</span>
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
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
          onClose={() => setIsSponsorModalOpen(false)}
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
          }}
          onPresetChange={handlePresetChange}
        />
      )}

      {/* 14. Dedicated Universal Instant Page Popup Window (0ms Delay) */}
      {popupPage && (
        <PagePopupModal
          page={popupPage}
          onClose={() => {
            setPopupPage(null);
            setInitialRoomTarget(null);
          }}
          currentUser={currentUser}
          initialRoomTarget={initialRoomTarget}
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
              setDashboardInitialTab('iois_chat');
              setIsDashboardModalOpen(true);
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
          }}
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
          onStartChat={() => {
            setIsPublicProfileOpen(false);
            if (currentUser) {
              setDashboardInitialTab('iois_chat');
              setIsDashboardModalOpen(true);
            } else {
              handleOpenLogin('login');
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
    </div>
  );
}
