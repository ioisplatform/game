import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Image as ImageIcon,
  Lock,
  QrCode,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { AvatarPreset, GamerProgressClient } from '../../types/playHub';
import {
  AVATAR_PRESET_CHOICES,
  COUNTRY_OPTIONS,
  FRIEND_PRICE_TAGS,
  LUCKY_ID_CATALOG,
  getCountryFlag,
} from '../../data/playCountries';
import { AvatarCharacter, DEFAULT_AVATAR } from './PlayArtworks';
import { DEFAULT_AVATAR_SVG } from '../../utils/defaultAvatar';
import { getAuthHeaders, updateUserProfile } from '../../services/userService';
import { openExternalUrlSafe } from '../../utils/safeExternalLink';
import { soundFx } from '../../utils/soundFx';

export type EditProfileSubView =
  | 'menu'
  | 'nickname'
  | 'lucky_id'
  | 'qr_card'
  | 'region'
  | 'signature'
  | 'title'
  | 'profile_style';

interface GamerEditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  playerStats?: Partial<GamerProgressClient> | null;
  initialSubView?: EditProfileSubView;
  onUpdated: (updatedUser: UserProfile, updatedProgress?: GamerProgressClient) => void;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const YEARS = Array.from({ length: 48 }, (_, i) => 1966 + i);

const AVAILABLE_TITLES = [
  'Rookie Gamer',
  'All Eyes On',
  'Popular Idol',
  'Shining King',
  'Soulmate Star',
  'KBC Coins Master',
  'Voice Party Star',
  'High Noble',
  'Collection Master',
];

