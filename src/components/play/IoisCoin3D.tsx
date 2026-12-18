import React, { useId } from 'react';

export type IoisCoinTier = 'gold' | 'silver' | 'diamond' | 'family';

interface IoisCoin3DProps {
  variant?: IoisCoinTier;
  size?: number;
  className?: string;
}

const COIN_PALETTES: Record<
  IoisCoinTier,
  {
    rimLight: string;
    rimMid: string;
    rimDark: string;
    faceTop: string;
    faceMid: string;
    faceBot: string;
    edgeStroke: string;
    bevelLight: string;
    bevelDark: string;
    textFill: string;
    textShadow: string;
    textStroke: string;
    gemFill: string;
    gemAccent: string;
    glow: string;
  }
> = {
  gold: {
    rimLight: '#ffffff',
    rimMid: '#fbbf24',
    rimDark: '#78350f',
    faceTop: '#fef08a',
    faceMid: '#f59e0b',
    faceBot: '#92400e',
    edgeStroke: '#451a03',
    bevelLight: '#fef9c3',
    bevelDark: '#b45309',
    textFill: '#fffbeb',
    textShadow: '#451a03',
    textStroke: '#78350f',
    gemFill: '#fffbeb',
    gemAccent: '#ef4444',
    glow: 'drop-shadow(0 5px 12px rgba(245, 158, 11, 0.58))',
  },
  silver: {
    rimLight: '#ffffff',
    rimMid: '#cbd5e1',
    rimDark: '#334155',
    faceTop: '#ffffff',
    faceMid: '#94a3b8',
    faceBot: '#475569',
    edgeStroke: '#0f172a',
    bevelLight: '#f8fafc',
    bevelDark: '#64748b',
    textFill: '#ffffff',
    textShadow: '#0f172a',
    textStroke: '#1e293b',
    gemFill: '#f8fafc',
    gemAccent: '#38bdf8',
    glow: 'drop-shadow(0 5px 12px rgba(148, 163, 184, 0.6))',
  },
  diamond: {
    rimLight: '#f0f9ff',
    rimMid: '#38bdf8',
    rimDark: '#1e3a8a',
    faceTop: '#e0f2fe',
    faceMid: '#0ea5e9',
    faceBot: '#1d4ed8',
    edgeStroke: '#082f49',
    bevelLight: '#e0f2fe',
    bevelDark: '#0369a1',
    textFill: '#ffffff',
    textShadow: '#082f49',
    textStroke: '#0c4a6e',
    gemFill: '#ffffff',
    gemAccent: '#7dd3fc',
    glow: 'drop-shadow(0 5px 14px rgba(56, 189, 248, 0.7))',
  },
  family: {
    rimLight: '#fef9c3',
    rimMid: '#34d399',
    rimDark: '#064e3b',
    faceTop: '#a7f3d0',
    faceMid: '#10b981',
    faceBot: '#065f46',
    edgeStroke: '#022c22',
    bevelLight: '#d1fae5',
    bevelDark: '#047857',
    textFill: '#fffbeb',
    textShadow: '#022c22',
    textStroke: '#064e3b',
    gemFill: '#fef08a',
    gemAccent: '#fbbf24',
    glow: 'drop-shadow(0 5px 13px rgba(16, 185, 129, 0.6))',
  },
};

