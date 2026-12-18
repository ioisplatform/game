import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Camera,
  Check,
  ChevronRight,
  Compass,
  Copy,
  Crown,
  Eye,
  FileText,
  Gift,
  Globe,
  HelpCircle,
  Home,
  Lock,
  LogOut,
  MapPin,
  MessageSquarePlus,
  Mic,
  PenTool,
  Plus,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ECOSYSTEM_SHOP_ITEMS,
  HELP_FAQ_ARTICLES,
  INVITE_REWARD_TIERS,
} from '../../data/ioisEcosystemCatalog';
import {
  claimInviteTierApi,
  equipShopItemApi,
  redeemInviteCodeApi,
  submitContributionApi,
  submitFeedbackApi,
  updateParentalApi,
  updatePrivacyApi,
} from '../../services/ecosystemClient';
import {
  ContributionSubmissionRecord,
  FeedbackTicket,
  GamerProgressClient,
  HelpFaqArticle,
  InviteTierReward,
  LeaderboardEntryClient,
  PrivacySettingsData,
} from '../../types/playHub';
import { UserProfile } from '../../types';
import { IoisCoin3D } from './IoisCoin3D';
import { AnimatedCounterTicker } from './AnimatedCounterTicker';
import { soundFx } from '../../utils/soundFx';

type MeSubScreen =
  | null
  | 'play_show'
  | 'stats'
  | 'visitors'
  | 'invite'
  | 'contributions'
  | 'language'
  | 'parental'
  | 'help_feedback'
  | 'security_center'
  | 'settings'
  | 'privacy';

interface MeAccountHubProps {
  currentUser: UserProfile;
  playerStats: GamerProgressClient | null;
  leaderboard: LeaderboardEntryClient[];
  inviteTiers: InviteTierReward[];
  helpFaq: HelpFaqArticle[];
  feedbackTickets: FeedbackTicket[];
  contributionsLog: ContributionSubmissionRecord[];
  onStatsUpdated: (next: GamerProgressClient) => void;
  onFeedbackUpdated: (next: FeedbackTicket[]) => void;
  onContributionsUpdated: (next: ContributionSubmissionRecord[]) => void;
  onOpenVip: () => void;
  onOpenShop: () => void;
  onOpenMyHome: () => void;
  onOpenBadges: () => void;
  onOpenGiftWall: () => void;
  onOpenEditProfile: () => void;
  onOpenMoments: () => void;
  onOpenCoinsMarket?: () => void;
  onLogout: () => void;
  onSwitchAccount?: () => void;
}

