import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Lock,
  MoreHorizontal,
  QrCode,
  Search,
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
import { DateWheelPicker, WHEEL_YEARS } from './DateWheelPicker';
import { LevelSystemModal } from './LevelSystemModal';
import { BADGES_CATALOG, TITLES_CATALOG } from '../../data/ioisEcosystemCatalog';
import { DEFAULT_AVATAR_SVG } from '../../utils/defaultAvatar';
import { getAuthHeaders, updateUserProfile } from '../../services/userService';
import { openExternalUrlSafe } from '../../utils/safeExternalLink';
import { soundFx } from '../../utils/soundFx';

export type EditProfileSubView =
  | 'menu'
  | 'welcome_setup'
  | 'birthday_setup'
  | 'nickname'
  | 'lucky_id'
  | 'qr_card'
  | 'region'
  | 'signature'
  | 'title'
  | 'badge'
  | 'profile_style';

interface GamerEditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  playerStats?: Partial<GamerProgressClient> | null;
  initialSubView?: EditProfileSubView;
  onUpdated: (updatedUser: UserProfile, updatedProgress?: GamerProgressClient) => void;
  onOpenPhotoStudio?: (tab: 'photo' | 'frames') => void;
}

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

const formatSlashDate = (iso?: string) => {
  if (!iso) return '2008/12/13';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${y}/${m.padStart(2, '0')}/${d.padStart(2, '0')}`;
};

const formatDisplayBirthday = (d: number, m: number, y: number) =>
  `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;

const compressImageDataUrl = (dataUrl: string): Promise<string> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const SIZE = 420;
        const canvas = document.createElement('canvas');
        canvas.width = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(dataUrl);
        const scale = Math.max(SIZE / (img.naturalWidth || SIZE), SIZE / (img.naturalHeight || SIZE));
        const w = (img.naturalWidth || SIZE) * scale;
        const h = (img.naturalHeight || SIZE) * scale;
        ctx.drawImage(img, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
        let out = canvas.toDataURL('image/jpeg', 0.84);
        if (out.length > 220_000) out = canvas.toDataURL('image/jpeg', 0.72);
        resolve(out);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });

const VipPill: React.FC = () => (
  <span className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded bg-slate-200 text-slate-500 text-[9px] font-black leading-none tracking-tight">
    <span className="text-[8px]">▾</span>
    <span>VIP</span>
  </span>
);

