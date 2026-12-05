import React, { useState, useEffect } from 'react';
import { UserProfile, UserPrivacySettings, DEFAULT_PRIVACY_SETTINGS } from '../types';
import { PLANS, FREE_GAMER_PLAN, getPlanById } from '../data/plansData';
import {
  updateUserProfile,
  updateUserProfileAsync,
  checkUsernameAvailableAsync,
  sanitizeUpiId,
} from '../services/userService';
import { SmartFileUpload } from './SmartFileUpload';
import { 
  User, 
  Lock, 
  Edit3, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Phone, 
  Mail, 
  MapPin, 
  CreditCard, 
  ShieldCheck, 
  Sparkles, 
  Image as ImageIcon,
  Check,
  Award,
  ArrowRight,
  RefreshCw,
  X,
  Send,
  Layers
} from 'lucide-react';
import { PROFILE_FRAMES, getProfileFrameById, SHAPE_LABELS } from '../data/profileFramesData';

interface ProfileEditSectionProps {
  user: UserProfile;
  onUserUpdated: (updated: UserProfile) => void;
  isInitiallyEditing?: boolean;
  onOpenFrameStudio?: () => void;
}

// 6 High-Quality Professional Preset Avatars
const PRESET_AVATARS = [
  {
    label: 'प्रोफेशनल 1 (पुरुष)',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'प्रोफेशनल 2 (महिला)',
    url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'युवा लीडर',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'डिजिटल ट्रेनर',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'एग्जीक्यूटिव 1',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'विद्यार्थी एंबेसडर',
    url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&auto=format&fit=crop&q=80',
  },
];

// Quick Role Suggestions
const QUICK_ROLES = [
  'Supreme Master Partner',
  'Authorized Center Incharge',
  'Official State Reseller',
  'Verified Elite Member',
  'Senior Digital Trainer',
  'Student Ambassador',
  'Active Digital Learner',
];

