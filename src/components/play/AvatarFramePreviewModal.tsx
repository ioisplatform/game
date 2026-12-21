import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Mic,
  Search,
  Sparkles,
  User,
  Users,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { UserProfile } from '../../types';
import {
  FrameShape,
  PROFILE_FRAMES,
  ProfileFrameDefinition,
  SHAPE_LABELS,
  getProfileFrameById,
} from '../../data/profileFramesData';
import { DEFAULT_AVATAR_SVG, getSafeAvatarUrl } from '../../utils/defaultAvatar';
import { updateUserProfileAsync } from '../../services/userService';
import { soundFx } from '../../utils/soundFx';
import { AvatarCharacter, DEFAULT_AVATAR } from './PlayArtworks';

export interface AvatarFramePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The user whose profile photo/avatar is shown on the preview stage. */
  previewUser: UserProfile;
  /** Currently logged-in user (who receives the equipped frame). */
  currentUser?: UserProfile | null;
  /** Initial dimension filter tab. Defaults to '4d16d' so users immediately test 4D & 16D frames. */
  initialFilter?: '4d16d' | '16d' | '4d' | '8d' | 'all';
  /** Optional explicit frame to focus on when opening. */
  initialFrameId?: string;
  /** Callback fired once a frame is equipped and saved. */
  onEquipFrame?: (frameId: string, updatedUser?: UserProfile) => void;
}

type DimensionTab = '4d16d' | '16d' | '4d' | '8d' | 'all';
type PreviewContextMode = 'stage' | 'voice_seat' | 'member_row';
type PreviewBackdrop = 'cosmic' | 'royal' | 'light';
type PlaybackSpeed = 'slow' | 'normal' | 'turbo';

const BACKDROP_STYLES: Record<PreviewBackdrop, { label: string; className: string; textClass: string }> = {
  cosmic: {
    label: 'Cosmic',
    className:
      'bg-[radial-gradient(circle_at_50%_30%,rgba(56,189,248,0.22),rgba(15,23,42,0.96)_58%,#050814_100%)] border-cyan-500/25',
    textClass: 'text-white',
  },
  royal: {
    label: 'Royal Gold',
    className:
      'bg-[radial-gradient(circle_at_50%_30%,rgba(251,191,36,0.24),rgba(55,20,40,0.92)_58%,#130714_100%)] border-amber-400/30',
    textClass: 'text-amber-50',
  },
  light: {
    label: 'Light Card',
    className:
      'bg-[radial-gradient(circle_at_50%_20%,#ffffff,#eef4ff_62%,#dce8fb_100%)] border-slate-300',
    textClass: 'text-slate-900',
  },
};

function getDimensionBadgeClass(dimension: ProfileFrameDefinition['dimension']) {
  if (dimension === '16D') {
    return 'bg-gradient-to-r from-fuchsia-500 via-amber-400 to-cyan-300 text-slate-950 border-white/80 shadow-[0_0_12px_rgba(232,121,249,0.55)]';
  }
  if (dimension === '8D') {
    return 'bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 border-cyan-200/80';
  }
  if (dimension === '4D') {
    return 'bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 border-amber-100/80';
  }
  return 'bg-slate-800 text-slate-200 border-slate-600';
}

