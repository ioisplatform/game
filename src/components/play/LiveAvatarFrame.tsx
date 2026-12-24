import React from 'react';
import { AvatarFrameThemeId, FRAME_BY_ID } from '../../data/voiceRoomFramesCatalog';
import { isShowcaseFrameId } from '../../data/showcaseFramesCatalog';
import { ShowcaseFrameArt } from './ShowcaseFrameArt';

interface LiveAvatarFrameProps {
  frameId?: AvatarFrameThemeId | string | null;
  size: number;
  isTalking?: boolean;
  isSelected?: boolean;
  impactSeq?: number;
  liteMode?: boolean;
  showCrest?: boolean;
  children: React.ReactNode;
}

/**
 * Multi-layer animated circular avatar frame engine with safe-zone mask.
 * Supports voice-room themes, screenshot showcase SVG frames,
 * receive-impact pop/shockwave, and Lite Mode for low-end Android devices.
 */
export const LiveAvatarFrame: React.FC<LiveAvatarFrameProps> = ({
  frameId,
  size,
  isTalking = false,
  isSelected = false,
  impactSeq = 0,
  liteMode = false,
  showCrest = true,
  children,
}) => {
  const isShowcase = isShowcaseFrameId(frameId);
  const frame = frameId && !isShowcase ? FRAME_BY_ID[frameId as AvatarFrameThemeId] : null;
  const ringPadding = frame || isShowcase ? (size >= 62 ? 5.5 : 4.5) : isSelected ? 3.5 : 2;
  const outerSize = size + ringPadding * 2;

  return (
    <div
      key={impactSeq > 0 ? `imp-${impactSeq}` : 'idle'}
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none ${
        impactSeq > 0 ? 'iois-frame-impact-pop' : ''
      }`}
      style={{ width: outerSize, height: outerSize }}
    >
      {/* Speaking Ambient Halo Rings */}
      {isTalking && (
        <>
          <span className="iois-speaker-ring" />
          {!liteMode && <span className="iois-speaker-ring iois-speaker-ring-delayed" />}
        </>
      )}

      {/* Receive Impact Shockwave */}
      {impactSeq > 0 && !liteMode && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border-2 iois-frame-shockwave"
          style={{ borderColor: frame?.accentHex || '#fbbf24' }}
        />
      )}

      {/* Selected Receiver Indicator Glow */}
      {isSelected && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-full ring-2 ring-cyan-300/90 shadow-[0_0_16px_rgba(34,211,238,0.65)]"
        />
      )}

      {/* Primary Animated Conic / Glow Ring Layer */}
      {frame && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-full ${
            liteMode ? '' : `iois-live-frame-${frame.theme}`
          }`}
          style={{
            boxShadow: `0 0 ${size >= 62 ? 18 : 13}px ${frame.glowColor}`,
            background: liteMode
              ? `linear-gradient(135deg, ${frame.particleColors[0]}, ${frame.particleColors[1]}, ${frame.particleColors[2]})`
              : undefined,
            zIndex: 1,
          }}
        />
      )}

      {/* Subtle Orbiting Sparkle Dots Layer (hidden in Lite Mode) */}
      {frame && !liteMode && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full iois-frame-orbit"
          style={{ zIndex: 4, animationDuration: `${Math.max(2400, frame.durationMs + 900)}ms` }}
        >
          <span
            className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full shadow-sm"
            style={{
              background: frame.particleColors[0],
              boxShadow: `0 0 8px ${frame.accentHex}`,
            }}
          />
          <span
            className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
            style={{
              background: frame.particleColors[2] || frame.particleColors[0],
              boxShadow: `0 0 6px ${frame.accentHex}`,
            }}
          />
        </span>
      )}

      {/* Safe-Zone Inner Dark Bezel + Circular Avatar Mask */}
      <div
        className="relative rounded-full bg-slate-950 p-[2px] flex items-center justify-center overflow-hidden"
        style={{ width: size + 2, height: size + 2, zIndex: 2 }}
      >
        <div
          className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-slate-900"
        >
          {children}
        </div>
      </div>

      {/* Screenshot Showcase SVG Frame Overlay */}
      {isShowcase && frameId && (
        <div className="pointer-events-none absolute inset-0" style={{ zIndex: 14 }}>
          <ShowcaseFrameArt frameId={frameId} />
        </div>
      )}

      {/* Optional Transparent Hollow PNG/WebP Art Overlay Slot */}
      {frame?.layerUrls?.ringOverlayUrl && (
        <img
          src={frame.layerUrls.ringOverlayUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[12%] w-[124%] h-[124%] object-contain"
          style={{ zIndex: frame.zIndex }}
        />
      )}

      {/* Optional Top Crest Jewel Badge */}
      {showCrest && frame?.crestEmoji && (
        <span
          aria-hidden="true"
          title={`${frame.name} Frame`}
          className="pointer-events-none absolute -top-2 -left-1 w-5 h-5 rounded-full bg-slate-950/90 border border-amber-200/80 flex items-center justify-center text-[10px] leading-none shadow-lg"
          style={{
            zIndex: 16,
            boxShadow: `0 2px 8px ${frame.glowColor}`,
          }}
        >
          {frame.crestEmoji}
        </span>
      )}
    </div>
  );
};
