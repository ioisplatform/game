import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X, Share } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'menu' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleTrigger = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'compact' ? (
        (isInstallable || isIOS) && (
          <button
            type="button"
            onClick={handleTrigger}
            className="h-7 sm:h-8.5 px-2 sm:px-2.5 rounded-lg sm:rounded-xl btn-3d-emerald text-white font-black text-[10px] sm:text-xs flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 shadow-md whitespace-nowrap"
            title="IOIS ऐप अपने मोबाइल या पीसी पर इंस्टॉल करें"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Install App</span>
            <span className="md:hidden">App</span>
          </button>
        )
      ) : (
        <button
          type="button"
          onClick={handleTrigger}
          className="btn-3d-emerald px-3 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{isInstallable ? 'Install IOIS App' : 'मोबाइल ऐप इंस्टॉल गाइड'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border-2 border-emerald-400/60 p-5 text-white shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black text-white">IOIS मोबाइल ऐप इंस्टॉल करें</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {isIOS ? (
              <div className="text-xs text-slate-200 space-y-2 leading-relaxed">
                <p>iPhone / iPad में IOIS App होम स्क्रीन पर जोड़ने के लिए:</p>
                <p className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
                  <Share className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>
                    1. Safari टूलबार में <strong className="text-white">Share</strong> बटन दबाएं।<br />
                    2. नीचे स्क्रॉल कर <strong className="text-emerald-300">Add to Home Screen</strong> चुनें।
                  </span>
                </p>
              </div>
            ) : (
              <div className="text-xs text-slate-200 space-y-2 leading-relaxed">
                <p>Android / Chrome ब्राउज़र में IOIS App इंस्टॉल करने के लिए:</p>
                <p className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  ब्राउज़र के ऊपर दाईं ओर <strong className="text-white">⋮ (Menu)</strong> दबाएं और{' '}
                  <strong className="text-emerald-300">&quot;Install App&quot; / &quot;Add to Home Screen&quot;</strong> चुनें।
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="btn-3d-gold w-full py-2.5 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
            >
              समझ गया ✓
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[120] flex items-center gap-2 rounded-full bg-amber-500 text-slate-950 px-3.5 py-1.5 text-xs font-black shadow-xl border border-white/60">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>ऑफ़लाइन मोड — कैश्ड डेटा सक्रिय है</span>
    </div>
  );
};
