import { UserProfile } from '../types';

export type ThemeMode = 'dark' | 'light';

export type ThemePreset =
  | 'starry-castle'
  | 'neon-heart'
  | 'royal-celebration'
  | 'cinema-watch'
  | 'royal-gold'
  | 'ocean-blue'
  | 'emerald-green'
  | 'crimson-ruby'
  | 'amethyst-purple'
  | 'midnight-dark';

export interface ThemeConfig {
  id: ThemePreset;
  name: string;
  nameHi: string;
  accent: string;
  gradient: string;
  borderGlow: string;
  previewBg: string;
}

export const THEME_PRESETS: ThemeConfig[] = [
  {
    id: 'starry-castle',
    name: 'Starry Castle (Moon Night)',
    nameHi: 'तारों भरा महल (Starry Castle)',
    accent: '#c084fc',
    gradient: 'from-indigo-500 via-purple-500 to-amber-300',
    borderGlow: 'rgba(192, 132, 252, 0.5)',
    previewBg: '#0c0829',
  },
  {
    id: 'neon-heart',
    name: 'Neon Heart Party',
    nameHi: 'नियॉन हार्ट (पर्पल-पिंक)',
    accent: '#f472b6',
    gradient: 'from-fuchsia-500 via-pink-500 to-purple-600',
    borderGlow: 'rgba(244, 114, 182, 0.5)',
    previewBg: '#23064a',
  },
  {
    id: 'royal-celebration',
    name: 'Royal Sky Hall',
    nameHi: 'रॉयल स्काई हॉल (ब्लू-पर्ल)',
    accent: '#60a5fa',
    gradient: 'from-sky-400 via-blue-500 to-indigo-500',
    borderGlow: 'rgba(96, 165, 250, 0.48)',
    previewBg: '#17367d',
  },
  {
    id: 'cinema-watch',
    name: 'Starry Pier & Watch',
    nameHi: 'चांदनी समंदर (Starry Pier)',
    accent: '#38bdf8',
    gradient: 'from-cyan-400 via-sky-500 to-blue-700',
    borderGlow: 'rgba(56, 189, 248, 0.48)',
    previewBg: '#051538',
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold & Tiranga',
    nameHi: 'शाही स्वर्ण व तिरंगा',
    accent: '#f59e0b',
    gradient: 'from-amber-400 via-yellow-400 to-amber-600',
    borderGlow: 'rgba(245, 158, 11, 0.4)',
    previewBg: '#090d16',
  },
  {
    id: 'ocean-blue',
    name: 'Sapphire Ocean',
    nameHi: 'नीलम सागर (ओशन ब्लू)',
    accent: '#38bdf8',
    gradient: 'from-sky-400 via-blue-500 to-indigo-600',
    borderGlow: 'rgba(56, 189, 248, 0.4)',
    previewBg: '#071326',
  },
  {
    id: 'emerald-green',
    name: 'Vedic Emerald',
    nameHi: 'वैदिक पन्ना (हरा)',
    accent: '#10b981',
    gradient: 'from-emerald-400 via-green-500 to-teal-600',
    borderGlow: 'rgba(16, 185, 129, 0.4)',
    previewBg: '#061a12',
  },
  {
    id: 'crimson-ruby',
    name: 'Regal Ruby',
    nameHi: 'माणिक्य रूबी (लाल/गुलाबी)',
    accent: '#f43f5e',
    gradient: 'from-rose-400 via-red-500 to-pink-600',
    borderGlow: 'rgba(244, 63, 94, 0.4)',
    previewBg: '#1c0a12',
  },
  {
    id: 'amethyst-purple',
    name: 'Imperial Amethyst',
    nameHi: 'शाही जामुनी (पर्पल)',
    accent: '#a855f7',
    gradient: 'from-purple-400 via-violet-500 to-fuchsia-600',
    borderGlow: 'rgba(168, 85, 247, 0.4)',
    previewBg: '#140824',
  },
  {
    id: 'midnight-dark',
    name: 'Obsidian Jet',
    nameHi: 'मिडनाइट ओब्सीडियन',
    accent: '#e2e8f0',
    gradient: 'from-slate-200 via-slate-400 to-zinc-600',
    borderGlow: 'rgba(226, 232, 240, 0.3)',
    previewBg: '#020205',
  },
];