export const GamerEditProfileModal: React.FC<GamerEditProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  playerStats,
  initialSubView = 'menu',
  onUpdated,
  onOpenPhotoStudio,
}) => {
  const [subView, setSubView] = useState<EditProfileSubView>(initialSubView);
  const [showAvatarSheet, setShowAvatarSheet] = useState(false);
  const [showBirthdaySheet, setShowBirthdaySheet] = useState(false);
  const [showPriceTagSheet, setShowPriceTagSheet] = useState(false);
  const [showGenderNotice, setShowGenderNotice] = useState(false);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [showProfileStyleSheet, setShowProfileStyleSheet] = useState(
    initialSubView === 'profile_style'
  );

  const [nickname, setNickname] = useState(playerStats?.fullName || currentUser.fullName || '');
  const [signature, setSignature] = useState(
    playerStats?.signature || currentUser.signature || playerStats?.bio || currentUser.bio || ''
  );
  const [country, setCountry] = useState(playerStats?.country || currentUser.country || 'India');
  const [regionReturnView, setRegionReturnView] = useState<'menu' | 'welcome_setup'>('menu');
  const [birthday, setBirthday] = useState(playerStats?.birthday || currentUser.dob || '2008-12-13');
  const [genderDraft, setGenderDraft] = useState<'female' | 'male'>(
    (playerStats?.gender || currentUser.gender || '').toLowerCase() === 'female' ? 'female' : 'male'
  );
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
    playerStats?.ownedLuckyIds || []
  );

  // Birthday wheel state
  const [bY, bM, bD] = (birthday || '2008-12-13').split('-').map((n) => Number(n));
  const [wheelDay, setWheelDay] = useState<number>(bD >= 1 && bD <= 31 ? bD : 13);
  const [wheelMonth, setWheelMonth] = useState<number>(bM >= 1 && bM <= 12 ? bM : 12);
  const [wheelYear, setWheelYear] = useState<number>(
    bY >= WHEEL_YEARS[0] && bY <= WHEEL_YEARS[WHEEL_YEARS.length - 1] ? bY : 2008
  );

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
    setShowAvatarSheet(false);
    setShowBirthdaySheet(false);
    setShowPriceTagSheet(false);
    setShowGenderNotice(false);
    setStatusMsg(null);
    setNickname(playerStats?.fullName || currentUser.fullName || '');
    setPhotoUrl(playerStats?.photoUrl || currentUser.photoUrl || '');
    setCountry(playerStats?.country || currentUser.country || 'India');
    setSignature(
      playerStats?.signature || currentUser.signature || playerStats?.bio || currentUser.bio || ''
    );
    const dob = playerStats?.birthday || currentUser.dob || '2008-12-13';
    setBirthday(dob);
    const [yy, mm, dd] = dob.split('-').map((n) => Number(n));
    if (dd >= 1 && dd <= 31) setWheelDay(dd);
    if (mm >= 1 && mm <= 12) setWheelMonth(mm);
    if (yy >= WHEEL_YEARS[0] && yy <= WHEEL_YEARS[WHEEL_YEARS.length - 1]) setWheelYear(yy);
  }, [isOpen, initialSubView, currentUser.userId]);

  const displayId = luckyId || currentUser.userId;
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://ioisplatform.github.io';
  const profileShareUrl = `${origin}/?u=${encodeURIComponent(
    currentUser.username ? currentUser.username : currentUser.userId
  )}`;

  useEffect(() => {
    if (!isOpen || subView !== 'qr_card') return;
    QRCode.toDataURL(profileShareUrl, {
      width: 260,
      margin: 1,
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

  if (!isOpen || typeof document === 'undefined') return null;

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
        throw new Error(data?.error || 'Could not save changes.');
      }
      const nextUser = updateUserProfile({
        ...currentUser,
        ...(patch.fullName ? { fullName: patch.fullName } : {}),
        ...(patch.birthday ? { dob: patch.birthday } : {}),
        ...(patch.country ? { country: patch.country } : {}),
        ...(patch.gender ? { gender: patch.gender } : {}),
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
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('iois_user_frame_updated'));
      }
      if (successLabel) setStatusMsg({ type: 'ok', text: successLabel });
      onUpdated(nextUser, data.progress);
      return true;
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Failed to save changes.' });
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
        throw new Error(data?.error || 'Could not update Lucky ID.');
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
        text: data.luckyId ? `Lucky ID ${data.luckyId} active!` : 'Original ID active!',
      });
      onUpdated(nextUser, data.progress);
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Lucky ID update failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePhotoChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setStatusMsg({ type: 'err', text: 'Please select an image under 10MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const compressed = await compressImageDataUrl(reader.result);
        setPhotoUrl(compressed);
        setShowAvatarSheet(false);
        await persistSetup({ photoUrl: compressed }, 'Profile photo updated!');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const genderLabel =
    (playerStats?.gender || currentUser.gender || '').toLowerCase() === 'female' ? 'Female' : 'Male';
  const level = Number(playerStats?.level ?? currentUser.gamerStats?.level ?? 1);
  const priceLabel = priceTagFlowers === 0 ? '0 Flowers' : `${priceTagFlowers} Flowers`;
  const badgesList = (playerStats?.badges || currentUser.gamerStats?.badges || []) as string[];
  const isQrDark = subView === 'qr_card';
  const isWizard = subView === 'welcome_setup' || subView === 'birthday_setup';

  const carouselChoices = AVATAR_PRESET_CHOICES.slice(0, 5);

  return createPortal(
    <div
      className="fixed inset-0 z-[1250] bg-black/70 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full sm:max-w-[410px] h-[100dvh] sm:h-[88dvh] sm:max-h-[780px] sm:rounded-[28px] shadow-2xl overflow-hidden flex flex-col relative ${
          isQrDark ? 'bg-[#2c2c2c] text-white' : 'bg-[#f4f5f7] text-slate-900'
        }`}
      >
        {/* TOP HEADER (hidden on clean full-white Welcome/Birthday screens) */}
        {!isWizard && (
          <div
            className={`shrink-0 px-3 h-12 flex items-center justify-between gap-2 ${
              isQrDark
                ? 'bg-[#2c2c2c] text-white'
                : 'bg-white text-slate-900 border-b border-slate-100'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setStatusMsg(null);
                  if (subView === 'menu') onClose();
                  else if (subView === 'region' && regionReturnView === 'welcome_setup') {
                    setSubView('welcome_setup');
                  } else setSubView('menu');
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition ${
                  isQrDark ? 'hover:bg-white/10 text-white' : 'hover:bg-slate-100 text-slate-700'
                }`}
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2} />
              </button>
              <h3 className="text-[17px] font-medium leading-tight truncate">
                {subView === 'menu' && 'Edit Profile'}
                {subView === 'nickname' && 'Nickname'}
                {subView === 'signature' && 'Signature'}
                {subView === 'lucky_id' && 'My ID'}
                {subView === 'qr_card' && 'QR Code Contact Card'}
                {subView === 'region' && 'Region'}
                {subView === 'title' && 'Title'}
                {subView === 'badge' && 'Badge'}
              </h3>
            </div>

            {subView === 'nickname' ? (
              <button
                type="button"
                disabled={busy || !nickname.trim()}
                onClick={async () => {
                  const ok = await persistSetup({ fullName: nickname.trim() }, 'Nickname updated!');
                  if (ok) setSubView('menu');
                }}
                className="px-2 py-1 text-[14px] font-medium text-slate-800 hover:text-sky-600 disabled:opacity-40 cursor-pointer"
              >
                Confirm
              </button>
            ) : subView === 'signature' ? (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await persistSetup({ signature: signature.trim() }, 'Signature saved!');
                  if (ok) setSubView('menu');
                }}
                className="px-2 py-1 text-[14px] font-medium text-sky-500 hover:text-sky-600 disabled:opacity-40 cursor-pointer"
              >
                Confirm
              </button>
            ) : null}
          </div>
        )}

        {statusMsg && !isQrDark && (
          <div
            className={`mx-4 mt-2.5 px-3 py-1.5 rounded-xl text-[11.5px] font-semibold text-center shrink-0 ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* ==================== 1. MAIN EDIT PROFILE LIST (Screenshot 3) ==================== */}
        {subView === 'menu' && (
          <div className="flex-1 overflow-y-auto overscroll-contain bg-[#f4f5f7] pb-6">
            {/* Group 1: Avatar, Nickname, User ID, QR Code Contact Card */}
            <div className="bg-white divide-y divide-slate-100/90 mt-2">
              <button
                type="button"
                onClick={() => setShowAvatarSheet(true)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Avatar</span>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-sky-100 shrink-0 border border-slate-100">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={nickname || currentUser.fullName}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_AVATAR_SVG;
                        }}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <AvatarCharacter
                        preset={avatarPreset}
                        name={nickname || currentUser.fullName}
                        size={40}
                        preferAvatar
                      />
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubView('nickname')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Nickname</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400 min-w-0">
                  <span className="truncate max-w-[180px]">{nickname || currentUser.fullName}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubView('lucky_id')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">User ID</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400 tabular-nums">
                  <span>{displayId}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubView('qr_card')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">QR Code Contact Card</span>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <QrCode className="w-4 h-4" strokeWidth={1.8} />
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>
            </div>

            {/* Group 2: Gender, Birthday, Region, Signature */}
            <div className="bg-white divide-y divide-slate-100/90 mt-2.5">
              <button
                type="button"
                onClick={() => setShowGenderNotice(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Gender</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400">
                  <span>{genderLabel}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowBirthdaySheet(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Birthday</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400 tabular-nums">
                  <span>{formatSlashDate(birthday)}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRegionReturnView('menu');
                  setSubView('region');
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Region</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400">
                  <span className="text-[15px] leading-none">{getCountryFlag(country)}</span>
                  <span>{country}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubView('signature')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Signature</span>
                <div className="flex items-center gap-1.5 text-[13px] text-slate-400 min-w-0">
                  <span className="truncate max-w-[170px]">{signature || ''}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.8} />
                </div>
              </button>
            </div>

            {/* Group 3: Price Tag, Title, Badge, Level */}
            <div className="bg-white divide-y divide-slate-100/90 mt-2.5">
              <button
                type="button"
                onClick={() => {
                  setDraftPriceTag(priceTagFlowers);
                  setDraftRequiresGift(friendRequiresGift);
                  setShowPriceTagSheet(true);
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Price Tag</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400">
                  <span>{priceLabel}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubView('title')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Title</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400">
                  <span>{activeTitle || 'None'}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubView('badge')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Badge</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400">
                  <span>{badgesList.length > 0 ? `${badgesList.length}` : ''}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowLevelModal(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Level</span>
                <div className="flex items-center gap-1.5 text-[13.5px] text-slate-400 tabular-nums">
                  <span>Lv.{level}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>
            </div>

            {/* Group 4: Photo & Frame Studio, Welcome Setup Wizard, Profile Style */}
            <div className="bg-white divide-y divide-slate-100/90 mt-2.5">
              {onOpenPhotoStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPhotoStudio('frames');
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
                >
                  <span className="text-[14px] font-normal text-slate-800">Frames & Photo Adjust</span>
                  <div className="flex items-center gap-1.5 text-[12.5px] text-sky-500 font-medium">
                    <span>Studio</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSubView('welcome_setup')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Quick Profile Setup</span>
                <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => setShowProfileStyleSheet(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition"
              >
                <span className="text-[14px] font-normal text-slate-800">Profile Display Style</span>
                <div className="flex items-center gap-1.5 text-[13px] text-slate-400">
                  <span>
                    {profileStyle === 'avatar_only'
                      ? 'Photo Only'
                      : profileStyle === 'show_first'
                      ? '3D First'
                      : '3D Second'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* ==================== 2. WELCOME SETUP WIZARD (Screenshot 1) ==================== */}
        {subView === 'welcome_setup' && (
          <div className="flex-1 bg-white flex flex-col justify-between px-6 pt-12 pb-8 overflow-y-auto">
            <div className="flex flex-col items-center">
              <h2 className="text-[22px] font-semibold text-slate-900 tracking-tight">
                Welcome to IOIS
              </h2>
              <p className="text-[12.5px] text-slate-400 mt-1.5 text-center">
                Complete Personal Profile and Get to Know More Friends
              </p>

              {/* Horizontal Avatar Carousel with Centered Camera Badge */}
              <div className="w-full mt-9 flex items-center justify-center gap-3 overflow-x-auto no-scrollbar py-2">
                {carouselChoices.map((ch, idx) => {
                  const isCenter = ch.id === carouselChoices[2]?.id ? avatarPreset === ch.preset || idx === 2 : avatarPreset === ch.preset;
                  const activeSelected = avatarPreset === ch.preset && !photoUrl;
                  const isHighlighted = photoUrl ? idx === 2 : activeSelected || (!carouselChoices.some((c) => c.preset === avatarPreset) && idx === 2);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setAvatarPreset(ch.preset);
                        setPhotoUrl('');
                      }}
                      className={`relative rounded-full shrink-0 cursor-pointer transition-all ${
                        isHighlighted
                          ? 'w-[92px] h-[92px] ring-2 ring-sky-200'
                          : idx === 0 || idx === 4
                          ? 'w-[54px] h-[54px] opacity-40'
                          : 'w-[68px] h-[68px] opacity-90'
                      }`}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-sky-100 flex items-center justify-center">
                        {isHighlighted && photoUrl ? (
                          <img
                            src={photoUrl}
                            alt="Selected"
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <AvatarCharacter
                            preset={ch.preset}
                            size={isHighlighted ? 92 : idx === 0 || idx === 4 ? 54 : 68}
                            preferAvatar
                          />
                        )}
                      </div>
                      {isHighlighted && (
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAvatarSheet(true);
                          }}
                          className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white shadow-md border border-slate-100 flex items-center justify-center text-slate-900"
                          title="Change photo"
                        >
                          <Camera className="w-3.5 h-3.5" strokeWidth={2.4} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Centered Underlined Nickname */}
              <div className="w-full mt-9 border-b border-slate-200 pb-2.5 flex items-center justify-between gap-2">
                <span className="w-5 shrink-0" />
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={32}
                  placeholder="Your Name"
                  className="flex-1 bg-transparent text-center text-[15.5px] font-medium text-slate-900 outline-none"
                />
                {nickname ? (
                  <button
                    type="button"
                    onClick={() => setNickname('')}
                    className="w-5 h-5 rounded-full bg-slate-300 hover:bg-slate-400 text-white flex items-center justify-center text-xs cursor-pointer shrink-0"
                  >
                    ×
                  </button>
                ) : (
                  <span className="w-5 shrink-0" />
                )}
              </div>

              {/* Gender Pill Selector */}
              <div className="w-full mt-5 grid grid-cols-2 gap-3">
                {(['female', 'male'] as const).map((g) => {
                  const selected = genderDraft === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenderDraft(g)}
                      className={`h-11 rounded-full px-1.5 flex items-center gap-2 cursor-pointer transition border ${
                        selected
                          ? g === 'female'
                            ? 'bg-pink-50 border-pink-300 text-pink-600'
                            : 'bg-sky-50 border-sky-300 text-sky-600'
                          : 'bg-[#f3f4f6] border-transparent text-slate-400'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm bg-white shadow-xs ${
                          selected ? '' : 'grayscale opacity-70'
                        }`}
                      >
                        {g === 'female' ? '👩' : '👨'}
                      </span>
                      <span className="flex-1 text-center text-[13.5px] font-medium pr-2">
                        {g === 'female' ? 'Female' : 'Male'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 mt-2.5">* Gender cannot be changed later</p>

              {/* Centered Country Dropdown */}
              <button
                type="button"
                onClick={() => {
                  setRegionReturnView('welcome_setup');
                  setSubView('region');
                }}
                className="mt-7 inline-flex items-center gap-2 px-4 py-1.5 rounded-full hover:bg-slate-50 cursor-pointer transition"
              >
                <span className="text-lg leading-none">{getCountryFlag(country)}</span>
                <span className="text-[14px] text-slate-700 font-normal">{country}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>

            <div className="mt-8 flex flex-col items-center gap-4">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await persistSetup({
                    fullName: nickname.trim() || currentUser.fullName,
                    country,
                    gender: genderDraft,
                    avatarPreset,
                    ...(photoUrl ? { photoUrl } : {}),
                  });
                  setSubView('birthday_setup');
                }}
                className="w-[82%] h-12 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#1cc6f8] hover:brightness-105 text-white text-[15px] font-medium shadow-[0_8px_20px_rgba(34,211,238,0.35)] cursor-pointer transition active:scale-[0.98]"
              >
                {busy ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setSubView('menu')}
                className="text-[13.5px] text-[#20c9f7] hover:text-sky-600 font-medium cursor-pointer"
              >
                Fill in Later
              </button>
            </div>
          </div>
        )}

        {/* ==================== 3. BIRTHDAY WHEEL WIZARD (Screenshot 2) ==================== */}
        {subView === 'birthday_setup' && (
          <div className="flex-1 bg-white flex flex-col justify-between px-6 pt-12 pb-8 overflow-y-auto">
            <div className="flex flex-col items-center">
              <h2 className="text-[22px] font-semibold text-slate-900 tracking-tight">
                Welcome to IOIS
              </h2>
              <p className="text-[12.5px] text-slate-400 mt-1.5">Enter your birthday</p>

              <div className="w-full mt-10 pb-2.5 border-b border-slate-200 text-center text-[15.5px] font-medium text-slate-800 tabular-nums">
                {formatDisplayBirthday(safeWheelDay, wheelMonth, wheelYear)}
              </div>

              <div className="w-full mt-8">
                <DateWheelPicker
                  day={safeWheelDay}
                  month={wheelMonth}
                  year={wheelYear}
                  onChangeDay={setWheelDay}
                  onChangeMonth={setWheelMonth}
                  onChangeYear={setWheelYear}
                />
              </div>

              <p className="text-[11px] text-slate-400 mt-5">
                *Your birthday won&apos;t be shown publicly
              </p>
            </div>

            <div className="mt-8 flex flex-col items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const nextDob = `${wheelYear}-${String(wheelMonth).padStart(2, '0')}-${String(
                    safeWheelDay
                  ).padStart(2, '0')}`;
                  setBirthday(nextDob);
                  await persistSetup({ birthday: nextDob }, 'Profile setup complete!');
                  setSubView('menu');
                }}
                className="w-[82%] h-12 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#1cc6f8] hover:brightness-105 text-white text-[15px] font-medium shadow-[0_8px_20px_rgba(34,211,238,0.35)] cursor-pointer transition active:scale-[0.98]"
              >
                {busy ? 'Saving...' : 'Next'}
              </button>
              <button
                type="button"
                onClick={() => setSubView('welcome_setup')}
                className="text-[12.5px] text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        )}

        {/* ==================== 4. NICKNAME EDITOR (Screenshot 5) ==================== */}
        {subView === 'nickname' && (
          <div className="flex-1 bg-[#f4f5f7]">
            <div className="bg-white mt-2 px-4 py-3.5 flex items-center justify-between gap-2 border-b border-slate-100">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={32}
                placeholder="Enter nickname"
                autoFocus
                className="flex-1 bg-transparent text-[15px] font-normal text-slate-900 underline decoration-slate-300 underline-offset-4 outline-none"
              />
              {nickname && (
                <button
                  type="button"
                  onClick={() => setNickname('')}
                  className="w-5 h-5 rounded-full bg-slate-300 hover:bg-slate-400 text-white text-xs flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Clear nickname"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        )}

        {/* ==================== 5. SIGNATURE EDITOR ==================== */}
        {subView === 'signature' && (
          <div className="flex-1 bg-[#f4f5f7] space-y-3">
            <div className="bg-white mt-2 p-4 space-y-3">
              <textarea
                rows={4}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                maxLength={140}
                placeholder="Write something about yourself..."
                autoFocus
                className="w-full bg-transparent text-[14.5px] text-slate-900 outline-none resize-none"
              />
              <div className="text-right text-[11px] text-slate-400 tabular-nums">
                {signature.length}/140
              </div>
            </div>
            <div className="px-4 flex flex-wrap gap-1.5">
              {[
                'Ready to play & chat! 🎮',
                'Music lover 🎵 | Friends welcome ✨',
                'Always smiling & positive vibes 💫',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSignature(preset)}
                  className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[11.5px] text-slate-600 hover:border-sky-300 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ==================== 6. MY ID / LUCKY ID LIBRARY (Screenshot 6) ==================== */}
        {subView === 'lucky_id' && (
          <div className="flex-1 flex flex-col bg-white overflow-hidden">
            <div className="flex-1 overflow-y-auto flex flex-col">
              {/* Dark Luxury Bronze Wave Hero */}
              <div
                className="relative px-5 pt-7 pb-11 flex flex-col items-center justify-center shrink-0 overflow-hidden"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 0%, #4b3b24 0%, #241c13 55%, #16120c 100%)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 -left-10 w-64 h-44 rounded-full border border-amber-300/15"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -right-8 w-56 h-56 rounded-full border border-amber-300/10"
                />
                <div className="w-[70px] h-[70px] rounded-full overflow-hidden border-2 border-amber-200/35 bg-sky-200 shadow-xl">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={nickname || currentUser.fullName}
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_AVATAR_SVG;
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <AvatarCharacter
                      preset={avatarPreset}
                      name={nickname || currentUser.fullName}
                      size={70}
                      preferAvatar
                    />
                  )}
                </div>
                <div className="mt-2.5 text-[15px] font-semibold text-white">
                  {nickname || currentUser.fullName}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(displayId).catch(() => {});
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 1800);
                  }}
                  className="mt-2 px-4 py-1.5 rounded-full bg-black/35 border border-white/20 text-white text-[13.5px] font-medium tracking-wide flex items-center gap-2 cursor-pointer"
                >
                  <span>ID:{displayId}</span>
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-white/75" />
                  )}
                </button>
              </div>

              {/* Rounded White Lower Sheet: Lucky ID Library */}
              <div className="relative -mt-5 flex-1 rounded-t-[26px] bg-white px-5 pt-6 pb-6 flex flex-col">
                <h4 className="text-[17px] font-medium text-slate-900 text-center">
                  Lucky ID Library
                </h4>

                {ownedLuckyIds.length === 0 ? (
                  <div className="flex-1 min-h-[180px] flex items-center justify-center text-[13.5px] text-slate-400">
                    You haven&apos;t got Lucky ID yet~
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {LUCKY_ID_CATALOG.filter((item) => ownedLuckyIds.includes(item.id)).map((item) => {
                      const isActive = luckyId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`p-3.5 rounded-2xl bg-gradient-to-r ${item.gradient} text-white flex items-center justify-between gap-2 shadow-sm`}
                        >
                          <div>
                            <span className="text-[9.5px] font-black uppercase tracking-wider opacity-90">
                              {item.tier}
                            </span>
                            <div className="text-xl font-black font-mono">ID {item.label}</div>
                          </div>
                          <button
                            type="button"
                            disabled={busy || isActive}
                            onClick={() => void handleSelectLuckyId(item.id)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                              isActive ? 'bg-white text-slate-900' : 'bg-black/30 text-white'
                            }`}
                          >
                            {isActive ? 'Using' : 'Use'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Pinned Bottom Bar: Original ID */}
            <div className="shrink-0 px-5 py-3 border-t border-slate-100 bg-white flex items-center justify-between gap-3">
              <span className="text-[13.5px] text-slate-700">
                Original ID: <span className="tabular-nums">{currentUser.userId}</span>
              </span>
              <button
                type="button"
                disabled={busy || !luckyId}
                onClick={() => void handleSelectLuckyId('')}
                className={`px-5 py-1.5 rounded-full text-[13px] font-medium transition ${
                  !luckyId
                    ? 'bg-slate-200 text-white cursor-default'
                    : 'bg-[#20c9f7] hover:bg-sky-500 text-white cursor-pointer'
                }`}
              >
                {!luckyId ? 'Using' : 'Use'}
              </button>
            </div>
          </div>
        )}

        {/* ==================== 7. QR CODE CONTACT CARD (Screenshot 7) ==================== */}
        {subView === 'qr_card' && (
          <div className="flex-1 bg-[#2c2c2c] flex flex-col justify-between px-5 pt-4 pb-6 overflow-y-auto">
            <div className="flex-1 flex items-center justify-center py-2">
              <div className="w-full max-w-[320px] rounded-2xl bg-white p-3 shadow-2xl">
                <div className="w-full aspect-[4/4.6] rounded-xl bg-gradient-to-b from-[#b8c6f2] via-[#cdd7f7] to-[#dce4fc] flex items-center justify-center overflow-hidden">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={nickname || currentUser.fullName}
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_AVATAR_SVG;
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <AvatarCharacter
                      preset={avatarPreset}
                      name={nickname || currentUser.fullName}
                      size={210}
                      preferAvatar
                    />
                  )}
                </div>

                <div className="pt-3.5 px-1 pb-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[17px] font-semibold text-slate-900 truncate">
                      {nickname || currentUser.fullName}
                    </div>
                    <div className="text-[11.5px] text-slate-500 tabular-nums mt-0.5">
                      ID: {displayId}
                    </div>
                    <div className="text-[10.5px] text-slate-400 mt-1">
                      Come and play with me in IOIS!
                    </div>
                  </div>

                  <div className="relative w-[78px] h-[78px] rounded-lg bg-white border border-slate-100 p-0.5 shrink-0 flex items-center justify-center">
                    {qrDataUrl ? (
                      <img src={qrDataUrl} alt="QR Code" className="w-full h-full" />
                    ) : (
                      <QrCode className="w-10 h-10 text-slate-300" />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-5 h-5 rounded-md border border-white overflow-hidden bg-sky-100 shadow-xs">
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
            </div>

            {/* Bottom Share Row matching screenshot */}
            <div className="pt-4 grid grid-cols-6 gap-1.5 text-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(profileShareUrl).catch(() => {});
                  setCopiedShareLink(true);
                  setTimeout(() => setCopiedShareLink(false), 1800);
                }}
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 via-emerald-400 to-sky-500 flex items-center justify-center shadow text-white text-sm">
                  {copiedShareLink ? <Check className="w-4 h-4" /> : '◎'}
                </div>
                <span className="text-[9.5px] text-white/80">Moments</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openExternalUrlSafe(
                    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(profileShareUrl)}`
                  )
                }
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#1877f2] text-white flex items-center justify-center text-lg font-black shadow">
                  f
                </div>
                <span className="text-[9.5px] text-white/80">Facebook</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openExternalUrlSafe(
                    `https://twitter.com/intent/tweet?text=${encodeURIComponent(
                      `Come play with me on IOIS! ID: ${displayId}`
                    )}&url=${encodeURIComponent(profileShareUrl)}`
                  )
                }
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center text-sm font-black shadow border border-white/10">
                  𝕏
                </div>
                <span className="text-[9.5px] text-white/80">X</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openExternalUrlSafe(
                    `https://www.instagram.com/`
                  )
                }
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-white flex items-center justify-center text-sm font-bold shadow">
                  ▣
                </div>
                <span className="text-[9.5px] text-white/80">Instagram</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openExternalUrlSafe(
                    `https://wa.me/?text=${encodeURIComponent(
                      `Come and play with me in IOIS! ID: ${displayId}\n${profileShareUrl}`
                    )}`
                  )
                }
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#25d366] text-white flex items-center justify-center text-base shadow">
                  ☏
                </div>
                <span className="text-[9.5px] text-white/80">WhatsApp</span>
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
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#f59f96] text-white flex items-center justify-center shadow">
                  <MoreHorizontal className="w-4 h-4" />
                </div>
                <span className="text-[9.5px] text-white/80">Save</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================== 8. REGION SEARCH PICKER ==================== */}
        {subView === 'region' && (
          <div className="flex-1 flex flex-col bg-white overflow-hidden">
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Search country..."
                  autoFocus
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 text-sm outline-none"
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
                    if (regionReturnView === 'welcome_setup') {
                      setSubView('welcome_setup');
                    } else {
                      await persistSetup({ country: c.name }, `Region set to ${c.name}`);
                      setSubView('menu');
                    }
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-sky-50 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{c.flag}</span>
                    <span className="text-sm text-slate-800">{c.name}</span>
                  </div>
                  {country === c.name && <Check className="w-4 h-4 text-sky-500" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ==================== 9. TITLE SELECTOR ==================== */}
        {subView === 'title' && (
          <div className="flex-1 overflow-y-auto bg-[#f4f5f7] p-3.5 space-y-2.5">
            {TITLES_CATALOG.map((t) => {
              const owned = (playerStats?.ownedTitles || []).includes(t.id);
              const isSelected = activeTitle === t.label;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={async () => {
                    const nextLabel = isSelected ? '' : t.label;
                    setActiveTitle(nextLabel);
                    try {
                      const upper = currentUser.userId.toUpperCase();
                      if (nextLabel) window.localStorage.setItem(`iois_user_title_${upper}`, nextLabel);
                      else window.localStorage.removeItem(`iois_user_title_${upper}`);
                    } catch {}
                    await persistSetup(
                      { activeTitle: nextLabel },
                      nextLabel ? `Title "${nextLabel}" live!` : 'Title cleared.'
                    );
                    window.dispatchEvent(new Event('iois_user_frame_updated'));
                    setSubView('menu');
                  }}
                  className={`w-full px-3.5 py-3 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer transition bg-white ${
                    isSelected
                      ? 'border-sky-400 ring-1 ring-sky-200'
                      : 'border-slate-200/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col items-start gap-1 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r ${t.gradient} text-white text-[11px] font-black shadow-xs`}
                    >
                      <span>{t.icon}</span>
                      <span>{t.label}</span>
                    </span>
                    <span className="text-[10.5px] text-slate-400 truncate max-w-[230px]">
                      {owned ? 'Unlocked · Tap to equip live' : t.requirement}
                    </span>
                  </div>
                  {isSelected ? (
                    <Check className="w-4 h-4 text-sky-500 shrink-0" />
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">
                      {owned ? 'Use' : 'Preview'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ==================== 10. BADGE LIST ==================== */}
        {subView === 'badge' && (
          <div className="flex-1 overflow-y-auto bg-white p-4">
            {badgesList.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-2 py-12">
                <div className="text-3xl">🏅</div>
                <div className="text-[14px] font-semibold text-slate-700">No badges earned yet</div>
                <p className="text-[12px] text-slate-400 max-w-[240px]">
                  Complete Daily Tasks and win mini games to unlock profile badges.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                {badgesList.map((bId, i) => {
                  const meta = BADGES_CATALOG.find((x) => x.id === bId);
                  const upper = currentUser.userId.toUpperCase();
                  const isPinned =
                    typeof window !== 'undefined' &&
                    window.localStorage.getItem(`iois_user_badge_${upper}`) === bId;
                  return (
                    <button
                      key={`${bId}-${i}`}
                      type="button"
                      onClick={() => {
                        try {
                          if (isPinned) window.localStorage.removeItem(`iois_user_badge_${upper}`);
                          else window.localStorage.setItem(`iois_user_badge_${upper}`, bId);
                        } catch {}
                        window.dispatchEvent(new Event('iois_user_frame_updated'));
                        soundFx.click();
                        setStatusMsg({
                          type: 'ok',
                          text: isPinned
                            ? 'Badge unpinned from Profile.'
                            : `"${meta?.name || bId}" pinned live!`,
                        });
                      }}
                      className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 cursor-pointer transition ${
                        isPinned
                          ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-200'
                          : 'bg-amber-50/70 border-amber-200/80 hover:border-sky-300'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${
                          meta?.gradient || 'from-amber-400 to-orange-500'
                        } flex items-center justify-center text-xl shadow-xs`}
                      >
                        <span>{meta?.icon || '🏅'}</span>
                      </div>
                      <div className="text-[10.5px] font-bold text-slate-800 leading-tight line-clamp-2">
                        {meta?.name || bId}
                      </div>
                      <span className="text-[9px] font-bold text-sky-600">
                        {isPinned ? 'Pinned Live' : 'Tap to Pin'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== BOTTOM SHEET: AVATAR CAMERA / ALBUM (Screenshot 4) ==================== */}
        {showAvatarSheet && (
          <div
            className="absolute inset-0 z-40 bg-black/45 flex flex-col justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAvatarSheet(false);
            }}
          >
            <div className="bg-white rounded-t-[26px] px-4 pt-2.5 pb-6 shadow-2xl space-y-1">
              <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="w-full py-3.5 text-center text-[15.5px] font-medium text-slate-900 hover:bg-slate-50 rounded-xl cursor-pointer"
              >
                Camera
              </button>
              <button
                type="button"
                onClick={() => albumInputRef.current?.click()}
                className="w-full py-3.5 text-center text-[15.5px] font-medium text-slate-900 hover:bg-slate-50 rounded-xl cursor-pointer"
              >
                Album
              </button>
              {onOpenPhotoStudio && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAvatarSheet(false);
                    onClose();
                    onOpenPhotoStudio('photo');
                  }}
                  className="w-full py-3 text-center text-[14px] font-medium text-sky-500 hover:bg-sky-50 rounded-xl cursor-pointer"
                >
                  Edit, Adjust &amp; Frames
                </button>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowAvatarSheet(false)}
                  className="w-full py-3 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-center text-[15px] font-medium text-slate-700 cursor-pointer"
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

        {/* ==================== BOTTOM SHEET: DATE WHEEL PICKER (Screenshot 8) ==================== */}
        {showBirthdaySheet && (
          <div
            className="absolute inset-0 z-40 bg-black/45 flex flex-col justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowBirthdaySheet(false);
            }}
          >
            <div className="bg-white rounded-t-[20px] pt-3 pb-5 shadow-2xl">
              <div className="px-5 pb-3 flex items-center justify-between border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowBirthdaySheet(false)}
                  className="text-[14.5px] font-medium text-[#20c9f7] cursor-pointer"
                >
                  Cancel
                </button>
                <span className="text-[15.5px] font-medium text-slate-900">Date</span>
                <button
                  type="button"
                  onClick={async () => {
                    const nextDob = `${wheelYear}-${String(wheelMonth).padStart(2, '0')}-${String(
                      safeWheelDay
                    ).padStart(2, '0')}`;
                    setBirthday(nextDob);
                    setShowBirthdaySheet(false);
                    await persistSetup({ birthday: nextDob }, `Birthday updated!`);
                  }}
                  className="text-[14.5px] font-medium text-[#20c9f7] cursor-pointer"
                >
                  Confirm
                </button>
              </div>
              <div className="px-3 pt-2">
                <DateWheelPicker
                  day={safeWheelDay}
                  month={wheelMonth}
                  year={wheelYear}
                  onChangeDay={setWheelDay}
                  onChangeMonth={setWheelMonth}
                  onChangeYear={setWheelYear}
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODAL: EDIT PRICE TAG (Screenshot 9) ==================== */}
        {showPriceTagSheet && (
          <div
            className="absolute inset-0 z-40 bg-black/45 flex items-center justify-center p-5"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowPriceTagSheet(false);
            }}
          >
            <div className="w-full max-w-[310px] rounded-[24px] bg-white px-5 pt-6 pb-5 shadow-2xl">
              <h4 className="text-[17px] font-medium text-slate-900 text-center mb-3">
                Edit Price Tag
              </h4>

              <div className="max-h-[300px] overflow-y-auto space-y-0.5 pr-0.5">
                {FRIEND_PRICE_TAGS.map((pt) => {
                  const cleanLabel = pt.label.replace(/\s*🌸/g, '');
                  const selected = draftPriceTag === pt.value;
                  return (
                    <button
                      key={pt.value}
                      type="button"
                      onClick={() => {
                        setDraftPriceTag(pt.value);
                        soundFx.click();
                      }}
                      className="w-full py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span
                        className={`text-[14px] flex items-center gap-2 ${
                          pt.vipOnly ? 'text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        <span>{cleanLabel}</span>
                        {pt.vipOnly && <VipPill />}
                      </span>
                      <span
                        className={`w-[20px] h-[20px] rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                          selected ? 'border-[#20c9f7]' : 'border-slate-200'
                        }`}
                      >
                        {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#20c9f7]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setDraftRequiresGift((v) => !v)}
                className="w-full mt-3 py-2 flex items-center justify-center gap-1.5 text-[11.5px] text-slate-400 cursor-pointer"
              >
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    draftRequiresGift ? 'border-[#20c9f7] bg-[#20c9f7]' : 'border-slate-200'
                  }`}
                >
                  {draftRequiresGift && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
                </span>
                <span>Cannot add me as friend for free</span>
                <VipPill />
              </button>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowPriceTagSheet(false)}
                  className="h-10 rounded-full border border-[#20c9f7] text-[#20c9f7] text-[14px] font-medium hover:bg-sky-50 cursor-pointer"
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
                      'Price tag updated!'
                    );
                  }}
                  className="h-10 rounded-full bg-[#20c9f7] hover:bg-sky-500 text-white text-[14px] font-medium shadow-sm cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== GENDER LOCK NOTICE ==================== */}
        {showGenderNotice && (
          <div
            className="absolute inset-0 z-40 bg-black/45 flex items-center justify-center p-6"
            onClick={() => setShowGenderNotice(false)}
          >
            <div
              className="w-full max-w-[280px] rounded-2xl bg-white p-5 text-center space-y-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-10 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <Lock className="w-5 h-5" />
              </div>
              <div className="text-[15px] font-medium text-slate-900">Gender: {genderLabel}</div>
              <p className="text-[12px] text-slate-400">
                Gender cannot be changed after profile setup.
              </p>
              <button
                type="button"
                onClick={() => setShowGenderNotice(false)}
                className="w-full h-9 rounded-full bg-[#20c9f7] text-white text-[13.5px] font-medium cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* ==================== BOTTOM SHEET: PROFILE STYLE SELECTION ==================== */}
        {showProfileStyleSheet && (
          <div
            className="absolute inset-0 z-40 bg-black/45 flex flex-col justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowProfileStyleSheet(false);
            }}
          >
            <div className="bg-white rounded-t-[26px] p-5 space-y-4 shadow-2xl">
              <h4 className="text-[15.5px] font-medium text-slate-900 text-center">
                Profile Style Selection
              </h4>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'avatar_only', title: 'Display avatar only', preview: 'photo' },
                    { id: 'show_second', title: '3D Avatar on 2nd Page', preview: 'second' },
                    { id: 'show_first', title: '3D Avatar on 1st Page', preview: 'first' },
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
                          selected ? 'border-[#20c9f7] bg-sky-50' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#20c9f7] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                        <div className="mt-2">
                          <AvatarCharacter
                            preset={avatarPreset}
                            photoUrl={opt.preview === 'photo' ? photoUrl || undefined : undefined}
                            size={46}
                            preferAvatar={opt.preview !== 'photo'}
                          />
                        </div>
                        <div className="w-full space-y-1">
                          <div className="h-1.5 rounded bg-slate-200 w-3/4 mx-auto" />
                          <div className="grid grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((n) => (
                              <div key={n} className="h-2.5 rounded bg-slate-200" />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10.5px] font-medium leading-tight ${
                          selected ? 'text-[#20c9f7]' : 'text-slate-600'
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
                  await persistSetup({ profileStyle }, 'Profile style saved!');
                  setShowProfileStyleSheet(false);
                }}
                className="w-full h-11 rounded-full bg-[#20c9f7] text-white font-medium text-[14px] shadow-md cursor-pointer"
              >
                {busy ? 'Saving...' : 'SAVE'}
              </button>
            </div>
          </div>
        )}
      </div>

      <LevelSystemModal
        isOpen={showLevelModal}
        initialTab="active"
        user={{ ...currentUser, photoUrl: photoUrl || currentUser.photoUrl }}
        gamerStats={playerStats}
        onClose={() => setShowLevelModal(false)}
      />
    </div>,
    document.body
  );
};
