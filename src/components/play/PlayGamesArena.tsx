import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bomb,
  Check,
  Coins,
  Crown,
  Dice5,
  Eraser,
  Eye,
  Flame,
  Gift,
  Headphones,
  Heart,
  HelpCircle,
  Mic,
  Palette,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Undo2,
  Users,
  Zap,
} from 'lucide-react';
import {
  DrawStroke,
  PartyGameId,
  PartyRoomDetailClient,
} from '../../types/playHub';
import { AvatarCharacter, GameArenaBackdrop } from './PlayArtworks';
import { KbcGameStage } from './KbcGameStage';
import { GameVictoryOverlay, MatchRewardSnapshot } from './GameVictoryOverlay';

interface PlayGamesArenaProps {
  room: PartyRoomDetailClient;
  activeTabGame: PartyGameId;
  currentUserId: string;
  drawSecretWord: string | null;
  spySecret: { word: string; role: 'spy' | 'civilian' } | null;
  werewolfRole: { role: 'killer' | 'detective' | 'crewmate'; seatNo: number } | null;
  liveStrokes: DrawStroke[];
  onStartGame: (gameId: PartyGameId) => void;
  onGameAction: (action: string, payload?: Record<string, any>) => void;
  onSendDrawStroke: (stroke: DrawStroke) => void;
  onDrawControl: (cmd: 'draw:undo' | 'draw:clear') => void;
  onSendGift: (giftId: string) => void;
  onSoloReward?: (gameId: 'tile_connect' | 'reflex_math', score: number) => Promise<void>;
  onTakeSeat?: (seatIndex: number) => void;
  onLeaveSeat?: () => void;
  onSpeakGameGuide?: (gameId: PartyGameId) => void;
  playerCoins?: number;
  playerXp?: number;
  playerWinStreak?: number;
}

import { soundFx } from '../../utils/soundFx';

// Shared Sound FX helper respecting user's Mute preference
function playTone(freq = 540, duration = 0.08, type: OscillatorType = 'sine') {
  soundFx.tone(freq, duration, type);
}

