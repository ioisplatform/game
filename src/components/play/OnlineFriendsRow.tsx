import React, { useEffect, useState } from 'react';
import { Gamepad2, Send, Check, Users } from 'lucide-react';
import { UserProfile } from '../../types';
import {
  fetchSocialBootstrapAsync,
  getDirectThreadId,
  sendSocialMessageAsync,
} from '../../services/socialChatService';
import { getOnlineUserIds, isUserOnlineRealtime } from '../../services/realtimeSocialService';
import { encodeGameInviteToken } from '../../utils/gameInviteToken';
import { emitLiveToast } from '../../utils/celebrationBus';
import { DEFAULT_AVATAR_SVG, getSafeAvatarUrl } from '../../utils/defaultAvatar';

interface OnlineFriendsRowProps {
  currentUser: UserProfile;
  activeRoomId?: string;
  activeRoomName?: string;
  onOpenPublicProfile?: (target: UserProfile | string) => void;
  onOpenChatHelp?: () => void;
}

export const OnlineFriendsRow: React.FC<OnlineFriendsRowProps> = ({
  currentUser,
  activeRoomId = 'club-official-voice',
  activeRoomName = 'IOIS Party Club',
  onOpenPublicProfile,
  onOpenChatHelp,
}) => {
  const [onlinePeers, setOnlinePeers] = useState<UserProfile[]>([]);
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const myUid = currentUser.userId?.trim().toUpperCase();
    if (!myUid) return;

    const loadPeers = async () => {
      try {
        const boot = await fetchSocialBootstrapAsync(currentUser.userId);
        if (!active) return;
        const realtimeOnline = new Set(getOnlineUserIds().map((id) => id.toUpperCase()));
        const friendIds = new Set<string>();
        (boot.friendRequests || []).forEach((fr) => {
          if (fr.status !== 'accepted') return;
          const from = fr.fromUserId?.toUpperCase();
          const to = fr.toUserId?.toUpperCase();
          if (from === myUid && to) friendIds.add(to);
          else if (to === myUid && from) friendIds.add(from);
        });

        const candidates = (boot.directory || []).filter(
          (u) => u.userId && u.userId.toUpperCase() !== myUid
        );

        const ranked = candidates
          .map((u) => {
            const uid = u.userId.toUpperCase();
            const isFriend = friendIds.has(uid);
            const isOnline =
              realtimeOnline.has(uid) ||
              isUserOnlineRealtime(uid) ||
              Boolean((u as any).isOnline) ||
              Boolean((u as any).isCompanion);
            return { u, isFriend, isOnline };
          })
          .filter((item) => item.isFriend || item.isOnline)
          .sort((a, b) => {
            if (a.isFriend !== b.isFriend) return a.isFriend ? -1 : 1;
            if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
            return (a.u.fullName || '').localeCompare(b.u.fullName || '');
          })
          .slice(0, 12)
          .map((item) => item.u);

        setOnlinePeers(ranked);
      } catch {
        // silent fail on offline
      }
    };

    void loadPeers();
    const onPresence = () => void loadPeers();
    window.addEventListener('iois:presence_update', onPresence);
    return () => {
      active = false;
      window.removeEventListener('iois:presence_update', onPresence);
    };
  }, [currentUser.userId]);

  if (onlinePeers.length === 0) return null;

  const handleInviteFriend = async (peer: UserProfile) => {
    const myId = currentUser.userId?.trim().toUpperCase();
    const targetId = peer.userId?.trim().toUpperCase();
    if (!myId || !targetId || sendingId === targetId) return;

    setSendingId(targetId);
    try {
      const token = encodeGameInviteToken({
        roomId: activeRoomId,
        gameId: 'ludo_dice',
        roomName: activeRoomName,
        gameTitle: 'Live Party Room',
      });
      await sendSocialMessageAsync({
        threadType: 'dm',
        threadId: getDirectThreadId(myId, targetId),
        senderId: myId,
        senderName: currentUser.fullName,
        senderUsername: currentUser.username,
        senderPhoto: currentUser.photoUrl,
        recipientId: targetId,
        text: token,
      });
      setInvitedIds((prev) => ({ ...prev, [targetId]: true }));
      emitLiveToast({
        kind: 'info',
        title: 'Game invite sent',
        message: `${peer.fullName} can now join with one tap from chat.`,
      });
      window.setTimeout(() => {
        setInvitedIds((prev) => {
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      }, 4500);
    } catch {
      emitLiveToast({
        kind: 'info',
        title: 'Could not send invite',
        message: 'Please try again in a moment.',
      });
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-[10.5px] font-bold text-[#1f2937] flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <Users className="w-3 h-3 text-emerald-500" />
          <span>Online Friends ({onlinePeers.length})</span>
        </span>
        {onOpenChatHelp && (
          <button
            type="button"
            onClick={onOpenChatHelp}
            className="text-[10.5px] font-bold text-[#29b6f6] hover:underline cursor-pointer"
          >
            Open Chat
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x pb-0.5 custom-scrollbar">
        {onlinePeers.map((peer) => {
          const uid = peer.userId.toUpperCase();
          const invited = Boolean(invitedIds[uid]);
          const isSending = sendingId === uid;
          const shortName = (peer.fullName || peer.username || 'Player').split(' ')[0];
          return (
            <div
              key={peer.userId}
              className="shrink-0 flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-full border border-slate-200/90 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.05)]"
            >
              <button
                type="button"
                onClick={() => onOpenPublicProfile?.(peer)}
                className="relative shrink-0 cursor-pointer"
                title={`View ${peer.fullName}`}
              >
                <img
                  src={getSafeAvatarUrl(peer.photoUrl)}
                  alt={peer.fullName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = DEFAULT_AVATAR_SVG;
                  }}
                  className="w-6 h-6 rounded-full object-cover border border-emerald-400/70"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white" />
              </button>
              <div className="min-w-0 max-w-[64px]">
                <button
                  type="button"
                  onClick={() => onOpenPublicProfile?.(peer)}
                  className="block text-[10px] font-bold text-[#1f2937] truncate cursor-pointer text-left"
                >
                  {shortName}
                </button>
              </div>
              <button
                type="button"
                disabled={invited || isSending}
                onClick={() => void handleInviteFriend(peer)}
                className={`shrink-0 px-2 py-0.5 rounded-full text-[9.5px] font-bold flex items-center gap-0.5 cursor-pointer transition active:scale-95 ${
                  invited
                    ? 'bg-[#e9fbf2] text-emerald-600 border border-emerald-200'
                    : 'bg-[#29b6f6] hover:bg-[#19a8ea] text-white'
                }`}
                title={`Invite ${peer.fullName} to play`}
              >
                {invited ? (
                  <>
                    <Check className="w-2.5 h-2.5" />
                    <span>Sent</span>
                  </>
                ) : isSending ? (
                  <Gamepad2 className="w-2.5 h-2.5" />
                ) : (
                  <>
                    <Send className="w-2 h-2" />
                    <span>Invite</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
