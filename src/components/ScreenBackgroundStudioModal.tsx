import React, { useState, useEffect } from 'react';
import { PageType, ScreenBackgroundConfig, UserProfile } from '../types';
import {
  BACKGROUND_PRESETS,
  BACKGROUND_SCREEN_OPTIONS,
  getRuntimeScreenBackgrounds,
  hydrateScreenBackgroundsFromUser,
  setRuntimeScreenBackground,
} from '../services/backgroundService';
import { updateUserProfileAsync } from '../services/userService';
import { Image as ImageIcon, Sparkles, Upload, Check, X, RotateCcw, Layers } from 'lucide-react';

interface ScreenBackgroundStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: PageType;
  currentUser: UserProfile | null;
  onUserUpdated?: (updated: UserProfile) => void;
}

export const ScreenBackgroundStudioModal: React.FC<ScreenBackgroundStudioModalProps> = ({
  isOpen,
  onClose,
  currentPage,
  currentUser,
  onUserUpdated,
}) => {
  const [selectedScreen, setSelectedScreen] = useState<PageType>(currentPage);
  const [bgMap, setBgMap] = useState<Record<string, ScreenBackgroundConfig>>(
    () => currentUser?.screenBackgrounds || getRuntimeScreenBackgrounds()
  );
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [dimOpacity, setDimOpacity] = useState(0.5);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSelectedScreen(currentPage);
    setBgMap(currentUser?.screenBackgrounds || getRuntimeScreenBackgrounds());
    const cur = (currentUser?.screenBackgrounds || getRuntimeScreenBackgrounds())[currentPage];
    setCustomUrlInput(cur?.kind === 'custom' && cur.customUrl ? cur.customUrl : '');
    setDimOpacity(typeof cur?.dimOpacity === 'number' ? cur.dimOpacity : 0.5);
    setNotice('');
  }, [isOpen, currentPage, currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeCfg = bgMap[selectedScreen];

  const persistMap = async (nextMap: Record<string, ScreenBackgroundConfig>, message: string) => {
    setBgMap(nextMap);
    if (currentUser) {
      setSaving(true);
      try {
        const updated = await updateUserProfileAsync({
          ...currentUser,
          screenBackgrounds: nextMap,
        });
        hydrateScreenBackgroundsFromUser(updated);
        onUserUpdated?.(updated);
        setNotice(`${message} (सभी डिवाइस पर सिंक हो गया ✓)`);
      } catch (err: any) {
        setNotice(err?.message || 'बैकग्राउंड सेव करने में त्रुटि आई।');
      } finally {
        setSaving(false);
      }
    } else {
      setNotice(`${message} (लॉगिन करने पर यह स्थायी रूप से सिंक रहेगा)`);
    }
  };

  const handleSelectPreset = async (presetId: string, kind: 'natural' | 'live') => {
    const nextCfg: ScreenBackgroundConfig = { kind, presetId, dimOpacity };
    const nextMap = setRuntimeScreenBackground(selectedScreen, nextCfg);
    await persistMap(nextMap, 'स्क्रीन बैकग्राउंड बदल दिया गया');
  };

  const handleApplyToAllScreens = async () => {
    const baseCfg = activeCfg || { kind: 'natural', presetId: BACKGROUND_PRESETS[0].id, dimOpacity };
    let nextMap = { ...bgMap };
    for (const opt of BACKGROUND_SCREEN_OPTIONS) {
      nextMap = { ...nextMap, [opt.id]: baseCfg };
      setRuntimeScreenBackground(opt.id, baseCfg);
    }
    await persistMap(nextMap, 'सभी मुख्य स्क्रीन पर बैकग्राउंड लागू हो गया');
  };

  const handleCustomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const maxW = 1280;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/webp', 0.72);
        setCustomUrlInput(compressed);
        const nextMap = setRuntimeScreenBackground(selectedScreen, {
          kind: 'custom',
          customUrl: compressed,
          dimOpacity,
        });
        await persistMap(nextMap, 'आपकी कस्टम फोटो बैकग्राउंड सेट हो गई');
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCustomUrl = async () => {
    const clean = customUrlInput.trim();
    if (!clean) return;
    if (!/^(https?:\/\/|\/|data:image\/)/i.test(clean)) {
      setNotice('केवल वैध HTTPS फोटो लिंक या अपलोड इमेज मान्य है।');
      return;
    }
    const nextMap = setRuntimeScreenBackground(selectedScreen, {
      kind: 'custom',
      customUrl: clean,
      dimOpacity,
    });
    await persistMap(nextMap, 'कस्टम बैकग्राउंड लिंक लागू हो गया');
  };

  const handleResetDefault = async () => {
    const nextMap = setRuntimeScreenBackground(selectedScreen, { kind: 'default' });
    setCustomUrlInput('');
    await persistMap(nextMap, 'डिफ़ॉल्ट नेचुरल बैकग्राउंड बहाल किया गया');
  };

  return (
    <div
      className="fixed inset-0 z-[1100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-slate-900 border border-emerald-500/40 shadow-2xl overflow-hidden my-auto max-h-[92dvh] flex flex-col text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-emerald-800 via-teal-800 to-sky-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                हर स्क्रीन के लिए नेचुरल, लाइव व कस्टम बैकग्राउंड स्टूडियो
              </h2>
              <p className="text-[11px] text-emerald-100 truncate">
                आपकी सेटिंग अकाउंट में सेव होकर दूसरे डिवाइस में लॉगिन पर भी सेम दिखेगी
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          {/* Screen Picker */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-950/90 p-3 rounded-2xl border border-slate-800">
            <label className="text-xs font-black text-amber-300 flex items-center gap-1.5 shrink-0">
              <Layers className="w-4 h-4" />
              <span>किस स्क्रीन को सजाएं:</span>
            </label>
            <select
              value={selectedScreen}
              onChange={(e) => setSelectedScreen(e.target.value as PageType)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-400"
            >
              {BACKGROUND_SCREEN_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.labelHi}
                </option>
              ))}
            </select>
          </div>

          {notice && (
            <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs font-bold text-emerald-200 flex items-center justify-between">
              <span>{notice}</span>
              {saving && <span className="text-[10px] text-amber-300">सिंक हो रहा है...</span>}
            </div>
          )}

          {/* Natural & Live Presets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>नेचुरल और लाइव एनिमेटेड बैकग्राउंड चुनें:</span>
              </span>
              <button
                type="button"
                onClick={handleResetDefault}
                className="text-[11px] font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>डिफ़ॉल्ट</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BACKGROUND_PRESETS.map((preset) => {
                const isSelected = activeCfg?.presetId === preset.id && activeCfg?.kind !== 'custom';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => void handleSelectPreset(preset.id, preset.kind)}
                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/50'
                        : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800'
                    }`}
                  >
                    <span
                      className="w-9 h-9 rounded-xl shrink-0 border border-white/25 flex items-center justify-center shadow"
                      style={{ background: preset.previewSwatch }}
                    >
                      {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-white truncate">{preset.labelHi}</div>
                      <div className="text-[9.5px] text-slate-400 truncate">
                        {preset.kind === 'live' ? '⚡ Live Motion' : preset.category}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Photo Upload / URL */}
          <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-black text-sky-300">खुद का फोटो / कस्टम वॉलपेपर लगाएं:</span>
              <label className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition">
                <Upload className="w-3.5 h-3.5" />
                <span>गैलरी से अपलोड करें</span>
                <input type="file" accept="image/*" onChange={handleCustomPhotoUpload} className="hidden" />
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                placeholder="या इमेज HTTPS लिंक पेस्ट करें..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => void handleApplyCustomUrl()}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer shrink-0"
              >
                लगाएं
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[10.5px] text-slate-400 font-bold">टेक्स्ट स्पष्टता डार्कनेस (Scrim):</span>
              <input
                type="range"
                min={0.25}
                max={0.85}
                step={0.05}
                value={dimOpacity}
                onChange={(e) => setDimOpacity(Number(e.target.value))}
                className="w-36 accent-emerald-400"
              />
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleApplyToAllScreens()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-black text-amber-300 cursor-pointer"
          >
            सभी स्क्रीन पर यही लागू करें
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d-gold px-5 py-2 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
          >
            पूर्ण व बंद करें ✓
          </button>
        </div>
      </div>
    </div>
  );
};
