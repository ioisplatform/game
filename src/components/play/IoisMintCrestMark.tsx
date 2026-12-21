import React from 'react';

export interface IoisMintCrestMarkProps {
  /** Primary embossed metal fill (light face) */
  metalLight: string;
  /** Primary embossed metal midtone */
  metalMid: string;
  /** Deep recessed shadow / outline stroke */
  strokeDark: string;
  /** Faceted center gem inside the "O" of IOIS */
  gemHighlight: string;
  gemCore: string;
  gemDeep: string;
  /** Inner recessed shield dish fill */
  dishFill: string;
  /** Optional unique id prefix so SVG gradients never collide */
  idPrefix: string;
}

/**
 * Shared Official IOIS Brand Crest Geometry
 * Renders the exact signature hexagonal shield + minimalist 3-point royal crown
 * + bold "I · [gem O] · I · S" monogram identically on both the Official Logo
 * fallback/watermark and every minted IOIS Coin (Gold, Silver, Diamond, Family).
 */
export const IoisMintCrestMark: React.FC<IoisMintCrestMarkProps> = ({
  metalLight,
  metalMid,
  strokeDark,
  gemHighlight,
  gemCore,
  gemDeep,
  dishFill,
  idPrefix,
}) => {
  const metalGradId = `crestMetal_${idPrefix}`;
  const gemGradId = `crestGem_${idPrefix}`;

  return (
    <g>
      <defs>
        <linearGradient id={metalGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={metalLight} />
          <stop offset="55%" stopColor={metalMid} />
          <stop offset="100%" stopColor={metalLight} stopOpacity="0.9" />
        </linearGradient>
        <radialGradient id={gemGradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={gemHighlight} />
          <stop offset="45%" stopColor={gemCore} />
          <stop offset="100%" stopColor={gemDeep} />
        </radialGradient>
      </defs>

      {/* Outer Hexagonal Shield Shadow (raised coin relief) */}
      <path
        d="M50 18.8 L76.2 31.8 L76.2 57.6 C76.2 69.2 61.5 76.8 50 81.2 C38.5 76.8 23.8 69.2 23.8 57.6 L23.8 31.8 Z"
        fill={strokeDark}
        fillOpacity="0.58"
        transform="translate(0 1.4)"
      />

      {/* Outer Hexagonal Shield Raised Rim */}
      <path
        d="M50 18.2 L76 31.2 L76 57.2 C76 68.8 61.5 76.4 50 80.6 C38.5 76.4 24 68.8 24 57.2 L24 31.2 Z"
        fill={dishFill}
        stroke={`url(#${metalGradId})`}
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path
        d="M50 22 L72.4 33.2 L72.4 56.2 C72.4 65.8 60 72.2 50 76.2 C40 72.2 27.6 65.8 27.6 56.2 L27.6 33.2 Z"
        fill="none"
        stroke={strokeDark}
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Minimalist 3-Point Royal Crown inside top shield arch */}
      <path
        d="M41 37.8 L39.2 29.8 L45.6 33.8 L50 26.8 L54.4 33.8 L60.8 29.8 L59 37.8 Z"
        fill={`url(#${metalGradId})`}
        stroke={strokeDark}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <rect
        x="41.4"
        y="39"
        width="17.2"
        height="2.1"
        rx="1"
        fill={`url(#${metalGradId})`}
        stroke={strokeDark}
        strokeWidth="0.6"
      />

      {/* Signature Monogram: I · [Gem O] · I · S (centered mathematically at x=50) */}
      <g transform="translate(-1.8 0)">
      {/* Left I */}
      <rect
        x="32.2"
        y="44.2"
        width="4.4"
        height="17.2"
        rx="1.6"
        fill={`url(#${metalGradId})`}
        stroke={strokeDark}
        strokeWidth="1.15"
      />

      {/* Center O (Beveled bezel cradling real faceted gem core) */}
      <circle
        cx="46.2"
        cy="52.8"
        r="7.7"
        fill={`url(#${metalGradId})`}
        stroke={strokeDark}
        strokeWidth="1.2"
      />
      <circle
        cx="46.2"
        cy="52.8"
        r="5.2"
        fill={`url(#${gemGradId})`}
        stroke={strokeDark}
        strokeWidth="0.9"
      />
      {/* Crisp gem facet highlights */}
      <polygon
        points="46.2,48.3 49.4,52.8 46.2,57.3 43,52.8"
        fill="none"
        stroke={gemHighlight}
        strokeOpacity="0.88"
        strokeWidth="0.9"
        className="iois-svg-live-pulse-glow"
      />
      <circle cx="44.7" cy="50.8" r="1.25" fill="#ffffff" fillOpacity="0.95" className="iois-svg-live-twinkle" />

      {/* Right I */}
      <rect
        x="55.6"
        y="44.2"
        width="4.4"
        height="20.6"
        rx="1.6"
        fill={`url(#${metalGradId})`}
        stroke={strokeDark}
        strokeWidth="1.15"
      />

      {/* Stylized Bold S */}
      <path
        d="M68.6 46.6 C68.6 44.6 66.8 43.8 64.9 43.8 C62.9 43.8 61.5 44.9 61.5 46.8 C61.5 48.6 62.9 49.6 65.1 50.3 C67.4 51.1 69 52.1 69 54.6 C69 57.1 67.1 58.6 64.7 58.6 C62.5 58.6 61.1 57.5 60.8 55.6"
        fill="none"
        stroke={strokeDark}
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M68.6 46.6 C68.6 44.6 66.8 43.8 64.9 43.8 C62.9 43.8 61.5 44.9 61.5 46.8 C61.5 48.6 62.9 49.6 65.1 50.3 C67.4 51.1 69 52.1 69 54.6 C69 57.1 67.1 58.6 64.7 58.6 C62.5 58.6 61.1 57.5 60.8 55.6"
        fill="none"
        stroke={`url(#${metalGradId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      </g>
    </g>
  );
};
