import React, { useState } from 'react';
import { PageType, UserProfile } from '../types';
import { 
  Crown, 
  UserPlus, 
  CreditCard, 
  ShieldCheck, 
  Sparkles,
  ArrowRight, 
  CheckCircle2, 
  LogIn,
  BookOpen,
  LayoutDashboard,
  MessageCircle,
  Gamepad2,
  Mic
} from 'lucide-react';
import { HomeHeaderWatch } from './HomeHeaderWatch';
import { FestiveHomeSlider } from './FestiveHomeSlider';
import { PlansGrid } from './PlansGrid';
import { lazyWithRetry } from '../utils/lazyWithRetry';
const IoisExplainerGuideModal = lazyWithRetry(() =>
  import('./IoisExplainerGuideModal').then((m) => ({ default: m.IoisExplainerGuideModal }))
);
import { AdminHomePhotoPopup } from './AdminHomePhotoPopup';

interface HomePageDashboardProps {
  currentUser?: UserProfile | null;
  onNavigate: (page: PageType) => void;
  onOpenLogin: () => void;
  onOpenAiChat: () => void;
  onOpenRegister?: (planId?: number) => void;
  onOpenSponsorAddMember?: (planId?: number) => void;
  onOpenChatHelp?: () => void;
  onOpenDashboard?: () => void;
  onOpenIdCard?: () => void;
  onSelectPlanForRegister?: (planId: number) => void;
  onOpenFestivalWelcome?: () => void;
  onOpenPopupPage?: (page: PageType) => void;
  onOpenFestivalModal?: () => void;
  onOpenRashifalModal?: () => void;
  onOpenPhotoCompressor?: () => void;
  suppressHomePopup?: boolean;
}

