import React, { useEffect } from 'react';
import { PageType, UserProfile } from '../types';
import {
  X,
  FileText,
  ShieldCheck,
  ShieldAlert,
  PhoneCall,
  Sparkles,
  UserPlus,
  MessageCircle,
  Gamepad2,
} from 'lucide-react';

import { UserDashboard } from './UserDashboard';
import { AdminPanel } from './AdminPanel';
import { LegalPolicyPages } from './LegalPolicyPages';
import { ContactFaq } from './ContactFaq';
import { IoisChatHelpHub } from './IoisChatHelpHub';
import { GamingPartyHub } from './GamingPartyHub';

interface PagePopupModalProps {
  page: PageType;
  onClose: () => void;
  currentUser: UserProfile | null;
  onOpenLogin: (mode?: 'login' | 'forgot_password' | 'forgot_user_id') => void;
  onOpenRegister: (planId?: number, sponsorId?: string) => void;
  onOpenSponsorAddMember?: (planId?: number) => void;
  onOpenPublicProfile?: (userOrHandle: UserProfile | string) => void;
  onOpenDashboard: () => void;
  onOpenIdCard?: () => void;
  onOpenAiChat?: () => void;
  onSelectPlanForRegister?: (planId: number) => void;
  sponsorReferralId?: string;
  initialRoomTarget?: string | null;
  socialChatTarget?: {
    threadId?: string;
    targetUserId?: string;
    subTab?: 'chats' | 'groups' | 'friends' | 'discover';
  } | null;
  onRegisterSuccess?: (user: UserProfile) => void;
  onUserUpdated?: (user: UserProfile) => void;
}

