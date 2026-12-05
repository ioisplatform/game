import React, { useState } from 'react';
import {
  Crown,
  Gift,
  Heart,
  Link2,
  Mic,
  MicOff,
  Moon,
  Play,
  Send,
  Share2,
  Sparkles,
  Tv,
  Users,
  Volume2,
  Youtube,
} from 'lucide-react';
import {
  PartyGiftMeta,
  PartyRoomDetailClient,
  RoomThemeId,
} from '../../types/playHub';
import { AvatarCharacter, RoomThemeBackdrop } from './PlayArtworks';

interface PartyRoomStageProps {
  room: PartyRoomDetailClient;
  currentUserId: string;
  micActive: boolean;
  micMuted: boolean;
  connectedAudioPeers?: number;
  giftsCatalog: Record<string, PartyGiftMeta>;
  onChangeTheme: (theme: RoomThemeId) => void;
  onTakeSeat: (seatIndex: number) => void;
  onLeaveSeat: () => void;
  onToggleMicMute: () => void;
  onSendChat: (text: string) => void;
  onSendGift: (giftId: string, targetUserId?: string) => void;
  onSyncYouTube: (youtubeId: string, title: string) => void;
  onCopyInvite: (code: string) => void;
  onShareRoomLink?: (roomId: string, roomName: string, inviteCode?: string) => void;
}

function extractYouTubeId(input: string): string | null {
  const clean = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;
  try {
    const u = new URL(clean);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  } catch {
    return null;
  }
  return null;
}

