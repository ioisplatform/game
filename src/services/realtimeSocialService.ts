import { FriendRequest, SocialChatMessage, UserProfile } from '../types';
import {
  getSocialUnreadCache,
  saveSocialUnreadCache,
  updateLocalFriendRequestsFromPush,
  appendLocalSocialMessageFromPush,
  markLocalMessagesReadFromPush,
} from './socialChatService';

export interface RealtimeFriendRequestPayload {
  action: 'send' | 'accept' | 'reject' | 'cancel' | 'unfriend';
  fromUserId: string;
  fromUserName?: string;
  fromUserUsername?: string;
  fromUserPhotoUrl?: string;
  toUserId: string;
  request?: FriendRequest | null;
  timestamp?: string;
}

export interface RealtimeSocialMessagePayload {
  threadId: string;
  message: SocialChatMessage;
}

export interface RealtimeTypingPayload {
  threadId: string;
  fromUserId: string;
  fromName?: string;
  isTyping: boolean;
  timestamp?: number;
}

let activeWs: WebSocket | null = null;
let connectedUserId = '';
let activeUserSnapshot: UserProfile | null = null;
let reconnectTimer: number | null = null;
let reconnectDelayMs = 1500;
let intentionalClose = false;
let pingTimer: number | null = null;
const onlineUsersSet = new Set<string>();

export function isUserOnlineRealtime(userId?: string | null): boolean {
  if (!userId) return false;
  return onlineUsersSet.has(userId.trim().toUpperCase());
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineUsersSet);
}

export function sendRealtimeTyping(
  threadId: string,
  options: { targetUserId?: string; memberIds?: string[]; isTyping: boolean }
): void {
  if (typeof window === 'undefined' || !threadId) return;
  if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;
  try {
    activeWs.send(
      JSON.stringify({
        event: 'social:typing',
        payload: {
          threadId,
          targetUserId: options.targetUserId,
          memberIds: options.memberIds,
          isTyping: options.isTyping,
        },
      })
    );
  } catch {}
}

function clearTimers() {
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (pingTimer !== null) {
    window.clearInterval(pingTimer);
    pingTimer = null;
  }
}

function handleIncomingSocialEvent(eventName: string, payload: any, currentUserId: string) {
  const myId = currentUserId.trim().toUpperCase();
  if (!myId) return;

  if (eventName === 'presence:list' && Array.isArray(payload?.onlineUserIds)) {
    onlineUsersSet.clear();
    payload.onlineUserIds.forEach((uid: string) => {
      const up = String(uid || '').trim().toUpperCase();
      if (up) onlineUsersSet.add(up);
    });
    window.dispatchEvent(new CustomEvent('iois:presence_update', { detail: { onlineUserIds: getOnlineUserIds() } }));
    return;
  }

  if (eventName === 'presence:update' && payload?.userId) {
    const uid = String(payload.userId).trim().toUpperCase();
    if (payload.online) {
      onlineUsersSet.add(uid);
    } else {
      onlineUsersSet.delete(uid);
    }
    window.dispatchEvent(
      new CustomEvent('iois:presence_update', {
        detail: { userId: uid, online: Boolean(payload.online), onlineUserIds: getOnlineUserIds() },
      })
    );
    return;
  }

  if (eventName === 'social:typing' && payload?.threadId && payload?.fromUserId) {
    window.dispatchEvent(new CustomEvent('iois:social_typing', { detail: payload as RealtimeTypingPayload }));
    return;
  }

  if (eventName === 'social:friend_request' && payload) {
    const p = payload as RealtimeFriendRequestPayload;
    const updatedReqs = updateLocalFriendRequestsFromPush(p);
    const pendingCount = updatedReqs.filter(
      (r) => String(r.toUserId || '').toUpperCase() === myId && r.status === 'pending'
    ).length;
    const cache = getSocialUnreadCache(myId);
    saveSocialUnreadCache(myId, {
      ...cache,
      pendingFriendRequestsCount: pendingCount,
      updatedAt: new Date().toISOString(),
    });
    window.dispatchEvent(new CustomEvent('iois:social_friend_request', { detail: p }));
    window.dispatchEvent(new Event('iois:social_bootstrap_refresh'));
    return;
  }

  if (eventName === 'social:message' && payload?.message) {
    const p = payload as RealtimeSocialMessagePayload;
    const msg = p.message;
    const isFresh = appendLocalSocialMessageFromPush(msg);
    const senderUpper = String(msg.senderId || '').toUpperCase();
    if (isFresh && senderUpper !== myId) {
      const cache = getSocialUnreadCache(myId);
      const preview =
        msg.text ||
        (msg.mediaType === 'image'
          ? '📷 फोटो भेजा'
          : msg.mediaType === 'video'
          ? '🎬 वीडियो भेजा'
          : msg.linkUrl
          ? '🔗 लिंक साझा किया'
          : 'नया संदेश');
      const existing = cache.unreadSummaries.find((s) => s.threadId === msg.threadId);
      const nextSummaries = existing
        ? cache.unreadSummaries.map((s) =>
            s.threadId === msg.threadId
              ? {
                  ...s,
                  unreadCount: (s.unreadCount || 0) + 1,
                  lastMessage: preview,
                  lastMessageAt: msg.createdAt,
                  senderName: msg.senderName || s.senderName,
                }
              : s
          )
        : [
            {
              threadId: msg.threadId,
              threadType: msg.threadType,
              senderId: senderUpper,
              senderName: msg.senderName || senderUpper,
              senderUsername: msg.senderUsername,
              senderPhoto: msg.senderPhoto,
              unreadCount: 1,
              lastMessage: preview,
              lastMessageAt: msg.createdAt,
            },
            ...cache.unreadSummaries,
          ];
      const totalUnreadCount = nextSummaries.reduce((sum, s) => sum + (s.unreadCount || 0), 0);
      saveSocialUnreadCache(myId, {
        ...cache,
        unreadSummaries: nextSummaries,
        totalUnreadCount,
        updatedAt: new Date().toISOString(),
      });
    }
    window.dispatchEvent(new CustomEvent('iois:social_message', { detail: p }));
    window.dispatchEvent(new Event('iois:social_bootstrap_refresh'));
    return;
  }

  if (eventName === 'social:messages_read') {
    if (payload?.threadId && payload?.userId) {
      markLocalMessagesReadFromPush(String(payload.threadId), String(payload.userId));
      window.dispatchEvent(new CustomEvent('iois:social_messages_read', { detail: payload }));
    }
    window.dispatchEvent(new Event('iois:social_bootstrap_refresh'));
    return;
  }

  if (eventName === 'social:group_updated') {
    window.dispatchEvent(new Event('iois:social_bootstrap_refresh'));
  }
}