export type TextScalingMode = 'compact' | 'auto-adjust';

// In-memory runtime cache synced to UserProfile on server (zero localStorage usage)
let runtimeMode: ThemeMode = 'dark';
let runtimePreset: ThemePreset = 'starry-castle';
let runtimeScaling: TextScalingMode = 'auto-adjust';

export const getSavedThemeMode = (): ThemeMode => runtimeMode;

export const getSavedThemePreset = (): ThemePreset => runtimePreset;

let themeTransitionTimer: ReturnType<typeof setTimeout> | null = null;

export const applyThemeToDocument = (mode: ThemeMode, preset: ThemePreset) => {
  runtimeMode = mode;
  runtimePreset = preset;
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const prevMode = root.getAttribute('data-mode');
  const prevPreset = root.getAttribute('data-theme');
  const hasExistingTheme = prevMode === 'dark' || prevMode === 'light';
  const isThemeChange = hasExistingTheme && (prevMode !== mode || prevPreset !== preset);

  if (isThemeChange) {
    if (themeTransitionTimer) {
      clearTimeout(themeTransitionTimer);
      themeTransitionTimer = null;
    }
    root.classList.add('theme-transitioning');
    void root.offsetHeight;
  }

  root.classList.remove('dark', 'light');
  THEME_PRESETS.forEach((p) => root.classList.remove(`theme-${p.id}`));

  root.classList.add(mode);
  root.classList.add(`theme-${preset}`);
  root.setAttribute('data-theme', preset);
  root.setAttribute('data-mode', mode);

  if (isThemeChange) {
    themeTransitionTimer = setTimeout(() => {
      root.classList.remove('theme-transitioning');
      themeTransitionTimer = null;
    }, 460);
  }

  try {
    document.body.style.colorScheme = mode;
  } catch {}

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    if (mode === 'light') {
      metaTheme.setAttribute('content', '#f8fafc');
    } else {
      const activePreset = THEME_PRESETS.find((p) => p.id === preset);
      metaTheme.setAttribute('content', activePreset?.previewBg || '#020617');
    }
  }

  try {
    window.dispatchEvent(new CustomEvent('iois-theme-changed', { detail: { mode, preset } }));
  } catch {}
};

export const getSavedTextScaling = (): TextScalingMode => runtimeScaling;

export const applyTextScalingToDocument = (scaling: TextScalingMode) => {
  runtimeScaling = scaling;
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-text-scaling', scaling);
  if (scaling === 'auto-adjust') {
    root.classList.add('text-scaling-auto');
    root.classList.remove('text-scaling-compact');
  } else {
    root.classList.add('text-scaling-compact');
    root.classList.remove('text-scaling-auto');
  }
  try {
    window.dispatchEvent(new CustomEvent('iois-scaling-changed', { detail: { scaling } }));
  } catch {}
};

export const hydrateThemeFromUser = (
  user?: Pick<UserProfile, 'themeMode' | 'themePreset' | 'textScaling'> | null
): { mode: ThemeMode; preset: ThemePreset; scaling: TextScalingMode } => {
  if (!user) {
    return { mode: runtimeMode, preset: runtimePreset, scaling: runtimeScaling };
  }
  const nextMode: ThemeMode = user.themeMode === 'light' || user.themeMode === 'dark' ? user.themeMode : runtimeMode;
  const nextPreset: ThemePreset =
    user.themePreset && THEME_PRESETS.some((p) => p.id === user.themePreset)
      ? (user.themePreset as ThemePreset)
      : runtimePreset;
  const nextScaling: TextScalingMode =
    user.textScaling === 'compact' || user.textScaling === 'auto-adjust'
      ? user.textScaling
      : runtimeScaling;

  applyThemeToDocument(nextMode, nextPreset);
  applyTextScalingToDocument(nextScaling);
  return { mode: nextMode, preset: nextPreset, scaling: nextScaling };
};
