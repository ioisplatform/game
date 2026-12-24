import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Coins,
  Crown,
  Gift,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { FamilyGachaResult, UnlockedFrameDrop } from '../../types/playHub';
import { ShowcaseFrameArt } from './ShowcaseFrameArt';
import { DEFAULT_AVATAR_SVG } from '../../utils/defaultAvatar';

interface RewardTileProps {
  label: string;
  subLabel?: string;
  bg: string;
  tag?: string;
  icon?: React.ReactNode;
  frameId?: string;
  avatarSrc?: string;
  badgeCount?: number;
}

const RewardTile: React.FC<RewardTileProps> = ({
  label,
  subLabel,
  bg,
  tag,
  icon,
  frameId,
  avatarSrc,
  badgeCount,
}) => (
  <div className="flex flex-col items-center text-center">
    <div
      className="relative w-full aspect-square rounded-2xl flex items-center justify-center overflow-hidden border border-white/80 shadow-xs"
      style={{ background: bg }}
    >
      {frameId ? (
        <div className="relative w-[58%] h-[58%]">
          <div className="w-full h-full rounded-full overflow-hidden bg-slate-800 border border-white">
            <img
              src={avatarSrc || DEFAULT_AVATAR_SVG}
              alt={label}
              onError={(e) => {
                e.currentTarget.src = DEFAULT_AVATAR_SVG;
              }}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <ShowcaseFrameArt frameId={frameId} />
        </div>
      ) : (
        <div className="text-[28px] leading-none select-none">{icon}</div>
      )}

      {badgeCount && badgeCount > 1 && (
        <span className="absolute top-1 right-1 px-1.5 py-[1px] rounded-full bg-slate-600/80 text-white text-[9px] font-black leading-none">
          {badgeCount}
        </span>
      )}

      {tag && (
        <span className="absolute bottom-0 inset-x-0 bg-slate-900/50 text-white text-[8px] font-bold py-[2px] tracking-wide truncate px-1">
          {tag}
        </span>
      )}
    </div>
    <div className="mt-1 text-[10px] font-semibold text-slate-700 leading-tight line-clamp-2">
      {label}
    </div>
    {subLabel && (
      <div className="text-[9px] font-medium text-slate-400 leading-tight">{subLabel}</div>
    )}
  </div>
);

export interface AdvancedGachaPanelProps {
  coins: number;
  familyFund: number;
  avatarSrc?: string;
  busy: boolean;
  rolling: boolean;
  results: FamilyGachaResult[];
  unlockedFrames: UnlockedFrameDrop[];
  equippedFrameId?: string;
  onRoll: (count: 1 | 10, mode: 'advanced' | 'super') => void;
  onEquipFrame: (frameId: string, name: string) => void;
  onClearResults: () => void;
}

