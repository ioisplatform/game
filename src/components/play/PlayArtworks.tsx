import React, { useId, useState } from 'react';
import { AvatarPreset, PartyGameId, RoomThemeId } from '../../types/playHub';
import gameKbc3dImg from '../../assets/images/game_kbc_coins_winner_3d_1797586885681.jpg';
import gameWhosSpy3dImg from '../../assets/images/game_whos_spy_3d_1797586887708.jpg';
import gameSpaceWerewolf3dImg from '../../assets/images/game_space_werewolf_3d_1797586886904.jpg';
import gameLudoRoyal3dImg from '../../assets/images/game_ludo_royal_3d_1797673918467.jpg';
import gameVoiceMic3dImg from '../../assets/images/game_voice_mic_3d_1797586888218.jpg';
import gameBombCats3dImg from '../../assets/images/game_bomb_cats_3d_1797673917869.jpg';
import gameHideSeek3dImg from '../../assets/images/game_hide_seek_3d_1797673917225.jpg';
import gameOhMyCard3dImg from '../../assets/images/game_oh_my_card_3d_1797673919980.jpg';
import gameDrawGuess3dImg from '../../assets/images/game_draw_guess_3d_1797673919151.jpg';
import gameBingoTiles3dImg from '../../assets/images/game_bingo_tiles_3d_1797673919362.jpg';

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
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border-2 border-white/80 shadow-md ${className}`}
      />
    );
  }

  const p = preset || DEFAULT_AVATAR;
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`rounded-full shrink-0 shadow-md iois-svg-live-float ${className}`}
      aria-label={name}
    >
      <defs>
        <radialGradient id={`bg_${uid}`} cx="34%" cy="24%" r="82%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor={p.bg || '#bae6fd'} stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`shirt_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.shirtColor || '#0284c7'} />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.88" />
        </linearGradient>
        <radialGradient id={`skin_${uid}`} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#fff1e6" />
          <stop offset="65%" stopColor="#ffe1c9" />
          <stop offset="100%" stopColor="#f3be9b" />
        </radialGradient>
      </defs>

      <circle cx="50" cy="50" r="49" fill={`url(#bg_${uid})`} />

      {/* 3D Shaded Shoulders / Outfit */}
      <path d="M20 98 C22 75 34 71 50 71 C66 71 78 75 80 98 Z" fill={`url(#shirt_${uid})`} />
      <path d="M40 71 L50 84 L60 71 Z" fill="#ffffff" opacity="0.94" />

      {/* Neck */}
      <rect x="43" y="61" width="14" height="14" rx="5" fill="#f6c4a0" />

      {/* Ears */}
      <circle cx="29" cy="48" r="5.5" fill="#f5bd96" />
      <circle cx="71" cy="48" r="5.5" fill="#f5bd96" />

      {/* 3D Face */}
      <ellipse cx="50" cy="47" rx="20" ry="22" fill={`url(#skin_${uid})`} />
      {/* Blush */}
      <ellipse cx="38" cy="53" rx="4" ry="2.2" fill="#fb7185" opacity="0.38" />
      <ellipse cx="62" cy="53" rx="4" ry="2.2" fill="#fb7185" opacity="0.38" />

      {/* Live Blinking Eyes */}
      <g className="iois-svg-live-eye-blink">
        <circle cx="42" cy="46" r="3.1" fill="#0f172a" />
        <circle cx="43" cy="44.8" r="1.1" fill="#ffffff" />
      </g>
      <g className="iois-svg-live-eye-blink">
        <circle cx="58" cy="46" r="3.1" fill="#0f172a" />
        <circle cx="59" cy="44.8" r="1.1" fill="#ffffff" />
      </g>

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

      {/* Hair Specular Highlight */}
      <path d="M38 25 Q50 20 62 25" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="2.2" strokeLinecap="round" fill="none" />

      {/* Accessories */}
      {p.accessory === 'glasses' && (
        <g stroke="#1e293b" strokeWidth="2.4" fill="rgba(56,189,248,0.24)">
          <rect x="34" y="41" width="13" height="9" rx="3" />
          <rect x="53" y="41" width="13" height="9" rx="3" />
          <line x1="47" y1="45" x2="53" y2="45" />
        </g>
      )}
      {p.accessory === 'crown' && (
        <path d="M36 24 L40 12 L50 19 L60 12 L64 24 Z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.5" />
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

const GAME_3D_IMAGE_MAP: Partial<Record<PartyGameId | 'party_club' | 'hide_seek', { src: string; alt: string; rim: string; imgClass?: string }>> = {
  kbc_crorepati: {
    src: gameKbc3dImg,
    alt: 'कौन बनेगा IOIS COINS WINNER 3D Studio',
    rim: 'from-amber-200 via-amber-500 to-amber-900',
  },
  whos_spy: {
    src: gameWhosSpy3dImg,
    alt: "Who's the Spy 3D Detective Mascot",
    rim: 'from-sky-200 via-sky-500 to-indigo-900',
  },
  space_werewolf: {
    src: gameSpaceWerewolf3dImg,
    alt: 'Space Werewolf 3D Cosmic Crewmate',
    rim: 'from-indigo-200 via-violet-500 to-slate-900',
  },
  ludo_dice: {
    src: gameLudoRoyal3dImg,
    alt: 'Royal Ludo 3D Ivory Gold Dice and Jewel Pawns',
    rim: 'from-amber-100 via-rose-400 to-purple-900',
    imgClass: 'scale-[1.15]',
  },
  bomb_cats: {
    src: gameBombCats3dImg,
    alt: "Trickster's Cafe 3D Bomb Cat Icon",
    rim: 'from-rose-200 via-amber-400 to-red-950',
    imgClass: 'scale-[1.15]',
  },
  hide_seek: {
    src: gameHideSeek3dImg,
    alt: 'Hide And Seek 3D Vault Door Character',
    rim: 'from-cyan-100 via-sky-400 to-slate-900',
    imgClass: 'scale-[1.18]',
  },
  oh_my_card: {
    src: gameOhMyCard3dImg,
    alt: 'Oh My Card 3D Metallic Foil Playing Cards',
    rim: 'from-emerald-100 via-amber-300 to-blue-900',
    imgClass: 'scale-[1.06]',
  },
  draw_guess: {
    src: gameDrawGuess3dImg,
    alt: 'Guess My Drawing 3D Golden Pencil and Neon Ribbon',
    rim: 'from-amber-100 via-fuchsia-400 to-indigo-900',
    imgClass: 'scale-[1.06]',
  },
  tile_connect: {
    src: gameBingoTiles3dImg,
    alt: 'Bingo 3D Gold Matching Tiles',
    rim: 'from-yellow-100 via-amber-400 to-orange-900',
    imgClass: 'scale-[1.06]',
  },
  party_club: {
    src: gameVoiceMic3dImg,
    alt: 'IOIS Voice Party Club 3D Condenser Mic',
    rim: 'from-cyan-200 via-violet-500 to-fuchsia-900',
  },
  mic_grab: {
    src: gameVoiceMic3dImg,
    alt: 'Mic Grab 3D Stage Microphone',
    rim: 'from-pink-200 via-fuchsia-500 to-purple-900',
  },
};

const SVG_RIM_MAP: Partial<Record<PartyGameId | 'party_club' | 'hide_seek', { rim: string; bg: string; glow: string; innerRing: string }>> = {
  hide_seek: {
    rim: 'from-slate-100 via-sky-300/90 to-slate-700',
    bg: 'radial-gradient(circle at 32% 22%, #334155 0%, #0f172a 58%, #020617 100%)',
    glow: 'shadow-[0_14px_28px_rgba(2,6,23,0.68),0_0_16px_rgba(56,189,248,0.22),inset_0_1px_1px_rgba(255,255,255,0.65)]',
    innerRing: 'ring-1 ring-white/25',
  },
  draw_guess: {
    rim: 'from-amber-100 via-orange-400 to-fuchsia-800',
    bg: 'radial-gradient(circle at 30% 20%, #4c1d95 0%, #2e1065 54%, #09061a 100%)',
    glow: 'shadow-[0_14px_28px_rgba(2,6,23,0.68),0_0_16px_rgba(251,146,60,0.28),inset_0_1px_1px_rgba(255,255,255,0.7)]',
    innerRing: 'ring-1 ring-amber-200/35',
  },
  gobang: {
    rim: 'from-amber-200 via-amber-500 to-stone-900',
    bg: 'radial-gradient(circle at 35% 24%, #78350f 0%, #292524 62%, #0c0a09 100%)',
    glow: 'shadow-[0_12px_26px_rgba(2,6,23,0.65),inset_0_1px_1px_rgba(255,255,255,0.55)]',
    innerRing: 'ring-1 ring-amber-300/25',
  },
  tile_connect: {
    rim: 'from-yellow-100 via-amber-400 to-orange-800',
    bg: 'radial-gradient(circle at 32% 22%, #92400e 0%, #431407 58%, #0f0704 100%)',
    glow: 'shadow-[0_14px_28px_rgba(2,6,23,0.68),0_0_16px_rgba(250,204,21,0.3),inset_0_1px_1px_rgba(255,255,255,0.7)]',
    innerRing: 'ring-1 ring-yellow-200/35',
  },
  bomb_cats: {
    rim: 'from-rose-100 via-rose-500 to-amber-900',
    bg: 'radial-gradient(circle at 72% 18%, #7f1d1d 0%, #3b0a18 46%, #090308 100%)',
    glow: 'shadow-[0_14px_28px_rgba(2,6,23,0.72),0_0_18px_rgba(244,63,94,0.34),inset_0_1px_1px_rgba(255,255,255,0.65)]',
    innerRing: 'ring-1 ring-rose-300/35',
  },
  oh_my_card: {
    rim: 'from-emerald-100 via-teal-400 to-blue-900',
    bg: 'radial-gradient(circle at 50% 24%, #065f46 0%, #0f2942 58%, #020814 100%)',
    glow: 'shadow-[0_14px_28px_rgba(2,6,23,0.68),0_0_18px_rgba(52,211,153,0.3),inset_0_1px_1px_rgba(255,255,255,0.7)]',
    innerRing: 'ring-1 ring-emerald-200/35',
  },
  quiz_battle: {
    rim: 'from-amber-200 via-yellow-500 to-orange-900',
    bg: 'radial-gradient(circle at 35% 24%, #3730a3 0%, #1e1b4b 58%, #050516 100%)',
    glow: 'shadow-[0_12px_26px_rgba(2,6,23,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]',
    innerRing: 'ring-1 ring-amber-200/30',
  },
  color_arena: {
    rim: 'from-pink-200 via-fuchsia-500 to-indigo-900',
    bg: 'radial-gradient(circle at 35% 24%, #701a75 0%, #1e1b4b 60%, #050312 100%)',
    glow: 'shadow-[0_12px_26px_rgba(2,6,23,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]',
    innerRing: 'ring-1 ring-pink-200/30',
  },
  tic_tac_toe: {
    rim: 'from-emerald-200 via-cyan-500 to-slate-900',
    bg: 'radial-gradient(circle at 35% 24%, #0f766e 0%, #0f172a 62%, #020617 100%)',
    glow: 'shadow-[0_12px_26px_rgba(2,6,23,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]',
    innerRing: 'ring-1 ring-cyan-200/30',
  },
  reflex_math: {
    rim: 'from-sky-200 via-blue-500 to-indigo-950',
    bg: 'radial-gradient(circle at 35% 24%, #0369a1 0%, #0f172a 62%, #020617 100%)',
    glow: 'shadow-[0_12px_26px_rgba(2,6,23,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]',
    innerRing: 'ring-1 ring-sky-200/30',
  },
};

export const GameCardArtwork: React.FC<{ gameId: PartyGameId | 'party_club' | 'hide_seek'; className?: string }> = ({
  gameId,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);

  const real3d = GAME_3D_IMAGE_MAP[gameId];
  if (real3d && !imgFailed) {
    return (
      <div
        className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-[2.5px] bg-gradient-to-br ${real3d.rim} shadow-[0_14px_28px_rgba(2,6,23,0.72),inset_0_1px_1px_rgba(255,255,255,0.8)] border-b-2 border-black/45 transition-transform duration-300 ${className}`}
      >
        <div className="relative w-full h-full rounded-[13.5px] overflow-hidden bg-slate-950 ring-1 ring-white/30">
          <img
            src={real3d.src}
            alt={real3d.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover contrast-[1.06] saturate-[1.08] ${real3d.imgClass || ''}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_14%,rgba(255,255,255,0.34)_0%,transparent_44%),linear-gradient(180deg,rgba(255,255,255,0.16)_0%,transparent_36%,rgba(2,6,23,0.4)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1 top-0.5 h-[1px] bg-gradient-to-r from-transparent via-white/75 to-transparent"
          />
        </div>
      </div>
    );
  }

  const svgTheme = SVG_RIM_MAP[gameId] || {
    rim: 'from-amber-200 via-indigo-400 to-slate-900',
    bg: 'radial-gradient(circle at 35% 24%, #312e81 0%, #0f172a 64%, #020617 100%)',
    glow: 'shadow-[0_12px_26px_rgba(2,6,23,0.62),inset_0_1px_1px_rgba(255,255,255,0.55)]',
    innerRing: 'ring-1 ring-white/25',
  };

  return (
    <div
      className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-[2.5px] bg-gradient-to-br ${svgTheme.rim} ${svgTheme.glow} border-b-2 border-black/45 transition-transform duration-300 ${className}`}
    >
      <div
        className={`relative w-full h-full rounded-[13.5px] overflow-hidden p-1 flex items-center justify-center ${svgTheme.innerRing}`}
        style={{ background: svgTheme.bg }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_92%,rgba(255,255,255,0.14)_0%,transparent_54%),linear-gradient(145deg,rgba(255,255,255,0.16)_0%,transparent_38%,rgba(0,0,0,0.34)_100%)]"
        />
        <div className="relative z-10 w-full h-full flex items-center justify-center iois-svg-live-float">
          {renderGameSvgIcon(gameId, uid)}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/28 via-transparent to-white/22"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-0.5 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent"
        />
      </div>
    </div>
  );
};

function renderGameSvgIcon(gameId: PartyGameId | 'party_club' | 'hide_seek', uid: string): React.ReactNode {
  switch (gameId) {
    case 'hide_seek':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(2,6,23,0.75)]" fill="none">
          <defs>
            <radialGradient id={`hsAura_${uid}`} cx="58%" cy="44%" r="54%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#0284c7" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`hsDoor_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="38%" stopColor="#e2e8f0" />
              <stop offset="76%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id={`hsDoorSide_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <radialGradient id={`hsFace_${uid}`} cx="34%" cy="26%" r="76%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="56%" stopColor="#e2e8f0" />
              <stop offset="86%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#64748b" />
            </radialGradient>
            <linearGradient id={`hsHood_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="45%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <linearGradient id={`hsHands_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffedd5" />
              <stop offset="60%" stopColor="#fdba74" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
          </defs>
          <circle cx="56" cy="48" r="44" fill={`url(#hsAura_${uid})`} />
          <ellipse cx="52" cy="89" rx="37" ry="5.5" fill="#020617" fillOpacity="0.62" />
          {/* 3D Extruded Door Side Thickness */}
          <rect x="37" y="18" width="49" height="69" rx="11" fill={`url(#hsDoorSide_${uid})`} />
          {/* Primary Beveled 3D Door */}
          <rect x="32" y="14" width="49" height="69" rx="11" fill={`url(#hsDoor_${uid})`} stroke="#1e293b" strokeWidth="2.2" />
          <rect x="37" y="19" width="39" height="59" rx="7.5" fill="#0f172a" fillOpacity="0.1" stroke="#ffffff" strokeOpacity="0.82" strokeWidth="1.4" />
          <circle cx="72" cy="52" r="3" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
          <circle cx="71.2" cy="51.2" r="1" fill="#fef9c3" />
          {/* Stealth Seeker Hooded Figure */}
          <path d="M13 48 C13 26 28 18 37 28 L37 78 L18 78 C14 78 13 70 13 48 Z" fill={`url(#hsHood_${uid})`} stroke="#020617" strokeWidth="1.8" />
          <path d="M18 31 C22 23 29 21 34 26" stroke="#94a3b8" strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="27.5" cy="37" rx="4.2" ry="3.4" fill="#020617" stroke="#38bdf8" strokeWidth="1" />
          <circle cx="28" cy="37" r="2.2" fill="#38bdf8" />
          <circle cx="27.3" cy="36.2" r="0.95" fill="#ffffff" />
          {/* 3D Porcelain Peeking Character */}
          <circle cx="57" cy="47" r="18.5" fill={`url(#hsFace_${uid})`} stroke="#334155" strokeWidth="2.1" />
          <ellipse cx="50" cy="36" rx="8.5" ry="3.6" transform="rotate(-20 50 36)" fill="#ffffff" fillOpacity="0.86" />
          {/* Rosy Blush */}
          <ellipse cx="47.5" cy="51" rx="3.3" ry="1.8" fill="#fb7185" fillOpacity="0.48" />
          <ellipse cx="66.5" cy="51" rx="3.3" ry="1.8" fill="#fb7185" fillOpacity="0.48" />
          {/* Glossy Eyes */}
          <circle cx="51.5" cy="44" r="3" fill="#0f172a" />
          <circle cx="62.5" cy="44" r="3" fill="#0f172a" />
          <circle cx="50.5" cy="42.8" r="1.2" fill="#ffffff" />
          <circle cx="61.5" cy="42.8" r="1.2" fill="#ffffff" />
          <circle cx="52.6" cy="45.2" r="0.55" fill="#bae6fd" />
          <circle cx="63.6" cy="45.2" r="0.55" fill="#bae6fd" />
          {/* Surprised Cute Mouth */}
          <ellipse cx="57" cy="54.2" rx="4.4" ry="5.5" fill="#e11d48" stroke="#881337" strokeWidth="1.2" />
          <ellipse cx="57" cy="56.2" rx="2.6" ry="2" fill="#fda4af" />
          {/* Sculpted 3D Hands Gripping Sill */}
          <rect x="42" y="63" width="30" height="14.5" rx="7.2" fill={`url(#hsHands_${uid})`} stroke="#9a3412" strokeWidth="1.8" />
          <ellipse cx="51" cy="66.5" rx="5.5" ry="1.9" fill="#ffffff" fillOpacity="0.55" />
          <line x1="57" y1="65" x2="57" y2="75" stroke="#c2410c" strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
          {/* Floating Specular Spark */}
          <path d="M84 19 L85.5 23 L89.5 24.5 L85.5 26 L84 30 L82.5 26 L78.5 24.5 L82.5 23 Z" fill="#fef08a" />
        </svg>
      );

    case 'party_club':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_14px_rgba(49,46,129,0.6)]" fill="none">
          <defs>
            <radialGradient id={`pcSuit_${uid}`} cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="62%" stopColor="#e0e7ff" />
              <stop offset="100%" stopColor="#818cf8" />
            </radialGradient>
            <linearGradient id={`pcVisor_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#090d26" />
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="91" rx="28" ry="4.5" fill="#020617" fillOpacity="0.35" />
          {/* Antenna */}
          <line x1="50" y1="10" x2="50" y2="18" stroke="#c7d2fe" strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="9" r="4" fill="#fde047" stroke="#b45309" strokeWidth="1.2" />
          {/* 3D Bot Head */}
          <circle cx="50" cy="40" r="24" fill={`url(#pcSuit_${uid})`} stroke="#4338ca" strokeWidth="2" />
          <ellipse cx="42" cy="25" rx="10" ry="4.5" transform="rotate(-15 42 25)" fill="#ffffff" fillOpacity="0.8" />
          <rect x="33" y="30" width="34" height="18" rx="9" fill={`url(#pcVisor_${uid})`} stroke="#6366f1" strokeWidth="1.6" />
          <circle cx="42.5" cy="39" r="3.4" fill="#38bdf8" />
          <circle cx="57.5" cy="39" r="3.4" fill="#38bdf8" />
          <circle cx="41.5" cy="37.8" r="1.1" fill="#ffffff" />
          <circle cx="56.5" cy="37.8" r="1.1" fill="#ffffff" />
          <path d="M45 44.5 Q50 47.5 55 44.5" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" />
          {/* 3D Torso & Hands */}
          <rect x="33" y="63" width="34" height="25" rx="11" fill={`url(#pcSuit_${uid})`} stroke="#4338ca" strokeWidth="2" />
          <rect x="41" y="69" width="18" height="9" rx="3.5" fill="#4f46e5" stroke="#a5b4fc" strokeWidth="1.2" />
          <circle cx="23" cy="56" r="6.5" fill={`url(#pcSuit_${uid})`} stroke="#4338ca" strokeWidth="1.6" />
          <circle cx="77" cy="58" r="6.5" fill={`url(#pcSuit_${uid})`} stroke="#4338ca" strokeWidth="1.6" />
          <path d="M22 19 L23.5 23 L27.5 24.5 L23.5 26 L22 30 L20.5 26 L16.5 24.5 L20.5 23 Z" fill="#fde047" />
          <circle cx="79" cy="26" r="2.8" fill="#f472b6" />
        </svg>
      );

    case 'draw_guess':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(2,6,23,0.72)]" fill="none">
          <defs>
            <radialGradient id={`dgAura_${uid}`} cx="52%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#a855f7" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#09061a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`dgPad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="48%" stopColor="#fffbeb" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
            <linearGradient id={`dgStroke_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ec4899" />
              <stop offset="50%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
            <linearGradient id={`dgPen_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="32%" stopColor="#facc15" />
              <stop offset="68%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id={`dgEraser_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="55%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
            <linearGradient id={`dgFerrule_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="48%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="48" r="44" fill={`url(#dgAura_${uid})`} />
          <ellipse cx="50" cy="91" rx="37" ry="4.8" fill="#020617" fillOpacity="0.58" />
          {/* 3D Extruded Drawing Pad Base */}
          <rect x="13" y="65" width="74" height="24" rx="9" fill="#92400e" />
          <rect x="13" y="61" width="74" height="24" rx="9" fill={`url(#dgPad_${uid})`} stroke="#f59e0b" strokeWidth="2.2" />
          <rect x="17" y="64" width="66" height="17" rx="6" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.2" />
          {/* Soft Cast Pencil Shadow on Pad */}
          <ellipse cx="44" cy="74" rx="14" ry="3.2" fill="#78350f" fillOpacity="0.24" />
          {/* Vibrant 3D Painted Swoosh */}
          <path d="M22 76 Q35 65 49 74.5 T78 69.5" stroke={`url(#dgStroke_${uid})`} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M24 74.5 Q35 65.5 48 73" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="23" cy="68" r="2.2" fill="#ec4899" />
          <circle cx="77" cy="64" r="1.8" fill="#06b6d4" />
          {/* Heroic 3D Faceted Pencil */}
          <g transform="rotate(31 54 43)">
            <rect x="42.5" y="11" width="23" height="49" rx="5" fill={`url(#dgPen_${uid})`} stroke="#78350f" strokeWidth="1.6" />
            {/* Hexagonal Facet Lines */}
            <line x1="49.5" y1="24" x2="49.5" y2="59" stroke="#fef9c3" strokeOpacity="0.8" strokeWidth="2" />
            <line x1="58.5" y1="24" x2="58.5" y2="59" stroke="#b45309" strokeOpacity="0.45" strokeWidth="1.8" />
            {/* Glossy Coral Eraser */}
            <rect x="42.5" y="11" width="23" height="11" rx="4.5" fill={`url(#dgEraser_${uid})`} stroke="#881337" strokeWidth="1.4" />
            <ellipse cx="49" cy="14.5" rx="4.5" ry="1.8" fill="#ffffff" fillOpacity="0.55" />
            {/* Brushed Metallic Ferrule */}
            <rect x="42" y="21" width="24" height="5.5" rx="1.2" fill={`url(#dgFerrule_${uid})`} stroke="#475569" strokeWidth="1.1" />
            <line x1="44" y1="23.8" x2="64" y2="23.8" stroke="#475569" strokeOpacity="0.45" strokeWidth="0.9" />
            {/* Sculpted Wood Cone & Graphite Tip */}
            <polygon points="42.5,59.5 65.5,59.5 54,77.5" fill="#fef3c7" stroke="#92400e" strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points="49.5,70 58.5,70 54,77.5" fill="#0f172a" />
            <line x1="46" y1="60.5" x2="52" y2="70" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
          </g>
          {/* Floating Sparkle Stars */}
          <path d="M24 22 L25.8 26.5 L30.3 28.3 L25.8 30.1 L24 34.6 L22.2 30.1 L17.7 28.3 L22.2 26.5 Z" fill="#fef08a" />
          <path d="M81 29 L82.2 32 L85.2 33.2 L82.2 34.4 L81 37.4 L79.8 34.4 L76.8 33.2 L79.8 32 Z" fill="#67e8f9" />
        </svg>
      );

    case 'whos_spy':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(2,6,23,0.65)]" fill="none">
          <defs>
            <linearGradient id={`spyCoat_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <radialGradient id={`spyFace_${uid}`} cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#38bdf8" />
            </radialGradient>
            <radialGradient id={`spyGlass_${uid}`} cx="32%" cy="28%" r="75%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#fde047" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.25" />
            </radialGradient>
            <linearGradient id={`spyGold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="90" rx="32" ry="4.5" fill="#020617" fillOpacity="0.38" />
          {/* Detective Collar & Coat */}
          <path d="M22 89 C22 65 78 65 78 89 Z" fill={`url(#spyCoat_${uid})`} stroke="#0f172a" strokeWidth="2" />
          <polygon points="41,69 50,82 59,69" fill="#f8fafc" />
          {/* 3D Head */}
          <circle cx="50" cy="49" r="20.5" fill={`url(#spyFace_${uid})`} stroke="#0c4a6e" strokeWidth="2" />
          {/* Spy Sunglasses Visor */}
          <rect x="32" y="40" width="36" height="14" rx="7" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
          <circle cx="42.5" cy="47" r="3.1" fill="#ffffff" />
          <circle cx="57.5" cy="47" r="3.1" fill="#ffffff" />
          <circle cx="43.2" cy="46.2" r="1.1" fill="#38bdf8" />
          <circle cx="58.2" cy="46.2" r="1.1" fill="#38bdf8" />
          {/* 3D Fedora Hat */}
          <ellipse cx="50" cy="34" rx="29" ry="6.5" fill="#020617" stroke="#334155" strokeWidth="1.4" />
          <path d="M33 34 L38 15 L62 15 L67 34 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="35" y="29" width="30" height="4" rx="1.5" fill={`url(#spyGold_${uid})`} />
          {/* 3D Magnifying Glass */}
          <line x1="65" y1="73" x2="55" y2="83" stroke={`url(#spyGold_${uid})`} strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="73" cy="65" r="12" fill={`url(#spyGlass_${uid})`} stroke={`url(#spyGold_${uid})`} strokeWidth="3.8" />
          <ellipse cx="69.5" cy="61" rx="4" ry="2" transform="rotate(-25 69.5 61)" fill="#ffffff" fillOpacity="0.85" />
        </svg>
      );

    case 'mic_grab':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(168,85,247,0.6)]" fill="none">
          <defs>
            <radialGradient id={`mcHalo_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f472b6" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`mcHead_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="48%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id={`mcGold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill={`url(#mcHalo_${uid})`} />
          <rect x="40" y="18" width="20" height="35" rx="10" fill={`url(#mcHead_${uid})`} stroke="#ffffff" strokeWidth="1.8" />
          <line x1="40" y1="30" x2="60" y2="30" stroke="#64748b" strokeWidth="1.8" />
          <line x1="40" y1="36" x2="60" y2="36" stroke="#475569" strokeWidth="2.4" />
          <line x1="40" y1="42" x2="60" y2="42" stroke="#64748b" strokeWidth="1.8" />
          <path d="M31 44 C31 60 69 60 69 44" stroke={`url(#mcGold_${uid})`} strokeWidth="4.2" strokeLinecap="round" />
          <line x1="50" y1="57" x2="50" y2="79" stroke={`url(#mcGold_${uid})`} strokeWidth="4.8" />
          <rect x="34" y="77" width="32" height="7" rx="3.5" fill={`url(#mcGold_${uid})`} stroke="#78350f" strokeWidth="1.2" />
          <path d="M21 32 C15 40 15 50 21 58" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M79 32 C85 40 85 50 79 58" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M78 18 L79.5 22 L83.5 23.5 L79.5 25 L78 29 L76.5 25 L72.5 23.5 L76.5 22 Z" fill="#fef08a" />
        </svg>
      );

    case 'space_werewolf':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(30,27,75,0.65)]" fill="none">
          <defs>
            <radialGradient id={`swSuit_${uid}`} cx="35%" cy="25%" r="78%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#64748b" />
            </radialGradient>
            <linearGradient id={`swVisor_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="50%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>
          <ellipse cx="52" cy="89" rx="28" ry="4.5" fill="#020617" fillOpacity="0.4" />
          <rect x="24" y="34" width="12" height="36" rx="6" fill="#64748b" stroke="#1e293b" strokeWidth="1.8" />
          <rect x="32" y="22" width="40" height="56" rx="19" fill={`url(#swSuit_${uid})`} stroke="#334155" strokeWidth="2" />
          <rect x="40" y="32" width="30" height="18" rx="9" fill={`url(#swVisor_${uid})`} stroke="#0f172a" strokeWidth="2.4" />
          <ellipse cx="50" cy="37.5" rx="8" ry="3" fill="#e0f2fe" fillOpacity="0.9" />
          <rect x="35" y="72" width="13" height="14" rx="5.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.6" />
          <rect x="54" y="72" width="13" height="14" rx="5.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.6" />
          <path d="M19 18 L20.5 22 L24.5 23.5 L20.5 25 L19 29 L17.5 25 L13.5 23.5 L17.5 22 Z" fill="#fde047" />
          <circle cx="83" cy="24" r="3.5" fill="#f43f5e" />
        </svg>
      );

    case 'ludo_dice':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_14px_rgba(2,6,23,0.65)]" fill="none">
          <defs>
            <linearGradient id={`ldDie_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            <radialGradient id={`ldPawn_${uid}`} cx="35%" cy="28%" r="75%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#9f1239" />
            </radialGradient>
          </defs>
          <rect x="17" y="45" width="45" height="41" rx="11" fill="#94a3b8" />
          <rect x="17" y="41" width="45" height="41" rx="11" fill={`url(#ldDie_${uid})`} stroke="#cbd5e1" strokeWidth="2" />
          {[
            [30, 52],
            [49, 52],
            [39.5, 61.5],
            [30, 71],
            [49, 71],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4.1" fill="#ef4444" stroke="#991b1b" strokeWidth="0.9" />
          ))}
          <circle cx="68" cy="40" r="20" fill={`url(#ldPawn_${uid})`} stroke="#ffffff" strokeWidth="2.8" />
          <ellipse cx="62" cy="31" rx="7" ry="3.5" transform="rotate(-22 62 31)" fill="#ffffff" fillOpacity="0.65" />
          <path d="M61 40 L74 33 L70 47 L67 42.5 Z" fill="#ffffff" />
        </svg>
      );

    case 'gobang':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_14px_rgba(2,6,23,0.65)]" fill="none">
          <defs>
            <linearGradient id={`gbBoard_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="55%" stopColor="#fde68a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <radialGradient id={`gbBlack_${uid}`} cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="45%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
            <radialGradient id={`gbWhite_${uid}`} cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
          </defs>
          <rect x="17" y="43" width="68" height="43" rx="9" fill="#92400e" />
          <rect x="17" y="39" width="68" height="43" rx="9" fill={`url(#gbBoard_${uid})`} stroke="#b45309" strokeWidth="2.2" />
          <line x1="24" y1="53" x2="78" y2="53" stroke="#92400e" strokeWidth="1.5" />
          <line x1="24" y1="67" x2="78" y2="67" stroke="#92400e" strokeWidth="1.5" />
          <line x1="42" y1="44" x2="42" y2="78" stroke="#92400e" strokeWidth="1.5" />
          <line x1="60" y1="44" x2="60" y2="78" stroke="#92400e" strokeWidth="1.5" />
          <ellipse cx="43" cy="35" rx="18" ry="13" fill={`url(#gbBlack_${uid})`} stroke="#020617" strokeWidth="1.5" />
          <ellipse cx="37" cy="30" rx="5.5" ry="2.5" transform="rotate(-15 37 30)" fill="#ffffff" fillOpacity="0.45" />
          <ellipse cx="61" cy="60" rx="17" ry="12" fill={`url(#gbWhite_${uid})`} stroke="#94a3b8" strokeWidth="1.8" />
          <ellipse cx="55" cy="55" rx="5" ry="2.2" transform="rotate(-15 55 55)" fill="#ffffff" />
        </svg>
      );

    case 'tile_connect':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(2,6,23,0.72)]" fill="none">
          <defs>
            <radialGradient id={`tcAura_${uid}`} cx="50%" cy="48%" r="48%">
              <stop offset="0%" stopColor="#facc15" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#ea580c" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#0f0704" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`tcBack_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7ed" />
              <stop offset="50%" stopColor="#fed7aa" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>
            <linearGradient id={`tcFront_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="35%" stopColor="#fef9c3" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
            <radialGradient id={`tcBadge_${uid}`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="60%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>
            <radialGradient id={`tcBear_${uid}`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="65%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#9a3412" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="44" fill={`url(#tcAura_${uid})`} />
          <ellipse cx="52" cy="90" rx="34" ry="4.8" fill="#020617" fillOpacity="0.58" />
          {/* Glowing Match Arc Behind Tiles */}
          <path d="M22 30 Q30 14 48 16" stroke="#fde047" strokeWidth="2.8" strokeDasharray="3 3" strokeLinecap="round" className="iois-svg-live-dash" />
          {/* Back 3D Extruded Mahjong Tile */}
          <rect x="44" y="21" width="40" height="41" rx="11" fill="#9a3412" />
          <rect x="44" y="16" width="40" height="40" rx="11" fill={`url(#tcBack_${uid})`} stroke="#ea580c" strokeWidth="2.2" />
          <rect x="47.5" y="19.5" width="33" height="33" rx="8" fill="none" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1.2" />
          <circle cx="64" cy="36" r="11.5" fill={`url(#tcBear_${uid})`} stroke="#7c2d12" strokeWidth="1.2" />
          <circle cx="59.8" cy="34" r="2.2" fill="#0f172a" />
          <circle cx="68.2" cy="34" r="2.2" fill="#0f172a" />
          <circle cx="59.1" cy="33.2" r="0.85" fill="#ffffff" />
          <circle cx="67.5" cy="33.2" r="0.85" fill="#ffffff" />
          <path d="M61 40 Q64 42.5 67 40" stroke="#fff7ed" strokeWidth="1.6" strokeLinecap="round" />
          {/* Front 3D Extruded Ivory-Gold Tile */}
          <rect x="17" y="45" width="45" height="44" rx="12" fill="#a16207" />
          <rect x="17" y="39" width="45" height="44" rx="12" fill={`url(#tcFront_${uid})`} stroke="#eab308" strokeWidth="2.4" />
          <rect x="21" y="43" width="37" height="36" rx="9" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.4" />
          <circle cx="39.5" cy="61" r="14" fill={`url(#tcBadge_${uid})`} stroke="#a16207" strokeWidth="1.3" />
          <ellipse cx="34" cy="52" rx="6" ry="2.5" transform="rotate(-18 34 52)" fill="#ffffff" fillOpacity="0.55" />
          <circle cx="34.5" cy="58" r="2.5" fill="#0f172a" />
          <circle cx="44.5" cy="58" r="2.5" fill="#0f172a" />
          <circle cx="33.6" cy="57" r="1" fill="#ffffff" />
          <circle cx="43.6" cy="57" r="1" fill="#ffffff" />
          <polygon points="36.2,63.2 42.8,63.2 39.5,69.5" fill="#ea580c" stroke="#9a3412" strokeWidth="0.9" strokeLinejoin="round" />
          {/* Sparkle Match Star */}
          <path d="M22 18 L23.8 22.5 L28.3 24.3 L23.8 26.1 L22 30.6 L20.2 26.1 L15.7 24.3 L20.2 22.5 Z" fill="#fef08a" />
          <circle cx="79" cy="72" r="2.8" fill="#fde047" />
        </svg>
      );

    case 'bomb_cats':
      // Keep <rect> directly under <svg> (selector 2 compatibility: svg > rect:nth-of-type(1)).
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(244,63,94,0.68)]" fill="none">
          <defs>
            <radialGradient id={`bcStage_${uid}`} cx="50%" cy="54%" r="50%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.46" />
              <stop offset="56%" stopColor="#fb923c" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#090308" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`bcOrb_${uid}`} cx="34%" cy="26%" r="76%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="32%" stopColor="#1e293b" />
              <stop offset="72%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
            <linearGradient id={`bcMuzzle_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fff1f2" />
              <stop offset="55%" stopColor="#fecdd3" />
              <stop offset="100%" stopColor="#fda4af" />
            </linearGradient>
            <radialGradient id={`bcSpark_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="35%" stopColor="#fef08a" />
              <stop offset="70%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`bcFuse_${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="52" r="46" fill={`url(#bcStage_${uid})`} />
          <ellipse cx="50" cy="87.5" rx="30" ry="5" fill="#020617" fillOpacity="0.65" />
          {/* Primary glowing 3D visor/muzzle plate (rect:nth-of-type(1) kept cleanly styled) */}
          <rect x="20" y="79" width="60" height="8" rx="4" fill="#1e1b4b" fillOpacity="0.55" stroke="#fb7185" strokeOpacity="0.45" strokeWidth="1" />
          {/* Burning Golden Fuse & Multi-Layer Spark Burst */}
          <path d="M51 28 Q57 12 72 15.5" stroke={`url(#bcFuse_${uid})`} strokeWidth="4.4" strokeLinecap="round" />
          <circle cx="75" cy="16.5" r="13" fill={`url(#bcSpark_${uid})`} className="iois-svg-live-pulse-glow" />
          <path d="M75 6 L77 13.5 L84.5 16.5 L77 19.5 L75 27 L73 19.5 L65.5 16.5 L73 13.5 Z" fill="#fef9c3" className="iois-svg-live-twinkle" />
          <circle cx="75" cy="16.5" r="3.4" fill="#ffffff" />
          {/* 3D Sculpted Cat Ears with Inner Coral Facets */}
          <polygon points="27,40 35,19 45,32" fill="#1e293b" stroke="#64748b" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="32,37 36,25 41.5,32.5" fill="#fb7185" fillOpacity="0.65" />
          <polygon points="73,40 65,19 55,32" fill="#1e293b" stroke="#64748b" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="68,37 64,25 58.5,32.5" fill="#fb7185" fillOpacity="0.65" />
          {/* Metallic Fuse Collar Cap */}
          <rect x="43" y="24.5" width="14" height="7" rx="2.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />
          {/* 3D Glossy Obsidian Bomb-Cat Sphere */}
          <circle cx="50" cy="56" r="27" fill={`url(#bcOrb_${uid})`} stroke="#475569" strokeWidth="2.1" />
          {/* Dual Studio Rim Lights */}
          <path d="M27 56 A23 23 0 0 0 58 78" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M58 31 A25 25 0 0 1 73 48" stroke="#fb923c" strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" />
          {/* Specular Glass Dome Highlight */}
          <ellipse cx="39.5" cy="40" rx="10.5" ry="4.2" transform="rotate(-24 39.5 40)" fill="#ffffff" fillOpacity="0.42" />
          <circle cx="34" cy="45" r="2" fill="#ffffff" fillOpacity="0.6" />
          {/* Glossy Sculpted Visor / Muzzle Band */}
          <rect x="31.5" y="48" width="37" height="18" rx="9" fill={`url(#bcMuzzle_${uid})`} stroke="#f43f5e" strokeWidth="1.6" />
          {/* Glowing Ruby-Crimson Eyes */}
          <circle cx="41.5" cy="56.5" r="3.9" fill="#be123c" />
          <circle cx="58.5" cy="56.5" r="3.9" fill="#be123c" />
          <circle cx="41.5" cy="56.5" r="2.2" fill="#fb7185" />
          <circle cx="58.5" cy="56.5" r="2.2" fill="#fb7185" />
          <circle cx="40.3" cy="55.2" r="1.2" fill="#ffffff" />
          <circle cx="57.3" cy="55.2" r="1.2" fill="#ffffff" />
          {/* Cute Cat Nose */}
          <polygon points="47.8,60 52.2,60 50,63.8" fill="#e11d48" />
        </svg>
      );

    case 'oh_my_card':
      // Keep <text>+2</text> directly under <svg> (selector 4 compatibility: svg > text:nth-of-type(1)).
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(2,6,23,0.72)]" fill="none">
          <defs>
            <radialGradient id={`omAura_${uid}`} cx="50%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.48" />
              <stop offset="56%" stopColor="#38bdf8" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#020814" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`omAmber_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id={`omGreen_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="48%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
            <linearGradient id={`omBlue_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="52%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id={`omSheen_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
              <stop offset="48%" stopColor="#ffffff" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="48" r="45" fill={`url(#omAura_${uid})`} />
          <ellipse cx="50" cy="87" rx="34" ry="4.8" fill="#020617" fillOpacity="0.62" />
          {/* Left 3D Extruded Amber Card */}
          <g transform="rotate(-17 34 52)">
            <rect x="20" y="29" width="31" height="47" rx="7.5" fill="#78350f" />
            <rect x="19" y="26" width="31" height="47" rx="7.5" fill={`url(#omAmber_${uid})`} stroke="#fef9c3" strokeWidth="2.4" />
            <rect x="22.5" y="29.5" width="24" height="40" rx="5" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" />
          </g>
          {/* Right 3D Extruded Sapphire Card */}
          <g transform="rotate(17 66 52)">
            <rect x="50" y="29" width="31" height="47" rx="7.5" fill="#172554" />
            <rect x="50" y="26" width="31" height="47" rx="7.5" fill={`url(#omBlue_${uid})`} stroke="#e0f2fe" strokeWidth="2.4" />
            <rect x="53.5" y="29.5" width="24" height="40" rx="5" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" />
          </g>
          {/* Center Hero 3D Extruded Emerald Card */}
          <rect x="33.5" y="22.5" width="34" height="51" rx="8" fill="#022c22" />
          <rect x="33" y="19" width="34" height="51" rx="8" fill={`url(#omGreen_${uid})`} stroke="#ffffff" strokeWidth="2.6" />
          <rect x="37" y="23" width="26" height="43" rx="5.2" fill="none" stroke="#a7f3d0" strokeOpacity="0.6" strokeWidth="1.2" />
          {/* Tilted Inner Glossy Oval */}
          <ellipse cx="50" cy="44.5" rx="12.5" ry="16" transform="rotate(14 50 44.5)" fill="#ffffff" fillOpacity="0.24" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" />
          {/* Diagonal Foil Sheen */}
          <path d="M35 23 H57 L35 55 Z" fill={`url(#omSheen_${uid})`} />
          {/* Corner Pips */}
          <circle cx="40" cy="26.5" r="1.8" fill="#fef9c3" />
          <circle cx="60" cy="62.5" r="1.8" fill="#fef9c3" />
          {/* Embossed Bold 3D +2 Badge (text:nth-of-type(1)) */}
          <text
            x="50"
            y="51.5"
            textAnchor="middle"
            fill="#ffffff"
            stroke="#064e3b"
            strokeWidth="3.2"
            paintOrder="stroke"
            fontWeight="900"
            fontSize="19"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            +2
          </text>
          {/* Floating Foil Sparkle */}
          <path d="M82 15 L83.5 19 L87.5 20.5 L83.5 22 L82 26 L80.5 22 L76.5 20.5 L80.5 19 Z" fill="#fef08a" />
        </svg>
      );

    case 'quiz_battle':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(245,158,11,0.6)]" fill="none">
          <defs>
            <linearGradient id={`qbCup_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="45%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="88" rx="24" ry="4" fill="#020617" fillOpacity="0.35" />
          <path d="M26 28 H33 M67 28 H74" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
          <path d="M26 28 C22 40 27 48 35 49 M74 28 C78 40 73 48 65 49" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M31 22 H69 V45 C69 59 58 67 50 67 C42 67 31 59 31 45 Z" fill={`url(#qbCup_${uid})`} stroke="#78350f" strokeWidth="2" />
          <rect x="44.5" y="66" width="11" height="12" fill={`url(#qbCup_${uid})`} stroke="#78350f" strokeWidth="1.5" />
          <rect x="33" y="77" width="34" height="8.5" rx="4" fill="#ffffff" stroke="#b45309" strokeWidth="1.8" />
          <path d="M52 29 L43 44 H51 L48 57 L59 41 H51 Z" fill="#ea580c" stroke="#7c2d12" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    case 'kbc_crorepati':
      // IMPORTANT: Keep outer <polygon> as polygon:nth-of-type(1) and <text>COINS</text> as text:nth-of-type(1)
      // directly under <svg> for Focus Mode selector compatibility.
      return (
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full drop-shadow-[0_10px_18px_rgba(245,158,11,0.65)]"
          fill="none"
        >
          <defs>
            <linearGradient id={`kbcGold_${uid}`} x1="12%" y1="6%" x2="88%" y2="94%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="30%" stopColor="#fde047" />
              <stop offset="65%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id={`kbcCore_${uid}`} cx="38%" cy="32%" r="74%">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="55%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#030712" />
            </radialGradient>
            <linearGradient id={`kbcSheen_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* 3D Extruded Back Depth Rim (path, NOT polygon) */}
          <path
            d="M50 11 L86 32 V74 L50 95 L14 74 V32 Z"
            fill="#451a03"
          />

          {/* Primary 3D Beveled Golden Hexagon Shield (polygon:nth-of-type(1)) */}
          <polygon
            points="50,7 86,28 86,70 50,91 14,70 14,28"
            fill={`url(#kbcGold_${uid})`}
            stroke="#78350f"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Recessed Royal Sapphire Hotseat Core */}
          <path
            d="M50 13.5 L80 31 V67 L50 84.5 L20 67 V31 Z"
            fill={`url(#kbcCore_${uid})`}
            stroke="#fef08a"
            strokeOpacity="0.65"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Golden Concentric Bullion Ring */}
          <circle
            cx="50"
            cy="49"
            r="26"
            fill="none"
            stroke={`url(#kbcGold_${uid})`}
            strokeWidth="2.1"
            strokeDasharray="4 2.8"
            className="iois-svg-live-dash"
          />

          {/* 3D Sculpted Royal KBC Crown + Jewel */}
          <path
            d="M35 45 L42 30.5 L50 39 L58 30.5 L65 45 L61.5 54 H38.5 Z"
            fill={`url(#kbcGold_${uid})`}
            stroke="#451a03"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="42" cy="30" r="2.1" fill="#fef9c3" stroke="#78350f" strokeWidth="0.9" />
          <circle cx="50" cy="37.5" r="2.4" fill="#ef4444" stroke="#78350f" strokeWidth="0.9" />
          <circle cx="58" cy="30" r="2.1" fill="#fef9c3" stroke="#78350f" strokeWidth="0.9" />

          {/* Embossed Royal Coins Label (text:nth-of-type(1)) */}
          <text
            x="50"
            y="71.5"
            textAnchor="middle"
            fill={`url(#kbcGold_${uid})`}
            stroke="#020617"
            strokeWidth="2.5"
            paintOrder="stroke"
            fontWeight="900"
            fontSize="12"
            letterSpacing="1.1"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            COINS
          </text>

          {/* Diagonal Specular Sheen & Corner Diamond Sparkle */}
          <ellipse
            cx="37"
            cy="28"
            rx="17"
            ry="8"
            transform="rotate(-26 37 28)"
            fill={`url(#kbcSheen_${uid})`}
          />
          <path
            d="M78 16 L79.6 20 L83.5 21.5 L79.6 23 L78 27 L76.4 23 L72.5 21.5 L76.4 20 Z"
            fill="#ffffff"
            className="iois-svg-live-twinkle"
          />
        </svg>
      );

    case 'color_arena':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(244,63,94,0.6)]" fill="none">
          <defs>
            <linearGradient id={`caRim_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="89" rx="28" ry="4.5" fill="#020617" fillOpacity="0.4" />
          <circle cx="50" cy="52" r="33" fill="#451a03" />
          <circle cx="50" cy="49" r="33" fill={`url(#caRim_${uid})`} stroke="#78350f" strokeWidth="2" />
          <path d="M50 49 L50 21 A28 28 0 0 1 78 49 Z" fill="#f43f5e" />
          <path d="M50 49 L78 49 A28 28 0 0 1 50 77 Z" fill="#10b981" />
          <path d="M50 49 L50 77 A28 28 0 0 1 22 49 Z" fill="#38bdf8" />
          <path d="M50 49 L22 49 A28 28 0 0 1 50 21 Z" fill="#a855f7" />
          <circle cx="50" cy="49" r="28" fill="none" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="1.5" />
          <circle cx="50" cy="49" r="10.5" fill={`url(#caRim_${uid})`} stroke="#ffffff" strokeWidth="2" />
          <polygon points="50,11 44,23 56,23" fill="#fde047" stroke="#78350f" strokeWidth="1.4" />
        </svg>
      );

    case 'tic_tac_toe':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(16,185,129,0.6)]" fill="none">
          <defs>
            <linearGradient id={`tttBd_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect x="16" y="21" width="68" height="66" rx="14" fill="#064e3b" />
          <rect x="16" y="16" width="68" height="66" rx="14" fill={`url(#tttBd_${uid})`} stroke="#34d399" strokeWidth="2.4" />
          <line x1="39" y1="22" x2="39" y2="76" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="61" y1="22" x2="61" y2="76" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="22" y1="38" x2="78" y2="38" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="22" y1="59" x2="78" y2="59" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 24 L33 33 M33 24 L24 33" stroke="#fb7185" strokeWidth="4" strokeLinecap="round" />
          <path d="M46 44 L54 53 M54 44 L46 53" stroke="#fb7185" strokeWidth="4" strokeLinecap="round" />
          <circle cx="71" cy="28.5" r="5.5" stroke="#38bdf8" strokeWidth="3.8" />
          <circle cx="50" cy="68" r="5.5" stroke="#38bdf8" strokeWidth="3.8" />
        </svg>
      );

    case 'reflex_math':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(14,165,233,0.6)]" fill="none">
          <defs>
            <linearGradient id={`rmBody_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
          </defs>
          <rect x="20" y="18" width="60" height="69" rx="14" fill="#0f172a" />
          <rect x="20" y="14" width="60" height="69" rx="14" fill={`url(#rmBody_${uid})`} stroke="#bae6fd" strokeWidth="2.4" />
          <rect x="28" y="23" width="44" height="20" rx="6" fill="#020617" stroke="#38bdf8" strokeWidth="1.5" />
          <text x="50" y="37" textAnchor="middle" fill="#6ee7b7" fontWeight="900" fontSize="13" fontFamily="monospace">
            7×9=63
          </text>
          <rect x="28" y="49" width="12" height="12" rx="4" fill="#fef08a" stroke="#b45309" strokeWidth="1.2" />
          <text x="34" y="59" textAnchor="middle" fill="#0f172a" fontWeight="900" fontSize="11">+</text>
          <rect x="44" y="49" width="12" height="12" rx="4" fill="#f472b6" stroke="#9d174d" strokeWidth="1.2" />
          <text x="50" y="59" textAnchor="middle" fill="#ffffff" fontWeight="900" fontSize="11">×</text>
          <rect x="60" y="49" width="12" height="12" rx="4" fill="#34d399" stroke="#065f46" strokeWidth="1.2" />
          <text x="66" y="59" textAnchor="middle" fill="#022c22" fontWeight="900" fontSize="11">=</text>
          <rect x="28" y="65" width="44" height="10" rx="5" fill="#ffffff" fillOpacity="0.24" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_14px_rgba(2,6,23,0.65)]" fill="none">
          <defs>
            <linearGradient id={`defGem_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="30" fill="#0f172a" fillOpacity="0.45" stroke="#ffffff" strokeWidth="2.6" />
          <polygon points="50,22 70,50 50,78 30,50" fill={`url(#defGem_${uid})`} stroke="#78350f" strokeWidth="1.8" />
          <circle cx="50" cy="50" r="8.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1.6" />
        </svg>
      );
  }
}

export const RoomThemeBackdrop: React.FC<{ theme: RoomThemeId }> = ({ theme }) => {
  const uid = useId().replace(/:/g, '');

  if (theme === 'neon_heart') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-fuchsia-700 via-purple-800 to-indigo-950">
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-pink-500/40 blur-3xl" />
        <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-fuchsia-950/80 to-transparent" />
        <svg viewBox="0 0 400 240" className="w-full h-full opacity-85">
          <path
            d="M200 218 C112 154 38 98 72 40 C102 -2 170 14 200 58 C230 14 298 -2 328 40 C362 98 288 154 200 218 Z"
            fill="none"
            stroke="#f472b6"
            strokeWidth="3.8"
            className="iois-svg-live-heart"
          />
          <path
            d="M200 194 C132 142 70 96 98 50 C122 14 174 26 200 66 C226 26 278 14 302 50 C330 96 268 142 200 194 Z"
            fill="none"
            stroke="#e879f9"
            strokeWidth="2.4"
            className="iois-svg-live-heart"
            style={{ animationDelay: '-0.35s' }}
          />
          <path
            d="M200 172 C152 132 106 96 124 62 C142 32 178 40 200 72 C222 40 258 32 276 62 C294 96 248 132 200 172 Z"
            fill="none"
            stroke="#f9a8d4"
            strokeWidth="1.3"
            strokeDasharray="4 4"
            className="iois-svg-live-dash"
          />
          <polygon
            points="200,72 214,104 248,108 222,130 230,164 200,146 170,164 178,130 152,108 186,104"
            fill="rgba(236,72,153,0.24)"
            stroke="#f9a8d4"
            strokeWidth="2.5"
            className="iois-svg-live-twinkle"
          />
          <circle cx="200" cy="122" r="14" fill="#fce7f3" opacity="0.92" className="iois-svg-live-pulse-glow" />
        </svg>
      </div>
    );
  }

  if (theme === 'royal_celebration') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-sky-400 via-blue-500 to-indigo-700">
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-white/40 to-transparent" />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-64 h-28 rounded-full bg-amber-200/40 blur-2xl animate-pulse" />
        <svg viewBox="0 0 400 240" className="w-full h-full opacity-60">
          <path d="M40 240 L40 58 Q200 -14 360 58 L360 240 Z" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          <path d="M72 240 L72 72 Q200 12 328 72 L328 240 Z" fill="none" stroke="#dbeafe" strokeWidth="1.5" strokeDasharray="6 4" className="iois-svg-live-dash" />
          <polygon points="154,240 178,94 222,94 246,240" fill="rgba(255,255,255,0.24)" className="iois-svg-live-pulse-glow" />
          <circle cx="200" cy="36" r="17" fill="none" stroke="#fef08a" strokeWidth="3" className="iois-svg-live-pulse-glow" />
          <circle cx="200" cy="36" r="8" fill="#fef08a" opacity="0.65" className="iois-svg-live-twinkle" />
        </svg>
      </div>
    );
  }

  if (theme === 'cinema_watch') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-blue-950 to-cyan-950">
        <div className="absolute top-3 right-10 w-24 h-24 rounded-full bg-sky-200/35 blur-md animate-pulse" />
        <div className="absolute top-5 right-12 w-14 h-14 rounded-full bg-amber-50/95 shadow-[0_0_40px_rgba(254,243,199,0.7)]" />
        <svg viewBox="0 0 400 240" className="absolute bottom-0 inset-x-0 w-full h-40 opacity-65">
          <rect x="0" y="95" width="400" height="50" fill="rgba(14,165,233,0.28)" />
          <path d="M0,104 Q100,98 200,104 T400,104" fill="none" stroke="#bae6fd" strokeWidth="1.5" opacity="0.65" className="iois-svg-live-wave" />
          <g className="iois-svg-live-wave" style={{ animationDelay: '-2.2s' }}>
            <path d="M58 108 L128 108 L114 124 L72 124 Z" fill="#0f172a" stroke="#7dd3fc" strokeWidth="1.5" />
            <polygon points="92,106 92,58 124,100" fill="#bae6fd" opacity="0.88" />
          </g>
          <rect x="330" y="62" width="12" height="48" fill="#1e293b" stroke="#7dd3fc" strokeWidth="1" />
          <circle cx="336" cy="58" r="6" fill="#fef08a" className="iois-svg-live-twinkle" />
          <polygon points="336,58 245,38 245,76" fill="rgba(254,240,138,0.16)" className="iois-svg-live-beam" />
        </svg>
      </div>
    );
  }

  if (theme === 'kbc_studio') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-gradient-to-b from-[#04071b] via-[#0c1646] to-[#050819]">
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-indigo-500/25 blur-3xl animate-pulse" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-72 h-24 rounded-full bg-amber-400/15 blur-2xl" />
        <svg viewBox="0 0 400 240" className="w-full h-full opacity-75">
          <ellipse cx="200" cy="200" rx="165" ry="42" fill="none" stroke="#fbbf24" strokeWidth="2.4" strokeDasharray="8 6" opacity="0.68" className="iois-svg-live-dash" />
          <ellipse cx="200" cy="200" rx="115" ry="28" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="6 4" opacity="0.62" className="iois-svg-live-dash" />
          <ellipse cx="200" cy="200" rx="68" ry="16" fill="rgba(251,191,36,0.14)" stroke="#fde047" strokeWidth="1.5" className="iois-svg-live-pulse-glow" />
          <polygon points="200,14 105,210 295,210" fill="rgba(99,102,241,0.15)" className="iois-svg-live-beam" />
          <polygon points="200,14 148,210 252,210" fill="rgba(251,191,36,0.1)" className="iois-svg-live-beam" style={{ animationDelay: '-2.6s' }} />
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
          <radialGradient id={`castleGlow_${uid}`} cx="50%" cy="90%" r="45%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#f472b6" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#312e81" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="200" cy="155" rx="140" ry="50" fill={`url(#castleGlow_${uid})`} className="iois-svg-live-pulse-glow" />
        <polygon points="132,170 132,74 150,42 168,74 168,170" fill="#4f46e5" />
        <polygon points="175,170 175,38 200,8 225,38 225,170" fill="#6366f1" />
        <polygon points="232,170 232,74 250,42 268,74 268,170" fill="#4f46e5" />
        <rect x="120" y="110" width="160" height="60" fill="#312e81" />
        <ellipse cx="200" cy="148" rx="18" ry="22" fill="#fbbf24" opacity="0.7" className="iois-svg-live-pulse-glow" />
      </svg>
    </div>
  );
};