export const PartyRoomStage: React.FC<PartyRoomStageProps> = ({
  room,
  currentUserId,
  micActive,
  micMuted,
  connectedAudioPeers = 0,
  giftsCatalog,
  onChangeTheme,
  onTakeSeat,
  onLeaveSeat,
  onToggleMicMute,
  onSendChat,
  onSendGift,
  onSyncYouTube,
  onCopyInvite,
  onShareRoomLink,
}) => {
  const [chatText, setChatText] = useState('');
  const [ytInput, setYtInput] = useState('');
  const [ytError, setYtError] = useState('');
  const [showGiftTray, setShowGiftTray] = useState(false);

  const mySeat = room.seats.find((s) => s.userId === currentUserId);

  const themeOptions: Array<{ id: RoomThemeId; label: string; icon: any }> = [
    { id: 'starry_castle', label: 'Starry Castle', icon: Moon },
    { id: 'neon_heart', label: 'Neon Heart', icon: Heart },
    { id: 'royal_celebration', label: 'Royal Hall', icon: Crown },
    { id: 'cinema_watch', label: 'Watch Party', icon: Tv },
  ];

  const handleLoadYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(ytInput);
    if (!id) {
      setYtError('सही YouTube लिंक या 11-अक्षर Video ID डालें');
      return;
    }
    setYtError('');
    onSyncYouTube(id, 'YouTube Watch Party');
    setYtInput('');
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText.trim());
    setChatText('');
  };

  return (
    <div className="space-y-3">
      {/* Main Scenic Party Room Stage */}
      <div className="relative rounded-2xl overflow-hidden border border-white/15 keep-dark text-white shadow-2xl p-3 sm:p-4">
        <RoomThemeBackdrop theme={room.theme} />

        <div className="relative z-10 space-y-3.5">
          {/* Room Header & Theme Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-black text-white play-keep-white truncate">
                  {room.name}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/35 text-[11px] font-bold text-emerald-300 border border-white/15">
                  <Users className="w-3 h-3" />
                  {room.participants.length} Live
                </span>
                {room.inviteCode && (
                  <button
                    type="button"
                    onClick={() => onCopyInvite(room.inviteCode!)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[11px] font-black text-amber-200 cursor-pointer hover:bg-amber-400/30"
                  >
                    <Link2 className="w-3 h-3" />
                    Code: {room.inviteCode}
                  </button>
                )}
                {onShareRoomLink && (
                  <button
                    type="button"
                    onClick={() => onShareRoomLink(room.roomId, room.name, room.inviteCode)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-[11px] font-black text-emerald-200 cursor-pointer hover:bg-emerald-500/40"
                    title="दोस्तों को इस वॉइस रूम का डायरेक्ट लिंक शेयर करें"
                  >
                    <Share2 className="w-3 h-3" />
                    Invite Friends
                  </button>
                )}
              </div>
              <p className="text-[11px] text-white/80 play-keep-white truncate">{room.topic}</p>
            </div>

            {/* 4 Theme Switcher Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {themeOptions.map((t) => {
                const Icon = t.icon;
                const active = room.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 whitespace-nowrap cursor-pointer transition ${
                      active
                        ? 'bg-amber-400 text-slate-950 shadow-md'
                        : 'bg-black/40 text-white/85 border border-white/15 hover:bg-black/60'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cinema Watch Party Video Screen (When cinema_watch active) */}
          {room.theme === 'cinema_watch' && (
            <div className="rounded-2xl bg-black/65 border border-white/20 p-3 space-y-2.5 backdrop-blur-sm">
              {room.mediaState.youtubeId ? (
                <div className="aspect-video w-full max-h-60 rounded-xl overflow-hidden bg-black border border-white/10">
                  <iframe
                    src={`https://www.youtube.com/embed/${room.mediaState.youtubeId}?rel=0`}
                    title="IOIS PLAY INDIA Watch Party"
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="py-6 text-center space-y-2">
                  <Youtube className="w-10 h-10 text-rose-400 mx-auto" />
                  <div className="text-xs sm:text-sm font-black text-white play-keep-white">
                    Choose a YouTube Video to Watch & Chat Together!
                  </div>
                </div>
              )}
              <form onSubmit={handleLoadYoutube} className="flex items-center gap-2">
                <input
                  type="text"
                  value={ytInput}
                  onChange={(e) => setYtInput(e.target.value)}
                  placeholder="YouTube URL या Video ID पेस्ट करें..."
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-white/20 text-xs text-white placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black whitespace-nowrap flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Add Video</span>
                </button>
              </form>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[10px] font-black text-amber-300 uppercase mr-1">Quick Playlist:</span>
                {[
                  { id: 'jfKfPfyJRdk', label: '🎧 Lo-Fi Study Beats' },
                  { id: '5qap5aO4i9A', label: '🌙 Chill Party Radio' },
                  { id: 'LXb3EKWsInQ', label: '🌿 Nature 4K Scenic' },
                  { id: 'aqz-KE-bpKQ', label: '🎬 Big Buck Bunny 4K' },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSyncYouTube(preset.id, preset.label)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-amber-400/25 border border-white/15 text-[10.5px] font-bold text-white cursor-pointer transition"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {ytError && <div className="text-[11px] text-rose-300 font-bold">{ytError}</div>}
            </div>
          )}

          {/* 8-Seat Voice Party Layout */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 sm:gap-2.5 pt-1">
            {room.seats.map((seat) => {
              const occupied = Boolean(seat.userId);
              const isMe = seat.userId === currentUserId;
              return (
                <button
                  key={seat.seatIndex}
                  type="button"
                  onClick={() => {
                    if (isMe) onLeaveSeat();
                    else if (!occupied) onTakeSeat(seat.seatIndex);
                  }}
                  className={`group flex flex-col items-center p-2 rounded-2xl border transition cursor-pointer ${
                    seat.speaking
                      ? 'bg-emerald-500/25 border-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.5)]'
                      : occupied
                      ? 'bg-black/35 border-white/20 hover:border-amber-300/60'
                      : 'bg-black/20 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="relative">
                    {occupied ? (
                      <AvatarCharacter
                        preset={seat.avatarPreset}
                        photoUrl={seat.photoUrl}
                        name={seat.fullName}
                        size={42}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full border-2 border-dashed border-white/30 flex items-center justify-center text-white/60 text-xs font-black">
                        + {seat.seatIndex + 1}
                      </div>
                    )}

                    {occupied && (
                      <span
                        className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 ${
                          seat.muted ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                      >
                        {seat.muted ? (
                          <MicOff className="w-2.5 h-2.5 text-white" />
                        ) : (
                          <Mic className="w-2.5 h-2.5 text-white" />
                        )}
                      </span>
                    )}
                  </div>
                  <span className="mt-1.5 text-[10px] font-bold text-white play-keep-white truncate max-w-full">
                    {occupied ? (isMe ? 'You' : seat.fullName?.split(' ')[0]) : `Seat ${seat.seatIndex + 1}`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Voice Mic Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
            <div className="flex items-center gap-2">
              {mySeat ? (
                <>
                  <button
                    type="button"
                    onClick={onToggleMicMute}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      micMuted
                        ? 'bg-rose-500/80 text-white'
                        : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>
                      {micMuted
                        ? 'Mic Muted'
                        : connectedAudioPeers > 0
                        ? `🎧 Live (${connectedAudioPeers} Peers)`
                        : micActive
                        ? 'Mic Live On'
                        : 'Mic Unmuted'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onLeaveSeat}
                    className="px-3 py-1.5 rounded-xl bg-black/45 border border-white/20 text-xs font-bold text-white cursor-pointer hover:bg-black/65"
                  >
                    Leave Seat
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const free = room.seats.find((s) => !s.userId);
                    if (free) onTakeSeat(free.seatIndex);
                  }}
                  className="btn-3d-emerald px-3.5 py-1.5 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Join Voice Seat</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGiftTray(!showGiftTray)}
              className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black flex items-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5 text-black" />
              <span>Send Party Gift</span>
            </button>
          </div>

          {/* Expandable Gift Dock */}
          {showGiftTray && (
            <div className="p-2.5 rounded-2xl bg-black/55 border border-amber-400/40 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(Object.entries(giftsCatalog) as Array<[string, PartyGiftMeta]>).map(([gid, g]) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => onSendGift(gid, room.hostUserId)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-amber-400/25 border border-white/15 text-center cursor-pointer transition active:scale-95"
                >
                  <div className="text-xl">{g.icon}</div>
                  <div className="text-[10px] font-black text-white play-keep-white truncate">{g.label}</div>
                  <div className="text-[10px] text-amber-300 font-bold">🪙 {g.costCoins}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Party Chat & System Stream */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 keep-dark text-white p-3 space-y-2.5">
        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
          {room.messages.map((m) => (
            <div
              key={m.id}
              className={`text-xs px-2.5 py-1.5 rounded-xl ${
                m.type === 'gift'
                  ? 'bg-gradient-to-r from-amber-500/25 to-pink-500/25 border border-amber-400/40 text-amber-200 font-bold'
                  : m.type === 'system'
                  ? 'bg-indigo-950/60 border border-indigo-500/30 text-sky-200 font-semibold'
                  : 'bg-slate-900/90 text-slate-100'
              }`}
            >
              <span className="font-black text-amber-300 mr-1.5">
                {m.type === 'system' ? '🔔 System:' : `[Lv.${m.level}] ${m.fullName}:`}
              </span>
              <span>{m.text}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="मैसेज लिखें या Draw & Guess का शब्द टाइप करें..."
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-400"
          />
          <button
            type="submit"
            className="btn-3d-sapphire px-3.5 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
