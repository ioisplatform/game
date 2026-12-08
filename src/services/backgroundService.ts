import { PageType, ScreenBackgroundConfig, UserProfile } from '../types';

export interface BackgroundPreset {
  id: string;
  labelHi: string;
  labelEn: string;
  kind: 'natural' | 'live';
  category: string;
  darkCss: string;
  lightCss: string;
  svgScene?:
    | 'castle'
    | 'neon_heart'
    | 'royal_hall'
    | 'starry_pier'
    | 'himalaya'
    | 'meadow'
    | 'river'
    | 'cosmos'
    | 'aurora'
    | 'arena'
    | 'lotus'
    | 'horizon';
  liveMotion?: 'aurora' | 'fireflies' | 'stars' | 'waves' | 'prism';
  previewSwatch: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'party-starry-castle',
    labelHi: 'तारों भरा महल (Starry Castle)',
    labelEn: 'Starry Castle Night',
    kind: 'live',
    category: 'पार्टी व कॉस्मिक थीम',
    darkCss:
      'radial-gradient(circle at 78% 18%, rgba(254, 240, 138, 0.28) 0%, rgba(167, 139, 250, 0.16) 24%, transparent 52%), radial-gradient(ellipse at 25% 82%, rgba(244, 114, 182, 0.24), transparent 55%), linear-gradient(180deg, #07051d 0%, #1d124d 52%, #0c0726 100%)',
    lightCss:
      'radial-gradient(ellipse at 78% 15%, rgba(221, 214, 254, 0.65), transparent 55%), radial-gradient(ellipse at 20% 80%, rgba(251, 207, 232, 0.45), transparent 55%), linear-gradient(180deg, #eef2ff 0%, #f5f3ff 55%, #fae8ff 100%)',
    svgScene: 'castle',
    liveMotion: 'stars',
    previewSwatch: 'linear-gradient(135deg, #fbbf24 0%, #6366f1 45%, #1e1b4b 100%)',
  },
  {
    id: 'party-neon-heart',
    labelHi: 'नियॉन हार्ट (Neon Heart)',
    labelEn: 'Neon Heart Lounge',
    kind: 'live',
    category: 'पार्टी व कॉस्मिक थीम',
    darkCss:
      'radial-gradient(circle at 50% 34%, rgba(244, 114, 182, 0.34) 0%, rgba(192, 38, 211, 0.2) 38%, transparent 66%), linear-gradient(180deg, #25054d 0%, #5b0e91 50%, #1c0538 100%)',
    lightCss:
      'radial-gradient(circle at 50% 30%, rgba(249, 168, 212, 0.55), transparent 58%), linear-gradient(180deg, #fdf4ff 0%, #fae8ff 55%, #f3e8ff 100%)',
    svgScene: 'neon_heart',
    liveMotion: 'prism',
    previewSwatch: 'linear-gradient(135deg, #f472b6 0%, #a21caf 55%, #3b0764 100%)',
  },
  {
    id: 'party-royal-hall',
    labelHi: 'रॉयल स्काई हॉल (Royal Hall)',
    labelEn: 'Royal Celebration Hall',
    kind: 'live',
    category: 'पार्टी व कॉस्मिक थीम',
    darkCss:
      'radial-gradient(ellipse at 50% 10%, rgba(186, 230, 253, 0.32), transparent 58%), radial-gradient(ellipse at 50% 85%, rgba(99, 102, 241, 0.3), transparent 60%), linear-gradient(180deg, #1d4ed8 0%, #2563eb 38%, #0f172a 100%)',
    lightCss:
      'radial-gradient(ellipse at 50% 10%, rgba(255, 255, 255, 0.85), transparent 58%), linear-gradient(180deg, #dbeafe 0%, #eff6ff 55%, #e0e7ff 100%)',
    svgScene: 'royal_hall',
    liveMotion: 'aurora',
    previewSwatch: 'linear-gradient(135deg, #93c5fd 0%, #3b82f6 55%, #1e3a8a 100%)',
  },
  {
    id: 'party-starry-pier',
    labelHi: 'चांदनी समंदर (Starry Pier)',
    labelEn: 'Starry Pier & Watch',
    kind: 'live',
    category: 'पार्टी व कॉस्मिक थीम',
    darkCss:
      'radial-gradient(circle at 60% 16%, rgba(224, 242, 254, 0.26) 0%, rgba(56, 189, 248, 0.16) 28%, transparent 56%), radial-gradient(ellipse at 50% 92%, rgba(14, 165, 233, 0.28), transparent 55%), linear-gradient(180deg, #020a24 0%, #092458 55%, #041636 100%)',
    lightCss:
      'radial-gradient(ellipse at 60% 15%, rgba(186, 230, 253, 0.65), transparent 55%), linear-gradient(180deg, #e0f2fe 0%, #f0f9ff 55%, #dbeafe 100%)',
    svgScene: 'starry_pier',
    liveMotion: 'stars',
    previewSwatch: 'linear-gradient(135deg, #38bdf8 0%, #0369a1 55%, #020617 100%)',
  },
  {
    id: 'nat-himalayan-dawn',
    labelHi: 'हिमालयी प्रभात (नेचुरल)',
    labelEn: 'Himalayan Dawn',
    kind: 'natural',
    category: 'पर्वत व प्रकृति',
    darkCss: 'radial-gradient(ellipse at 20% 15%, rgba(251, 146, 60, 0.22), transparent 55%), radial-gradient(ellipse at 80% 10%, rgba(56, 189, 248, 0.2), transparent 55%), linear-gradient(180deg, #071022 0%, #0d1d35 48%, #040914 100%)',
    lightCss: 'radial-gradient(ellipse at 20% 10%, rgba(253, 186, 116, 0.45), transparent 55%), linear-gradient(180deg, #eef6ff 0%, #fff7ed 50%, #f1f5f9 100%)',
    svgScene: 'himalaya',
    previewSwatch: 'linear-gradient(135deg, #fb923c, #0f172a 70%)',
  },
  {
    id: 'nat-emerald-meadow',
    labelHi: 'हरित उपवन (नेचुरल)',
    labelEn: 'Emerald Meadow',
    kind: 'natural',
    category: 'वन व हरियाली',
    darkCss: 'radial-gradient(ellipse at 70% 15%, rgba(16, 185, 129, 0.24), transparent 55%), radial-gradient(ellipse at 15% 80%, rgba(20, 184, 166, 0.16), transparent 50%), linear-gradient(180deg, #03150e 0%, #072619 52%, #020b07 100%)',
    lightCss: 'radial-gradient(ellipse at 70% 15%, rgba(167, 243, 208, 0.55), transparent 55%), linear-gradient(180deg, #ecfdf5 0%, #f0fdf4 55%, #e2f8ec 100%)',
    svgScene: 'meadow',
    previewSwatch: 'linear-gradient(135deg, #10b981, #064e3b 75%)',
  },
  {
    id: 'nat-sacred-river',
    labelHi: 'पवित्र सरिता (गंगा तट)',
    labelEn: 'Sacred River',
    kind: 'natural',
    category: 'जल व आकाश',
    darkCss: 'radial-gradient(ellipse at 50% 12%, rgba(14, 165, 233, 0.26), transparent 55%), linear-gradient(180deg, #041324 0%, #08233f 50%, #030b16 100%)',
    lightCss: 'radial-gradient(ellipse at 50% 10%, rgba(125, 211, 252, 0.45), transparent 55%), linear-gradient(180deg, #e0f2fe 0%, #f0f9ff 55%, #dbeafe 100%)',
    svgScene: 'river',
    previewSwatch: 'linear-gradient(135deg, #38bdf8, #0c4a6e 75%)',
  },
  {
    id: 'nat-golden-lotus',
    labelHi: 'स्वर्ण सरोवर (कमल वन)',
    labelEn: 'Golden Lotus',
    kind: 'natural',
    category: 'आध्यात्मिक व शांत',
    darkCss: 'radial-gradient(ellipse at 30% 20%, rgba(245, 158, 11, 0.22), transparent 55%), radial-gradient(ellipse at 80% 75%, rgba(236, 72, 153, 0.14), transparent 50%), linear-gradient(180deg, #120b04 0%, #1d1208 50%, #070503 100%)',
    lightCss: 'radial-gradient(ellipse at 30% 20%, rgba(253, 230, 138, 0.5), transparent 55%), linear-gradient(180deg, #fffbeb 0%, #fef3c7 50%, #fdfbf7 100%)',
    svgScene: 'lotus',
    previewSwatch: 'linear-gradient(135deg, #f59e0b, #451a03 75%)',
  },
  {
    id: 'nat-horizon-mist',
    labelHi: 'शांत क्षितिज (क्लियर)',
    labelEn: 'Calm Horizon',
    kind: 'natural',
    category: 'साफ़ व आधुनिक',
    darkCss: 'radial-gradient(ellipse at 65% 20%, rgba(99, 102, 241, 0.22), transparent 55%), linear-gradient(180deg, #090d1b 0%, #111833 52%, #050711 100%)',
    lightCss: 'radial-gradient(ellipse at 65% 20%, rgba(199, 210, 254, 0.5), transparent 55%), linear-gradient(180deg, #eef2ff 0%, #f8fafc 60%, #e0e7ff 100%)',
    svgScene: 'horizon',
    previewSwatch: 'linear-gradient(135deg, #6366f1, #1e1b4b 75%)',
  },
  {
    id: 'nat-cosmos-night',
    labelHi: 'नक्षत्र आकाश (रात्रि)',
    labelEn: 'Cosmos Sky',
    kind: 'natural',
    category: 'आकाशगंगा',
    darkCss: 'radial-gradient(ellipse at 25% 25%, rgba(168, 85, 247, 0.22), transparent 52%), radial-gradient(ellipse at 75% 70%, rgba(14, 165, 233, 0.18), transparent 55%), linear-gradient(180deg, #04030d 0%, #0b0722 50%, #03020a 100%)',
    lightCss: 'radial-gradient(ellipse at 25% 25%, rgba(233, 213, 255, 0.55), transparent 52%), linear-gradient(180deg, #faf5ff 0%, #f3e8ff 55%, #eef2ff 100%)',
    svgScene: 'cosmos',
    previewSwatch: 'linear-gradient(135deg, #a855f7, #090318 75%)',
  },
  {
    id: 'live-aurora-wave',
    labelHi: 'लाइव ऑरोरा तरंग',
    labelEn: 'Live Aurora Borealis',
    kind: 'live',
    category: 'लाइव एनीमेशन',
    darkCss: 'linear-gradient(135deg, #03151e 0%, #06282b 45%, #0e1033 100%)',
    lightCss: 'linear-gradient(135deg, #ecfeff 0%, #d1fae5 50%, #e0e7ff 100%)',
    liveMotion: 'aurora',
    previewSwatch: 'linear-gradient(135deg, #2dd4bf, #6366f1)',
  },
  {
    id: 'live-golden-fireflies',
    labelHi: 'लाइव स्वर्ण जुगनू (प्रकृति)',
    labelEn: 'Live Golden Fireflies',
    kind: 'live',
    category: 'लाइव एनीमेशन',
    darkCss: 'linear-gradient(180deg, #06140c 0%, #0a1f12 55%, #040b07 100%)',
    lightCss: 'linear-gradient(180deg, #fefce8 0%, #ecfdf5 55%, #fffbeb 100%)',
    svgScene: 'meadow',
    liveMotion: 'fireflies',
    previewSwatch: 'linear-gradient(135deg, #fbbf24, #065f46)',
  },
  {
    id: 'live-starlight-drift',
    labelHi: 'लाइव सितारा आकाश',
    labelEn: 'Live Starlight Drift',
    kind: 'live',
    category: 'लाइव एनीमेशन',
    darkCss: 'linear-gradient(180deg, #020617 0%, #0f172a 55%, #02030a 100%)',
    lightCss: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 55%, #f8fafc 100%)',
    svgScene: 'cosmos',
    liveMotion: 'stars',
    previewSwatch: 'linear-gradient(135deg, #38bdf8, #020617)',
  },
  {
    id: 'live-gaming-prism',
    labelHi: 'लाइव गेमिंग प्रिज्म एरिना',
    labelEn: 'Live Gaming Prism',
    kind: 'live',
    category: 'लाइव एनीमेशन',
    darkCss: 'linear-gradient(135deg, #0c0620 0%, #170a36 48%, #07192c 100%)',
    lightCss: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 50%, #e0f2fe 100%)',
    liveMotion: 'prism',
    previewSwatch: 'linear-gradient(135deg, #f43f5e, #3b82f6)',
  },
];

