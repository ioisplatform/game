import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { UserProfile, FriendRequest, ProfileVisitLog } from '../types';
import { MomentPostItem } from '../types/playHub';
import { getProfileFrameById } from '../data/profileFramesData';
import { findUserById, getAuthHeaders, getShortSponsorUrl } from '../services/userService';
import { DEFAULT_AVATAR_SVG } from '../utils/defaultAvatar';
import {
  recordProfileVisitAsync,
  toggleProfileLikeAsync,
  handleFriendActionAsync,
  fetchSocialBootstrapAsync,
} from '../services/socialChatService';
import { isUserOnlineRealtime } from '../services/realtimeSocialService';
import { X, Eye, Download } from 'lucide-react';

import { GamerShowcaseProfile } from './GamerShowcaseProfile';
import { GamerEditProfileModal, EditProfileSubView } from './play/GamerEditProfileModal';
import { AvatarFramePreviewModal } from './play/AvatarFramePreviewModal';
import { EcosystemModalsHost, EcosystemModalKind } from './play/EcosystemModalsHost';
import { EcosystemBootstrapResponse, fetchEcosystemBootstrap } from '../services/ecosystemClient';
import { GamerProgressClient, LeaderboardEntryClient, RelationshipTag } from '../types/playHub';
import { emitLiveToast } from '../utils/celebrationBus';

const FALLBACK_AVATAR = DEFAULT_AVATAR_SVG;

interface PublicProfileModalProps {
  isOpen: boolean;
  targetUserOrHandle: UserProfile | string | null;
  currentUser: UserProfile | null;
  onClose: () => void;
  onStartChat?: (targetUser: UserProfile) => void;
  onOpenGamingClub?: () => void;
  onUserUpdated?: (updatedUser: UserProfile) => void;
}

