import React from 'react';
import { AvatarPreset, PartyGameId, RoomThemeId } from '../../types/playHub';

export const DEFAULT_AVATAR: AvatarPreset = {
  style: 'cool',
  hairColor: '#1e293b',
  shirtColor: '#0284c7',
  accessory: 'glasses',
  bg: '#dbeafe',
};

export const AvatarCharacter: React.FC<{
  preset?: AvatarPreset;
  photoUrl?: string;
  name?: string;
  size?: number;
  className?: string;
  preferAvatar?: boolean;
}> = ({ preset = DEFAULT_AVATAR, photoUrl, name = 'Player', size = 48, className = '', preferAvatar = false }) => {
  if (photoUrl && !preferAvatar) {
    return (
      <img
        src={photoUrl}
        alt={name}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border-2 border-white/80 shadow-md ${className}`}
      />
    );
  }

  const p = preset || DEFAULT_AVATAR;
  const uid = React.useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`rounded-full shrink-0 shadow-md ${className}`}
      aria-label={name}
    >
      <defs>
        <radialGradient id={`bg_${uid}`} cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="100%" stopColor={p.bg || '#bae6fd'} stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`shirt_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.shirtColor || '#0284c7'} />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      <circle cx="50" cy="50" r="49" fill={`url(#bg_${uid})`} />

      {/* Shoulders / Outfit */}
      <path d="M20 98 C22 76 34 72 50 72 C66 72 78 76 80 98 Z" fill={p.shirtColor || '#0284c7'} />
      <path d="M40 72 L50 84 L60 72 Z" fill="#ffffff" opacity="0.92" />

      {/* Neck */}
      <rect x="43" y="61" width="14" height="14" rx="5" fill="#fbd3b6" />

      {/* Ears */}
      <circle cx="29" cy="48" r="5.5" fill="#f7c29e" />
      <circle cx="71" cy="48" r="5.5" fill="#f7c29e" />

      {/* Face */}
      <ellipse cx="50" cy="47" rx="20" ry="22" fill="#ffe1c9" />
      {/* Blush */}
      <ellipse cx="38" cy="53" rx="4" ry="2.2" fill="#fb7185" opacity="0.35" />
      <ellipse cx="62" cy="53" rx="4" ry="2.2" fill="#fb7185" opacity="0.35" />

      {/* Eyes */}
      <circle cx="42" cy="46" r="3" fill="#0f172a" />
      <circle cx="58" cy="46" r="3" fill="#0f172a" />
      <circle cx="43" cy="45" r="1" fill="#ffffff" />
      <circle cx="59" cy="45" r="1" fill="#ffffff" />

      {/* Smile */}
      <path d="M43 56 Q50 62 57 56" fill="none" stroke="#c2410c" strokeWidth="2.4" strokeLinecap="round" />

      {/* Hair */}
      {p.style === 'queen' ? (
        <path
          d="M27 46 C26 20 74 20 73 46 C73 35 64 29 50 31 C36 29 27 35 27 46 Z M25 46 L29 66 L33 52 Z M75 46 L71 66 L67 52 Z"
          fill={p.hairColor}
        />
      ) : (
        <path
          d="M28 45 C27 18 73 18 72 45 C68 31 58 29 48 33 C39 36 32 34 28 45 Z"
          fill={p.hairColor}
        />
      )}

      {/* Accessories */}
      {p.accessory === 'glasses' && (
        <g stroke="#1e293b" strokeWidth="2.4" fill="rgba(56,189,248,0.22)">
          <rect x="34" y="41" width="13" height="9" rx="3" />
          <rect x="53" y="41" width="13" height="9" rx="3" />
          <line x1="47" y1="45" x2="53" y2="45" />
        </g>
      )}
      {p.accessory === 'crown' && (
        <path d="M36 24 L40 12 L50 19 L60 12 L64 24 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
      )}
      {p.accessory === 'headphones' && (
        <g>
          <path d="M26 47 C26 20 74 20 74 47" fill="none" stroke="#0f172a" strokeWidth="4" />
          <rect x="22" y="41" width="7" height="14" rx="3.5" fill="#f43f5e" />
          <rect x="71" y="41" width="7" height="14" rx="3.5" fill="#f43f5e" />
        </g>
      )}
      {p.accessory === 'hat' && (
        <g>
          <ellipse cx="50" cy="26" rx="26" ry="5" fill="#1e293b" />
          <path d="M34 25 L38 11 L62 11 L66 25 Z" fill="#334155" />
          <rect x="36" y="21" width="28" height="3.5" fill="#fbbf24" />
        </g>
      )}
    </svg>
  );
};

