import React from 'react';
import { PageType, ScreenBackgroundConfig } from '../types';
import { ThemeMode, ThemePreset } from '../services/themeService';
import { resolveScreenBackground } from '../services/backgroundService';

interface ScreenBackgroundEngineProps {
  currentPage: PageType;
  themeMode: ThemeMode;
  themePreset?: ThemePreset;
  screenBackgrounds?: Record<string, ScreenBackgroundConfig> | null;
}

export const ScreenBackgroundEngine: React.FC<ScreenBackgroundEngineProps> = ({
  currentPage,
  themeMode,
  themePreset,
  screenBackgrounds,
}) => {
  const { config, preset } = resolveScreenBackground(currentPage, screenBackgrounds, themePreset);
  const isCustomPhoto = config.kind === 'custom' && Boolean(config.customUrl);
  const isLight = themeMode === 'light';
  const dim = typeof config.dimOpacity === 'number' ? config.dimOpacity : 0.48;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-all duration-500"
      style={{
        background: isCustomPhoto ? undefined : isLight ? preset.lightCss : preset.darkCss,
      }}
    >
      {/* Custom User Photo Layer */}
      {isCustomPhoto && config.customUrl && (
        <>
          <img
            src={config.customUrl}
            alt=""
            className="w-full h-full object-cover scale-[1.02] transition-opacity duration-500"
          />
          <div
            className="absolute inset-0 transition-colors duration-300"
            style={{
              backgroundColor: isLight
                ? `rgba(248, 250, 252, ${Math.min(Math.max(dim + 0.18, 0.55), 0.9)})`
                : `rgba(2, 6, 23, ${Math.min(Math.max(dim, 0.35), 0.85)})`,
            }}
          />
        </>
      )}

      {/* 1. Starry Castle Scene (Full Moon + Starry Sky + Fairy-Tale Castle Silhouette) */}
      {!isCustomPhoto && preset.svgScene === 'castle' && (
        <>
          <div
            className={`absolute top-8 right-[12%] w-24 h-24 sm:w-32 sm:h-32 rounded-full blur-md ${
              isLight ? 'bg-indigo-300/35' : 'bg-amber-100/25'
            }`}
          />
          <div
            className={`absolute top-10 right-[13%] w-16 h-16 sm:w-20 sm:h-20 rounded-full ${
              isLight
                ? 'bg-white/90 shadow-[0_0_45px_rgba(129,140,248,0.45)]'
                : 'bg-amber-50/95 shadow-[0_0_55px_rgba(253,230,138,0.75)]'
            }`}
          />
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            className={`absolute bottom-0 inset-x-0 w-full h-[46vh] ${isLight ? 'opacity-20' : 'opacity-45'}`}
          >
            <defs>
              <radialGradient id="castleWarmGlow" cx="50%" cy="85%" r="40%">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.65" />
                <stop offset="60%" stopColor="#ec4899" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#312e81" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="720" cy="370" rx="440" ry="130" fill="url(#castleWarmGlow)" />
            <polygon points="560,420 560,210 595,145 630,210 630,420" fill={isLight ? '#a5b4fc' : '#312e81'} />
            <polygon points="655,420 655,140 720,40 785,140 785,420" fill={isLight ? '#818cf8' : '#4338ca'} />
            <polygon points="810,420 810,210 845,145 880,210 880,420" fill={isLight ? '#a5b4fc' : '#312e81'} />
            <polygon points="480,420 480,275 510,220 540,275 540,420" fill={isLight ? '#c7d2fe' : '#1e1b4b'} />
            <polygon points="900,420 900,275 930,220 960,275 960,420" fill={isLight ? '#c7d2fe' : '#1e1b4b'} />
            <rect x="520" y="290" width="400" height="130" fill={isLight ? '#818cf8' : '#1e1b4b'} opacity="0.85" />
            <path d="M685 420 L685 355 Q720 320 755 355 L755 420 Z" fill="#fbbf24" opacity="0.55" />
          </svg>
        </>
      )}

      {/* 2. Neon Heart Lounge Scene (Concentric Neon Heart Rings & Star Stage Glow) */}
      {!isCustomPhoto && preset.svgScene === 'neon_heart' && (
        <svg
          viewBox="0 0 1440 760"
          preserveAspectRatio="xMidYMid slice"
          className={`absolute inset-0 w-full h-full ${isLight ? 'opacity-22' : 'opacity-45'}`}
        >
          <path
            d="M720 640 C480 490 310 340 390 190 C465 65 630 95 720 215 C810 95 975 65 1050 190 C1130 340 960 490 720 640 Z"
            fill="none"
            stroke="#f472b6"
            strokeWidth="5"
          />
          <path
            d="M720 580 C530 455 390 330 455 215 C515 110 645 135 720 235 C795 135 925 110 985 215 C1050 330 910 455 720 580 Z"
            fill="none"
            stroke="#e879f9"
            strokeWidth="3"
          />
          <polygon
            points="720,255 752,330 832,338 770,390 790,468 720,425 650,468 670,390 608,338 688,330"
            fill="rgba(244, 114, 182, 0.14)"
            stroke="#f9a8d4"
            strokeWidth="3"
          />
        </svg>
      )}

      {/* 3. Royal Celebration Hall Scene (Celestial Arch & Luminous Sky Carpet) */}
      {!isCustomPhoto && preset.svgScene === 'royal_hall' && (
        <svg
          viewBox="0 0 1440 760"
          preserveAspectRatio="xMidYMid slice"
          className={`absolute inset-0 w-full h-full ${isLight ? 'opacity-28' : 'opacity-35'}`}
        >
          <path d="M240 760 L240 240 Q720 10 1200 240 L1200 760 Z" fill="none" stroke="#ffffff" strokeWidth="3.5" />
          <path d="M360 760 L360 280 Q720 90 1080 280 L1080 760 Z" fill="none" stroke="#bfdbfe" strokeWidth="2" />
          <polygon points="590,760 665,300 775,300 850,760" fill="rgba(255,255,255,0.16)" />
          <circle cx="720" cy="140" r="46" fill="none" stroke="#fef08a" strokeWidth="4" />
        </svg>
      )}

      {/* 4. Starry Pier & Watch Scene (Moonlit Ocean Waves, Sailboat & Lighthouse) */}
      {!isCustomPhoto && preset.svgScene === 'starry_pier' && (
        <>
          <div
            className={`absolute top-6 left-1/2 -translate-x-1/2 w-28 h-28 rounded-full ${
              isLight
                ? 'bg-sky-100/90 shadow-[0_0_45px_rgba(56,189,248,0.4)]'
                : 'bg-sky-50/90 shadow-[0_0_70px_rgba(186,230,253,0.65)]'
            }`}
          />
          <svg
            viewBox="0 0 1440 360"
            preserveAspectRatio="none"
            className={`absolute bottom-0 inset-x-0 w-full h-[38vh] ${isLight ? 'opacity-22' : 'opacity-45'}`}
          >
            <rect x="0" y="210" width="1440" height="150" fill={isLight ? '#7dd3fc' : 'rgba(14,165,233,0.22)'} />
            <path d="M0,225 Q360,195 720,225 T1440,225" fill="none" stroke="#7dd3fc" strokeWidth="2" opacity="0.6" />
            {/* Sailboat */}
            <path d="M220 225 L360 225 L335 250 L245 250 Z" fill="#0f172a" stroke="#7dd3fc" strokeWidth="2" />
            <polygon points="285,222 285,120 345,210" fill="#bae6fd" opacity="0.82" />
            {/* Lighthouse */}
            <rect x="1180" y="135" width="24" height="88" fill="#1e293b" stroke="#7dd3fc" strokeWidth="1.5" />
            <circle cx="1192" cy="128" r="10" fill="#fef08a" />
            <polygon points="1192,128 960,85 960,165" fill="rgba(254,240,138,0.14)" />
          </svg>
        </>
      )}

      {/* Natural Vector Horizon Art (Zero external fetch, crisp on all DPI) */}
      {!isCustomPhoto && preset.svgScene === 'himalaya' && (
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className={`absolute bottom-0 inset-x-0 w-full h-[38vh] ${isLight ? 'opacity-20' : 'opacity-30'}`}
        >
          <path
            d="M0,340 L180,190 L340,275 L520,120 L710,250 L920,95 L1140,235 L1310,145 L1440,220 L1440,420 L0,420 Z"
            fill={isLight ? '#93c5fd' : '#1e3a5f'}
          />
          <path
            d="M0,380 L230,260 L440,335 L650,210 L860,315 L1080,195 L1290,290 L1440,240 L1440,420 L0,420 Z"
            fill={isLight ? '#cbd5e1' : '#0f172a'}
          />
        </svg>
      )}

      {!isCustomPhoto && preset.svgScene === 'meadow' && (
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          className={`absolute bottom-0 inset-x-0 w-full h-[32vh] ${isLight ? 'opacity-25' : 'opacity-30'}`}
        >
          <path
            d="M0,220 C260,120 480,290 760,180 C1020,80 1240,240 1440,160 L1440,360 L0,360 Z"
            fill={isLight ? '#86efac' : '#064e3b'}
          />
          <path
            d="M0,280 C340,210 620,330 960,240 C1180,185 1320,265 1440,230 L1440,360 L0,360 Z"
            fill={isLight ? '#6ee7b7' : '#022c22'}
          />
        </svg>
      )}

      {!isCustomPhoto && preset.svgScene === 'river' && (
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          className={`absolute bottom-0 inset-x-0 w-full h-[30vh] ${isLight ? 'opacity-25' : 'opacity-30'}`}
        >
          <path
            d="M0,180 Q360,110 720,180 T1440,180 L1440,360 L0,360 Z"
            fill={isLight ? '#7dd3fc' : '#0c4a6e'}
          />
          <path
            d="M0,240 Q360,185 720,240 T1440,240 L1440,360 L0,360 Z"
            fill={isLight ? '#bae6fd' : '#082f49'}
          />
        </svg>
      )}

      {!isCustomPhoto && (preset.svgScene === 'cosmos' || preset.liveMotion === 'stars') && (
        <div className={`absolute inset-0 ${isLight ? 'opacity-20' : 'opacity-70'}`}>
          <div className="iois-bg-stars" />
        </div>
      )}

      {/* Live Animated Overlays */}
      {!isCustomPhoto && preset.liveMotion === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-1/3 -left-1/4 w-[140%] h-[70%] rounded-full blur-3xl animate-pulse"
            style={{
              background: isLight
                ? 'radial-gradient(circle, rgba(20,184,166,0.22), rgba(99,102,241,0.14), transparent 70%)'
                : 'radial-gradient(circle, rgba(96,165,250,0.26), rgba(99,102,241,0.22), transparent 70%)',
              animationDuration: '7s',
            }}
          />
        </div>
      )}

      {!isCustomPhoto && preset.liveMotion === 'prism' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-24 left-1/4 w-96 h-96 rounded-full blur-3xl animate-pulse"
            style={{
              background: isLight ? 'rgba(244, 63, 94, 0.14)' : 'rgba(244, 114, 182, 0.24)',
              animationDuration: '5s',
            }}
          />
          <div
            className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full blur-3xl animate-pulse"
            style={{
              background: isLight ? 'rgba(56, 189, 248, 0.16)' : 'rgba(192, 132, 252, 0.22)',
              animationDuration: '6.5s',
            }}
          />
        </div>
      )}

      {!isCustomPhoto && preset.liveMotion === 'fireflies' && (
        <div className="absolute inset-0 overflow-hidden">
          {[
            { top: '18%', left: '14%', delay: '0s' },
            { top: '34%', left: '78%', delay: '1.2s' },
            { top: '62%', left: '26%', delay: '2.4s' },
            { top: '48%', left: '88%', delay: '0.7s' },
            { top: '76%', left: '64%', delay: '1.8s' },
          ].map((orb, idx) => (
            <span
              key={idx}
              className="absolute w-2.5 h-2.5 rounded-full bg-amber-300/70 blur-[1px] animate-ping"
              style={{ top: orb.top, left: orb.left, animationDuration: '4.5s', animationDelay: orb.delay }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
