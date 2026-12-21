import React, { useEffect, useState } from 'react';
import { Gift, Heart, Sparkles, Trophy, Users, X } from 'lucide-react';
import { IOIS_LIVE_TOAST_EVENT, LiveToastKind, LiveToastPayload } from '../utils/celebrationBus';

interface ToastEntry extends Required<Pick<LiveToastPayload, 'id' | 'kind' | 'title'>> {
  message?: string;
}

const KIND_STYLES: Record<
  LiveToastKind,
  { wrap: string; iconBg: string; Icon: React.FC<{ className?: string }> }
> = {
  bff: {
    wrap: 'from-amber-500/95 via-orange-500/95 to-rose-500/95 border-amber-200/80',
    iconBg: 'bg-white/25',
    Icon: Users,
  },
  gift: {
    wrap: 'from-pink-500/95 via-rose-500/95 to-fuchsia-600/95 border-pink-200/80',
    iconBg: 'bg-white/25',
    Icon: Gift,
  },
  level_up: {
    wrap: 'from-emerald-500/95 via-teal-500/95 to-sky-600/95 border-emerald-200/80',
    iconBg: 'bg-white/25',
    Icon: Trophy,
  },
  moment: {
    wrap: 'from-sky-500/95 via-indigo-500/95 to-violet-600/95 border-sky-200/80',
    iconBg: 'bg-white/25',
    Icon: Heart,
  },
  info: {
    wrap: 'from-slate-800/95 via-slate-900/95 to-indigo-950/95 border-white/25',
    iconBg: 'bg-white/15',
    Icon: Sparkles,
  },
};

export const LiveSocialToastHost: React.FC = () => {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  useEffect(() => {
    const timers = new Map<string, number>();

    const onToast = (ev: Event) => {
      const detail = (ev as CustomEvent<LiveToastPayload>).detail;
      if (!detail?.title) return;
      const id = detail.id || `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const entry: ToastEntry = {
        id,
        kind: detail.kind || 'info',
        title: detail.title,
        message: detail.message,
      };
      setToasts((prev) => [entry, ...prev.filter((t) => t.id !== id)].slice(0, 3));
      const timer = window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        timers.delete(id);
      }, detail.durationMs || 4200);
      timers.set(id, timer);
    };

    window.addEventListener(IOIS_LIVE_TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(IOIS_LIVE_TOAST_EVENT, onToast);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-[max(12px,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[1500] w-[calc(100%-24px)] max-w-sm flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((t) => {
        const style = KIND_STYLES[t.kind] || KIND_STYLES.info;
        const Icon = style.Icon;
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-2xl bg-gradient-to-r ${style.wrap} border backdrop-blur-md text-white shadow-[0_14px_34px_rgba(15,23,42,0.4)] px-3.5 py-2.5 flex items-center gap-2.5 animate-fadeIn`}
          >
            <span
              className={`w-8 h-8 rounded-full ${style.iconBg} flex items-center justify-center shrink-0`}
            >
              <Icon className="w-4 h-4 text-white" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black leading-tight truncate">{t.title}</div>
              {t.message && (
                <div className="text-[11px] font-medium text-white/90 leading-snug line-clamp-2 mt-0.5">
                  {t.message}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