export const GameCardArtwork: React.FC<{ gameId: PartyGameId | 'party_club' | 'hide_seek'; className?: string }> = ({
  gameId,
  className = '',
}) => {
  switch (gameId) {
    case 'hide_seek':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <rect x="34" y="18" width="46" height="64" rx="10" fill="#cbd5e1" stroke="#475569" strokeWidth="2.5" />
          <path d="M18 46 C18 30 30 22 36 30 L36 74 L22 74 Z" fill="#0f172a" />
          <circle cx="29" cy="37" r="3" fill="#ffffff" />
          <circle cx="58" cy="48" r="17" fill="#ffffff" stroke="#334155" strokeWidth="2.5" />
          <circle cx="53" cy="44" r="2.6" fill="#0f172a" />
          <circle cx="63" cy="44" r="2.6" fill="#0f172a" />
          <ellipse cx="58" cy="54" rx="4" ry="5.5" fill="#fb7185" />
          <rect x="44" y="64" width="28" height="14" rx="7" fill="#fed7aa" stroke="#9a3412" strokeWidth="2" />
        </svg>
      );

    case 'party_club':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <defs>
            <linearGradient id="botSuit" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#c7d2fe" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="40" r="24" fill="url(#botSuit)" />
          <rect x="34" y="31" width="32" height="17" rx="8" fill="#1e1b4b" />
          <circle cx="43" cy="39" r="3.2" fill="#38bdf8" />
          <circle cx="57" cy="39" r="3.2" fill="#38bdf8" />
          <path d="M45 44 Q50 47 55 44" stroke="#a5b4fc" strokeWidth="2" fill="none" strokeLinecap="round" />
          <rect x="33" y="64" width="34" height="24" rx="10" fill="url(#botSuit)" />
          <rect x="42" y="70" width="16" height="8" rx="3" fill="#6366f1" />
          <circle cx="24" cy="56" r="6" fill="#e0e7ff" />
          <circle cx="78" cy="58" r="6" fill="#e0e7ff" />
          <circle cx="22" cy="24" r="3" fill="#fde047" />
          <circle cx="79" cy="26" r="2.5" fill="#f472b6" />
        </svg>
      );

    case 'draw_guess':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <rect x="16" y="64" width="68" height="22" rx="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
          <path d="M24 76 Q38 68 50 76 T74 72" fill="none" stroke="#6366f1" strokeWidth="3.5" strokeLinecap="round" />
          <g transform="rotate(32 54 44)">
            <rect x="44" y="14" width="20" height="46" rx="4" fill="#fbbf24" />
            <rect x="44" y="14" width="20" height="10" rx="3" fill="#fb7185" />
            <rect x="44" y="23" width="20" height="4" fill="#e2e8f0" />
            <polygon points="44,60 64,60 54,75" fill="#fde68a" />
            <polygon points="50,69 58,69 54,75" fill="#1e293b" />
          </g>
        </svg>
      );

    case 'whos_spy':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <path d="M24 88 C24 66 76 66 76 88 Z" fill="#1e293b" />
          <circle cx="50" cy="49" r="20" fill="#e0f2fe" />
          <rect x="33" y="41" width="34" height="13" rx="6" fill="#0f172a" />
          <circle cx="43" cy="47" r="3" fill="#ffffff" />
          <circle cx="57" cy="47" r="3" fill="#ffffff" />
          <ellipse cx="50" cy="34" rx="28" ry="6" fill="#0f172a" />
          <path d="M34 34 L38 17 L62 17 L66 34 Z" fill="#334155" />
          <circle cx="72" cy="65" r="10" fill="#fde047" fillOpacity="0.3" stroke="#fbbf24" strokeWidth="3.5" />
          <line x1="65" y1="72" x2="58" y2="79" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'mic_grab':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <circle cx="50" cy="50" r="38" fill="#f0abfc" fillOpacity="0.22" />
          <rect x="41" y="20" width="18" height="32" rx="9" fill="#e2e8f0" stroke="#ffffff" strokeWidth="2" />
          <line x1="41" y1="36" x2="59" y2="36" stroke="#94a3b8" strokeWidth="2.5" />
          <path d="M33 44 C33 58 67 58 67 44" fill="none" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
          <line x1="50" y1="56" x2="50" y2="78" stroke="#fde047" strokeWidth="4.5" />
          <rect x="36" y="77" width="28" height="6" rx="3" fill="#fbbf24" />
          <path d="M20 34 C15 40 15 50 20 56" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M80 34 C85 40 85 50 80 56" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'space_werewolf':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <rect x="26" y="34" width="10" height="34" rx="5" fill="#94a3b8" />
          <rect x="32" y="24" width="38" height="54" rx="18" fill="#f8fafc" />
          <rect x="40" y="33" width="28" height="17" rx="8" fill="#0ea5e9" stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="49" cy="39" rx="6" ry="3" fill="#e0f2fe" opacity="0.8" />
          <rect x="36" y="72" width="12" height="14" rx="5" fill="#cbd5e1" />
          <rect x="54" y="72" width="12" height="14" rx="5" fill="#cbd5e1" />
          <circle cx="20" cy="22" r="3" fill="#fde047" />
          <circle cx="82" cy="24" r="3.5" fill="#f43f5e" />
        </svg>
      );

    case 'ludo_dice':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <rect x="18" y="42" width="44" height="40" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="31" cy="54" r="4" fill="#ef4444" />
          <circle cx="49" cy="54" r="4" fill="#ef4444" />
          <circle cx="40" cy="63" r="4" fill="#ef4444" />
          <circle cx="31" cy="72" r="4" fill="#ef4444" />
          <circle cx="49" cy="72" r="4" fill="#ef4444" />
          <circle cx="68" cy="40" r="19" fill="#fb7185" stroke="#ffffff" strokeWidth="3" />
          <path d="M62 39 L74 33 L70 46 L67 42 Z" fill="#ffffff" />
        </svg>
      );

    case 'gobang':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <rect x="18" y="40" width="66" height="42" rx="9" fill="#fde68a" stroke="#b45309" strokeWidth="2.5" />
          <line x1="25" y1="54" x2="77" y2="54" stroke="#b45309" strokeWidth="1.5" />
          <line x1="25" y1="68" x2="77" y2="68" stroke="#b45309" strokeWidth="1.5" />
          <line x1="42" y1="45" x2="42" y2="78" stroke="#b45309" strokeWidth="1.5" />
          <line x1="60" y1="45" x2="60" y2="78" stroke="#b45309" strokeWidth="1.5" />
          <ellipse cx="44" cy="36" rx="18" ry="13" fill="#1e293b" />
          <ellipse cx="38" cy="31" rx="6" ry="3" fill="#64748b" opacity="0.6" />
          <ellipse cx="60" cy="60" rx="17" ry="12" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        </svg>
      );

    case 'tile_connect':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <rect x="44" y="20" width="38" height="38" rx="10" fill="#fed7aa" stroke="#ea580c" strokeWidth="2.5" />
          <circle cx="63" cy="39" r="11" fill="#d97706" />
          <circle cx="59" cy="37" r="2" fill="#0f172a" />
          <circle cx="67" cy="37" r="2" fill="#0f172a" />
          <rect x="20" y="42" width="42" height="42" rx="12" fill="#fef08a" stroke="#eab308" strokeWidth="3" />
          <circle cx="41" cy="63" r="13" fill="#facc15" />
          <circle cx="36" cy="60" r="2.3" fill="#0f172a" />
          <circle cx="46" cy="60" r="2.3" fill="#0f172a" />
          <polygon points="38,65 44,65 41,70" fill="#ea580c" />
        </svg>
      );

    case 'bomb_cats':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <path d="M52 28 Q58 14 70 16" fill="none" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
          <circle cx="73" cy="17" r="5" fill="#f97316" />
          <circle cx="73" cy="17" r="2.5" fill="#fef08a" />
          <polygon points="30,36 37,22 44,32" fill="#1e293b" />
          <polygon points="70,36 63,22 56,32" fill="#1e293b" />
          <circle cx="50" cy="56" r="26" fill="#0f172a" stroke="#334155" strokeWidth="2.5" />
          <rect x="33" y="49" width="34" height="17" rx="8" fill="#ffe4e6" />
          <circle cx="42" cy="57" r="3.2" fill="#ef4444" />
          <circle cx="58" cy="57" r="3.2" fill="#ef4444" />
          <polygon points="48,60 52,60 50,63" fill="#fb7185" />
        </svg>
      );

    case 'oh_my_card':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <rect x="22" y="26" width="30" height="46" rx="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="2.5" transform="rotate(-14 37 49)" />
          <rect x="36" y="22" width="30" height="46" rx="6" fill="#10b981" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="49" y="26" width="30" height="46" rx="6" fill="#0284c7" stroke="#ffffff" strokeWidth="2.5" transform="rotate(14 64 49)" />
          <text x="51" y="51" textAnchor="middle" fill="#ffffff" fontWeight="900" fontSize="16">+2</text>
        </svg>
      );

    case 'quiz_battle':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <path d="M32 24 H68 V46 C68 59 58 66 50 66 C42 66 32 59 32 46 Z" fill="#fde047" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="45" y="65" width="10" height="12" fill="#fbbf24" />
          <rect x="34" y="76" width="32" height="8" rx="4" fill="#ffffff" />
          <path d="M51 31 L43 45 H51 L48 57 L58 42 H50 Z" fill="#ea580c" />
        </svg>
      );

    case 'kbc_crorepati':
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <polygon
            points="50,10 84,30 84,70 50,90 16,70 16,30"
            fill="#1e1b4b"
            stroke="#fbbf24"
            strokeWidth="3.5"
          />
          <circle cx="50" cy="50" r="24" fill="none" stroke="#fde047" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M36 42 L43 32 L50 40 L57 32 L64 42 L61 52 H39 Z" fill="#fbbf24" stroke="#ffffff" strokeWidth="1.5" />
          <text x="50" y="71" textAnchor="middle" fill="#fde047" fontWeight="900" fontSize="11.5">
            COINS
          </text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 100 100" className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xl ${className}`}>
          <circle cx="50" cy="50" r="28" fill="#ffffff" fillOpacity="0.2" stroke="#ffffff" strokeWidth="3" />
          <polygon points="50,24 68,50 50,76 32,50" fill="#fde047" />
          <circle cx="50" cy="50" r="8" fill="#ef4444" />
        </svg>
      );
  }
};

