import React, { useEffect } from 'react';
import { PageType, UserProfile } from '../types';
import { 
  X, 
  Crown, 
  FileText, 
  GraduationCap, 
  CreditCard, 
  CloudSun, 
  Tv, 
  Film, 
  Scale, 
  Building2, 
  Briefcase, 
  Clock, 
  ShieldCheck, 
  ShieldAlert, 
  PhoneCall, 
  Sparkles, 
  Calculator,
  UserPlus,
  Maximize2,
  Image as ImageIcon,
  MessageCircle,
  MapPin,
  Gamepad2
} from 'lucide-react';

import { RtpsJaminServicesPage } from './RtpsJaminServicesPage';
import { WeatherPage } from './WeatherPage';
import { LiveNewsPage } from './LiveNewsPage';
import { EntertainmentChatPage } from './EntertainmentChatPage';
import { PanchangRashifalPage } from './PanchangRashifalPage';
import { MandiMarketPage } from './MandiMarketPage';
import { GovtSchemesPage } from './GovtSchemesPage';
import { JobAlertsPage } from './JobAlertsPage';
import { PlansGrid } from './PlansGrid';
import { PayoutCalculator } from './PayoutCalculator';
import { ParentsPortal } from './ParentsPortal';
import { StudentStudyPage } from './StudentStudyPage';
import { IDCardGenerator } from './IDCardGenerator';
import { RegistrationPortal } from './RegistrationPortal';
import { UserDashboard } from './UserDashboard';
import { AdminPanel } from './AdminPanel';
import { AssessmentPortal } from './AssessmentPortal';
import { LegalPolicyPages } from './LegalPolicyPages';
import { ContactFaq } from './ContactFaq';
import { PhotoCompressorTool } from './PhotoCompressorModal';
import { IoisChatHelpHub } from './IoisChatHelpHub';
import { GoogleMapsExplorer } from './GoogleMapsExplorer';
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
  onOpenIdCard: () => void;
  onOpenAiChat: () => void;
  onSelectPlanForRegister: (planId: number) => void;
  sponsorReferralId?: string;
  initialRoomTarget?: string | null;
  socialChatTarget?: {
    threadId?: string;
    targetUserId?: string;
    subTab?: 'chats' | 'groups' | 'friends' | 'discover';
  } | null;
  onRegisterSuccess: (user: UserProfile) => void;
  onUserUpdated?: (user: UserProfile) => void;
}