export const PublicProfileModal: React.FC<PublicProfileModalProps> = ({
  isOpen,
  targetUserOrHandle,
  currentUser,
  onClose,
  onStartChat,
  onOpenGamingClub,
  onUserUpdated,
}) => {
  const [targetUser, setTargetUser] = useState<UserProfile | null>(null);
  const [viewsCount, setViewsCount] = useState<number>(0);
  const [recentVisitors, setRecentVisitors] = useState<ProfileVisitLog[]>([]);
  const [likes, setLikes] = useState<string[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [actionBusy, setActionBusy] = useState(false);
  const [isPhotoLightboxOpen, setIsPhotoLightboxOpen] = useState(false);
  const [isFramePreviewOpen, setIsFramePreviewOpen] = useState(false);
  const [isVisitorsPopupOpen, setIsVisitorsPopupOpen] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>(FALLBACK_AVATAR);
  const [moments, setMoments] = useState<MomentPostItem[]>([]);
  const [liveGamerStats, setLiveGamerStats] = useState<Partial<GamerProgressClient> | null>(null);
  const [giftSummary, setGiftSummary] = useState<
    Array<{ giftId: string; giftLabel: string; giftIcon: string; count: number }>
  >([]);
  const [topGiftSenders, setTopGiftSenders] = useState<
    Array<{ userId: string; fullName: string; photoUrl?: string; totalCoins: number; giftCount: number; isSelf?: boolean }>
  >([]);
  const [editModalState, setEditModalState] = useState<{
    isOpen: boolean;
    subView: EditProfileSubView;
  }>({ isOpen: false, subView: 'menu' });
  const [isPeerOnline, setIsPeerOnline] = useState(false);
  const [ecoModal, setEcoModal] = useState<EcosystemModalKind>(null);
  const [ecoBootstrap, setEcoBootstrap] = useState<EcosystemBootstrapResponse | null>(null);
  const [ecoLeaderboard, setEcoLeaderboard] = useState<LeaderboardEntryClient[]>([]);
  const ecoFullLoadedRef = React.useRef(false);
  const ecoFullLoadingRef = React.useRef(false);

  useEffect(() => {
    if (!isOpen || !targetUserOrHandle) return;
    let active = true;

    const resolved =
      typeof targetUserOrHandle === 'string'
        ? findUserById(targetUserOrHandle) || null
        : targetUserOrHandle;

    if (resolved) {
      setTargetUser(resolved);
      setImgSrc(resolved.photoUrl?.trim() || FALLBACK_AVATAR);
      setViewsCount(resolved.profileViews || 0);
      setLikes(Array.isArray(resolved.profileLikes) ? resolved.profileLikes : []);
      setIsPeerOnline(isUserOnlineRealtime(resolved.userId));
    }

    const loadDetails = async (skipVisit = false) => {
      const uid =
        typeof targetUserOrHandle === 'string'
          ? resolved?.userId || targetUserOrHandle
          : targetUserOrHandle.userId;
      if (!uid) return;

      const initialTargetId = resolved?.userId || uid;
      fetch(`/api/gaming/moments?userId=${encodeURIComponent(initialTargetId)}`)
        .then((r) => r.json())
        .then((momRes) => {
          if (active && momRes?.success && Array.isArray(momRes.moments)) {
            setMoments(momRes.moments);
          }
        })
        .catch(() => {});

      try {
        const boot = await fetchSocialBootstrapAsync(currentUser?.userId || uid);
        if (!active) return;
        const freshTarget = boot.directory.find(
          (u) =>
            u.userId?.toUpperCase() === uid.toUpperCase() ||
            (u.username && u.username.toLowerCase() === uid.toLowerCase().replace(/^@/, ''))
        );
        if (freshTarget) {
          setTargetUser(freshTarget);
          setImgSrc(freshTarget.photoUrl?.trim() || FALLBACK_AVATAR);
          setViewsCount(freshTarget.profileViews || 0);
          setLikes(Array.isArray(freshTarget.profileLikes) ? freshTarget.profileLikes : []);
          setIsPeerOnline(
            isUserOnlineRealtime(freshTarget.userId) ||
              Boolean((freshTarget as any).isOnline) ||
              Boolean((freshTarget as any).isCompanion)
          );
        }
        setFriendRequests(boot.friendRequests || []);
        if (freshTarget && currentUser?.userId?.toUpperCase() === freshTarget.userId?.toUpperCase()) {
          setRecentVisitors(boot.visitLogs || []);
        }

        if (skipVisit) return;
        const targetId = freshTarget?.userId || resolved?.userId || uid;
        const [visitRes, cardRes, ecoRes, rankRes] = await Promise.all([
          recordProfileVisitAsync(targetId, currentUser),
          fetch(`/api/gaming/player-card/${encodeURIComponent(targetId)}`, {
            headers: { ...getAuthHeaders(false) },
            credentials: 'include',
          }).then((r) => r.json()).catch(() => null),
          fetchEcosystemBootstrap(currentUser?.userId || targetId, { lite: true }).catch(() => null),
          fetch('/api/gaming/rankings?category=popularity&limit=20')
            .then((r) => r.json())
            .catch(() => null),
        ]);
        if (active && typeof visitRes.profileViews === 'number') {
          setViewsCount(visitRes.profileViews);
        }
        if (active && visitRes.recentVisitors) {
          setRecentVisitors(visitRes.recentVisitors);
        }
        const playerCard = cardRes?.card || cardRes?.player;
        if (active && cardRes?.success && playerCard) {
          setLiveGamerStats(playerCard);
          if (Array.isArray(playerCard.giftsSummary)) {
            setGiftSummary(playerCard.giftsSummary);
          }
          if (Array.isArray(playerCard.topGiftSenders)) {
            setTopGiftSenders(playerCard.topGiftSenders);
          }
        }
        if (active && ecoRes?.success) {
          setEcoBootstrap((prev) =>
            prev && ecoFullLoadedRef.current
              ? { ...prev, playerStats: ecoRes.playerStats || prev.playerStats }
              : ecoRes
          );
        }
        if (active && rankRes?.success && Array.isArray(rankRes.rankings)) {
          setEcoLeaderboard(rankRes.rankings);
        }
      } catch {}
    };

    loadDetails(false);

    const onRealtimeFriendUpdate = () => {
      if (active) void loadDetails(true);
    };
    const onPresenceUpdate = () => {
      const uid =
        typeof targetUserOrHandle === 'string'
          ? resolved?.userId || targetUserOrHandle
          : targetUserOrHandle.userId;
      if (active && uid) setIsPeerOnline(isUserOnlineRealtime(uid));
    };

    window.addEventListener('iois:social_friend_request', onRealtimeFriendUpdate);
    window.addEventListener('iois:social_bootstrap_refresh', onRealtimeFriendUpdate);
    window.addEventListener('iois:presence_update', onPresenceUpdate);

    return () => {
      active = false;
      window.removeEventListener('iois:social_friend_request', onRealtimeFriendUpdate);
      window.removeEventListener('iois:social_bootstrap_refresh', onRealtimeFriendUpdate);
      window.removeEventListener('iois:presence_update', onPresenceUpdate);
    };
  }, [isOpen, targetUserOrHandle, currentUser?.userId]);

  useEffect(() => {
    if (!isOpen || !ecoModal || ecoFullLoadedRef.current || ecoFullLoadingRef.current) return;
    const ecoUid = currentUser?.userId || targetUser?.userId;
    if (!ecoUid) return;
    let active = true;
    ecoFullLoadingRef.current = true;
    fetchEcosystemBootstrap(ecoUid)
      .then((fullRes) => {
        if (active && fullRes?.success) {
          ecoFullLoadedRef.current = true;
          setEcoBootstrap(fullRes);
        }
      })
      .catch(() => {})
      .finally(() => {
        ecoFullLoadingRef.current = false;
      });
    return () => {
      active = false;
    };
  }, [isOpen, ecoModal, currentUser?.userId, targetUser?.userId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !targetUser) return null;

  const isOwnProfile = currentUser?.userId?.toUpperCase() === targetUser.userId.toUpperCase();
  const frame = getProfileFrameById(targetUser.profileFrameId || 'quantum-16d-hypercube');
  const likedByMe = currentUser ? likes.includes(currentUser.userId.toUpperCase()) : false;

  // Friendship status between currentUser and targetUser
  const myId = currentUser?.userId?.toUpperCase() || '';
  const targetId = targetUser.userId.toUpperCase();
  const rel = currentUser
    ? friendRequests.find(
        (r) =>
          (r.fromUserId?.toUpperCase() === myId && r.toUserId?.toUpperCase() === targetId) ||
          (r.fromUserId?.toUpperCase() === targetId && r.toUserId?.toUpperCase() === myId)
      )
    : undefined;

  const isFriend =
    rel?.status === 'accepted' ||
    (targetUser.friends || []).some((f) => f.toUpperCase() === myId);
  const sentPending = rel?.status === 'pending' && rel.fromUserId?.toUpperCase() === myId;
  const receivedPending = rel?.status === 'pending' && rel.toUserId?.toUpperCase() === myId;

  const handleLike = async () => {
    if (!currentUser) return;
    setActionBusy(true);
    const res = await toggleProfileLikeAsync(targetUser.userId, currentUser.userId);
    setLikes(res.profileLikes);
    setActionBusy(false);
  };

  const handleFriend = async (action: 'send' | 'accept' | 'reject' | 'cancel' | 'unfriend') => {
    if (!currentUser) return;
    setActionBusy(true);
    const res = await handleFriendActionAsync(action, currentUser, targetUser.userId);
    if (res.success && res.friendRequests) {
      setFriendRequests(res.friendRequests);
    }
    setActionBusy(false);
  };

  const handleCopyProfileLink = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ioisplatform.github.io';
    const handle = targetUser.username ? `@${targetUser.username}` : targetUser.userId;
    const link = `${origin}/?u=${encodeURIComponent(handle.replace(/^@/, ''))}`;
    navigator.clipboard.writeText(link);
  };

  const handleSetRelationship = async (targetUid: string, tag: RelationshipTag | null) => {
    if (!currentUser?.userId) return;
    const res = await fetch('/api/gaming/relationship', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: currentUser.userId, targetUserId: targetUid, tag }),
    });
    const data = await res.json();
    if (data?.success) {
      if (isOwnProfile && data.progress) {
        setLiveGamerStats(data.progress);
        onUserUpdated?.({
          ...currentUser,
          gamerStats: { ...(currentUser.gamerStats || {}), ...data.progress },
        });
      } else if (!isOwnProfile && data.targetProgress) {
        setLiveGamerStats(data.targetProgress);
      }
    }
  };

  const handleInviteBff = async (targetUid: string, tag: RelationshipTag) => {
    if (!currentUser?.userId) return;
    const res = await fetch('/api/gaming/bff/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: currentUser.userId, targetUserId: targetUid, tag }),
    });
    const data = await res.json();
    if (data?.success) {
      if (isOwnProfile && data.progress) {
        setLiveGamerStats(data.progress);
        onUserUpdated?.({
          ...currentUser,
          gamerStats: { ...(currentUser.gamerStats || {}), ...data.progress },
        });
      } else if (!isOwnProfile && data.targetProgress) {
        setLiveGamerStats(data.targetProgress);
      }
      emitLiveToast({
        kind: 'bff',
        title: `BFF Invite Sent (${tag})`,
        message: `Waiting for acceptance to unlock your slot.`,
      });
    }
  };

  const handleRespondBffInvite = async (inviteId: string, action: 'accept' | 'reject' | 'cancel') => {
    if (!currentUser?.userId) return;
    const res = await fetch('/api/gaming/bff/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: currentUser.userId, inviteId, action }),
    });
    const data = await res.json();
    if (data?.success && data.progress) {
      setLiveGamerStats(data.progress);
      if (isOwnProfile) {
        onUserUpdated?.({
          ...currentUser,
          gamerStats: { ...(currentUser.gamerStats || {}), ...data.progress },
        });
      }
      if (action === 'accept') {
        emitLiveToast({
          kind: 'bff',
          title: 'BFF Bond Confirmed!',
          message: '+25 XP & +10 Charm points earned.',
        });
      }
    }
  };

  const availablePeers = ecoLeaderboard.map((p) => ({
    userId: p.userId,
    fullName: p.fullName,
    photoUrl: p.photoUrl,
    level: p.level,
  }));

  const handleAssignGuard = async (guardUid: string | null) => {
    if (!currentUser?.userId) return;
    const res = await fetch('/api/gaming/guard/set', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(false) },
      credentials: 'include',
      body: JSON.stringify({ userId: currentUser.userId, guardUserId: guardUid }),
    });
    const data = await res.json();
    if (data?.success && data.progress) {
      setLiveGamerStats((prev) => ({ ...(prev || {}), ...data.progress }));
    }
  };

  const friendshipState = isFriend
    ? 'friends'
    : receivedPending
    ? 'received'
    : sentPending
    ? 'sent'
    : 'none';

  return (
    <div
      className="fixed inset-0 z-[1060] bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden overscroll-contain"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-[430px] h-[100dvh] sm:h-[88dvh] sm:max-h-[820px] rounded-none sm:rounded-[28px] bg-white shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <GamerShowcaseProfile
          user={targetUser}
          gamerStats={liveGamerStats}
          moments={moments}
          giftSummary={giftSummary}
          topGiftSenders={topGiftSenders}
          availablePeers={availablePeers}
          profileViews={viewsCount}
          profileLikes={likes.length}
          likedByMe={likedByMe}
          isPeerOnline={isPeerOnline}
          isOwnProfile={isOwnProfile}
          currentUserId={currentUser?.userId}
          friendshipState={friendshipState}
          actionBusy={actionBusy}
          onBack={onClose}
          onShareProfile={handleCopyProfileLink}
          onOpenPhotoLightbox={() => setIsPhotoLightboxOpen(true)}
          onOpenFrameStudio={() => setIsFramePreviewOpen(true)}
          onOpenQrCard={() => setEditModalState({ isOpen: true, subView: 'qr_card' })}
          onOpenVisitors={isOwnProfile ? () => setIsVisitorsPopupOpen(true) : undefined}
          onEditProfile={
            isOwnProfile ? () => setEditModalState({ isOpen: true, subView: 'menu' }) : undefined
          }
          onOpenProfileStyle={
            isOwnProfile ? () => setEditModalState({ isOpen: true, subView: 'profile_style' }) : undefined
          }
          onToggleLike={currentUser ? handleLike : undefined}
          onFriendAction={currentUser && !isOwnProfile ? (act) => handleFriend(act) : undefined}
          onSetRelationship={currentUser ? handleSetRelationship : undefined}
          onInviteBff={currentUser ? handleInviteBff : undefined}
          onRespondBffInvite={currentUser && isOwnProfile ? handleRespondBffInvite : undefined}
          onAssignGuard={currentUser && !isOwnProfile ? handleAssignGuard : undefined}
          onSendGift={() => {
            if (currentUser) setEcoModal('gift_send');
            else if (onOpenGamingClub) onOpenGamingClub();
          }}
          onOpenChat={
            onStartChat
              ? () => {
                  onClose();
                  onStartChat(targetUser);
                }
              : undefined
          }
          onMomentsChange={(next) => setMoments(next)}
          onOpenGamingClub={onOpenGamingClub}
          onOpenGiftWall={() => setEcoModal('gift_wall')}
          onOpenTitleShowroom={() => setEcoModal('titles')}
          onOpenFamily={() => setEcoModal('family')}
          onOpenMyHome={() => setEcoModal('my_home')}
          onOpenPlayShow={() => setEcoModal('shop')}
          onUserUpdated={(updatedUser) => {
            if (isOwnProfile) {
              setTargetUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser));
            }
            onUserUpdated?.(updatedUser);
          }}
        />

        {isOwnProfile && currentUser && (
          <GamerEditProfileModal
            isOpen={editModalState.isOpen}
            onClose={() => setEditModalState((prev) => ({ ...prev, isOpen: false }))}
            currentUser={targetUser}
            playerStats={liveGamerStats}
            initialSubView={editModalState.subView}
            onUpdated={(updatedUser, updatedProgress) => {
              setTargetUser(updatedUser);
              if (updatedProgress) setLiveGamerStats(updatedProgress);
              onUserUpdated?.(updatedUser);
            }}
          />
        )}

        <AvatarFramePreviewModal
          isOpen={isFramePreviewOpen}
          onClose={() => setIsFramePreviewOpen(false)}
          previewUser={targetUser}
          currentUser={currentUser}
          initialFilter="4d16d"
          onEquipFrame={(frameId, updatedUser) => {
            if (isOwnProfile) {
              setTargetUser((prev) =>
                prev ? { ...(updatedUser || prev), profileFrameId: frameId } : prev
              );
            }
            if (updatedUser) {
              onUserUpdated?.(updatedUser);
            }
          }}
        />

        <EcosystemModalsHost
          activeModal={ecoModal}
          onClose={() => setEcoModal(null)}
          userId={currentUser?.userId || targetUser.userId}
          playerStats={(ecoBootstrap?.playerStats || liveGamerStats || null) as GamerProgressClient | null}
          leaderboard={ecoLeaderboard}
          ecoBootstrap={ecoBootstrap}
          onUpdateEcoBootstrap={setEcoBootstrap}
          onStatsUpdated={(nextProg) => {
            setEcoBootstrap((prev) => (prev ? { ...prev, playerStats: nextProg } : prev));
            if (isOwnProfile) {
              setLiveGamerStats(nextProg);
              if (currentUser) {
                onUserUpdated?.({
                  ...currentUser,
                  gamerStats: { ...(currentUser.gamerStats || {}), ...nextProg },
                });
              }
            }
          }}
          targetUserId={targetUser.userId}
          targetName={targetUser.fullName}
        />
      </div>

      {/* Complete Full-Size Profile Photo Viewer Lightbox Popup */}
      {isPhotoLightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[1200] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
            onClick={() => setIsPhotoLightboxOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl bg-slate-900 border-2 border-amber-400/60 shadow-2xl overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950">
                <div className="min-w-0">
                  <h4 className="text-sm font-black text-white truncate">{targetUser.fullName} — पूरा प्रोफाइल फोटो</h4>
                  <p className="text-[11px] text-amber-300 font-mono">
                    {targetUser.username ? `@${targetUser.username} • ` : ''}
                    {targetUser.userId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPhotoLightboxOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 bg-slate-950 flex items-center justify-center max-h-[70dvh]">
                <img
                  src={imgSrc}
                  alt={targetUser.fullName}
                  onError={() => {
                    if (imgSrc !== FALLBACK_AVATAR) setImgSrc(FALLBACK_AVATAR);
                  }}
                  className="max-w-full max-h-[62dvh] w-auto h-auto object-contain rounded-2xl border-2 border-amber-400/50 shadow-2xl"
                />
              </div>

              <div className="px-4 py-3 border-t border-slate-800 bg-slate-900 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-300 truncate">
                  फ्रेम: <strong className="text-amber-300">{frame.nameHi}</strong> ({frame.dimension})
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPhotoLightboxOpen(false);
                      setIsFramePreviewOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-fuchsia-500/20 hover:bg-fuchsia-500/35 border border-fuchsia-400/50 text-fuchsia-200 font-black text-xs cursor-pointer"
                  >
                    Preview 4D/16D
                  </button>
                  <a
                    href={imgSrc}
                    download={`${targetUser.userId}-photo.png`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>सेव करें</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsPhotoLightboxOpen(false)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
                  >
                    बंद करें
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Visitors List Popup */}
      {isVisitorsPopupOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[1200] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn"
            onClick={() => setIsVisitorsPopupOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-cyan-500/50 shadow-2xl overflow-hidden flex flex-col max-h-[82dvh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
                <h4 className="text-sm font-black text-cyan-300 flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  <span>आपकी प्रोफाइल किसने देखी ({viewsCount} कुल विज़िट)</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setIsVisitorsPopupOpen(false)}
                  aria-label="Close visitors"
                  className="w-9 h-9 rounded-full bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 pb-[max(16px,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain space-y-2 custom-scrollbar">
                {recentVisitors.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    अभी कोई नया विज़िटर दर्ज नहीं है। अपना @username या प्रोफाइल लिंक शेयर करें!
                  </p>
                ) : (
                  recentVisitors.slice(0, 25).map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-2 text-xs bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl"
                    >
                      <span className="font-bold text-slate-100 truncate">
                        {v.visitorName || v.visitorUserId}
                        {v.visitorUsername ? ` (@${v.visitorUsername})` : ''}
                      </span>
                      <span className="text-slate-400 shrink-0 text-[10px]">
                        {new Date(v.visitedAt).toLocaleString('hi-IN', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
