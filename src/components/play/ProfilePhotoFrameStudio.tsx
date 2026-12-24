import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  Clock,
  Coins,
  Crop,
  ImagePlus,
  Loader2,
  Lock,
  Move,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Contrast,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { GamerProgressClient } from '../../types/playHub';
import {
  SHOWCASE_FRAMES,
  ShowcaseFrameCategory,
  ShowcaseFrameItem,
  addSpentGoldOnFrames,
  checkShowcaseFrameStatus,
  getOwnedShowcaseFrames,
  getSpentGoldOnFrames,
  isShowcaseFrameId,
  saveOwnedShowcaseFrame,
} from '../../data/showcaseFramesCatalog';
import { getProfileFrameById } from '../../data/profileFramesData';
import { ShowcaseFrameArt } from './ShowcaseFrameArt';
import { DEFAULT_AVATAR_SVG, PRESET_AVATARS } from '../../utils/defaultAvatar';
import { updateUserProfileAsync } from '../../services/userService';
import { emitLiveToast } from '../../utils/celebrationBus';

export interface ProfilePhotoFrameStudioProps {
  isOpen: boolean;
  initialTab?: 'photo' | 'frames';
  user: UserProfile;
  gamerStats?: Partial<GamerProgressClient> | null;
  onClose: () => void;
  onUserUpdated?: (updatedUser: UserProfile) => void;
  onOpenClassicFrames?: () => void;
}

const FILTER_TABS: Array<{ id: 'all' | ShowcaseFrameCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'shop', label: 'Shop' },
  { id: 'gacha', label: 'Gacha' },
  { id: 'chest', label: 'Chest' },
  { id: 'vip_event', label: 'VIP / Event' },
];

