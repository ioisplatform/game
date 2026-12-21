import React, { useId, useState } from 'react';
import ioisOfficialCoinLogoImg from '../assets/images/iois_gaming_india_seal_ultimate_1797672851885.jpg';
import { IoisMintCrestMark } from './play/IoisMintCrestMark';

interface IoisOfficialLogoProps {
  size?: number | string;
  variant?: 'full' | 'badge' | 'seal' | 'watermark';
  className?: string;
  watermarkText?: string;
  preferVector?: boolean;
  /** Optional caption rendered neatly below the emblem (never overlaps the coin logo). */
  showLabel?: boolean;
}

export const IoisBrandWordmark: React.FC<{
  className?: string;
  compact?: boolean;
}> = ({ className = '', compact = false }) => (
  <span className={`inline-flex flex-col leading-none select-none ${className}`}>
    <span
      className={`font-black tracking-[0.08em] bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 dark:from-amber-200 dark:via-yellow-300 dark:to-amber-400 bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(120,53,15,0.28)] ${
        compact ? 'text-[13px]' : 'text-[15px] sm:text-[17px]'
      }`}
    >
      IOIS
    </span>
    <span
      className={`font-extrabold tracking-[0.18em] text-slate-600 dark:text-sky-200/90 uppercase whitespace-nowrap ${
        compact ? 'text-[8px] mt-[1px]' : 'text-[8.5px] sm:text-[9px] mt-[2px]'
      }`}
    >
      Gaming India
    </span>
  </span>
);

export const IoisOfficialLogo: React.FC<IoisOfficialLogoProps> = ({
  size = 64,
  variant = 'full',
  className = '',
  watermarkText,
  preferVector = false,
  showLabel = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);
  const pixelSize = typeof size === 'number' ? `${size}px` : size;
  const numericSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 48;

  if (variant === 'watermark') {
    return (
      <div
        className={`pointer-events-none select-none relative flex flex-col items-center justify-center ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full opacity-[0.11] drop-shadow"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="50" cy="50" r="46" stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="3 2" className="iois-svg-live-dash" />
          <circle cx="50" cy="50" r="41" stroke="#38bdf8" strokeWidth="1.2" className="iois-svg-live-pulse-glow" />
          <IoisMintCrestMark
            idPrefix={`wm_${uid}`}
            metalLight="#fef08a"
            metalMid="#f59e0b"
            strokeDark="#0f172a"
            gemHighlight="#e0f2fe"
            gemCore="#38bdf8"
            gemDeep="#1d4ed8"
            dishFill="none"
          />
        </svg>

        {watermarkText && (
          <div className="absolute inset-0 flex items-center justify-center -rotate-12 pointer-events-none">
            <span className="font-mono font-black text-sky-300 opacity-[0.09] text-base tracking-widest uppercase border border-dashed border-sky-400 px-3 py-0.5 rounded-lg whitespace-nowrap">
              {watermarkText}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Official Signature IOIS Minted Coin Brand Logo (exact same crest emblem stamped on every IOIS Coin)
  if (!preferVector && !imgFailed) {
    const isCompact = numericSize <= 26;
    const framePadding = isCompact ? 'p-[1.5px]' : numericSize >= 56 ? 'p-[3px]' : 'p-[2px]';

    const logoMedallion = (
      <div
        className={`group relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        {/* Soft luxury golden-sapphire ambient glow */}
        {!isCompact && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[3px] rounded-full bg-gradient-to-br from-amber-200/55 via-sky-400/25 to-amber-600/45 blur-[6px] opacity-85 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}

        {/* Double-beveled circular champagne-gold Royal Mint bezel */}
        <div
          className={`relative w-full h-full ${framePadding} rounded-full bg-gradient-to-br from-amber-50 via-amber-400 to-amber-900 shadow-[0_10px_26px_rgba(2,6,23,0.56),0_0_16px_rgba(245,158,11,0.38)] ring-1 ring-amber-200/70`}
        >
          <div className="relative w-full h-full overflow-hidden rounded-full bg-[#060f26] ring-[1.5px] ring-inset ring-amber-950/70">
            <img
              src={ioisOfficialCoinLogoImg}
              alt="IOIS Gaming India Official 24K Gold Medallion Logo"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-[50%_49.5%] scale-[1.21] contrast-[1.07] saturate-[1.08] brightness-[1.03] transition-transform duration-300 group-hover:scale-[1.25]"
            />
            {/* Delicate bullion light sweep (non-blocking, honors prefers-reduced-motion) */}
            {!isCompact && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-y-4 left-0 w-[30%] bg-gradient-to-r from-transparent via-amber-50/70 to-transparent iois-logo-sheen"
              />
            )}
            {/* Ultra-fine inner gold rim reflection */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-amber-100/35"
            />
          </div>
        </div>
      </div>
    );

    if (showLabel) {
      return (
        <div className="inline-flex flex-col items-center gap-1.5 shrink-0 select-none">
          {logoMedallion}
          <IoisBrandWordmark compact={numericSize < 48} className="items-center text-center" />
        </div>
      );
    }

    return logoMedallion;
  }

  // Exact matching Vector Coin-Logo Fallback using the shared IoisMintCrestMark
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-[0_6px_16px_rgba(2,6,23,0.52)] iois-svg-live-coin"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`logoRim_${uid}`} x1="12%" y1="6%" x2="88%" y2="94%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="35%" stopColor="#fbbf24" />
            <stop offset="72%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <radialGradient id={`logoDish_${uid}`} cx="36%" cy="28%" r="76%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="52%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </radialGradient>
          <path id={`logoArc_${uid}`} d="M 16 50 A 34 34 0 0 0 84 50" fill="none" />
        </defs>
        <circle cx="50" cy="50" r="47.5" fill={`url(#logoRim_${uid})`} stroke="#451a03" strokeWidth="2" />
        {/* Royal-Navy Enamel Ring */}
        <circle cx="50" cy="50" r="42.5" fill="#091538" stroke="#fef08a" strokeOpacity="0.6" strokeWidth="0.9" />
        <circle cx="50" cy="50" r="32.5" fill={`url(#logoDish_${uid})`} stroke="#fef9c3" strokeOpacity="0.7" strokeWidth="1.2" />
        <g transform="translate(50 48) scale(0.76) translate(-50 -50)">
          <IoisMintCrestMark
            idPrefix={`lg_${uid}`}
            metalLight="#fffbeb"
            metalMid="#fbbf24"
            strokeDark="#451a03"
            gemHighlight="#f0f9ff"
            gemCore="#2563eb"
            gemDeep="#0f172a"
            dishFill="#92400e"
          />
        </g>
        <text
          fill="#fef08a"
          fontSize="6.4"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          letterSpacing="1.2"
        >
          <textPath href={`#logoArc_${uid}`} startOffset="50%" textAnchor="middle">
            ★ GAMING INDIA ★
          </textPath>
        </text>
      </svg>
    </div>
  );
};