export const RoomThemeBackdrop: React.FC<{ theme: RoomThemeId }> = ({ theme }) => {
  if (theme === 'neon_heart') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-fuchsia-700 via-purple-800 to-indigo-950">
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-pink-500/40 blur-3xl" />
        <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-fuchsia-950/80 to-transparent" />
        <svg viewBox="0 0 400 240" className="w-full h-full opacity-80">
          {/* Outer & Inner Concentric Neon Heart Rings */}
          <path
            d="M200 218 C112 154 38 98 72 40 C102 -2 170 14 200 58 C230 14 298 -2 328 40 C362 98 288 154 200 218 Z"
            fill="none"
            stroke="#f472b6"
            strokeWidth="3.5"
          />
          <path
            d="M200 194 C132 142 70 96 98 50 C122 14 174 26 200 66 C226 26 278 14 302 50 C330 96 268 142 200 194 Z"
            fill="none"
            stroke="#e879f9"
            strokeWidth="2.2"
          />
          <path
            d="M200 172 C152 132 106 96 124 62 C142 32 178 40 200 72 C222 40 258 32 276 62 C294 96 248 132 200 172 Z"
            fill="none"
            stroke="#f9a8d4"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          {/* Central Neon Star Stage */}
          <polygon
            points="200,72 214,104 248,108 222,130 230,164 200,146 170,164 178,130 152,108 186,104"
            fill="rgba(236,72,153,0.22)"
            stroke="#f9a8d4"
            strokeWidth="2.5"
          />
          <circle cx="200" cy="122" r="14" fill="#fce7f3" opacity="0.9" />
        </svg>
      </div>
    );
  }

  if (theme === 'royal_celebration') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-sky-400 via-blue-500 to-indigo-700">
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-white/40 to-transparent" />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-64 h-28 rounded-full bg-amber-200/40 blur-2xl" />
        {/* Cathedral Arch, Golden Crown Ring & Royal Stage Carpet */}
        <svg viewBox="0 0 400 240" className="w-full h-full opacity-55">
          <path d="M40 240 L40 58 Q200 -14 360 58 L360 240 Z" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          <path d="M72 240 L72 72 Q200 12 328 72 L328 240 Z" fill="none" stroke="#dbeafe" strokeWidth="1.5" />
          <polygon points="154,240 178,94 222,94 246,240" fill="rgba(255,255,255,0.24)" />
          <circle cx="200" cy="36" r="17" fill="none" stroke="#fef08a" strokeWidth="3" />
          <circle cx="200" cy="36" r="8" fill="#fef08a" opacity="0.65" />
        </svg>
      </div>
    );
  }

  if (theme === 'cinema_watch') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-blue-950 to-cyan-950">
        <div className="absolute top-3 right-10 w-24 h-24 rounded-full bg-sky-200/35 blur-md" />
        <div className="absolute top-5 right-12 w-14 h-14 rounded-full bg-amber-50/95 shadow-[0_0_40px_rgba(254,243,199,0.7)]" />
        {/* Night Ocean, Moon Reflection, Sailboat & Lighthouse Beam */}
        <svg viewBox="0 0 400 240" className="absolute bottom-0 inset-x-0 w-full h-40 opacity-65">
          <rect x="0" y="95" width="400" height="50" fill="rgba(14,165,233,0.28)" />
          <path d="M0,104 Q100,98 200,104 T400,104" fill="none" stroke="#bae6fd" strokeWidth="1.5" opacity="0.65" />
          <path d="M58 108 L128 108 L114 124 L72 124 Z" fill="#0f172a" stroke="#7dd3fc" strokeWidth="1.5" />
          <polygon points="92,106 92,58 124,100" fill="#bae6fd" opacity="0.88" />
          <rect x="330" y="62" width="12" height="48" fill="#1e293b" stroke="#7dd3fc" strokeWidth="1" />
          <circle cx="336" cy="58" r="6" fill="#fef08a" />
          <polygon points="336,58 245,38 245,76" fill="rgba(254,240,138,0.16)" />
        </svg>
      </div>
    );
  }

  if (theme === 'kbc_studio') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-[#04071b] via-[#0c1646] to-[#050819]">
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-72 h-24 rounded-full bg-amber-400/15 blur-2xl" />
        <svg viewBox="0 0 400 240" className="w-full h-full opacity-75">
          <ellipse cx="200" cy="200" rx="165" ry="42" fill="none" stroke="#fbbf24" strokeWidth="2.4" opacity="0.6" />
          <ellipse cx="200" cy="200" rx="115" ry="28" fill="none" stroke="#38bdf8" strokeWidth="1.8" opacity="0.55" />
          <ellipse cx="200" cy="200" rx="68" ry="16" fill="rgba(251,191,36,0.12)" stroke="#fde047" strokeWidth="1.5" />
          <polygon points="200,14 105,210 295,210" fill="rgba(99,102,241,0.14)" />
          <polygon points="200,14 148,210 252,210" fill="rgba(251,191,36,0.08)" />
        </svg>
      </div>
    );
  }

  // starry_castle default
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950">
      <div className="absolute top-3 right-7 w-20 h-20 rounded-full bg-amber-200/25 blur-md" />
      <div className="absolute top-4 right-8 w-14 h-14 rounded-full bg-amber-100/95 shadow-[0_0_45px_rgba(253,230,138,0.75)]" />
      <div className="absolute top-8 left-10 w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
      <div className="absolute top-16 left-28 w-1 h-1 rounded-full bg-amber-200 animate-pulse" />
      <div className="absolute top-7 left-1/2 w-1.5 h-1.5 rounded-full bg-sky-200 animate-pulse" />
      <div className="absolute top-20 right-24 w-1.5 h-1.5 rounded-full bg-pink-200 animate-pulse" />
      <svg viewBox="0 0 400 170" className="absolute bottom-0 inset-x-0 w-full h-40 opacity-65">
        <defs>
          <radialGradient id="roomCastleGlow" cx="50%" cy="90%" r="45%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#f472b6" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#312e81" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="200" cy="155" rx="140" ry="50" fill="url(#roomCastleGlow)" />
        <polygon points="132,170 132,74 150,42 168,74 168,170" fill="#4f46e5" />
        <polygon points="175,170 175,38 200,8 225,38 225,170" fill="#6366f1" />
        <polygon points="232,170 232,74 250,42 268,74 268,170" fill="#4f46e5" />
        <rect x="120" y="110" width="160" height="60" fill="#312e81" />
        <ellipse cx="200" cy="148" rx="18" ry="22" fill="#fbbf24" opacity="0.58" />
      </svg>
    </div>
  );
};