export const ProfileEditSection: React.FC<ProfileEditSectionProps> = ({
  user,
  onUserUpdated,
  isInitiallyEditing = false,
  onOpenFrameStudio,
}) => {
  const [isEditing, setIsEditing] = useState<boolean>(isInitiallyEditing);
  
  // Editable State Fields
  const [fullName, setFullName] = useState<string>(user.fullName || '');
  const [username, setUsername] = useState<string>(user.username || '');
  const [usernameError, setUsernameError] = useState<string>('');
  const [usernameSuccess, setUsernameSuccess] = useState<string>('');
  const [isCheckingUsername, setIsCheckingUsername] = useState<boolean>(false);
  const [mobileNumber, setMobileNumber] = useState<string>(user.mobileNumber || '');
  const [email, setEmail] = useState<string>(user.email || '');
  const [address, setAddress] = useState<string>(user.address || '');
  const [emergencyContact, setEmergencyContact] = useState<string>(user.emergencyContact || '');
  const [telegramUsername, setTelegramUsername] = useState<string>(user.telegramUsername || '');
  const [payoutUpi, setPayoutUpi] = useState<string>(user.payoutUpi || '');
  const [sponsorId, setSponsorId] = useState<string>(user.sponsorId || '');
  const [selectedPlanId, setSelectedPlanId] = useState<number>(user.selectedPlanId ?? 1);
  const [role, setRole] = useState<string>(user.role || 'Verified Elite Member');
  const [password, setPassword] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>(user.photoUrl || '');
  const [googleDrivePhotoLink, setGoogleDrivePhotoLink] = useState<string>(user.googleDrivePhotoLink || '');
  const [selectedFrameId, setSelectedFrameId] = useState<string>(() => {
    try {
      return localStorage.getItem(`iois_user_frame_${user.userId}`) || user.profileFrameId || 'iois-spinning-orbit-rainbow';
    } catch {
      return user.profileFrameId || 'iois-spinning-orbit-rainbow';
    }
  });
  const [showInlineFramePicker, setShowInlineFramePicker] = useState<boolean>(false);
  const [inlineFrameFilter, setInlineFrameFilter] = useState<'all' | '16d' | '8d' | '4d' | 'shapes' | 'plan'>('all');

  // Privacy & Visibility Settings (Default: All personal details masked, unique ID always visible)
  const [privacySettings, setPrivacySettings] = useState<UserPrivacySettings>(() => {
    return user.privacySettings || DEFAULT_PRIVACY_SETTINGS;
  });

  // Payment Verification Updates
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState<string>(user.paymentScreenshotUrl || '');
  const [googleDrivePaymentLink, setGoogleDrivePaymentLink] = useState<string>(user.googleDrivePaymentLink || '');
  const [paymentUtr, setPaymentUtr] = useState<string>(user.paymentUtr || '');

  // UI state
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showPaymentFields, setShowPaymentFields] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Sync if prop user changes
  useEffect(() => {
    setFullName(user.fullName || '');
    setUsername(user.username || '');
    setUsernameError('');
    setUsernameSuccess('');
    setMobileNumber(user.mobileNumber || '');
    setEmail(user.email || '');
    setAddress(user.address || '');
    setEmergencyContact(user.emergencyContact || '');
    setTelegramUsername(user.telegramUsername || '');
    setPayoutUpi(user.payoutUpi || '');
    setSponsorId(user.sponsorId || '');
    setSelectedPlanId(user.selectedPlanId ?? 1);
    setRole(user.role || 'Verified Elite Member');
    setPassword('');
    setPhotoUrl(user.photoUrl || '');
    setGoogleDrivePhotoLink(user.googleDrivePhotoLink || '');
    setPaymentScreenshotUrl(user.paymentScreenshotUrl || '');
    setGoogleDrivePaymentLink(user.googleDrivePaymentLink || '');
    setPaymentUtr(user.paymentUtr || '');
    setPrivacySettings(user.privacySettings || DEFAULT_PRIVACY_SETTINGS);
    if (user.profileFrameId) {
      setSelectedFrameId(user.profileFrameId);
    }
  }, [user]);

  useEffect(() => {
    const syncFrameFromGlobal = () => {
      try {
        const stored = localStorage.getItem(`iois_user_frame_${user.userId}`);
        if (stored) setSelectedFrameId(stored);
      } catch {}
    };
    window.addEventListener('iois_user_frame_updated', syncFrameFromGlobal);
    return () => window.removeEventListener('iois_user_frame_updated', syncFrameFromGlobal);
  }, [user.userId]);

  useEffect(() => {
    if (!isEditing) return;
    const clean = username.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '');
    const currentUname = (user.username || '').trim().toLowerCase().replace(/^@/, '');
    if (!clean || clean === currentUname) {
      setUsernameError('');
      setUsernameSuccess(clean && clean === currentUname ? `✓ वर्तमान यूनिक यूजरनेम (@${clean})` : '');
      setIsCheckingUsername(false);
      return;
    }
    if (clean.length < 3) {
      setUsernameError('यूजरनेम कम से कम 3 अक्षरों का होना चाहिए');
      setUsernameSuccess('');
      return;
    }
    let active = true;
    setIsCheckingUsername(true);
    setUsernameError('');
    setUsernameSuccess('');
    const t = setTimeout(async () => {
      const res = await checkUsernameAvailableAsync(clean, user.userId);
      if (!active) return;
      setIsCheckingUsername(false);
      if (res.available) {
        setUsernameSuccess(res.message || `✓ @${clean} उपलब्ध है!`);
      } else {
        setUsernameError(res.error || `❌ @${clean} उपलब्ध नहीं है।`);
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [username, isEditing, user.userId, user.username]);

  const currentPlan = getPlanById(selectedPlanId);

  const handleCancel = () => {
    // Reset to user values
    setFullName(user.fullName || '');
    setUsername(user.username || '');
    setUsernameError('');
    setUsernameSuccess('');
    setMobileNumber(user.mobileNumber || '');
    setEmail(user.email || '');
    setAddress(user.address || '');
    setEmergencyContact(user.emergencyContact || '');
    setTelegramUsername(user.telegramUsername || '');
    setPayoutUpi(user.payoutUpi || '');
    setSponsorId(user.sponsorId || '');
    setSelectedPlanId(user.selectedPlanId ?? 1);
    setRole(user.role || 'Verified Elite Member');
    setPassword('');
    setPhotoUrl(user.photoUrl || '');
    setGoogleDrivePhotoLink(user.googleDrivePhotoLink || '');
    try {
      setSelectedFrameId(localStorage.getItem(`iois_user_frame_${user.userId}`) || user.profileFrameId || 'iois-spinning-orbit-rainbow');
    } catch {
      setSelectedFrameId(user.profileFrameId || 'iois-spinning-orbit-rainbow');
    }
    setPaymentScreenshotUrl(user.paymentScreenshotUrl || '');
    setGoogleDrivePaymentLink(user.googleDrivePaymentLink || '');
    setPaymentUtr(user.paymentUtr || '');
    setPrivacySettings(user.privacySettings || DEFAULT_PRIVACY_SETTINGS);
    setErrorMsg('');
    setIsEditing(false);
  };

  const handleInstantFrameApply = async (frameId: string) => {
    setSelectedFrameId(frameId);
    setErrorMsg('');
    try {
      localStorage.setItem(`iois_user_frame_${user.userId}`, frameId);
      window.dispatchEvent(new Event('iois_user_frame_updated'));
      const saved = await updateUserProfileAsync({ ...user, profileFrameId: frameId });
      onUserUpdated(saved);
      const chosen = getProfileFrameById(frameId);
      setSaveSuccessMsg(`✅ फ्रेम "${chosen.nameHi}" (${chosen.dimension}) प्रोफाइल और डिजिटल ID पर तुरंत लागू हो गया!`);
      setTimeout(() => setSaveSuccessMsg(''), 3500);
    } catch (err: any) {
      setErrorMsg(err?.message || 'फ्रेम अपडेट करने में समस्या आई।');
    }
  };

  const handleTogglePrivacy = (key: keyof UserPrivacySettings) => {
    const updatedSettings: UserPrivacySettings = {
      ...privacySettings,
      [key]: !privacySettings[key],
    };
    setPrivacySettings(updatedSettings);
    try {
      const updatedUser = updateUserProfile({
        ...user,
        privacySettings: updatedSettings,
      });
      if (updatedUser) {
        onUserUpdated(updatedUser);
        setSaveSuccessMsg('✅ प्राइवेसी सेटिंग्स तुरंत अपडेट हो गई!');
        setTimeout(() => setSaveSuccessMsg(''), 2500);
      }
    } catch (e) {
      console.warn('Privacy toggle update note:', e);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaveSuccessMsg('');

    // Form Validations
    if (!fullName.trim()) {
      setErrorMsg('कृपया अपना पूरा नाम दर्ज करें।');
      return;
    }

    const cleanMobileDigits = mobileNumber.replace(/\D/g, '');
    if (cleanMobileDigits.length < 10) {
      setErrorMsg('कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('कृपया वैध ईमेल आईडी दर्ज करें।');
      return;
    }

    const cleanUsername = username
      .trim()
      .toLowerCase()
      .replace(/^@+/, '')
      .replace(/[^a-z0-9_]/g, '');

    if (cleanUsername && (cleanUsername.length < 3 || cleanUsername.length > 20)) {
      setErrorMsg('यूनिक @Username 3 से 20 अक्षरों (a-z, 0-9, _) के बीच होना चाहिए।');
      return;
    }

    if (usernameError) {
      setErrorMsg(usernameError);
      return;
    }

    if (isCheckingUsername) {
      setErrorMsg('कृपया @Username की उपलब्धता जांच पूरी होने तक प्रतीक्षा करें।');
      return;
    }

    setIsSaving(true);

    try {
      const sanitizedUpi = sanitizeUpiId(payoutUpi);
      
      const trimmedNewPassword = password.trim();
      if (trimmedNewPassword && trimmedNewPassword.length < 4) {
        setErrorMsg('नया पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।');
        setIsSaving(false);
        return;
      }

      const { password: _existingPass, ...baseUserWithoutPass } = user;
      const updated: UserProfile = {
        ...baseUserWithoutPass,
        userId: user.userId, // Immutable
        username: cleanUsername || user.username || undefined,
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim(),
        address: address.trim(),
        emergencyContact: emergencyContact.trim() || undefined,
        telegramUsername: telegramUsername.trim() || undefined,
        payoutUpi: sanitizedUpi,
        sponsorId: sponsorId.trim().toUpperCase() || user.sponsorId || '',
        selectedPlanId,
        role: role.trim() || 'Verified Elite Member',
        ...(trimmedNewPassword ? { password: trimmedNewPassword } : {}),
        photoUrl: photoUrl || user.photoUrl,
        profileFrameId: selectedFrameId,
        googleDrivePhotoLink: googleDrivePhotoLink.trim() || undefined,
        paymentScreenshotUrl: paymentScreenshotUrl || user.paymentScreenshotUrl,
        googleDrivePaymentLink: googleDrivePaymentLink.trim() || user.googleDrivePaymentLink,
        paymentUtr: paymentUtr.trim() || user.paymentUtr,
        privacySettings,
      };

      const saved = await updateUserProfileAsync(updated);
      try {
        localStorage.setItem(`iois_user_frame_${user.userId}`, selectedFrameId);
        window.dispatchEvent(new Event('iois_user_frame_updated'));
      } catch {}
      setPassword('');
      setUsername(saved.username || cleanUsername || '');
      onUserUpdated(saved);
      setIsEditing(false);
      setSaveSuccessMsg('आपकी प्रोफाइल व संपूर्ण विवरण (फ्रेम सहित) सफलतापूर्वक सुरक्षित कर दिया गया है!');
      setTimeout(() => setSaveSuccessMsg(''), 5000);
    } catch (err: any) {
      setErrorMsg(err.message || 'प्रोफाइल अपडेट करते समय समस्या आई। कृपया पुनः प्रयास करें।');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5 text-xs animate-fadeIn">
      {/* Header & Edit Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-amber-400" />
            <h4 className="text-sm sm:text-base font-black text-white">
              सदस्य प्रोफाइल संपादन (Member Profile Studio)
            </h4>
          </div>
          <p className="text-[11px] text-slate-400">
            आप अपनी <strong className="text-amber-300">User ID</strong> के अलावा अपनी सभी जानकारी (नाम, मोबाइल, ईमेल, फोटो, पासवर्ड, प्लान, पद, UPI, स्पॉन्सर, पता आदि) कभी भी बदल सकते हैं।
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isEditing) {
              handleCancel();
            } else {
              setIsEditing(true);
            }
          }}
          className={`px-4 py-2 rounded-xl text-xs font-black border transition cursor-pointer flex items-center gap-1.5 shadow-sm shrink-0 ${
            isEditing
              ? 'bg-slate-850 text-slate-300 border-slate-700 hover:bg-slate-800'
              : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-400 hover:scale-[1.02]'
          }`}
        >
          {isEditing ? (
            <>
              <X className="w-3.5 h-3.5" />
              <span>संपादन रद्द करें (Cancel)</span>
            </>
          ) : (
            <>
              <Edit3 className="w-3.5 h-3.5" />
              <span>डिटेल्स एडिट करें (Edit Profile)</span>
            </>
          )}
        </button>
      </div>

      {/* Success Notification */}
      {saveSuccessMsg && (
        <div className="p-3.5 bg-emerald-950/90 border border-emerald-500/60 rounded-2xl text-emerald-300 text-xs flex items-center gap-2.5 shadow-lg animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="font-bold">{saveSuccessMsg}</span>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-3.5 bg-red-950/90 border border-red-500/60 rounded-2xl text-red-200 text-xs flex items-center gap-2.5 shadow-lg animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <span className="font-bold">{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        
        {/* SECTION 1: PERMANENT USER ID (IMMUTABLE & CLEARLY HIGHLIGHTED) */}
        <div className="p-4 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 rounded-2xl border-2 border-amber-500/50 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">
                आधिकारिक स्थायी पहचान पत्र
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-black flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> NON-EDITABLE
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-xl sm:text-2xl font-black text-amber-300 font-mono tracking-wider">
                {user.userId}
              </div>
              {user.username && (
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 font-mono font-bold text-xs">
                  @{user.username}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300">
              यह कोड सिस्टम डेटाबेस व सुरक्षा रिकॉर्ड में स्थायी है। इसके अलावा बाकी सभी विवरण (और आपका यूनिक @username) आप नीचे बदल सकते हैं।
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-[11px] font-semibold">
              सक्रिय स्थिति: <strong className="text-emerald-400 uppercase">{user.paymentStatus}</strong>
            </span>
          </div>
        </div>

        {/* SECTION 2: PHOTO, AVATAR & 3D/4D/8D/16D FRAME EDITING */}
        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-slate-200 font-black flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>प्रोफाइल फोटो व 3D/4D/8D/16D फ्रेम स्टूडियो</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInlineFramePicker((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  showInlineFramePicker
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                    : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-amber-500/40'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{showInlineFramePicker ? 'फ्रेम पैनल बंद करें' : 'फ्रेम बदलें (Change Frame)'}</span>
              </button>
              {onOpenFrameStudio && (
                <button
                  type="button"
                  onClick={onOpenFrameStudio}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 text-[11px] font-black flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>फुल स्टूडियो ({PROFILE_FRAMES.length})</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            {/* Current Photo Preview with Snug 3D/4D/8D/16D Live Frame */}
            {(() => {
              const frameDef = getProfileFrameById(selectedFrameId);
              const shapeInfo = SHAPE_LABELS[frameDef.shape];
              const isCircle = frameDef.shape === 'circle';
              const previewSrc = (photoUrl || user.photoUrl)?.trim() || PRESET_AVATARS[0].url;
              return (
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div
                    onClick={() => setShowInlineFramePicker((prev) => !prev)}
                    className={`relative p-[3px] flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 frame-bezel-tight ${
                      isCircle ? 'rounded-full' : ''
                    } ${frameDef.cssClass || 'frame-iois-spinning-orbit-rainbow'}`}
                    title={`${frameDef.nameHi} (${frameDef.dimension}) — फ्रेम बदलने के लिए क्लिक करें`}
                  >
                    <div
                      className={`w-20 h-20 sm:w-24 sm:h-24 overflow-hidden bg-slate-900 shadow-2xl relative z-10 ring-1 ring-white/20 ${
                        isCircle ? 'rounded-full' : ''
                      }`}
                    >
                      <img
                        src={previewSrc}
                        alt={fullName}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    {frameDef.badgeIcon && (
                      <span className="absolute -bottom-1 -left-1 z-20 w-6 h-6 rounded-full bg-slate-950/95 border border-amber-400 text-[11px] flex items-center justify-center shadow pointer-events-none">
                        {frameDef.badgeIcon}
                      </span>
                    )}
                    <span className="absolute -top-1 -right-1 z-20 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[8.5px] font-black border border-slate-950 shadow pointer-events-none">
                      {frameDef.dimension}
                    </span>
                  </div>
                  <div className="text-center text-[10.5px] text-slate-300 font-semibold max-w-[160px] truncate">
                    <span>{shapeInfo.icon}</span>{' '}
                    <span className="text-amber-300">{frameDef.nameHi}</span>
                  </div>
                </div>
              );
            })()}

            <div className="flex-1 space-y-2.5 w-full">
              {isEditing ? (
                <>
                  <SmartFileUpload
                    label="कंप्यूटर / फोन से नया फोटो अपलोड करें"
                    sublabel="गैलरी से चुनें या कैमरा से सीधे फोटो लें"
                    fileValue={photoUrl}
                    driveLinkValue={googleDrivePhotoLink}
                    onFileChange={setPhotoUrl}
                    onDriveLinkChange={setGoogleDrivePhotoLink}
                  />

                  {/* 1-Click Avatar Selection */}
                  <div className="pt-1">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1.5">
                      या 1-क्लिक में कोई आधिकारिक अवतार चुनें:
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {PRESET_AVATARS.map((av, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPhotoUrl(av.url)}
                          className={`w-9 h-9 rounded-xl overflow-hidden border-2 transition cursor-pointer hover:scale-110 ${
                            photoUrl === av.url ? 'border-amber-400 ring-2 ring-amber-400/50 scale-105' : 'border-slate-700 opacity-80 hover:opacity-100'
                          }`}
                          title={av.label}
                        >
                          <img src={av.url} alt={av.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2 text-slate-300 text-xs bg-slate-900/60 border border-slate-800/80 rounded-xl p-3">
                  <p>
                    आप ऊपर दिए <strong className="text-amber-300">"फ्रेम बदलें"</strong> बटन से अपना लाइव 3D/4D/8D/16D फ्रेम कभी भी 1-क्लिक में बदल सकते हैं।
                  </p>
                  <p className="text-[11px] text-slate-400">
                    फोटो, नाम, @username, मोबाइल या बैंक/UPI विवरण बदलने के लिए ऊपर दाईं ओर <strong className="text-amber-300">"डिटेल्स एडिट करें"</strong> पर क्लिक करें।
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Inline Frame Selector Drawer inside Profile Details */}
          {showInlineFramePicker && (
            <div className="pt-3 border-t border-slate-800 space-y-3 animate-fadeIn">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                {[
                  { id: 'all', label: `सभी (${PROFILE_FRAMES.length})` },
                  { id: '16d', label: '16D क्वांटम' },
                  { id: '8d', label: '8D होलो' },
                  { id: '4d', label: '4D ग्लो' },
                  { id: 'shapes', label: 'अलग शेप्स' },
                  { id: 'plan', label: '7 प्लान VIP' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInlineFrameFilter(tab.id as typeof inlineFrameFilter)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                      inlineFrameFilter === tab.id
                        ? 'bg-amber-400 text-slate-950 font-black'
                        : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                {PROFILE_FRAMES.filter((f) => {
                  if (inlineFrameFilter === 'all') return true;
                  if (inlineFrameFilter === '16d') return f.dimension === '16D';
                  if (inlineFrameFilter === '8d') return f.dimension === '8D';
                  if (inlineFrameFilter === '4d') return f.dimension === '4D';
                  if (inlineFrameFilter === 'shapes') return f.shape !== 'circle';
                  if (inlineFrameFilter === 'plan') return f.id.includes('plan-');
                  return true;
                }).map((f) => {
                  const isActive = selectedFrameId === f.id;
                  const isCirc = f.shape === 'circle';
                  const previewImg = (photoUrl || user.photoUrl)?.trim() || PRESET_AVATARS[0].url;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => void handleInstantFrameApply(f.id)}
                      className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center gap-2 ${
                        isActive
                          ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50'
                          : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div
                        className={`relative p-[2.5px] flex items-center justify-center frame-bezel-tight ${
                          isCirc ? 'rounded-full' : ''
                        } ${f.cssClass || f.effectClass}`}
                      >
                        <div className={`w-12 h-12 overflow-hidden bg-slate-950 relative z-10 ${isCirc ? 'rounded-full' : ''}`}>
                          <img src={previewImg} alt={f.name} className="w-full h-full object-cover object-top" />
                        </div>
                      </div>
                      <div className="w-full">
                        <div className="text-[10.5px] font-black text-white truncate">{f.nameHi}</div>
                        <div className="text-[9.5px] text-slate-400 font-semibold">
                          {SHAPE_LABELS[f.shape].icon} {f.dimension} {isActive ? '· सक्रिय' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* SECTION 3: PERSONAL INFORMATION GRID */}
        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
          <h5 className="font-black text-white flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span>व्यक्तिगत विवरण (Personal Details)</span>
          </h5>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Full Name */}
            <div>
              <label className="block text-slate-300 font-bold mb-1">
                पूरा नाम (Full Name) <span className="text-red-400">*</span>:
              </label>
              <input
                type="text"
                disabled={!isEditing}
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="जैसे: राहुल कुमार"
                className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2.5 outline-none transition ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />
            </div>

            {/* Unique Login @Username */}
            <div>
              <label className="block text-slate-300 font-bold mb-1 flex items-center justify-between">
                <span>यूनिक लॉगिन यूजरनेम (@Username):</span>
                <span className="text-[10px] text-cyan-300 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
                  लॉगिन व लिंक हेतु यूनिक
                </span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-mono font-bold pointer-events-none">@</span>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  placeholder="उदा. rahul_kumar"
                  className={`w-full bg-slate-900 border text-cyan-300 rounded-xl pl-8 pr-8 py-2.5 outline-none font-mono lowercase transition ${
                    isEditing
                      ? usernameError
                        ? 'border-red-500 focus:border-red-400'
                        : 'border-cyan-500/70 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400'
                      : 'border-slate-800 opacity-80 cursor-not-allowed'
                  }`}
                />
                {isCheckingUsername && (
                  <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin absolute right-3 top-3" />
                )}
              </div>
              {isEditing && usernameError && (
                <p className="text-[10.5px] text-red-400 mt-1 font-bold">{usernameError}</p>
              )}
              {isEditing && !usernameError && usernameSuccess && (
                <p className="text-[10.5px] text-emerald-400 mt-1 font-bold">{usernameSuccess}</p>
              )}
            </div>

            {/* Mobile / WhatsApp Number */}
            <div>
              <label className="block text-slate-300 font-bold mb-1 flex items-center justify-between">
                <span>मोबाइल / WhatsApp <span className="text-red-400">*</span>:</span>
                <span className="text-[10px] text-slate-400 font-normal">10 अंक</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="tel"
                  disabled={!isEditing}
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="9876543210"
                  className={`w-full bg-slate-900 border text-white rounded-xl pl-9 pr-3 py-2.5 outline-none font-mono transition ${
                    isEditing 
                      ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                      : 'border-slate-800 opacity-80 cursor-not-allowed'
                  }`}
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-slate-300 font-bold mb-1">
                ईमेल आईडी (Email) <span className="text-red-400">*</span>:
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="email"
                  disabled={!isEditing}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`w-full bg-slate-900 border text-white rounded-xl pl-9 pr-3 py-2.5 outline-none transition ${
                    isEditing 
                      ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                      : 'border-slate-800 opacity-80 cursor-not-allowed'
                  }`}
                />
              </div>
            </div>

            {/* Alternate / Emergency Contact */}
            <div>
              <label className="block text-slate-300 font-bold mb-1">
                वैकल्पिक / आपातकालीन नंबर (Alternate Mobile):
              </label>
              <input
                type="tel"
                disabled={!isEditing}
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="उदा. 9523218765 (वैकल्पिक)"
                className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2.5 outline-none font-mono transition ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />
            </div>

            {/* Telegram Username or Link (Optional) */}
            <div>
              <label className="block text-slate-300 font-bold mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-sky-400" />
                  <span>Telegram Username / Link:</span>
                </span>
                <span className="text-[10px] text-sky-400 font-bold bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/30">
                  ऐच्छिक (Optional)
                </span>
              </label>
              <input
                type="text"
                disabled={!isEditing}
                value={telegramUsername}
                onChange={(e) => setTelegramUsername(e.target.value)}
                placeholder="उदा. @username या t.me/username"
                className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2.5 outline-none transition ${
                  isEditing 
                    ? 'border-sky-500/70 focus:border-sky-400 focus:ring-1 focus:ring-sky-400' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />
            </div>

            {/* Address / City / State */}
            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-bold mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span>शहर, जिला व राज्य (Address / Location):</span>
              </label>
              <input
                type="text"
                disabled={!isEditing}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="उदा. पटना, बिहार - 800001"
                className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2.5 outline-none transition ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: SECURITY & PASSWORD (EASY VIEW & CHANGE) */}
        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="font-black text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>पासवर्ड व सुरक्षा (Password & Access PIN)</span>
            </h5>
            <span className="text-[10px] text-slate-400">सीधे यहीं से नया पासवर्ड सेट कर सकते हैं</span>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">
              नया लॉगिन पासवर्ड (बदलना हो तो लिखें):
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                disabled={!isEditing}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEditing ? 'नया पासवर्ड बदलना हो तो लिखें (अन्यथा खाली छोड़ें)' : '🔒 पासवर्ड सुरक्षित (Encrypted)'}
                className={`w-full bg-slate-900 border text-white rounded-xl pl-3 pr-10 py-2.5 outline-none font-mono transition ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-400 hover:text-white cursor-pointer transition"
                title={showPassword ? 'पासवर्ड छुपाएं' : 'पासवर्ड देखें'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-amber-400" />}
              </button>
            </div>
            {isEditing && (
              <p className="text-[10px] text-slate-400 mt-1">
                नया पासवर्ड कम से कम 4 अक्षरों का रखें। यदि पासवर्ड नहीं बदलना है, तो इसे खाली छोड़ दें।
              </p>
            )}
          </div>
        </div>

        {/* SECTION 5: PLAN SELECTION & ROLE / DESIGNATION (FULL FREEDOM) */}
        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="font-black text-white flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>IOIS प्लान व पदवी (Active Plan & Role Designation)</span>
            </h5>
            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              {currentPlan.percentage}% इंसेंटिव
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Plan Selector */}
            <div>
              <label className="block text-slate-300 font-bold mb-1">
                सक्रिय प्लान (IOIS Plan):
              </label>
              <select
                disabled={!isEditing}
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(Number(e.target.value))}
                className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2.5 outline-none transition cursor-pointer font-bold ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 text-amber-300' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed text-white'
                }`}
              >
                <option value={FREE_GAMER_PLAN.id} className="bg-slate-900 text-emerald-300">
                  {FREE_GAMER_PLAN.code} - {FREE_GAMER_PLAN.name} (₹0 • 100% Free Gamer)
                </option>
                {PLANS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                    {p.code} - {p.name} (₹{p.price}) • {p.percentage}% पेआउट (₹{p.instantPayout})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400 mt-1">
                प्लान बदलने पर डिजिटल ID कार्ड और इंसेंटिव स्लैब तुरंत उसी अनुसार अपडेट हो जाएगा।
              </p>
            </div>

            {/* Role / Designation */}
            <div>
              <label className="block text-slate-300 font-bold mb-1">
                सदस्यता पद / भूमिका (Member Role / Title):
              </label>
              <input
                type="text"
                disabled={!isEditing}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="उदा. Supreme Master Partner"
                className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2.5 outline-none font-bold transition ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 text-amber-300' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />

              {/* Quick Role Suggestions when editing */}
              {isEditing && (
                <div className="flex items-center gap-1.5 flex-wrap pt-2">
                  <span className="text-[10px] text-slate-400 font-semibold">सुझाव:</span>
                  {QUICK_ROLES.slice(0, 4).map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`text-[9px] px-2 py-0.5 rounded-lg border transition cursor-pointer ${
                        role === r
                          ? 'bg-amber-400 text-slate-950 font-black border-amber-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/60'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 6: PAYOUT UPI & SPONSOR ID (EDITABLE WITH LIVE ASSIST) */}
        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
          <h5 className="font-black text-white flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-amber-400" />
            <span>पेआउट UPI व स्पॉन्सर रेफरल कोड (Payout & Referral Setup)</span>
          </h5>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Payout UPI ID */}
            <div>
              <label className="block text-amber-300 font-bold mb-1 flex items-center justify-between">
                <span>पेआउट प्राप्ति UPI ID (PhonePe/GPay):</span>
                <span className="text-[10px] text-emerald-400 font-bold">सीधा बैंक ट्रांसफर</span>
              </label>
              <input
                type="text"
                disabled={!isEditing}
                maxLength={50}
                value={payoutUpi}
                onChange={(e) => setPayoutUpi(e.target.value.replace(/\s+/g, '').slice(0, 50))}
                placeholder="उदा. 8877490845@spicepay या name@okhdfcbank"
                className={`w-full bg-slate-900 border text-amber-300 rounded-xl px-3 py-2.5 outline-none font-mono font-bold transition ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />
              <p className="text-[10px] text-slate-400 mt-1">
                आपके सभी रेफरल इंसेंटिव (50% से 70%) बिना किसी देरी के इसी UPI ID पर भेजे जाते हैं।
              </p>
            </div>

            {/* Sponsor ID */}
            <div>
              <label className="block text-slate-300 font-bold mb-1 flex items-center justify-between">
                <span>स्पॉन्सर / गाइड ID (Sponsor Code):</span>
                <span className="text-[10px] text-amber-400 font-bold">परिवर्तन योग्य</span>
              </label>
              <input
                type="text"
                disabled={!isEditing}
                value={sponsorId}
                onChange={(e) => setSponsorId(e.target.value.trim().toUpperCase())}
                placeholder="उदा. IOIS999VK01"
                className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2.5 outline-none font-mono font-bold transition ${
                  isEditing 
                    ? 'border-amber-500/70 focus:border-amber-400 focus:ring-1 focus:ring-amber-400' 
                    : 'border-slate-800 opacity-80 cursor-not-allowed'
                }`}
              />
              <p className="text-[10px] text-slate-400 mt-1">
                यदि रजिस्ट्रेशन के समय स्पॉन्सर कोड गलत दर्ज हो गया था, तो आप इसे यहाँ सही कर सकते हैं।
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 7: OPTIONAL PAYMENT PROOF UPDATE */}
        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-300 font-bold">
              पेमेंट सत्यापन रसीद व UTR नंबर (Payment Proof & UTR):
            </span>
            <button
              type="button"
              onClick={() => setShowPaymentFields(!showPaymentFields)}
              className="text-amber-400 hover:text-amber-300 text-[11px] font-bold underline cursor-pointer"
            >
              {showPaymentFields ? 'छुपाएं (Hide)' : 'रसीद व UTR अपडेट करें (Update Proof)'}
            </button>
          </div>

          {showPaymentFields && (
            <div className="space-y-3 pt-2 border-t border-slate-800 animate-fadeIn">
              <div>
                <label className="block text-slate-300 font-bold mb-1">
                  12-अंकों का UTR / ट्रांजैक्शन नंबर:
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={paymentUtr}
                  onChange={(e) => setPaymentUtr(e.target.value.trim())}
                  placeholder="उदा. 4239XXXXXXXX"
                  className={`w-full bg-slate-900 border text-white rounded-xl px-3 py-2 outline-none font-mono ${
                    isEditing ? 'border-amber-500/70' : 'border-slate-800 opacity-80'
                  }`}
                />
              </div>

              {isEditing && (
                <SmartFileUpload
                  label="नया पेमेंट स्क्रीनशॉट अपलोड करें"
                  sublabel="यदि आपने नया पेमेंट किया है तो उसकी रसीद यहाँ संलग्न करें"
                  fileValue={paymentScreenshotUrl}
                  driveLinkValue={googleDrivePaymentLink}
                  onFileChange={setPaymentScreenshotUrl}
                  onDriveLinkChange={setGoogleDrivePaymentLink}
                />
              )}
            </div>
          )}
        </div>

        {/* SECTION 7.5: PRIVACY & VISIBILITY CONTROLS */}
        <div className="p-4 sm:p-5 bg-slate-950 rounded-2xl border-2 border-amber-500/40 space-y-3.5 shadow-md">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <h5 className="font-black text-white text-xs sm:text-sm">
                डिजिटल पहचान पत्र व प्रोफ़ाइल गोपनीयता सेटिंग्स (Privacy & Visibility)
              </h5>
            </div>
            <span className="text-[10px] text-amber-400 font-mono font-bold bg-slate-900 px-2 py-0.5 rounded-lg border border-amber-500/30">
              User ID हमेशा दृश्यमान रहेगी
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
            <span>
              ℹ️ <strong>डिफ़ॉल्ट नियम:</strong> आपका असली फोटो, पूरा नाम, यूजरनेम, प्लान व राज्य पब्लिक रहता है। केवल मोबाइल, ईमेल और UPI सुरक्षित (मास्क्ड) रहते हैं। आप नीचे किसी भी विकल्प को 1-क्लिक में चालू/बंद कर सकते हैं।
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* 1. Profile Photo */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">🖼️ व्यक्तिगत फ़ोटो (Photo)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showPhoto ?? true ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {privacySettings.showPhoto ?? true ? 'सार्वजनिक (असली फोटो दिखेगी)' : 'सुरक्षित (आधिकारिक मेम्बर शील्ड)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showPhoto')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showPhoto ?? true ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* 2. Full Name */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">👤 पूरा नाम (Full Name)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showFullName ?? true ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {privacySettings.showFullName ?? true ? 'सार्वजनिक (पूरा दिखेगा)' : 'सुरक्षित / मास्क्ड (उदा. R**** K****)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showFullName')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showFullName ?? true ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* 3. Username */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">🏷️ यूजरनेम (@username)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showUsername ?? true ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {privacySettings.showUsername ?? true ? 'सार्वजनिक (हैंडल दिखेगा)' : 'छिपा हुआ (केवल ID)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showUsername')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showUsername ?? true ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* 4. Plan & Badge */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">👑 एक्टिव प्लान (Plan)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showPlan ?? true ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {privacySettings.showPlan ?? true ? 'सार्वजनिक (प्लान नाम व बैज)' : 'सामान्य सदस्य'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showPlan')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showPlan ?? true ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* 5. Mobile Number */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">📱 मोबाइल नंबर (Mobile Number)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showMobile ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {privacySettings.showMobile ? 'सार्वजनिक' : '🔒 सुरक्षित (उदा. +91 ******1234)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showMobile')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showMobile ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* 6. Email */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">✉️ ईमेल पता (Email)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showEmail ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {privacySettings.showEmail ? 'सार्वजनिक' : '🔒 सुरक्षित (उदा. r***@***.com)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showEmail')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showEmail ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* 7. Payout UPI */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">💳 पेआउट UPI ID (Payout UPI)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showUpi ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {privacySettings.showUpi ? 'सार्वजनिक' : '🔒 सुरक्षित (उदा. 88****45@upi)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showUpi')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showUpi ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {/* 8. Location / State */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs font-bold text-white block">📍 स्थान / राज्य (Location)</span>
                <span className={`text-[10px] font-bold block ${privacySettings.showLocation ?? true ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {privacySettings.showLocation ?? true ? 'सार्वजनिक (राज्य दिखेगा)' : 'सुरक्षित (भारत - सुरक्षित)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePrivacy('showLocation')}
                className={`w-12 h-6 rounded-full transition cursor-pointer p-0.5 flex items-center shrink-0 ${
                  privacySettings.showLocation ?? true ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md" />
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 8: BOTTOM ACTION BAR */}
        {isEditing && (
          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[11px] text-amber-300 font-bold text-center sm:text-left">
              🔒 सुरक्षित सत्यापन: सभी परिवर्तन तत्काल आपके खाते और डिजिटल ID पर लागू होंगे।
            </span>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
              >
                रद्द करें (Cancel)
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-xs uppercase flex items-center justify-center gap-2 transition cursor-pointer shadow-lg active:scale-95 disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>सेव हो रहा है...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>परिवर्तन सुरक्षित करें (Save Profile)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </form>
    </div>
  );
};
