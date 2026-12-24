import React from 'react';
import { Clock, Crown, Sparkles } from 'lucide-react';
import { SHOWCASE_FRAME_MAP } from '../../data/showcaseFramesCatalog';
import { ShopItemCatalogEntry } from '../../types/playHub';
import { ShowcaseFrameArt } from './ShowcaseFrameArt';

interface AvatarWithFramePreviewProps {
  photoUrl?: string | null;
  initials: string;
  frameId?: string | null;
  sizeClass?: string;
}

export const AvatarWithFramePreview: React.FC<AvatarWithFramePreviewProps> = ({
  photoUrl,
  initials,
  frameId,
  sizeClass = 'w-[54%] h-[54%]',
}) => {
  return (
    <div className={`relative ${sizeClass} shrink-0 flex items-center justify-center`}>
      <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-sky-200 via-indigo-100 to-rose-100 ring-2 ring-white shadow-sm flex items-center justify-center">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Avatar preview"
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <span className="text-sm sm:text-base font-black text-slate-600 select-none">
            {initials.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>
      {frameId && SHOWCASE_FRAME_MAP[frameId] && <ShowcaseFrameArt frameId={frameId} />}
    </div>
  );
};

interface ShopSectionDividerProps {
  title: string;
  dotColor?: string;
}

export const ShopSectionDivider: React.FC<ShopSectionDividerProps> = ({
  title,
  dotColor = 'bg-rose-300',
}) => (
  <div className="flex items-center justify-center gap-2.5 pt-2 pb-1">
    <span className="h-[1px] w-10 sm:w-14 bg-gradient-to-r from-transparent to-slate-200" />
    <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
    <h3 className="text-[13px] font-extrabold text-slate-700 tracking-tight">{title}</h3>
    <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
    <span className="h-[1px] w-10 sm:w-14 bg-gradient-to-l from-transparent to-slate-200" />
  </div>
);

interface ShopCountdownBadgeProps {
  label: string;
  isPermanent?: boolean;
  isUrgent?: boolean;
  compact?: boolean;
}

export const ShopCountdownBadge: React.FC<ShopCountdownBadgeProps> = ({
  label,
  isPermanent = false,
  isUrgent = false,
  compact = false,
}) => {
  const cls = isPermanent
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : isUrgent
    ? 'bg-rose-50 text-rose-600 border-rose-200'
    : 'bg-amber-50 text-amber-700 border-amber-200';
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md border font-bold tabular-nums leading-none whitespace-nowrap ${cls} ${
        compact ? 'px-1.5 py-[3px] text-[9px]' : 'px-2 py-1 text-[10px]'
      }`}
    >
      {isPermanent ? (
        <Sparkles className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      ) : (
        <Clock className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      )}
      <span>{label}</span>
    </span>
  );
};

interface ShopItemVisualProps {
  item: {
    id: string;
    name: string;
    subCategory: string;
    icon: string;
    gradient: string;
    equipSlot?: ShopItemCatalogEntry['equipSlot'];
    rarity?: string;
    isShowcaseFrame?: boolean;
  };
  photoUrl?: string | null;
  initials: string;
  large?: boolean;
}

const PASTEL_TILE_FALLBACK: Record<string, string> = {
  Frames: 'linear-gradient(145deg, #e0f2fe 0%, #f5f3ff 100%)',
  'Family Frames': 'linear-gradient(145deg, #dcfce7 0%, #e0f2fe 100%)',
  Mount: 'linear-gradient(145deg, #e0f2fe 0%, #dbeafe 100%)',
  'Chat Bubbles': 'linear-gradient(145deg, #ede9fe 0%, #e0f2fe 100%)',
  'Room Bubbles': 'linear-gradient(145deg, #fce7f3 0%, #ede9fe 100%)',
  'Profile Effects': 'linear-gradient(145deg, #312e81 0%, #4c1d95 100%)',
  'Moments Card': 'linear-gradient(145deg, #fef9c3 0%, #fce7f3 100%)',
  'Wedding Ring': 'linear-gradient(145deg, #ffe4e6 0%, #fef3c7 100%)',
  "Single's Ring": 'linear-gradient(145deg, #f3e8ff 0%, #e0f2fe 100%)',
  'Love & BFF Token': 'linear-gradient(145deg, #fce7f3 0%, #ffe4e6 100%)',
  'Room Background': 'linear-gradient(145deg, #1e1b4b 0%, #3b0764 100%)',
  'Entrance Effects': 'linear-gradient(145deg, #cffafe 0%, #dbeafe 100%)',
  'Seat Effect': 'linear-gradient(145deg, #d1fae5 0%, #cffafe 100%)',
};

const BUBBLE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  bubble_neon_pulse: { bg: '#e0f2fe', border: '#38bdf8', text: '#0369a1' },
  bubble_imperial_gold: { bg: '#fef9c3', border: '#eab308', text: '#a16207' },
  rbubble_sakura_room: { bg: '#fce7f3', border: '#f472b6', text: '#be185d' },
};

export const ShopItemVisual: React.FC<ShopItemVisualProps> = ({
  item,
  photoUrl,
  initials,
  large = false,
}) => {
  const sc = SHOWCASE_FRAME_MAP[item.id];
  const bg = sc
    ? sc.tileBg
    : PASTEL_TILE_FALLBACK[item.subCategory] || 'linear-gradient(145deg, #f1f5f9 0%, #e0f2fe 100%)';

  const isBubble = item.equipSlot === 'bubble' || item.subCategory.toLowerCase().includes('bubble');
  const isClassicFrame = !sc && item.equipSlot === 'frame';
  const isDarkTile =
    item.subCategory === 'Profile Effects' || item.subCategory === 'Room Background';

  return (
    <div
      className={`relative w-full aspect-square overflow-hidden flex items-center justify-center ${
        large ? 'rounded-3xl' : 'rounded-2xl'
      }`}
      style={{ background: bg }}
    >
      {/* Soft top gloss */}
      <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-14 rounded-full bg-white/35 blur-md -rotate-12" />

      {sc ? (
        <AvatarWithFramePreview
          photoUrl={photoUrl}
          initials={initials}
          frameId={sc.id}
          sizeClass={large ? 'w-[56%] h-[56%]' : 'w-[55%] h-[55%]'}
        />
      ) : isBubble ? (
        <div
          className={`relative px-3.5 py-2 rounded-2xl border-2 shadow-sm flex items-center gap-1 ${
            large ? 'scale-125' : ''
          }`}
          style={{
            backgroundColor: BUBBLE_COLORS[item.id]?.bg || '#ffffff',
            borderColor: BUBBLE_COLORS[item.id]?.border || '#38bdf8',
            color: BUBBLE_COLORS[item.id]?.text || '#0284c7',
          }}
        >
          <span className="text-[11px] font-black tracking-tight">IOIS</span>
          <span className="text-xs leading-none">{item.icon}</span>
        </div>
      ) : isClassicFrame ? (
        <div className={`relative ${large ? 'w-[60%] h-[60%]' : 'w-[58%] h-[58%]'} flex items-center justify-center`}>
          <div className={`w-full h-full rounded-full p-[3px] bg-gradient-to-br ${item.gradient} shadow-md`}>
            <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center">
              {photoUrl ? (
                <img src={photoUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-black text-slate-600">{initials.slice(0, 2).toUpperCase()}</span>
              )}
            </div>
          </div>
          <span className={`absolute -bottom-1 -right-1 ${large ? 'text-xl' : 'text-sm'} drop-shadow`}>
            {item.icon}
          </span>
        </div>
      ) : (
        <div className="relative flex flex-col items-center justify-center gap-1">
          <div
            className={`flex items-center justify-center rounded-2xl bg-gradient-to-br ${item.gradient} shadow-md border border-white/50 ${
              large ? 'w-20 h-20 text-4xl' : 'w-12 h-12 text-2xl'
            }`}
          >
            <span className="drop-shadow-sm leading-none">{item.icon}</span>
          </div>
          {isDarkTile && (
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[8.5px] font-bold text-white flex items-center gap-0.5">
              <Crown className="w-2.5 h-2.5 text-amber-300" /> FX
            </span>
          )}
        </div>
      )}
    </div>
  );
};