export const MeAccountHub: React.FC<MeAccountHubProps> = ({
  currentUser,
  playerStats,
  inviteTiers,
  helpFaq,
  feedbackTickets,
  contributionsLog,
  onStatsUpdated,
  onFeedbackUpdated,
  onContributionsUpdated,
  onOpenVip,
  onOpenShop,
  onOpenMyHome,
  onOpenBadges,
  onOpenGiftWall,
  onOpenEditProfile,
  onOpenMoments,
  onOpenCoinsMarket,
  onLogout,
  onSwitchAccount,
}) => {
  const [subScreen, setSubScreen] = useState<MeSubScreen>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  // Invite states
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Contributions states
  const [contribCat, setContribCat] = useState<ContributionSubmissionRecord['category']>('whos_spy');
  const [contribPrimary, setContribPrimary] = useState('');
  const [contribSecondary, setContribSecondary] = useState('');

  // Parental states
  const [pinInput, setPinInput] = useState('');

  // Help & Feedback states
  const [faqQuery, setFaqQuery] = useState('');
  const [fbCategory, setFbCategory] = useState<FeedbackTicket['category']>('Suggestion');
  const [fbSubject, setFbSubject] = useState('');
  const [fbDetails, setFbDetails] = useState('');

  // Settings / Notify local prefs
  const [notifySound, setNotifySound] = useState(true);
  const [notifyVibrate, setNotifyVibrate] = useState(true);
  const [chatBgTheme, setChatBgTheme] = useState<'Classic Light' | 'Starry Night' | 'Sakura'>('Starry Night');
  const [cacheClearedMsg, setCacheClearedMsg] = useState('');

  const uid = currentUser.userId || '';
  const level = playerStats?.level || 1;
  const xp = playerStats?.xp || 0;
  const xpPct = Math.min(100, Math.round((xp % 200) / 2));

  const privacy: PrivacySettingsData = playerStats?.privacySettings || {
    showOnlineStatus: true,
    showStats: true,
    showVoiceRoomStatus: true,
    showLocation: true,
    doNotRecommend: false,
    disablePostSharing: false,
    requireGroupApproval: false,
    vipIncognitoVisit: false,
    vipHideRecentGifts: false,
    vipHideGuardianBoard: false,
    blockedUserIds: [],
  };

  const parental = playerStats?.parentalControl || {
    enabled: false,
    hasPin: false,
    restrictRooms: false,
    restrictMoments: false,
    restrictChurch: false,
    restrictFamily: false,
    restrict18Plus: false,
  };

  const filteredFaq = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    const list = helpFaq.length > 0 ? helpFaq : HELP_FAQ_ARTICLES;
    if (!q) return list;
    return list.filter(
      (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [faqQuery, helpFaq]);

  const ownedDecorationItems = useMemo(() => {
    const owned = new Set(playerStats?.ownedItems || []);
    return ECOSYSTEM_SHOP_ITEMS.filter((i) => owned.has(i.id) && i.equipSlot);
  }, [playerStats?.ownedItems]);

  const handlePrivacyToggle = async (key: keyof PrivacySettingsData, val: boolean) => {
    if (!uid || busy) return;
    setBusy(true);
    try {
      const res = await updatePrivacyApi(uid, { [key]: val });
      if (res.success && res.progress) {
        onStatsUpdated(res.progress);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLanguageChange = async (lang: string) => {
    if (!uid || busy) return;
    setBusy(true);
    try {
      const res = await updatePrivacyApi(uid, {}, lang);
      if (res.success && res.progress) {
        onStatsUpdated(res.progress);
        setNotice({ text: `🌐 भाषा अपडेट हुई: ${lang === 'hi' ? 'हिन्दी' : 'English'}`, ok: true });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const action = parental.enabled ? 'verify_disable' : 'set_pin';
      const res = await updateParentalApi(uid, action, { pin: pinInput });
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        setPinInput('');
        setNotice({
          text: res.message || (action === 'verify_disable' ? 'Parental Control बंद किया गया।' : 'Parental PIN सक्रिय!'),
          ok: true,
        });
      } else {
        setNotice({ text: res.error || 'PIN त्रुटि।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleParentalToggle = async (key: string, val: boolean) => {
    if (!uid || busy) return;
    setBusy(true);
    try {
      const res = await updateParentalApi(uid, 'update', { toggles: { [key]: val } });
      if (res.success && res.progress) onStatsUpdated(res.progress);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await submitContributionApi(uid, contribCat, contribPrimary, contribSecondary);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        if (res.contributionsLog) onContributionsUpdated(res.contributionsLog);
        setContribPrimary('');
        setContribSecondary('');
        setNotice({ text: res.message || 'योगदान सबमिट हुआ!', ok: true });
      } else {
        setNotice({ text: res.error || 'सबमिट विफल।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await submitFeedbackApi(uid, fbCategory, fbSubject, fbDetails);
      if (res.success) {
        soundFx.win();
        if (res.feedbackTickets) onFeedbackUpdated(res.feedbackTickets);
        setFbSubject('');
        setFbDetails('');
        setNotice({ text: '📩 आपका फ़ीडबैक सफलतापूर्वक सबमिट हो गया!', ok: true });
      } else {
        setNotice({ text: res.error || 'सबमिट विफल।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleClaimInvite = async (tier: number) => {
    if (!uid || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await claimInviteTierApi(uid, tier);
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        setNotice({ text: `🎁 Invite Tier ${tier}: +${res.rewardCoins} IOIS Coins मिले!`, ok: true });
      } else {
        setNotice({ text: res.error || 'अभी योग्य नहीं हैं।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !inviteCodeInput.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await redeemInviteCodeApi(uid, inviteCodeInput.trim());
      if (res.success && res.progress) {
        soundFx.win();
        onStatsUpdated(res.progress);
        setInviteCodeInput('');
        setNotice({ text: res.message || '+80 IOIS Coins रिडीम हुए!', ok: true });
      } else {
        setNotice({ text: res.error || 'अमान्य कोड।', ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  const menuRows: Array<{
    id: string;
    label: string;
    badge?: string;
    icon: React.ReactNode;
    color: string;
    onClick: () => void;
  }> = [
    {
      id: 'moments',
      label: 'Moments',
      badge: `${(playerStats?.moments || []).length}`,
      icon: <Camera className="w-4 h-4" />,
      color: 'text-sky-500 bg-sky-50',
      onClick: onOpenMoments,
    },
    {
      id: 'stats',
      label: 'Stats & Gift Wall',
      badge: `Lv.${level}`,
      icon: <TrendingUp className="w-4 h-4" />,
      color: 'text-indigo-500 bg-indigo-50',
      onClick: () => setSubScreen('stats'),
    },
    {
      id: 'visitors',
      label: 'Visitors',
      badge: `${currentUser.profileViews || 0}`,
      icon: <Eye className="w-4 h-4" />,
      color: 'text-emerald-500 bg-emerald-50',
      onClick: () => setSubScreen('visitors'),
    },
    {
      id: 'invite',
      label: 'Invite Friends',
      badge: 'Earn gift',
      icon: <UserPlus className="w-4 h-4" />,
      color: 'text-rose-500 bg-rose-50',
      onClick: () => setSubScreen('invite'),
    },
    {
      id: 'badge',
      label: 'Badge & Title Showroom',
      badge: `${playerStats?.badgePoints || 0} pts`,
      icon: <Award className="w-4 h-4" />,
      color: 'text-amber-500 bg-amber-50',
      onClick: onOpenBadges,
    },
    {
      id: 'contributions',
      label: 'Contributions',
      badge: '+5 IOIS',
      icon: <PenTool className="w-4 h-4" />,
      color: 'text-purple-500 bg-purple-50',
      onClick: () => setSubScreen('contributions'),
    },
    {
      id: 'language',
      label: 'Language',
      badge: playerStats?.languagePref === 'hi' ? 'हिन्दी' : 'English',
      icon: <Globe className="w-4 h-4" />,
      color: 'text-cyan-600 bg-cyan-50',
      onClick: () => setSubScreen('language'),
    },
    {
      id: 'parental',
      label: 'Parental control mode',
      badge: parental.enabled ? 'ON 🔒' : 'OFF',
      icon: <Lock className="w-4 h-4" />,
      color: 'text-orange-500 bg-orange-50',
      onClick: () => setSubScreen('parental'),
    },
    {
      id: 'help_feedback',
      label: 'Help & Feedback',
      icon: <HelpCircle className="w-4 h-4" />,
      color: 'text-teal-600 bg-teal-50',
      onClick: () => setSubScreen('help_feedback'),
    },
    {
      id: 'security_center',
      label: 'Security Center',
      badge: parental.enabled ? 'Protected' : 'Tips',
      icon: <Shield className="w-4 h-4" />,
      color: 'text-blue-600 bg-blue-50',
      onClick: () => setSubScreen('security_center'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4" />,
      color: 'text-slate-600 bg-slate-100',
      onClick: () => setSubScreen('settings'),
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto pb-24 px-3 sm:px-4 pt-3 space-y-4">
      {/* Profile Hero Header Card */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={onOpenEditProfile}
            className="flex items-center gap-3.5 text-left group min-w-0 flex-1"
          >
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 p-0.5 shrink-0 shadow">
              <div className="w-full h-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center text-xl font-black text-slate-700">
                {currentUser.photoUrl ? (
                  <img src={currentUser.photoUrl} alt={currentUser.fullName} className="w-full h-full object-cover" />
                ) : (
                  (currentUser.fullName || 'U').slice(0, 1)
                )}
              </div>
              {(playerStats?.vipLevel || 0) > 0 && (
                <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9px] font-black shadow">
                  VIP {playerStats?.vipLevel}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black text-slate-900 leading-snug break-words group-hover:text-sky-600 transition">
                  {playerStats?.fullName || currentUser.fullName}
                </h2>
                {playerStats?.activeTitle && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                    {playerStats.activeTitle}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 font-semibold mt-0.5 flex items-center gap-2">
                <span>ID: {uid}</span>
                <span>·</span>
                <span className="text-sky-600 font-bold">Edit Profile ›</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-sky-500 text-white tabular-nums">
                  Lv.{level}
                </span>
                <div className="flex-1 max-w-[180px] h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-sky-400 to-indigo-500" style={{ width: `${xpPct}%` }} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                  <AnimatedCounterTicker value={xp} suffix=" XP" deltaClassName="text-violet-600" />
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (onOpenCoinsMarket ? onOpenCoinsMarket() : onOpenShop())}
            className="flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 tabular-nums cursor-pointer transition text-left"
            title="IOIS Coins Buy / Sell / Exchange Wallet"
          >
            <div className="flex items-center gap-1.5">
              <IoisCoin3D variant="gold" size={20} />
              <div>
                <div className="text-[9px] font-bold text-amber-700 uppercase">Gold</div>
                <div className="text-xs font-black text-slate-900">
                  <AnimatedCounterTicker
                    value={playerStats?.coins || 0}
                    coinTier="gold"
                    isReady={Boolean(playerStats)}
                    deltaClassName="text-amber-600"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 pl-2 border-l border-amber-200">
              <IoisCoin3D variant="silver" size={20} />
              <div>
                <div className="text-[9px] font-bold text-slate-600 uppercase">Silver</div>
                <div className="text-xs font-black text-slate-900">
                  <AnimatedCounterTicker
                    value={playerStats?.silverCoins ?? 0}
                    coinTier="silver"
                    isReady={Boolean(playerStats)}
                    deltaClassName="text-slate-600"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 pl-2 border-l border-amber-200">
              <IoisCoin3D variant="diamond" size={20} />
              <div>
                <div className="text-[9px] font-bold text-sky-700 uppercase">Diamond</div>
                <div className="text-xs font-black text-slate-900">
                  <AnimatedCounterTicker
                    value={playerStats?.diamondCoins ?? 0}
                    coinTier="diamond"
                    isReady={Boolean(playerStats)}
                    deltaClassName="text-sky-600"
                  />
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* 4 Hero Quick Tiles: VIP Center | Shop | Buy/Sell Coins | My Home */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3 mt-4 pt-4 border-t border-slate-100">
          {[
            { label: 'VIP Center', icon: '👑', grad: 'from-amber-100 to-orange-100 text-amber-800', onClick: onOpenVip },
            { label: 'Shop', icon: '🛍️', grad: 'from-sky-100 to-indigo-100 text-indigo-800', onClick: onOpenShop },
            {
              label: 'Buy / Sell',
              icon: '🪙',
              grad: 'from-emerald-100 to-teal-100 text-emerald-800',
              onClick: () => (onOpenCoinsMarket ? onOpenCoinsMarket() : setSubScreen('play_show')),
            },
            { label: 'My Home', icon: '🏡', grad: 'from-rose-100 to-pink-100 text-rose-800', onClick: onOpenMyHome },
          ].map((tile) => (
            <button
              key={tile.label}
              onClick={tile.onClick}
              className="min-h-[72px] rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 p-2 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tile.grad} flex items-center justify-center text-xl shadow-xs`}>
                {tile.icon}
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">{tile.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Menu List Rows */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
        {menuRows.map((row) => (
          <button
            key={row.id}
            onClick={row.onClick}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${row.color}`}>
                {row.icon}
              </div>
              <span className="text-sm font-bold text-slate-800">{row.label}</span>
            </div>
            <div className="flex items-center gap-2">
              {row.badge && (
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200/70">
                  {row.badge}
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>
        ))}
      </div>

      {/* Sub-screen Modal Drawer */}
      {subScreen && (
        <div className="fixed inset-0 z-[92] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-slate-900">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-black text-slate-900 capitalize">
                {subScreen.replace('_', ' ')}
              </h3>
              <button
                onClick={() => {
                  setSubScreen(null);
                  setNotice(null);
                }}
                className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {notice && (
              <div
                className={`mx-4 mt-3 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between ${
                  notice.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                <span>{notice.text}</span>
                <button onClick={() => setNotice(null)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {subScreen === 'play_show' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold opacity-85">PLAY Show Studio</div>
                      <h4 className="text-lg font-black">Frames, Mounts & Voice FX</h4>
                    </div>
                    <button
                      onClick={() => {
                        setSubScreen(null);
                        onOpenShop();
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-white text-slate-950 text-xs font-black"
                    >
                      Open Shop
                    </button>
                  </div>
                  {ownedDecorationItems.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8">
                      अभी कोई डेकोरेशन आइटम अनलॉक नहीं है — IOIS Shop से Frame या Mount खरीदें!
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {ownedDecorationItems.map((item) => (
                        <div key={item.id} className="rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-2xl">{item.icon}</span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold leading-snug break-words">{item.name}</div>
                              <div className="text-[10px] text-slate-500">{item.subCategory}</div>
                            </div>
                          </div>
                          <button
                            onClick={async () => {
                              if (!item.equipSlot) return;
                              const res = await equipShopItemApi(uid, item.equipSlot, item.id);
                              if (res.success && res.progress) {
                                onStatsUpdated(res.progress);
                                setNotice({ text: `✨ ${item.name} पहना गया!`, ok: true });
                              }
                            }}
                            className="min-h-[34px] px-3 rounded-lg bg-indigo-600 text-white text-[11px] font-bold"
                          >
                            Equip
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {subScreen === 'stats' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-sky-300 font-bold uppercase tracking-wider">Active Levels & Rank</div>
                        <div className="text-lg font-black">Lv.{level} · {playerStats?.activeTitle || playerStats?.rankTitle || 'Rookie Gamer'}</div>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 text-xs font-black tabular-nums">
                        {xp} XP
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                      {[
                        { name: 'Wealth', pct: Math.min(100, Math.round(((playerStats?.coins || 0) / 10) + 25)) },
                        { name: 'Charm', pct: Math.min(100, Math.round(((playerStats?.charms || 0) * 2) + 20)) },
                        { name: 'Party', pct: Math.min(100, Math.round(((playerStats?.voiceMinutes || 0) * 3) + 20)) },
                        { name: 'Games', pct: Math.min(100, Math.round(((playerStats?.wins || 0) * 10) + 25)) },
                        { name: 'Badges', pct: Math.min(100, Math.round(((playerStats?.badgePoints || 0) * 2) + 15)) },
                      ].map((axis) => (
                        <div key={axis.name} className="bg-white/10 rounded-xl p-2">
                          <div className="text-sky-200 font-bold leading-tight break-words">{axis.name}</div>
                          <div className="text-xs font-black text-white mt-0.5 tabular-nums">{axis.pct}%</div>
                          <div className="h-1 bg-white/15 rounded-full mt-1 overflow-hidden">
                            <div className="h-full bg-amber-400" style={{ width: `${axis.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
                    {[
                      { label: 'Games Played', val: playerStats?.gamesPlayed || 0 },
                      { label: 'Wins', val: playerStats?.wins || 0 },
                      { label: 'Charms', val: playerStats?.charms || 0 },
                      { label: 'Voice Minutes', val: playerStats?.voiceMinutes || 0 },
                      { label: 'Gift Wall Stars', val: `${playerStats?.giftWallStars || 0}/201 ★` },
                      { label: 'Badge Points', val: playerStats?.badgePoints || 0 },
                    ].map((s) => (
                      <div key={s.label} className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
                        <div className="text-[11px] font-bold text-slate-500">{s.label}</div>
                        <div className="text-lg font-black text-slate-900 mt-0.5">{s.val}</div>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setSubScreen(null);
                      onOpenGiftWall();
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white text-xs font-black"
                  >
                    Open Full 67-Gift Wall Drawer
                  </button>
                </div>
              )}

              {subScreen === 'visitors' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-sky-700">Total Profile Visitors</div>
                      <div className="text-2xl font-black text-slate-900 tabular-nums">
                        {currentUser.profileViews || 0} Views
                      </div>
                    </div>
                    <Eye className="w-8 h-8 text-sky-500" />
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold">Incognito Visit Pass (VIP)</div>
                      <div className="text-xs text-slate-500">दूसरों की प्रोफाइल देखते समय आपका नाम छिपा रहेगा</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(privacy.vipIncognitoVisit)}
                      onChange={(e) => handlePrivacyToggle('vipIncognitoVisit', e.target.checked)}
                      className="w-5 h-5 accent-sky-600"
                    />
                  </div>
                </div>
              )}

              {subScreen === 'invite' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-white p-4 space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider opacity-90">Your Invite Code</div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-2xl font-black tracking-wider">{uid}</span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(uid);
                          setCopiedInvite(true);
                          setTimeout(() => setCopiedInvite(false), 1800);
                        }}
                        className="min-h-[40px] px-4 rounded-xl bg-white text-slate-950 text-xs font-black flex items-center gap-1.5"
                      >
                        <Copy className="w-4 h-4" />
                        {copiedInvite ? 'Copied!' : 'Copy Code'}
                      </button>
                    </div>
                    <p className="text-xs text-white/90">
                      Successful Invites: <strong>{playerStats?.referralCount || 0}</strong> · दोस्तों को इनवाइट करें और बोनस IOIS Coins जीतें!
                    </p>
                  </div>

                  {/* Bind Invite Code */}
                  {!playerStats?.redeemedInviteCode && (
                    <form onSubmit={handleRedeemCode} className="flex gap-2">
                      <input
                        value={inviteCodeInput}
                        onChange={(e) => setInviteCodeInput(e.target.value)}
                        placeholder="मित्र का Invite Code दर्ज करें (+80 IOIS Coins)"
                        className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-black"
                      >
                        Redeem
                      </button>
                    </form>
                  )}

                  {/* 5-Tier Ladder */}
                  <div className="space-y-2">
                    {(inviteTiers.length > 0 ? inviteTiers : INVITE_REWARD_TIERS).map((tier) => {
                      const claimed = (playerStats?.claimedReferralTiers || []).includes(tier.tier);
                      return (
                        <div
                          key={tier.tier}
                          className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs font-extrabold">{tier.rewardLabel}</div>
                            <div className="text-[11px] text-slate-500">
                              Reward: <strong className="text-amber-600">+{tier.rewardCoins} IOIS Coins</strong> · Need {tier.requiredInvites} Invites
                            </div>
                          </div>
                          <button
                            disabled={claimed || busy}
                            onClick={() => handleClaimInvite(tier.tier)}
                            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold ${
                              claimed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-400 text-slate-950'
                            }`}
                          >
                            {claimed ? 'Claimed' : 'Claim'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {subScreen === 'contributions' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-purple-50 border border-purple-200 p-3.5 text-xs text-purple-900">
                    🌟 नए शब्द, ड्रॉइंग वर्ड, गाने या Mic Grab प्रश्न योगदान करें — प्रति योगदान <strong>+5 IOIS Coins</strong> (अधिकतम 25/दिन)!
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'whos_spy', label: "Who's the Spy" },
                      { id: 'draw_guess', label: 'Guess Drawing' },
                      { id: 'upload_song', label: 'Upload Song' },
                      { id: 'mic_grab', label: 'Mic Grab Q&A' },
                    ].map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setContribCat(c.id as any)}
                        className={`min-h-[40px] px-2.5 rounded-xl text-xs font-bold border ${
                          contribCat === c.id
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleSubmitContribution} className="space-y-3">
                    <input
                      required
                      value={contribPrimary}
                      onChange={(e) => setContribPrimary(e.target.value)}
                      placeholder={
                        contribCat === 'whos_spy'
                          ? 'Civilian Word (उदा. चाय)'
                          : contribCat === 'draw_guess'
                          ? 'Drawing Word (उदा. ताजमहल)'
                          : contribCat === 'upload_song'
                          ? 'Song Title (उदा. तुम ही हो)'
                          : 'Mic Grab Question / Lyrics Line'
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-xs"
                    />
                    <input
                      value={contribSecondary}
                      onChange={(e) => setContribSecondary(e.target.value)}
                      placeholder={
                        contribCat === 'whos_spy'
                          ? 'Spy Word (उदा. कॉफ़ी)'
                          : contribCat === 'draw_guess'
                          ? 'Category Hint (उदा. इमारत)'
                          : contribCat === 'upload_song'
                          ? 'Singer / Artist Name'
                          : 'Answer / Correct Line'
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-[44px] rounded-xl bg-purple-600 text-white text-xs font-black hover:bg-purple-700"
                    >
                      {busy ? 'Submitting...' : 'Submit Contribution (+5 IOIS Coins)'}
                    </button>
                  </form>

                  {contributionsLog.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold text-slate-500">Your Recent Contributions</div>
                      {contributionsLog.slice(0, 6).map((c) => (
                        <div key={c.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs flex justify-between">
                          <span>
                            <strong>[{c.category}]</strong> {c.primaryText} {c.secondaryText ? `→ ${c.secondaryText}` : ''}
                          </span>
                          <span className="text-amber-600 font-bold">+{c.rewardCoins} IOIS</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {subScreen === 'language' && (
                <div className="space-y-2.5">
                  {[
                    { code: 'en', label: 'English (International)', sub: 'Default UI & English game prompts' },
                    { code: 'hi', label: 'हिन्दी (भारत)', sub: 'Hindi menus, KBC & Vedic guidance' },
                  ].map((l) => {
                    const active = (playerStats?.languagePref || 'en') === l.code;
                    return (
                      <button
                        key={l.code}
                        onClick={() => handleLanguageChange(l.code)}
                        className={`w-full min-h-[60px] p-4 rounded-2xl border flex items-center justify-between text-left ${
                          active ? 'bg-sky-50 border-sky-500' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-extrabold">{l.label}</div>
                          <div className="text-xs text-slate-500">{l.sub}</div>
                        </div>
                        {active && <Check className="w-5 h-5 text-sky-600" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {subScreen === 'parental' && (
                <div className="space-y-4">
                  <form onSubmit={handleSetPin} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                    <div className="text-sm font-extrabold">
                      {parental.enabled ? '🔒 Parental Control Active' : 'Enable Parental Control Mode'}
                    </div>
                    <p className="text-xs text-slate-500">
                      4-अंकों का PIN सेट करें ताकि Voice Rooms, Moments, Church या Family सुरक्षा लॉक हो सके।
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        required
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="4-Digit PIN"
                        className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm tracking-widest"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-xs font-black"
                      >
                        {parental.enabled ? 'Verify & Turn OFF' : 'Set PIN & Turn ON'}
                      </button>
                    </div>
                  </form>

                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                    {[
                      { key: 'restrictRooms', label: 'Restrict Voice Rooms Access' },
                      { key: 'restrictMoments', label: 'Restrict Public Moments Feed' },
                      { key: 'restrictChurch', label: 'Restrict Mysterious Church' },
                      { key: 'restrictFamily', label: 'Restrict Family Club Chat' },
                    ].map((row) => (
                      <label key={row.key} className="p-3.5 flex items-center justify-between cursor-pointer">
                        <span className="text-xs font-bold">{row.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean((parental as any)[row.key])}
                          onChange={(e) => handleParentalToggle(row.key, e.target.checked)}
                          className="w-5 h-5 accent-orange-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {subScreen === 'help_feedback' && (
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={faqQuery}
                      onChange={(e) => setFaqQuery(e.target.value)}
                      placeholder="FAQ खोजें (VIP, Church, Coins, Bingo)..."
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {filteredFaq.map((f) => (
                      <div key={f.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                        <div className="text-xs font-extrabold">{f.question}</div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{f.answer}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSubmitFeedback} className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                    <div className="text-xs font-extrabold">Send Feedback / Report Issue</div>
                    <select
                      value={fbCategory}
                      onChange={(e) => setFbCategory(e.target.value as any)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
                    >
                      <option value="Suggestion">Suggestion</option>
                      <option value="Bug">Bug Report</option>
                      <option value="Account">Account Issue</option>
                      <option value="Payment">IOIS Coins / Payment</option>
                      <option value="Report">Report User</option>
                    </select>
                    <input
                      value={fbSubject}
                      onChange={(e) => setFbSubject(e.target.value)}
                      placeholder="Subject"
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
                    />
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      value={fbDetails}
                      onChange={(e) => setFbDetails(e.target.value)}
                      placeholder="अपना संदेश विस्तार से लिखें..."
                      className="w-full p-3 rounded-xl border border-slate-300 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-[42px] rounded-xl bg-teal-600 text-white text-xs font-black"
                    >
                      Submit Feedback
                    </button>
                  </form>

                  {feedbackTickets.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-slate-500">Ticket History</div>
                      {feedbackTickets.map((t) => (
                        <div key={t.id} className="rounded-xl bg-slate-50 p-2.5 text-xs flex justify-between">
                          <span className="font-bold">[{t.category}] {t.subject}</span>
                          <span className="text-emerald-600 font-bold">{t.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {subScreen === 'security_center' && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4">
                    <div className="text-xs font-bold uppercase opacity-80">IOIS Safety & Trust Shield</div>
                    <h4 className="text-lg font-black mt-0.5">IOIS Security Center</h4>
                    <p className="text-xs text-blue-100 mt-1">
                      सुरक्षित गेमिंग, प्राइवेसी नियंत्रण और फ्रॉड सुरक्षा गाइड।
                    </p>
                  </div>
                  {[
                    {
                      title: '1. Youth & Parental Mode Protection',
                      desc: '18 वर्ष से कम खिलाड़ियों के लिए Parental Control PIN द्वारा Voice Rooms और Church लॉक किए जा सकते हैं।',
                      action: 'Configure PIN',
                      onClick: () => setSubScreen('parental'),
                    },
                    {
                      title: '2. Official IOIS Coins Safety',
                      desc: 'केवल ऑफिशियल IOIS Coins Shop से रिचार्ज करें। किसी अनजान व्यक्ति को UPI, OTP या पासवर्ड न भेजें।',
                      action: 'Open Official Shop',
                      onClick: () => {
                        setSubScreen(null);
                        onOpenShop();
                      },
                    },
                    {
                      title: '3. Privacy & Stranger Protection',
                      desc: 'Online Status, Location और Recent Gifts को Privacy Settings से नियंत्रित करें।',
                      action: 'Privacy Settings',
                      onClick: () => setSubScreen('privacy'),
                    },
                    {
                      title: '4. Report & Block Misconduct',
                      desc: 'किसी भी संदिग्ध यूज़र या रूम की तुरंत Help & Feedback के माध्यम से रिपोर्ट करें।',
                      action: 'Report User',
                      onClick: () => setSubScreen('help_feedback'),
                    },
                  ].map((card) => (
                    <div key={card.title} className="rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900">{card.title}</div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{card.desc}</p>
                      </div>
                      <button
                        onClick={card.onClick}
                        className="min-h-[36px] px-3 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-black shrink-0"
                      >
                        {card.action}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {subScreen === 'settings' && (
                <div className="space-y-4">
                  {/* Notifications & General */}
                  <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100">
                    <label className="p-3.5 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold flex items-center gap-2">
                        <Bell className="w-4 h-4 text-sky-500" /> Message Notification Sound
                      </span>
                      <input
                        type="checkbox"
                        checked={notifySound}
                        onChange={(e) => setNotifySound(e.target.checked)}
                        className="w-5 h-5 accent-sky-600"
                      />
                    </label>
                    <label className="p-3.5 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold">Notification Vibration</span>
                      <input
                        type="checkbox"
                        checked={notifyVibrate}
                        onChange={(e) => setNotifyVibrate(e.target.checked)}
                        className="w-5 h-5 accent-sky-600"
                      />
                    </label>
                    <button
                      onClick={() => setSubScreen('privacy')}
                      className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50"
                    >
                      <span className="text-xs font-bold flex items-center gap-2">
                        <Shield className="w-4 h-4 text-emerald-500" /> Privacy & Blacklists
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                    <div className="p-3.5 flex items-center justify-between">
                      <span className="text-xs font-bold">Chat Background</span>
                      <select
                        value={chatBgTheme}
                        onChange={(e) => setChatBgTheme(e.target.value as any)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold"
                      >
                        <option value="Classic Light">Classic Light</option>
                        <option value="Starry Night">Starry Night</option>
                        <option value="Sakura">Sakura</option>
                      </select>
                    </div>
                    <button
                      onClick={() => {
                        setCacheClearedMsg('🧹 Cache cleared (0.4 MB freed)');
                      }}
                      className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50"
                    >
                      <span className="text-xs font-bold flex items-center gap-2">
                        <Trash2 className="w-4 h-4 text-amber-500" /> Clear Cache
                      </span>
                      <span className="text-[11px] text-slate-500">{cacheClearedMsg || 'Tap to clean'}</span>
                    </button>
                  </div>

                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 flex items-center justify-between">
                    <span className="flex items-center gap-2 font-bold">
                      <FileText className="w-4 h-4 text-slate-500" /> About IOIS GAMING INDIA
                    </span>
                    <span className="font-semibold">v2026.12 · Terms & Privacy</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {onSwitchAccount && (
                      <button
                        onClick={onSwitchAccount}
                        className="min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold"
                      >
                        Switch Account
                      </button>
                    )}
                    <button
                      onClick={onLogout}
                      className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 sm:col-span-1"
                    >
                      <LogOut className="w-4 h-4" /> Log Out
                    </button>
                  </div>
                </div>
              )}

              {subScreen === 'privacy' && (
                <div className="space-y-3">
                  {[
                    { key: 'showOnlineStatus', label: 'Show Online Status' },
                    { key: 'showStats', label: 'Show Profile Stats' },
                    { key: 'showVoiceRoomStatus', label: 'Show Voice Room Presence' },
                    { key: 'showLocation', label: 'Show City / Nearby Location' },
                    { key: 'disablePostSharing', label: 'Disable Post Sharing' },
                    { key: 'requireGroupApproval', label: 'Require Group Join Approval' },
                    { key: 'vipHideRecentGifts', label: 'Hide Recent Gifts (VIP)' },
                    { key: 'vipHideGuardianBoard', label: 'Hide Guardian Board (VIP)' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-xs font-bold">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean((privacy as any)[item.key])}
                        onChange={(e) =>
                          handlePrivacyToggle(item.key as keyof PrivacySettingsData, e.target.checked)
                        }
                        className="w-5 h-5 accent-sky-600"
                      />
                    </label>
                  ))}
                  <button
                    onClick={() => setSubScreen('settings')}
                    className="w-full min-h-[42px] rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    Back to Settings
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface DiscoverHubPanelProps {
  leaderboard: LeaderboardEntryClient[];
  onOpenMoments: () => void;
  onOpenChurch: () => void;
  onOpenFamily: () => void;
  onSelectPlayer: (player: LeaderboardEntryClient) => void;
}

export const DiscoverHubPanel: React.FC<DiscoverHubPanelProps> = ({
  leaderboard,
  onOpenMoments,
  onOpenChurch,
  onOpenFamily,
  onSelectPlayer,
}) => {
  const [nearbyCityFilter, setNearbyCityFilter] = useState<'all' | 'online'>('all');

  const nearbyPlayers = useMemo(() => {
    return leaderboard
      .filter((p) => (nearbyCityFilter === 'online' ? p.online !== false : true))
      .slice(0, 12);
  }, [leaderboard, nearbyCityFilter]);

  return (
    <div className="w-full max-w-4xl mx-auto pb-24 px-3 sm:px-4 pt-3 space-y-4">
      {/* Moments Hero Card + 3 Quick Action Tiles (Church, Family, Nearby) */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-sky-500" />
              Discover IOIS World
            </h2>
            <p className="text-xs text-slate-500">Moments, Mysterious Church, Family Club & Nearby Players</p>
          </div>
          <button
            onClick={onOpenMoments}
            className="min-h-[40px] px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
          >
            <Camera className="w-4 h-4" /> Post Moment
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            onClick={onOpenChurch}
            className="min-h-[82px] rounded-2xl bg-gradient-to-br from-rose-50 to-pink-100 border border-pink-200 p-3 flex flex-col items-center justify-center gap-1.5 hover:brightness-95 transition"
          >
            <span className="text-2xl">💒</span>
            <span className="text-xs font-extrabold text-rose-900">Church</span>
          </button>
          <button
            onClick={onOpenFamily}
            className="min-h-[82px] rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 border border-orange-200 p-3 flex flex-col items-center justify-center gap-1.5 hover:brightness-95 transition"
          >
            <span className="text-2xl">🏰</span>
            <span className="text-xs font-extrabold text-orange-900">Family</span>
          </button>
          <button
            onClick={() => setNearbyCityFilter((prev) => (prev === 'all' ? 'online' : 'all'))}
            className="min-h-[82px] rounded-2xl bg-gradient-to-br from-sky-50 to-cyan-100 border border-cyan-200 p-3 flex flex-col items-center justify-center gap-1.5 hover:brightness-95 transition"
          >
            <span className="text-2xl">📍</span>
            <span className="text-xs font-extrabold text-cyan-900">
              {nearbyCityFilter === 'online' ? 'Online Only' : 'Nearby'}
            </span>
          </button>
        </div>
      </div>

      {/* Nearby / Active Players Feed */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-sky-500" />
            Nearby & Active Friends ({nearbyPlayers.length})
          </h3>
          <button
            onClick={onOpenMoments}
            className="text-xs font-bold text-sky-600 hover:underline"
          >
            All Moments ›
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {nearbyPlayers.map((p, idx) => (
            <button
              key={p.userId}
              onClick={() => onSelectPlayer(p)}
              className="rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 p-3 flex items-center justify-between gap-3 text-left transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-bold text-slate-700">
                  {p.photoUrl ? (
                    <img src={p.photoUrl} alt={p.fullName} className="w-full h-full object-cover" />
                  ) : (
                    p.fullName.slice(0, 1)
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 leading-snug break-words flex items-center gap-1.5 flex-wrap">
                    <span>{p.fullName}</span>
                    {p.online !== false && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 leading-snug break-words mt-0.5">
                    Lv.{p.level} · {(idx + 1) * 1.4} km · {p.bio || 'Ready to play & voice chat!'}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700 shrink-0">
                Visit
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