function openSocketForUser(user: UserProfile) {
  if (typeof window === 'undefined' || !user?.userId) return;
  if (activeWs && (activeWs.readyState === WebSocket.OPEN || activeWs.readyState === WebSocket.CONNECTING)) {
    return;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const wsUrl = `${protocol}://${window.location.host}/ws/party`;

  try {
    const ws = new WebSocket(wsUrl);
    activeWs = ws;

    ws.onopen = () => {
      reconnectDelayMs = 1500;
      const u = activeUserSnapshot || user;
      try {
        ws.send(
          JSON.stringify({
            event: 'auth:hello',
            payload: {
              userId: u.userId,
              fullName: u.fullName,
              username: u.username,
              photoUrl: u.photoUrl,
            },
          })
        );
      } catch {}

      if (pingTimer !== null) window.clearInterval(pingTimer);
      pingTimer = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ event: 'rooms:list', payload: {} }));
          } catch {}
        }
      }, 25000);
    };

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data || '{}'));
        if (parsed?.event) {
          handleIncomingSocialEvent(String(parsed.event), parsed.payload, connectedUserId);
        }
      } catch {}
    };

    ws.onclose = () => {
      if (activeWs === ws) activeWs = null;
      if (pingTimer !== null) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
      if (!intentionalClose && activeUserSnapshot?.userId) {
        const delay = reconnectDelayMs;
        reconnectDelayMs = Math.min(15000, Math.round(reconnectDelayMs * 1.5));
        reconnectTimer = window.setTimeout(() => {
          if (!intentionalClose && activeUserSnapshot) {
            openSocketForUser(activeUserSnapshot);
          }
        }, delay);
      }
    };

    ws.onerror = () => {
      // onclose handles reconnect backoff cleanly
    };
  } catch {
    // ignore environments without WS support (e.g. static GitHub Pages)
  }
}

export function connectRealtimeSocial(user: UserProfile | null): void {
  if (typeof window === 'undefined') return;
  if (!user?.userId) {
    disconnectRealtimeSocial();
    return;
  }

  const nextUid = user.userId.trim().toUpperCase();
  activeUserSnapshot = user;

  if (connectedUserId === nextUid && activeWs && activeWs.readyState === WebSocket.OPEN) {
    return;
  }

  if (connectedUserId && connectedUserId !== nextUid) {
    disconnectRealtimeSocial();
  }

  intentionalClose = false;
  connectedUserId = nextUid;
  openSocketForUser(user);
}

export function disconnectRealtimeSocial(): void {
  intentionalClose = true;
  connectedUserId = '';
  activeUserSnapshot = null;
  onlineUsersSet.clear();
  clearTimers();
  if (activeWs) {
    try {
      activeWs.close();
    } catch {}
    activeWs = null;
  }
}