export const PagePopupModal: React.FC<PagePopupModalProps> = ({
  page,
  onClose,
  currentUser,
  onOpenLogin,
  onOpenRegister,
  onOpenPublicProfile,
  initialRoomTarget,
  socialChatTarget,
  onUserUpdated,
}) => {
  // Lock body scroll when popup is open
  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const getPageInfo = () => {
    switch (page) {
      case 'admin':
        return {
          title: 'IOIS Admin & Coins Verification Console',
          subtitle: 'Coins Buy/Sell UPI वेरिफिकेशन, Coins Transfer, गेमर अकाउंट्स व टिकट सहायता',
          icon: ShieldAlert,
          color: 'text-red-400',
        };
      case 'contact':
        return {
          title: '24x7 गेमिंग हेल्पलाइन व FAQ (Support)',
          subtitle: 'आधिकारिक टेलीग्राम, ईमेल और Coins / Gaming समस्या समाधान',
          icon: PhoneCall,
          color: 'text-amber-400',
        };
      case 'about':
        return {
          title: 'IOIS Gaming Arena के बारे में (About Us)',
          subtitle: 'लाइव 8-सीट वॉइस क्लब, मल्टीप्लेयर गेम्स, Coins इकोनॉमी व सोशल चैट',
          icon: ShieldCheck,
          color: 'text-amber-400',
        };
      case 'privacy-policy':
      case 'terms':
      case 'disclaimer':
        return {
          title: 'नीति, नियम व अस्वीकरण (Legal & Policy Pages)',
          subtitle: 'डिजिटल सुरक्षा, गेमिंग नियम व यूज़र प्राइवेसी विवरण',
          icon: FileText,
          color: 'text-amber-300',
        };
      case 'chat-help':
        return {
          title: 'IOIS Gaming Chat & Friends Hub',
          subtitle: '1:1 चैट, ग्रुप चैट, फोटो-वीडियो-लिंक शेयरिंग, फ्रेंड रिक्वेस्ट व @username प्रोफाइल',
          icon: MessageCircle,
          color: 'text-emerald-400',
        };
      case 'dashboard':
        return {
          title: 'मेरा गेमर प्रोफाइल व डैशबोर्ड',
          subtitle: 'Coins वॉलेट, 3D फ्रेम्स, अवतार फोटो व गेमिंग सेटिंग्स',
          icon: Gamepad2,
          color: 'text-sky-400',
        };
      case 'gaming-club':
      default:
        return currentUser
          ? {
              title: 'IOIS GAMING INDIA — लाइव गेम्स व वॉइस रूम',
              subtitle: "Who's the Spy, Space Werewolf, Ludo, Hide & Seek, Voice Room & Coins Market",
              icon: Gamepad2,
              color: 'text-sky-400',
            }
          : {
              title: 'IOIS GAMING INDIA — फ्री गेमिंग जॉइन / लॉगिन',
              subtitle: '₹0 फ्री गेमिंग अकाउंट बनाएं और तुरंत गेम्स व वॉइस रूम में खेलें',
              icon: Gamepad2,
              color: 'text-amber-400',
            };
    }
  };

  const info = getPageInfo();
  const Icon = info.icon;
  const resolvedPage: PageType =
    page === 'admin' ||
    page === 'chat-help' ||
    page === 'dashboard' ||
    page === 'contact' ||
    page === 'about' ||
    page === 'privacy-policy' ||
    page === 'terms' ||
    page === 'disclaimer'
      ? page
      : 'gaming-club';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`border-2 rounded-2xl sm:rounded-3xl w-full ${
          resolvedPage === 'gaming-club' && !currentUser ? 'max-w-2xl' : 'max-w-6xl'
        } max-h-[92vh] flex flex-col shadow-[0_20px_70px_rgba(0,0,0,0.8)] overflow-hidden transition-colors duration-200 ${
          resolvedPage === 'gaming-club' ? 'ring-1 ring-amber-400/40' : ''
        }`}
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: resolvedPage === 'gaming-club' ? 'var(--accent-color, #f59e0b)' : 'var(--btn-border)',
          color: 'var(--text-primary)',
        }}
      >
        {resolvedPage === 'gaming-club' && (
          <div className="h-1.5 w-full shrink-0 bg-[linear-gradient(90deg,#f43f5e_0%,#f59e0b_25%,#10b981_50%,#0ea5e9_75%,#a855f7_100%)]" />
        )}

        {/* Sticky Popup Header */}
        <div
          className="px-3.5 sm:px-6 py-3 sm:py-3.5 border-b flex items-center justify-between gap-2.5 sm:gap-3 shrink-0 transition-colors duration-200"
          style={{
            backgroundColor: 'var(--card-bg)',
            borderColor: 'var(--btn-border)',
          }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                resolvedPage === 'gaming-club' && currentUser
                  ? 'logo-3d-box-rainbow border border-white/80'
                  : 'logo-3d-box border border-amber-400/80'
              }`}
            >
              <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${resolvedPage === 'gaming-club' && currentUser ? 'text-black' : info.color}`} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  className="text-sm sm:text-base md:text-lg font-black truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {info.title}
                </h3>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 text-[10px] font-black uppercase shrink-0">
                  {resolvedPage === 'gaming-club' && !currentUser ? '🔒 JOIN / LOGIN' : '● LIVE GAMING'}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs truncate hidden xs:block opacity-85" style={{ color: 'var(--text-secondary)' }}>
                {info.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!currentUser && resolvedPage !== 'admin' && (
              <button
                type="button"
                onClick={() => onOpenRegister(0)}
                className="flex btn-3d-gold px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black items-center gap-1 sm:gap-1.5 shadow cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span>फ्री ज्वाइन (₹0)</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="btn-3d-silver px-3 py-1.5 rounded-xl text-xs font-black text-slate-950 flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 touch-manipulation"
              title="यह विंडो बंद करें (Esc)"
            >
              <X className="w-4 h-4 text-black stroke-[3]" />
              <span className="font-black text-black">बंद करें</span>
            </button>
          </div>
        </div>

        {/* Scrollable Popup Content Body */}
        <div className="p-3 sm:p-6 overflow-y-auto overflow-x-hidden flex-1 space-y-6">
          {resolvedPage === 'admin' && <AdminPanel />}

          {resolvedPage === 'contact' && <ContactFaq />}

          {resolvedPage === 'dashboard' && currentUser && (
            <UserDashboard
              user={currentUser}
              onUserUpdated={(u) => onUserUpdated?.(u)}
              onLogout={onClose}
              onScrollToCard={onClose}
              onOpenPublicProfile={onOpenPublicProfile}
              onOpenGamingClub={onClose}
            />
          )}

          {resolvedPage === 'gaming-club' && (
            <GamingPartyHub
              currentUser={currentUser}
              initialRoomTarget={initialRoomTarget}
              onUserUpdated={onUserUpdated}
              onOpenFreeRegister={() => {
                onClose();
                onOpenRegister(0);
              }}
              onOpenPaidRegister={() => {
                onClose();
                onOpenRegister(0);
              }}
              onOpenLogin={() => {
                onClose();
                onOpenLogin('login');
              }}
              onOpenPublicProfile={onOpenPublicProfile}
            />
          )}

          {resolvedPage === 'chat-help' &&
            (currentUser ? (
              <IoisChatHelpHub
                currentUser={currentUser}
                initialThreadId={socialChatTarget?.threadId}
                initialTargetUserId={socialChatTarget?.targetUserId}
                initialSubTab={socialChatTarget?.subTab}
                onOpenPublicProfile={onOpenPublicProfile}
              />
            ) : (
              <div className="p-6 text-center space-y-4 bg-slate-900/70 rounded-2xl border border-slate-800">
                <MessageCircle className="w-10 h-10 text-emerald-400 mx-auto" />
                <h4 className="text-base font-black text-white">IOIS Gaming Friends & Chat Hub</h4>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  दोस्तों से चैट करने, फोटो/वीडियो साझा करने और पार्टी ग्रुप बनाने के लिए पहले लॉगिन या ₹0 फ्री गेमर रजिस्ट्रेशन करें।
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLogin('login');
                    }}
                    className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
                  >
                    गेमर लॉगिन करें
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRegister(0);
                    }}
                    className="btn-3d-rainbow px-4 py-2 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    फ्री ज्वाइन (₹0)
                  </button>
                </div>
              </div>
            ))}

          {(resolvedPage === 'privacy-policy' ||
            resolvedPage === 'terms' ||
            resolvedPage === 'disclaimer' ||
            resolvedPage === 'about') && (
            <LegalPolicyPages
              activeTab={resolvedPage as 'about' | 'privacy-policy' | 'terms' | 'disclaimer'}
              currentUser={currentUser}
            />
          )}
        </div>

        {/* Popup Footer Bar */}
        <div className="px-4 py-2.5 bg-slate-900/90 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="flex items-center gap-1.5 text-amber-400 font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>IOIS GAMING ARENA • Coins, Voice Room & Multiplayer Hub</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white underline font-bold cursor-pointer"
          >
            विंडो बंद करें ✕
          </button>
        </div>
      </div>
    </div>
  );
};