export const HomePageDashboard: React.FC<HomePageDashboardProps> = ({
  currentUser,
  onNavigate,
  onOpenLogin,
  onOpenAiChat,
  onOpenRegister,
  onOpenSponsorAddMember,
  onOpenChatHelp,
  onOpenDashboard,
  onOpenIdCard,
  onSelectPlanForRegister,
  onOpenFestivalWelcome,
  onOpenPopupPage,
  onOpenFestivalModal,
  onOpenRashifalModal,
  onOpenPhotoCompressor,
  suppressHomePopup = false,
}) => {
  const [isExplainerModalOpen, setIsExplainerModalOpen] = useState<boolean>(false);

  return (
    <div className="space-y-6 sm:space-y-8 w-full max-w-6xl mx-auto px-1 sm:px-2">
      
      {/* 0. ADMIN CELEBRATION & PHOTO POPUP SYSTEM: ONLY RENDERS WHEN ADMIN SETS PHOTO/MSG OR ON REAL-TIME FESTIVALS */}
      <AdminHomePhotoPopup
        currentUser={currentUser}
        onNavigate={onNavigate}
        onOpenRegister={onOpenRegister}
        onOpenSponsorAddMember={onOpenSponsorAddMember}
        onOpenIdCard={onOpenIdCard}
        location="home"
        suppressAutoOpen={suppressHomePopup}
      />

      {/* 1. IOIS CLOCK & VEDIC DUAL TIME WATCH (DIRECTLY BELOW HEADER) */}
      <section className="w-full">
        <HomeHeaderWatch
          currentUser={currentUser}
          onNavigate={onNavigate}
          onOpenLogin={onOpenLogin}
          onOpenRegister={onOpenRegister}
          onOpenSponsorAddMember={onOpenSponsorAddMember}
          onOpenChatHelp={onOpenChatHelp}
          onOpenDashboard={onOpenDashboard}
          onOpenIdCard={onOpenIdCard}
          onOpenFestivalModal={onOpenFestivalModal}
          onOpenRashifalModal={onOpenRashifalModal}
          onOpenPhotoCompressor={onOpenPhotoCompressor}
          onOpenAiChat={onOpenAiChat}
        />
      </section>

      {/* 1.5 SLIDER SYSTEM 1: LIVE FESTIVE & MISSION BANNER CAROUSEL */}
      <section className="w-full">
        <FestiveHomeSlider
          onNavigate={onNavigate}
          onOpenRegister={onOpenRegister}
          onOpenFestivalWelcome={onOpenFestivalWelcome}
        />
      </section>

      {/* 2. IOIS PLATFORM KE 7 MASTER PLANS (DIRECTLY BELOW CLOCK) */}
      {/* ₹10 to ₹999 with 50% to 70% instant daily incentives and instant selection for registration */}
      <section className="w-full">
        <PlansGrid
          currentUser={currentUser}
          onAskAI={(q) => onOpenAiChat()}
          onSelectPlanForRegister={onSelectPlanForRegister || onOpenRegister}
          onOpenSponsorAddMember={onOpenSponsorAddMember}
        />
      </section>

      {/* 2.2 IOIS PLAY INDIA (₹0 FREE GAMER) & 3D SATRANGI PARTY CLUB LAUNCHER */}
      <section
        className="w-full p-4 sm:p-6 rounded-2xl sm:rounded-3xl border-2 border-amber-400/50 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 keep-dark text-white shadow-[0_18px_50px_rgba(99,102,241,0.28)]"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-black text-amber-300 flex items-center gap-2">
              <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>100% Free Gamer (₹0) · 8-सीट लाइव वॉइस व 4 रूम थीम्स</span>
            </div>
            <h3 className="text-base sm:text-xl font-black text-rainbow-glow-3d flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="truncate">IOIS PLAY INDIA — 3D Satrangi Games, Voice &amp; Party Club</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
              बिना किसी फीस (₹0) के Free Gamer जुड़ें और <strong className="text-emerald-300">Draw &amp; Guess</strong>, <strong className="text-sky-300">Who&apos;s the Spy</strong>, <strong className="text-pink-300">Mic Grab Karaoke</strong>, <strong className="text-amber-300">Space Werewolf</strong>, Ludo व Gobang खेलकर Level, Rank और XP बढ़ाएं।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!currentUser && (
              <button
                type="button"
                onClick={() => {
                  if (onSelectPlanForRegister) onSelectPlanForRegister(0);
                  else if (onOpenRegister) onOpenRegister(0);
                  else onNavigate('register');
                }}
                className="btn-3d-emerald px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm text-white whitespace-nowrap transition cursor-pointer shadow-md"
              >
                Free Gamer बनें (₹0)
              </button>
            )}
            <button
              type="button"
              onClick={() => (onOpenPopupPage ? onOpenPopupPage('gaming-club') : onNavigate('gaming-club'))}
              className="btn-3d-rainbow px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm text-black whitespace-nowrap transition cursor-pointer shadow-lg"
            >
              🎮 IOIS PLAY INDIA खोलें →
            </button>
          </div>
        </div>
      </section>

      {/* 2.5 IOIS AUR ISME KYA-KYA SHAMIL HAI - SHORT INTRODUCTION */}
      <section 
        className="w-full p-4 sm:p-6 rounded-2xl sm:rounded-3xl border transition-all shadow-lg text-left"
        style={{
          backgroundColor: 'var(--card-bg, #0f172a)',
          borderColor: 'var(--btn-border, #334155)',
          color: 'var(--text-primary, #ffffff)'
        }}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-amber-500/20 text-amber-400">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-black" style={{ color: 'var(--text-primary, #ffffff)' }}>
                  IOIS प्लेटफॉर्म में क्या-क्या शामिल है? (Short Introduction)
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>
                  मात्र ₹10 से ₹999 में लाइफटाइम एक्सेस व संपूर्ण डिजिटल सुविधाएं
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsExplainerModalOpen(true)}
              className="text-[11px] text-amber-500 hover:text-amber-400 font-bold underline cursor-pointer"
            >
              विस्तार से पढ़ें ➔
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 text-xs">
            <div className="p-2.5 rounded-xl border flex items-start gap-2" style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}>
              <span className="text-amber-400 font-black text-sm">👑</span>
              <div>
                <strong className="block font-black text-[11px] sm:text-xs" style={{ color: 'var(--text-primary, #ffffff)' }}>7 मास्टर प्लान्स</strong>
                <span className="text-[10px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>50% से 70% दैनिक इंसेंटिव (₹7 से ₹499 पेआउट)</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl border flex items-start gap-2" style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}>
              <span className="text-sky-400 font-black text-sm">🪪</span>
              <div>
                <strong className="block font-black text-[11px] sm:text-xs" style={{ color: 'var(--text-primary, #ffffff)' }}>डिजिटल ID कार्ड</strong>
                <span className="text-[10px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>256-Bit एन्क्रिप्टेड स्मार्ट पहचान पत्र व QR सत्यापन</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl border flex items-start gap-2" style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}>
              <span className="text-violet-400 font-black text-sm">📚</span>
              <div>
                <strong className="block font-black text-[11px] sm:text-xs" style={{ color: 'var(--text-primary, #ffffff)' }}>विद्यार्थी शिक्षा हब</strong>
                <span className="text-[10px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>Class 1-12 NCERT नोट्स, सूत्र व कंप्यूटर कोर्स</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl border flex items-start gap-2" style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}>
              <span className="text-emerald-400 font-black text-sm">🏛️</span>
              <div>
                <strong className="block font-black text-[11px] sm:text-xs" style={{ color: 'var(--text-primary, #ffffff)' }}>RTPS व जमीन गाइड</strong>
                <span className="text-[10px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>जाति, आय, निवास, दाखिल-खारिज व e-PAN</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl border flex items-start gap-2" style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}>
              <span className="text-pink-400 font-black text-sm">🖼️</span>
              <div>
                <strong className="block font-black text-[11px] sm:text-xs" style={{ color: 'var(--text-primary, #ffffff)' }}>फोटो कंप्रेसर 20-50KB</strong>
                <span className="text-[10px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>ऑनलाइन फॉर्म हेतु फोटो व सिग्नेचर रिसाइज़र</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl border flex items-start gap-2" style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}>
              <span className="text-yellow-400 font-black text-sm">🌤️</span>
              <div>
                <strong className="block font-black text-[11px] sm:text-xs" style={{ color: 'var(--text-primary, #ffffff)' }}>पंचांग, राशिफल व मौसम</strong>
                <span className="text-[10px]" style={{ color: 'var(--text-secondary, #94a3b8)' }}>दैनिक 12 राशिफल, शुभ मुहूर्त व जॉब अलर्ट्स 24x7</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 5-TO-10 SECOND VISITOR CLARITY CARD (WHAT IS IOIS & WHAT TO DO NEXT) */}
      <section 
        className="w-full p-4 sm:p-6 rounded-2xl sm:rounded-3xl border-2 transition-all shadow-xl text-left"
        style={{
          backgroundColor: 'var(--card-bg, #0f172a)',
          borderColor: 'var(--btn-border, #334155)',
          color: 'var(--text-primary, #ffffff)'
        }}
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase">
                ⚡ 5 सेकंड परिचय (Quick Overview)
              </span>
              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>100% पारदर्शी, सुरक्षित व आधिकारिक</span>
              </span>
            </div>

            <h2 className="text-base sm:text-xl font-black leading-snug">
              IOIS क्या है और आपको आगे क्या करना है?
            </h2>

            <p className="text-xs sm:text-sm leading-relaxed opacity-90" style={{ color: 'var(--text-secondary, #cbd5e1)' }}>
              <strong>भारतीय ऑनलाइन आय सहयोग प्रणाली</strong> — ₹10 से ₹999 में से अपना पसंदीदा प्लान चुनें, तुरंत 256-Bit डिजिटल ID कार्ड प्राप्त करें और प्रत्येक डायरेक्ट रेफरल पर <strong>50% से 70% तक त्वरित दैनिक इंसेंटिव</strong> सीधे अपने UPI खाते में पाएं।
            </p>

            {/* 3 Step Action Blueprint */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
              <div 
                className="p-2 rounded-xl border flex items-center gap-2" 
                style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}
              >
                <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0">1</span>
                <span><strong>1. प्लान चुनें:</strong> ₹10 से ₹999</span>
              </div>
              <div 
                className="p-2 rounded-xl border flex items-center gap-2" 
                style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}
              >
                <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0">2</span>
                <span><strong>2. ID कार्ड पाएं:</strong> तुरंत जनरेट</span>
              </div>
              <div 
                className="p-2 rounded-xl border flex items-center gap-2" 
                style={{ backgroundColor: 'var(--surface-bg, #020617)', borderColor: 'var(--btn-border, #334155)' }}
              >
                <span className="w-5 h-5 rounded-full bg-emerald-400 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0">3</span>
                <span><strong>3. कमाई शुरू:</strong> 50%-70% आय</span>
              </div>
            </div>
          </div>

          {/* Quick Call to Action Buttons */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 w-full md:w-auto shrink-0">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenSponsorAddMember?.(1)}
                  className="btn-3d-rainbow-special px-5 py-2.5 rounded-xl font-black text-xs text-black shadow-md flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-black" />
                  <span>नया सदस्य जोड़ें (My Sponsor)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenChatHelp ? onOpenChatHelp() : onNavigate('chat-help')}
                  className="btn-3d-gold px-5 py-2.5 rounded-xl font-black text-xs text-slate-950 shadow-md flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-slate-950" />
                  <span>IOIS CHAT & HELP</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="btn-3d-silver px-5 py-2.5 rounded-xl font-black text-xs text-slate-950 shadow-md flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 text-slate-950" />
                  <span>मेरा डैशबोर्ड</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenRegister) onOpenRegister(1);
                    else onNavigate('register');
                  }}
                  className="btn-3d-rainbow-special px-5 py-2.5 rounded-xl font-black text-xs text-black shadow-md flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-black" />
                  <span>नया रजिस्ट्रेशन (Join Now)</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="btn-3d-silver px-5 py-2.5 rounded-xl font-black text-xs text-slate-950 shadow-md flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-slate-950" />
                  <span>सदस्य लॉगिन (Login)</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsExplainerModalOpen(true)}
              className="px-4 py-2 rounded-xl text-[10.5px] font-bold border transition text-center hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--btn-surface, #1e293b)',
                borderColor: 'var(--btn-border, #475569)',
                color: 'var(--primary-accent, #f59e0b)'
              }}
            >
              📖 2 मिनट में विस्तार से समझें ➔
            </button>
          </div>
        </div>
      </section>

      {/* Comprehensive IOIS Explainer Modal Popup */}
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