// Cosmic Voice Party defaults synced with the 4 platform themes
export const PAGE_DEFAULT_PRESET_MAP: Partial<Record<PageType, string>> = {
  home: 'party-starry-castle',
  dashboard: 'party-starry-castle',
  'chat-help': 'party-neon-heart',
  'gaming-club': 'party-starry-castle',
  study: 'party-royal-hall',
  'student-study': 'party-royal-hall',
  plans: 'party-royal-hall',
  idcard: 'party-starry-castle',
  weather: 'party-starry-pier',
  news: 'party-starry-pier',
  'panchang-rashifal': 'nat-cosmos-night',
  'rtps-services': 'nat-sacred-river',
  'mandi-market': 'nat-emerald-meadow',
  'govt-schemes': 'nat-himalayan-dawn',
  jobs: 'party-royal-hall',
  entertainment: 'party-starry-pier',
  'entertainment-chat': 'party-neon-heart',
  utilities: 'party-starry-pier',
  'photo-compressor': 'nat-horizon-mist',
  'maps-explorer': 'nat-emerald-meadow',
  calculator: 'party-neon-heart',
  assessment: 'party-royal-hall',
  parents: 'nat-emerald-meadow',
};

const THEME_TO_BG_PRESET_MAP: Record<string, string> = {
  'starry-castle': 'party-starry-castle',
  'neon-heart': 'party-neon-heart',
  'royal-celebration': 'party-royal-hall',
  'cinema-watch': 'party-starry-pier',
};

