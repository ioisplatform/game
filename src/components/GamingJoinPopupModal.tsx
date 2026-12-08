import React, { useEffect, useState } from 'react';
import {
  X,
  Gamepad2,
  UserPlus,
  LogIn,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  AtSign,
  Phone,
  Lock,
  User,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  registerNewUserAsync,
  loginUserAsync,
  checkUsernameAvailableAsync,
  OFFICIAL_ROOT_SPONSOR_ID,
} from '../services/userService';
import { IoisOfficialLogo } from './IoisOfficialLogo';

interface GamingJoinPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile, actionTarget?: string | null) => void;
  initialTab?: 'register' | 'login';
  sponsorId?: string;
  targetLabel?: string | null;
  pendingTarget?: string | null;
}

export const GamingJoinPopupModal: React.FC<GamingJoinPopupModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialTab = 'register',
  sponsorId = '',
  targetLabel = null,
  pendingTarget = null,
}) => {
  const [tab, setTab] = useState<'register' | 'login'>(initialTab);

  // Register fields (₹0 Free Gaming-Only User)
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameState, setUsernameState] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [usernameMsg, setUsernameMsg] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setTab(initialTab);
    setErrorMsg('');
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Debounced live username check
  useEffect(() => {
    if (!isOpen || tab !== 'register') return;
    const cleaned = username.trim().toLowerCase().replace(/^@/, '');
    if (!cleaned) {
      setUsernameState('idle');
      setUsernameMsg('');
      return;
    }
    if (cleaned.length < 3) {
      setUsernameState('taken');
      setUsernameMsg('कम से कम 3 अक्षर का यूजरनेम लिखें');
      return;
    }
    setUsernameState('checking');
    const timer = setTimeout(() => {
      void checkUsernameAvailableAsync(cleaned).then((res) => {
        if (res.available) {
          setUsernameState('available');
          setUsernameMsg(`@${res.cleanUsername} उपलब्ध है`);
        } else {
          setUsernameState('taken');
          setUsernameMsg(res.error || 'यह यूजरनेम पहले से उपयोग में है');
        }
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [username, isOpen, tab]);

  if (!isOpen) return null;

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('कृपया अपना पूरा नाम दर्ज करें।');
      return;
    }
    const cleanUname = username.trim().toLowerCase().replace(/^@/, '');
    if (!cleanUname || cleanUname.length < 3) {
      setErrorMsg('कृपया अपना यूनिक @Username दर्ज करें (कम से कम 3 अक्षर)।');
      return;
    }
    if (usernameState === 'taken') {
      setErrorMsg(usernameMsg || 'यह @Username उपलब्ध नहीं है। दूसरा चुनें।');
      return;
    }
    if (mobileNumber.replace(/\D/g, '').length !== 10) {
      setErrorMsg('कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('दोनों पासवर्ड मेल नहीं खा रहे हैं।');
      return;
    }

    setSubmitting(true);
    try {
      const effectiveSponsor = (sponsorId || '').trim().toUpperCase() || OFFICIAL_ROOT_SPONSOR_ID;
      const newUser = await registerNewUserAsync({
        fullName: fullName.trim(),
        username: cleanUname,
        mobileNumber: mobileNumber.replace(/\D/g, ''),
        email: email.trim() || undefined,
        password,
        photoUrl: '',
        sponsorId: effectiveSponsor,
        selectedPlanId: 0,
        accountType: 'free_gamer',
        role: 'Free Gamer Member',
        paymentMode: 'FREE_GAMER_PASS',
      });
      onSuccess(newUser, pendingTarget);
    } catch (err: any) {
      setErrorMsg(err?.message || 'रजिस्ट्रेशन में त्रुटि आई। कृपया जांच कर पुनः प्रयास करें।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg('कृपया User ID / @Username / मोबाइल नंबर और पासवर्ड दर्ज करें।');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginUserAsync(loginIdentifier.trim(), loginPassword);
      if (!res.success || !res.user) {
        setErrorMsg(res.error || 'अमान्य लॉगिन विवरण। कृपया पुनः जांचें।');
        return;
      }
      onSuccess(res.user, pendingTarget);
    } catch (err: any) {
      setErrorMsg(err?.message || 'लॉगिन में समस्या आई।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-sky-400/60 bg-slate-950 text-white shadow-[0_24px_70px_rgba(14,165,233,0.35)] overflow-hidden">
        {/* Top Banner Header */}
        <div
          className="px-4 py-3.5 flex items-center justify-between gap-2 border-b border-white/10"
          style={{
            background:
              'linear-gradient(135deg, #0f172a 0%, #312e81 48%, #0284c7 100%)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <IoisOfficialLogo size={40} variant="badge" className="shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm sm:text-base font-black text-white truncate">
                  IOIS GAMING INDIA
                </h3>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 text-[9px] font-black shrink-0">
                  ₹0 FREE
                </span>
              </div>
              <p className="text-[11px] text-sky-200 truncate">
                {targetLabel
                  ? `"${targetLabel}" अनलॉक करने के लिए Gaming ID बनाएं`
                  : 'केवल गेमिंग व वॉइस रूम के लिए तुरंत जुड़ें'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-black/40 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Official Full IOIS Platform Notice (IOISPLATFORM.github.io) */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-emerald-500/15 border-b border-amber-400/30 flex items-center justify-between gap-2">
          <div className="text-[11px] leading-snug text-amber-100">
            <strong className="text-amber-300 block">असली IOIS प्लान्स व इनकम सिस्टम ज्वाइन करना चाहते हैं?</strong>
            <span className="text-[10px] text-slate-300">
              यहाँ केवल Gaming Registration (0 Coins से शुरुआत) है। फुल IOIS के लिए आधिकारिक साइट पर जाएं:
            </span>
          </div>
          <a
            href="https://ioisplatform.github.io"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black flex items-center gap-1 shrink-0 shadow transition"
          >
            <span>IOISPLATFORM.github.io</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Switch Tabs */}
        <div className="p-3 pb-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setErrorMsg('');
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'register'
                  ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Gaming Join (₹0)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg('');
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'login'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Player Login</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 max-h-[72vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {tab === 'register' ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-2.5">
              {/* Info Strip */}
              <div className="px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-between text-[11px] text-sky-200">
                <span className="flex items-center gap-1.5 font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>शुरुआती बैलेंस: 0 Coins</span>
                </span>
                <span className="text-emerald-300 font-black">Daily Rewards से बढ़ाएं</span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">पूरा नाम (Player Name) *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="उदा. राहुल शर्मा"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 text-xs sm:text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">यूनिक गेमर @Username *</label>
                <div className="relative">
                  <AtSign className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
                    placeholder="rahul_gamer99"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 text-xs sm:text-sm font-mono text-sky-200 outline-none"
                  />
                </div>
                {usernameMsg && (
                  <p
                    className={`mt-1 text-[10.5px] font-bold flex items-center gap-1 ${
                      usernameState === 'available'
                        ? 'text-emerald-400'
                        : usernameState === 'checking'
                        ? 'text-sky-300'
                        : 'text-rose-400'
                    }`}
                  >
                    {usernameState === 'available' && <CheckCircle2 className="w-3 h-3" />}
                    <span>{usernameMsg}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">मोबाइल नंबर (10 अंक) *</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 text-xs sm:text-sm font-mono text-white outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">ईमेल (वैकल्पिक)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="player@mail.com"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 text-xs sm:text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">पासवर्ड *</label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="कम से कम 6 अक्षर"
                      className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 text-xs sm:text-sm text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">पासवर्ड दोहराएं *</label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 text-xs sm:text-sm text-white outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-600 hover:brightness-110 text-white font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gaming Account बन रहा है...</span>
                  </>
                ) : (
                  <>
                    <Gamepad2 className="w-4 h-4" />
                    <span>फ्री गेमिंग ज्वाइन करें (₹0 • 0 Coins)</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">User ID / @Username / मोबाइल / ईमेल</label>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="उदा. @rahul_gamer99 या मोबाइल नंबर"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-xs sm:text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">पासवर्ड</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="अपना पासवर्ड दर्ज करें"
                    className="w-full px-3 pr-9 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-xs sm:text-sm text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>लॉगिन हो रहा है...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>लॉगिन करें और खेलें →</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
