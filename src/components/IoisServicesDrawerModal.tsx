import React, { useState } from 'react';
import { PageType, UserProfile } from '../types';
import { scrollAppToTop } from '../utils/scrollUtils';
import {
  X,
  Search,
  ShieldAlert,
  LayoutDashboard,
  ChevronRight,
  Home,
  MessageCircle,
  Gamepad2,
  Mic,
  Coins,
  ShieldCheck,
} from 'lucide-react';
import { IoisOfficialLogo } from './IoisOfficialLogo';

interface IoisServicesDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: PageType;
  currentUser?: UserProfile | null;
  onNavigate: (page: PageType) => void;
  onOpenCoinsMarket?: () => void;
  onOpenVoiceRoom?: () => void;
  onOpenAiChat?: () => void;
}

export const IoisServicesDrawerModal: React.FC<IoisServicesDrawerModalProps> = ({
  isOpen,
  onClose,
  currentPage,
  onNavigate,
  onOpenCoinsMarket,
  onOpenVoiceRoom,
}) => {
  const [searchFilter, setSearchFilter] = useState<string>('');

  if (!isOpen) return null;

  const handleSelectPage = (page: PageType) => {
    onNavigate(page);
    onClose();
    scrollAppToTop();
  };

  const gamingSystems = [
    {
      id: 'home' as PageType,
      title: 'IOIS गेम्स लॉबी (Home)',
      subtitle: 'सभी 3D मल्टीप्लेयर गेम्स, Who\'s the Spy व कौन बनेगा IOIS Coins Winner',
      badge: '3D Games Lobby',
      badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      icon: Home,
      iconColor: 'text-sky-400',
      gradientBg: 'from-sky-500 to-indigo-600',
      keywords: 'home games lobby spy kbc ludo werewolves card',
      onClick: () => handleSelectPage('home'),
    },
    {
      id: 'gaming-club' as PageType,
      title: 'लाइव वॉइस रूम व पार्टी क्लब',
      subtitle: '8-सीट लाइव माइक रूम, म्यूजिक सिंक, VIP सीट व गिफ्टिंग स्टेज',
      badge: 'Live Voice Stage',
      badgeColor: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
      icon: Mic,
      iconColor: 'text-violet-300',
      gradientBg: 'from-violet-500 to-fuchsia-600',
      keywords: 'voice room party club mic live audio gifts stage',
      onClick: () => {
        onClose();
        if (onOpenVoiceRoom) onOpenVoiceRoom();
        else handleSelectPage('gaming-club');
      },
    },
    {
      id: 'gaming-club' as PageType,
      title: 'IOIS Gaming Arena (14+ गेम्स)',
      subtitle: 'Ludo Dice, Bomb Cats, Gobang, Draw & Guess, Quiz Battle व Bingo',
      badge: 'Multiplayer',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      icon: Gamepad2,
      iconColor: 'text-emerald-400',
      gradientBg: 'from-emerald-500 to-teal-600',
      keywords: 'gaming arena ludo draw guess gobang bomb cats quiz tile math',
      onClick: () => handleSelectPage('gaming-club'),
    },
    {
      id: 'gaming-club' as PageType,
      title: 'IOIS Coins Buy & Sell मार्केट',
      subtitle: 'Gold, Silver, Diamond & Family Coins खरीदें/बेचें और Giftcards पाएं',
      badge: 'Coins Wallet',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      icon: Coins,
      iconColor: 'text-amber-400',
      gradientBg: 'from-amber-400 to-orange-600',
      keywords: 'coins buy sell gold silver diamond family wallet upi spicepay',
      onClick: () => {
        onClose();
        if (onOpenCoinsMarket) onOpenCoinsMarket();
        else handleSelectPage('gaming-club');
      },
    },
    {
      id: 'chat-help' as PageType,
      title: 'फ्रेंड्स व लाइव गेमिंग चैट',
      subtitle: 'गेमिंग मित्र बनाएं, 1:1 चैट, ग्रुप चैट व पब्लिक प्रोफाइल देखें',
      badge: 'Friends & Chat',
      badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
      icon: MessageCircle,
      iconColor: 'text-teal-300',
      gradientBg: 'from-teal-500 to-cyan-600',
      keywords: 'friends chat social group message profile',
      onClick: () => handleSelectPage('chat-help'),
    },
    {
      id: 'dashboard' as PageType,
      title: 'मेरा गेमर प्रोफाइल व डैशबोर्ड',
      subtitle: 'लेवल XP, कॉइन्स बैलेंस, 3D अवतार फ्रेम्स व रिवॉर्ड्स हिस्ट्री',
      badge: 'Gamer Profile',
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
      icon: LayoutDashboard,
      iconColor: 'text-indigo-300',
      gradientBg: 'from-indigo-500 to-purple-600',
      keywords: 'dashboard profile wallet level xp avatar',
      onClick: () => handleSelectPage('dashboard'),
    },
    {
      id: 'admin' as PageType,
      title: 'एडमिन कॉइन्स व वेरिफिकेशन पैनल',
      subtitle: 'पेमेंट स्क्रीनशॉट वेरिफिकेशन, Coins ट्रांसफर व प्लेयर कंट्रोल',
      badge: 'Admin Console',
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      icon: ShieldAlert,
      iconColor: 'text-rose-400',
      gradientBg: 'from-rose-500 to-red-600',
      keywords: 'admin panel coins transfer payment verification approval',
      onClick: () => handleSelectPage('admin'),
    },
  ];

  const filteredItems = gamingSystems.filter((item) => {
    const query = searchFilter.toLowerCase().trim();
    if (!query) return true;
    return (
      item.title.toLowerCase().includes(query) ||
      item.subtitle.toLowerCase().includes(query) ||
      item.keywords.toLowerCase().includes(query)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fadeIn">
      {/* Click outside backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-950 border-2 border-amber-500/50 rounded-3xl shadow-2xl flex flex-col overflow-hidden z-10">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-indigo-950/70 to-slate-950 border-b border-amber-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <IoisOfficialLogo size={44} variant="badge" className="shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-xl font-black text-white leading-snug break-words">
                  IOIS GAMING MENU
                </h3>
                <span className="bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full">
                  100% Gaming Only
                </span>
              </div>
              <p className="text-slate-300 text-xs mt-0.5 leading-snug break-words">
                गेम्स, लाइव वॉइस रूम, कॉइन्स मार्केट व एडमिन कंट्रोल सीधे खोलें
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition cursor-pointer shrink-0"
            title="बंद करें"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 bg-slate-900/80 border-b border-slate-800">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="गेम, वॉइस रूम, कॉइन्स या एडमिन पैनल खोजें..."
              className="w-full bg-slate-950 border border-slate-700 rounded-2xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition shadow-inner"
            />
            {searchFilter && (
              <button
                type="button"
                onClick={() => setSearchFilter('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Gaming Systems Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 max-h-[62vh] space-y-3">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 rounded-2xl border border-slate-800 space-y-2">
              <p className="text-slate-400 text-xs">
                &quot;{searchFilter}&quot; से संबंधित कोई गेमिंग सिस्टम नहीं मिला।
              </p>
              <button
                type="button"
                onClick={() => setSearchFilter('')}
                className="text-amber-400 text-xs font-bold hover:underline cursor-pointer"
              >
                सभी गेम्स विकल्प दिखाएं
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {filteredItems.map((item, idx) => {
                const Icon = item.icon;
                const isCurrent = currentPage === item.id && idx === 0;
                return (
                  <button
                    key={`${item.title}-${idx}`}
                    type="button"
                    onClick={item.onClick}
                    className={`w-full p-3.5 sm:p-4 rounded-2xl text-left transition-all duration-200 flex items-start justify-between gap-3 border group cursor-pointer ${
                      isCurrent
                        ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/30'
                        : 'bg-slate-900/80 hover:bg-slate-800/90 border-slate-800 hover:border-amber-500/40 hover:shadow-lg'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${item.gradientBg} p-0.5 shadow-md shrink-0`}>
                        <div className="w-full h-full rounded-2xl bg-slate-950 flex items-center justify-center">
                          <Icon className={`w-5 h-5 ${item.iconColor}`} />
                        </div>
                      </div>

                      <div className="min-w-0 space-y-1">
                        <h4 className="text-xs sm:text-sm font-black text-white group-hover:text-amber-300 transition leading-snug break-words">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed break-words">
                          {item.subtitle}
                        </p>
                        <div className="pt-1">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                            {item.badge}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 pt-2 text-slate-500 group-hover:text-amber-400 transition">
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-emerald-300 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>IOIS GAMING INDIA — Live Games &amp; Voice Club</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition cursor-pointer"
          >
            बंद करें
          </button>
        </div>
      </div>
    </div>
  );
};