export const PagePopupModal: React.FC<PagePopupModalProps> = ({
  page,
  onClose,
  currentUser,
  onOpenLogin,
  onOpenRegister,
  onOpenSponsorAddMember,
  onOpenPublicProfile,
  onOpenDashboard,
  onOpenIdCard,
  onOpenAiChat,
  onSelectPlanForRegister,
  sponsorReferralId,
  initialRoomTarget,
  socialChatTarget,
  onRegisterSuccess,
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

  // Page Header Details based on requested page
  const getPageInfo = () => {
    switch (page) {
      case 'plans':
        return { title: '7 मास्टर प्लांस (IOIS 7 Master Plans)', subtitle: '₹10 से ₹999 तक के सभी प्लांस, 50% से 70% इंसेंटिव व अध्ययन संसाधन', icon: Crown, color: 'text-amber-400' };
      case 'rtps-services':
        return { title: 'RTPS व जमीन नागरिक सेवाएं (Land & Citizen Services)', subtitle: 'जाति, आय, निवास, जमीन दाखिल-खारिज, LPC व e-PAN डायरेक्ट आधिकारिक लिंक', icon: FileText, color: 'text-emerald-400' };
      case 'student-study':
        return { title: 'विद्यार्थी अध्ययन व NCERT पोर्टल (Student Study Hub)', subtitle: 'Class 1 से 12 तक NCERT नोट्स, फॉर्मूला शीट्स, बोनाफाइड सर्टिफिकेट व कंप्यूटर कोर्स', icon: GraduationCap, color: 'text-violet-400' };
      case 'idcard':
        return { title: 'डिजिटल ID कार्ड जनरेटर (Digital Smart ID Card)', subtitle: '256-Bit एन्क्रिप्टेड स्मार्ट पहचान पत्र, आगे-पीछे का प्रिव्यू व HD PNG डाउनलोड', icon: CreditCard, color: 'text-blue-400' };
      case 'calculator':
        return { title: 'इंसेंटिव व अर्निंग कैलकुलेटर (Payout Calculator)', subtitle: 'योजना अनुसार 50% से 70% दैनिक व मासिक रेफरल आय का लाइव सिमुलेटर', icon: Calculator, color: 'text-purple-400' };
      case 'weather':
        return { title: 'लाइव मौसम अलर्ट व 7-दिवसीय पूर्वानुमान (Live Weather)', subtitle: 'सटीक शहरवार तापमान, बादलों की स्थिति, वर्षा रडार व मौसम अलर्ट', icon: CloudSun, color: 'text-sky-400' };
      case 'news':
        return { title: 'लाइव 24x7 टीवी चैनल्स व ई-अखबार डायरेक्टरी (Live News & E-Papers)', subtitle: 'देश-दुनिया की ताजा खबरें, 6 प्रमुख टीवी लाइव स्ट्रीम व डिजिटल समाचार पत्र', icon: Tv, color: 'text-rose-500' };
      case 'entertainment':
      case 'entertainment-chat':
        return { title: 'मनोरंजन, लाइव चैट व फ्री AI टूल्स हब', subtitle: 'बिना Ads के वीडियो व प्लेलिस्ट प्लेयर, सदस्यों के साथ चैट और उपयोगी टूल्स', icon: Film, color: 'text-pink-400' };
      case 'panchang-rashifal':
        return { title: 'लाइव वैदिक घड़ी, दैनिक पंचांग व 12 राशि भविष्य', subtitle: 'सटीक भारतीय वैदिक पंचांग, शुभ मुहूर्त, राहु काल व 12 राशियों का लकी कलर व नंबर', icon: Clock, color: 'text-orange-400' };
      case 'mandi-market':
        return { title: 'कृषि उपज मंडी भाव व लाइव बुलियन मार्केट (Mandi & Bullion)', subtitle: 'प्रमुख फसलों के ताजा मंडी रेट और 22K/24K सोना व चांदी के लाइव भाव', icon: Scale, color: 'text-amber-400' };
      case 'govt-schemes':
        return { title: 'सरकारी योजनाएं व नागरिक कानून डायरेक्टरी (Govt Schemes)', subtitle: 'केंद्र व राज्य सरकार की प्रमुख कल्याणकारी योजनाएं, कानून अधिकार व डायरेक्ट लिंक्स', icon: Building2, color: 'text-teal-400' };
      case 'jobs':
        return { title: 'रोजगार समाचार, सरकारी व प्राइवेट जॉब अलर्ट (Job Alerts)', subtitle: 'नवीनतम सरकारी भर्तियां, एडमिट कार्ड, परीक्षा परिणाम व करियर मार्गदर्शन', icon: Briefcase, color: 'text-indigo-400' };
      case 'parents':
        return { title: 'अभिभावक सुरक्षा व सत्यापन (Parents Portal)', subtitle: '100% सुरक्षित डिजिटल वातावरण, NCERT पाठ्यक्रम व बाल सुरक्षा नीतियां', icon: ShieldCheck, color: 'text-emerald-400' };
      case 'assessment':
        return { title: 'कैरियर व प्लान असेसमेंट टेस्ट (Interview & Assessment)', subtitle: '2 मिनट का इंटरएक्टिव टेस्ट जो आपकी रुचि व लक्ष्य के अनुसार सही प्लान सुझाए', icon: Sparkles, color: 'text-yellow-400' };
      case 'admin':
        return { title: 'IOIS अधिकृत एडमिन कंसोल (Admin Panel)', subtitle: 'उपयोगकर्ता सत्यापन, पेआउट अप्रूवल, ऑडिट लॉग्स व सिस्टम सेटिंग्स', icon: ShieldAlert, color: 'text-red-400' };
      case 'contact':
        return { title: '24x7 हेल्पलाइन, सहायता व अक्सर पूछे जाने वाले सवाल (Contact & FAQ)', subtitle: 'आधिकारिक टेलीग्राम, ईमेल और समस्या समाधान', icon: PhoneCall, color: 'text-amber-400' };
      case 'about':
        return { title: 'हमारे बारे में (About Us) — IOIS राष्ट्रीय डिजिटल मिशन', subtitle: 'भारतीय ऑनलाइन आय सहयोग प्रणाली का परिचय, उद्देश्य, विज़न और टीम', icon: ShieldCheck, color: 'text-amber-400' };
      case 'privacy-policy':
      case 'terms':
      case 'disclaimer':
        return { title: 'नीति, नियम व अस्वीकरण (Legal & Policy Pages)', subtitle: 'Google AdSense, डिजिटल सुरक्षा व नागरिक अधिकारों का विवरण', icon: FileText, color: 'text-amber-300' };
      case 'register':
        return { title: 'नया सदस्य रजिस्ट्रेशन (Member Registration)', subtitle: '3 आसान चरणों में पंजीकरण पूर्ण करें और तुरंत डिजिटल ID कार्ड प्राप्त करें', icon: UserPlus, color: 'text-amber-400' };
      case 'photo-compressor':
        return { title: 'फोटो कंप्रेसर व रिसाइज़र (Smart Photo Resizer)', subtitle: 'सरकारी फॉर्म, RTPS व SSC हेतु 20KB, 50KB व 100KB में फोटो व सिग्नेचर कंप्रेस करें', icon: ImageIcon, color: 'text-pink-400' };
      case 'chat-help':
        return { title: 'IOIS CHAT & HELP', subtitle: '1:1 चैट, ग्रुप चैट, फोटो-वीडियो-लिंक शेयरिंग, फ्रेंड रिक्वेस्ट व @username प्रोफाइल नेटवर्क', icon: MessageCircle, color: 'text-emerald-400' };
      case 'maps-explorer':
        return { title: 'IOIS लोकेशन व केंद्र खोजक (Google Maps)', subtitle: 'भारत में शहर, पता व IOIS सहायता केंद्रों की लाइव लोकेशन खोजें', icon: MapPin, color: 'text-rose-400' };
      case 'gaming-club':
        return currentUser
          ? {
              title: 'IOIS GAMING INDIA — लाइव गेम्स व वॉइस रूम',
              subtitle: 'Who\'s the Spy, Space Werewolf, Ludo, Hide & Seek, Voice Room (Free ₹0)',
              icon: Gamepad2,
              color: 'text-sky-400',
            }
          : {
              title: 'IOIS GAMING INDIA — फ्री गेमिंग जॉइन / लॉगिन',
              subtitle: 'सिर्फ गेमिंग के लिए ₹0 फ्री रजिस्ट्रेशन करें या असली IOIS हेतु IOISPLATFORM.github.io पर जाएं',
              icon: Gamepad2,
              color: 'text-amber-400',
            };
      default:
        return { title: 'IOIS डिजिटल सेवा', subtitle: 'आधिकारिक डिजिटल सेवा पोर्टल', icon: Sparkles, color: 'text-amber-400' };
    }
  };

  const info = getPageInfo();
  const Icon = info.icon;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className={`border-2 rounded-2xl sm:rounded-3xl w-full ${
          page === 'gaming-club' && !currentUser ? 'max-w-2xl' : 'max-w-6xl'
        } max-h-[92vh] flex flex-col shadow-[0_20px_70px_rgba(0,0,0,0.8)] overflow-hidden transition-colors duration-200 ${
          page === 'gaming-club' ? 'ring-1 ring-amber-400/40' : ''
        }`}
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: page === 'gaming-club' ? 'var(--accent-color, #f59e0b)' : 'var(--btn-border)',
          color: 'var(--text-primary)',
        }}
      >
        {page === 'gaming-club' && (
          <div className="h-1.5 w-full shrink-0 bg-[linear-gradient(90deg,#f43f5e_0%,#f59e0b_25%,#10b981_50%,#0ea5e9_75%,#a855f7_100%)]" />
        )}
        
        {/* Sticky Popup Header with Icon, Title, and 3D Close Button */}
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
                page === 'gaming-club' && currentUser
                  ? 'logo-3d-box-rainbow border border-white/80'
                  : 'logo-3d-box border border-amber-400/80'
              }`}
            >
              <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${page === 'gaming-club' && currentUser ? 'text-black' : info.color}`} />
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
                  {page === 'gaming-club' && !currentUser ? '🔒 JOIN / LOGIN' : '● INSTANT ACTIVE'}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs truncate hidden xs:block opacity-85" style={{ color: 'var(--text-secondary)' }}>
                {info.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Register / Sponsor Add Member Action Button inside popup header */}
            {page !== 'register' && (
              currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSponsorAddMember?.(1);
                  }}
                  className="hidden md:flex btn-3d-gold px-3 py-1.5 rounded-xl text-xs font-black items-center gap-1.5 shadow cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>नया सदस्य जोड़ें</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenRegister(page === 'gaming-club' ? 0 : 1)}
                  className="flex btn-3d-gold px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black items-center gap-1 sm:gap-1.5 shadow cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>{page === 'gaming-club' ? 'फ्री ज्वाइन (₹0)' : 'ज्वाइन करें'}</span>
                </button>
              )
            )}

            {/* Instant 3D Close Button */}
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
          {page === 'plans' && (
            <PlansGrid
              currentUser={currentUser}
              onAskAI={onOpenAiChat}
              onSelectPlanForRegister={(planId) => {
                onClose();
                onSelectPlanForRegister(planId);
              }}
              onOpenSponsorAddMember={(planId) => {
                onClose();
                onOpenSponsorAddMember?.(planId);
              }}
            />
          )}

          {page === 'rtps-services' && (
            <RtpsJaminServicesPage />
          )}

          {page === 'student-study' && (
            <StudentStudyPage onAskAI={onOpenAiChat} />
          )}

          {page === 'idcard' && (
            <IDCardGenerator
              currentUser={currentUser}
              onOpenRegister={currentUser ? undefined : () => {
                onClose();
                onOpenRegister();
              }}
            />
          )}

          {page === 'calculator' && (
            <PayoutCalculator />
          )}

          {page === 'weather' && (
            <WeatherPage />
          )}

          {page === 'news' && (
            <LiveNewsPage
              currentUser={currentUser}
              onNavigate={(targetPage) => {
                // Stay inside popup modal or route
              }}
              onOpenRegister={(planId) => {
                onClose();
                onOpenRegister(planId);
              }}
              onOpenSponsorAddMember={(planId) => {
                onClose();
                onOpenSponsorAddMember?.(planId);
              }}
              onOpenAiChat={onOpenAiChat}
            />
          )}

          {(page === 'entertainment' || page === 'entertainment-chat') && (
            <EntertainmentChatPage
              currentUser={currentUser}
              onOpenLogin={() => {
                onClose();
                onOpenLogin('login');
              }}
              onNavigateToPlans={() => {
                // switch inside popup
              }}
            />
          )}

          {page === 'panchang-rashifal' && (
            <PanchangRashifalPage />
          )}

          {page === 'mandi-market' && (
            <MandiMarketPage />
          )}

          {page === 'govt-schemes' && (
            <GovtSchemesPage />
          )}

          {page === 'jobs' && (
            <JobAlertsPage
              currentUser={currentUser}
              onOpenRegister={() => {
                onClose();
                onOpenRegister();
              }}
              onOpenSponsorAddMember={() => {
                onClose();
                onOpenSponsorAddMember?.(1);
              }}
            />
          )}

          {page === 'parents' && (
            <ParentsPortal />
          )}

          {page === 'assessment' && (
            <AssessmentPortal onAskAI={onOpenAiChat} />
          )}

          {page === 'admin' && (
            <AdminPanel />
          )}

          {page === 'contact' && (
            <ContactFaq onAskAI={onOpenAiChat} />
          )}

          {page === 'photo-compressor' && (
            <PhotoCompressorTool />
          )}

          {page === 'maps-explorer' && (
            <GoogleMapsExplorer />
          )}

          {page === 'gaming-club' && (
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
                onOpenRegister(1);
              }}
              onOpenLogin={() => {
                onClose();
                onOpenLogin('login');
              }}
              onOpenPublicProfile={onOpenPublicProfile}
            />
          )}

          {page === 'chat-help' && (
            currentUser ? (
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
                <h4 className="text-base font-black text-white">IOIS CHAT & HELP सदस्य चैट हब</h4>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  मित्र जोड़ने, स्पॉन्सर से चैट करने, फोटो/वीडियो/लिंक साझा करने और ग्रुप बनाने के लिए कृपया पहले लॉगिन करें।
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
                    सदस्य लॉगिन करें
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRegister(1);
                    }}
                    className="btn-3d-rainbow px-4 py-2 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    नया रजिस्ट्रेशन
                  </button>
                </div>
              </div>
            )
          )}

          {(page === 'privacy-policy' || page === 'terms' || page === 'disclaimer' || page === 'about') && (
            <LegalPolicyPages
              activeTab={page as 'about' | 'privacy-policy' | 'terms' | 'disclaimer'}
              currentUser={currentUser}
              onOpenSponsorAddMember={(planId) => {
                onClose();
                onOpenSponsorAddMember?.(planId);
              }}
            />
          )}

          {page === 'register' && (
            currentUser ? (
              <div className="p-6 text-center space-y-4 bg-slate-900/80 rounded-2xl border border-amber-500/40">
                <UserPlus className="w-10 h-10 text-amber-400 mx-auto" />
                <h4 className="text-base font-black text-white">आप पहले से लॉगिन हैं ({currentUser.userId})</h4>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  यदि आप किसी नए व्यक्ति को अपने स्पॉन्सर ID के नीचे जोड़ना चाहते हैं, तो नीचे दिए बटन से स्पॉन्सर ऑनबोर्डिंग फॉर्म खोलें।
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSponsorAddMember?.(1);
                  }}
                  className="btn-3d-rainbow-special px-5 py-2.5 rounded-xl text-xs font-black text-black cursor-pointer"
                >
                  अपने स्पॉन्सर ID से नया सदस्य जोड़ें →
                </button>
              </div>
            ) : (
              <RegistrationPortal
                onRegisterSuccess={(user) => {
                  onClose();
                  onRegisterSuccess(user);
                }}
                onOpenLogin={() => {
                  onClose();
                  onOpenLogin('login');
                }}
                initialSponsorId={sponsorReferralId}
              />
            )
          )}
        </div>

        {/* Popup Footer Bar with Quick Tips */}
        <div className="px-4 py-2.5 bg-slate-900/90 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="flex items-center gap-1.5 text-amber-400 font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>IOIS इंस्टेंट विंडो • बिना पेज रीलोड के 0ms तुरंत एक्सेस</span>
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
