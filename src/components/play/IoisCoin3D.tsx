import React, { useId } from 'react';
import { IoisMintCrestMark } from './IoisMintCrestMark';

export type IoisCoinTier = 'gold' | 'silver' | 'diamond' | 'family';

interface IoisCoin3DProps {
  variant?: IoisCoinTier;
  size?: number;
  className?: string;
}

const UNIFIED_IOIS_COIN_PALETTE = {
  rimLight: '#ffffff',
  rimMid: '#fbbf24',
  rimDark: '#78350f',
  faceTop: '#fef08a',
  faceMid: '#f59e0b',
  faceBot: '#92400e',
  edgeStroke: '#451a03',
  bevelLight: '#fef9c3',
  bevelDark: '#b45309',
  shieldDish: '#78350f',
  metalLight: '#fffbeb',
  metalMid: '#fbbf24',
  gemHighlight: '#e0f2fe',
  gemCore: '#2563eb',
  gemDeep: '#0f172a',
  tierLabel: 'IOIS',
  textFill: '#fef9c3',
  glow: 'drop-shadow(0 5px 12px rgba(245, 158, 11, 0.58))',
};

const COIN_PALETTES: Record<IoisCoinTier, typeof UNIFIED_IOIS_COIN_PALETTE> = {
  gold: UNIFIED_IOIS_COIN_PALETTE,
  silver: UNIFIED_IOIS_COIN_PALETTE,
  diamond: UNIFIED_IOIS_COIN_PALETTE,
  family: UNIFIED_IOIS_COIN_PALETTE,
};