export const AdvancedGachaPanel: React.FC<AdvancedGachaPanelProps> = ({
  coins,
  familyFund,
  avatarSrc,
  busy,
  rolling,
  results,
  unlockedFrames,
  equippedFrameId,
  onRoll,
  onEquipFrame,
  onClearResults,
}) => {
  const [mode, setMode] = useState<'advanced' | 'super'>('advanced');
  const [showPreview, setShowPreview] = useState(true);

  const unitCost = mode === 'super' ? 40 : 25;
  const tenCost = unitCost * 9;

  return (
    <div className="space-y-3.5">
      {/* Arched Sky-Blue & Orange Top Machine Banner */}
      <div
        className="relative rounded-3xl overflow-hidden border border-sky-200/80 shadow-sm p-4 text-center"
        style={{
          background:
            mode === 'super'
              ? 'linear-gradient(180deg, #ede9fe 0%, #dbeafe 55%, #fff7ed 100%)'
              : 'linear-gradient(180deg, #d8eeff 0%, #eef7ff 58%, #fff4e8 100%)',
        }}
      >
        {/* Top Mode Toggle */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-sky-200 text-[10.5px] font-bold text-slate-700 shadow-xs tabular-nums">
            <Coins className="w-3.5 h-3.5 text-amber-500" />
            <span>{coins.toLocaleString()} Gold</span>
          </div>

          <div className="inline-flex p-0.5 rounded-full bg-white/90 border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setMode('advanced')}
              className={`px-3 py-1 rounded-full text-[10.5px] font-black cursor-pointer transition ${
                mode === 'advanced'
                  ? 'bg-gradient-to-r from-[#ff8a4c] to-[#ff6338] text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Advanced
            </button>
            <button
              type="button"
              onClick={() => setMode('super')}
              className={`px-3 py-1 rounded-full text-[10.5px] font-black cursor-pointer transition ${
                mode === 'super'
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Super
            </button>
          </div>
        </div>

        {/* Title & Fund */}
        <h3 className="text-[16px] font-black text-slate-900 tracking-tight">
          {mode === 'super' ? 'Super Family Gacha' : 'Advanced Family Gacha'}
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
          Family Fund: <strong className="text-amber-600">{familyFund.toLocaleString()}</strong> · Unlock 1/3/7 day Frames
        </p>

        {/* Cute Pastel Capsule Gacha Machine SVG */}
        <div className="my-3 flex justify-center">
          <div className={`w-[162px] h-[126px] ${rolling ? 'animate-bounce' : ''} transition-transform`}>
            <svg viewBox="0 0 220 170" className="w-full h-full drop-shadow-md" aria-hidden="true">
              {/* Top Dome Cap */}
              <path d="M 46 34 Q 110 4, 174 34 L 180 44 L 40 44 Z" fill={mode === 'super' ? '#6366f1' : '#f97316'} />
              <ellipse cx="110" cy="18" rx="18" ry="8" fill="#fef08a" />
              {/* Glass Chamber */}
              <rect x="40" y="42" width="140" height="72" rx="18" fill="#e0f2fe" stroke={mode === 'super' ? '#4f46e5' : '#0284c7'} strokeWidth="5" />
              <rect x="48" y="48" width="24" height="54" rx="10" fill="#ffffff" opacity="0.5" />
              {/* Capsules Inside */}
              {[
                { x: 74, y: 92, c: '#fb923c' },
                { x: 102, y: 94, c: '#38bdf8' },
                { x: 132, y: 92, c: '#f472b6' },
                { x: 152, y: 88, c: '#fde047' },
                { x: 88, y: 74, c: '#4ade80' },
                { x: 118, y: 76, c: '#a78bfa' },
                { x: 142, y: 72, c: '#fb7185' },
              ].map((b, i) => (
                <g key={i}>
                  <circle cx={b.x} cy={b.y} r="13" fill={b.c} stroke="#ffffff" strokeWidth="2" />
                  <path d={`M ${b.x - 13} ${b.y} A 13 13 0 0 0 ${b.x + 13} ${b.y}`} fill="#ffffff" opacity="0.4" />
                </g>
              ))}
              {/* Base Cabinet */}
              <rect x="34" y="112" width="152" height="50" rx="14" fill={mode === 'super' ? '#4338ca' : '#ea580c'} />
              <rect x="46" y="122" width="60" height="30" rx="8" fill="#1e293b" />
              <rect x="54" y="130" width="44" height="14" rx="4" fill="#fde047" opacity="0.2" />
              {/* Knob */}
              <circle cx="148" cy="137" r="16" fill="#fef08a" stroke="#b45309" strokeWidth="3" />
              <rect x="136" y="134" width="24" height="6" rx="3" fill="#f97316" />
            </svg>
          </div>
        </div>

        {/* Strict Roll Buttons */}
        <div className="grid grid-cols-2 gap-2.5 max-w-[330px] mx-auto">
          <button
            type="button"
            disabled={busy || rolling || coins < unitCost}
            onClick={() => onRoll(1, mode)}
            className="py-2.5 px-3 rounded-2xl bg-white hover:bg-sky-50 border-2 border-sky-300 text-slate-900 shadow-xs disabled:opacity-55 cursor-pointer transition active:scale-[0.98]"
          >
            <div className="text-[12.5px] font-black">{rolling ? 'Rolling...' : 'Roll x1'}</div>
            <div className="text-[10px] font-bold text-amber-600 flex items-center justify-center gap-0.5 mt-0.5 tabular-nums">
              <Coins className="w-3 h-3" /> {unitCost} Gold
            </div>
          </button>

          <button
            type="button"
            disabled={busy || rolling || coins < tenCost}
            onClick={() => onRoll(10, mode)}
            className={`py-2.5 px-3 rounded-2xl text-white shadow-sm disabled:opacity-55 cursor-pointer transition active:scale-[0.98] ${
              mode === 'super'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 hover:brightness-105'
                : 'bg-gradient-to-r from-[#ff8a4c] to-[#ff5e3a] hover:brightness-105'
            }`}
          >
            <div className="text-[12.5px] font-black">{rolling ? 'Rolling...' : 'Roll x10'}</div>
            <div className="text-[10px] font-bold text-white/95 flex items-center justify-center gap-0.5 mt-0.5 tabular-nums">
              <Coins className="w-3 h-3" /> {tenCost} Gold · 10% Off
            </div>
          </button>
        </div>

        {coins < unitCost && (
          <div className="mt-2.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800">
            <Lock className="w-3 h-3" /> Claim Daily Tasks to earn Gold Coins for Gacha
          </div>
        )}
      </div>

      {/* Reward Preview Header */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-3.5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="px-3 py-1 rounded-full bg-[#e0f2fe] text-sky-700 text-[11px] font-black flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>Reward Preview</span>
          </button>
          <span className="text-[10px] font-bold text-slate-400">
            Strict Task &amp; Gacha Economy
          </span>
        </div>

        {showPreview && (
          <>
            {/* Advanced Family Gacha Grid matching uploaded screenshot */}
            <div className="grid grid-cols-4 gap-2">
              <RewardTile
                label="Gold"
                subLabel="20/40/65/180"
                bg="linear-gradient(145deg,#fef9c3,#fde68a)"
                icon="🪙"
              />
              <RewardTile
                label="Bubble Tea"
                subLabel="Gift Card"
                bg="linear-gradient(145deg,#e0f2fe,#dbeafe)"
                tag="Gift Card"
                icon="🧋"
              />
              <RewardTile
                label="Wish Bottle"
                subLabel="Gift Card"
                bg="linear-gradient(145deg,#dcfce7,#d1fae5)"
                tag="Gift Card"
                icon="🫙"
              />
              <RewardTile
                label="Sakura Bubble"
                subLabel="Room Bubble"
                bg="linear-gradient(145deg,#fce7f3,#ffe4e6)"
                tag="Bubble"
                icon="🫧"
              />
              <RewardTile
                label="Fire-Water Harmony"
                subLabel="1/3/7 days"
                bg="linear-gradient(145deg,#d8f1ff,#ffe8d6)"
                tag="Frames"
                frameId="sc-fire-water-harmony"
                avatarSrc={avatarSrc}
              />
              <RewardTile
                label="Symbol Of Courage"
                subLabel="7 days"
                bg="linear-gradient(145deg,#e0f2fe,#e2e8f0)"
                tag="Frames"
                frameId="sc-symbol-of-courage"
                avatarSrc={avatarSrc}
              />
              <RewardTile
                label="Normal Chest"
                subLabel="Activeness 20"
                bg="linear-gradient(145deg,#e0f2fe,#bae6fd)"
                icon="🎁"
              />
              <RewardTile
                label="Advanced Chest"
                subLabel="Activeness 60+"
                bg="linear-gradient(145deg,#fef3c7,#fed7aa)"
                icon="🧰"
              />
            </div>

            {/* Super Gacha Section Band */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-4 rounded-full bg-indigo-500" />
                  <span className="text-[11.5px] font-black text-slate-800">
                    Super Gacha Exclusive Rewards
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[9.5px] font-bold">
                  40 Gold / roll
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <RewardTile
                  label="Wheel of Fortune"
                  subLabel="1/3/7 days"
                  bg="linear-gradient(145deg,#e0e7ff,#dbeafe)"
                  tag="Frames"
                  frameId="sc-wheel-of-fortune"
                  avatarSrc={avatarSrc}
                />
                <RewardTile
                  label="Fire Frame"
                  subLabel="7 days"
                  bg="linear-gradient(145deg,#fef9c3,#ffedd5)"
                  tag="Frames"
                  frameId="sc-fire"
                  avatarSrc={avatarSrc}
                />
                <RewardTile
                  label="Fireworks"
                  subLabel="Gift Card"
                  bg="linear-gradient(145deg,#e0f2fe,#f3e8ff)"
                  tag="Gift Card"
                  icon="🎆"
                />
                <RewardTile
                  label="180 Jackpot"
                  subLabel="Gold Coins"
                  bg="linear-gradient(145deg,#fef08a,#fed7aa)"
                  tag="Jackpot"
                  icon="💎"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Roll Results Drawer Card */}
      {results.length > 0 && (
        <div className="rounded-3xl bg-gradient-to-br from-amber-50 via-white to-sky-50 border-2 border-amber-200 p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h4 className="text-[13.5px] font-black text-slate-900 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-orange-500" />
              <span>Your Gacha Rewards ({results.length})</span>
            </h4>
            <button
              type="button"
              onClick={onClearResults}
              className="p-1 rounded-full hover:bg-slate-200/60 text-slate-500 cursor-pointer"
              aria-label="Clear results"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {unlockedFrames.length > 0 && (
            <div className="space-y-2">
              {unlockedFrames.map((f) => {
                const isEq = equippedFrameId === f.frameId;
                return (
                  <div
                    key={f.frameId}
                    className="rounded-2xl bg-white border border-amber-200 p-2.5 flex items-center justify-between gap-2.5 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative w-11 h-11 shrink-0">
                        <div className="w-full h-full rounded-full overflow-hidden bg-slate-800 border border-white">
                          <img
                            src={avatarSrc || DEFAULT_AVATAR_SVG}
                            alt={f.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <ShowcaseFrameArt frameId={f.frameId} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12px] font-black text-slate-900 truncate flex items-center gap-1">
                          <Crown className="w-3 h-3 text-amber-500 shrink-0" />
                          <span>{f.name}</span>
                        </div>
                        <div className="text-[10px] font-bold text-emerald-600">
                          Unlocked for {f.durationDays} {f.durationDays === 1 ? 'day' : 'days'}!
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isEq}
                      onClick={() => onEquipFrame(f.frameId, f.name)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-black shrink-0 cursor-pointer transition ${
                        isEq
                          ? 'bg-emerald-100 text-emerald-700 cursor-default'
                          : 'bg-sky-500 hover:bg-sky-600 text-white shadow-xs'
                      }`}
                    >
                      {isEq ? 'Equipped' : 'Equip'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {results.map((r, i) => (
              <div
                key={`${r.id}_${i}`}
                className="rounded-xl bg-white border border-slate-200/80 p-2 text-center shadow-xs"
              >
                {r.frameId ? (
                  <div className="relative w-10 h-10 mx-auto my-0.5">
                    <div className="w-full h-full rounded-full overflow-hidden bg-slate-800 border border-white">
                      <img
                        src={avatarSrc || DEFAULT_AVATAR_SVG}
                        alt={r.label}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <ShowcaseFrameArt frameId={r.frameId} />
                  </div>
                ) : (
                  <div className="text-xl leading-tight">{r.icon}</div>
                )}
                <div className="text-[9.5px] font-bold text-slate-800 mt-1 line-clamp-2 leading-tight">
                  {r.label}
                </div>
                <div className="text-[8.5px] font-black text-amber-600 mt-0.5">{r.rarity}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export interface AdvancedChestPopupProps {
  open: boolean;
  threshold: number;
  todayActiveness: number;
  isMember: boolean;
  claimed: boolean;
  busy: boolean;
  avatarSrc?: string;
  unlockedDrop?: UnlockedFrameDrop | null;
  equippedFrameId?: string;
  onClose: () => void;
  onClaim: (threshold: number) => void;
  onEquipFrame: (frameId: string, name: string) => void;
}

/**
 * Pastel-light Advanced Chest popup matching the uploaded screenshot:
 * glowing golden chest perched on an apricot banner, Fire 3/7 day frame showcase,
 * 4-column reward preview grid, and bright cyan primary action pill.
 */
export const AdvancedChestPopup: React.FC<AdvancedChestPopupProps> = ({
  open,
  threshold,
  todayActiveness,
  isMember,
  claimed,
  busy,
  avatarSrc,
  unlockedDrop,
  equippedFrameId,
  onClose,
  onClaim,
  onEquipFrame,
}) => {
  if (!open || typeof document === 'undefined') return null;

  const reached = todayActiveness >= threshold;
  const chestName =
    threshold >= 100 ? 'Rare Chest' : threshold >= 60 ? 'Advanced Chest' : 'Normal Chest';
  const coinReward = threshold >= 100 ? 120 : threshold >= 60 ? 70 : 35;

  return createPortal(
    <div
      className="fixed inset-0 z-[1350] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={chestName}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[332px] pt-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Golden Glowing Chest perched on top edge */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
          <svg viewBox="0 0 120 90" className="w-[104px] h-[78px] drop-shadow-[0_10px_18px_rgba(245,158,11,0.45)]" aria-hidden="true">
            {/* Lid */}
            <path d="M 16 42 Q 16 14, 60 14 Q 104 14, 104 42 Z" fill="#facc15" stroke="#d97706" strokeWidth="3" />
            <rect x="14" y="38" width="92" height="10" rx="4" fill="#fde047" stroke="#d97706" strokeWidth="2.5" />
            {/* Base */}
            <rect x="18" y="46" width="84" height="36" rx="8" fill="#f59e0b" stroke="#b45309" strokeWidth="3" />
            <rect x="24" y="50" width="72" height="28" rx="5" fill="#fbbf24" />
            {/* Center Lock */}
            <circle cx="60" cy="48" r="10" fill="#fef9c3" stroke="#b45309" strokeWidth="2.5" />
            <rect x="53" y="48" width="14" height="16" rx="4" fill="#fef08a" stroke="#b45309" strokeWidth="2" />
            <circle cx="60" cy="56" r="2.2" fill="#92400e" />
            {/* Sparkles */}
            <circle cx="14" cy="24" r="3" fill="#fef9c3" />
            <circle cx="106" cy="28" r="3.5" fill="#fde047" />
          </svg>
        </div>

        {/* White Card Body */}
        <div className="bg-white rounded-[28px] overflow-hidden shadow-2xl border border-amber-100">
          {/* Warm Apricot Curved Header Banner */}
          <div
            className="pt-12 pb-6 px-5 text-center relative"
            style={{
              background: 'linear-gradient(180deg, #ffbd80 0%, #ffd5ab 68%, #fff1e2 100%)',
              borderBottomLeftRadius: '50% 18px',
              borderBottomRightRadius: '50% 18px',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/75 hover:bg-white text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Orange Chest Name Pill */}
          <div className="flex justify-center -mt-4 relative z-10">
            <span className="px-5 py-1 rounded-full bg-gradient-to-r from-[#ff9843] to-[#ff7630] text-white text-[12px] font-black shadow-sm">
              {chestName}
            </span>
          </div>

          <div className="px-4 pt-4 pb-5 space-y-3.5">
            {/* Highlighted Fire 3d & 7d Frame Row matching uploaded screenshot */}
            {threshold >= 60 && (
              <div className="grid grid-cols-2 gap-3 px-4">
                <RewardTile
                  label="Fire 3 days"
                  bg="linear-gradient(145deg,#fef9c3,#ffedd5)"
                  tag="Frames"
                  frameId="sc-fire"
                  avatarSrc={avatarSrc}
                />
                <RewardTile
                  label="Fire 7 days"
                  bg="linear-gradient(145deg,#fef9c3,#fed7aa)"
                  tag="Frames"
                  frameId="sc-fire"
                  avatarSrc={avatarSrc}
                />
              </div>
            )}

            {/* 4-column Reward Grid */}
            <div className="grid grid-cols-4 gap-2">
              <RewardTile
                label={`${coinReward} Gold`}
                bg="linear-gradient(145deg,#fef9c3,#fde68a)"
                tag="Coins"
                icon="🪙"
              />
              <RewardTile
                label="Starlight"
                subLabel="3 days"
                bg="linear-gradient(145deg,#c7d2fe,#dbeafe)"
                tag="Bubbles"
                icon="💬"
              />
              <RewardTile
                label="Wealth"
                subLabel={threshold >= 100 ? '7 days' : '3 days'}
                bg="linear-gradient(145deg,#ede9fe,#f3e8ff)"
                tag="Moments"
                icon="💎"
              />
              <RewardTile
                label="IOIS Star"
                bg="linear-gradient(145deg,#cffafe,#e0f2fe)"
                tag="Gift Card"
                icon="⭐"
                badgeCount={threshold >= 100 ? 2 : 1}
              />
            </div>

            {unlockedDrop && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-2.5 flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold text-amber-900">
                  Unlocked <strong>{unlockedDrop.name}</strong> ({unlockedDrop.durationDays}d)!
                </div>
                <button
                  type="button"
                  disabled={equippedFrameId === unlockedDrop.frameId}
                  onClick={() => onEquipFrame(unlockedDrop.frameId, unlockedDrop.name)}
                  className={`px-3 py-1 rounded-full text-[10.5px] font-black cursor-pointer ${
                    equippedFrameId === unlockedDrop.frameId
                      ? 'bg-emerald-500 text-white'
                      : 'bg-sky-500 hover:bg-sky-600 text-white'
                  }`}
                >
                  {equippedFrameId === unlockedDrop.frameId ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> Worn
                    </span>
                  ) : (
                    'Equip Now'
                  )}
                </button>
              </div>
            )}

            {/* Primary Bright Cyan Pill Button matching screenshot */}
            <button
              type="button"
              disabled={busy || claimed || !isMember || !reached}
              onClick={() => onClaim(threshold)}
              className={`w-full py-3 rounded-full text-[13.5px] font-black transition shadow-sm ${
                claimed
                  ? 'bg-emerald-500 text-white cursor-default'
                  : isMember && reached
                  ? 'bg-gradient-to-r from-[#22d3ee] to-[#1cc4f8] hover:brightness-105 text-white cursor-pointer active:scale-[0.98]'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              {busy
                ? 'Opening Chest...'
                : claimed
                ? 'Chest Claimed ✓'
                : !isMember
                ? 'Join Family to Unlock'
                : reached
                ? `Unlock & Claim ${chestName}`
                : `Need ${threshold - todayActiveness} More Activeness`}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
