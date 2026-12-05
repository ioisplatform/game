import React, { useMemo, useState } from 'react';
import { UserProfile } from '../types';
import { PLANS } from '../data/plansData';
import { DownlineMemberInfo, getAllDownlinesRecursive } from '../services/userService';
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Filter,
  Layers,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';

const FALLBACK_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';

interface SuccessfulReferralsTabProps {
  user: UserProfile;
  allUsers: UserProfile[];
  isLoading?: boolean;
  onOpenPublicProfile?: (userOrHandle: UserProfile | string) => void;
  onOpenSponsorAddMember?: (planId?: number) => void;
  onCopyReferralLink?: () => void;
}

const formatDisplayDate = (iso?: string): string => {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
};

export const SuccessfulReferralsTab: React.FC<SuccessfulReferralsTabProps> = ({
  user,
  allUsers,
  isLoading = false,
  onOpenPublicProfile,
  onOpenSponsorAddMember,
  onCopyReferralLink,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'direct' | 'team'>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'highest_plan'>('newest');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // All approved (successful) referrals across direct & team levels
  const approvedReferrals = useMemo<DownlineMemberInfo[]>(() => {
    const downlines = getAllDownlinesRecursive(user.userId, allUsers);
    return downlines.filter((item) => item.user.paymentStatus === 'approved');
  }, [user.userId, allUsers]);

  // Summary counters
  const summary = useMemo(() => {
    let directCount = 0;
    let teamCount = 0;
    let totalCommission = 0;
    approvedReferrals.forEach((item) => {
      if (item.level === 1) {
        directCount += 1;
        totalCommission += item.instantPayout;
      } else {
        teamCount += 1;
        totalCommission += Math.round(item.instantPayout * 0.2);
      }
    });
    return {
      total: approvedReferrals.length,
      directCount,
      teamCount,
      totalCommission,
    };
  }, [approvedReferrals]);

  // Apply search, level, plan filters and sorting
  const filteredReferrals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = approvedReferrals.filter((item) => {
      if (levelFilter === 'direct' && item.level !== 1) return false;
      if (levelFilter === 'team' && item.level === 1) return false;
      if (planFilter !== 'all' && String(item.user.selectedPlanId) !== planFilter) return false;

      if (!q) return true;
      const nameMatch = (item.user.fullName || '').toLowerCase().includes(q);
      const idMatch = (item.user.userId || '').toLowerCase().includes(q);
      const unameMatch = (item.user.username || '').toLowerCase().includes(q);
      const planMatch = item.planName.toLowerCase().includes(q);
      return nameMatch || idMatch || unameMatch || planMatch;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'highest_plan') {
        if (b.planPrice !== a.planPrice) return b.planPrice - a.planPrice;
      }
      const timeA = new Date(a.user.verifiedAt || a.user.createdAt || 0).getTime() || 0;
      const timeB = new Date(b.user.verifiedAt || b.user.createdAt || 0).getTime() || 0;
      return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [approvedReferrals, searchQuery, levelFilter, planFilter, sortOrder]);

  // Pagination calculations
  const totalItems = filteredReferrals.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedItems = filteredReferrals.slice(startIndex, endIndex);

  const visiblePageNumbers = useMemo(() => {
    const pages: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push('ellipsis-left');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (safePage < totalPages - 2) pages.push('ellipsis-right');
    pages.push(totalPages);
    return pages;
  }, [totalPages, safePage]);

  const resetFilters = () => {
    setSearchQuery('');
    setLevelFilter('all');
    setPlanFilter('all');
    setSortOrder('newest');
    setCurrentPage(1);
  };

  const handleCopyAction = () => {
    if (onCopyReferralLink) {
      onCopyReferralLink();
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      const refHandle =
        (user.username && user.username.trim().replace(/^@/, '')) || user.userId;
      void navigator.clipboard.writeText(
        `${window.location.origin}/?s=${encodeURIComponent(refHandle)}`
      );
    }
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2200);
  };

  return (
    <div className="glass-card-gold p-4 sm:p-6 rounded-3xl border border-amber-500/35 space-y-5 animate-fadeIn">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>सफल रेफरल सूची (Successful Referrals)</span>
          </h3>
          <p className="text-xs text-slate-400">
            आपके द्वारा जोड़े गए सभी सत्यापित (Approved) सदस्यों का पूरा रिकॉर्ड — जुड़ने की तिथि, प्लान लेवल व इंसेंटिव सहित।
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleCopyAction}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedNotice ? 'लिंक कॉपी हुआ!' : 'रेफरल लिंक कॉपी'}</span>
          </button>
          {onOpenSponsorAddMember && (
            <button
              type="button"
              onClick={() => onOpenSponsorAddMember()}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer transition shadow-sm whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>नया सदस्य जोड़ें</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-[11px] font-bold text-slate-400">कुल सफल रेफरल</div>
          <div className="text-xl font-black text-emerald-400 font-mono tabular-nums mt-0.5">
            {summary.total}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-[11px] font-bold text-slate-400">डायरेक्ट (Level 1)</div>
          <div className="text-xl font-black text-amber-300 font-mono tabular-nums mt-0.5">
            {summary.directCount}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-[11px] font-bold text-slate-400">टीम नेटवर्क (Level 2+)</div>
          <div className="text-xl font-black text-sky-300 font-mono tabular-nums mt-0.5">
            {summary.teamCount}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-[11px] font-bold text-slate-400">अर्जित कुल इंसेंटिव</div>
          <div className="text-xl font-black text-emerald-300 font-mono tabular-nums mt-0.5">
            ₹{summary.totalCommission}
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-0 lg:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="सदस्य का नाम, User ID या @username खोजें..."
            aria-label="Search successful referrals"
            className="w-full h-10 bg-slate-950 border border-slate-700 focus:border-amber-400 text-white rounded-xl pl-10 pr-3.5 text-xs outline-none transition"
          />
        </div>

        {/* Segmented Level Filter + Plan & Sort Selects */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl"
            role="group"
            aria-label="Filter by referral level"
          >
            {[
              { id: 'all', label: `सभी (${summary.total})` },
              { id: 'direct', label: `Direct L1 (${summary.directCount})` },
              { id: 'team', label: `Team L2+ (${summary.teamCount})` },
            ].map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  setLevelFilter(lvl.id as 'all' | 'direct' | 'team');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                  levelFilter === lvl.id
                    ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
            <select
              value={planFilter}
              onChange={(e) => {
                setPlanFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by plan level"
              className="h-10 bg-slate-950 border border-slate-700 focus:border-amber-400 text-white rounded-xl px-3 text-xs font-semibold outline-none cursor-pointer"
            >
              <option value="all">सभी प्लान (Plan 01–07)</option>
              {PLANS.map((plan) => (
                <option key={plan.id} value={String(plan.id)}>
                  Plan 0{plan.id} · {plan.name} (₹{plan.price})
                </option>
              ))}
            </select>
          </div>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value as 'newest' | 'oldest' | 'highest_plan');
              setCurrentPage(1);
            }}
            aria-label="Sort referrals"
            className="h-10 bg-slate-950 border border-slate-700 focus:border-amber-400 text-white rounded-xl px-3 text-xs font-semibold outline-none cursor-pointer"
          >
            <option value="newest">नवीनतम पहले (Newest)</option>
            <option value="oldest">पुराने पहले (Oldest)</option>
            <option value="highest_plan">उच्चतम प्लान (Highest Plan)</option>
          </select>
        </div>
      </div>

      {/* Loading Skeleton State */}
      {isLoading && allUsers.length === 0 ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-14 rounded-xl bg-slate-900/80 border border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : approvedReferrals.length === 0 ? (
        /* Empty State: Zero Successful Referrals Yet */
        <div className="p-8 sm:p-10 rounded-2xl bg-slate-950/70 border border-dashed border-slate-700 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h4 className="text-sm sm:text-base font-black text-white">
              अभी तक कोई सत्यापित सफल रेफरल नहीं है
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              जब आपके रेफरल लिंक या स्पॉन्सर ID से जुड़ने वाले सदस्यों का पेमेंट वेरिफाई (Approved) हो जाएगा, तो उनका पूरा विवरण, जुड़ने की तारीख और प्लान लेवल यहाँ स्वतः दिखाई देगा।
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1 flex-wrap">
            <button
              type="button"
              onClick={handleCopyAction}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>रेफरल लिंक कॉपी करें</span>
            </button>
            {onOpenSponsorAddMember && (
              <button
                type="button"
                onClick={() => onOpenSponsorAddMember()}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer transition shadow"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>पहला सदस्य जोड़ें</span>
              </button>
            )}
          </div>
        </div>
      ) : totalItems === 0 ? (
        /* Empty State: Search / Filter Returned 0 Rows */
        <div className="p-8 rounded-2xl bg-slate-950/70 border border-dashed border-slate-700 text-center space-y-3">
          <p className="text-xs sm:text-sm font-bold text-slate-300">
            चुने गए फ़िल्टर या खोज के अनुसार कोई सफल रेफरल सदस्य नहीं मिला।
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer transition"
          >
            फ़िल्टर रीसेट करें
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-300 uppercase tracking-wider text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5 font-bold">#</th>
                  <th className="p-3.5 font-bold">सदस्य (Recruited Member)</th>
                  <th className="p-3.5 font-bold">प्लान व लेवल (Plan Level)</th>
                  <th className="p-3.5 font-bold">नेटवर्क स्तर</th>
                  <th className="p-3.5 font-bold">तिथियाँ (Dates)</th>
                  <th className="p-3.5 font-bold text-right">इंसेंटिव</th>
                  <th className="p-3.5 font-bold text-right">विवरण</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-950/40">
                {paginatedItems.map((item, idx) => {
                  const rowNum = startIndex + idx + 1;
                  const isDirect = item.level === 1;
                  const commission = isDirect
                    ? item.instantPayout
                    : Math.round(item.instantPayout * 0.2);
                  const joinedDate = formatDisplayDate(item.user.createdAt);
                  const verifiedDate = formatDisplayDate(item.user.verifiedAt || item.user.createdAt);

                  return (
                    <tr
                      key={item.user.userId}
                      className="hover:bg-slate-900/70 transition-colors"
                    >
                      <td className="p-3.5 font-mono tabular-nums text-slate-400 font-bold">
                        {rowNum}
                      </td>

                      {/* Member Identity */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-400/50 bg-slate-900 shrink-0">
                            <img
                              src={item.user.photoUrl?.trim() || FALLBACK_AVATAR}
                              alt={item.user.fullName}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_AVATAR;
                              }}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate max-w-[200px]">
                              {item.user.fullName}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400 font-mono truncate">
                              <span className="text-amber-300">{item.user.userId}</span>
                              {item.user.username && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-cyan-300">@{item.user.username}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Plan Level */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 font-bold text-white">
                          <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{item.user.selectedPlanId === 0 ? 'FREE GAMER' : `Plan 0${item.user.selectedPlanId}`}</span>
                          <span aria-hidden="true" className="text-slate-500">·</span>
                          <span className="text-amber-200 truncate max-w-[160px]">{item.planName}</span>
                        </div>
                        <div className="text-[10.5px] text-slate-400 font-mono tabular-nums mt-0.5">
                          शुल्क: ₹{item.planPrice}
                        </div>
                      </td>

                      {/* Referral Depth & Verified Status */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-200">
                          Level {item.level}{' '}
                          <span className="text-[10.5px] text-slate-400 font-semibold">
                            {isDirect ? '· Direct' : `· Team`}
                          </span>
                        </div>
                        <div className="inline-flex items-center gap-1 text-[10.5px] text-emerald-400 font-bold mt-0.5">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>सत्यापित (Approved)</span>
                        </div>
                      </td>

                      {/* Dates */}
                      <td className="p-3.5 font-mono tabular-nums text-[11px]">
                        <div className="flex items-center gap-1.5 text-slate-200">
                          <Calendar className="w-3 h-3 text-sky-400 shrink-0" />
                          <span>जुड़े: {joinedDate}</span>
                        </div>
                        <div className="text-[10px] text-emerald-400 mt-0.5">
                          सत्यापित: {verifiedDate}
                        </div>
                      </td>

                      {/* Commission Earned */}
                      <td className="p-3.5 text-right font-mono tabular-nums font-black text-emerald-400 text-sm">
                        ₹{commission}
                      </td>

                      {/* View Action */}
                      <td className="p-3.5 text-right">
                        {onOpenPublicProfile ? (
                          <button
                            type="button"
                            onClick={() => onOpenPublicProfile(item.user)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-amber-400 hover:text-slate-950 border border-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>प्रोफाइल</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">सक्रिय</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="md:hidden space-y-2.5">
            {paginatedItems.map((item, idx) => {
              const rowNum = startIndex + idx + 1;
              const isDirect = item.level === 1;
              const commission = isDirect
                ? item.instantPayout
                : Math.round(item.instantPayout * 0.2);
              const joinedDate = formatDisplayDate(item.user.createdAt);
              const verifiedDate = formatDisplayDate(item.user.verifiedAt || item.user.createdAt);

              return (
                <div
                  key={item.user.userId}
                  className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[11px] font-mono tabular-nums font-bold text-slate-400 w-5 shrink-0">
                        #{rowNum}
                      </span>
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-amber-400/50 bg-slate-950 shrink-0">
                        <img
                          src={item.user.photoUrl?.trim() || FALLBACK_AVATAR}
                          alt={item.user.fullName}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_AVATAR;
                          }}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          {item.user.fullName}
                        </div>
                        <div className="text-[10.5px] font-mono text-amber-300 truncate">
                          {item.user.userId}
                          {item.user.username ? ` · @${item.user.username}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-black text-emerald-400 font-mono tabular-nums">
                        ₹{commission}
                      </div>
                      <div className="text-[10px] text-emerald-400 font-bold flex items-center justify-end gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Approved</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                    <div>
                      <span className="text-[10px] text-slate-400 block">प्लान लेवल</span>
                      <span className="font-bold text-amber-200">
                        {item.user.selectedPlanId === 0 ? 'FREE GAMER' : `Plan 0${item.user.selectedPlanId}`} · {item.planName} (₹{item.planPrice})
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">नेटवर्क स्तर</span>
                      <span className="font-bold text-slate-200">
                        Level {item.level} {isDirect ? '· Direct' : '· Team'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">जुड़ने की तिथि</span>
                      <span className="font-mono tabular-nums text-slate-200">{joinedDate}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">सत्यापन तिथि</span>
                      <span className="font-mono tabular-nums text-emerald-300">{verifiedDate}</span>
                    </div>
                  </div>

                  {onOpenPublicProfile && (
                    <button
                      type="button"
                      onClick={() => onOpenPublicProfile(item.user)}
                      className="w-full py-2 rounded-xl bg-slate-950 hover:bg-amber-400 hover:text-slate-950 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>प्रोफाइल देखें</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
              <span className="text-slate-300 font-semibold font-mono tabular-nums">
                Showing {startIndex + 1}–{endIndex} of {totalItems} referrals
              </span>
              <label className="flex items-center gap-1.5 text-slate-400">
                <span>प्रति पेज:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  aria-label="Referrals per page"
                  className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2 py-1 text-xs font-mono tabular-nums outline-none cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </label>
            </div>

            <nav
              className="flex items-center gap-1.5 flex-wrap justify-center"
              aria-label="Successful referrals pagination"
            >
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                aria-label="Previous page"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 text-slate-200 font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>पिछला</span>
              </button>

              {visiblePageNumbers.map((entry, idx) =>
                typeof entry === 'string' ? (
                  <span
                    key={`${entry}-${idx}`}
                    className="px-2 text-slate-500 font-mono select-none"
                    aria-hidden="true"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    onClick={() => setCurrentPage(entry)}
                    aria-label={`Page ${entry}`}
                    aria-current={entry === safePage ? 'page' : undefined}
                    className={`min-h-[38px] min-w-[38px] px-2.5 py-1.5 rounded-xl font-mono tabular-nums font-black border cursor-pointer transition shrink-0 ${
                      entry === safePage
                        ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {entry}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                aria-label="Next page"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 text-slate-200 font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
              >
                <span>अगला</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          </div>
        </>
      )}
    </div>
  );
};
