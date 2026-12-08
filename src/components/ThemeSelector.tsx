import React, { useState, useEffect } from 'react';
import { Sun, Moon, Palette, Check, Sparkles, X, Type } from 'lucide-react';
import { 
  ThemeMode, 
  ThemePreset, 
  THEME_PRESETS,
  TextScalingMode,
  getSavedTextScaling,
  applyTextScalingToDocument
} from '../services/themeService';

interface ThemeSelectorProps {
  currentMode: ThemeMode;
  currentPreset: ThemePreset;
  onModeChange: (mode: ThemeMode) => void;
  onPresetChange: (preset: ThemePreset) => void;
  onScalingChange?: (scaling: TextScalingMode) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const ThemeSelectorModal: React.FC<ThemeSelectorProps> = ({
  currentMode,
  currentPreset,
  onModeChange,
  onPresetChange,
  onScalingChange,
  isOpen,
  onClose,
}) => {
  const [textScaling, setTextScaling] = useState<TextScalingMode>(() => getSavedTextScaling());

  useEffect(() => {
    if (!isOpen) return;
    setTextScaling(getSavedTextScaling());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleScalingChange = (mode: TextScalingMode) => {
    setTextScaling(mode);
    applyTextScalingToDocument(mode);
    onScalingChange?.(mode);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border transition-[background-color,border-color,color,box-shadow] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] relative overflow-hidden"
        style={{
          backgroundColor: currentMode === 'light' ? 'rgba(255, 255, 255, 0.98)' : 'rgba(15, 23, 42, 0.98)',
          borderColor: currentMode === 'light' ? 'rgba(217, 119, 6, 0.4)' : 'rgba(245, 158, 11, 0.45)',
          color: currentMode === 'light' ? '#0f172a' : '#f8fafc',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b mb-4 transition-colors duration-[380ms]" style={{ borderColor: currentMode === 'light' ? '#e2e8f0' : 'rgba(255,255,255,0.1)' }}>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-500 logo-3d-box">
              <Palette className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-black flex items-center gap-1.5">
                थीम व 3D रंग सेटिंग्स
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
              </h3>
              <p className="text-xs opacity-75">प्लेटफॉर्म का रंग व डार्क/लाइट मोड अपनी पसंद से चुनें</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-500/20 transition cursor-pointer"
            aria-label="Close theme selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Dark Mode / Light Mode Switch */}
        <div className="mb-5">
          <label className="text-xs font-bold uppercase tracking-wider block mb-2 opacity-80">
            मोड चुनें (Light / Dark Mode)
          </label>
          <div className="grid grid-cols-2 gap-2.5 p-1 rounded-2xl bg-black/10 dark:bg-black/30 border border-slate-500/20 transition-colors duration-[380ms]">
            <button
              type="button"
              onClick={() => onModeChange('light')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                currentMode === 'light'
                  ? 'btn-3d-amber text-slate-950 font-black shadow-md scale-[1.02]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-80'
              }`}
            >
              <Sun className={`w-4 h-4 text-amber-600 transition-transform duration-350 ${currentMode === 'light' ? 'rotate-0 scale-110' : '-rotate-45 scale-95'}`} />
              <span>☀️ लाइट मोड (दिन)</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('dark')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                currentMode === 'dark'
                  ? 'btn-3d-gold text-slate-950 font-black shadow-md scale-[1.02]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-80'
              }`}
            >
              <Moon className={`w-4 h-4 text-amber-400 transition-transform duration-350 ${currentMode === 'dark' ? 'rotate-0 scale-110' : 'rotate-45 scale-95'}`} />
              <span>🌙 डार्क मोड (रात)</span>
            </button>
          </div>
        </div>

        {/* 2. Color Palettes Grid - Attractive 3D Buttons in Distinct Colors */}
        <div className="mb-4">
          <label className="text-xs font-black uppercase tracking-wider block mb-2 opacity-90 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-amber-500" />
              <span>3D कलर थीम चुनें (अलग-अलग 3D रंग)</span>
            </span>
            <span className="text-[10px] text-amber-500 font-bold">1-क्लिक लाइव स्विच</span>
          </label>
          <div className="grid grid-cols-2 gap-2.5 max-h-[42vh] overflow-y-auto pr-1 custom-scrollbar">
            {THEME_PRESETS.map((p) => {
              const isSelected = currentPreset === p.id;
              
              const preset3DStyles: Record<string, {
                btnClass: string;
                discGradient: string;
                borderDisc: string;
                glow: string;
                textColor: string;
              }> = {
                'starry-castle': {
                  btnClass: 'btn-3d-amethyst text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #fef08a 0%, #c084fc 45%, #4f46e5 80%, #1e1b4b 100%)',
                  borderDisc: '#312e81',
                  glow: 'rgba(192, 132, 252, 0.55)',
                  textColor: 'text-white font-black',
                },
                'neon-heart': {
                  btnClass: 'btn-3d-ruby text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #fdf4ff 0%, #f472b6 45%, #a21caf 80%, #4a044e 100%)',
                  borderDisc: '#701a75',
                  glow: 'rgba(244, 114, 182, 0.55)',
                  textColor: 'text-white font-black',
                },
                'royal-celebration': {
                  btnClass: 'btn-3d-sapphire text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #93c5fd 45%, #2563eb 80%, #1e3a8a 100%)',
                  borderDisc: '#1e40af',
                  glow: 'rgba(96, 165, 250, 0.55)',
                  textColor: 'text-white font-black',
                },
                'cinema-watch': {
                  btnClass: 'btn-3d-sapphire text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #fef9c3 0%, #38bdf8 45%, #0369a1 80%, #082f49 100%)',
                  borderDisc: '#0c4a6e',
                  glow: 'rgba(56, 189, 248, 0.5)',
                  textColor: 'text-white font-black',
                },
                'royal-gold': {
                  btnClass: 'btn-3d-amber text-black',
                  discGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #fef08a 35%, #eab308 70%, #854d0e 100%)',
                  borderDisc: '#713f12',
                  glow: 'rgba(245, 158, 11, 0.4)',
                  textColor: 'text-slate-950 font-black',
                },
                'ocean-blue': {
                  btnClass: 'btn-3d-sapphire text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #bae6fd 35%, #0284c7 70%, #0c4a6e 100%)',
                  borderDisc: '#075985',
                  glow: 'rgba(56, 189, 248, 0.4)',
                  textColor: 'text-white font-black',
                },
                'emerald-green': {
                  btnClass: 'btn-3d-emerald text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #a7f3d0 35%, #059669 70%, #064e3b 100%)',
                  borderDisc: '#064e3b',
                  glow: 'rgba(16, 185, 129, 0.4)',
                  textColor: 'text-white font-black',
                },
                'crimson-ruby': {
                  btnClass: 'btn-3d-ruby text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #fecdd3 35%, #e11d48 70%, #881337 100%)',
                  borderDisc: '#881337',
                  glow: 'rgba(244, 63, 94, 0.4)',
                  textColor: 'text-white font-black',
                },
                'amethyst-purple': {
                  btnClass: 'btn-3d-amethyst text-white',
                  discGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #e9d5ff 35%, #9333ea 70%, #581c87 100%)',
                  borderDisc: '#581c87',
                  glow: 'rgba(168, 85, 247, 0.4)',
                  textColor: 'text-white font-black',
                },
                'midnight-dark': {
                  btnClass: 'btn-3d-silver text-black',
                  discGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #cbd5e1 40%, #64748b 70%, #1e293b 100%)',
                  borderDisc: '#334155',
                  glow: 'rgba(226, 232, 240, 0.3)',
                  textColor: 'text-slate-950 font-black',
                },
              };

              const styleConfig = preset3DStyles[p.id] || preset3DStyles['starry-castle'];

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPresetChange(p.id)}
                  className={`p-3 rounded-2xl transition-all duration-150 cursor-pointer relative overflow-hidden flex flex-col justify-between gap-2 text-left active:scale-95 touch-manipulation select-none ${styleConfig.btnClass} ${
                    isSelected ? 'ring-3 ring-white shadow-xl scale-[1.02]' : 'opacity-90 hover:opacity-100'
                  }`}
                  style={{
                    boxShadow: isSelected 
                      ? `0 0 20px ${styleConfig.glow}, 0 4px 10px rgba(0,0,0,0.5)` 
                      : undefined,
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    {/* 3D Logo Disc */}
                    <div 
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 shadow-md"
                      style={{
                        background: styleConfig.discGradient,
                        border: '1px solid rgba(255,255,255,0.95)',
                        borderBottom: `2px solid ${styleConfig.borderDisc}`,
                      }}
                    >
                      {isSelected ? (
                        <Check className="w-3.5 h-3.5 text-black stroke-[3.5]" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-white shadow-inner" />
                      )}
                    </div>

                    {isSelected && (
                      <span className="text-[9px] font-black uppercase bg-black/30 backdrop-blur-sm px-1.5 py-0.5 rounded text-white border border-white/40">
                        सक्रिय
                      </span>
                    )}
                  </div>

                  <div>
                    <span className={`text-xs font-black block leading-tight drop-shadow-sm ${styleConfig.textColor}`}>
                      {p.nameHi}
                    </span>
                    <span className="text-[9px] font-bold opacity-80 block truncate">
                      {p.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Global Responsive Text Scaling Setting */}
        <div className="mb-4 pt-3 border-t" style={{ borderColor: currentMode === 'light' ? '#e2e8f0' : 'rgba(255,255,255,0.1)' }}>
          <label className="text-xs font-black uppercase tracking-wider block mb-1 opacity-90 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-amber-500" />
              <span>रेस्पॉन्सिव टेक्स्ट स्केलिंग (Responsive Text Scaling)</span>
            </span>
            <span className="text-[10px] text-amber-500 font-bold">ग्लोबल फ़ॉन्ट फ़िट</span>
          </label>
          <p className="text-[11px] opacity-75 mb-2.5">
            सुनिश्चित करें कि टेक्स्ट हर स्क्रीन पर एकदम सही और बिना कटे दिखे:
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleScalingChange('compact')}
              className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1 active:scale-95 ${
                textScaling === 'compact'
                  ? 'btn-3d-silver text-black border-white shadow-md ring-2 ring-amber-400'
                  : 'bg-black/10 dark:bg-black/30 border-slate-700/60 opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black">Compact (फ़िक्स)</span>
                {textScaling === 'compact' && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
              </div>
              <span className="text-[10px] opacity-80 leading-tight">
                मानक स्थिर फॉन्ट साइज़ (Standard Fixed Size)
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleScalingChange('auto-adjust')}
              className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1 active:scale-95 ${
                textScaling === 'auto-adjust'
                  ? 'btn-3d-gold text-slate-950 border-white shadow-md ring-2 ring-amber-400'
                  : 'bg-black/10 dark:bg-black/30 border-slate-700/60 opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black">Auto-Adjust (डायनामिक)</span>
                {textScaling === 'auto-adjust' && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
              </div>
              <span className="text-[10px] opacity-80 leading-tight">
                स्क्रीन चौड़ाई अनुसार ऑटो-स्केलिंग (Dynamic Fluid Fit)
              </span>
            </button>
          </div>
        </div>

        {/* Apply & Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="btn-3d-gold w-full mt-2 py-3 rounded-2xl text-slate-950 font-black text-sm shadow-md transition transform active:scale-98 cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4 text-black" />
          <span className="text-black font-black">थीम लागू करें (Apply & Save)</span>
        </button>
      </div>
    </div>
  );
};
