import React, { useId, useState } from 'react';
import ioisPlatformLogo3dImg from '../assets/images/iois_platform_logo_3d_1797586885243.jpg';

interface IoisOfficialLogoProps {
  size?: number | string;
  variant?: 'full' | 'badge' | 'seal' | 'watermark';
  className?: string;
  watermarkText?: string;
  preferVector?: boolean;
}

export const IoisOfficialLogo: React.FC<IoisOfficialLogoProps> = ({
  size = 64,
  variant = 'full',
  className = '',
  watermarkText,
  preferVector = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);
  const pixelSize = typeof size === 'number' ? `${size}px` : size;

  if (variant === 'watermark') {
    return (
      <div
        className={`pointer-events-none select-none relative flex flex-col items-center justify-center ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full opacity-[0.09] drop-shadow"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={`wmGold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="95" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="100" cy="100" r="84" stroke={`url(#wmGold_${uid})`} strokeWidth="1.6" />
          <path
            d="M 100 32 L 144 54 L 144 106 C 144 138 100 168 100 168 C 100 168 56 138 56 106 L 56 54 Z"
            fill="none"
            stroke={`url(#wmGold_${uid})`}
            strokeWidth="2.8"
          />
          <path d="M 85 52 L 92 42 L 100 49 L 108 42 L 115 52 Z" fill={`url(#wmGold_${uid})`} />
          <text
            x="100"
            y="108"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="26"
            fontFamily="system-ui, sans-serif"
            fontWeight="900"
            letterSpacing="2.5"
          >
            IOIS
          </text>
          <text
            x="100"
            y="126"
            textAnchor="middle"
            fill="#38bdf8"
            fontSize="9.5"
            fontFamily="system-ui, sans-serif"
            fontWeight="900"
            letterSpacing="2.2"
          >
            GAMING INDIA
          </text>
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

  // Real Studio 3D Metallic Shield Crest Render (with automatic vector fallback)
  if (!preferVector && !imgFailed) {
    const isFull = variant === 'full' || variant === 'seal';
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        <div
          className={`relative w-full h-full p-[2px] bg-gradient-to-br from-amber-200 via-amber-500 to-amber-900 shadow-[0_10px_24px_rgba(245,158,11,0.42)] ${
            isFull ? 'rounded-2xl' : 'rounded-full'
          }`}
        >
          <div
            className={`relative w-full h-full overflow-hidden bg-slate-950 ${
              isFull ? 'rounded-[14px]' : 'rounded-full'
            }`}
          >
            <img
              src={ioisPlatformLogo3dImg}
              alt="IOIS GAMING INDIA Official 3D Emblem"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover scale-[1.06]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-white/15"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[4%]"
            >
              <span
                className={`font-black tracking-wider text-amber-200 drop-shadow-[0_2px_4px_rgba(2,6,23,0.95)] ${
                  isFull ? 'text-[9px] sm:text-[10px] px-2 py-0.5 rounded bg-slate-950/85 border border-amber-400/50' : 'text-[8px] px-1.5 rounded bg-slate-950/85 border border-amber-400/40'
                }`}
              >
                {isFull ? 'IOIS GAMING INDIA' : 'IOIS'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'badge') {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full drop-shadow-[0_6px_14px_rgba(2,6,23,0.52)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={`bgGold_${uid}`} x1="8%" y1="5%" x2="92%" y2="95%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="22%" stopColor="#fef08a" />
              <stop offset="56%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id={`bgRimHi_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#b45309" stopOpacity="0.2" />
            </linearGradient>
            <radialGradient id={`bgDisc_${uid}`} cx="38%" cy="30%" r="76%">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="55%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
            <radialGradient id={`bgCyan_${uid}`} cx="34%" cy="24%" r="75%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="35%" stopColor="#38bdf8" />
              <stop offset="76%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#075985" />
            </radialGradient>
            <linearGradient id={`bgVisor_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
            <linearGradient id={`bgTiranga_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ff9933" />
              <stop offset="50%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#16a34a" />
            </linearGradient>
          </defs>
          <polygon
            points="50,6 63,19 82,14 82,34 96,49 83,65 87,84 68,85 55,98 42,85 23,88 21,69 6,56 18,40 14,20 33,19"
            fill="#451a03"
          />
          <polygon
            points="50,3 63,17 82,12 82,32 96,46 83,62 87,81 68,82 55,95 42,82 23,85 21,66 6,53 18,37 14,17 33,17"
            fill={`url(#bgGold_${uid})`}
            stroke="#451a03"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="49" r="35.5" fill="#78350f" />
          <circle cx="50" cy="49" r="34" fill={`url(#bgDisc_${uid})`} stroke={`url(#bgTiranga_${uid})`} strokeWidth="2.2" />
          <circle cx="50" cy="49" r="30.5" fill="none" stroke="#38bdf8" strokeOpacity="0.38" strokeWidth="1" />
          <path
            d="M 38 28 L 41.5 17.5 L 50 23.5 L 58.5 17.5 L 62 28 Z"
            fill={`url(#bgGold_${uid})`}
            stroke="#451a03"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="22" y="42" width="7" height="17" rx="3.5" fill={`url(#bgGold_${uid})`} stroke="#0f172a" strokeWidth="1.3" />
          <rect x="71" y="42" width="7" height="17" rx="3.5" fill={`url(#bgGold_${uid})`} stroke="#0f172a" strokeWidth="1.3" />
          <path
            d="M 27.5 62 C 27.5 39 35.5 27.5 48 27.5 C 49.5 21.5 55 21.5 56 27.5 C 67 29.5 72.5 40 72.5 62 L 72.5 71 C 65.5 76.5 58 79.5 50 79.5 C 42 79.5 34.5 76.5 27.5 71 Z"
            fill={`url(#bgCyan_${uid})`}
            stroke="#082f49"
            strokeWidth="2.2"
          />
          <rect x="33" y="39.5" width="34" height="22" rx="11" fill={`url(#bgVisor_${uid})`} stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="42" cy="50" r="3.4" fill="#0f172a" />
          <path d="M 54 48 L 60 50 L 54 52" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="23" y="75.5" width="54" height="17" rx="6.5" fill="#451a03" />
          <rect x="23" y="73" width="54" height="17" rx="6.5" fill="#020617" stroke={`url(#bgGold_${uid})`} strokeWidth="2" />
          <text
            x="50"
            y="84.8"
            textAnchor="middle"
            fill="#fef08a"
            fontSize="10.4"
            fontFamily="system-ui, sans-serif"
            fontWeight="900"
            letterSpacing="1.4"
          >
            IOIS
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    >
      <svg
        viewBox="0 0 240 240"
        className="w-full h-full drop-shadow-[0_16px_28px_rgba(2,6,23,0.62)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`fgGold_${uid}`} cx="34%" cy="26%" r="78%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="18%" stopColor="#fef08a" />
            <stop offset="56%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <radialGradient id={`fgCyan_${uid}`} cx="34%" cy="24%" r="76%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="28%" stopColor="#38bdf8" />
            <stop offset="72%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#075985" />
          </radialGradient>
          <linearGradient id={`fgTiranga_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff9933" />
            <stop offset="50%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#16a34a" />
          </linearGradient>
          <radialGradient id={`fgCore_${uid}`} cx="45%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#312e81" />
            <stop offset="55%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <polygon
          points="120,7 145,34 182,23 185,61 220,78 200,112 224,142 190,163 195,201 157,198 135,229 105,207 69,223 62,185 24,182 38,145 12,118 42,92 30,56 68,53 83,17 116,34"
          fill={`url(#fgGold_${uid})`}
          stroke="#451a03"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <circle cx="120" cy="117" r="82" fill={`url(#fgCore_${uid})`} stroke={`url(#fgTiranga_${uid})`} strokeWidth="4.4" />
        <path d="M 94 47 L 101.5 29 L 120 41 L 138.5 29 L 146 47 Z" fill={`url(#fgGold_${uid})`} stroke="#451a03" strokeWidth="2.5" />
        <path d="M 66 153 C 66 95 84 63 116 63 C 119 51 132 50 134 63 C 158 66 174 95 174 153 L 174 169 C 158 181 139 187 120 187 C 101 187 82 181 66 170 Z" fill={`url(#fgCyan_${uid})`} stroke="#082f49" strokeWidth="4.2" />
        <rect x="81" y="91" width="78" height="48" rx="22" fill="#ffffff" stroke="#0f172a" strokeWidth="3.2" />
        <circle cx="101" cy="112" r="7.5" fill="#0f172a" />
        <path d="M 129 106 L 143 112 L 129 118" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="52" y="169" width="136" height="25" rx="8.5" fill="#020617" stroke="#fef08a" strokeWidth="1.5" />
        <text x="120" y="185.8" textAnchor="middle" fill="#fef08a" fontSize="12.2" fontFamily="system-ui, sans-serif" fontWeight="900" letterSpacing="1.35">
          IOIS GAMING INDIA
        </text>
      </svg>
    </div>
  );
};
