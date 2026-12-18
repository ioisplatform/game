export interface GirlPortraitOptions {
  hairColor?: string;
  hairStyle?: 'long_wave' | 'bun_glow' | 'sleek_part' | 'side_braid' | 'curly_bob';
  skinTone?: string;
  outfitColor?: string;
  bgStart?: string;
  bgEnd?: string;
  accessory?: 'none' | 'crown' | 'headphones' | 'glasses' | 'jhumka';
  lipColor?: string;
  bindi?: boolean;
}

export function createGirlPortraitSvgDataUri(opts: GirlPortraitOptions = {}): string {
  const hair = opts.hairColor || '#1e1b2e';
  const skin = opts.skinTone || '#f5c6a5';
  const skinShadow = '#dfa17b';
  const outfit = opts.outfitColor || '#ec4899';
  const bg1 = opts.bgStart || '#fdf2f8';
  const bg2 = opts.bgEnd || '#fbcfe8';
  const lip = opts.lipColor || '#e11d48';
  const style = opts.hairStyle || 'long_wave';
  const acc = opts.accessory || 'jhumka';

  const backHair =
    style === 'curly_bob'
      ? `<ellipse cx="160" cy="140" rx="82" ry="74" fill="${hair}" />
         <circle cx="92" cy="168" r="24" fill="${hair}" />
         <circle cx="228" cy="168" r="24" fill="${hair}" />`
      : style === 'bun_glow'
      ? `<circle cx="160" cy="54" r="34" fill="${hair}" />
         <ellipse cx="160" cy="132" rx="70" ry="68" fill="${hair}" />`
      : `<path d="M74 148 C68 60, 252 60, 246 148 L258 292 C230 308, 90 308, 62 292 Z" fill="${hair}" />`;

  const frontHair =
    style === 'sleek_part'
      ? `<path d="M90 138 C90 66, 230 66, 230 138 C212 96, 174 88, 160 104 C146 88, 108 96, 90 138 Z" fill="${hair}" />`
      : `<path d="M88 142 C88 62, 232 62, 232 142 C214 102, 184 90, 152 106 C126 94, 102 104, 88 142 Z" fill="${hair}" />`;

  const jhumkaMarkup =
    acc === 'jhumka' || acc === 'crown'
      ? `<g fill="#fbbf24" stroke="#b45309" stroke-width="1.5">
           <circle cx="96" cy="166" r="4.5"/>
           <path d="M89 180 L103 180 L99 170 L93 170 Z"/>
           <circle cx="224" cy="166" r="4.5"/>
           <path d="M217 180 L231 180 L227 170 L221 170 Z"/>
         </g>`
      : '';

  const accessoryMarkup =
    acc === 'crown'
      ? `<path d="M122 76 L132 46 L160 66 L188 46 L198 76 Z" fill="#fbbf24" stroke="#b45309" stroke-width="3" stroke-linejoin="round"/>
         <circle cx="160" cy="64" r="4" fill="#e11d48"/>`
      : acc === 'headphones'
      ? `<g>
           <path d="M82 146 C82 56, 238 56, 238 146" fill="none" stroke="#1e293b" stroke-width="10" stroke-linecap="round"/>
           <rect x="68" y="128" width="20" height="44" rx="10" fill="#f43f5e"/>
           <rect x="232" y="128" width="20" height="44" rx="10" fill="#f43f5e"/>
         </g>`
      : acc === 'glasses'
      ? `<g stroke="#1e293b" stroke-width="3.5" fill="rgba(255,255,255,0.18)">
           <rect x="110" y="126" width="38" height="26" rx="9"/>
           <rect x="172" y="126" width="38" height="26" rx="9"/>
           <line x1="148" y1="138" x2="172" y2="138"/>
         </g>`
      : '';

  const bindiMarkup =
    opts.bindi !== false
      ? `<circle cx="160" cy="122" r="3.2" fill="#e11d48" />`
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 340">
    <defs>
      <linearGradient id="pbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="38%" r="55%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="topgrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${outfit}"/>
        <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0.85"/>
      </linearGradient>
    </defs>
    <rect width="320" height="340" fill="url(#pbg)"/>
    <circle cx="160" cy="130" r="135" fill="url(#glow)"/>
    <circle cx="54" cy="64" r="18" fill="#ffffff" opacity="0.22"/>
    <circle cx="268" cy="86" r="26" fill="#ffffff" opacity="0.18"/>
    <circle cx="250" cy="240" r="34" fill="#ffffff" opacity="0.12"/>
    ${backHair}
    <!-- Neck & Shoulders -->
    <path d="M58 340 C66 254, 112 232, 160 232 C208 232, 254 254, 262 340 Z" fill="url(#topgrad)"/>
    <path d="M126 232 Q160 270 194 232 Z" fill="${skin}"/>
    <rect x="140" y="196" width="40" height="44" rx="14" fill="${skin}"/>
    <path d="M140 202 Q160 218 180 202 L180 216 Q160 226 140 216 Z" fill="${skinShadow}" opacity="0.45"/>
    <!-- Delicate necklace -->
    <path d="M134 238 Q160 256 186 238" fill="none" stroke="#fde68a" stroke-width="2.4"/>
    <circle cx="160" cy="249" r="3.5" fill="#fbbf24"/>
    <!-- Ears -->
    <ellipse cx="98" cy="148" rx="9" ry="13" fill="${skinShadow}"/>
    <ellipse cx="222" cy="148" rx="9" ry="13" fill="${skinShadow}"/>
    ${jhumkaMarkup}
    <!-- Face -->
    <path d="M100 132 C100 84, 220 84, 220 132 C220 186, 192 214, 160 214 C128 214, 100 186, 100 132 Z" fill="${skin}"/>
    <!-- Soft Blush -->
    <ellipse cx="122" cy="160" rx="13" ry="7" fill="#fb7185" opacity="0.32"/>
    <ellipse cx="198" cy="160" rx="13" ry="7" fill="#fb7185" opacity="0.32"/>
    <!-- Brows -->
    <path d="M116 125 Q130 118 144 124" fill="none" stroke="${hair}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M176 124 Q190 118 204 125" fill="none" stroke="${hair}" stroke-width="3.2" stroke-linecap="round"/>
    <!-- Expressive Eyes & Lashes -->
    <ellipse cx="130" cy="139" rx="10.5" ry="9" fill="#ffffff"/>
    <circle cx="131" cy="139" r="6.5" fill="#1e1b2e"/>
    <circle cx="133.5" cy="136.5" r="2.3" fill="#ffffff"/>
    <path d="M118 136 Q130 127 142 136" fill="none" stroke="${hair}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="190" cy="139" rx="10.5" ry="9" fill="#ffffff"/>
    <circle cx="189" cy="139" r="6.5" fill="#1e1b2e"/>
    <circle cx="191.5" cy="136.5" r="2.3" fill="#ffffff"/>
    <path d="M178 136 Q190 127 202 136" fill="none" stroke="${hair}" stroke-width="3" stroke-linecap="round"/>
    ${bindiMarkup}
    <!-- Nose & Warm Smile -->
    <path d="M158 146 Q155 158 162 160" fill="none" stroke="${skinShadow}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M142 176 Q160 191 178 176 Q160 182 142 176 Z" fill="#ffffff"/>
    <path d="M140 175 Q160 193 180 175" fill="none" stroke="${lip}" stroke-width="3.4" stroke-linecap="round"/>
    ${frontHair}
    ${accessoryMarkup}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