export const GiftRocketOverlay: React.FC<{
  activeGift: { sender: string; icon: string; label: string } | null;
}> = ({ activeGift }) => {
  if (!activeGift) return null;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center">
      <div className="animate-bounce flex flex-col items-center gap-3 p-6 rounded-3xl bg-slate-950/90 border-2 border-amber-400 shadow-[0_0_70px_rgba(251,191,36,0.65)] backdrop-blur-md">
        <div className="relative">
          <svg viewBox="0 0 120 140" className="w-28 h-32 drop-shadow-[0_0_25px_rgba(236,72,153,0.75)]">
            <path d="M60 8 C84 36 86 78 78 96 H42 C34 78 36 36 60 8 Z" fill="#f472b6" stroke="#ffffff" strokeWidth="2.5" />
            <circle cx="60" cy="52" r="14" fill="#e0f2fe" stroke="#6366f1" strokeWidth="2.5" />
            <text x="60" y="58" textAnchor="middle" fontSize="18">{activeGift.icon}</text>
            <polygon points="42,74 22,96 42,96" fill="#a855f7" />
            <polygon points="78,74 98,96 78,96" fill="#a855f7" />
            <polygon points="48,96 72,96 60,128" fill="#fbbf24" />
            <polygon points="53,96 67,96 60,118" fill="#f97316" />
          </svg>
        </div>
        <div className="text-center">
          <div className="text-lg font-black text-amber-300 play-keep-white">
            {activeGift.icon} {activeGift.label}
          </div>
          <div className="text-xs font-bold text-white/90 play-keep-white">
            Sent by {activeGift.sender}! ✨
          </div>
        </div>
      </div>
    </div>
  );
};