export const AvatarFramePreviewModal: React.FC<AvatarFramePreviewModalProps> = ({
  isOpen,
  onClose,
  previewUser,
  currentUser,
  initialFilter = '4d16d',
  initialFrameId,
  onEquipFrame,
}) => {
  const equipTargetUser = currentUser || previewUser;
  const isOwnProfile = Boolean(
    currentUser && currentUser.userId?.toUpperCase() === previewUser.userId?.toUpperCase()
  );

  const resolvedEquippedId = useMemo(() => {
    const baseId = equipTargetUser?.profileFrameId || previewUser.profileFrameId || '';
    if (baseId) return baseId;
    try {
      const cached = equipTargetUser?.userId
        ? localStorage.getItem(`iois_user_frame_${equipTargetUser.userId}`)
        : null;
      return cached || 'quantum-16d-hypercube';
    } catch {
      return 'quantum-16d-hypercube';
    }
  }, [equipTargetUser?.profileFrameId, equipTargetUser?.userId, previewUser.profileFrameId]);

  const [dimTab, setDimTab] = useState<DimensionTab>(initialFilter);
  const [shapeFilter, setShapeFilter] = useState<FrameShape | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFrameId, setSelectedFrameId] = useState<string>(
    initialFrameId || resolvedEquippedId
  );
  const [equippedId, setEquippedId] = useState<string>(resolvedEquippedId);
  const [contextMode, setContextMode] = useState<PreviewContextMode>('stage');
  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('cosmic');
  const [speed, setSpeed] = useState<PlaybackSpeed>('normal');
  const [zoomPulseOn, setZoomPulseOn] = useState(true);
  const [use3DAvatar, setUse3DAvatar] = useState(false);
  const [pulseSeq, setPulseSeq] = useState(0);
  const [equipBusy, setEquipBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDimTab(initialFilter);
    setEquippedId(resolvedEquippedId);
    setSelectedFrameId(initialFrameId || resolvedEquippedId);
    setToastMsg(null);
    setTilt({ x: 0, y: 0 });
  }, [isOpen, initialFilter, initialFrameId, resolvedEquippedId]);

  const counts = useMemo(() => {
    const c = { d4: 0, d8: 0, d16: 0, all: PROFILE_FRAMES.length };
    PROFILE_FRAMES.forEach((f) => {
      if (f.dimension === '4D') c.d4 += 1;
      else if (f.dimension === '8D') c.d8 += 1;
      else if (f.dimension === '16D') c.d16 += 1;
    });
    return c;
  }, []);

  const filteredFrames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROFILE_FRAMES.filter((f) => {
      if (dimTab === '4d16d' && f.dimension !== '4D' && f.dimension !== '16D') return false;
      if (dimTab === '16d' && f.dimension !== '16D') return false;
      if (dimTab === '4d' && f.dimension !== '4D') return false;
      if (dimTab === '8d' && f.dimension !== '8D') return false;
      if (shapeFilter !== 'all' && f.shape !== shapeFilter) return false;
      if (q) {
        const hay = `${f.name} ${f.nameHi} ${f.dimension} ${f.shape} ${f.badgeLabel || ''} ${f.tier}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dimTab, shapeFilter, searchQuery]);

  const activeFrame = useMemo(() => getProfileFrameById(selectedFrameId), [selectedFrameId]);
  const shapeInfo = SHAPE_LABELS[activeFrame.shape];
  const isSelectedEquipped = activeFrame.id === equippedId;
  const is16D = activeFrame.dimension === '16D';
  const is4D = activeFrame.dimension === '4D';
  const isCircle = activeFrame.shape === 'circle';
  const avatarSrc = getSafeAvatarUrl(previewUser.photoUrl, DEFAULT_AVATAR_SVG);
  const avatarPreset = (previewUser.gamerStats?.avatarPreset || DEFAULT_AVATAR) as any;
  const displayLevel = Number(previewUser.gamerStats?.level ?? 1);

  const cycleFrame = (dir: -1 | 1) => {
    if (filteredFrames.length === 0) return;
    const idx = filteredFrames.findIndex((f) => f.id === activeFrame.id);
    const nextIdx =
      idx === -1
        ? 0
        : (idx + dir + filteredFrames.length) % filteredFrames.length;
    setSelectedFrameId(filteredFrames[nextIdx].id);
    setPulseSeq((n) => n + 1);
    soundFx.pop();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') cycleFrame(1);
      else if (e.key === 'ArrowLeft') cycleFrame(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen || typeof document === 'undefined') return null;

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const strength = is16D ? 22 : is4D ? 15 : 10;
    setTilt({
      x: Number((-ny * strength).toFixed(2)),
      y: Number((nx * strength).toFixed(2)),
    });
  };

  const handleTestPulse = () => {
    setPulseSeq((n) => n + 1);
    soundFx.pop();
  };

  const handleEquip = async () => {
    if (!equipTargetUser?.userId) return;
    setEquipBusy(true);
    setToastMsg(null);
    try {
      try {
        localStorage.setItem(`iois_user_frame_${equipTargetUser.userId}`, activeFrame.id);
      } catch {}
      const updated = await updateUserProfileAsync({
        ...equipTargetUser,
        profileFrameId: activeFrame.id,
      });
      setEquippedId(activeFrame.id);
      setPulseSeq((n) => n + 1);
      window.dispatchEvent(new Event('iois_user_frame_updated'));
      soundFx.win();
      setToastMsg({
        type: 'ok',
        text: `${activeFrame.name} (${activeFrame.dimension}) equipped!`,
      });
      onEquipFrame?.(activeFrame.id, updated);
    } catch (err: any) {
      setToastMsg({
        type: 'err',
        text: err?.message || 'Could not equip frame. Please try again.',
      });
    } finally {
      setEquipBusy(false);
    }
  };

  const speedClass =
    speed === 'slow'
      ? 'iois-fp-speed-slow'
      : speed === 'turbo'
      ? 'iois-fp-speed-turbo'
      : '';

  const renderFramedAvatar = (avatarSizePx: number, extraRingLayers = true) => {
    const showDepthRings = extraRingLayers && (is16D || is4D || activeFrame.dimension === '8D');
    return (
      <div
        key={pulseSeq > 0 ? `stage-${activeFrame.id}-${pulseSeq}` : activeFrame.id}
        className={`relative inline-flex items-center justify-center ${
          pulseSeq > 0 ? 'iois-fp-burst-pop' : ''
        }`}
        style={{ width: avatarSizePx + 24, height: avatarSizePx + 24, transformStyle: 'preserve-3d' }}
      >
        {/* Ambient Back Glow Aura (Deepest Z Layer) */}
        {extraRingLayers && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-5 rounded-full blur-xl iois-fp-ambient-aura"
            style={{
              background: `radial-gradient(circle, ${activeFrame.glowColor}bb 0%, ${activeFrame.glowColor}44 45%, transparent 74%)`,
            }}
          />
        )}

        {/* Outer Holographic 4D / 16D Orbital Halo Ring */}
        {showDepthRings && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-3.5 rounded-full border border-dashed ${
              is16D ? 'iois-fp-ring-outer-16d' : 'iois-fp-ring-outer-4d'
            }`}
            style={{
              borderColor: `${activeFrame.glowColor}cc`,
              boxShadow: is16D
                ? `0 0 22px ${activeFrame.glowColor}99, inset 0 0 18px ${activeFrame.glowColor}55`
                : `0 0 14px ${activeFrame.glowColor}66`,
            }}
          />
        )}

        {/* Extra Second Counter-Spinning Layer for 16D Quantum Frames */}
        {extraRingLayers && is16D && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 rounded-full border border-white/25 iois-fp-orbit-ccw"
            style={{
              boxShadow: `0 0 24px ${activeFrame.glowColor}55`,
            }}
          >
            <span
              className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_12px_#fff]"
              style={{ boxShadow: `0 0 12px ${activeFrame.glowColor}, 0 0 6px #fff` }}
            />
            <span
              className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-2 h-2 rounded-full"
              style={{
                backgroundColor: activeFrame.glowColor,
                boxShadow: `0 0 10px ${activeFrame.glowColor}`,
              }}
            />
          </span>
        )}

        {/* On-Demand Pulse Shockwave Ring (for Live Gift/Speaking Impact Test) */}
        {pulseSeq > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2 iois-fp-burst-wave"
            style={{
              borderColor: activeFrame.glowColor,
              boxShadow: `0 0 20px ${activeFrame.glowColor}`,
            }}
          />
        )}

        {/* Core Animated Frame Engine (Existing 3D/4D/8D/16D CSS Engine) */}
        <div
          className={`relative p-[3px] flex items-center justify-center frame-bezel-tight ${
            isCircle ? 'rounded-full' : ''
          } ${activeFrame.cssClass || activeFrame.effectClass}`}
          style={{ transform: 'translateZ(10px)' }}
        >
          <div
            className={`relative z-10 overflow-hidden bg-slate-950 ring-1 ring-white/25 ${
              isCircle ? 'rounded-full' : ''
            }`}
            style={{ width: avatarSizePx, height: avatarSizePx }}
          >
            {use3DAvatar ? (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-sky-200 to-indigo-200">
                <AvatarCharacter
                  preset={avatarPreset}
                  photoUrl={undefined}
                  name={previewUser.fullName}
                  size={avatarSizePx}
                  preferAvatar
                />
              </div>
            ) : (
              <img
                src={avatarSrc}
                alt={previewUser.fullName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (e.currentTarget.src !== DEFAULT_AVATAR_SVG) {
                    e.currentTarget.src = DEFAULT_AVATAR_SVG;
                  }
                }}
                className="w-full h-full object-cover object-top"
              />
            )}

            {/* Diagonal Specular Prism Sweep */}
            {extraRingLayers && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-y-4 left-0 w-[40%] bg-gradient-to-r from-transparent via-white/55 to-transparent iois-fp-specular-sweep"
              />
            )}
          </div>
        </div>

        {/* Orbiting Foreground Sparkle Nodes (Floating Above Avatar in Z-space) */}
        {extraRingLayers && (is16D || is4D || activeFrame.dimension === '8D') && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full iois-fp-orbit-cw"
          >
            <svg
              width={is16D ? 18 : 14}
              height={is16D ? 18 : 14}
              viewBox="0 0 16 16"
              className="absolute -top-1 left-1/2 -translate-x-1/2 drop-shadow-[0_0_8px_rgba(255,255,255,0.95)]"
            >
              <path
                d="M8 1 L9.7 6.3 L15 8 L9.7 9.7 L8 15 L6.3 9.7 L1 8 L6.3 6.3 Z"
                fill={is16D ? '#fef08a' : activeFrame.glowColor}
              />
            </svg>
            <span
              className="absolute bottom-0 right-1.5 w-2 h-2 rounded-full"
              style={{
                backgroundColor: '#ffffff',
                boxShadow: `0 0 10px ${activeFrame.glowColor}, 0 0 16px #fff`,
              }}
            />
          </div>
        )}

        {/* Crest Badge Icon */}
        {activeFrame.badgeIcon && (
          <span
            aria-hidden="true"
            className="absolute bottom-0.5 left-1 z-30 w-8 h-8 rounded-full bg-slate-950/95 border-2 flex items-center justify-center text-sm shadow-xl"
            style={{
              borderColor: activeFrame.glowColor,
              boxShadow: `0 4px 16px ${activeFrame.glowColor}88`,
              transform: 'translateZ(30px)',
            }}
          >
            {activeFrame.badgeIcon}
          </span>
        )}

        {/* Dimension Pill Floating Top Right */}
        <span
          className={`absolute top-0 right-0 z-30 px-2 py-0.5 rounded-full text-[10px] font-black border ${getDimensionBadgeClass(
            activeFrame.dimension
          )}`}
          style={{ transform: 'translateZ(32px)' }}
        >
          {activeFrame.dimension}
        </span>
      </div>
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1220] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="4D and 16D Live Avatar Frame Preview"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[94dvh] bg-slate-950 border border-amber-400/45 rounded-3xl shadow-[0_28px_90px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-slate-800/90 bg-gradient-to-r from-slate-950 via-indigo-950/60 to-slate-950 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400/20 to-fuchsia-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                <span>4D & 16D Live Frame Studio</span>
              </span>
              <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">
                {counts.d4} 4D · {counts.d16} 16D · {counts.all} Total Frames
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-white truncate mt-0.5">
              {isOwnProfile
                ? 'Test & Equip Animated Avatar Frames'
                : `Preview Frames on ${previewUser.fullName}`}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close frame preview"
            className="w-9 h-9 rounded-full bg-slate-900 hover:bg-rose-600 border border-slate-700 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Body: Split Stage (Left) + Gallery (Right) */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* LEFT: INTERACTIVE 4D/16D LIVE PREVIEW STAGE */}
          <div className="lg:w-[390px] xl:w-[420px] shrink-0 p-3.5 sm:p-4 border-b lg:border-b-0 lg:border-r border-slate-800/90 bg-slate-950/90 flex flex-col gap-3">
            {/* Context Mode Tabs */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {[
                { id: 'stage', label: 'Profile Stage', icon: User },
                { id: 'voice_seat', label: 'Voice Seat', icon: Mic },
                { id: 'member_row', label: 'Member Card', icon: Users },
              ].map((m) => {
                const Icon = m.icon;
                const active = contextMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setContextMode(m.id as PreviewContextMode)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                      active
                        ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Pointer-Tilt Live Stage */}
            <div
              ref={stageRef}
              onPointerMove={handleStagePointerMove}
              onPointerLeave={() => setTilt({ x: 0, y: 0 })}
              className={`relative rounded-2xl border overflow-hidden min-h-[250px] sm:min-h-[272px] flex flex-col items-center justify-center p-4 iois-fp-stage-perspective select-none transition-colors duration-300 ${
                BACKDROP_STYLES[backdrop].className
              } ${speedClass} ${zoomPulseOn ? '' : 'iois-fp-no-zoom'}`}
            >
              {/* Quick Prev / Next Cycle Arrows on Stage */}
              <button
                type="button"
                onClick={() => cycleFrame(-1)}
                aria-label="Previous frame"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 border border-white/20 text-white flex items-center justify-center cursor-pointer transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => cycleFrame(1)}
                aria-label="Next frame"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 border border-white/20 text-white flex items-center justify-center cursor-pointer transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Top Overlay Chips: Dimension + Live Badge */}
              <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${getDimensionBadgeClass(
                    activeFrame.dimension
                  )}`}
                >
                  {activeFrame.dimension} • {shapeInfo.en}
                </span>
                {isSelectedEquipped && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/90 text-slate-950 text-[10px] font-black flex items-center gap-1 shadow">
                    <Check className="w-3 h-3" />
                    <span>Equipped</span>
                  </span>
                )}
              </div>

              {/* Dynamic Tilt Wrapper */}
              <div
                className="iois-fp-tilt-card w-full flex flex-col items-center justify-center py-2"
                style={{
                  transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                }}
              >
                {contextMode === 'stage' && (
                  <div className="flex flex-col items-center gap-3">
                    {renderFramedAvatar(122, true)}
                    <div className={`text-center space-y-0.5 mt-1 ${BACKDROP_STYLES[backdrop].textClass}`}>
                      <div className="text-base font-black leading-tight flex items-center justify-center gap-1.5">
                        <span>{previewUser.fullName}</span>
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black tabular-nums">
                          Lv.{displayLevel}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-bold ${
                          backdrop === 'light' ? 'text-slate-600' : 'text-amber-300'
                        }`}
                      >
                        {activeFrame.name}
                      </div>
                    </div>
                  </div>
                )}

                {contextMode === 'voice_seat' && (
                  <div className="w-44 rounded-2xl bg-slate-950/75 border border-white/15 backdrop-blur-md p-4 flex flex-col items-center gap-2.5 shadow-2xl">
                    <div className="relative">
                      <span className="iois-speaker-ring" />
                      <span className="iois-speaker-ring iois-speaker-ring-delayed" />
                      {renderFramedAvatar(78, true)}
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-black text-white truncate max-w-[140px]">
                        {previewUser.fullName}
                      </div>
                      <div className="text-[10px] font-bold text-emerald-300 flex items-center justify-center gap-1 mt-0.5">
                        <Mic className="w-3 h-3" />
                        <span>Seat #1 • Speaking</span>
                      </div>
                    </div>
                  </div>
                )}

                {contextMode === 'member_row' && (
                  <div
                    className={`w-full max-w-[290px] rounded-2xl p-3 border shadow-xl flex items-center gap-3 ${
                      backdrop === 'light'
                        ? 'bg-white border-slate-200 text-slate-900'
                        : 'bg-slate-900/90 border-white/15 text-white'
                    }`}
                  >
                    {renderFramedAvatar(52, false)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-black truncate">{previewUser.fullName}</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_#34d399]" />
                      </div>
                      <div
                        className={`text-[11px] font-semibold truncate ${
                          backdrop === 'light' ? 'text-slate-500' : 'text-slate-300'
                        }`}
                      >
                        Lv.{displayLevel} · {activeFrame.badgeLabel || activeFrame.dimension}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shrink-0">
                      Visit
                    </span>
                  </div>
                )}
              </div>

              {/* Tiny hint at bottom */}
              <div
                className={`absolute bottom-2 inset-x-3 text-center text-[10px] font-semibold pointer-events-none ${
                  backdrop === 'light' ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                Move pointer across stage for 4D/16D parallax depth · Use ← → keys to cycle
              </div>
            </div>

            {/* Active Frame Description */}
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-amber-300 truncate">{activeFrame.nameHi}</span>
                <span className="text-[10px] font-bold text-cyan-300 shrink-0">
                  {shapeInfo.icon} {shapeInfo.en}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                {activeFrame.description}
              </p>
            </div>

            {/* Interactive Testing Toolbar */}
            <div className="grid grid-cols-2 gap-2">
              {/* Test Pulse Burst */}
              <button
                type="button"
                onClick={handleTestPulse}
                className="py-2 px-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-[0.97]"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Test Pulse Burst</span>
              </button>

              {/* Photo Zoom Pulse Toggle */}
              <button
                type="button"
                onClick={() => setZoomPulseOn((v) => !v)}
                className={`py-2 px-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  zoomPulseOn
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                {zoomPulseOn ? <ZoomIn className="w-3.5 h-3.5" /> : <ZoomOut className="w-3.5 h-3.5" />}
                <span>Zoom {zoomPulseOn ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* Speed + Backdrop + Avatar Source Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                {(
                  [
                    { id: 'slow', label: '0.5×' },
                    { id: 'normal', label: '1×' },
                    { id: 'turbo', label: '1.8×' },
                  ] as Array<{ id: PlaybackSpeed; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSpeed(s.id)}
                    className={`px-2 py-1 rounded-md font-black cursor-pointer transition ${
                      speed === s.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                {(['cosmic', 'royal', 'light'] as PreviewBackdrop[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBackdrop(bg)}
                    className={`px-2 py-1 rounded-md font-bold cursor-pointer transition ${
                      backdrop === bg
                        ? 'bg-white text-slate-950 font-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {BACKDROP_STYLES[bg].label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setUse3DAvatar((v) => !v)}
                className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                title="Switch between photo and 3D avatar"
              >
                {use3DAvatar ? 'Photo' : '3D Avatar'}
              </button>
            </div>

            {/* Equip Toast */}
            {toastMsg && (
              <div
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 iois-fp-toast-pop ${
                  toastMsg.type === 'ok'
                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                    : 'bg-rose-500/20 border border-rose-400/50 text-rose-200'
                }`}
              >
                {toastMsg.type === 'ok' ? (
                  <Check className="w-4 h-4 shrink-0 text-emerald-300" />
                ) : (
                  <X className="w-4 h-4 shrink-0 text-rose-300" />
                )}
                <span className="truncate">{toastMsg.text}</span>
              </div>
            )}

            {/* Primary Equip CTA */}
            <button
              type="button"
              disabled={equipBusy || isSelectedEquipped}
              onClick={() => void handleEquip()}
              className={`w-full min-h-[44px] rounded-2xl text-sm font-black flex items-center justify-center gap-2 cursor-pointer transition active:scale-[0.98] ${
                isSelectedEquipped
                  ? 'bg-emerald-500/20 border-2 border-emerald-400/60 text-emerald-200 cursor-default'
                  : 'bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 hover:brightness-105 text-slate-950 shadow-[0_8px_24px_rgba(251,191,36,0.42)]'
              }`}
            >
              {isSelectedEquipped ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{activeFrame.dimension} Frame Equipped</span>
                </>
              ) : equipBusy ? (
                <span>Equipping…</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {isOwnProfile
                      ? `Equip ${activeFrame.dimension} Frame`
                      : `Equip ${activeFrame.dimension} on My Profile`}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* RIGHT: 4D / 16D FRAME CATALOG GALLERY */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Dimension Filter Tabs + Search */}
            <div className="shrink-0 p-3 sm:p-3.5 border-b border-slate-800/90 bg-slate-900/60 space-y-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
                {(
                  [
                    { id: '4d16d', label: `4D + 16D (${counts.d4 + counts.d16})` },
                    { id: '16d', label: `16D Quantum (${counts.d16})` },
                    { id: '4d', label: `4D Glow (${counts.d4})` },
                    { id: '8d', label: `8D Holo (${counts.d8})` },
                    { id: 'all', label: `All (${counts.all})` },
                  ] as Array<{ id: DimensionTab; label: string }>
                ).map((tab) => {
                  const active = dimTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDimTab(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                        active
                          ? 'bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-black shadow'
                          : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 4D/16D frames by name or badge…"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-400/70 text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Layers className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                  <select
                    value={shapeFilter}
                    onChange={(e) => setShapeFilter(e.target.value as FrameShape | 'all')}
                    aria-label="Filter by frame shape"
                    className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-slate-200 outline-none cursor-pointer"
                  >
                    <option value="all">All Shapes</option>
                    {(Object.keys(SHAPE_LABELS) as FrameShape[]).map((sh) => (
                      <option key={sh} value={sh}>
                        {SHAPE_LABELS[sh].icon} {SHAPE_LABELS[sh].en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Frame Thumbnail Grid */}
            <div
              className={`flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 content-start custom-scrollbar ${speedClass} ${
                zoomPulseOn ? '' : 'iois-fp-no-zoom'
              }`}
            >
              {filteredFrames.length === 0 ? (
                <div className="col-span-full py-12 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-300">No matching frames found.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setShapeFilter('all');
                      setDimTab('4d16d');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredFrames.map((frame) => {
                  const isPreviewing = frame.id === activeFrame.id;
                  const isEquipped = frame.id === equippedId;
                  const isCirc = frame.shape === 'circle';
                  const sh = SHAPE_LABELS[frame.shape];

                  return (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => {
                        setSelectedFrameId(frame.id);
                        setPulseSeq((n) => n + 1);
                        soundFx.pop();
                      }}
                      className={`relative p-2.5 rounded-2xl border-2 text-center transition cursor-pointer flex flex-col items-center gap-2 group ${
                        isPreviewing
                          ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                          : isEquipped
                          ? 'bg-emerald-500/10 border-emerald-400/60 hover:border-amber-300'
                          : 'bg-slate-900/65 border-slate-800 hover:border-slate-600 hover:bg-slate-900'
                      }`}
                    >
                      <span
                        className={`absolute top-1.5 left-1.5 z-20 px-1.5 py-0.5 rounded-full text-[9px] font-black border ${getDimensionBadgeClass(
                          frame.dimension
                        )}`}
                      >
                        {frame.dimension}
                      </span>

                      {isEquipped && (
                        <span className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}

                      <div className="pt-4 pb-1">
                        <div
                          className={`relative p-[2.5px] flex items-center justify-center frame-bezel-tight ${
                            isCirc ? 'rounded-full' : ''
                          } ${frame.cssClass || frame.effectClass}`}
                        >
                          <div
                            className={`relative z-10 w-12 h-12 sm:w-14 sm:h-14 overflow-hidden bg-slate-950 ${
                              isCirc ? 'rounded-full' : ''
                            }`}
                          >
                            {use3DAvatar ? (
                              <AvatarCharacter
                                preset={avatarPreset}
                                photoUrl={undefined}
                                name={previewUser.fullName}
                                size={56}
                                preferAvatar
                              />
                            ) : (
                              <img
                                src={avatarSrc}
                                alt={frame.name}
                                loading="lazy"
                                onError={(e) => {
                                  if (e.currentTarget.src !== DEFAULT_AVATAR_SVG) {
                                    e.currentTarget.src = DEFAULT_AVATAR_SVG;
                                  }
                                }}
                                className="w-full h-full object-cover object-top"
                              />
                            )}
                          </div>
                          {frame.badgeIcon && (
                            <span className="absolute -bottom-1 -right-1 z-20 w-5 h-5 rounded-full bg-slate-950 border border-amber-400 text-[10px] flex items-center justify-center shadow">
                              {frame.badgeIcon}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="w-full min-w-0 space-y-0.5">
                        <div className="text-[11px] font-black text-white truncate">
                          {frame.name}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-400 truncate">
                          {sh.icon} {sh.en}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
