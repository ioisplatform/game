import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  X,
  MessageCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldCheck,
  ArrowRight,
  Gift,
  UserPlus,
  HeartHandshake,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  AppNotificationItem,
  getAdminNotifications,
  getUserNotifications,
  markChatMessagesAsRead,
} from '../services/notificationService';
import { fetchSocialBootstrapAsync } from '../services/socialChatService';
import { getAuthHeaders } from '../services/userService';
import { emitLiveToast } from '../utils/celebrationBus';
import { BffInviteRecord, ReceivedGiftRecord } from '../types/playHub';
import { FriendRequest } from '../types';

export interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: 'admin' | 'user';
  userId?: string;
  userName?: string;
  currentUserName?: string;
  notifications?: AppNotificationItem[];
  onOpenChat?: (targetUserId?: string, targetUserName?: string) => void;
  onOpenSocialChat?: (threadId?: string, senderId?: string) => void;
  onOpenDirectReply?: (userId: string, userName: string) => void;
  onMarkAllRead?: () => void;
}

type InboxTab = 'all' | 'invites' | 'gifts' | 'messages';

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  role,
  userId,
  userName,
  currentUserName,
  notifications,
  onOpenChat,
  onOpenSocialChat,
  onOpenDirectReply,
  onMarkAllRead,
}) => {
  const [internalList, setInternalList] = useState<AppNotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<InboxTab>('all');
  const [bffInvites, setBffInvites] = useState<BffInviteRecord[]>([]);
  const [friendReqs, setFriendReqs] = useState<FriendRequest[]>([]);
  const [recentGifts, setRecentGifts] = useState<ReceivedGiftRecord[]>([]);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (notifications && Array.isArray(notifications)) {
      setInternalList(notifications);
    } else {
      try {
        if (role === 'admin') {
          setInternalList(getAdminNotifications());
        } else if (userId) {
          setInternalList(getUserNotifications(userId));
        } else {
          setInternalList([]);
        }
      } catch {
        setInternalList([]);
      }
    }

    if (role !== 'user' || !userId) return;
    let active = true;
    const myUid = userId.trim().toUpperCase();
    setLoadingActivity(true);

    Promise.all([
      fetch(`/api/gaming/player-card/${encodeURIComponent(userId)}`, {
        headers: { ...getAuthHeaders(false) },
        credentials: 'include',
      })
        .then((r) => r.json())
        .catch(() => null),
      fetchSocialBootstrapAsync(userId).catch(() => null),
    ])
      .then(([cardRes, socialRes]) => {
        if (!active) return;
        const card = cardRes?.card || cardRes?.player;
        if (card) {
          if (Array.isArray(card.pendingBffInvites)) {
            setBffInvites(
              card.pendingBffInvites.filter(
                (inv: BffInviteRecord) =>
                  inv.status === 'pending' &&
                  String(inv.toUserId || '').toUpperCase() === myUid
              )
            );
          }
          if (Array.isArray(card.giftsReceived)) {
            setRecentGifts(card.giftsReceived.slice(0, 12));
          }
        }
        if (socialRes && Array.isArray(socialRes.friendRequests)) {
          setFriendReqs(
            socialRes.friendRequests.filter(
              (fr) =>
                fr.status === 'pending' &&
                String(fr.toUserId || '').toUpperCase() === myUid
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoadingActivity(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, role, userId, notifications]);

  if (!isOpen) return null;

  const activeList = Array.isArray(notifications) ? notifications : internalList || [];
  const displayName = currentUserName || userName || (role === 'admin' ? 'Admin' : 'Player');

  const invitesCount = bffInvites.length + friendReqs.length;
  const giftsCount = recentGifts.length;
  const messagesCount = activeList.length;
  const totalBadge = invitesCount + messagesCount;

  const handleReplyClick = (item: AppNotificationItem) => {
    onClose();
    if (item.type === 'social_chat' || item.type === 'friend_request') {
      if (onOpenSocialChat) {
        onOpenSocialChat(item.threadId, item.userId);
        return;
      }
    }
    if (onOpenChat) onOpenChat(item.userId, item.userName);
    if (onOpenDirectReply) onOpenDirectReply(item.userId, item.userName);
  };

  const handleRespondBff = async (invite: BffInviteRecord, action: 'accept' | 'reject') => {
    if (!userId || busyInviteId) return;
    setBusyInviteId(invite.id);
    try {
      const res = await fetch('/api/gaming/bff/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
        credentials: 'include',
        body: JSON.stringify({ userId, inviteId: invite.id, action }),
      });
      const data = await res.json();
      if (data?.success) {
        setBffInvites((prev) => prev.filter((item) => item.id !== invite.id));
        emitLiveToast({
          kind: 'bff',
          title: action === 'accept' ? 'BFF Invite Accepted!' : 'Invite declined',
          message:
            action === 'accept'
              ? `You and ${invite.fromName} are now linked!`
              : undefined,
        });
      } else if (data?.error) {
        emitLiveToast({ kind: 'info', title: data.error });
      }
    } catch {
      emitLiveToast({ kind: 'info', title: 'Could not update invite. Please try again.' });
    } finally {
      setBusyInviteId(null);
    }
  };

  const handleMarkAll = () => {
    if (onMarkAllRead) {
      onMarkAllRead();
    } else {
      if (role === 'admin') {
        activeList.forEach((n) => markChatMessagesAsRead(n.userId, 'admin'));
        setInternalList([]);
      } else if (userId) {
        markChatMessagesAsRead(userId, 'user');
        setInternalList([]);
      }
      window.dispatchEvent(new Event('iois_notifications_updated'));
    }
  };

  const showInvites = activeTab === 'all' || activeTab === 'invites';
  const showGifts = activeTab === 'all' || activeTab === 'gifts';
  const showMessages = activeTab === 'all' || activeTab === 'messages';

  const tabs: Array<{ id: InboxTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: totalBadge + giftsCount },
    { id: 'invites', label: 'Invites', count: invitesCount },
    { id: 'gifts', label: 'Gifts', count: giftsCount },
    { id: 'messages', label: 'Messages', count: messagesCount },
  ];

  const isEmptyForTab =
    (activeTab === 'all' && invitesCount === 0 && giftsCount === 0 && messagesCount === 0) ||
    (activeTab === 'invites' && invitesCount === 0) ||
    (activeTab === 'gifts' && giftsCount === 0) ||
    (activeTab === 'messages' && messagesCount === 0);

  const modalMarkup = (
    <div
      className="fixed inset-0 z-[1150] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-slate-900 border border-amber-500/50 rounded-3xl shadow-[0_0_50px_rgba(245,158,11,0.25)] overflow-hidden my-auto flex flex-col max-h-[86vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-amber-600/25 via-indigo-950/60 to-slate-900 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center text-slate-950 shadow-lg shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white truncate">
                  Activity Inbox
                </h3>
                {totalBadge > 0 && (
                  <span className="text-[10px] font-black bg-rose-500 text-white px-2 py-0.5 rounded-full tabular-nums">
                    {totalBadge} New
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {role === 'admin'
                  ? 'Member messages & support tickets'
                  : `${displayName} · Invites, gifts & messages`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition border border-slate-700 cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Filter Tabs */}
        <div className="px-3 sm:px-5 py-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0 overflow-x-auto touch-pan-x">
          <div className="flex items-center gap-1.5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-black whitespace-nowrap cursor-pointer transition flex items-center gap-1 ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`text-[9.5px] px-1.5 rounded-full tabular-nums ${
                        active ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-amber-300'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {activeList.length > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="text-[11px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark read</span>
            </button>
          )}
        </div>

        {/* Activity Feed */}
        <div className="p-3.5 sm:p-4 overflow-y-auto overscroll-contain touch-pan-y space-y-2.5 flex-1 custom-scrollbar">
          {loadingActivity && isEmptyForTab ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400">
              Loading activity...
            </div>
          ) : isEmptyForTab ? (
            <div className="p-8 text-center space-y-2.5 text-slate-400">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 mx-auto flex items-center justify-center text-slate-500">
                <Sparkles className="w-6 h-6" />
              </div>
              <p className="font-bold text-white text-sm">You are all caught up!</p>
              <p className="text-xs text-slate-400">
                New BFF invites, friend requests, gifts, and messages will appear right here.
              </p>
            </div>
          ) : (
            <>
              {/* Incoming BFF Invites */}
              {showInvites &&
                bffInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3 rounded-2xl bg-gradient-to-r from-fuchsia-950/60 to-slate-950 border border-fuchsia-400/40 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/40 flex items-center justify-center text-fuchsia-300 shrink-0">
                          <HeartHandshake className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">
                            {inv.fromName} sent a BFF Invite
                          </div>
                          <div className="text-[10.5px] font-bold text-fuchsia-300 uppercase tracking-wide">
                            Slot: {inv.tag}
                          </div>
                        </div>
                      </div>
                      <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40 shrink-0">
                        BFF
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyInviteId === inv.id}
                        onClick={() => void handleRespondBff(inv, 'reject')}
                        className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={busyInviteId === inv.id}
                        onClick={() => void handleRespondBff(inv, 'accept')}
                        className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                    </div>
                  </div>
                ))}

              {/* Incoming Friend Requests */}
              {showInvites &&
                friendReqs.map((fr) => (
                  <div
                    key={fr.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-cyan-400/35 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
                        <UserPlus className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          {fr.fromName || fr.fromUserId} sent a Friend Request
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          Tap to review in Friends Hub
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSocialChat?.(undefined, fr.fromUserId);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-black shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}

              {/* Recent Gifts Received */}
              {showGifts &&
                recentGifts.map((g, idx) => (
                  <div
                    key={`${g.id || g.giftId}-${idx}`}
                    className="p-3 rounded-2xl bg-slate-950 border border-amber-400/30 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-xl shrink-0">
                        {g.giftIcon || <Gift className="w-4 h-4 text-amber-300" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          {g.fromName || 'A player'} sent {g.giftLabel}
                        </div>
                        <div className="text-[10.5px] text-slate-400 flex items-center gap-1.5">
                          <span className="text-amber-300 font-bold">
                            +{g.coinsReceived || g.xpReceived || 0} Coins
                          </span>
                          {g.createdAt && (
                            <span>
                              ·{' '}
                              {new Date(g.createdAt).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/30 shrink-0">
                      Gift
                    </span>
                  </div>
                ))}

              {/* Unread Messages & Alerts */}
              {showMessages &&
                activeList.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-indigo-400/30 hover:border-amber-400/60 transition space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {n.avatarUrl ? (
                          <img
                            src={n.avatarUrl}
                            alt={n.userName}
                            className="w-9 h-9 rounded-xl object-cover border border-amber-400/50 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/35 flex items-center justify-center shrink-0">
                            {n.type === 'ticket' ? (
                              <HelpCircle className="w-4 h-4" />
                            ) : (
                              <MessageCircle className="w-4 h-4" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-white leading-snug truncate">
                            {n.title}
                          </h4>
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-500" />
                            <span>
                              {new Date(n.createdAt).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </span>
                        </div>
                      </div>

                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 shrink-0">
                        {n.unreadCount ? `${n.unreadCount} NEW` : 'NEW'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 bg-slate-900/90 p-2 rounded-xl border border-slate-800 leading-relaxed break-words">
                      {n.message}
                    </p>

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => handleReplyClick(n)}
                        className="btn-3d-rainbow-special px-3 py-1.5 rounded-xl text-black font-black text-[11px] flex items-center gap-1 cursor-pointer shadow-md active:scale-95"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5 text-black" />
                      </button>
                    </div>
                  </div>
                ))}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Private &amp; secure inbox</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalMarkup, document.body) : modalMarkup;
};