export const IoisCoin3D: React.FC<IoisCoin3DProps> = ({
  variant = 'gold',
  size = 36,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const p = COIN_PALETTES[variant];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-label={`IOIS ${variant} coin`}
      className={`inline-block shrink-0 select-none ${className}`}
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
          <stop offset="0%" stopColor={p.rimLight} stopOpacity="0.88" />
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
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.76" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.18" />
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
            strokeOpacity={dx < 0 ? 0.58 : 0.68}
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
      <circle cx="50" cy="46.5" r="37" fill={`url(#groove_${uid})`} />

      {/* Recessed Inner Coin Dish */}
      <circle
        cx="50"
        cy="46.5"
        r="34.5"
        fill={`url(#face_${uid})`}
        stroke={p.bevelLight}
        strokeOpacity="0.5"
        strokeWidth="1.1"
      />

      {/* Bullion Sunburst Radial Etching */}
      <g opacity="0.18" stroke={p.bevelLight} strokeWidth="1.4" clipPath={`url(#clipFace_${uid})`}>
        {[0, 30, 60, 90, 120, 150].map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="10"
            x2="50"
            y2="83"
            transform={`rotate(${deg} 50 46.5)`}
          />
        ))}
      </g>

      {/* Inner Mint Dotted Beaded Ring */}
      <circle
        cx="50"
        cy="46.5"
        r="31.2"
        fill="none"
        stroke={p.bevelLight}
        strokeOpacity="0.78"
        strokeWidth="1.5"
        strokeDasharray={variant === 'diamond' ? '2.5 2.5' : '1.4 3.2'}
        strokeLinecap="round"
      />

      {/* Prismatic Crystal Facets for Diamond Coin */}
      {variant === 'diamond' && (
        <g opacity="0.34">
          <polygon points="50,14 78,46.5 50,79 22,46.5" fill="#ffffff" />
          <polygon points="50,14 68,28 50,46.5 32,28" fill="#bae6fd" />
          <polygon points="50,79 68,65 50,46.5 32,65" fill="#0369a1" />
          <polygon points="22,46.5 32,28 50,46.5 32,65" fill="#7dd3fc" />
        </g>
      )}

      {/* Top Tier Crest Icon */}
      {variant === 'gold' && (
        <g>
          <path
            d="M38 32.5 L40.5 21.5 L50 27.5 L59.5 21.5 L62 32.5 Z"
            fill={p.gemFill}
            stroke={p.textStroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="40.5" cy="21" r="1.7" fill={p.bevelLight} stroke={p.textStroke} strokeWidth="0.8" />
          <circle cx="50" cy="26.2" r="2" fill={p.gemAccent} stroke={p.textStroke} strokeWidth="0.8" />
          <circle cx="59.5" cy="21" r="1.7" fill={p.bevelLight} stroke={p.textStroke} strokeWidth="0.8" />
        </g>
      )}
      {variant === 'silver' && (
        <g>
          <path
            d="M50 19.5 L52.8 25.8 L59.6 26.2 L54.3 30.5 L56 37 L50 33.4 L44 37 L45.7 30.5 L40.4 26.2 L47.2 25.8 Z"
            fill={p.gemFill}
            stroke={p.textStroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="29" r="2.2" fill={p.gemAccent} />
        </g>
      )}
      {variant === 'diamond' && (
        <g>
          <polygon
            points="41.5,22 58.5,22 64,28.5 50,38 36,28.5"
            fill={p.gemFill}
            stroke={p.textStroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <polyline points="36,28.5 64,28.5" stroke={p.bevelDark} strokeWidth="1.1" />
          <polyline
            points="43.5,22 45.5,28.5 50,38 54.5,28.5 56.5,22"
            fill="none"
            stroke={p.bevelDark}
            strokeWidth="1"
          />
        </g>
      )}
      {variant === 'family' && (
        <g>
          {/* Imperial Family Castle Shield Crest */}
          <path
            d="M39 22 H43 V25 H47.5 V20.5 H52.5 V25 H57 V22 H61 V33.5 C61 36 55.5 38.5 50 39.5 C44.5 38.5 39 36 39 33.5 Z"
            fill={p.gemFill}
            stroke={p.textStroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="30.5" r="2.4" fill={p.bevelDark} />
        </g>
      )}

      {/* 3D Embossed Drop-Shadow under "IOIS" */}
      <text
        x="50"
        y="57.4"
        textAnchor="middle"
        fill={p.textShadow}
        fillOpacity="0.7"
        fontSize="19.8"
        fontWeight="900"
        letterSpacing="1.2"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        IOIS
      </text>

      {/* Embossed Center "IOIS" Brand Typography */}
      <text
        x="50"
        y="55.6"
        textAnchor="middle"
        fill={p.textFill}
        stroke={p.textStroke}
        strokeWidth="2.4"
        paintOrder="stroke"
        fontSize="19.8"
        fontWeight="900"
        letterSpacing="1.2"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        IOIS
      </text>

      {/* Bottom Sub-label */}
      <text
        x="50"
        y="69.8"
        textAnchor="middle"
        fill={p.textFill}
        stroke={p.textStroke}
        strokeWidth="1.4"
        paintOrder="stroke"
        fontSize="8.2"
        fontWeight="900"
        letterSpacing="1.1"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {variant === 'gold'
          ? 'GOLD'
          : variant === 'silver'
          ? 'SILVER'
          : variant === 'diamond'
          ? 'DIAMOND'
          : 'FAMILY'}
      </text>

      {/* Top-Left Specular Glass/Metal Sheen Overlay */}
      <g clipPath={`url(#clipFace_${uid})`}>
        <ellipse
          cx="34"
          cy="28"
          rx="27"
          ry="15"
          transform="rotate(-24 34 28)"
          fill={`url(#sheen_${uid})`}
        />
        <path d="M15 62 L66 11 L74 16 L22 68 Z" fill="#ffffff" fillOpacity="0.18" />
      </g>

      {/* Crisp Corner Gleam Sparkle */}
      <path
        d="M78 18 L79.8 22.8 L84.8 24.5 L79.8 26.2 L78 31 L76.2 26.2 L71.2 24.5 L76.2 22.8 Z"
        fill="#ffffff"
        opacity="0.96"
      />
      {(variant === 'diamond' || variant === 'family') && (
        <path
          d="M21 66 L22.2 69.2 L25.5 70.4 L22.2 71.6 L21 74.8 L19.8 71.6 L16.5 70.4 L19.8 69.2 Z"
          fill={variant === 'diamond' ? '#e0f2fe' : '#fef08a'}
          opacity="0.92"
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
            <text
              x={c.cx}
              y={c.cy + 2.5}
              textAnchor="middle"
              fill={p.edgeStroke}
              fontSize="5"
              fontWeight="900"
            >
              IOIS
            </text>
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
        <rect x="44" y="55" width="12" height="14" rx="3" fill="#fef08a" stroke="#78350f" strokeWidth="1.8" />
        <circle cx="50" cy="61" r="2.2" fill="#78350f" />

        <path d="M22 22 L24 27 L29 29 L24 31 L22 36 L20 31 L15 29 L20 27 Z" fill="#ffffff" />
        <path d="M78 16 L80 21 L85 23 L80 25 L78 30 L76 25 L71 23 L76 21 Z" fill="#fef08a" />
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
