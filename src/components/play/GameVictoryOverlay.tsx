import React, { useEffect, useState } from 'react';
import { Crown, RotateCcw, Sparkles, Trophy, X, Coins, Zap, Share2 } from 'lucide-react';
import { PartyGameId, PartyRoomDetailClient } from '../../types/playHub';
import { emitLiveToast } from '../../utils/celebrationBus';

export interface MatchRewardSnapshot {
  coinsDelta: number;
  xpDelta: number;
  winStreak?: number;
  didWin: boolean;
}

interface GameVictoryOverlayProps {
  isOpen: boolean;
  gameId: PartyGameId;
  gameLabel: string;
  room: PartyRoomDetailClient;
  currentUserId: string;
  reward: MatchRewardSnapshot | null;
  onClose: () => void;
  onRematch: (gameId: PartyGameId) => void;
}

function getTopEntries(
  room: PartyRoomDetailClient,
  currentUserId: string
): Array<{ name: string; scoreLabel: string; isMe: boolean }> {
  const gs = room.gameState;
  const uid = (currentUserId || '').trim().toUpperCase();
  if (gs.activeGame === 'quiz_battle' && gs.quiz?.scores?.length) {
    return gs.quiz.scores.slice(0, 3).map((s) => ({
      name: s.fullName,
      scoreLabel: `${s.score} pts`,
      isMe: (s.userId || '').trim().toUpperCase() === uid,
    }));
  }
  if (gs.activeGame === 'ludo_dice' && gs.dice?.players?.length) {
    return [...gs.dice.players]
      .sort((a, b) => b.position - a.position)
      .slice(0, 3)
      .map((p) => ({
        name: p.fullName,
        scoreLabel: `Pos ${p.position}`,
        isMe: (p.userId || '').trim().toUpperCase() === uid,
      }));
  }
  if (gs.activeGame === 'bomb_cats' && gs.bombCats?.players?.length) {
    return [...gs.bombCats.players]
      .sort((a, b) => Number(b.alive) - Number(a.alive))
      .slice(0, 3)
      .map((p) => ({
        name: p.fullName,
        scoreLabel: p.alive ? 'Survivor' : 'Out',
        isMe: (p.userId || '').trim().toUpperCase() === uid,
      }));
  }
  if (gs.activeGame === 'oh_my_card' && gs.ohMyCard?.players?.length) {
    return [...gs.ohMyCard.players]
      .sort((a, b) => a.hand.length - b.hand.length)
      .slice(0, 3)
      .map((p) => ({
        name: p.fullName,
        scoreLabel: `${p.hand.length} cards`,
        isMe: (p.userId || '').trim().toUpperCase() === uid,
      }));
  }
  return [];
}

export const GameVictoryOverlay: React.FC<GameVictoryOverlayProps> = ({
  isOpen,
  gameId,
  gameLabel,
  room,
  currentUserId,
  reward,
  onClose,
  onRematch,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const gs = room.gameState;
  const topEntries = getTopEntries(room, currentUserId);
  const myIdUpper = (currentUserId || '').trim().toUpperCase();
  const winnerText = gs.summaryText || `${gameLabel} round complete!`;
  const isWinner =
    Boolean(reward?.didWin) ||
    (Boolean(myIdUpper) && winnerText.toUpperCase().includes(myIdUpper));

  const coinsEarned = reward && reward.coinsDelta > 0 ? reward.coinsDelta : null;
  const xpEarned = reward && reward.xpDelta > 0 ? reward.xpDelta : null;

  const handleCopyInvite = async () => {
    try {
      const shareUrl = `${window.location.origin}/?room=${encodeURIComponent(`game:${gameId}@${room.roomId}`)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      emitLiveToast({
        kind: 'info',
        title: 'Room link copied',
        message: `Share this link to invite friends into ${gameLabel}.`,
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      emitLiveToast({
        kind: 'info',
        title: 'Room ready',
        message: `Invite code: ${room.inviteCode || room.roomId}`,
      });
    }
  };

  const medalStyles = [
    'bg-gradient-to-r from-amber-400/25 to-yellow-500/15 border-amber-300/60 text-amber-200',
    'bg-slate-800/80 border-slate-300/35 text-slate-100',
    'bg-orange-950/50 border-orange-400/35 text-orange-200',
  ];

  return (
    <div
      className="fixed inset-0 z-[1150] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-label="Match result and rewards"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-indigo-950 via-slate-950 to-slate-950 text-white shadow-[0_0_80px_rgba(251,191,36,0.35)]">
        {/* Decorative top glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-44 rounded-full bg-amber-400/25 blur-3xl"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close win screen"
          className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative p-5 sm:p-6 space-y-4 text-center">
          {/* Trophy Emblem */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.6)] animate-[bounce_1.6s_ease-in-out_infinite]">
              {isWinner ? <Crown className="w-9 h-9" /> : <Trophy className="w-8 h-8" />}
            </div>
            <div className="text-[11px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{gameLabel}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
              {isWinner ? 'Victory!' : 'Match Complete'}
            </h2>
            <p className="text-xs sm:text-sm font-bold text-emerald-300 max-w-xs">
              {winnerText}
            </p>
          </div>

          {/* Rewards Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-2.5">
              <div className="flex items-center justify-center gap-1 text-amber-300 text-[10px] font-black uppercase">
                <Coins className="w-3.5 h-3.5" />
                <span>Coins</span>
              </div>
              <div className="mt-0.5 text-base font-black text-white tabular-nums">
                {coinsEarned ? `+${coinsEarned}` : 'Live'}
              </div>
            </div>
            <div className="rounded-2xl border border-cyan-400/35 bg-cyan-500/10 p-2.5">
              <div className="flex items-center justify-center gap-1 text-cyan-300 text-[10px] font-black uppercase">
                <Zap className="w-3.5 h-3.5" />
                <span>XP</span>
              </div>
              <div className="mt-0.5 text-base font-black text-white tabular-nums">
                {xpEarned ? `+${xpEarned}` : 'Added'}
              </div>
            </div>
            <div className="rounded-2xl border border-fuchsia-400/35 bg-fuchsia-500/10 p-2.5">
              <div className="flex items-center justify-center gap-1 text-fuchsia-300 text-[10px] font-black uppercase">
                <Trophy className="w-3.5 h-3.5" />
                <span>Streak</span>
              </div>
              <div className="mt-0.5 text-base font-black text-white tabular-nums">
                {reward?.winStreak ? `${reward.winStreak}` : 'Active'}
              </div>
            </div>
          </div>

          {/* Mini Podium */}
          {topEntries.length > 0 && (
            <div className="space-y-1.5 text-left">
              {topEntries.map((entry, idx) => (
                <div
                  key={`${entry.name}-${idx}`}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-black ${
                    medalStyles[idx] || medalStyles[1]
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 w-5 text-center">#{idx + 1}</span>
                    <span className="truncate">
                      {entry.name}
                      {entry.isMe && (
                        <span className="ml-1.5 text-[10px] font-black text-emerald-300">(You)</span>
                      )}
                    </span>
                  </div>
                  <span className="shrink-0 tabular-nums opacity-90">{entry.scoreLabel}</span>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onRematch(gameId);
              }}
              className="w-full btn-3d-rainbow py-3 rounded-2xl text-sm font-black text-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-black" />
              <span>Rematch Now</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="py-2.5 px-3 rounded-2xl border border-indigo-400/40 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-100 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copied ? 'Copied!' : 'Invite Friends'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-3 rounded-2xl border border-white/15 bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-black cursor-pointer transition"
              >
                View Board
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