export const BACKGROUND_SCREEN_OPTIONS: Array<{ id: PageType; labelHi: string }> = [
  { id: 'home', labelHi: 'मुख्य होम स्क्रीन (Home)' },
  { id: 'dashboard', labelHi: 'सदस्य डैशबोर्ड (Dashboard)' },
  { id: 'chat-help', labelHi: 'सोशल चैट, मोमेंट्स व मित्र (Social)' },
  { id: 'gaming-club', labelHi: 'लाइव गेमिंग व पार्टी क्लब (Games)' },
  { id: 'study', labelHi: 'शिक्षा व अध्ययन हब (Study)' },
  { id: 'plans', labelHi: '7 मास्टर प्लान्स (Plans)' },
  { id: 'idcard', labelHi: 'डिजिटल ID कार्ड स्टूडियो (ID Card)' },
  { id: 'utilities', labelHi: 'दैनिक सेवाएं व टूल्स (Services)' },
];

let runtimeScreenBackgrounds: Record<string, ScreenBackgroundConfig> = {};

export function getRuntimeScreenBackgrounds(): Record<string, ScreenBackgroundConfig> {
  return { ...runtimeScreenBackgrounds };
}

export function hydrateScreenBackgroundsFromUser(user?: UserProfile | null): Record<string, ScreenBackgroundConfig> {
  if (user?.screenBackgrounds && typeof user.screenBackgrounds === 'object') {
    runtimeScreenBackgrounds = { ...user.screenBackgrounds };
  } else if (!user) {
    runtimeScreenBackgrounds = {};
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('iois-backgrounds-changed', { detail: runtimeScreenBackgrounds }));
  }
  return { ...runtimeScreenBackgrounds };
}

