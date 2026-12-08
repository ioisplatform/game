// Self-contained SVG avatar presets (zero external image host dependencies)

function makeSvgAvatarDataUri(
  bgStart: string,
  bgEnd: string,
  ringColor: string,
  accent: string,
  monogram: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="128" height="128" rx="64" fill="url(#g)"/>
    <circle cx="64" cy="64" r="58" fill="none" stroke="${ringColor}" stroke-width="3" opacity="0.65"/>
    <circle cx="64" cy="46" r="20" fill="${accent}" opacity="0.92"/>
    <path d="M26 110c4-22 20-34 38-34s34 12 38 34" fill="${accent}" opacity="0.92"/>
    <text x="64" y="53" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="${bgEnd}">${monogram}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_AVATAR_SVG = makeSvgAvatarDataUri(
  '#f59e0b',
  '#78350f',
  '#fef3c7',
  '#fffbeb',
  'IOIS'
);

export const MASKED_PRIVACY_AVATAR_SVG = (() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
    </defs>
    <rect width="128" height="128" rx="64" fill="url(#m)"/>
    <circle cx="64" cy="64" r="56" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 4" opacity="0.7"/>
    <path d="M64 28l24 10v22c0 16-10 29-24 35-14-6-24-19-24-35V38l24-10z" fill="#020617" stroke="#fbbf24" stroke-width="3"/>
    <rect x="54" y="57" width="20" height="16" rx="4" fill="#fbbf24"/>
    <path d="M58 57v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#fbbf24" stroke-width="3"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
})();

export const PRESET_AVATARS = [
  {
    id: '1',
    label: 'Royal Gold',
    url: makeSvgAvatarDataUri('#f59e0b', '#78350f', '#fef08a', '#fffbeb', 'IN'),
  },
  {
    id: '2',
    label: 'Sapphire Sky',
    url: makeSvgAvatarDataUri('#0284c7', '#0c4a6e', '#7dd3fc', '#f0f9ff', 'VIP'),
  },
  {
    id: '3',
    label: 'Emerald Bharat',
    url: makeSvgAvatarDataUri('#10b981', '#064e3b', '#6ee7b7', '#ecfdf5', 'PRO'),
  },
  {
    id: '4',
    label: 'Lotus Ruby',
    url: makeSvgAvatarDataUri('#e11d48', '#881337', '#fda4af', '#fff1f2', 'STAR'),
  },
  {
    id: '5',
    label: 'Amethyst Scholar',
    url: makeSvgAvatarDataUri('#9333ea', '#4c1d95', '#d8b4fe', '#faf5ff', 'EDU'),
  },
  {
    id: '6',
    label: 'Tiranga Shield',
    url: makeSvgAvatarDataUri('#ff9933', '#138808', '#ffffff', '#ffffff', 'IOIS'),
  },
];

export function getSafeAvatarUrl(url?: string | null, fallback: string = DEFAULT_AVATAR_SVG): string {
  const clean = typeof url === 'string' ? url.trim() : '';
  if (!clean) return fallback;
  if (clean.includes('images.unsplash.com')) return fallback;
  if (/^(https?:\/\/|\/|data:image\/)/i.test(clean)) return clean;
  return fallback;
}

export function makeSvgMediaBadgeDataUri(
  bgStart: string,
  bgEnd: string,
  title: string,
  subtitle = 'IOIS LIVE'
): string {
  const safeTitle = title.replace(/[<>&"']/g, '');
  const safeSub = subtitle.replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
    <defs>
      <linearGradient id="mbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="180" rx="16" fill="url(#mbg)"/>
    <circle cx="270" cy="36" r="28" fill="#ffffff" opacity="0.08"/>
    <circle cx="48" cy="144" r="36" fill="#ffffff" opacity="0.06"/>
    <rect x="20" y="20" width="84" height="22" rx="11" fill="#000000" opacity="0.35"/>
    <text x="62" y="35" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#fde68a">${safeSub}</text>
    <text x="160" y="102" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" font-weight="900" fill="#ffffff">${safeTitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_MEDIA_THUMBNAIL_SVG = makeSvgMediaBadgeDataUri(
  '#0f172a',
  '#312e81',
  'IOIS HUB',
  'OFFICIAL'
);

