import React, { useEffect } from 'react';
import {
  Crown,
  Gamepad2,
  LogIn,
  Mic,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';

interface GuestPortalPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFreeRegister: () => void;
  onOpenPaidRegister: () => void;
  onOpenLogin: () => void;
  onOpenGamingClub: () => void;
  onOpenPlans: () => void;
}

export const GuestPortalPopupModal: React.FC<GuestPortalPopupModalProps> = ({
  isOpen,
  onClose,
  onOpenFreeRegister,
  onOpenPaidRegister,
  onOpenLogin,
  onOpenGamingClub,
  onOpenPlans,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-welcome-popup-title"
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto overflow-x-hidden rounded-2xl sm:rounded-3xl border-2 shadow-[0_24px_80px_rgba(245,158,11,0.3)] transition-colors duration-200"
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: 'var(--accent-color)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Top Theme Accent Strip */}
        <div className="h-1.5 w-full bg-[linear-gradient(90deg,#f43f5e_0%,#f59e0b_25%,#10b981_50%,#0ea5e9_75%,#a855f7_100%)]" />

        {/* Top Bar */}
        <div
          className="px-4 sm:px-6 py-3.5 border-b flex items-center justify-between gap-3 transition-colors duration-200"
          style={{
            backgroundColor: 'var(--card-bg)',
            borderColor: 'var(--btn-border)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl logo-3d-box flex items-center justify-center shrink-0">
              <Gamepad2 className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="guest-welcome-popup-title"
                className="text-sm sm:text-base font-black leading-snug break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                IOIS डिजिटल पोर्टल · स्वागत है
              </h2>
              <p className="text-[11px] font-bold leading-snug break-words" style={{ color: 'var(--accent-color)' }}>
                रजिस्टर या लॉगिन करें · सभी सेवाएं व गेमिंग तुरंत शुरू करें
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-3d-ruby w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="पॉपअप बंद करें"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4">
          <div className="glass-card-premium p-3.5 sm:p-4 space-y-2 border-amber-500/40">
            <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0 text-amber-400" />
              <span>1-पेज क्विक प्रवेश गाइड (बिना लॉगिन विज़िटर के लिए)</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              अपना <strong className="text-emerald-300">100% फ्री गेमर खाता (₹0)</strong> बनाएं और तुरंत वॉइस पार्टी क्लब, मल्टीप्लेयर गेम्स (लूडो डाइस, क्विज़ बैटल, Tic-Tac-Toe) व लाइव रैंक सिस्टम का हिस्सा बनें — या लॉगिन व 7 मास्टर प्लान्स देखें।
            </p>
          </div>

          {/* 3D Jewel Highlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-950/80 to-slate-950 border border-emerald-500/40 shadow-md flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg logo-3d-box-emerald flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="font-black text-emerald-300">Free Gamer ₹0</div>
                <div className="text-[11px] text-slate-300">100 Coins + 50 XP बोनस</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-gradient-to-br from-sky-950/80 to-slate-950 border border-sky-500/40 shadow-md flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg logo-3d-box-blue flex items-center justify-center shrink-0">
                <Mic className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="font-black text-sky-300">8-Seat वॉइस क्लब</div>
                <div className="text-[11px] text-slate-300">लाइव चैट व पार्टी गिफ्ट्स</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-gradient-to-br from-amber-950/80 to-slate-950 border border-amber-500/40 shadow-md flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg logo-3d-box flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="font-black text-amber-300">लाइव रैंक व बैज</div>
                <div className="text-[11px] text-slate-300">हर जीत पर XP व लेवल अप</div>
              </div>
            </div>
          </div>

          {/* 3D Satrangi Action Buttons Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFreeRegister();
              }}
              className="btn-3d-rainbow-special w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer text-black leading-snug text-center"
            >
              <Zap className="w-4 h-4 shrink-0 text-black" />
              <span>Free Gamer बनें (₹0)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGamingClub();
              }}
              className="btn-3d-emerald w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer text-white leading-snug text-center"
            >
              <Gamepad2 className="w-4 h-4 shrink-0 text-white" />
              <span>Gaming Club देखें</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              className="btn-3d-gold w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer text-slate-950 leading-snug text-center"
            >
              <LogIn className="w-4 h-4 shrink-0 text-slate-950" />
              <span>पहले से खाता है? लॉगिन</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPaidRegister();
              }}
              className="btn-3d-silver w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer text-slate-950 leading-snug text-center"
            >
              <UserPlus className="w-4 h-4 shrink-0 text-slate-950" />
              <span>मेंबर रजिस्ट्रेशन (₹10+)</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-900/95 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPlans();
            }}
            className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-black cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>7 मास्टर प्लान्स देखें</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white font-bold cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>पोर्टल जारी रखें →</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuestPortalPopupModal;