export const ProfilePhotoFrameStudio: React.FC<ProfilePhotoFrameStudioProps> = ({
  isOpen,
  initialTab = 'photo',
  user,
  gamerStats,
  onClose,
  onUserUpdated,
  onOpenClassicFrames,
}) => {
  const [activeTab, setActiveTab] = useState<'photo' | 'frames'>(initialTab);
  const [category, setCategory] = useState<'all' | ShowcaseFrameCategory>('all');

  // Photo adjust state
  const [sourcePhoto, setSourcePhoto] = useState<string>(user.photoUrl?.trim() || DEFAULT_AVATAR_SVG);
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [hasEdits, setHasEdits] = useState<boolean>(false);
  const [isSavingPhoto, setIsSavingPhoto] = useState<boolean>(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Frame selection & unlock state
  const resolvedEquippedId = useMemo(() => {
    if (typeof window !== 'undefined' && user.userId) {
      const saved = window.localStorage.getItem(`iois_user_frame_${user.userId}`);
      if (saved) return saved;
    }
    return user.profileFrameId || 'sc-royal-crown-vip';
  }, [user.userId, user.profileFrameId, isOpen]);

  const [equippedFrameId, setEquippedFrameId] = useState<string>(resolvedEquippedId);
  const [selectedFrameId, setSelectedFrameId] = useState<string>(
    isShowcaseFrameId(resolvedEquippedId) ? resolvedEquippedId : SHOWCASE_FRAMES[0].id
  );
  const [ownedMap, setOwnedMap] = useState(() => getOwnedShowcaseFrames(user.userId));
  const [spentGold, setSpentGold] = useState<number>(() => getSpentGoldOnFrames(user.userId));
  const [frameBusy, setFrameBusy] = useState<boolean>(false);
  const [unlockHint, setUnlockHint] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setSourcePhoto(user.photoUrl?.trim() || DEFAULT_AVATAR_SVG);
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setHasEdits(false);
    setPhotoError(null);
    setUnlockHint(null);
    const saved =
      (typeof window !== 'undefined' && user.userId && window.localStorage.getItem(`iois_user_frame_${user.userId}`)) ||
      user.profileFrameId ||
      'sc-royal-crown-vip';
    setEquippedFrameId(saved);
    setSelectedFrameId(isShowcaseFrameId(saved) ? saved : SHOWCASE_FRAMES[0].id);
    setOwnedMap(getOwnedShowcaseFrames(user.userId));
    setSpentGold(getSpentGoldOnFrames(user.userId));
  }, [isOpen, initialTab, user.userId, user.photoUrl, user.profileFrameId]);

  const rawCoins = Number(gamerStats?.coins ?? user.gamerStats?.coins ?? 0);
  const availableCoins = Math.max(0, rawCoins - spentGold);
  const userLevel = Number(gamerStats?.level ?? user.gamerStats?.level ?? 1);
  const userWins = Number(gamerStats?.wins ?? user.gamerStats?.wins ?? 0);
  const userVoiceMins = Number(gamerStats?.voiceMinutes ?? user.gamerStats?.voiceMinutes ?? 0);

  const conditionCtx = useMemo(
    () => ({
      coins: availableCoins,
      level: userLevel,
      wins: userWins,
      voiceMinutes: userVoiceMins,
      ownedMap,
    }),
    [availableCoins, userLevel, userWins, userVoiceMins, ownedMap]
  );

  const selectedFrame: ShowcaseFrameItem = useMemo(
    () => SHOWCASE_FRAMES.find((f) => f.id === selectedFrameId) || SHOWCASE_FRAMES[0],
    [selectedFrameId]
  );

  const selectedStatus = useMemo(
    () => checkShowcaseFrameStatus(selectedFrame, conditionCtx),
    [selectedFrame, conditionCtx]
  );

  const filteredFrames = useMemo(
    () => (category === 'all' ? SHOWCASE_FRAMES : SHOWCASE_FRAMES.filter((f) => f.category === category)),
    [category]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setPhotoError('Image size must be under 12MB.');
      return;
    }
    setPhotoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourcePhoto(reader.result);
        setZoom(1.08);
        setPanX(0);
        setPanY(0);
        setRotation(0);
        setBrightness(100);
        setContrast(100);
        setHasEdits(true);
      }
    };
    reader.onerror = () => setPhotoError('Could not read the selected image.');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const resetAdjustments = () => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setHasEdits(false);
  };

  const onPointerDownPreview = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: panX, origY: panY };
  };

  const onPointerMovePreview = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPanX(Math.max(-90, Math.min(90, dragRef.current.origX + dx)));
    setPanY(Math.max(-90, Math.min(90, dragRef.current.origY + dy)));
    setHasEdits(true);
  };

  const onPointerUpPreview = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  const renderCroppedDataUrl = async (): Promise<string> => {
    const OUTPUT = 420;
    const PREVIEW_DIAMETER = 176;
    const scaleFactor = OUTPUT / PREVIEW_DIAMETER;

    return new Promise((resolve, reject) => {
      const img = new Image();
      if (/^https?:\/\//i.test(sourcePhoto)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = OUTPUT;
          canvas.height = OUTPUT;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Canvas unavailable'));

          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(0, 0, OUTPUT, OUTPUT);

          ctx.save();
          ctx.translate(OUTPUT / 2 + panX * scaleFactor, OUTPUT / 2 + panY * scaleFactor);
          ctx.rotate((rotation * Math.PI) / 180);
          ctx.scale(zoom, zoom);
          try {
            ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
          } catch {
            // Older Safari fallback
          }

          const iw = img.naturalWidth || OUTPUT;
          const ih = img.naturalHeight || OUTPUT;
          const coverScale = Math.max(OUTPUT / iw, OUTPUT / ih);
          const drawW = iw * coverScale;
          const drawH = ih * coverScale;
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();

          // Keep comfortably under 250KB cache cap in userService
          let dataUrl = canvas.toDataURL('image/jpeg', 0.84);
          if (dataUrl.length > 220_000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          }
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Could not process image. Please try another photo.'));
      img.src = sourcePhoto;
    });
  };

  const handleSavePhoto = async () => {
    setIsSavingPhoto(true);
    setPhotoError(null);
    try {
      let finalUrl = sourcePhoto;
      if (hasEdits || sourcePhoto.startsWith('data:')) {
        try {
          finalUrl = await renderCroppedDataUrl();
        } catch {
          // If cross-origin preset blocks canvas read, save URL directly
          if (sourcePhoto.startsWith('data:')) {
            throw new Error('Could not crop photo. Please try a different image.');
          }
        }
      }

      const updated = await updateUserProfileAsync({
        ...user,
        photoUrl: finalUrl,
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('iois_user_frame_updated'));
      }
      onUserUpdated?.({ ...updated, photoUrl: finalUrl });
      emitLiveToast({ kind: 'moment', title: 'Profile photo saved!' });
      setHasEdits(false);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to save photo.');
    } finally {
      setIsSavingPhoto(false);
    }
  };

  const persistEquipFrame = async (frameId: string, nextOwned?: typeof ownedMap) => {
    setFrameBusy(true);
    setUnlockHint(null);
    try {
      if (typeof window !== 'undefined' && user.userId) {
        window.localStorage.setItem(`iois_user_frame_${user.userId}`, frameId);
      }
      const updated = await updateUserProfileAsync({
        ...user,
        profileFrameId: frameId,
      });
      setEquippedFrameId(frameId);
      if (nextOwned) setOwnedMap(nextOwned);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('iois_user_frame_updated'));
      }
      onUserUpdated?.({ ...updated, profileFrameId: frameId });
      const info = getProfileFrameById(frameId);
      emitLiveToast({ kind: 'gift', title: `${info.name} equipped!` });
    } catch (err) {
      setUnlockHint(err instanceof Error ? err.message : 'Could not equip frame.');
    } finally {
      setFrameBusy(false);
    }
  };

  const handlePrimaryFrameAction = async () => {
    if (selectedFrame.id === equippedFrameId) return;

    // 1. Owned or unlocked by real condition
    if (selectedStatus.unlocked) {
      const nextOwned = selectedStatus.owned
        ? ownedMap
        : saveOwnedShowcaseFrame(
            user.userId,
            selectedFrame.id,
            selectedFrame.category,
            selectedFrame.durationDays
          );
      await persistEquipFrame(selectedFrame.id, nextOwned);
      return;
    }

    // 2. Gold Shop purchase
    if (selectedFrame.category === 'shop' && selectedFrame.priceGold) {
      if (selectedStatus.canBuyGold) {
        const nextSpent = addSpentGoldOnFrames(user.userId, selectedFrame.priceGold);
        setSpentGold(nextSpent);
        const nextOwned = saveOwnedShowcaseFrame(user.userId, selectedFrame.id, 'shop');
        await persistEquipFrame(selectedFrame.id, nextOwned);
      } else {
        setUnlockHint(`Need ${selectedStatus.missingGold} more Gold. Claim Daily Tasks to earn Gold.`);
      }
      return;
    }

    // 3. Locked condition info
    setUnlockHint(selectedFrame.actionHint);
  };

  const previewFrameId = activeTab === 'frames' ? selectedFrame.id : equippedFrameId;
  const activePreviewIsShowcase = isShowcaseFrameId(previewFrameId);
  const classicFrame = !activePreviewIsShowcase ? getProfileFrameById(previewFrameId) : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1300] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Profile Photo & Frame Studio"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[436px] max-h-[94dvh] sm:max-h-[88dvh] bg-white text-slate-900 rounded-t-[26px] sm:rounded-[26px] shadow-2xl overflow-hidden flex flex-col border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Clean Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#eff8ff] via-white to-[#fff7ed] border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-sm shrink-0">
              {activeTab === 'photo' ? <Camera className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-[14px] font-black text-slate-900 leading-tight truncate">
                Photo & Frame Studio
              </h3>
              <p className="text-[10.5px] font-semibold text-slate-500 truncate">
                Upload, adjust & live frame preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="px-2 py-1 rounded-full bg-amber-50 border border-amber-200 flex items-center gap-1 text-[11px] font-black text-amber-700 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-500" />
              <span>{availableCoins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close studio"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Tabs */}
        <div className="px-3.5 pt-2.5 pb-2 bg-white shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setActiveTab('photo')}
              className={`py-2 rounded-lg text-[12px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                activeTab === 'photo'
                  ? 'bg-white text-sky-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Photo Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('frames')}
              className={`py-2 rounded-lg text-[12px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                activeTab === 'frames'
                  ? 'bg-white text-sky-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Profile Frames</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar px-3.5 pb-4">
          {activeTab === 'photo' ? (
            <div className="space-y-3">
              {/* Interactive Live Crop + Frame Preview Stage */}
              <div
                className="relative rounded-2xl py-6 px-4 flex flex-col items-center justify-center overflow-hidden border border-sky-100"
                style={{
                  background: 'radial-gradient(circle at 50% 42%, #e0f5ff 0%, #bae6fd 58%, #93d5fb 100%)',
                }}
              >
                <div
                  className={`relative w-[176px] h-[176px] flex items-center justify-center select-none touch-none ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                  onPointerDown={onPointerDownPreview}
                  onPointerMove={onPointerMovePreview}
                  onPointerUp={onPointerUpPreview}
                  onPointerCancel={onPointerUpPreview}
                >
                  <div
                    className={`relative w-full h-full rounded-full overflow-hidden bg-slate-900 shadow-[0_14px_32px_rgba(14,116,144,0.3)] ${
                      classicFrame ? `p-[5px] ${classicFrame.cssClass || classicFrame.effectClass}` : ''
                    }`}
                  >
                    <div className="relative w-full h-full rounded-full overflow-hidden bg-slate-800">
                      <img
                        src={sourcePhoto}
                        alt="Profile preview"
                        draggable={false}
                        onError={() => {
                          if (sourcePhoto !== DEFAULT_AVATAR_SVG) setSourcePhoto(DEFAULT_AVATAR_SVG);
                        }}
                        className="w-full h-full object-cover object-top pointer-events-none select-none"
                        style={{
                          transform: `translate(${panX}px, ${panY}px) scale(${zoom}) rotate(${rotation}deg)`,
                          filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                          transition: isDragging ? 'none' : 'transform 120ms ease-out',
                        }}
                      />
                    </div>
                  </div>
                  {activePreviewIsShowcase && <ShowcaseFrameArt frameId={previewFrameId} />}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-white/85 backdrop-blur text-slate-700 text-[10.5px] font-bold flex items-center gap-1 shadow-xs">
                    <Move className="w-3 h-3 text-sky-600" />
                    Drag to adjust
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('frames')}
                    className="px-2.5 py-1 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    Change Frame
                  </button>
                </div>
              </div>

              {photoError && (
                <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
                  {photoError}
                </div>
              )}

              {/* Upload & Quick Rotate Actions */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="col-span-2 py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-[12px] font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition active:scale-[0.98]"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>Upload New Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRotation((r) => (r + 90) % 360);
                    setHasEdits(true);
                  }}
                  className="py-2.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                  title="Rotate 90 degrees"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Rotate</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Adjust Sliders */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-700 flex items-center gap-1.5">
                    <Crop className="w-3.5 h-3.5 text-sky-600" />
                    Adjust Controls
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPanX(0);
                        setPanY(0);
                        setHasEdits(true);
                      }}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Center
                    </button>
                    <button
                      type="button"
                      onClick={resetAdjustments}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Reset
                    </button>
                  </div>
                </div>

                {/* Zoom */}
                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-600">
                    <span className="flex items-center gap-1">
                      <ZoomIn className="w-3 h-3 text-sky-500" /> Zoom
                    </span>
                    <span className="tabular-nums text-slate-800">{zoom.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.02}
                    value={zoom}
                    onChange={(e) => {
                      setZoom(Number(e.target.value));
                      setHasEdits(true);
                    }}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </label>

                {/* Brightness */}
                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-600">
                    <span className="flex items-center gap-1">
                      <Sun className="w-3 h-3 text-amber-500" /> Brightness
                    </span>
                    <span className="tabular-nums text-slate-800">{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={140}
                    step={1}
                    value={brightness}
                    onChange={(e) => {
                      setBrightness(Number(e.target.value));
                      setHasEdits(true);
                    }}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </label>

                {/* Contrast */}
                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-600">
                    <span className="flex items-center gap-1">
                      <Contrast className="w-3 h-3 text-indigo-500" /> Contrast
                    </span>
                    <span className="tabular-nums text-slate-800">{contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={140}
                    step={1}
                    value={contrast}
                    onChange={(e) => {
                      setContrast(Number(e.target.value));
                      setHasEdits(true);
                    }}
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </label>
              </div>

              {/* Quick Avatar Presets */}
              <div className="space-y-1.5">
                <span className="text-[10.5px] font-black text-slate-500 uppercase tracking-wide">
                  Quick Avatars
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {PRESET_AVATARS.slice(0, 5).map((preset, idx) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSourcePhoto(preset.url);
                        setZoom(1);
                        setPanX(0);
                        setPanY(0);
                        setRotation(0);
                        setHasEdits(true);
                      }}
                      className={`aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition ${
                        sourcePhoto === preset.url
                          ? 'border-sky-500 ring-2 ring-sky-200'
                          : 'border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label || `Preset ${idx + 1}`}
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Live Large Frame Preview Stage */}
              <div
                className="rounded-2xl p-4 flex flex-col items-center justify-center relative border border-slate-200/80 overflow-hidden"
                style={{ background: selectedFrame.tileBg }}
              >
                <div className="relative w-[136px] h-[136px] flex items-center justify-center my-2">
                  <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 shadow-lg border-2 border-white/80">
                    <img
                      src={sourcePhoto}
                      alt={user.fullName}
                      onError={() => {
                        if (sourcePhoto !== DEFAULT_AVATAR_SVG) setSourcePhoto(DEFAULT_AVATAR_SVG);
                      }}
                      className="w-full h-full object-cover object-top"
                      style={{
                        transform: `translate(${panX * 0.77}px, ${panY * 0.77}px) scale(${zoom}) rotate(${rotation}deg)`,
                        filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                      }}
                    />
                  </div>
                  <ShowcaseFrameArt frameId={selectedFrame.id} />
                </div>

                {/* Floating Source & Duration Chips */}
                <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/90 text-slate-800 text-[9.5px] font-black shadow-xs border border-slate-200/70">
                  Frames
                </div>
                <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[9.5px] font-bold flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5 text-amber-300" />
                  <span>{selectedStatus.expiryText || selectedFrame.durationLabel}</span>
                </div>
              </div>

              {/* Selected Frame Condition Card */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-[13.5px] font-black text-slate-900 leading-tight">
                      {selectedFrame.name}
                    </h4>
                    <p className="text-[10.5px] font-semibold text-slate-500 mt-0.5">
                      {selectedFrame.conditionTitle}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-black shrink-0 border ${
                      selectedStatus.unlocked
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : selectedFrame.category === 'shop'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}
                  >
                    {selectedStatus.unlocked ? 'Unlocked' : selectedStatus.statusLabel}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 leading-snug">
                  {selectedFrame.conditionDetail}
                </p>

                {unlockHint && (
                  <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] font-bold">
                    {unlockHint}
                  </div>
                )}

                <button
                  type="button"
                  disabled={frameBusy || selectedFrame.id === equippedFrameId}
                  onClick={handlePrimaryFrameAction}
                  className={`w-full py-2.5 rounded-xl text-[12px] font-black flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-75 disabled:cursor-default ${
                    selectedFrame.id === equippedFrameId
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : selectedStatus.unlocked
                      ? 'bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white shadow-sm'
                      : selectedFrame.category === 'shop' && selectedStatus.canBuyGold
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 shadow-sm'
                      : 'bg-slate-800 hover:bg-slate-900 text-white'
                  }`}
                >
                  {frameBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : selectedFrame.id === equippedFrameId ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Currently Equipped</span>
                    </>
                  ) : selectedStatus.unlocked ? (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Apply Frame Now</span>
                    </>
                  ) : selectedFrame.category === 'shop' && selectedFrame.priceGold ? (
                    <>
                      <Coins className="w-4 h-4" />
                      <span>
                        {selectedStatus.canBuyGold
                          ? `Unlock & Apply (${selectedFrame.priceGold} Gold)`
                          : `Need ${selectedStatus.missingGold} More Gold`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>View Unlock Condition</span>
                    </>
                  )}
                </button>
              </div>

              {/* Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition border ${
                      category === tab.id
                        ? 'bg-sky-500 text-white border-sky-500 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Screenshot-Matched 3-Column Frame Catalog Grid */}
              <div className="grid grid-cols-3 gap-2">
                {filteredFrames.map((item) => {
                  const st = checkShowcaseFrameStatus(item, conditionCtx);
                  const isSelected = selectedFrameId === item.id;
                  const isEquipped = equippedFrameId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedFrameId(item.id);
                        setUnlockHint(null);
                      }}
                      className={`group rounded-2xl p-1.5 text-left transition cursor-pointer flex flex-col border ${
                        isSelected
                          ? 'bg-sky-50/70 border-sky-500 ring-2 ring-sky-200'
                          : 'bg-white border-slate-200/80 hover:border-sky-300'
                      }`}
                    >
                      <div
                        className="relative w-full aspect-square rounded-xl flex items-center justify-center overflow-hidden"
                        style={{ background: item.tileBg }}
                      >
                        <div className="relative w-[62%] h-[62%]">
                          <div className="w-full h-full rounded-full overflow-hidden bg-slate-800 border border-white/80">
                            <img
                              src={sourcePhoto}
                              alt={item.name}
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_AVATAR_SVG;
                              }}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <ShowcaseFrameArt frameId={item.id} />
                        </div>

                        {isEquipped ? (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        ) : !st.unlocked ? (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-slate-900/65 text-white flex items-center justify-center">
                            <Lock className="w-2.5 h-2.5" />
                          </span>
                        ) : null}

                        <span className="absolute bottom-0 inset-x-0 bg-slate-900/50 text-white text-[8px] font-bold text-center py-[2px] tracking-wide">
                          Frames
                        </span>
                      </div>

                      <div className="pt-1.5 px-0.5 min-w-0">
                        <div className="text-[10px] font-black text-slate-800 truncate leading-tight">
                          {item.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[9px] font-bold text-slate-500 truncate">
                          {item.priceGold ? (
                            <span className="text-amber-600 flex items-center gap-0.5 font-black">
                              <Coins className="w-2.5 h-2.5" />
                              {item.priceGold}
                            </span>
                          ) : (
                            <span className="px-1.5 py-[1px] rounded bg-sky-50 text-sky-600 border border-sky-200/80 text-[8px] truncate">
                              {item.sourceBadge}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {onOpenClassicFrames && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenClassicFrames();
                  }}
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer transition"
                >
                  Open More 4D / 8D / 16D Frames →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Bar for Photo Tab */}
        {activeTab === 'photo' && (
          <div className="px-3.5 py-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-bold cursor-pointer transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSavingPhoto}
              onClick={handleSavePhoto}
              className="flex-[1.6] py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white text-[12px] font-black shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-70"
            >
              {isSavingPhoto ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Save Profile Photo</span>
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