export const PlayGamesArena: React.FC<PlayGamesArenaProps> = ({
  room,
  activeTabGame,
  currentUserId,
  drawSecretWord,
  spySecret,
  werewolfRole,
  liveStrokes,
  onStartGame,
  onGameAction,
  onSendDrawStroke,
  onDrawControl,
  onSendGift,
  onTakeSeat,
  onLeaveSeat,
  onSpeakGameGuide,
  playerCoins = 0,
  playerXp = 0,
  playerWinStreak = 0,
}) => {
  const gs = room.gameState;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showVictoryOverlay, setShowVictoryOverlay] = useState(false);
  const [matchReward, setMatchReward] = useState<MatchRewardSnapshot | null>(null);
  const prevMatchStatusRef = useRef<string>(gs.status);
  const prevMatchGameRef = useRef<string>(gs.activeGame || '');
  const matchBaselineRef = useRef<{ coins: number; xp: number }>({
    coins: playerCoins,
    xp: playerXp,
  });

  useEffect(() => {
    if (gs.status !== 'playing') return;
    setNowMs(Date.now());
    const tid = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tid);
  }, [gs.status, gs.activeGame, gs.round]);

  // Capture baseline on game start and trigger live win screen + rewards popup on transition to finished
  useEffect(() => {
    const prevStatus = prevMatchStatusRef.current;
    const prevGame = prevMatchGameRef.current;
    prevMatchStatusRef.current = gs.status;
    prevMatchGameRef.current = gs.activeGame || '';

    if (gs.status === 'playing' && (prevStatus !== 'playing' || prevGame !== (gs.activeGame || ''))) {
      matchBaselineRef.current = { coins: playerCoins, xp: playerXp };
      setShowVictoryOverlay(false);
      setMatchReward(null);
      return;
    }

    if (gs.status === 'finished' && prevStatus === 'playing') {
      const coinsDelta = Math.max(0, playerCoins - matchBaselineRef.current.coins);
      const xpDelta = Math.max(0, playerXp - matchBaselineRef.current.xp);
      const myUpper = (currentUserId || '').trim().toUpperCase();
      const summaryUpper = (gs.summaryText || '').toUpperCase();
      const didWin =
        summaryUpper.includes('WON') ||
        summaryUpper.includes('WINNER') ||
        summaryUpper.includes('VICTORY') ||
        (Boolean(myUpper) && summaryUpper.includes(myUpper));
      setMatchReward({
        coinsDelta,
        xpDelta,
        winStreak: playerWinStreak || undefined,
        didWin,
      });
      setShowVictoryOverlay(true);
      soundFx.win();
    }
  }, [gs.status, gs.activeGame, gs.round, gs.summaryText, playerCoins, playerXp, playerWinStreak, currentUserId]);

  const secsLeft = (endsAt?: number | null) =>
    endsAt ? Math.max(0, Math.ceil((endsAt - nowMs) / 1000)) : null;

  // =========================================================================
  // 1. DRAW & GUESS CANVAS STATE
  // =========================================================================
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const currentPtsRef = useRef<number[]>([]);
  const [brushColor, setBrushColor] = useState('#16a34a');
  const [brushWidth, setBrushWidth] = useState(6);

  const dg = gs.drawGuess;
  const isDrawer = Boolean(dg && dg.drawerUserId === currentUserId);
  const combinedStrokes = useMemo(
    () => (dg?.strokes && liveStrokes.length < dg.strokes.length ? dg.strokes : liveStrokes.length > 0 ? liveStrokes : dg?.strokes || []),
    [dg?.strokes, liveStrokes]
  );

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#f0fdf4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const s of combinedStrokes) {
      if (!s.points || s.points.length < 4) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width * (canvas.width / 1000);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo((s.points[0] / 1000) * canvas.width, (s.points[1] / 1000) * canvas.height);
      for (let i = 2; i < s.points.length; i += 2) {
        ctx.lineTo((s.points[i] / 1000) * canvas.width, (s.points[i + 1] / 1000) * canvas.height);
      }
      ctx.stroke();
    }
  }, [combinedStrokes]);

  useEffect(() => {
    if (gs.activeGame === 'draw_guess') {
      redrawCanvas();
    }
  }, [gs.activeGame, redrawCanvas]);

  const toNormCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000);
    return [Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y))];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawer || gs.status !== 'playing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const [x, y] = toNormCoords(e);
    currentPtsRef.current = [x, y, x, y];
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !isDrawer) return;
    const [x, y] = toNormCoords(e);
    currentPtsRef.current.push(x, y);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx && currentPtsRef.current.length >= 4) {
      const pts = currentPtsRef.current;
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushWidth * (canvas.width / 1000);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo((pts[pts.length - 4] / 1000) * canvas.width, (pts[pts.length - 3] / 1000) * canvas.height);
      ctx.lineTo((x / 1000) * canvas.width, (y / 1000) * canvas.height);
      ctx.stroke();
    }
  };

  const handlePointerUp = () => {
    if (!drawingRef.current || !isDrawer) return;
    drawingRef.current = false;
    if (currentPtsRef.current.length >= 4) {
      onSendDrawStroke({
        color: brushColor,
        width: brushWidth,
        points: currentPtsRef.current.slice(0, 480),
      });
    }
    currentPtsRef.current = [];
  };

  // =========================================================================
  // 2. LOCAL CONTROLS FOR DRAW GUESS, SPY, QUIZ, COLOR
  // =========================================================================
  const [drawGuessInput, setDrawGuessInput] = useState('');
  const [spyClueInput, setSpyClueInput] = useState('');
  const [quizPick, setQuizPick] = useState<{ questionId: string; optionIndex: number } | null>(null);
  const [betAmount, setBetAmount] = useState(15);

  const isSelectedRoomGameActive = gs.activeGame === activeTabGame;

  return (
    <div className="relative overflow-hidden rounded-[26px] border border-[#e8c67c]/28 iois-concert-stage-bg keep-dark text-white p-2.5 sm:p-3.5 space-y-2.5 shadow-[0_16px_40px_rgba(8,3,24,0.68)]">
      <div className="opacity-35">
        <GameArenaBackdrop gameId={activeTabGame} />
      </div>

      <div className="relative z-10 space-y-2.5">
        {/* Clean Compact Arena Header & Launch Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/12">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-amber-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#ebcc82]" />
              <span className="truncate">
                {activeTabGame === 'draw_guess' && 'Draw & Guess — Live Studio'}
                {activeTabGame === 'whos_spy' && "Who's the Spy — Detective"}
                {activeTabGame === 'space_werewolf' && 'Space Werewolf'}
                {activeTabGame === 'mic_grab' && 'Mic Grab — Live Stage'}
                {activeTabGame === 'ludo_dice' && 'Ludo Dice Sprint'}
                {activeTabGame === 'gobang' && 'Gobang 5-in-a-Row'}
                {activeTabGame === 'bomb_cats' && 'BOMB Cats Survival'}
                {activeTabGame === 'oh_my_card' && 'Oh My Card Deck'}
                {activeTabGame === 'tic_tac_toe' && 'Tic-Tac-Toe 1v1'}
                {activeTabGame === 'quiz_battle' && 'Hindi & GK Quiz Royale'}
                {activeTabGame === 'color_arena' && 'Color Arena'}
                {activeTabGame === 'tile_connect' && 'Tile Connect Race'}
                {activeTabGame === 'reflex_math' && 'Speed Math Sprint'}
                {activeTabGame === 'kbc_crorepati' && 'कौन बनेगा IOIS COINS WINNER'}
              </span>
            </div>
            {isSelectedRoomGameActive && gs.summaryText && (
              <p className="text-[11px] text-emerald-300 font-semibold mt-0.5 truncate">{gs.summaryText}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onSpeakGameGuide && (
              <button
                type="button"
                onClick={() => onSpeakGameGuide(activeTabGame)}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-violet-100 text-[10.5px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
                title="इस खेल के नियम हिंदी Voice Guide में सुनें"
              >
                <Headphones className="w-3 h-3 shrink-0" />
                <span>Guide</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onStartGame(activeTabGame)}
              className="px-3 py-1 rounded-full bg-gradient-to-r from-[#8b72ff] to-[#6366f1] hover:brightness-110 border border-white/20 text-[10.5px] font-black text-white flex items-center gap-1 whitespace-nowrap cursor-pointer shadow transition"
            >
              <Play className="w-3 h-3 text-white fill-white" />
              <span>{isSelectedRoomGameActive ? 'New Round' : 'Start Game'}</span>
            </button>
          </div>
        </div>

        {isSelectedRoomGameActive && gs.status === 'finished' && !showVictoryOverlay && (
          <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-indigo-950/90 to-emerald-950/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-xs font-black text-amber-200 truncate">
                {gs.summaryText || 'Match finished!'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowVictoryOverlay(true)}
                className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-black text-white cursor-pointer"
              >
                Rewards
              </button>
              <button
                type="button"
                onClick={() => onStartGame(gs.activeGame)}
                className="btn-3d-rainbow px-3 py-1 rounded-xl text-[11px] font-black text-black cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3 text-black" />
                <span>Rematch</span>
              </button>
            </div>
          </div>
        )}

        {!isSelectedRoomGameActive ? (
          <div className="py-12 px-4 rounded-2xl bg-slate-950/55 border border-white/10 text-center space-y-3">
            <div className="text-sm font-black text-white">
              इस गेम को अभी लाइव रूम में शुरू करने के लिए ऊपर &quot;Start Game Now&quot; दबाएं!
            </div>
            <p className="text-xs text-slate-300">
              सभी खेलों में रियल-टाइम WebSocket मल्टीप्लेयर + लाइव रूम फ्रेंड्स स्क्वाड सक्रिय है।
            </p>
          </div>
        ) : (
          <>
          {/* ===================== A. DRAW & GUESS ===================== */}
          {gs.activeGame === 'draw_guess' && dg && (
            <div className="rounded-2xl overflow-hidden border-2 border-emerald-500/60 bg-emerald-50 text-slate-900">
              {/* Fresh Mint Green Top Header */}
              <div className="px-3.5 py-2.5 bg-gradient-to-r from-emerald-500 to-green-500 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-black/25 text-xs font-black play-keep-white">
                    {dg.revealedWord
                      ? `Word: ${dg.revealedWord}`
                      : isDrawer && drawSecretWord
                      ? `Draw: ${drawSecretWord}`
                      : `Hint: ${dg.wordHint} (${dg.wordLength} letters)`}
                  </span>
                  {gs.status === 'playing' && secsLeft(dg.roundEndsAt) !== null && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[11px] font-black tabular-nums">
                      ⏱️ {secsLeft(dg.roundEndsAt)}s
                    </span>
                  )}
                  <span className="text-xs font-bold text-emerald-50 play-keep-white">
                    Artist: {dg.drawerName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isDrawer && gs.status === 'playing' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onGameAction('draw:hint')}
                        className="px-2.5 py-1 rounded-lg bg-white/25 text-white text-[11px] font-black cursor-pointer hover:bg-white/35"
                      >
                        Reveal Hint
                      </button>
                      <button
                        type="button"
                        onClick={() => onGameAction('draw:ai_guess')}
                        className="px-2.5 py-1 rounded-lg bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
                      >
                        Ask Room Friend
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Live Draw & Guess Scoreboard Pills */}
              {dg.scores && dg.scores.length > 0 && (
                <div className="px-3 py-1.5 bg-emerald-950 text-white flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-black text-amber-300">Scores:</span>
                  {dg.scores.map((sc) => (
                    <span key={sc.userId} className="px-2 py-0.5 rounded-full bg-emerald-800/80 font-bold">
                      {sc.fullName}: {sc.score}
                    </span>
                  ))}
                </div>
              )}

              {/* Smooth Interactive Canvas */}
              <div className="p-2 bg-white">
                <canvas
                  ref={canvasRef}
                  width={760}
                  height={400}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  className="w-full h-56 sm:h-72 rounded-xl border border-emerald-200 bg-emerald-50/40 touch-none cursor-crosshair"
                />
              </div>

              {/* Palette & Controls Toolbar */}
              <div className="px-3 py-2 bg-emerald-100 border-t border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['#16a34a', '#ef4444', '#2563eb', '#eab308', '#9333ea', '#0f172a', '#92400e'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      disabled={!isDrawer}
                      onClick={() => setBrushColor(col)}
                      style={{ backgroundColor: col }}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer transition ${
                        brushColor === col ? 'border-slate-950 scale-115 shadow' : 'border-white'
                      }`}
                    />
                  ))}
                  <button
                    type="button"
                    disabled={!isDrawer}
                    onClick={() => setBrushColor('#f0fdf4')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                      brushColor === '#f0fdf4'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-800 border-emerald-300'
                    }`}
                    title="Eraser Brush"
                  >
                    Eraser
                  </button>
                  <input
                    type="range"
                    min={3}
                    max={18}
                    value={brushWidth}
                    disabled={!isDrawer}
                    onChange={(e) => setBrushWidth(Number(e.target.value))}
                    className="w-20 accent-emerald-600 ml-1"
                  />
                </div>

                {isDrawer && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDrawControl('draw:undo')}
                      className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-slate-900 text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" /> Undo
                    </button>
                    <button
                      type="button"
                      onClick={() => onDrawControl('draw:clear')}
                      className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" /> Clear
                    </button>
                  </div>
                )}
              </div>

              {/* Inline Guess Bar OR Finish Banner */}
              {gs.status === 'finished' ? (
                <div className="px-3.5 py-2.5 bg-emerald-700 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black play-keep-white">
                    🎉 राउंड समाप्त! सही शब्द था: &quot;{dg.revealedWord || dg.secretWord}&quot;
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartGame('draw_guess')}
                    className="btn-3d-gold px-3 py-1 rounded-lg text-slate-950 font-black cursor-pointer"
                  >
                    Next Round →
                  </button>
                </div>
              ) : !isDrawer ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!drawGuessInput.trim()) return;
                    onGameAction('draw:guess', { guess: drawGuessInput.trim() });
                    setDrawGuessInput('');
                  }}
                  className="px-3 py-2 bg-emerald-600 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={drawGuessInput}
                    onChange={(e) => setDrawGuessInput(e.target.value)}
                    placeholder="सही शब्द यहाँ लिखकर Guess करें (+40 Coins)..."
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    className="btn-3d-gold px-4 py-1.5 rounded-xl text-xs font-black text-slate-950 cursor-pointer shrink-0"
                  >
                    Guess
                  </button>
                </form>
              ) : (
                <div className="px-3 py-2 bg-emerald-600 text-white text-xs font-bold text-center play-keep-white">
                  कैनवास पर चित्र बनाएं — रूम के दोस्त चैट या गेस बॉक्स में सही शब्द पहचानेंगे!
                </div>
              )}
            </div>
          )}

          {/* ===================== B. WHO'S THE SPY ===================== */}
          {gs.activeGame === 'whos_spy' && gs.whosSpy && (
            <div className="rounded-2xl bg-slate-950/60 backdrop-blur-sm p-4 space-y-4 border border-sky-400/25">
              {/* Top Word Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-950/55 border border-sky-300/40">
                <div>
                  <div className="text-[11px] font-bold text-sky-200 uppercase flex items-center gap-2">
                    <span>Voice &amp; Text Spy Mode</span>
                    {spySecret?.role && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          spySecret.role === 'spy'
                            ? 'bg-rose-500 text-white'
                            : 'bg-emerald-500 text-slate-950'
                        }`}
                      >
                        Role: {spySecret.role.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="text-lg font-black text-white play-keep-white">
                    My word:{' '}
                    <span className="text-amber-300">
                      {spySecret?.word || gs.whosSpy.civilianWordReveal || 'Top Secret'}
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-sky-400/25 border border-sky-200/40 text-sm font-black text-white tabular-nums">
                  Round {gs.whosSpy.round} · {gs.whosSpy.phase.toUpperCase()}
                  {gs.status === 'playing' && secsLeft(gs.whosSpy.turnEndsAt) !== null
                    ? ` · ⏱️ ${secsLeft(gs.whosSpy.turnEndsAt)}s`
                    : ''}
                </span>
              </div>

              {/* Player Seats & Clue Bubbles */}
              {(() => {
                const alreadyVoted = gs.whosSpy.votedBy.includes(currentUserId);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {gs.whosSpy.players.map((pl) => (
                      <div
                        key={pl.userId}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                          !pl.alive
                            ? 'bg-black/40 border-rose-500/40 opacity-60'
                            : 'bg-white/15 border-white/25 backdrop-blur-sm'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-sky-950 text-sky-200 text-xs font-black flex items-center justify-center shrink-0">
                            {pl.seatNo}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white play-keep-white leading-snug break-words">
                              {pl.fullName}{' '}
                              {pl.roleReveal ? (
                                <span className={pl.roleReveal === 'spy' ? 'text-rose-300' : 'text-emerald-300'}>
                                  ({pl.roleReveal.toUpperCase()})
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[11px] text-amber-200 font-bold leading-snug break-words mt-0.5">
                              {pl.clue ? `"${pl.clue}"` : 'Waiting for clue...'}
                            </div>
                          </div>
                        </div>

                        {gs.whosSpy?.phase === 'voting' && pl.alive && (
                          <button
                            type="button"
                            disabled={alreadyVoted}
                            onClick={() => onGameAction('spy:vote', { targetUserId: pl.userId })}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 ${
                              alreadyVoted
                                ? 'bg-slate-800 text-slate-300 cursor-not-allowed'
                                : 'bg-amber-400 text-slate-950 cursor-pointer hover:bg-amber-300'
                            }`}
                          >
                            {alreadyVoted ? `Votes: ${pl.votes}` : `Vote (${pl.votes})`}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Clue Input / Voting Action Bar */}
              {gs.whosSpy.phase === 'clues' && (
                <div className="flex flex-wrap items-center gap-2 bg-slate-950/50 p-3 rounded-2xl border border-white/15">
                  <input
                    type="text"
                    value={spyClueInput}
                    onChange={(e) => setSpyClueInput(e.target.value)}
                    placeholder="अपने शब्द के बारे में 1 छोटा संकेत (Clue) लिखें..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-sky-400/40 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onGameAction('spy:clue', { clue: spyClueInput || 'काफी खास चीज़ है!' });
                      setSpyClueInput('');
                    }}
                    className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
                  >
                    Submit Clue
                  </button>
                  <button
                    type="button"
                    onClick={() => onGameAction('spy:done')}
                    className="btn-3d-emerald px-4 py-2 rounded-xl text-xs font-black text-white cursor-pointer"
                  >
                    Done → Start Vote
                  </button>
                </div>
              )}

              {gs.whosSpy.phase === 'voting' && gs.whosSpy.votedBy.includes(currentUserId) && (
                <div className="p-2.5 rounded-xl bg-slate-950/60 text-center text-xs font-bold text-emerald-300">
                  ✓ आपका वोट दर्ज हो चुका है — परिणाम आ रहा है...
                </div>
              )}

              {gs.whosSpy.phase === 'result' && (
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-400/60 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-200">
                  <div>
                    Civilian Word: <span className="text-white">{gs.whosSpy.civilianWordReveal}</span> · Spy Word:{' '}
                    <span className="text-rose-300">{gs.whosSpy.spyWordReveal}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartGame('whos_spy')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Play Next Round
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== C. SPACE WEREWOLF ===================== */}
          {gs.activeGame === 'space_werewolf' && gs.spaceWerewolf && (
            <div className="rounded-2xl bg-slate-950/60 backdrop-blur-sm p-4 space-y-4 border border-indigo-400/25">
              {/* Role Identity Badge */}
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`px-6 py-2 rounded-2xl border-2 font-black text-sm sm:text-base shadow-xl flex items-center gap-3 ${
                    werewolfRole?.role === 'killer'
                      ? 'bg-gradient-to-r from-rose-600 to-red-700 border-rose-200 text-white'
                      : werewolfRole?.role === 'detective'
                      ? 'bg-gradient-to-r from-sky-600 to-blue-700 border-sky-200 text-white'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-700 border-emerald-200 text-white'
                  }`}
                >
                  <span>Identity:</span>
                  <span className="uppercase tracking-wider">
                    {werewolfRole?.role || 'Crewmate'} (Seat #{werewolfRole?.seatNo || 1})
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-slate-300 text-center">
                  {werewolfRole?.role === 'killer'
                    ? 'मिशन: रात में किसी Crewmate को Target करें और वोटिंग से बचें!'
                    : werewolfRole?.role === 'detective'
                    ? 'मिशन: रात में संदिग्ध सीट Inspect करें और वोटिंग में Killer पकड़ें!'
                    : 'मिशन: टास्क पूरा करें और मीटिंग में Killer को वोट करके बाहर करें!'}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-center text-xs font-bold text-amber-300">
                <span>{gs.spaceWerewolf.lastNightEvent}</span>
                {gs.status === 'playing' && secsLeft(gs.spaceWerewolf.endsAt) !== null && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black tabular-nums">
                    {gs.spaceWerewolf.phase.toUpperCase()} · ⏱️ {secsLeft(gs.spaceWerewolf.endsAt)}s
                  </span>
                )}
              </div>

              {gs.spaceWerewolf.inspectedHint && (
                <div className="p-2 rounded-xl bg-sky-950/70 border border-sky-400/40 text-center text-xs font-bold text-sky-200">
                  {gs.spaceWerewolf.inspectedHint}
                </div>
              )}

              {(() => {
                const swMe = gs.spaceWerewolf.players.find((p) => p.userId === currentUserId);
                const iAmAlive = Boolean(swMe?.alive ?? true);
                const alreadyVoted = gs.spaceWerewolf.votedBy.includes(currentUserId);

                return (
                  <>
                    {!iAmAlive && gs.spaceWerewolf.phase !== 'result' && (
                      <div className="p-2 rounded-xl bg-rose-950/70 border border-rose-500/40 text-center text-xs font-bold text-rose-200">
                        👻 आप इस राउंड में बाहर हो चुके हैं — बाकी खिलाड़ियों का मैच लाइव देखें!
                      </div>
                    )}

                    {/* Lineup of 8 Space Crewmates with numbered badges */}
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-1">
                      {gs.spaceWerewolf.players.map((pl) => (
                        <div
                          key={pl.seatNo}
                          className={`flex flex-col items-center p-2 rounded-2xl border ${
                            !pl.alive
                              ? 'bg-black/60 border-rose-500/40 opacity-45 grayscale'
                              : 'bg-white/10 border-white/20'
                          }`}
                        >
                          <div className="relative">
                            <AvatarCharacter
                              preset={pl.avatarPreset}
                              name={pl.fullName}
                              size={44}
                              preferAvatar
                            />
                            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] flex items-center justify-center border border-slate-900">
                              {pl.seatNo}
                            </span>
                          </div>
                          <div className="mt-1.5 text-[10px] font-black text-white play-keep-white leading-tight text-center break-words max-w-full">
                            {pl.fullName}
                          </div>
                          {pl.roleReveal && (
                            <div className="text-[9px] font-black uppercase text-rose-300">{pl.roleReveal}</div>
                          )}

                          {pl.alive && gs.spaceWerewolf?.phase === 'night' && iAmAlive && (
                            <button
                              type="button"
                              onClick={() => onGameAction('sw:night_action', { targetSeatNo: pl.seatNo })}
                              className="mt-1 px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[9px] font-black cursor-pointer"
                            >
                              {werewolfRole?.role === 'killer'
                                ? 'Target'
                                : werewolfRole?.role === 'detective'
                                ? 'Inspect'
                                : 'Task'}
                            </button>
                          )}

                          {pl.alive && gs.spaceWerewolf?.phase === 'voting' && iAmAlive && (
                            <button
                              type="button"
                              disabled={alreadyVoted}
                              onClick={() => onGameAction('sw:vote', { targetSeatNo: pl.seatNo })}
                              className={`mt-1 px-2 py-0.5 rounded-lg text-[9px] font-black ${
                                alreadyVoted
                                  ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                  : 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                              }`}
                            >
                              {alreadyVoted ? `Votes: ${pl.votes}` : `Eject (${pl.votes})`}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {gs.spaceWerewolf.phase === 'result' && (
                      <div className="p-3 rounded-2xl bg-slate-950/80 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-black text-amber-300">
                          🏆 {gs.summaryText || 'Space Werewolf मिशन समाप्त!'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onStartGame('space_werewolf')}
                          className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                        >
                          New Mission
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* ===================== D. MIC GRAB KARAOKE STAGE ===================== */}
          {gs.activeGame === 'mic_grab' && gs.micGrab && (
            <div className="rounded-2xl bg-slate-950/60 backdrop-blur-sm p-4 space-y-4 border border-pink-400/25 relative overflow-hidden">
              {/* Top Singer Badge + Heart HP Meter */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-black/35 text-xs font-black text-pink-200 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-amber-300" />
                  <span>{gs.micGrab.songTitle}</span>
                </span>
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-pink-400 fill-pink-400 animate-pulse" />
                  <div className="w-28 h-2.5 rounded-full bg-black/45 overflow-hidden border border-white/20">
                    <div
                      className="h-full bg-gradient-to-r from-pink-400 to-amber-300 transition-all"
                      style={{ width: `${gs.micGrab.hpScore}%` }}
                    />
                  </div>
                  <span className="text-xs font-black text-amber-300 tabular-nums">
                    HP {gs.micGrab.hpScore}
                  </span>
                </div>
              </div>

              {/* Synced Lyrics Deck */}
              <div className="p-4 rounded-2xl bg-black/35 border border-white/15 text-center space-y-2">
                {gs.micGrab.lyrics.map((line, i) => {
                  const active = i === gs.micGrab?.activeLineIndex;
                  return (
                    <div
                      key={i}
                      className={`transition-all ${
                        active
                          ? 'text-base sm:text-lg font-black text-amber-300 scale-105 drop-shadow'
                          : 'text-xs text-purple-200/70 font-semibold'
                      }`}
                    >
                      {line}
                    </div>
                  );
                })}
              </div>

              {/* Center Spotlight Singer */}
              <div className="flex flex-col items-center gap-2 py-2">
                <div className="p-2 rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-amber-400 shadow-[0_0_35px_rgba(236,72,153,0.65)]">
                  <AvatarCharacter
                    preset={{
                      style: 'queen',
                      hairColor: '#f59e0b',
                      shirtColor: '#ec4899',
                      accessory: 'headphones',
                      bg: '#fdf2f8',
                    }}
                    size={72}
                    preferAvatar
                  />
                </div>
                <div className="text-xs font-black text-white play-keep-white">
                  On Stage: {gs.micGrab.singerName || 'Stage Open'} · 👏 {gs.micGrab.cheersCount} Cheers
                </div>
              </div>

              {/* Singing Queue */}
              {gs.micGrab.queue && gs.micGrab.queue.length > 0 && (
                <div className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-black text-amber-300">Next Queue:</span>
                  {gs.micGrab.queue.map((q, idx) => (
                    <span key={q.userId} className="px-2 py-0.5 rounded-full bg-purple-900/80 text-white font-bold">
                      #{idx + 1} {q.fullName}
                    </span>
                  ))}
                </div>
              )}

              {/* Karaoke Actions */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onGameAction('mic:sing_line')}
                  className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
                >
                  🎶 Sing Next Line
                </button>
                <button
                  type="button"
                  onClick={() => onGameAction('mic:grab')}
                  className="btn-3d-emerald px-4 py-2 rounded-xl text-xs font-black text-white cursor-pointer"
                >
                  🎤 Grab Mic
                </button>
                <button
                  type="button"
                  onClick={() => onGameAction('mic:next_song')}
                  className="btn-3d-dark px-3.5 py-2 rounded-xl text-xs font-black text-amber-300 cursor-pointer"
                >
                  🎵 Change Song
                </button>
                <button
                  type="button"
                  onClick={() => onGameAction('mic:join_queue')}
                  className="btn-3d-sapphire px-3.5 py-2 rounded-xl text-xs font-black text-white cursor-pointer"
                >
                  {gs.micGrab.queue.some((q) => q.userId === currentUserId) ? 'Leave Queue' : '🎟️ Join Queue'}
                </button>
                <button
                  type="button"
                  onClick={() => onGameAction('mic:cheer')}
                  className="btn-3d-sapphire px-4 py-2 rounded-xl text-xs font-black text-white cursor-pointer"
                >
                  👏 Cheer Singer
                </button>
                <button
                  type="button"
                  onClick={() => onSendGift('rocket')}
                  className="btn-3d-ruby px-4 py-2 rounded-xl text-xs font-black text-white cursor-pointer"
                >
                  🚀 Rocket Gift
                </button>
              </div>
            </div>
          )}

          {/* ===================== E. GOBANG (5 IN A ROW) ===================== */}
          {gs.activeGame === 'gobang' && gs.gobang && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-xl border font-black ${
                      gs.status === 'playing' && gs.gobang.turn === 'B'
                        ? 'bg-slate-800 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    ● Black: {gs.gobang.players.B?.fullName || 'Waiting'}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-xl border font-black ${
                      gs.status === 'playing' && gs.gobang.turn === 'W'
                        ? 'bg-slate-100 border-amber-400 text-slate-950'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    ○ White: {gs.gobang.players.W?.fullName || 'Open Slot'}
                  </span>
                </div>
                {!gs.gobang.players.W && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onGameAction('gobang:join')}
                      className="btn-3d-emerald px-3 py-1 rounded-xl font-black text-white cursor-pointer"
                    >
                      Join as White
                    </button>
                    <button
                      type="button"
                      onClick={() => onGameAction('gobang:bot_join')}
                      className="btn-3d-gold px-3 py-1 rounded-xl font-black text-slate-950 flex items-center gap-1 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" /> Invite Room Player
                    </button>
                  </div>
                )}
              </div>

              <div className="max-w-sm mx-auto p-2.5 rounded-2xl bg-amber-300 border-4 border-amber-700 shadow-2xl">
                <div className="grid grid-cols-11 gap-0.5 bg-amber-700/40 p-1 rounded-lg">
                  {gs.gobang.board.map((cell, idx) => {
                    const isWin = gs.gobang?.winningCells?.includes(idx);
                    const isLast = gs.gobang?.lastMove === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={gs.status !== 'playing' || cell !== null}
                        onClick={() => {
                          playTone(580, 0.05);
                          onGameAction('gobang:move', { cell: idx });
                        }}
                        className={`aspect-square rounded-sm flex items-center justify-center bg-amber-200 hover:bg-amber-100 cursor-pointer relative ${
                          isWin ? 'ring-2 ring-emerald-600 bg-emerald-200' : ''
                        }`}
                      >
                        {cell && (
                          <span
                            className={`w-[82%] h-[82%] rounded-full shadow-md flex items-center justify-center ${
                              cell === 'B'
                                ? 'bg-gradient-to-br from-slate-600 to-slate-950'
                                : 'bg-gradient-to-br from-white to-slate-300 border border-slate-400'
                            } ${isLast ? 'ring-2 ring-amber-400' : ''}`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {gs.status === 'finished' && (
                <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">🏆 {gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('gobang')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Play Rematch
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== F. BOMB CATS ===================== */}
          {gs.activeGame === 'bomb_cats' && gs.bombCats && (
            <div className="rounded-2xl bg-slate-950/60 backdrop-blur-sm p-4 space-y-4 border border-rose-400/25">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-black text-amber-300">
                  <span>💣 Bomb Fuse Danger Meter</span>
                  <span>{gs.bombCats.fusePercent}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-black/50 overflow-hidden border border-white/15">
                  <div
                    className={`h-full transition-all ${
                      gs.bombCats.fusePercent <= 35 ? 'bg-rose-500 animate-pulse' : 'bg-amber-400'
                    }`}
                    style={{ width: `${gs.bombCats.fusePercent}%` }}
                  />
                </div>
                <p className="text-xs font-bold text-white text-center">{gs.bombCats.roundEvent}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {gs.bombCats.players.map((pl, idx) => {
                  const hasBomb = idx === gs.bombCats?.holderIndex && pl.alive && gs.status === 'playing';
                  return (
                    <div
                      key={pl.userId}
                      className={`p-3 rounded-2xl border text-center ${
                        !pl.alive
                          ? 'bg-black/45 border-rose-500/40 opacity-50'
                          : hasBomb
                          ? 'bg-rose-600/35 border-amber-300 shadow-[0_0_25px_rgba(244,63,94,0.6)]'
                          : 'bg-white/10 border-white/20'
                      }`}
                    >
                      <div className="text-2xl mb-1">{!pl.alive ? '💥' : hasBomb ? '💣🐱' : '😺'}</div>
                      <div className="text-xs font-black text-white play-keep-white">{pl.fullName}</div>
                      <div className="text-[11px] text-sky-200 font-bold">
                        {pl.alive ? `🛡️ Shields: ${pl.shields}` : 'Eliminated'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {gs.status === 'playing' &&
                gs.bombCats.players[gs.bombCats.holderIndex]?.userId === currentUserId && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        playTone(620, 0.08);
                        onGameAction('bomb:pass');
                      }}
                      className="btn-3d-ruby px-5 py-2.5 rounded-xl text-xs font-black text-white cursor-pointer"
                    >
                      💣 Pass Bomb Quick!
                    </button>
                    {gs.bombCats.players[gs.bombCats.holderIndex].shields > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          playTone(840, 0.1);
                          onGameAction('bomb:defuse');
                        }}
                        className="btn-3d-emerald px-4 py-2.5 rounded-xl text-xs font-black text-white cursor-pointer"
                      >
                        🛡️ Use Shield (+Fuse)
                      </button>
                    )}
                  </div>
                )}

              {gs.status === 'finished' && (
                <div className="p-3 rounded-2xl bg-slate-950/80 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">🏆 {gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('bomb_cats')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== G. OH MY CARD ===================== */}
          {gs.activeGame === 'oh_my_card' && gs.ohMyCard && (
            <div className="rounded-2xl bg-slate-950/60 backdrop-blur-sm p-4 space-y-4 border border-teal-400/25">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-200">{gs.ohMyCard.lastAction}</span>
                <div className="flex flex-wrap gap-1.5">
                  {gs.ohMyCard.players.map((pl, i) => (
                    <span
                      key={pl.userId}
                      className={`px-2 py-0.5 rounded-full font-black ${
                        i === gs.ohMyCard?.turnIndex && gs.status === 'playing'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-black/40 text-white'
                      }`}
                    >
                      {pl.fullName.split(' ')[0]} ({pl.hand.length})
                    </span>
                  ))}
                </div>
              </div>

              {/* Center Discard Top Card */}
              <div className="flex items-center justify-center gap-4 py-2">
                <div
                  className={`w-20 h-28 rounded-2xl border-4 border-white shadow-2xl flex items-center justify-center text-2xl font-black text-white ${
                    gs.ohMyCard.topCard.color === 'red'
                      ? 'bg-rose-500'
                      : gs.ohMyCard.topCard.color === 'blue'
                      ? 'bg-sky-500'
                      : gs.ohMyCard.topCard.color === 'emerald'
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                  }`}
                >
                  {gs.ohMyCard.topCard.value}
                </div>

                {gs.status === 'playing' &&
                  gs.ohMyCard.players[gs.ohMyCard.turnIndex]?.userId === currentUserId && (
                    <button
                      type="button"
                      onClick={() => onGameAction('card:draw')}
                      className="btn-3d-gold px-4 py-2.5 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
                    >
                      + Draw Card
                    </button>
                  )}
              </div>

              {/* My Cards Hand */}
              {(() => {
                const me = gs.ohMyCard.players.find((p) => p.userId === currentUserId);
                const myTurn =
                  gs.status === 'playing' &&
                  gs.ohMyCard.players[gs.ohMyCard.turnIndex]?.userId === currentUserId;
                if (!me) return null;
                return (
                  <div className="space-y-2">
                    <div className="text-xs font-black text-center text-cyan-200">
                      Your Cards ({me.hand.length}) {gs.status === 'finished' ? '— Match Ended' : myTurn ? '— Your Turn!' : '(Waiting...)'}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {me.hand.map((card) => {
                        const playable =
                          myTurn &&
                          (card.color === gs.ohMyCard?.topCard.color ||
                            card.value === gs.ohMyCard?.topCard.value);
                        return (
                          <button
                            key={card.id}
                            type="button"
                            disabled={!playable}
                            onClick={() => {
                              playTone(640, 0.07);
                              onGameAction('card:play', { cardId: card.id });
                            }}
                            className={`w-14 h-20 rounded-xl border-2 text-lg font-black text-white transition shadow-lg ${
                              card.color === 'red'
                                ? 'bg-rose-500'
                                : card.color === 'blue'
                                ? 'bg-sky-500'
                                : card.color === 'emerald'
                                ? 'bg-emerald-500'
                                : 'bg-amber-500'
                            } ${
                              playable
                                ? 'border-white -translate-y-1 cursor-pointer hover:scale-105'
                                : 'border-white/30 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            {card.value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {gs.status === 'finished' && (
                <div className="p-3 rounded-2xl bg-slate-950/80 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">🏆 {gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('oh_my_card')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Deal New Hand
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== H. LUDO DICE SPRINT ===================== */}
          {gs.activeGame === 'ludo_dice' && gs.dice && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-sky-200 font-bold">{gs.dice.lastEvent}</span>
                {gs.status === 'waiting' && (
                  <div className="flex gap-2">
                    {!gs.dice.players.some((p) => p.userId === currentUserId) && (
                      <button
                        type="button"
                        onClick={() => onGameAction('dice:join')}
                        className="btn-3d-emerald px-3 py-1 rounded-xl font-black text-white cursor-pointer"
                      >
                        Join Race
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onGameAction('dice:bot_join')}
                      className="btn-3d-gold px-3 py-1 rounded-xl font-black text-slate-950 flex items-center gap-1 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" /> Add Room Friends
                    </button>
                  </div>
                )}
              </div>

              <div className="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] font-bold text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>⚡ Boost +2: Steps 7, 14, 21</span>
                <span>🌀 Slip -2: Step 18</span>
                <span>🎲 Roll 6: Bonus Turn</span>
              </div>

              <div className="space-y-2">
                {gs.dice.players.map((p, idx) => (
                  <div key={p.userId} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between text-xs font-black">
                      <span style={{ color: p.color }}>
                        {p.fullName} {idx === gs.dice?.turnIndex && gs.status === 'playing' ? '🎲 (Turn)' : ''}
                      </span>
                      <span className="tabular-nums text-amber-300">
                        {p.position} / {gs.dice?.target} {p.lastRoll ? `(Last: 🎲${p.lastRoll})` : ''}
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden relative">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, (p.position / (gs.dice?.target || 30)) * 100)}%`,
                          backgroundColor: p.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {gs.status === 'playing' &&
                gs.dice.players[gs.dice.turnIndex]?.userId === currentUserId && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        playTone(760, 0.08);
                        onGameAction('dice:roll');
                      }}
                      className="btn-3d-rainbow px-6 py-2.5 rounded-xl text-sm font-black text-black cursor-pointer inline-flex items-center gap-2"
                    >
                      <Dice5 className="w-4 h-4 text-black" />
                      <span>Roll Dice</span>
                    </button>
                  </div>
                )}

              {gs.status === 'finished' && (
                <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">🏆 {gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('ludo_dice')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    New Race
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== I. TIC-TAC-TOE ===================== */}
          {gs.activeGame === 'tic_tac_toe' && gs.ttt && (
            <div className="space-y-3 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span
                  className={`px-3 py-1 rounded-xl border font-black ${
                    gs.status === 'playing' && gs.ttt.turn === 'X'
                      ? 'bg-amber-400 text-slate-950 border-white'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  ✕ {gs.ttt.players.X?.fullName || 'Player 1'}
                </span>
                <span className="text-slate-400 font-black">VS</span>
                <span
                  className={`px-3 py-1 rounded-xl border font-black ${
                    gs.status === 'playing' && gs.ttt.turn === 'O'
                      ? 'bg-sky-400 text-slate-950 border-white'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  ◯ {gs.ttt.players.O?.fullName || 'Open Slot'}
                </span>
              </div>

              {!gs.ttt.players.O && (
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onGameAction('ttt:join')}
                    className="btn-3d-emerald px-3.5 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer"
                  >
                    Join as O
                  </button>
                  <button
                    type="button"
                    onClick={() => onGameAction('ttt:bot_join')}
                    className="btn-3d-gold px-3.5 py-1.5 rounded-xl text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" /> Invite Club Player
                  </button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
                {gs.ttt.board.map((val, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={gs.status !== 'playing' || val !== null}
                    onClick={() => {
                      playTone(540, 0.05);
                      onGameAction('ttt:move', { cell: idx });
                    }}
                    className={`h-20 rounded-2xl text-3xl font-black border-2 transition cursor-pointer ${
                      gs.ttt?.winningLine?.includes(idx)
                        ? 'bg-emerald-500/30 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 hover:border-amber-400 text-white'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>

              {gs.status === 'finished' && (
                <div className="p-3 rounded-2xl bg-slate-900 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">{gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('tic_tac_toe')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Play Rematch
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== J. QUIZ BATTLE ===================== */}
          {gs.activeGame === 'quiz_battle' && gs.quiz && (
            <div className="space-y-3">
              {/* Live Scoreboard Strip */}
              {gs.quiz.scores && gs.quiz.scores.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {gs.quiz.scores.map((sc, i) => (
                    <span
                      key={sc.userId}
                      className={`px-2.5 py-1 rounded-xl font-black border ${
                        i === 0
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                          : 'bg-slate-900 border-slate-800 text-slate-200'
                      }`}
                    >
                      #{i + 1} {sc.fullName}: <span className="tabular-nums">{sc.score}</span>
                    </span>
                  ))}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-indigo-950/60 border border-indigo-400/40">
                <div className="flex items-center justify-between gap-2 text-xs font-black text-amber-300 mb-1">
                  <span>
                    Question {gs.quiz.questionIndex + 1} / {gs.quiz.totalQuestions}
                  </span>
                  {gs.status === 'playing' && secsLeft(gs.quiz.roundEndsAt) !== null && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 tabular-nums">
                      ⏱️ {secsLeft(gs.quiz.roundEndsAt)}s
                    </span>
                  )}
                </div>
                <div className="text-sm sm:text-base font-black text-white">{gs.quiz.question}</div>
              </div>

              {(() => {
                const answered = gs.quiz.answeredThisRound.includes(currentUserId);
                const myPick = quizPick?.questionId === gs.quiz.questionId ? quizPick.optionIndex : null;
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {gs.quiz.options.map((opt, idx) => {
                      const isReveal = gs.quiz?.revealCorrectIndex === idx;
                      const isMyWrongPick =
                        gs.quiz?.revealCorrectIndex !== null &&
                        gs.quiz?.revealCorrectIndex !== undefined &&
                        myPick === idx &&
                        myPick !== gs.quiz?.revealCorrectIndex;
                      const isMyPendingPick = gs.quiz?.revealCorrectIndex === null && myPick === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={gs.status !== 'playing' || answered}
                          onClick={() => {
                            playTone(620, 0.06);
                            setQuizPick({ questionId: gs.quiz!.questionId, optionIndex: idx });
                            onGameAction('quiz:answer', { optionIndex: idx });
                          }}
                          className={`p-3 rounded-xl text-left text-xs sm:text-sm font-black border transition ${
                            isReveal
                              ? 'bg-emerald-500 text-slate-950 border-white'
                              : isMyWrongPick
                              ? 'bg-rose-600 text-white border-rose-300'
                              : isMyPendingPick
                              ? 'bg-indigo-600 text-white border-amber-300'
                              : 'bg-slate-900 hover:bg-indigo-900/60 border-slate-700 text-white cursor-pointer disabled:opacity-70'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {gs.status === 'finished' && (
                <div className="p-3.5 rounded-2xl bg-emerald-950/75 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">🏆 {gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('quiz_battle')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Play New Quiz (5 Qs)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== K. COLOR ARENA ===================== */}
          {gs.activeGame === 'color_arena' && gs.colorArena && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-300">Round #{gs.colorArena.roundId}</span>
                  {gs.status === 'playing' && secsLeft(gs.colorArena.endsAt) !== null && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black tabular-nums">
                      ⏱️ {secsLeft(gs.colorArena.endsAt)}s
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {[10, 25, 50].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setBetAmount(amt)}
                      className={`px-2.5 py-1 rounded-lg font-black cursor-pointer ${
                        betAmount === amt ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {amt} IOIS
                    </button>
                  ))}
                </div>
              </div>

              {gs.colorArena.lastResult && (
                <div className="p-2.5 rounded-xl bg-slate-900 border border-amber-400/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-slate-200">
                    Last Round #{gs.colorArena.lastResult.roundId} Result:
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-black uppercase ${
                        gs.colorArena.lastResult.color === 'red'
                          ? 'bg-rose-600 text-white'
                          : gs.colorArena.lastResult.color === 'gold'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {gs.colorArena.lastResult.color} · {gs.colorArena.lastResult.number}
                    </span>
                    <span className="text-emerald-300 font-bold tabular-nums">
                      Payout: +{gs.colorArena.lastResult.totalPayoutCoins} IOIS Coins
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={gs.status !== 'playing'}
                  onClick={() => {
                    playTone(580, 0.06);
                    onGameAction('color:bet', { choice: 'red', amount: betAmount });
                  }}
                  className="py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 font-black text-xs text-white cursor-pointer"
                >
                  RED (2x)
                </button>
                <button
                  type="button"
                  disabled={gs.status !== 'playing'}
                  onClick={() => {
                    playTone(720, 0.06);
                    onGameAction('color:bet', { choice: 'gold', amount: betAmount });
                  }}
                  className="py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 font-black text-xs text-slate-950 cursor-pointer"
                >
                  GOLD 0/5 (4x)
                </button>
                <button
                  type="button"
                  disabled={gs.status !== 'playing'}
                  onClick={() => {
                    playTone(620, 0.06);
                    onGameAction('color:bet', { choice: 'emerald', amount: betAmount });
                  }}
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 font-black text-xs text-white cursor-pointer"
                >
                  EMERALD (2x)
                </button>
              </div>

              {/* 0–9 Lucky Numbers (6x Payout) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-black text-amber-300">Lucky Number Picks (6x Payout):</div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                    const bgClass =
                      num === 0 || num === 5
                        ? 'bg-amber-500/85 text-slate-950 hover:bg-amber-400'
                        : num % 2 === 0
                        ? 'bg-rose-600/85 text-white hover:bg-rose-500'
                        : 'bg-emerald-600/85 text-white hover:bg-emerald-500';
                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={gs.status !== 'playing'}
                        onClick={() => {
                          playTone(660, 0.05);
                          onGameAction('color:bet', { choice: String(num), amount: betAmount });
                        }}
                        className={`py-2 rounded-xl font-black text-xs cursor-pointer disabled:opacity-45 transition ${bgClass}`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Bets List */}
              {gs.colorArena.bets.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-[11px] font-black text-slate-400">
                    Active Round Bets ({gs.colorArena.bets.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {gs.colorArena.bets.map((b, i) => (
                      <span key={`${b.userId}-${i}`} className="px-2 py-0.5 rounded-lg bg-slate-800 text-[11px] font-bold text-amber-200">
                        {b.fullName}: {b.choice.toUpperCase()} ({b.amount} IOIS)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {gs.status === 'finished' && (
                <div className="p-3 rounded-2xl bg-slate-900 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">{gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('color_arena')}
                    className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Start Next Round
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== L. TILE CONNECT LIVE ARENA ===================== */}
          {gs.activeGame === 'tile_connect' && gs.tileConnect && (
            <div className="rounded-2xl bg-slate-950/60 backdrop-blur-sm p-4 space-y-4 border border-violet-400/25">
              {/* Live Multiplayer Scoreboard */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {gs.tileConnect.scores.map((sc, i) => (
                    <span
                      key={sc.userId}
                      className={`px-2.5 py-1 rounded-xl font-black border tabular-nums ${
                        sc.userId === currentUserId
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                          : i === 0
                          ? 'bg-violet-500/20 border-violet-400/40 text-violet-200'
                          : 'bg-slate-900 border-slate-800 text-slate-200'
                      }`}
                    >
                      {sc.fullName}: {sc.score} pts ({sc.pairs}/8)
                    </span>
                  ))}
                </div>
                <span className="text-[11px] font-bold text-violet-200">
                  {gs.tileConnect.lastEvent}
                </span>
              </div>

              {/* Clean High-Contrast 4x4 Tile Grid */}
              <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto">
                {gs.tileConnect.tiles.map((t, idx) => {
                  const selected = gs.tileConnect?.selectedByUser?.[currentUserId] === idx;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={t.matched || gs.status !== 'playing'}
                      onClick={() => {
                        playTone(selected ? 340 : 560, 0.06);
                        onGameAction('tile:pick', { index: idx });
                      }}
                      className={`h-16 sm:h-20 rounded-2xl text-3xl flex items-center justify-center transition cursor-pointer shadow-lg ${
                        t.matched
                          ? 'bg-emerald-500/15 border border-emerald-400/25 opacity-25 scale-90 cursor-default'
                          : selected
                          ? 'bg-amber-300 border-4 border-white scale-105 shadow-[0_0_20px_rgba(253,224,71,0.7)]'
                          : 'bg-amber-50 hover:bg-white border-2 border-violet-300 active:scale-95'
                      }`}
                    >
                      <span>{t.emoji}</span>
                    </button>
                  );
                })}
              </div>

              {gs.status === 'finished' && (
                <div className="p-3.5 rounded-2xl bg-emerald-950/75 border border-emerald-400/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300">🏆 {gs.summaryText}</span>
                  <button
                    type="button"
                    onClick={() => onStartGame('tile_connect')}
                    className="btn-3d-rainbow px-4 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                  >
                    Play New Board
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===================== M. REFLEX SPEED MATH LIVE ARENA ===================== */}
          {gs.activeGame === 'reflex_math' && gs.reflexMath && (() => {
            const rm = gs.reflexMath;
            const myQ = rm.questionsByUser?.[currentUserId];
            const myScore = rm.scores.find((s) => s.userId === currentUserId);
            const left = secsLeft(rm.endsAt);
            return (
              <div className="rounded-2xl bg-slate-950/60 backdrop-blur-sm p-4 space-y-4 border border-sky-400/25">
                {/* Live Leaderboard Race Strip */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-sky-200">{rm.lastEvent}</span>
                    {gs.status === 'playing' && left !== null && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black tabular-nums">
                        ⏱️ {left}s
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {rm.scores.slice(0, 3).map((sc, i) => (
                      <div
                        key={sc.userId}
                        className={`p-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          sc.userId === currentUserId
                            ? 'bg-sky-500/20 border-sky-400/60 text-white'
                            : 'bg-slate-900/90 border-slate-800 text-slate-200'
                        }`}
                      >
                        <span className="font-black truncate">
                          #{i + 1} {sc.fullName}
                        </span>
                        <span className="font-black text-amber-300 tabular-nums shrink-0">
                          {sc.score} pts ({sc.correct}/{sc.total})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Server Question Deck */}
                <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/80 border border-white/15 text-center space-y-4">
                  <div className="text-xs font-bold text-amber-300 tabular-nums">
                    Your Score: {myScore?.score ?? 0} · Correct: {myScore?.correct ?? 0}/{myScore?.total ?? 0}
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-white play-keep-white tabular-nums">
                    {myQ ? myQ.prompt : 'सवाल तैयार हो रहा है...'}
                  </div>
                  {myQ && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-md mx-auto">
                      {myQ.options.map((opt, idx) => (
                        <button
                          key={`${myQ.questionId}-${idx}`}
                          type="button"
                          disabled={gs.status !== 'playing'}
                          onClick={() => {
                            playTone(680, 0.06);
                            onGameAction('math:answer', { questionId: myQ.questionId, option: opt });
                          }}
                          className="btn-3d-silver py-3 rounded-xl font-black text-lg text-slate-950 cursor-pointer disabled:opacity-50 tabular-nums"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}

                  {gs.status === 'finished' && (
                    <div className="p-3.5 rounded-2xl bg-emerald-950/75 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-black text-amber-300">⚡ {gs.summaryText}</span>
                      <button
                        type="button"
                        onClick={() => onStartGame('reflex_math')}
                        className="btn-3d-rainbow px-4 py-1.5 rounded-xl text-xs font-black text-black cursor-pointer"
                      >
                        Play Next Sprint
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {gs.activeGame === 'kbc_crorepati' && gs.kbc && (
            <KbcGameStage
              kbc={gs.kbc}
              seats={room.seats}
              status={gs.status}
              round={gs.round}
              currentUserId={currentUserId}
              onGameAction={onGameAction}
              onStartNewGame={() => onStartGame('kbc_crorepati')}
              onTakeSeat={onTakeSeat}
              onLeaveSeat={onLeaveSeat}
            />
          )}
          </>
        )}
      </div>

      <GameVictoryOverlay
        isOpen={showVictoryOverlay && isSelectedRoomGameActive && gs.status === 'finished'}
        gameId={gs.activeGame}
        gameLabel={
          gs.activeGame === 'draw_guess'
            ? 'Draw & Guess'
            : gs.activeGame === 'whos_spy'
            ? "Who's the Spy"
            : gs.activeGame === 'space_werewolf'
            ? 'Space Werewolf'
            : gs.activeGame === 'mic_grab'
            ? 'Mic Grab'
            : gs.activeGame === 'ludo_dice'
            ? 'Ludo Dice Sprint'
            : gs.activeGame === 'gobang'
            ? 'Gobang 5-in-a-Row'
            : gs.activeGame === 'bomb_cats'
            ? 'BOMB Cats'
            : gs.activeGame === 'oh_my_card'
            ? 'Oh My Card'
            : gs.activeGame === 'tic_tac_toe'
            ? 'Tic-Tac-Toe 1v1'
            : gs.activeGame === 'quiz_battle'
            ? 'Quiz Battle'
            : gs.activeGame === 'color_arena'
            ? 'Color Arena'
            : gs.activeGame === 'tile_connect'
            ? 'Tile Connect'
            : gs.activeGame === 'reflex_math'
            ? 'Speed Math'
            : gs.activeGame === 'kbc_crorepati'
            ? 'KBC Studio'
            : 'Party Game'
        }
        room={room}
        currentUserId={currentUserId}
        reward={matchReward}
        onClose={() => setShowVictoryOverlay(false)}
        onRematch={(gid) => {
          setShowVictoryOverlay(false);
          onStartGame(gid);
        }}
      />
    </div>
  );
};
