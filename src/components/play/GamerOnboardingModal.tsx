import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { AvatarPreset, GamerProgressClient } from '../../types/playHub';
import {
  AVATAR_PRESET_CHOICES,
  COUNTRY_OPTIONS,
  getCountryFlag,
} from '../../data/playCountries';
import { AvatarCharacter } from './PlayArtworks';
import { getAuthHeaders, updateUserProfile } from '../../services/userService';
import { soundFx } from '../../utils/soundFx';

interface GamerOnboardingModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  playerStats?: Partial<GamerProgressClient> | null;
  onClose: () => void;
  onCompleted: (updatedUser: UserProfile, updatedProgress?: GamerProgressClient) => void;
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

const YEARS = Array.from({ length: 48 }, (_, i) => 1966 + i); // 1966..2013

export const GamerOnboardingModal: React.FC<GamerOnboardingModalProps> = ({
  isOpen,
  currentUser,
  playerStats,
  onClose,
  onCompleted,
}) => {
  const existingDob = playerStats?.birthday || currentUser.dob || '2005-08-15';
  const [initY, initM, initD] = existingDob.split('-').map((n) => Number(n));

  const [step, setStep] = useState<'birthday' | 'profile'>('birthday');
  const [day, setDay] = useState<number>(initD >= 1 && initD <= 31 ? initD : 13);
  const [month, setMonth] = useState<number>(initM >= 1 && initM <= 12 ? initM : 12);
  const [year, setYear] = useState<number>(initY >= 1966 && initY <= 2013 ? initY : 2006);

  const [nickname, setNickname] = useState<string>(currentUser.fullName || '');
  const [gender, setGender] = useState<'female' | 'male'>(
    (playerStats?.gender || currentUser.gender || '').toLowerCase() === 'female' ? 'female' : 'male'
  );
  const [country, setCountry] = useState<string>(
    playerStats?.country || currentUser.country || 'India'
  );
  const [selectedPresetIdx, setSelectedPresetIdx] = useState<number>(() => {
    const g = (playerStats?.gender || currentUser.gender || '').toLowerCase();
    return g === 'female' ? 0 : 2;
  });
  const [customPhoto, setCustomPhoto] = useState<string>(currentUser.photoUrl || '');
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const maxDayInMonth = useMemo(() => {
    return new Date(year, month, 0).getDate();
  }, [year, month]);

  const safeDay = Math.min(day, maxDayInMonth);

  const formattedDobDisplay = `${String(safeDay).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  const isoDob = `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_OPTIONS;
    return COUNTRY_OPTIONS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  if (!isOpen) return null;

  const selectedAvatarChoice = AVATAR_PRESET_CHOICES[selectedPresetIdx] || AVATAR_PRESET_CHOICES[0];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setErrorMsg('कृपया 3MB से कम आकार की फोटो चुनें।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomPhoto(reader.result);
        setErrorMsg('');
        soundFx.pop();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (markComplete: boolean) => {
    const cleanName = nickname.trim() || currentUser.fullName;
    if (!cleanName) {
      setErrorMsg('कृपया अपना Nickname लिखें।');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      const payload = {
        userId: currentUser.userId,
        fullName: cleanName,
        birthday: isoDob,
        gender: (playerStats?.gender || currentUser.gender) ? undefined : gender,
        country,
        avatarPreset: selectedAvatarChoice.preset as AvatarPreset,
        photoUrl: customPhoto || undefined,
        onboardingDone: markComplete,
      };
      const res = await fetch('/api/gaming/profile-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'प्रोफाइल सेव नहीं हो सकी।');
      }
      const nextUser = updateUserProfile({
        ...currentUser,
        fullName: cleanName,
        dob: isoDob,
        gender: currentUser.gender || gender,
        country,
        photoUrl: customPhoto || currentUser.photoUrl,
        onboardingDone: markComplete,
        gamerStats: data.progress
          ? {
              ...(currentUser.gamerStats || {}),
              ...data.progress,
            }
          : currentUser.gamerStats,
      });
      soundFx.win();
      onCompleted(nextUser, data.progress);
    } catch (err: any) {
      setErrorMsg(err?.message || 'प्रोफाइल सेव करने में त्रुटि आई।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-[28px] bg-white text-slate-900 shadow-2xl overflow-hidden relative border border-slate-200 max-h-[92dvh] flex flex-col">
        {/* Top Skip / Close */}
        <div className="flex items-center justify-between px-5 pt-4 pb-1 shrink-0">
          {step === 'profile' ? (
            <button
              type="button"
              onClick={() => setStep('birthday')}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              ← Back
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-600 text-[10px] font-black">
              <Sparkles className="w-3 h-3" /> Step {step === 'birthday' ? '1' : '2'} / 2
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP 1: BIRTHDAY PICKER */}
        {step === 'birthday' && (
          <div className="px-6 py-5 flex-1 overflow-y-auto flex flex-col justify-between gap-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl font-black tracking-tight text-slate-900">
                Welcome to IOIS Play
              </h2>
              <p className="text-sm font-semibold text-slate-400">Enter your birthday</p>
            </div>

            <div className="border-b border-slate-200 pb-2 text-center">
              <span className="text-xl font-bold tracking-wider text-slate-800 tabular-nums">
                {formattedDobDisplay}
              </span>
            </div>

            {/* 3-Column Interactive Wheel Picker */}
            <div className="relative grid grid-cols-3 gap-2 py-2 select-none">
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-11 border-y border-slate-200 bg-sky-50/50 rounded-xl pointer-events-none" />

              {/* Day Wheel */}
              <div className="flex flex-col items-center z-10">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setDay((d) => (d <= 1 ? maxDayInMonth : d - 1));
                  }}
                  className="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"
                  aria-label="Previous Day"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <div className="space-y-1.5 text-center w-full">
                  <div className="text-xs text-slate-300 tabular-nums">
                    {safeDay - 2 >= 1 ? safeDay - 2 : maxDayInMonth + (safeDay - 2)}
                  </div>
                  <div className="text-sm text-slate-400 tabular-nums">
                    {safeDay - 1 >= 1 ? safeDay - 1 : maxDayInMonth}
                  </div>
                  <div className="h-9 flex items-center justify-center text-lg font-black text-slate-900 tabular-nums">
                    {safeDay}
                  </div>
                  <div className="text-sm text-slate-400 tabular-nums">
                    {safeDay + 1 <= maxDayInMonth ? safeDay + 1 : 1}
                  </div>
                  <div className="text-xs text-slate-300 tabular-nums">
                    {safeDay + 2 <= maxDayInMonth ? safeDay + 2 : (safeDay + 2) - maxDayInMonth}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setDay((d) => (d >= maxDayInMonth ? 1 : d + 1));
                  }}
                  className="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"
                  aria-label="Next Day"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {/* Month Wheel */}
              <div className="flex flex-col items-center z-10">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setMonth((m) => (m <= 1 ? 12 : m - 1));
                  }}
                  className="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"
                  aria-label="Previous Month"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <div className="space-y-1.5 text-center w-full">
                  <div className="text-xs text-slate-300 truncate">
                    {MONTHS[(month - 3 + 12) % 12]}
                  </div>
                  <div className="text-sm text-slate-400 truncate">
                    {MONTHS[(month - 2 + 12) % 12]}
                  </div>
                  <div className="h-9 flex items-center justify-center text-base sm:text-lg font-black text-slate-900 truncate">
                    {MONTHS[month - 1]}
                  </div>
                  <div className="text-sm text-slate-400 truncate">
                    {MONTHS[month % 12]}
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    {MONTHS[(month + 1) % 12]}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setMonth((m) => (m >= 12 ? 1 : m + 1));
                  }}
                  className="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"
                  aria-label="Next Month"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {/* Year Wheel */}
              <div className="flex flex-col items-center z-10">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setYear((y) => (y <= YEARS[0] ? YEARS[YEARS.length - 1] : y - 1));
                  }}
                  className="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"
                  aria-label="Previous Year"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <div className="space-y-1.5 text-center w-full">
                  <div className="text-xs text-slate-300 tabular-nums">{year - 2}</div>
                  <div className="text-sm text-slate-400 tabular-nums">{year - 1}</div>
                  <div className="h-9 flex items-center justify-center text-lg font-black text-slate-900 tabular-nums">
                    {year}
                  </div>
                  <div className="text-sm text-slate-400 tabular-nums">{year + 1}</div>
                  <div className="text-xs text-slate-300 tabular-nums">{year + 2}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setYear((y) => (y >= YEARS[YEARS.length - 1] ? YEARS[0] : y + 1));
                  }}
                  className="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"
                  aria-label="Next Year"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <p className="text-center text-xs text-slate-400 font-medium">
                *Your birthday won&apos;t be shown publicly
              </p>
              <button
                type="button"
                onClick={() => {
                  soundFx.pop();
                  setStep('profile');
                }}
                className="w-full h-12 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#1cc4f8] hover:brightness-105 text-white font-black text-base shadow-[0_8px_22px_rgba(34,211,238,0.35)] cursor-pointer transition active:scale-[0.98]"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: COMPLETE PERSONAL PROFILE */}
        {step === 'profile' && (
          <div className="px-6 py-4 flex-1 overflow-y-auto space-y-5">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-black tracking-tight text-slate-900">
                Welcome to IOIS Play
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Complete Personal Profile and Get to Know More Friends
              </p>
            </div>

            {/* Horizontal 3D Avatar Carousel + Photo Upload Badge */}
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-3 overflow-x-auto py-2 px-1">
                {AVATAR_PRESET_CHOICES.map((item, idx) => {
                  const isCenter = idx === selectedPresetIdx;
                  return (
                    <div key={item.id} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPresetIdx(idx);
                          setCustomPhoto('');
                          if (!playerStats?.gender && !currentUser.gender && item.gender) {
                            setGender(item.gender);
                          }
                          soundFx.pop();
                        }}
                        className={`rounded-full transition cursor-pointer ${
                          isCenter
                            ? 'scale-110 ring-4 ring-sky-400 shadow-lg'
                            : 'opacity-70 hover:opacity-100 scale-90'
                        }`}
                      >
                        <AvatarCharacter
                          preset={item.preset}
                          photoUrl={isCenter && customPhoto ? customPhoto : undefined}
                          size={isCenter ? 74 : 52}
                          preferAvatar={!customPhoto || !isCenter}
                        />
                      </button>

                      {isCenter && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-800 hover:bg-sky-50 cursor-pointer"
                          title="फोटो अपलोड करें"
                        >
                          <Camera className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              {customPhoto && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> Change Uploaded Photo
                  </button>
                </div>
              )}
            </div>

            {/* Nickname with Clear X */}
            <div className="relative border-b border-slate-200 pb-1">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={32}
                placeholder="Enter Nickname"
                className="w-full text-center text-base font-bold text-slate-900 outline-none bg-transparent py-1.5 pr-8"
              />
              {nickname && (
                <button
                  type="button"
                  onClick={() => setNickname('')}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-300 hover:bg-slate-400 text-white flex items-center justify-center text-xs cursor-pointer"
                  aria-label="Clear nickname"
                >
                  ×
                </button>
              )}
            </div>

            {/* Female / Male Cards */}
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={Boolean(playerStats?.gender || currentUser.gender)}
                  onClick={() => {
                    setGender('female');
                    soundFx.click();
                  }}
                  className={`h-12 rounded-full flex items-center gap-2.5 px-3 font-black text-sm transition cursor-pointer border ${
                    gender === 'female'
                      ? 'bg-pink-50 border-pink-400 text-pink-600 shadow-sm'
                      : 'bg-slate-100 border-transparent text-slate-500 hover:bg-slate-200'
                  } disabled:opacity-75`}
                >
                  <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-base shadow-xs shrink-0">
                    👩
                  </span>
                  <span>Female</span>
                  {gender === 'female' && <Check className="w-4 h-4 ml-auto text-pink-500" />}
                </button>

                <button
                  type="button"
                  disabled={Boolean(playerStats?.gender || currentUser.gender)}
                  onClick={() => {
                    setGender('male');
                    soundFx.click();
                  }}
                  className={`h-12 rounded-full flex items-center gap-2.5 px-3 font-black text-sm transition cursor-pointer border ${
                    gender === 'male'
                      ? 'bg-sky-50 border-sky-400 text-sky-600 shadow-sm'
                      : 'bg-slate-100 border-transparent text-slate-500 hover:bg-slate-200'
                  } disabled:opacity-75`}
                >
                  <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-base shadow-xs shrink-0">
                    🧑
                  </span>
                  <span>Male</span>
                  {gender === 'male' && <Check className="w-4 h-4 ml-auto text-sky-500" />}
                </button>
              </div>
              <p className="text-center text-[11px] text-slate-400">
                * Gender cannot be changed later
              </p>
            </div>

            {/* Country / Region Selector */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setCountryPickerOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-bold text-slate-800 cursor-pointer transition"
              >
                <span className="text-lg leading-none">{getCountryFlag(country)}</span>
                <span>{country}</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-600 text-center">
                {errorMsg}
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveProfile(true)}
                className="w-full h-12 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#1cc4f8] hover:brightness-105 disabled:opacity-60 text-white font-black text-base shadow-[0_8px_22px_rgba(34,211,238,0.35)] cursor-pointer transition"
              >
                {saving ? 'Saving...' : 'Save (+50 IOIS Coins Bonus)'}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 text-center text-sm font-bold text-sky-500 hover:underline cursor-pointer"
              >
                Fill in Later
              </button>
            </div>
          </div>
        )}

        {/* COUNTRY SEARCHABLE PICKER OVERLAY */}
        {countryPickerOpen && (
          <div className="absolute inset-0 z-30 bg-white flex flex-col animate-fadeIn">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Search country or region..."
                  autoFocus
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <button
                type="button"
                onClick={() => setCountryPickerOpen(false)}
                className="px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredCountries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setCountry(c.name);
                    setCountryPickerOpen(false);
                    soundFx.click();
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-sky-50 text-left cursor-pointer transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl leading-none">{c.flag}</span>
                    <span className="text-sm font-bold text-slate-800">{c.name}</span>
                  </div>
                  {country === c.name && <Check className="w-4 h-4 text-sky-500" />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