export function setRuntimeScreenBackground(page: string, config: ScreenBackgroundConfig): Record<string, ScreenBackgroundConfig> {
  const cleanPage = page.trim().toLowerCase();
  runtimeScreenBackgrounds = {
    ...runtimeScreenBackgrounds,
    [cleanPage]: config,
  };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('iois-backgrounds-changed', { detail: runtimeScreenBackgrounds }));
  }
  return { ...runtimeScreenBackgrounds };
}

export function resolveScreenBackground(
  page: PageType,
  userBackgrounds?: Record<string, ScreenBackgroundConfig> | null,
  activeThemePreset?: string
): { config: ScreenBackgroundConfig; preset: BackgroundPreset } {
  const map = userBackgrounds && Object.keys(userBackgrounds).length > 0 ? userBackgrounds : runtimeScreenBackgrounds;
  const pageKey = page === 'student-study' ? 'study' : page;
  const explicit = map[page] || map[pageKey];
  if (explicit && explicit.kind !== 'default') {
    if (explicit.kind === 'custom' && explicit.customUrl) {
      const fallbackPreset = BACKGROUND_PRESETS[0];
      return { config: explicit, preset: fallbackPreset };
    }
    const found = BACKGROUND_PRESETS.find((p) => p.id === explicit.presetId);
    if (found) {
      return { config: explicit, preset: found };
    }
  }
  const themeMapped = activeThemePreset ? THEME_TO_BG_PRESET_MAP[activeThemePreset] : undefined;
  const defaultPresetId = themeMapped || PAGE_DEFAULT_PRESET_MAP[page] || 'party-starry-castle';
  const preset = BACKGROUND_PRESETS.find((p) => p.id === defaultPresetId) || BACKGROUND_PRESETS[0];
  return {
    config: { kind: preset.kind, presetId: preset.id, dimOpacity: 0.45 },
    preset,
  };
}