export const IoisCoin3D: React.FC<IoisCoin3DProps> = ({
  variant = 'gold',
  size = 36,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const p = COIN_PALETTES[variant] || UNIFIED_IOIS_COIN_PALETTE;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-label="IOIS Coin"
      className={`inline-block shrink-0 select-none iois-svg-live-coin ${className}`}
      style={{ filter: p.glow }}
    >
      <defs>
        {/* 3D Extruded Side Thickness Gradient */}
        <linearGradient id={`side_${uid}`} x1="0%" y1="0%" x2="100%" y2="20%">
          <stop offset="0%" stopColor={p.bevelDark} />
          <stop offset="28%" stopColor={p.rimMid} />
          <stop offset="55%" stopColor={p.rimDark} />
          <stop offset="85%" stopColor={p.edgeStroke} />
          <stop offset="100%" stopColor={p.bevelDark} />
        </linearGradient>

        {/* Outer Chamfered Bevel Rim Metallic Gradient */}
        <linearGradient id={`rim_${uid}`} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor={p.rimLight} />
          <stop offset="30%" stopColor={p.faceTop} />
          <stop offset="58%" stopColor={p.rimMid} />
          <stop offset="100%" stopColor={p.rimDark} />
        </linearGradient>

        {/* Inner Stepped Ring Groove */}
        <linearGradient id={`groove_${uid}`} x1="85%" y1="90%" x2="15%" y2="10%">
          <stop offset="0%" stopColor={p.rimLight} stopOpacity="0.9" />
          <stop offset="50%" stopColor={p.bevelDark} />
          <stop offset="100%" stopColor={p.edgeStroke} />
        </linearGradient>

        {/* Recessed Inner Coin Face Radial 3D Lighting */}
        <radialGradient id={`face_${uid}`} cx="34%" cy="28%" r="76%">
          <stop offset="0%" stopColor={p.faceTop} />
          <stop offset="52%" stopColor={p.faceMid} />
          <stop offset="100%" stopColor={p.faceBot} />
        </radialGradient>

        {/* Diagonal Specular Glass/Metal Sheen */}
        <linearGradient id={`sheen_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        <clipPath id={`clipFace_${uid}`}>
          <circle cx="50" cy="46.5" r="40" />
        </clipPath>
      </defs>

      {/* Subtle Ground Ambient Shadow */}
      <ellipse cx="50" cy="94" rx="34" ry="4" fill="#020617" fillOpacity="0.34" />

      {/* Bottom 3D Coin Extruded Cylinder Thickness */}
      <path
        d="M6.5 46.5 L6.5 54.5 A43.5 41.5 0 0 0 93.5 54.5 L93.5 46.5 Z"
        fill={`url(#side_${uid})`}
        stroke={p.edgeStroke}
        strokeWidth="1.8"
      />
      <ellipse
        cx="50"
        cy="54.5"
        rx="43.5"
        ry="40.5"
        fill={`url(#side_${uid})`}
        stroke={p.edgeStroke}
        strokeWidth="1.8"
      />

      {/* Milled Reeded Coin Edge Ridges along extruded side */}
      {[-34, -27, -20, -13, -6, 0, 6, 13, 20, 27, 34].map((dx) => {
        const yOff = Math.sqrt(Math.max(0, 1 - (dx / 43.5) ** 2)) * 39.5;
        return (
          <line
            key={dx}
            x1={50 + dx}
            y1={48 + yOff * 0.94}
            x2={50 + dx}
            y2={54.5 + yOff * 0.97}
            stroke={dx < 0 ? p.bevelLight : p.edgeStroke}
            strokeOpacity={dx < 0 ? 0.62 : 0.68}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        );
      })}

      {/* Main Front Coin Chamfered Rim */}
      <circle
        cx="50"
        cy="46.5"
        r="43.5"
        fill={`url(#rim_${uid})`}
        stroke={p.edgeStroke}
        strokeWidth="1.8"
      />

      {/* Stepped Bevel Groove */}
      <circle cx="50" cy="46.5" r="38.2" fill={`url(#groove_${uid})`} />

      {/* Recessed Inner Coin Dish */}
      <circle
        cx="50"
        cy="46.5"
        r="35.8"
        fill={`url(#face_${uid})`}
        stroke={p.bevelLight}
        strokeOpacity="0.55"
        strokeWidth="1.1"
      />

      {/* Fine Royal Mint Sunburst Radial Etching */}
      <g opacity="0.22" stroke={p.bevelLight} strokeWidth="1.15" clipPath={`url(#clipFace_${uid})`}>
        {[0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165].map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="8"
            x2="50"
            y2="85"
            transform={`rotate(${deg} 50 46.5)`}
          />
        ))}
      </g>

      {/* Inner Mint Dotted Beaded Ring */}
      <circle
        cx="50"
        cy="46.5"
        r="33.2"
        fill="none"
        stroke={p.bevelLight}
        strokeOpacity="0.78"
        strokeWidth="1.35"
        strokeDasharray={variant === 'diamond' ? '2.4 2.4' : '1.4 3'}
        strokeLinecap="round"
        className="iois-svg-live-dash"
      />

      {/* Prismatic Crystal Facets behind Shield on Diamond Coin */}
      {variant === 'diamond' && (
        <g opacity="0.26" clipPath={`url(#clipFace_${uid})`}>
          <polygon points="50,12 80,46.5 50,81 20,46.5" fill="#ffffff" />
          <polygon points="50,12 69,28 50,46.5 31,28" fill="#bae6fd" />
          <polygon points="50,81 69,65 50,46.5 31,65" fill="#0369a1" />
        </g>
      )}

      {/* OFFICIAL IOIS BRAND LOGO CREST STAMPED ON EVERY COIN */}
      <g transform="translate(50 44) scale(0.92) translate(-50 -50)">
        <IoisMintCrestMark
          idPrefix={`c_${uid}`}
          metalLight={p.metalLight}
          metalMid={p.metalMid}
          strokeDark={p.edgeStroke}
          gemHighlight={p.gemHighlight}
          gemCore={p.gemCore}
          gemDeep={p.gemDeep}
          dishFill={p.shieldDish}
        />
      </g>

      {/* Micro-engraved Tier Stamp neatly beneath shield point */}
      <text
        x="50"
        y="76.5"
        textAnchor="middle"
        fill={p.textFill}
        stroke={p.edgeStroke}
        strokeWidth="1.6"
        paintOrder="stroke"
        fontSize="6.8"
        fontWeight="900"
        letterSpacing="1.15"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {p.tierLabel}
      </text>

      {/* Top-Left Specular Glass/Metal Sheen Overlay */}
      <g clipPath={`url(#clipFace_${uid})`}>
        <ellipse
          cx="34"
          cy="26"
          rx="27"
          ry="13.5"
          transform="rotate(-24 34 26)"
          fill={`url(#sheen_${uid})`}
        />
        <path d="M16 62 L66 11 L73 16 L22 68 Z" fill="#ffffff" fillOpacity="0.16" />
      </g>

      {/* Crisp Corner Gleam Sparkle */}
      <path
        d="M78 18 L79.8 22.8 L84.8 24.5 L79.8 26.2 L78 31 L76.2 26.2 L71.2 24.5 L76.2 22.8 Z"
        fill="#ffffff"
        opacity="0.96"
        className="iois-svg-live-twinkle"
      />
      {(variant === 'diamond' || variant === 'family') && (
        <path
          d="M20 65 L21.2 68.2 L24.5 69.4 L21.2 70.6 L20 73.8 L18.8 70.6 L15.5 69.4 L18.8 68.2 Z"
          fill={variant === 'diamond' ? '#e0f2fe' : '#fef08a'}
          opacity="0.92"
          className="iois-svg-live-twinkle"
          style={{ animationDelay: '-1.1s' }}
        />
      )}
    </svg>
  );
};

