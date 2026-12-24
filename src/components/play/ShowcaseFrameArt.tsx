import React, { useId } from 'react';
import { isShowcaseFrameId } from '../../data/showcaseFramesCatalog';

interface ShowcaseFrameArtProps {
  frameId: string;
  className?: string;
}

/**
 * High-detail hollow circular SVG frame overlays crafted to match the user's
 * uploaded screenshots (Advanced Family Gacha, Voice Room stage, Advanced Chest,
 * and Shop > Decorations > Frames).
 */
export const ShowcaseFrameArt: React.FC<ShowcaseFrameArtProps> = ({ frameId, className = '' }) => {
  const uid = useId().replace(/:/g, '');

  if (!isShowcaseFrameId(frameId)) return null;

  const baseCls = `pointer-events-none absolute -inset-[17%] w-[134%] h-[134%] select-none overflow-visible ${className}`;

  switch (frameId) {
    case 'sc-fire-water-harmony':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_12px_rgba(249,115,22,0.45)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`fwh-fire-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
            <linearGradient id={`fwh-water-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="55%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          {/* Left Blazing Flame Arc */}
          <path
            d="M 100 176 A 76 76 0 0 1 100 24"
            fill="none"
            stroke={`url(#fwh-fire-${uid})`}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 32 128 C 12 108, 16 74, 34 54 C 28 74, 36 86, 42 78 C 34 56, 52 34, 78 24 C 66 36, 62 46, 70 46"
            fill={`url(#fwh-fire-${uid})`}
            opacity="0.95"
          />
          <path
            d="M 28 112 C 18 96, 22 76, 36 62 C 36 74, 42 88, 34 108 Z"
            fill="#fef08a"
            opacity="0.9"
          />
          {/* Right Icy Water Arc */}
          <path
            d="M 100 24 A 76 76 0 0 1 100 176"
            fill="none"
            stroke={`url(#fwh-water-${uid})`}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 168 70 C 188 88, 186 126, 164 148 C 168 130, 162 118, 156 126 C 164 146, 144 166, 118 176 C 132 166, 134 156, 128 156"
            fill={`url(#fwh-water-${uid})`}
            opacity="0.92"
          />
          {/* Harmony Sparkles */}
          <circle cx="100" cy="24" r="5" fill="#fff7ed" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="100" cy="176" r="5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
          <circle cx="172" cy="60" r="3" fill="#ffffff" opacity="0.95" />
          <circle cx="24" cy="136" r="3" fill="#fde047" opacity="0.95" />
        </svg>
      );

    case 'sc-symbol-of-courage':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_12px_rgba(202,138,4,0.42)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`soc-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id={`soc-steel-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="76" fill="none" stroke={`url(#soc-steel-${uid})`} strokeWidth="8" />
          <circle cx="100" cy="100" r="70" fill="none" stroke={`url(#soc-gold-${uid})`} strokeWidth="3.5" />
          {/* Side Wing Crests */}
          <path d="M 24 108 L 8 92 L 22 86 L 14 70 L 30 78" fill={`url(#soc-gold-${uid})`} stroke="#fef9c3" strokeWidth="1.2" />
          <path d="M 176 108 L 192 92 L 178 86 L 186 70 L 170 78" fill={`url(#soc-gold-${uid})`} stroke="#fef9c3" strokeWidth="1.2" />
          {/* Top Royal Crown Shield */}
          <path d="M 78 26 L 86 10 L 100 20 L 114 10 L 122 26 Z" fill={`url(#soc-gold-${uid})`} stroke="#fef9c3" strokeWidth="1.4" />
          <circle cx="100" cy="24" r="5" fill="#dc2626" stroke="#fef08a" strokeWidth="1.5" />
          {/* Bottom Courage Emblem */}
          <path d="M 80 170 L 100 186 L 120 170 L 110 164 L 100 172 L 90 164 Z" fill={`url(#soc-gold-${uid})`} stroke="#fef9c3" strokeWidth="1.2" />
          <circle cx="100" cy="174" r="3.5" fill="#38bdf8" />
        </svg>
      );

    case 'sc-wheel-of-fortune':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_14px_rgba(99,102,241,0.45)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`wof-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e0e7ff" />
              <stop offset="50%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
          {/* Outer Starburst Spikes */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = i * 30;
            return (
              <g key={i} transform={`rotate(${angle} 100 100)`}>
                <polygon points="100,10 107,26 93,26" fill={i % 2 === 0 ? '#ffffff' : '#93c5fd'} opacity="0.95" />
                <circle cx="100" cy="24" r="2.2" fill="#6366f1" />
              </g>
            );
          })}
          <circle cx="100" cy="100" r="76" fill="none" stroke={`url(#wof-${uid})`} strokeWidth="10" />
          <circle cx="100" cy="100" r="76" fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="8 8" />
          <circle cx="100" cy="100" r="69" fill="none" stroke="#c4b5fd" strokeWidth="2.5" />
        </svg>
      );

    case 'sc-fire':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_0_16px_rgba(249,115,22,0.75)]`} aria-hidden="true">
          <defs>
            <radialGradient id={`fire-ring-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="68%" stopColor="#fef08a" />
              <stop offset="82%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#b91c1c" />
            </radialGradient>
          </defs>
          {Array.from({ length: 14 }).map((_, i) => {
            const angle = i * (360 / 14);
            return (
              <path
                key={i}
                transform={`rotate(${angle} 100 100)`}
                d="M 90 28 C 94 12, 102 8, 106 20 C 110 14, 114 22, 110 30 Z"
                fill={i % 2 === 0 ? '#f97316' : '#fbbf24'}
              />
            );
          })}
          <circle cx="100" cy="100" r="75" fill="none" stroke={`url(#fire-ring-${uid})`} strokeWidth="13" />
          <circle cx="100" cy="100" r="69" fill="none" stroke="#fef9c3" strokeWidth="3" />
        </svg>
      );

    case 'sc-magic-book':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_14px_rgba(14,165,233,0.45)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`mb-ring-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          {/* Main Blue Ring */}
          <circle cx="100" cy="100" r="75" fill="none" stroke={`url(#mb-ring-${uid})`} strokeWidth="9" />
          <circle cx="100" cy="100" r="69" fill="none" stroke="#bae6fd" strokeWidth="2" />
          {/* Top-Left Cute Round Glasses */}
          <g transform="translate(30,22) rotate(-22)">
            <circle cx="16" cy="16" r="11" fill="#1e293b" fillOpacity="0.65" stroke="#3b82f6" strokeWidth="3.5" />
            <circle cx="44" cy="16" r="11" fill="#1e293b" fillOpacity="0.65" stroke="#3b82f6" strokeWidth="3.5" />
            <line x1="27" y1="16" x2="33" y2="16" stroke="#fbbf24" strokeWidth="3" />
          </g>
          {/* Right Orange Pencil */}
          <g transform="translate(166,76) rotate(12)">
            <rect x="-5" y="0" width="10" height="58" rx="3" fill="#f97316" stroke="#fff" strokeWidth="1.2" />
            <polygon points="-5,58 5,58 0,70" fill="#fde68a" />
            <polygon points="-2,65 2,65 0,70" fill="#1e293b" />
            <rect x="-5" y="-6" width="10" height="8" rx="2" fill="#f43f5e" />
          </g>
          {/* Left Golden Stars */}
          <polygon points="28,128 32,138 43,138 34,144 37,154 28,148 19,154 22,144 13,138 24,138" fill="#fde047" stroke="#f59e0b" strokeWidth="1" />
          <polygon points="154,32 157,39 164,39 158,43 160,50 154,46 148,50 150,43 144,39 151,39" fill="#fde047" />
          {/* Bottom Open Red-White Magic Book */}
          <g transform="translate(100,172)">
            <path d="M -54 -10 Q -26 -24, 0 -8 L 0 18 Q -28 2, -58 14 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.5" />
            <path d="M 54 -10 Q 26 -24, 0 -8 L 0 18 Q 28 2, 58 14 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.5" />
            <path d="M -49 -12 Q -24 -25, 0 -10 L 0 12 Q -25 -3, -51 9 Z" fill="#fefefe" />
            <path d="M 49 -12 Q 24 -25, 0 -10 L 0 12 Q 25 -3, 51 9 Z" fill="#f8fafc" />
            <path d="M -38 -6 Q -20 -13, -6 -5" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
            <path d="M 38 -6 Q 20 -13, 6 -5" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'sc-royal-crown-vip':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_6px_16px_rgba(234,179,8,0.5)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`vip-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="35%" stopColor="#f5d061" />
              <stop offset="70%" stopColor="#d4a029" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>
          {/* Thick Brushed Gold Ring */}
          <circle cx="100" cy="100" r="76" fill="none" stroke={`url(#vip-gold-${uid})`} strokeWidth="14" />
          <circle cx="100" cy="100" r="82" fill="none" stroke="#fef9c3" strokeWidth="1.5" opacity="0.8" />
          <circle cx="100" cy="100" r="69" fill="none" stroke="#92400e" strokeWidth="1.8" opacity="0.65" />
          {/* Tilted Royal Crown Top-Left */}
          <g transform="translate(38,34) rotate(-32)">
            <path
              d="M -24 14 L -28 -14 L -12 -2 L 0 -22 L 12 -2 L 28 -14 L 24 14 Z"
              fill={`url(#vip-gold-${uid})`}
              stroke="#b45309"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="-28" cy="-16" r="3.5" fill="#fef9c3" />
            <circle cx="0" cy="-24" r="4" fill="#fef9c3" />
            <circle cx="28" cy="-16" r="3.5" fill="#fef9c3" />
            <rect x="-24" y="10" width="48" height="6" rx="3" fill="#ca8a04" />
          </g>
          {/* Luxury Gold VIP Card Bottom-Right */}
          <g transform="translate(136,154) rotate(-18)">
            <rect x="-22" y="-14" width="44" height="28" rx="5" fill={`url(#vip-gold-${uid})`} stroke="#92400e" strokeWidth="1.8" />
            <rect x="-15" y="-5" width="12" height="9" rx="2" fill="#f97316" opacity="0.85" />
            <line x1="2" y1="-4" x2="15" y2="-4" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="2" y1="2" x2="12" y2="2" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'sc-rose-scepter':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_12px_rgba(225,29,72,0.38)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`rs-metal-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="50%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          {/* Ornate Vintage Square-Rounded Bezel */}
          <rect x="24" y="24" width="152" height="152" rx="34" fill="none" stroke={`url(#rs-metal-${uid})`} strokeWidth="10" />
          <rect x="29" y="29" width="142" height="142" rx="30" fill="none" stroke="#1e293b" strokeWidth="2.2" />
          {/* Crimson Roses Top-Left & Bottom-Right */}
          <g transform="translate(36,38)">
            <circle cx="0" cy="0" r="14" fill="#be123c" stroke="#4c0519" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="9" fill="#e11d48" />
            <circle cx="-1" cy="-1" r="4.5" fill="#fb7185" />
            <ellipse cx="14" cy="6" rx="8" ry="4" fill="#15803d" transform="rotate(-30 14 6)" />
            <ellipse cx="6" cy="14" rx="8" ry="4" fill="#166534" transform="rotate(60 6 14)" />
          </g>
          <g transform="translate(164,162)">
            <circle cx="0" cy="0" r="14" fill="#be123c" stroke="#4c0519" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="9" fill="#e11d48" />
            <circle cx="-1" cy="-1" r="4.5" fill="#fb7185" />
            <ellipse cx="-14" cy="-6" rx="8" ry="4" fill="#15803d" transform="rotate(-30 -14 -6)" />
            <ellipse cx="-6" cy="-14" rx="8" ry="4" fill="#166534" transform="rotate(60 -6 -14)" />
          </g>
          {/* Vintage Gold Corner Jewels */}
          <circle cx="164" cy="36" r="5.5" fill="#fbbf24" stroke="#78350f" strokeWidth="1.5" />
          <circle cx="36" cy="164" r="5.5" fill="#fbbf24" stroke="#78350f" strokeWidth="1.5" />
        </svg>
      );

    case 'sc-rainbow-unicorn':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_12px_rgba(236,72,153,0.38)]`} aria-hidden="true">
          {/* Pastel Rainbow Rings */}
          <circle cx="100" cy="100" r="80" fill="none" stroke="#f472b6" strokeWidth="5" />
          <circle cx="100" cy="100" r="75" fill="none" stroke="#fbbf24" strokeWidth="5" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#4ade80" strokeWidth="4.5" />
          <circle cx="100" cy="100" r="66" fill="none" stroke="#60a5fa" strokeWidth="4" />
          {/* Cute Clouds Bottom-Left */}
          <g transform="translate(36,158)">
            <circle cx="-10" cy="4" r="10" fill="#ffffff" />
            <circle cx="2" cy="-2" r="12" fill="#ffffff" />
            <circle cx="14" cy="4" r="9" fill="#ffffff" />
          </g>
          {/* Cute Unicorn Crest Bottom-Right */}
          <g transform="translate(154,142)">
            <polygon points="0,-24 -6,-4 6,-4" fill="#fde047" stroke="#f59e0b" strokeWidth="1.2" />
            <ellipse cx="0" cy="10" rx="16" ry="15" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
            <path d="M -12 -2 Q -2 -14, 10 -4" fill="#f472b6" />
            <circle cx="-5" cy="9" r="2.2" fill="#1e293b" />
            <circle cx="6" cy="9" r="2.2" fill="#1e293b" />
            <circle cx="-8" cy="14" r="3" fill="#fda4af" opacity="0.7" />
            <circle cx="9" cy="14" r="3" fill="#fda4af" opacity="0.7" />
          </g>
          {/* Tiny Pastel Stars */}
          <circle cx="40" cy="36" r="4" fill="#fde047" />
          <circle cx="164" cy="42" r="3.5" fill="#f472b6" />
        </svg>
      );

    case 'sc-picnic':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_12px_rgba(34,197,94,0.35)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`pic-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="50%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="76" fill="none" stroke={`url(#pic-${uid})`} strokeWidth="10" />
          {/* Botanical Leaves */}
          {[28, 72, 128, 172].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 100 100)`}>
              <ellipse cx="100" cy="18" rx="14" ry="7" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
              <ellipse cx="112" cy="24" rx="10" ry="5" fill="#4ade80" transform="rotate(28 112 24)" />
            </g>
          ))}
          {/* White & Gold Daisies */}
          {[
            [36, 146],
            [162, 54],
            [156, 152],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx},${cy})`}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} rx="4" ry="8" fill="#ffffff" transform={`rotate(${a}) translate(0 -7)`} />
              ))}
              <circle cx="0" cy="0" r="5" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
            </g>
          ))}
          {/* Bottom Sunflower */}
          <g transform="translate(100,174)">
            <circle cx="0" cy="0" r="14" fill="#facc15" stroke="#d97706" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="7" fill="#78350f" />
          </g>
        </svg>
      );

    case 'sc-iced-bubble-tea':
      return (
        <svg viewBox="0 0 200 200" className={`${baseCls} drop-shadow-[0_4px_12px_rgba(244,63,94,0.34)]`} aria-hidden="true">
          <defs>
            <linearGradient id={`bt-ring-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="50%" stopColor="#f9a8d4" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="75" fill="none" stroke={`url(#bt-ring-${uid})`} strokeWidth="10" />
          <circle cx="100" cy="100" r="69" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeDasharray="10 6" />
          {/* Cute Bubble Tea Cup Top-Right */}
          <g transform="translate(154,48) rotate(12)">
            <rect x="-3" y="-26" width="6" height="18" rx="2" fill="#f43f5e" />
            <path d="M -14 -8 L 14 -8 L 10 22 L -10 22 Z" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.5" />
            <ellipse cx="0" cy="-8" rx="14" ry="4" fill="#ffffff" stroke="#f9a8d4" strokeWidth="1.5" />
            <circle cx="-5" cy="16" r="2.6" fill="#451a03" />
            <circle cx="1" cy="18" r="2.6" fill="#451a03" />
            <circle cx="5" cy="14" r="2.6" fill="#451a03" />
          </g>
          {/* Floating Hearts */}
          <path d="M 38 66 C 32 58, 22 66, 38 78 C 54 66, 44 58, 38 66 Z" fill="#fb7185" stroke="#fff" strokeWidth="1.2" />
          <path d="M 52 162 C 48 156, 40 162, 52 170 C 64 162, 56 156, 52 162 Z" fill="#f43f5e" />
          <circle cx="164" cy="142" r="4" fill="#ffffff" />
          <circle cx="30" cy="126" r="4.5" fill="#fbcfe8" />
        </svg>
      );

    default:
      return null;
  }
};