export const GamerEditProfileModal: React.FC<GamerEditProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  playerStats,
  initialSubView = 'menu',
  onUpdated,
}) => {
  const [subView, setSubView] = useState<EditProfileSubView>(initialSubView);
  const [showAvatarSheet, setShowAvatarSheet] = useState(false);
  const [showBirthdaySheet, setShowBirthdaySheet] = useState(false);
  const [showPriceTagSheet, setShowPriceTagSheet] = useState(false);
  const [showProfileStyleSheet, setShowProfileStyleSheet] = useState(
    initialSubView === 'profile_style'
  );

  const [nickname, setNickname] = useState(playerStats?.fullName || currentUser.fullName || '');
  const [signature, setSignature] = useState(
    playerStats?.signature || currentUser.signature || playerStats?.bio || currentUser.bio || ''
  );
  const [country, setCountry] = useState(playerStats?.country || currentUser.country || 'India');
  const [birthday, setBirthday] = useState(playerStats?.birthday || currentUser.dob || '2006-12-13');
  const [priceTagFlowers, setPriceTagFlowers] = useState<number>(
    Number(playerStats?.priceTagFlowers ?? currentUser.priceTagFlowers ?? 0)
  );
  const [friendRequiresGift, setFriendRequiresGift] = useState<boolean>(
    Boolean(playerStats?.friendRequiresGift ?? currentUser.friendRequiresGift)
  );
  const [activeTitle, setActiveTitle] = useState<string>(
    playerStats?.activeTitle || currentUser.activeTitle || ''
  );
  const [profileStyle, setProfileStyle] = useState<'avatar_only' | 'show_second' | 'show_first'>(
    playerStats?.profileStyle || currentUser.profileStyle || 'show_second'
  );
  const [photoUrl, setPhotoUrl] = useState<string>(playerStats?.photoUrl || currentUser.photoUrl || '');
  const [avatarPreset, setAvatarPreset] = useState<AvatarPreset>(
    playerStats?.avatarPreset || DEFAULT_AVATAR
  );
  const [luckyId, setLuckyId] = useState<string>(
    playerStats?.luckyId || currentUser.luckyId || ''
  );
  const [ownedLuckyIds, setOwnedLuckyIds] = useState<string[]>(
    playerStats?.ownedLuckyIds || ['272874', '777788']
  );

  // Birthday wheel state
  const [bY, bM, bD] = (birthday || '2006-12-13').split('-').map((n) => Number(n));
  const [wheelDay, setWheelDay] = useState<number>(bD >= 1 && bD <= 31 ? bD : 13);
  const [wheelMonth, setWheelMonth] = useState<number>(bM >= 1 && bM <= 12 ? bM : 12);
  const [wheelYear, setWheelYear] = useState<number>(bY >= 1966 && bY <= 2013 ? bY : 2006);

  // Price tag draft
  const [draftPriceTag, setDraftPriceTag] = useState<number>(priceTagFlowers);
  const [draftRequiresGift, setDraftRequiresGift] = useState<boolean>(friendRequiresGift);

  // Region search
  const [countrySearch, setCountrySearch] = useState('');

  // QR data URL
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const albumInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSubView(initialSubView === 'profile_style' ? 'menu' : initialSubView);
    setShowProfileStyleSheet(initialSubView === 'profile_style');
    setStatusMsg(null);
  }, [isOpen, initialSubView]);

  const displayId = luckyId || currentUser.userId;
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://ioisplatform.github.io';
  const profileShareUrl = `${origin}/?u=${encodeURIComponent(
    currentUser.username ? currentUser.username : currentUser.userId
  )}`;

  useEffect(() => {
    if (!isOpen || subView !== 'qr_card') return;
    QRCode.toDataURL(profileShareUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [isOpen, subView, profileShareUrl]);

  const maxDay = useMemo(() => new Date(wheelYear, wheelMonth, 0).getDate(), [wheelYear, wheelMonth]);
  const safeWheelDay = Math.min(wheelDay, maxDay);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_OPTIONS;
    return COUNTRY_OPTIONS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  if (!isOpen) return null;

  const persistSetup = async (patch: Record<string, any>, successLabel?: string) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/gaming/profile-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: currentUser.userId, ...patch }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'अपडेट करने में समस्या आई।');
      }
      const nextUser = updateUserProfile({
        ...currentUser,
        ...(patch.fullName ? { fullName: patch.fullName } : {}),
        ...(patch.birthday ? { dob: patch.birthday } : {}),
        ...(patch.country ? { country: patch.country } : {}),
        ...(patch.signature !== undefined
          ? { signature: patch.signature, bio: patch.signature || currentUser.bio }
          : {}),
        ...(patch.photoUrl ? { photoUrl: patch.photoUrl } : {}),
        ...(patch.priceTagFlowers !== undefined ? { priceTagFlowers: patch.priceTagFlowers } : {}),
        ...(patch.friendRequiresGift !== undefined
          ? { friendRequiresGift: patch.friendRequiresGift }
          : {}),
        ...(patch.activeTitle !== undefined ? { activeTitle: patch.activeTitle } : {}),
        ...(patch.profileStyle ? { profileStyle: patch.profileStyle } : {}),
        gamerStats: data.progress
          ? { ...(currentUser.gamerStats || {}), ...data.progress }
          : currentUser.gamerStats,
      });
      soundFx.pop();
      if (successLabel) setStatusMsg({ type: 'ok', text: successLabel });
      onUpdated(nextUser, data.progress);
      return true;
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'सेव करने में त्रुटि आई।' });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSelectLuckyId = async (targetLuckyId: string) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/gaming/lucky-id/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId: currentUser.userId, luckyId: targetLuckyId }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Lucky ID सेट नहीं हो सका।');
      }
      setLuckyId(data.luckyId || '');
      if (data.progress?.ownedLuckyIds) setOwnedLuckyIds(data.progress.ownedLuckyIds);
      const nextUser = updateUserProfile({
        ...currentUser,
        luckyId: data.luckyId || '',
        gamerStats: data.progress
          ? { ...(currentUser.gamerStats || {}), ...data.progress }
          : currentUser.gamerStats,
      });
      soundFx.win();
      setStatusMsg({
        type: 'ok',
        text: data.luckyId
          ? `✅ Lucky ID ${data.luckyId} सक्रिय हो गया!`
          : '✅ Original IOIS ID सक्रिय हो गई!',
      });
      onUpdated(nextUser, data.progress);
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Lucky ID अपडेट विफल।' });
    } finally {
      setBusy(false);
    }
  };

  const handlePhotoChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setStatusMsg({ type: 'err', text: 'कृपया 3MB से कम आकार की फोटो चुनें।' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        setShowAvatarSheet(false);
        await persistSetup({ photoUrl: reader.result }, '✅ नई प्रोफाइल फोटो सेव हो गई!');
      }
    };
    reader.readAsDataURL(file);
  };

  const genderLabel =
    (playerStats?.gender || currentUser.gender || '').toLowerCase() === 'female' ? 'Female' : 'Male';
  const level = Number(playerStats?.level ?? currentUser.gamerStats?.level ?? 1);
  const priceLabel = priceTagFlowers === 0 ? '0 Flowers (Free)' : `${priceTagFlowers} Flowers 🌸`;

  return (
    <div
      className="fixed inset-0 z-[1090] bg-black/75 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[92dvh] rounded-[28px] bg-white text-slate-900 shadow-2xl overflow-hidden flex flex-col relative">
        {/* TOP HEADER */}
        <div className="shrink-0 px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            {subView !== 'menu' ? (
              <button
                type="button"
                onClick={() => setSubView('menu')}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h3 className="text-base font-black text-slate-900 leading-snug break-words">
              {subView === 'menu' && 'Edit Profile'}
              {subView === 'nickname' && 'Nickname'}
              {subView === 'signature' && 'Signature'}
              {subView === 'lucky_id' && 'My ID & Lucky ID'}
              {subView === 'qr_card' && 'QR Code Contact Card'}
              {subView === 'region' && 'Country / Region'}
              {subView === 'title' && 'Achievement Title'}
            </h3>
          </div>

          {subView === 'nickname' ? (
            <button
              type="button"
              disabled={busy || !nickname.trim()}
              onClick={async () => {
                const ok = await persistSetup({ fullName: nickname.trim() }, '✅ Nickname अपडेट हो गया!');
                if (ok) setSubView('menu');
              }}
              className="text-sm font-black text-sky-500 hover:text-sky-600 disabled:opacity-40 cursor-pointer"
            >
              Confirm
            </button>
          ) : subView === 'signature' ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const ok = await persistSetup({ signature: signature.trim() }, '✅ Signature सेव हो गया!');
                if (ok) setSubView('menu');
              }}
              className="text-sm font-black text-sky-500 hover:text-sky-600 disabled:opacity-40 cursor-pointer"
            >
              Confirm
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {statusMsg && (
          <div
            className={`mx-4 mt-3 px-3 py-2 rounded-xl text-xs font-bold text-center ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* MAIN MENU VIEW (Screenshot 10) */}
        {subView === 'menu' && (
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-4">
            {/* Avatar Row */}
            <button
              type="button"
              onClick={() => setShowAvatarSheet(true)}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Avatar</span>
              <div className="flex items-center gap-2">
                <AvatarCharacter
                  preset={avatarPreset}
                  photoUrl={photoUrl || undefined}
                  name={nickname || currentUser.fullName}
                  size={44}
                  preferAvatar={!photoUrl}
                />
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Nickname */}
            <button
              type="button"
              onClick={() => setSubView('nickname')}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Nickname</span>
              <div className="flex items-center gap-1.5 text-sm text-slate-500 font-semibold min-w-0 text-right">
                <span className="leading-snug break-words">{nickname || currentUser.fullName}</span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            </button>

            {/* User ID / Lucky ID */}
            <button
              type="button"
              onClick={() => setSubView('lucky_id')}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">User ID</span>
              <div className="flex items-center gap-1.5 text-sm text-slate-500 font-mono">
                <span>{displayId}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* QR Code Contact Card */}
            <button
              type="button"
              onClick={() => setSubView('qr_card')}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">QR Code Contact Card</span>
              <div className="flex items-center gap-1.5 text-slate-500">
                <QrCode className="w-4 h-4" />
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Profile Style */}
            <button
              type="button"
              onClick={() => setShowProfileStyleSheet(true)}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Profile Display Style</span>
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-600">
                <span>
                  {profileStyle === 'avatar_only'
                    ? 'Avatar Only'
                    : profileStyle === 'show_first'
                    ? '3D First Page'
                    : '3D Second Page'}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Gender (Locked once set) */}
            <div className="w-full py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-slate-800">Gender</span>
              <span className="text-sm text-slate-400 font-semibold inline-flex items-center gap-1">
                {genderLabel} <Lock className="w-3 h-3" />
              </span>
            </div>

            {/* Birthday */}
            <button
              type="button"
              onClick={() => setShowBirthdaySheet(true)}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Birthday</span>
              <div className="flex items-center gap-1.5 text-sm text-slate-500 tabular-nums">
                <span>{birthday || 'Select Date'}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Region */}
            <button
              type="button"
              onClick={() => setSubView('region')}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Region</span>
              <div className="flex items-center gap-1.5 text-sm text-slate-600 font-semibold">
                <span>
                  {getCountryFlag(country)} {country}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Signature */}
            <button
              type="button"
              onClick={() => setSubView('signature')}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Signature</span>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 min-w-0 text-right">
                <span className="leading-snug break-words">{signature || 'Write a cool bio...'}</span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            </button>

            {/* Price Tag */}
            <button
              type="button"
              onClick={() => {
                setDraftPriceTag(priceTagFlowers);
                setDraftRequiresGift(friendRequiresGift);
                setShowPriceTagSheet(true);
              }}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Price Tag</span>
              <div className="flex items-center gap-1.5 text-sm text-slate-500 font-semibold">
                <span>{priceLabel}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Title */}
            <button
              type="button"
              onClick={() => setSubView('title')}
              className="w-full py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
            >
              <span className="text-sm font-bold text-slate-800">Title</span>
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600">
                <span>{activeTitle || 'Select Title'}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Level Row */}
            <div className="w-full py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-slate-800">Level</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-600 text-xs font-black tabular-nums">
                Lv.{level} · {playerStats?.rankTitle || 'Rookie Gamer'}
              </span>
            </div>
          </div>
        )}

        {/* NICKNAME SUBPAGE (Screenshot 12) */}
        {subView === 'nickname' && (
          <div className="p-5 flex-1 space-y-3">
            <div className="relative bg-slate-100 rounded-2xl px-4 py-3 flex items-center gap-2">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={32}
                placeholder="Enter your nickname..."
                autoFocus
                className="flex-1 bg-transparent text-sm font-bold text-slate-900 outline-none"
              />
              {nickname && (
                <button
                  type="button"
                  onClick={() => setNickname('')}
                  className="w-5 h-5 rounded-full bg-slate-400 text-white text-xs flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400">
              आपका Nickname वॉइस रूम, KBC हॉटसीट और प्रोफाइल कार्ड पर दिखेगा।
            </p>
          </div>
        )}

        {/* SIGNATURE SUBPAGE */}
        {subView === 'signature' && (
          <div className="p-5 flex-1 space-y-3">
            <textarea
              rows={3}
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              maxLength={140}
              placeholder="अपना मूड, शायरी या गेमिंग टैगलाइन लिखें..."
              className="w-full rounded-2xl bg-slate-100 p-3.5 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-sky-400 resize-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {[
                'Ready to play KBC & Voice Party! 🏆',
                'Music lover 🎵 | Friends welcome ✨',
                'Always smiling & positive vibes 💫',
                'Looking for Squad Mates & Besties 🎮',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSignature(preset)}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-sky-50 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MY ID / LUCKY ID LIBRARY (Screenshot 13) */}
        {subView === 'lucky_id' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-400">Original ID</div>
                <div className="text-xl font-black text-slate-900 font-mono">{currentUser.userId}</div>
              </div>
              <button
                type="button"
                disabled={busy || !luckyId}
                onClick={() => void handleSelectLuckyId('')}
                className={`px-4 py-1.5 rounded-full text-xs font-black cursor-pointer ${
                  !luckyId
                    ? 'bg-sky-50 text-sky-600 border border-sky-200'
                    : 'bg-sky-500 text-white hover:bg-sky-600'
                }`}
              >
                {!luckyId ? 'Using' : 'Use Original'}
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-black text-slate-500 uppercase tracking-wider">
                My Lucky ID Collection
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {LUCKY_ID_CATALOG.map((item) => {
                  const isOwned = ownedLuckyIds.includes(item.id);
                  const isActive = luckyId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl bg-gradient-to-r ${item.gradient} text-white shadow-md flex items-center justify-between gap-3`}
                    >
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded-full bg-white/25 text-[10px] font-black">
                          {item.tier}
                        </span>
                        <div className="text-2xl font-black tracking-wider font-mono mt-1">
                          ID {item.label}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || isActive}
                        onClick={() => void handleSelectLuckyId(item.id)}
                        className={`px-4 py-2 rounded-full text-xs font-black cursor-pointer shrink-0 transition ${
                          isActive
                            ? 'bg-white text-slate-900'
                            : 'bg-black/35 hover:bg-black/50 text-white border border-white/40'
                        }`}
                      >
                        {isActive ? 'Using ✓' : isOwned ? 'Equip' : `${item.costCoins} IOIS Coins`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* QR CODE CONTACT CARD (Screenshot 14) */}
        {subView === 'qr_card' && (
          <div className="flex-1 overflow-y-auto bg-gradient-to-b from-sky-100 via-white to-slate-50 p-4 space-y-4">
            <div className="rounded-3xl bg-white shadow-lg border border-sky-100 overflow-hidden">
              <div className="h-44 bg-gradient-to-br from-sky-300 via-cyan-200 to-indigo-200 flex items-center justify-center relative">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={nickname || currentUser.fullName}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = DEFAULT_AVATAR_SVG;
                    }}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <AvatarCharacter
                    preset={avatarPreset}
                    name={nickname || currentUser.fullName}
                    size={128}
                    preferAvatar
                  />
                )}
              </div>

              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="text-lg font-black text-slate-900 leading-snug break-words">
                    {nickname || currentUser.fullName}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 font-mono">
                    <span>ID:{displayId}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(displayId).catch(() => {});
                        setCopiedId(true);
                        setTimeout(() => setCopiedId(false), 1800);
                      }}
                      className="text-sky-500 hover:text-sky-600 cursor-pointer"
                    >
                      {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <div className="text-[11px] font-bold text-slate-400">
                    Scan QR code to add me as a friend on IOIS Play
                  </div>
                </div>

                {/* Real Scannable QR with Centered Mini Avatar */}
                <div className="relative w-24 h-24 rounded-2xl border border-slate-200 bg-white p-1 shrink-0 shadow-sm flex items-center justify-center">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Profile QR" className="w-full h-full rounded-xl" />
                  ) : (
                    <QrCode className="w-12 h-12 text-slate-400" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-6 h-6 rounded-full border-2 border-white overflow-hidden shadow bg-sky-100">
                      <img
                        src={photoUrl || DEFAULT_AVATAR_SVG}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Share Bar matching screenshot */}
            <div className="grid grid-cols-5 gap-2 text-center">
              <button
                type="button"
                onClick={() =>
                  openExternalUrlSafe(
                    `https://wa.me/?text=${encodeURIComponent(
                      `मेरी IOIS Gaming ID (${displayId}) पर जुड़ें: ${profileShareUrl}`
                    )}`
                  )
                }
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center text-lg shadow">
                  💬
                </div>
                <span className="text-[10px] font-bold text-slate-600">WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openExternalUrlSafe(
                    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(profileShareUrl)}`
                  )
                }
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center text-base font-black shadow">
                  f
                </div>
                <span className="text-[10px] font-bold text-slate-600">Facebook</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openExternalUrlSafe(
                    `https://twitter.com/intent/tweet?text=${encodeURIComponent(
                      `Add me on IOIS GAMING INDIA! ID: ${displayId}`
                    )}&url=${encodeURIComponent(profileShareUrl)}`
                  )
                }
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-black shadow">
                  𝕏
                </div>
                <span className="text-[10px] font-bold text-slate-600">X</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(profileShareUrl).catch(() => {});
                  setCopiedShareLink(true);
                  soundFx.pop();
                  setTimeout(() => setCopiedShareLink(false), 2000);
                }}
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
                  {copiedShareLink ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
                </div>
                <span className="text-[10px] font-bold text-slate-600">
                  {copiedShareLink ? 'Copied' : 'Copy Link'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!qrDataUrl) return;
                  const a = document.createElement('a');
                  a.href = qrDataUrl;
                  a.download = `IOIS-QR-${displayId}.png`;
                  a.click();
                  soundFx.pop();
                }}
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-amber-500 text-white flex items-center justify-center shadow">
                  <Download className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-slate-600">Save QR</span>
              </button>
            </div>
          </div>
        )}

        {/* REGION SEARCH PICKER (Screenshot 3) */}
        {subView === 'region' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Search country..."
                  autoFocus
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 text-sm font-semibold outline-none"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredCountries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={async () => {
                    setCountry(c.name);
                    await persistSetup({ country: c.name }, `✅ Region ${c.flag} ${c.name} सेट हुआ!`);
                    setSubView('menu');
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-sky-50 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{c.flag}</span>
                    <span className="text-sm font-bold text-slate-800">{c.name}</span>
                  </div>
                  {country === c.name && <Check className="w-4 h-4 text-sky-500" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ACHIEVEMENT TITLE SELECTOR */}
        {subView === 'title' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {AVAILABLE_TITLES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={async () => {
                  setActiveTitle(t);
                  await persistSetup({ activeTitle: t }, `✅ Title "${t}" सक्रिय हो गया!`);
                  setSubView('menu');
                }}
                className={`w-full px-4 py-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                  activeTitle === t
                    ? 'bg-amber-50 border-amber-400 text-amber-900'
                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                }`}
              >
                <span className="text-sm font-black flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>{t}</span>
                </span>
                {activeTitle === t && <Check className="w-4 h-4 text-amber-600" />}
              </button>
            ))}
          </div>
        )}

        {/* ==================== BOTTOM SHEET: AVATAR ACTION (Screenshot 11) ==================== */}
        {showAvatarSheet && (
          <div
            className="absolute inset-0 z-30 bg-black/50 flex flex-col justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAvatarSheet(false);
            }}
          >
            <div className="bg-white rounded-t-3xl p-4 space-y-3 shadow-2xl animate-fadeIn">
              <div className="text-xs font-black text-slate-500 text-center">
                Choose 3D Preset or Upload Photo
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {AVATAR_PRESET_CHOICES.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={async () => {
                      setAvatarPreset(ch.preset);
                      setPhotoUrl('');
                      setShowAvatarSheet(false);
                      await persistSetup({ avatarPreset: ch.preset }, '✅ 3D Avatar अपडेट हो गया!');
                    }}
                    className="flex flex-col items-center gap-1 shrink-0 p-1.5 rounded-2xl hover:bg-sky-50 cursor-pointer"
                  >
                    <AvatarCharacter preset={ch.preset} size={50} preferAvatar />
                    <span className="text-[10px] font-bold text-slate-700">{ch.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="w-full py-3.5 text-center text-sm font-bold text-slate-900 hover:bg-slate-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-sky-500" />
                  <span>Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => albumInputRef.current?.click()}
                  className="w-full py-3.5 text-center text-sm font-bold text-slate-900 hover:bg-slate-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-emerald-500" />
                  <span>Album</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAvatarSheet(false)}
                  className="w-full py-3.5 text-center text-sm font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handlePhotoChosen}
                className="hidden"
              />
              <input
                ref={albumInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChosen}
                className="hidden"
              />
            </div>
          </div>
        )}

        {/* ==================== BOTTOM SHEET: BIRTHDAY DATE PICKER (Screenshot 15) ==================== */}
        {showBirthdaySheet && (
          <div
            className="absolute inset-0 z-30 bg-black/50 flex flex-col justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowBirthdaySheet(false);
            }}
          >
            <div className="bg-white rounded-t-3xl p-4 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <button
                  type="button"
                  onClick={() => setShowBirthdaySheet(false)}
                  className="text-sm font-bold text-slate-400 cursor-pointer"
                >
                  Cancel
                </button>
                <span className="text-sm font-black text-slate-900">Date</span>
                <button
                  type="button"
                  onClick={async () => {
                    const nextDob = `${wheelYear}-${String(wheelMonth).padStart(2, '0')}-${String(
                      safeWheelDay
                    ).padStart(2, '0')}`;
                    setBirthday(nextDob);
                    setShowBirthdaySheet(false);
                    await persistSetup({ birthday: nextDob }, `✅ जन्मतिथि ${nextDob} अपडेट हुई!`);
                  }}
                  className="text-sm font-black text-sky-500 cursor-pointer"
                >
                  Confirm
                </button>
              </div>

              <div className="relative grid grid-cols-3 gap-2 py-2 select-none">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 border-y border-slate-200 bg-sky-50/50 rounded-xl pointer-events-none" />
                <div className="flex flex-col items-center z-10">
                  <button
                    type="button"
                    onClick={() => setWheelYear((y) => (y <= YEARS[0] ? YEARS[YEARS.length - 1] : y - 1))}
                    className="p-1 text-slate-400 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div className="text-xs text-slate-400">{wheelYear - 1}</div>
                  <div className="h-9 flex items-center text-base font-black text-slate-900 tabular-nums">
                    {wheelYear}
                  </div>
                  <div className="text-xs text-slate-400">{wheelYear + 1}</div>
                  <button
                    type="button"
                    onClick={() => setWheelYear((y) => (y >= YEARS[YEARS.length - 1] ? YEARS[0] : y + 1))}
                    className="p-1 text-slate-400 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col items-center z-10">
                  <button
                    type="button"
                    onClick={() => setWheelMonth((m) => (m <= 1 ? 12 : m - 1))}
                    className="p-1 text-slate-400 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div className="text-xs text-slate-400">{MONTHS[(wheelMonth - 2 + 12) % 12].slice(0, 3)}</div>
                  <div className="h-9 flex items-center text-base font-black text-slate-900">
                    {MONTHS[wheelMonth - 1]}
                  </div>
                  <div className="text-xs text-slate-400">{MONTHS[wheelMonth % 12].slice(0, 3)}</div>
                  <button
                    type="button"
                    onClick={() => setWheelMonth((m) => (m >= 12 ? 1 : m + 1))}
                    className="p-1 text-slate-400 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col items-center z-10">
                  <button
                    type="button"
                    onClick={() => setWheelDay((d) => (d <= 1 ? maxDay : d - 1))}
                    className="p-1 text-slate-400 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div className="text-xs text-slate-400">{safeWheelDay - 1 >= 1 ? safeWheelDay - 1 : maxDay}</div>
                  <div className="h-9 flex items-center text-base font-black text-slate-900 tabular-nums">
                    {safeWheelDay}
                  </div>
                  <div className="text-xs text-slate-400">{safeWheelDay + 1 <= maxDay ? safeWheelDay + 1 : 1}</div>
                  <button
                    type="button"
                    onClick={() => setWheelDay((d) => (d >= maxDay ? 1 : d + 1))}
                    className="p-1 text-slate-400 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODAL: EDIT PRICE TAG (Screenshot 16) ==================== */}
        {showPriceTagSheet && (
          <div
            className="absolute inset-0 z-30 bg-black/55 flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowPriceTagSheet(false);
            }}
          >
            <div className="w-full max-w-xs rounded-3xl bg-white p-5 space-y-3 shadow-2xl">
              <h4 className="text-base font-black text-slate-900 text-center">Edit Price Tag</h4>
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                {FRIEND_PRICE_TAGS.map((pt) => (
                  <button
                    key={pt.value}
                    type="button"
                    onClick={() => {
                      setDraftPriceTag(pt.value);
                      soundFx.click();
                    }}
                    className="w-full py-2.5 flex items-center justify-between text-sm font-bold text-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span>{pt.label}</span>
                      {pt.vipOnly && (
                        <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950 text-[9px] font-black">
                          VIP
                        </span>
                      )}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        draftPriceTag === pt.value
                          ? 'border-sky-500 bg-sky-500 text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {draftPriceTag === pt.value && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                ))}
              </div>

              <label className="flex items-center justify-center gap-2 text-xs text-slate-600 font-bold pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftRequiresGift}
                  onChange={(e) => setDraftRequiresGift(e.target.checked)}
                  className="rounded border-slate-300 text-sky-500"
                />
                <span>Cannot add me as friend for free</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[9px] font-black">
                  VIP
                </span>
              </label>

              <div className="grid grid-cols-2 border-t border-slate-100 pt-2.5 gap-2">
                <button
                  type="button"
                  onClick={() => setShowPriceTagSheet(false)}
                  className="py-2 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setPriceTagFlowers(draftPriceTag);
                    setFriendRequiresGift(draftRequiresGift);
                    setShowPriceTagSheet(false);
                    await persistSetup(
                      { priceTagFlowers: draftPriceTag, friendRequiresGift: draftRequiresGift },
                      '✅ Friend Price Tag अपडेट हो गया!'
                    );
                  }}
                  className="py-2 rounded-xl text-sm font-black text-sky-500 hover:bg-sky-50 cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== BOTTOM SHEET: PROFILE STYLE SELECTION (Screenshot 9) ==================== */}
        {showProfileStyleSheet && (
          <div
            className="absolute inset-0 z-30 bg-black/55 flex flex-col justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowProfileStyleSheet(false);
            }}
          >
            <div className="bg-white rounded-t-3xl p-5 space-y-4 shadow-2xl">
              <h4 className="text-base font-black text-slate-900 text-center">
                Profile Style Selection
              </h4>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: 'avatar_only',
                      title: 'Display avatar only',
                      preview: 'photo',
                    },
                    {
                      id: 'show_second',
                      title: 'Display 3D Avatar on Second Page',
                      preview: 'second',
                    },
                    {
                      id: 'show_first',
                      title: 'Display 3D Avatar on First Page',
                      preview: 'first',
                    },
                  ] as const
                ).map((opt) => {
                  const selected = profileStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setProfileStyle(opt.id);
                        soundFx.click();
                      }}
                      className="flex flex-col items-center gap-2 text-center cursor-pointer"
                    >
                      <div
                        className={`relative w-full aspect-[3/4] rounded-2xl border-2 p-2 flex flex-col items-center justify-between overflow-hidden transition ${
                          selected ? 'border-sky-400 bg-sky-50' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                        <div className="mt-2">
                          <AvatarCharacter
                            preset={avatarPreset}
                            photoUrl={opt.preview === 'photo' ? photoUrl || undefined : undefined}
                            size={52}
                            preferAvatar={opt.preview !== 'photo'}
                          />
                        </div>
                        <div className="w-full space-y-1">
                          <div className="h-1.5 rounded bg-slate-200 w-3/4 mx-auto" />
                          <div className="grid grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((n) => (
                              <div key={n} className="h-3 rounded bg-slate-200" />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-bold leading-tight ${
                          selected ? 'text-sky-500' : 'text-slate-600'
                        }`}
                      >
                        {opt.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await persistSetup({ profileStyle }, '✅ Profile Style सेव हो गया!');
                  setShowProfileStyleSheet(false);
                }}
                className="w-full h-11 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#1cc4f8] text-white font-black text-sm shadow-lg cursor-pointer"
              >
                {busy ? 'Saving...' : 'SAVE'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