interface IoisCoinStack3DProps {
  tier?: IoisCoinTier;
  packLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  size?: number;
  className?: string;
}

export const IoisCoinStack3D: React.FC<IoisCoinStack3DProps> = ({
  tier = 'gold',
  packLevel = 1,
  size = 64,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const p = COIN_PALETTES[tier];

  if (packLevel <= 1) {
    return (
      <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
        <IoisCoin3D variant={tier} size={Math.round(size * 0.88)} />
      </div>
    );
  }

  if (packLevel === 2) {
    const coinSz = Math.round(size * 0.68);
    return (
      <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
        <div className="absolute -translate-x-2 -translate-y-1 -rotate-12 opacity-95">
          <IoisCoin3D variant={tier} size={coinSz} />
        </div>
        <div className="relative translate-x-2 translate-y-1.5 rotate-6">
          <IoisCoin3D variant={tier} size={coinSz} />
        </div>
      </div>
    );
  }

  if (packLevel >= 6) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className={`inline-block shrink-0 select-none ${className}`}
        style={{ filter: p.glow }}
        aria-label={`IOIS ${tier} treasure pack`}
      >
        <defs>
          <radialGradient id={`chestGlow_${uid}`} cx="50%" cy="45%" r="52%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
            <stop offset="55%" stopColor={p.faceMid} stopOpacity="0.35" />
            <stop offset="100%" stopColor={p.faceBot} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`chestWood_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="55%" stopColor="#78350f" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <linearGradient id={`chestGold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="40%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
        </defs>

        <ellipse cx="50" cy="46" rx="44" ry="38" fill={`url(#chestGlow_${uid})`} />
        <ellipse cx="50" cy="88" rx="38" ry="6" fill="#020617" fillOpacity="0.4" />

        <path
          d="M16 42 C18 20 82 20 84 42 L78 48 L22 48 Z"
          fill={`url(#chestWood_${uid})`}
          stroke="#fbbf24"
          strokeWidth="2.5"
        />
        <path d="M36 25 V47 M64 25 V47" stroke={`url(#chestGold_${uid})`} strokeWidth="4" />

        {[
          { cx: 30, cy: 48, fill: '#fbbf24' },
          { cx: 42, cy: 42, fill: p.faceTop },
          { cx: 56, cy: 41, fill: '#fde047' },
          { cx: 69, cy: 48, fill: p.faceMid },
          { cx: 36, cy: 52, fill: p.faceMid },
          { cx: 50, cy: 49, fill: '#fffbeb' },
          { cx: 63, cy: 52, fill: '#fbbf24' },
        ].map((c, i) => (
          <g key={i}>
            <circle cx={c.cx} cy={c.cy} r="9.5" fill={c.fill} stroke={p.edgeStroke} strokeWidth="1.4" />
            <path
              d={`M${c.cx} ${c.cy - 5.2} L${c.cx + 4.4} ${c.cy - 2.6} L${c.cx + 4.4} ${c.cy + 1.8} C${c.cx + 4.4} ${c.cy + 3.8} ${c.cx + 2} ${c.cy + 5} ${c.cx} ${c.cy + 5.8} C${c.cx - 2} ${c.cy + 5} ${c.cx - 4.4} ${c.cy + 3.8} ${c.cx - 4.4} ${c.cy + 1.8} L${c.cx - 4.4} ${c.cy - 2.6} Z`}
              fill={p.shieldDish}
              stroke={p.edgeStroke}
              strokeWidth="0.7"
            />
            <circle cx={c.cx} cy={c.cy + 0.3} r="1.8" fill={p.gemCore} stroke={p.metalLight} strokeWidth="0.55" />
          </g>
        ))}

        <path
          d="M16 52 H84 L79 84 C78 86 76 87 73 87 H27 C24 87 22 86 21 84 Z"
          fill={`url(#chestWood_${uid})`}
          stroke={`url(#chestGold_${uid})`}
          strokeWidth="2.8"
        />
        <rect x="33" y="52" width="5" height="35" fill={`url(#chestGold_${uid})`} />
        <rect x="62" y="52" width="5" height="35" fill={`url(#chestGold_${uid})`} />
        <rect x="16" y="51" width="68" height="6" rx="2" fill={`url(#chestGold_${uid})`} />
        {/* Chest lock stamped with the official sapphire-gem shield emblem */}
        <rect x="43" y="54" width="14" height="16" rx="3.5" fill="#fef08a" stroke="#78350f" strokeWidth="1.6" />
        <path d="M50 56.8 L54.6 59 V63 C54.6 65.2 52 66.8 50 67.6 C48 66.8 45.4 65.2 45.4 63 V59 Z" fill="#0f172a" stroke="#b45309" strokeWidth="0.8" />
        <circle cx="50" cy="62" r="2.1" fill={p.gemCore} stroke="#e0f2fe" strokeWidth="0.6" />

        <path d="M22 22 L24 27 L29 29 L24 31 L22 36 L20 31 L15 29 L20 27 Z" fill="#ffffff" className="iois-svg-live-twinkle" />
        <path d="M78 16 L80 21 L85 23 L80 25 L78 30 L76 25 L71 23 L76 21 Z" fill="#fef08a" className="iois-svg-live-twinkle" style={{ animationDelay: '-1s' }} />
      </svg>
    );
  }

  const stackCount = packLevel === 3 ? 3 : packLevel === 4 ? 4 : 5;
  const sideCoinSize = Math.round(size * 0.56);
  return (
    <div className={`relative inline-flex items-end justify-center ${className}`} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className="absolute inset-0 w-full h-full"
        style={{ filter: p.glow }}
      >
        <defs>
          <linearGradient id={`stRim_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={p.rimLight} />
            <stop offset="45%" stopColor={p.rimMid} />
            <stop offset="100%" stopColor={p.rimDark} />
          </linearGradient>
        </defs>
        <ellipse cx="44" cy="88" rx="30" ry="6" fill="#020617" fillOpacity="0.35" />
        {Array.from({ length: stackCount }).map((_, idx) => {
          const cy = 78 - idx * 8.5;
          const cx = 36 + (idx % 2 === 0 ? -1 : 1);
          return (
            <g key={`l_${idx}`}>
              <ellipse cx={cx} cy={cy + 4} rx="22" ry="9" fill={p.rimDark} stroke={p.edgeStroke} strokeWidth="1.4" />
              <ellipse cx={cx} cy={cy} rx="22" ry="9" fill={`url(#stRim_${uid})`} stroke={p.edgeStroke} strokeWidth="1.4" />
            </g>
          );
        })}
        {packLevel >= 5 &&
          [0, 1, 2].map((idx) => {
            const cy = 76 - idx * 8.5;
            return (
              <g key={`r_${idx}`}>
                <ellipse cx={68} cy={cy + 4} rx="18" ry="7.5" fill={p.rimDark} stroke={p.edgeStroke} strokeWidth="1.3" />
                <ellipse cx={68} cy={cy} rx="18" ry="7.5" fill={`url(#stRim_${uid})`} stroke={p.edgeStroke} strokeWidth="1.3" />
              </g>
            );
          })}
      </svg>

      <div className="relative translate-x-3 translate-y-1 rotate-6 z-10">
        <IoisCoin3D variant={tier} size={sideCoinSize} />
      </div>
    </div>
  );
};