export const GameArenaBackdrop: React.FC<{ gameId: PartyGameId }> = ({ gameId }) => {
  switch (gameId) {
    case 'draw_guess':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950"
        >
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'radial-gradient(rgba(167,243,208,0.45) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />
          <div className="absolute -top-16 -right-12 w-56 h-56 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="absolute -bottom-16 -left-12 w-56 h-56 rounded-full bg-teal-400/15 blur-3xl" />
        </div>
      );

    case 'whos_spy':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-sky-950 to-indigo-950"
        >
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'linear-gradient(rgba(125,211,252,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(125,211,252,0.28) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-40 rounded-full bg-sky-400/15 blur-3xl" />
        </div>
      );

    case 'space_werewolf':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950"
        >
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px), radial-gradient(rgba(165,180,252,0.5) 1px, transparent 1px)',
              backgroundSize: '36px 36px, 22px 22px',
              backgroundPosition: '0 0, 11px 14px',
            }}
          />
          <div className="absolute -top-12 right-8 w-44 h-44 rounded-full bg-indigo-500/20 blur-3xl" />
        </div>
      );

    case 'mic_grab':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-fuchsia-950 via-purple-950 to-slate-950"
        >
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-52 rounded-full bg-pink-500/20 blur-3xl" />
          <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-purple-500/15 to-transparent" />
        </div>
      );

    case 'gobang':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-stone-900 via-amber-950/90 to-stone-950"
        >
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage: 'repeating-linear-gradient(90deg, rgba(251,191,36,0.22) 0 1px, transparent 1px 28px)',
            }}
          />
          <div className="absolute top-6 right-8 w-48 h-48 rounded-full bg-amber-500/10 blur-3xl" />
        </div>
      );

    case 'ludo_dice':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-950"
        >
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'linear-gradient(45deg, rgba(56,189,248,0.25) 25%, transparent 25%, transparent 75%, rgba(56,189,248,0.25) 75%)',
              backgroundSize: '32px 32px',
            }}
          />
          <div className="absolute -bottom-10 right-6 w-52 h-52 rounded-full bg-cyan-400/15 blur-3xl" />
        </div>
      );

    case 'bomb_cats':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-rose-950/85 to-slate-900"
        >
          <div className="absolute -top-12 right-6 w-56 h-56 rounded-full bg-orange-500/15 blur-3xl" />
          <div className="absolute -bottom-12 left-6 w-52 h-52 rounded-full bg-rose-500/15 blur-3xl" />
        </div>
      );

    case 'oh_my_card':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950"
        >
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(94,234,212,0.45) 1px, transparent 0)',
              backgroundSize: '22px 22px',
            }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-teal-400/10 blur-3xl" />
        </div>
      );

    case 'tic_tac_toe':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950"
        >
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'linear-gradient(rgba(16,185,129,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.3) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
        </div>
      );

    case 'quiz_battle':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-amber-950/60"
        >
          <div className="absolute -top-14 left-1/2 -translate-x-1/2 w-72 h-44 rounded-full bg-amber-400/15 blur-3xl" />
        </div>
      );

    case 'color_arena':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-zinc-900 to-emerald-950"
        >
          <div className="absolute -top-12 -left-10 w-48 h-48 rounded-full bg-rose-500/12 blur-3xl" />
          <div className="absolute -bottom-12 -right-10 w-48 h-48 rounded-full bg-emerald-500/15 blur-3xl" />
        </div>
      );

    case 'tile_connect':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-violet-950 to-slate-950"
        >
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage: 'radial-gradient(rgba(196,181,253,0.45) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />
          <div className="absolute -top-12 right-6 w-52 h-52 rounded-full bg-violet-400/15 blur-3xl" />
        </div>
      );

    case 'kbc_crorepati':
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-[#06091f] via-[#0c1544] to-[#040717]"
        >
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-60 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute bottom-0 right-10 w-60 h-44 rounded-full bg-amber-400/12 blur-3xl" />
        </div>
      );

    case 'reflex_math':
    default:
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-sky-950 to-indigo-950"
        >
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'linear-gradient(rgba(56,189,248,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.28) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute -bottom-12 left-8 w-56 h-48 rounded-full bg-sky-400/15 blur-3xl" />
        </div>
      );
  }
};

