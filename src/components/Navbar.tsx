import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, PageType } from '../types';
import {
  ShieldCheck,
  Sparkles,
  LogIn,
  ShieldAlert,
  UserPlus,
  Home,
  X,
  Grid,
  Sun,
  Moon,
  Palette,
  ChevronRight,
  Bell,
  Gauge,
  Play,
  Image as ImageIcon,
  MessageCircle,
  Gamepad2,
  Search,
  Mic,
  Gift,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallBanner';
import { IoisOfficialLogo } from './IoisOfficialLogo';
import { IoisCoin3D } from './play/IoisCoin3D';
import { AnimatedCounterTicker } from './play/AnimatedCounterTicker';
import { scrollAppToTop } from '../utils/scrollUtils';
import { getSafeAvatarUrl } from '../utils/defaultAvatar';

interface NavbarProps {
  currentUser: UserProfile | null;
  currentPage: PageType;
  onNavigate: (page: PageType) => void;
  onOpenChat: () => void;
  onOpenServices?: () => void;
  onOpenLogin: () => void;
  onOpenRegister?: () => void;
  onOpenSponsorAddMember?: (planId?: number) => void;
  onOpenSocialChatHub?: () => void;
  onOpenDashboard?: () => void;
  onOpenIdCard?: () => void;
  onOpenAdminLogin?: () => void;
  onOpenNotifications?: () => void;
  unreadCount?: number;
  onLogout: () => void;
  currentMode?: 'dark' | 'light';
  onToggleMode?: () => void;
  onOpenThemeModal?: () => void;
  onOpenBackgroundStudio?: () => void;
  onOpenReferralModal?: () => void;
  onOpenPopupPage?: (page: PageType) => void;
  onOpenFestivalModal?: () => void;
  onOpenRashifalModal?: () => void;
  onOpenPhotoCompressor?: () => void;
  onOpenGamingClub?: () => void;
  onOpenVoiceRoom?: () => void;
  onOpenWeeklyRewards?: () => void;
  hasUnclaimedWeekly?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  currentUser,
  currentPage,
  onNavigate,
  onOpenChat,
  onOpenServices,
  onOpenLogin,
  onOpenRegister,
  onOpenSponsorAddMember,
  onOpenSocialChatHub,
  onOpenDashboard,
  onOpenIdCard,
  onOpenAdminLogin,
  onOpenNotifications,
  unreadCount = 0,
  onLogout,
  currentMode = 'dark',
  onToggleMode,
  onOpenThemeModal,
  onOpenBackgroundStudio,
  onOpenReferralModal,
  onOpenPopupPage,
  onOpenFestivalModal,
  onOpenRashifalModal,
  onOpenPhotoCompressor,
  onOpenGamingClub,
  onOpenVoiceRoom,
  onOpenWeeklyRewards,
  hasUnclaimedWeekly = false,
}) => {
  // "More" Modal state & Instant Quick Search filter
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [moreSearchQuery, setMoreSearchQuery] = useState<string>('');
  const navWalletBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMoreMenuOpen]);

  // Ticker running speed state: default to calm 'slow' (90s) for comfortable reading
  const [tickerSpeed, setTickerSpeed] = useState<'normal' | 'slow' | 'fast' | 'paused'>('slow');

  const tickerDuration = {
    slow: '90s',
    normal: '58s',
    fast: '32s',
    paused: '0s',
  }[tickerSpeed];

  const cycleTickerSpeed = () => {
    if (tickerSpeed === 'slow') setTickerSpeed('normal');
    else if (tickerSpeed === 'normal') setTickerSpeed('fast');
    else if (tickerSpeed === 'fast') setTickerSpeed('paused');
    else setTickerSpeed('slow');
  };

  const speedLabel = {
    normal: 'गति: सामान्य',
    slow: 'गति: धीमी',
    fast: 'गति: तेज़',
    paused: 'गति: रुकी',
  }[tickerSpeed];

  const handleNavOrPopup = (page: PageType) => {
    setIsMoreMenuOpen(false);
    if (onOpenPopupPage && page !== 'home') {
      onOpenPopupPage(page);
    } else {
      onNavigate(page);
      scrollAppToTop();
    }
  };

  // Pure Gaming-only menu items inside "More" Popup
  const allServicesList = [
    {
      id: 'home' as PageType,
      label: 'IOIS गेम्स लॉबी (Home)',
      desc: 'सभी 3D मल्टीप्लेयर गेम्स, Who\'s the Spy व KBC Winner',
      icon: Home,
      color: 'text-sky-400',
      badge: '3D Games',
      action: () => handleNavOrPopup('home'),
    },
    {
      id: 'gaming-club' as PageType,
      label: 'गेमिंग व लाइव वॉइस पार्टी क्लब',
      desc: 'फ्री गेमर (₹0), 8-सीट वॉइस रूम, म्यूजिक व 14+ गेम्स',
      icon: Gamepad2,
      color: 'text-emerald-400',
      badge: 'FREE (₹0)',
      action: () => handleNavOrPopup('gaming-club'),
    },
    {
      id: 'chat-help' as PageType,
      label: 'फ्रेंड्स व लाइव गेमिंग चैट',
      desc: 'गेमिंग मित्र, 1:1 चैट, ग्रुप चैट व पब्लिक प्रोफाइल',
      icon: MessageCircle,
      color: 'text-teal-400',
      badge: 'लाइव सोशल',
      action: () => {
        setIsMoreMenuOpen(false);
        if (onOpenSocialChatHub) onOpenSocialChatHub();
        else handleNavOrPopup('chat-help');
      },
    },
    {
      id: 'dashboard' as PageType,
      label: 'मेरा गेमर डैशबोर्ड व कॉइन्स',
      desc: 'Gold, Silver, Diamond & Family Coins वॉलेट व प्रोफाइल',
      icon: Sparkles,
      color: 'text-amber-400',
      badge: 'Wallet',
      action: () => {
        setIsMoreMenuOpen(false);
        if (onOpenDashboard) onOpenDashboard();
        else handleNavOrPopup('dashboard');
      },
    },
    {
      id: 'admin' as PageType,
      label: 'एडमिन कॉइन्स व वेरिफिकेशन पैनल',
      desc: 'पेमेंट स्क्रीनशॉट वेरिफिकेशन व Coins ट्रांसफर कंट्रोल',
      icon: ShieldAlert,
      color: 'text-rose-400',
      badge: 'Admin',
      action: () => handleNavOrPopup('admin'),
    },
  ];

  return (
    <>
      {/* ================= ONLY 1 CLEAN HEADER AS REQUESTED (PERMANENTLY LOCKED TOP) ================= */}
      <header 
        id="main-header"
        className="relative shrink-0 w-full backdrop-blur-md border-b-2 transition-colors duration-350 select-none shadow-lg z-30"
        style={{
          backgroundColor: 'var(--surface-bg, #020617)',
          borderColor: 'var(--btn-border, #334155)',
          color: 'var(--text-primary, #ffffff)',
        }}
      >
        <div className="w-full max-w-7xl mx-auto flex flex-col">
          
          {/* ================= LINE 1: RUNNING ANNOUNCEMENT TICKER + CORNER SPEED CONTROL BUTTON ================= */}
          <div 
            className="w-full border-b flex items-center justify-between px-2 sm:px-4 py-1 text-[10px] sm:text-[11px] overflow-hidden"
            style={{
              backgroundColor: 'var(--card-bg, #0f172a)',
              borderColor: 'var(--btn-border, #1e293b)',
            }}
          >
            {/* Running Announcement Text (Smooth Infinite Marquee Animation) */}
            <div className="flex-1 overflow-hidden relative mr-2 select-none">
              <div 
                className={`whitespace-nowrap flex items-center gap-6 font-bold ${
                  tickerSpeed === 'paused' ? '' : 'animate-marquee'
                }`}
                style={{
                  animationDuration: tickerDuration,
                  animationPlayState: tickerSpeed === 'paused' ? 'paused' : 'running',
                }}
              >
                {/* Track Set 1 */}
                <div className="flex items-center gap-6 shrink-0">
                  <span className="text-sky-300 flex items-center gap-1.5 shrink-0">
                    <Sparkles className="w-3 h-3 text-amber-400 animate-pulse" />
                    <span>IOIS GAMING INDIA: फ्री गेमिंग रजिस्ट्रेशन (₹0) • 14+ लाइव मल्टीप्लेयर गेम्स व 8-सीट वॉइस रूम</span>
                  </span>
                  <span className="text-slate-400 shrink-0">•</span>
                  <span className="text-amber-300 shrink-0">
                    🎁 डेली लॉगिन पर Weekly Rewards क्लेम करें (Day 1–7 कॉइन्स व Mystery Gift सीधे प्रोफाइल में)
                  </span>
                  <span className="text-slate-400 shrink-0">•</span>
                  <span className="text-emerald-300 shrink-0">
                    🪙 IOIS Coins Market: Gold, Silver, Diamond &amp; Family Coins सीधे प्रोफाइल वॉलेट में
                  </span>
                  <span className="text-slate-400 shrink-0">•</span>
                </div>

                {/* Track Set 2 (Seamless Infinite Running Loop) */}
                <div className="flex items-center gap-6 shrink-0" aria-hidden="true">
                  <span className="text-sky-300 flex items-center gap-1.5 shrink-0">
                    <Sparkles className="w-3 h-3 text-amber-400 animate-pulse" />
                    <span>IOIS GAMING INDIA: फ्री गेमिंग रजिस्ट्रेशन (₹0) • 14+ लाइव मल्टीप्लेयर गेम्स व 8-सीट वॉइस रूम</span>
                  </span>
                  <span className="text-slate-400 shrink-0">•</span>
                  <span className="text-amber-300 shrink-0">
                    🎁 डेली लॉगिन पर Weekly Rewards क्लेम करें (Day 1–7 कॉइन्स व Mystery Gift सीधे प्रोफाइल में)
                  </span>
                  <span className="text-slate-400 shrink-0">•</span>
                  <span className="text-emerald-300 shrink-0">
                    🪙 IOIS Coins Market: Gold, Silver, Diamond &amp; Family Coins सीधे प्रोफाइल वॉलेट में
                  </span>
                  <span className="text-slate-400 shrink-0">•</span>
                </div>
              </div>
            </div>

            {/* Corner Gati Control Button (गति कंट्रोल) */}
            <button
              type="button"
              onClick={cycleTickerSpeed}
              className="shrink-0 px-2 py-0.5 rounded-lg border flex items-center gap-1 text-[9.5px] sm:text-[10px] font-black transition cursor-pointer active:scale-95 shadow-sm"
              style={{
                backgroundColor: 'var(--btn-surface, #1e293b)',
                borderColor: 'var(--btn-border, #475569)',
                color: tickerSpeed === 'paused' ? '#ef4444' : 'var(--primary-accent, #f59e0b)',
              }}
              title="सूचना चलने की गति बदलें या रोकें"
              aria-label="Speed Control"
            >
              {tickerSpeed === 'paused' ? (
                <Play className="w-2.5 h-2.5 text-emerald-400" />
              ) : (
                <Gauge className="w-2.5 h-2.5 text-amber-400" />
              )}
              <span className="whitespace-nowrap font-bold">{speedLabel}</span>
            </button>
          </div>

          {/* ================= LINE 2 & 3: PLATFORM NAME & MAIN BUTTONS + SMALL GAMING CLUB + MORE ================= */}
          <div className="px-2 sm:px-4 py-1.5 sm:py-2.5 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
            
            {/* LINE 2: Platform Name + Theme & Utility Controls */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 min-w-0">
              
              {/* Platform Brand Title + Mascot Logo */}
              <div
                className="flex items-center gap-2 cursor-pointer select-none min-w-0 flex-1 overflow-hidden"
                onClick={() => {
                  onNavigate('home');
                  scrollAppToTop();
                }}
                title="IOIS GAMING INDIA मुख्य होम पेज"
              >
                <IoisOfficialLogo size={42} variant="full" className="shrink-0" />

                <div className="flex flex-col justify-center min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <h1 className="text-xs sm:text-base md:text-lg font-black tracking-tight leading-tight break-words">
                      <span className="text-sky-400">IOIS</span>{' '}
                      <span className="text-amber-400">GAMING</span>{' '}
                      <span style={{ color: 'var(--text-primary, #ffffff)' }}>INDIA</span>
                    </h1>
                    <span className="hidden md:inline-flex shrink-0 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[8px] font-black px-1.5 py-0.5 rounded-full items-center gap-0.5">
                      <ShieldCheck className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      <span>LIVE CLUB</span>
                    </span>
                  </div>
                  <p className="text-[8px] sm:text-[9.5px] uppercase tracking-wider font-extrabold leading-snug mt-0.5 text-sky-300 break-words">
                    <span>LIVE VOICE ROOMS • MULTIPLAYER GAMES • REWARDS</span>
                  </p>
                </div>
              </div>

              {/* Top Special Voice Room Button + Own Coins + Official IOIS Link + Utility Icons */}
              <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 shrink-0 ml-auto">
                {/* Own Coins Counter (Strictly visible only for signed-in user) */}
                {currentUser && onOpenWeeklyRewards && (
                  <button
                    ref={navWalletBtnRef}
                    type="button"
                    onClick={onOpenWeeklyRewards}
                    className="h-7 sm:h-9 px-2 sm:px-2.5 rounded-lg sm:rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-300 text-[10px] sm:text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 relative tabular-nums"
                    title={`Gold: ${currentUser.gamerStats?.coins ?? 0} · Silver: ${
                      currentUser.gamerStats?.silverCoins ?? 0
                    } · Diamond: ${currentUser.gamerStats?.diamondCoins ?? 0} — Coins & Weekly Rewards`}
                  >
                    <IoisCoin3D variant="gold" size={16} />
                    <AnimatedCounterTicker
                      value={currentUser.gamerStats?.coins ?? 0}
                      coinTier="gold"
                      burstAnchorRef={navWalletBtnRef}
                      className="font-mono font-black text-white"
                    />
                    <span className="hidden md:inline-flex items-center gap-1 pl-1.5 border-l border-amber-400/35 text-[10px] font-black text-slate-200">
                      <IoisCoin3D variant="silver" size={14} />
                      <AnimatedCounterTicker
                        value={currentUser.gamerStats?.silverCoins ?? 0}
                        coinTier="silver"
                        burstAnchorRef={navWalletBtnRef}
                      />
                      <IoisCoin3D variant="diamond" size={14} />
                      <AnimatedCounterTicker
                        value={currentUser.gamerStats?.diamondCoins ?? 0}
                        coinTier="diamond"
                        burstAnchorRef={navWalletBtnRef}
                      />
                    </span>
                    {hasUnclaimedWeekly && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    )}
                  </button>
                )}

                {/* TOP PROMINENT VOICE ROOM BUTTON WITH SPECIAL COSMIC STARRY BACKGROUND */}
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenVoiceRoom) onOpenVoiceRoom();
                    else if (onOpenGamingClub) onOpenGamingClub();
                    else handleNavOrPopup('gaming-club');
                  }}
                  className="relative h-7 sm:h-9 px-2.5 sm:px-3 rounded-lg sm:rounded-xl border border-violet-300/65 text-white text-[10px] sm:text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer shadow-[0_0_16px_rgba(139,92,246,0.55)] active:scale-95 overflow-hidden group"
                  style={{
                    background:
                      'radial-gradient(circle at 20% 20%, rgba(236,72,153,0.75) 0%, transparent 45%), radial-gradient(circle at 85% 30%, rgba(56,189,248,0.7) 0%, transparent 45%), linear-gradient(135deg, #312e81 0%, #6d28d9 52%, #0f172a 100%)',
                  }}
                  title="Voice Room खोलें — 4 लाइव थीम्स के साथ वॉयस चैट"
                >
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white/25 blur-xs pointer-events-none" />
                  <Mic className="w-3.5 h-3.5 text-pink-200 animate-pulse shrink-0" />
                  <span className="tracking-tight whitespace-nowrap">Voice Room</span>
                </button>

                {/* Weekly Rewards Quick Button — hidden immediately once claimed */}
                {hasUnclaimedWeekly && onOpenWeeklyRewards && (
                  <button
                    type="button"
                    onClick={onOpenWeeklyRewards}
                    className="hidden sm:flex h-7 sm:h-9 px-2 rounded-lg sm:rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 border border-amber-200/70 text-white text-[10px] font-black items-center gap-1 shrink-0 cursor-pointer shadow active:scale-95 relative"
                    title="Weekly Rewards (15–40 Coins + Mystery Gift)"
                  >
                    <Gift className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden lg:inline">Rewards</span>
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-slate-950" />
                  </button>
                )}

                {onToggleMode && (
                  <button
                    type="button"
                    onClick={onToggleMode}
                    aria-label={currentMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                    aria-pressed={currentMode === 'light'}
                    className="relative h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl bg-amber-50/90 dark:bg-slate-900 border border-amber-300/80 dark:border-slate-700/80 hover:border-amber-400 text-slate-800 dark:text-slate-200 transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer flex items-center justify-center shrink-0 active:scale-90 overflow-hidden"
                    title={currentMode === 'dark' ? "लाइट मोड" : "डार्क मोड"}
                  >
                    <span className="relative w-3.5 h-3.5 sm:w-4 sm:h-4 flex items-center justify-center">
                      <Sun
                        className={`w-3.5 h-3.5 text-amber-500 dark:text-amber-400 absolute transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          currentMode === 'dark'
                            ? 'opacity-100 rotate-0 scale-100'
                            : 'opacity-0 rotate-90 scale-50'
                        }`}
                      />
                      <Moon
                        className={`w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 absolute transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          currentMode === 'light'
                            ? 'opacity-100 rotate-0 scale-100'
                            : 'opacity-0 -rotate-90 scale-50'
                        }`}
                      />
                    </span>
                  </button>
                )}

                {onOpenThemeModal && (
                  <button
                    type="button"
                    onClick={onOpenThemeModal}
                    className="btn-3d-palette h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 cursor-pointer shadow-md active:scale-90"
                    title="थीम रंग बदलें"
                  >
                    <Palette className="w-3.5 h-3.5 text-black" />
                  </button>
                )}

                {onOpenBackgroundStudio && (
                  <button
                    type="button"
                    onClick={onOpenBackgroundStudio}
                    className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 flex items-center justify-center shrink-0 cursor-pointer shadow-md active:scale-90"
                    title="हर स्क्रीन के लिए नेचुरल / लाइव / कस्टम बैकग्राउंड बदलें"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                  </button>
                )}

                {onOpenNotifications && (
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl bg-slate-900 border border-slate-700/80 text-amber-400 flex items-center justify-center shrink-0 cursor-pointer active:scale-90 relative"
                    title="सूचनाएं"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[8px] font-black rounded-full w-3.5 h-3.5 flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                )}

                <PWAInstallButton variant="compact" />
              </div>
            </div>

            {/* ================= LINE 3: RESPONSIVE 5 MAIN BUTTONS (ADMIN, LOGIN, JOIN NOW, SMALL GAMING CLUB, MORE) ================= */}
            {/* Uses 6-col wrap on narrow mobile (3+2 clean rows) & 5-col single row on tablet/desktop so nothing clips or overlaps */}
            <div className="grid grid-cols-6 sm:grid-cols-5 gap-1.5 sm:gap-2.5 w-full pt-0.5">
              
              {/* BUTTON 1: ADMIN (कंट्रोल पैनल / एडमिन लॉगिन) */}
              <button
                id="header-btn-admin"
                type="button"
                onClick={onOpenAdminLogin || (() => onNavigate('admin'))}
                className="col-span-2 sm:col-span-1 min-w-0 btn-3d-ruby min-h-[34px] sm:h-9 px-1.5 sm:px-2.5 py-1 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 text-white leading-tight text-center"
                title="एडमिन कंट्रोल पैनल"
              >
                <ShieldAlert className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white shrink-0" />
                <span>Admin</span>
              </button>

              {/* BUTTON 2: LOGIN (सदस्य लॉगिन / डैशबोर्ड) */}
              {currentUser ? (
                <button
                  id="header-btn-dashboard"
                  type="button"
                  onClick={onOpenDashboard || (() => onNavigate('dashboard'))}
                  className="col-span-2 sm:col-span-1 min-w-0 btn-3d-gold min-h-[34px] sm:h-9 px-1.5 sm:px-2.5 py-1 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 transition cursor-pointer shadow-md active:scale-95 text-slate-950 leading-tight text-center"
                  title="मेरा डैशबोर्ड खोलें"
                >
                  <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full overflow-hidden border border-slate-950 shrink-0">
                    <img
                      src={getSafeAvatarUrl(currentUser.photoUrl)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span>डैशबोर्ड</span>
                </button>
              ) : (
                <button
                  id="header-btn-login"
                  type="button"
                  onClick={onOpenLogin}
                  className="col-span-2 sm:col-span-1 min-w-0 btn-3d-silver min-h-[34px] sm:h-9 px-1.5 sm:px-2.5 py-1 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 text-slate-950 leading-tight text-center"
                  title="सदस्य लॉगिन करें"
                >
                  <LogIn className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-950 shrink-0" />
                  <span>Login</span>
                </button>
              )}

              {/* BUTTON 3: FREE GAMING JOIN OR FRIENDS CHAT */}
              {currentUser ? (
                <button
                  id="header-btn-social-chat"
                  type="button"
                  onClick={() => {
                    if (onOpenSocialChatHub) onOpenSocialChatHub();
                    else handleNavOrPopup('chat-help');
                  }}
                  className="col-span-2 sm:col-span-1 min-w-0 btn-3d-rainbow-special min-h-[34px] sm:h-9 px-1.5 sm:px-2.5 py-1 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs shadow-md transition active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-black leading-tight text-center"
                  title="फ्रेंड्स व लाइव गेमिंग चैट खोलें"
                >
                  <MessageCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-black shrink-0" />
                  <span>Friends Chat</span>
                </button>
              ) : (
                <button
                  id="header-btn-join"
                  type="button"
                  onClick={() => {
                    if (onOpenRegister) onOpenRegister();
                    else if (onOpenGamingClub) onOpenGamingClub();
                  }}
                  className="col-span-2 sm:col-span-1 min-w-0 btn-3d-rainbow-special min-h-[34px] sm:h-9 px-1.5 sm:px-2.5 py-1 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs shadow-md transition active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-black leading-tight text-center"
                  title="फ्री गेमिंग खाता बनाएं (₹0 Free)"
                >
                  <UserPlus className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-black shrink-0" />
                  <span>Join ₹0 Free</span>
                </button>
              )}

              {/* BUTTON 4: VOICE ROOM / GAMING CLUB BUTTON (Special Cosmic Background) */}
              <button
                id="header-btn-gaming-club"
                type="button"
                onClick={() => {
                  if (onOpenGamingClub) onOpenGamingClub();
                  else handleNavOrPopup('gaming-club');
                }}
                className="col-span-3 sm:col-span-1 min-w-0 min-h-[34px] sm:h-9 px-2 sm:px-2.5 py-1 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 text-white border border-violet-300/60 leading-tight text-center"
                style={{
                  background: 'linear-gradient(135deg, #4f46e5 0%, #9333ea 55%, #ec4899 100%)',
                }}
                title="IOIS GAMING INDIA — Live Games & Voice Room (₹0 Free)"
              >
                <IoisOfficialLogo size={20} variant="badge" className="shrink-0" />
                <span>IOIS Gaming</span>
              </button>

              {/* BUTTON 5: GAMING MENU BUTTON */}
              <button
                id="header-btn-more"
                type="button"
                onClick={() => setIsMoreMenuOpen(true)}
                className="col-span-3 sm:col-span-1 min-w-0 btn-3d-dark min-h-[34px] sm:h-9 px-2 sm:px-2.5 py-1 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 text-amber-300 border-amber-500/60 leading-tight text-center"
                title="IOIS गेम्स व रूम मेनू खोलें"
              >
                <Grid className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Menu</span>
              </button>

            </div>

          </div>
        </div>
      </header>

      {/* ================= MORE (और देखें) FULL SERVICE POPUP MODAL ================= */}
      {/* Clicking any button here opens its corresponding POPUP window as requested */}
      {isMoreMenuOpen && (
        <div 
          className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
          onClick={() => setIsMoreMenuOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl sm:rounded-3xl border-2 border-amber-400/80 shadow-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--card-bg, #0f172a)',
              color: 'var(--text-primary, #ffffff)',
            }}
          >
            {/* Modal Header */}
            <div 
              className="px-4 py-3 border-b flex items-center justify-between shrink-0"
              style={{
                backgroundColor: 'var(--surface-bg, #020617)',
                borderColor: 'var(--btn-border, #334155)',
              }}
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-400">
                  <Grid className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black" style={{ color: 'var(--text-primary, #ffffff)' }}>
                    IOIS GAMING INDIA — क्विक मेनू
                  </h3>
                  <p className="text-[10px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>
                    केवल गेम्स, वॉइस रूम, कॉइन्स व प्लेयर विकल्प
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMoreMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center transition active:scale-90 cursor-pointer"
                title="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body: Scrollable with Quick Search & generous gaps */}
            <div className="p-3 sm:p-5 overflow-y-auto space-y-4">
              {/* Quick Search Bar */}
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-amber-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={moreSearchQuery}
                  onChange={(e) => setMoreSearchQuery(e.target.value)}
                  placeholder="सेवा, गेम या टूल खोजें (उदा. Play, पंचांग, RTPS, फोटो, जॉब)..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-amber-400/60"
                  style={{
                    backgroundColor: 'var(--surface-bg, #020617)',
                    borderColor: 'var(--btn-border, #334155)',
                    color: 'var(--text-primary, #ffffff)',
                  }}
                />
                {moreSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setMoreSearchQuery('')}
                    className="absolute right-2.5 w-6 h-6 rounded-full bg-slate-700/60 hover:bg-slate-600 text-white flex items-center justify-center text-xs cursor-pointer"
                    title="खोज साफ करें"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Top Quick Actions Banner */}
              <div 
                className="p-3 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--surface-bg, #020617)',
                  borderColor: 'var(--btn-border, #1e293b)'
                }}
              >
                <div className="space-y-0.5">
                  <span className="text-[9.5px] uppercase font-black text-amber-400 tracking-wider">
                    ⚡ त्वरित शॉर्टकट
                  </span>
                  <h4 className="text-xs sm:text-sm font-black" style={{ color: 'var(--text-primary, #ffffff)' }}>
                    मुख्य पोर्टल क्रियाएं
                  </h4>
                </div>

                <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                  <PWAInstallButton variant="menu" />
                  {currentUser ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          if (onOpenSponsorAddMember) onOpenSponsorAddMember(1);
                        }}
                        className="btn-3d-rainbow-special px-3 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-black" />
                        <span>अपने स्पॉन्सर से जोड़ें</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          if (onOpenSocialChatHub) onOpenSocialChatHub();
                          else handleNavOrPopup('chat-help');
                        }}
                        className="btn-3d-gold px-3 py-1.5 rounded-xl text-xs font-black text-slate-950 cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-slate-950" />
                        <span>IOIS CHAT & HELP</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          if (onOpenRegister) onOpenRegister();
                          else onNavigate('register');
                        }}
                        className="btn-3d-rainbow-special px-3 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer shadow-sm active:scale-95"
                      >
                        नया रजिस्ट्रेशन
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onOpenLogin();
                        }}
                        className="btn-3d-silver px-3 py-1.5 rounded-xl text-xs font-black text-slate-950 cursor-pointer shadow-sm active:scale-95"
                      >
                        सदस्य लॉगिन
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      handleNavOrPopup('gaming-club');
                    }}
                    className="btn-3d-emerald px-3 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Gaming Arena</span>
                  </button>
                </div>
              </div>

              {/* Gaming Modules Grid */}
              <div className="pt-2 border-t border-slate-800">
                <div className="text-[10px] sm:text-[11px] uppercase font-black text-amber-400 mb-2 flex items-center justify-between">
                  <span>IOIS Gaming सिस्टम (1-Click):</span>
                  <span className="text-slate-400 font-normal">100% Gaming Only</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
                  {allServicesList
                    .filter((srv) => {
                      const q = moreSearchQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        srv.label.toLowerCase().includes(q) ||
                        srv.desc.toLowerCase().includes(q) ||
                        srv.badge.toLowerCase().includes(q) ||
                        srv.id.toLowerCase().includes(q)
                      );
                    })
                    .map((srv, idx) => {
                    const Icon = srv.icon;
                    return (
                      <button
                        key={`${srv.id}-${idx}`}
                        type="button"
                        onClick={srv.action}
                        className="p-3 rounded-2xl text-left transition flex items-center gap-3 border cursor-pointer group active:scale-98 touch-manipulation select-none"
                        style={{
                          backgroundColor: 'var(--surface-bg, #020617)',
                          borderColor: 'var(--btn-border, #334155)',
                        }}
                      >
                        <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0 group-hover:scale-110 transition">
                          <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${srv.color}`} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <span
                              className="text-xs sm:text-sm font-black leading-snug break-words"
                              style={{ color: 'var(--text-primary, #ffffff)' }}
                            >
                              {srv.label}
                            </span>
                            <span className="text-[8.5px] px-1.5 py-0.5 rounded-full bg-slate-900 text-amber-300 border border-slate-700 font-bold shrink-0">
                              {srv.badge}
                            </span>
                          </div>
                          <p
                            className="text-[10.5px] leading-snug break-words mt-0.5"
                            style={{ color: 'var(--text-secondary, #94a3b8)' }}
                          >
                            {srv.desc}
                          </p>
                        </div>

                        <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-amber-400 shrink-0 transition" />
                      </button>
                    );
                  })}
                </div>
                {moreSearchQuery.trim() &&
                  allServicesList.filter((srv) => {
                    const q = moreSearchQuery.trim().toLowerCase();
                    return (
                      srv.label.toLowerCase().includes(q) ||
                      srv.desc.toLowerCase().includes(q) ||
                      srv.badge.toLowerCase().includes(q) ||
                      srv.id.toLowerCase().includes(q)
                    );
                  }).length === 0 && (
                    <div className="text-center py-6 space-y-2">
                      <p className="text-xs" style={{ color: 'var(--text-secondary, #94a3b8)' }}>
                        &quot;{moreSearchQuery}&quot; से कोई सेवा नहीं मिली।
                      </p>
                      <button
                        type="button"
                        onClick={() => setMoreSearchQuery('')}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        सभी सेवाएं देखें
                      </button>
                    </div>
                  )}
              </div>

            </div>

            {/* Modal Footer */}
            <div 
              className="px-4 py-2.5 border-t flex items-center justify-between text-xs shrink-0"
              style={{
                backgroundColor: 'var(--surface-bg, #020617)',
                borderColor: 'var(--btn-border, #334155)',
              }}
            >
              <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>सभी सेवाएं सत्यापित व 24x7 एक्टिव</span>
              </div>

              <button
                type="button"
                onClick={() => setIsMoreMenuOpen(false)}
                className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
              >
                बंद करें
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
