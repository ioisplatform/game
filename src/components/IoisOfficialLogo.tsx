import React from 'react';

interface IoisOfficialLogoProps {
  size?: number | string;
  variant?: 'full' | 'badge' | 'seal' | 'watermark';
  className?: string;
  watermarkText?: string;
}

export const IoisOfficialLogo: React.FC<IoisOfficialLogoProps> = ({
  size = 64,
  variant = 'full',
  className = '',
  watermarkText,
}) => {
  const pixelSize = typeof size === 'number' ? `${size}px` : size;

  if (variant === 'watermark') {
    return (
      <div
        className={`pointer-events-none select-none relative flex flex-col items-center justify-center ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full opacity-[0.08] drop-shadow"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="100" cy="100" r="95" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="100" cy="100" r="84" stroke="#fbbf24" strokeWidth="1.2" />
          <path
            d="M 100 35 L 140 55 L 140 105 C 140 135 100 165 100 165 C 100 165 60 135 60 105 L 60 55 Z"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.5"
          />
          <text
            x="100"
            y="108"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="24"
            fontFamily="system-ui, sans-serif"
            fontWeight="900"
            letterSpacing="2"
          >
            IOIS
          </text>
          <text
            x="100"
            y="124"
            textAnchor="middle"
            fill="#38bdf8"
            fontSize="9"
            fontFamily="system-ui, sans-serif"
            fontWeight="900"
            letterSpacing="2"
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

  if (variant === 'badge') {
    // Compact Playful Gaming Mascot + Golden Starburst Shield Badge
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: pixelSize, height: pixelSize }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="igBadgeGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id="igBadgeCyan" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          {/* 8-Point Golden Starburst Crest */}
          <polygon
            points="50,4 62,19 81,13 80,33 96,46 82,62 87,81 68,82 55,96 42,82 23,86 22,66 6,54 19,38 14,19 34,19"
            fill="url(#igBadgeGold)"
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          <circle cx="50" cy="50" r="35" fill="#fef3c7" stroke="#ffffff" strokeWidth="1.5" />
          {/* Playful Cyan Mascot Head (inspired by uploaded mascot reference) */}
          <path
            d="M 27 65 C 27 42 35 30 48 30 C 49 23 55 23 56 29 C 67 31 73 43 73 65 L 73 74 C 66 79 58 82 50 82 C 42 82 34 79 27 74 Z"
            fill="url(#igBadgeCyan)"
            stroke="#0f172a"
            strokeWidth="2.6"
          />
          {/* Face Screen */}
          <rect x="33" y="42" width="34" height="22" rx="11" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
          {/* Left Open Eye & Right Wink */}
          <circle cx="42" cy="52" r="3.4" fill="#0f172a" />
          <circle cx="41" cy="50.8" r="1.1" fill="#ffffff" />
          <path d="M 54 50 L 60 52 L 54 54" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Cute Smile */}
          <path d="M 46.5 57.5 Q 50 61 53.5 57.5" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* Mini IOIS Tag */}
          <rect x="26" y="74" width="48" height="16" rx="6" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
          <text
            x="50"
            y="85"
            textAnchor="middle"
            fill="#fef08a"
            fontSize="9.5"
            fontFamily="system-ui, sans-serif"
            fontWeight="900"
            letterSpacing="1"
          >
            IOIS
          </text>
        </svg>
      </div>
    );
  }

  // Variant: 'full' or 'seal' — IOIS GAMING INDIA Mascot Starburst Shield Emblem
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    >
      <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow-2xl" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="igFullGold" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="22%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </radialGradient>
          <linearGradient id="igFullCyan" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="55%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
          <linearGradient id="igTiranga" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff9933" />
            <stop offset="50%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#138808" />
          </linearGradient>
          <linearGradient id="igCoreSky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#082f49" />
          </linearGradient>
        </defs>

        {/* Outer 10-Point Golden Starburst Crest */}
        <polygon
          points="120,8 145,35 182,24 185,62 220,79 200,113 224,143 190,164 195,202 157,199 135,230 105,208 69,224 62,186 24,183 38,146 12,119 42,93 30,57 68,54 83,18 116,35"
          fill="url(#igFullGold)"
          stroke="#0f172a"
          strokeWidth="4"
          filter="drop-shadow(0 8px 16px rgba(0,0,0,0.45))"
        />

        {/* Inner Deep Space Gaming Disc */}
        <circle cx="120" cy="118" r="82" fill="url(#igCoreSky)" stroke="url(#igTiranga)" strokeWidth="3.5" />

        {/* Decorative Sparkles */}
        <circle cx="62" cy="74" r="3" fill="#fef08a" opacity="0.9" />
        <circle cx="180" cy="70" r="2.5" fill="#38bdf8" opacity="0.9" />
        <circle cx="176" cy="150" r="3" fill="#f472b6" opacity="0.9" />

        {/* Floating Crown above Mascot */}
        <path d="M 98 46 L 105 32 L 120 42 L 135 32 L 142 46 Z" fill="url(#igFullGold)" stroke="#0f172a" strokeWidth="2.2" />

        {/* Playful Cyan Gaming Mascot */}
        <path
          d="M 66 154 C 66 96 84 64 116 64 C 119 52 132 51 134 64 C 158 67 174 96 174 154 L 174 170 C 158 182 139 188 120 188 C 101 188 82 182 66 170 Z"
          fill="url(#igFullCyan)"
          stroke="#0f172a"
          strokeWidth="4.5"
        />

        {/* Mascot Visor / Face */}
        <rect x="81" y="92" width="78" height="48" rx="22" fill="#ffffff" stroke="#0f172a" strokeWidth="3.2" />
        {/* Left Bright Eye */}
        <circle cx="101" cy="113" r="7.5" fill="#0f172a" />
        <circle cx="98.5" cy="110" r="2.4" fill="#ffffff" />
        {/* Right Playful Wink */}
        <path d="M 129 107 L 143 113 L 129 119" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Happy Blush & Smile */}
        <ellipse cx="92" cy="126" rx="4.5" ry="2.5" fill="#f472b6" opacity="0.7" />
        <ellipse cx="148" cy="126" rx="4.5" ry="2.5" fill="#f472b6" opacity="0.7" />
        <path d="M 111 124 Q 120 132 129 124" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" fill="none" />

        {/* Bottom Ribbon: IOIS GAMING INDIA */}
        <path
          d="M 28 180 L 52 168 L 188 168 L 212 180 L 198 206 L 184 198 L 56 198 L 42 206 Z"
          fill="url(#igFullGold)"
          stroke="#0f172a"
          strokeWidth="3"
        />
        <rect x="54" y="171" width="132" height="24" rx="8" fill="#0f172a" />
        <text
          x="120"
          y="186.5"
          textAnchor="middle"
          fill="#fef08a"
          fontSize="12"
          fontFamily="system-ui, sans-serif"
          fontWeight="900"
          letterSpacing="1.2"
        >
          IOIS GAMING INDIA
        </text>
      </svg>
    </div>
  );
};