export const GiftRocketOverlay: React.FC<{
  activeGift: { sender: string; icon: string; label: string; combo?: number; id?: string } | null;
}> = ({ activeGift }) => {
  const uid = useId().replace(/:/g, '');
  if (!activeGift) return null;
  const combo = Math.max(1, activeGift.combo || 1);
  const floatKey = activeGift.id || `${activeGift.sender}-${activeGift.label}-${combo}`;

  return (
    <div className="fixed inset-x-0 bottom-20 sm:bottom-auto sm:top-20 z-[100] pointer-events-none flex justify-center sm:justify-start px-3 sm:px-5">
      <div className="relative iois-gift-slide-in">
        {/* Smooth floating gift particles */}
        <div aria-hidden="true" className="absolute -top-2 left-6 flex gap-2">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={`${floatKey}-${idx}`}
              className="iois-gift-float-up text-lg sm:text-xl leading-none drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]"
              style={
                {
                  animationDelay: `${idx * 90}ms`,
                  '--gift-drift-x': `${(idx - 1.5) * 18}px`,
                } as React.CSSProperties
              }
            >
              {idx % 2 === 0 ? activeGift.icon : '✨'}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-3 pl-2 pr-4 py-2 rounded-full border-2 border-amber-400/80 bg-gradient-to-r from-slate-950/95 via-fuchsia-950/95 to-indigo-950/95 shadow-[0_10px_40px_rgba(236,72,153,0.45)] backdrop-blur-xl max-w-[92vw]">
          <div className="relative w-11 h-12 shrink-0 flex items-center justify-center rounded-full bg-amber-400/15 border border-amber-300/50">
            <svg viewBox="0 0 120 140" className="w-9 h-10 drop-shadow-[0_0_12px_rgba(236,72,153,0.65)]" fill="none">
              <defs>
                <linearGradient id={`grHull_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#fbcfe8" />
                  <stop offset="50%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#9d174d" />
                </linearGradient>
              </defs>
              <path d="M60 10 C82 36 84 78 76 96 H44 C36 78 38 36 60 10 Z" fill={`url(#grHull_${uid})`} stroke="#ffffff" strokeWidth="3" />
              <circle cx="60" cy="54" r="17" fill="#e0f2fe" stroke="#6366f1" strokeWidth="3" />
              <text x="60" y="61" textAnchor="middle" fontSize="20">{activeGift.icon}</text>
              <polygon points="48,96 72,96 60,128" fill="#fbbf24" className="iois-svg-live-flame" />
            </svg>
          </div>

          <div className="min-w-0 leading-tight">
            <div className="text-xs sm:text-sm font-black text-amber-300 truncate play-keep-white">
              {activeGift.sender}
            </div>
            <div className="text-[11px] font-bold text-white/90 truncate play-keep-white">
              Sent {activeGift.icon} {activeGift.label}
            </div>
          </div>

          <div
            key={`combo-${combo}`}
            className={`iois-combo-pop shrink-0 px-2.5 py-1 rounded-full font-black text-xs sm:text-sm tabular-nums shadow-lg ${
              combo >= 5
                ? 'bg-gradient-to-r from-amber-300 via-rose-400 to-amber-300 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.75)]'
                : combo >= 2
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/15 text-amber-200 border border-amber-300/40'
            }`}
          >
            x{combo}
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
