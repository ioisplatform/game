import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bomb,
  Bot,
  Calculator,
  Check,
  Coins,
  Crown,
  Dice5,
  Eraser,
  Eye,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  Mic,
  Palette,
  Play,
  RefreshCw,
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
import { AvatarCharacter } from './PlayArtworks';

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
  onSoloReward: (gameId: 'tile_connect' | 'reflex_math', score: number) => Promise<void>;
}

const TILE_EMOJIS = ['🐥', '🐻', '🍓', '🦊', '🐼', '🍉', '🐸', '🦋', '🦁', '🍇', '🌸', '🍎'];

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
  onSoloReward,
}) => {
  const gs = room.gameState;
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (gs.status !== 'playing') return;
    setNowMs(Date.now());
    const tid = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tid);
  }, [gs.status, gs.activeGame, gs.round]);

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
  // 2. WHO'S THE SPY LOCAL INPUT
  // =========================================================================
  const [spyClueInput, setSpyClueInput] = useState('');

  // =========================================================================
  // 3. COLOR ARENA STATE
  // =========================================================================
  const [betAmount, setBetAmount] = useState(15);

  // =========================================================================
  // 4. TILE CONNECT PUZZLE STATE
  // =========================================================================
  const [tiles, setTiles] = useState<Array<{ id: number; emoji: string; matched: boolean }>>(() => {
    const deck = [...TILE_EMOJIS.slice(0, 8), ...TILE_EMOJIS.slice(0, 8)];
    return deck
      .sort(() => Math.random() - 0.5)
      .map((emoji, idx) => ({ id: idx, emoji, matched: false }));
  });
  const [selectedTileIdx, setSelectedTileIdx] = useState<number | null>(null);
  const [tileScore, setTileScore] = useState(0);
  const [tileClaimed, setTileClaimed] = useState(false);

  const resetTiles = () => {
    const deck = [...TILE_EMOJIS.slice(0, 8), ...TILE_EMOJIS.slice(0, 8)];
    setTiles(deck.sort(() => Math.random() - 0.5).map((emoji, idx) => ({ id: idx, emoji, matched: false })));
    setSelectedTileIdx(null);
    setTileScore(0);
    setTileClaimed(false);
  };

  const handleTileClick = async (idx: number) => {
    if (tiles[idx].matched) return;
    if (selectedTileIdx === null) {
      playTone(440, 0.05);
      setSelectedTileIdx(idx);
      return;
    }
    if (selectedTileIdx === idx) {
      setSelectedTileIdx(null);
      return;
    }
    if (tiles[selectedTileIdx].emoji === tiles[idx].emoji) {
      playTone(680, 0.1);
      const nextTiles = tiles.map((t, i) =>
        i === idx || i === selectedTileIdx ? { ...t, matched: true } : t
      );
      setTiles(nextTiles);
      const nextScore = tileScore + 25;
      setTileScore(nextScore);
      setSelectedTileIdx(null);
      if (nextTiles.every((t) => t.matched) && !tileClaimed) {
        setTileClaimed(true);
        await onSoloReward('tile_connect', nextScore);
      }
    } else {
      playTone(220, 0.09, 'sawtooth');
      setSelectedTileIdx(idx);
    }
  };

  // =========================================================================
  // 5. SPEED MATH SOLO ARENA
  // =========================================================================
  const [mathRunning, setMathRunning] = useState(false);
  const [mathQ, setMathQ] = useState({ a: 7, b: 8, op: '+', ans: 15 });
  const [mathOpts, setMathOpts] = useState<number[]>([12, 15, 16, 18]);
  const [mathScore, setMathScore] = useState(0);
  const [mathTime, setMathTime] = useState(25);

  const nextMathQuestion = () => {
    const ops = ['+', '-', '×'] as const;
    const op = ops[Math.floor(Math.random() * ops.length)];
    const a = Math.floor(Math.random() * 14) + 3;
    const b = Math.floor(Math.random() * 12) + 2;
    const ans = op === '+' ? a + b : op === '-' ? Math.abs(a - b) + 4 : a * b;
    const bigA = op === '-' ? Math.max(a, b) + 4 : a;
    const realAns = op === '+' ? bigA + b : op === '-' ? bigA - b : bigA * b;
    const set = new Set<number>([realAns]);
    while (set.size < 4) {
      set.add(Math.max(1, realAns + Math.floor(Math.random() * 11) - 5));
    }
    setMathQ({ a: bigA, b, op, ans: realAns });
    setMathOpts(Array.from(set).sort(() => Math.random() - 0.5));
  };

  useEffect(() => {
    if (!mathRunning) return;
    if (mathTime <= 0) {
      setMathRunning(false);
      onSoloReward('reflex_math', mathScore);
      return;
    }
    const id = setTimeout(() => setMathTime((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [mathRunning, mathTime, mathScore, onSoloReward]);

  // =========================================================================
  // HANDLE SOLO / CLIENT GAMES DIRECTLY
  // =========================================================================
  if (activeTabGame === 'tile_connect') {
    const matchedCount = tiles.filter((t) => t.matched).length;
    return (
      <div className="rounded-3xl border-2 border-purple-400/50 bg-gradient-to-br from-purple-700 via-violet-800 to-indigo-900 keep-dark text-white p-4 space-y-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-black text-white play-keep-white flex items-center gap-2">
              <span>🧩 Tile Connect Puzzle</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black tabular-nums">
                Score: {tileScore}
              </span>
            </h3>
            <p className="text-xs text-purple-100 play-keep-white">
              एक जैसे 2 प्यारे आइकन पर टैप करके जोड़े मिलाएं — बोर्ड पूरा करने पर XP + Coins पाएं!
            </p>
          </div>
          <button
            type="button"
            onClick={resetTiles}
            className="btn-3d-gold px-3.5 py-1.5 rounded-xl text-xs font-black text-slate-950 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>New Board</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto">
          {tiles.map((t, idx) => {
            const selected = selectedTileIdx === idx;
            return (
              <button
                key={t.id}
                type="button"
                disabled={t.matched}
                onClick={() => handleTileClick(idx)}
                className={`h-16 sm:h-20 rounded-2xl text-3xl flex items-center justify-center transition cursor-pointer shadow-lg ${
                  t.matched
                    ? 'bg-emerald-500/20 border border-emerald-400/30 opacity-30 scale-90 cursor-default'
                    : selected
                    ? 'bg-amber-300 border-4 border-white scale-105 shadow-[0_0_20px_rgba(253,224,71,0.8)]'
                    : 'bg-amber-50 hover:bg-white border-2 border-purple-300 active:scale-95'
                }`}
              >
                <span>{t.emoji}</span>
              </button>
            );
          })}
        </div>

        <div className="text-center text-xs font-bold text-amber-200 play-keep-white">
          Matched: {matchedCount / 2} / 8 Pairs {tileClaimed && ' · 🏆 Reward Claimed (+Coins & XP)!'}
        </div>
      </div>
    );
  }

  if (activeTabGame === 'reflex_math') {
    return (
      <div className="rounded-3xl border-2 border-sky-400/50 bg-gradient-to-br from-sky-700 via-blue-800 to-indigo-950 keep-dark text-white p-4 space-y-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-black text-white play-keep-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-amber-300" />
              <span>Speed Math Sprint</span>
            </h3>
            <p className="text-xs text-sky-100 play-keep-white">
              25 सेकंड में तेज़ गणित हल करें और XP + Gold Coins जीतें!
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMathScore(0);
              setMathTime(25);
              setMathRunning(true);
              nextMathQuestion();
            }}
            className="btn-3d-gold px-4 py-1.5 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
          >
            {mathRunning ? `⏱️ ${mathTime}s` : 'Start Sprint'}
          </button>
        </div>

        <div className="p-6 rounded-2xl bg-black/30 border border-white/15 text-center space-y-4">
          <div className="text-xs font-bold text-amber-300 tabular-nums">
            Score: {mathScore} {mathRunning ? `· Time Left: ${mathTime}s` : ''}
          </div>
          <div className="text-3xl sm:text-4xl font-black text-white play-keep-white tabular-nums">
            {mathQ.a} {mathQ.op} {mathQ.b} = ?
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-md mx-auto">
            {mathOpts.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={!mathRunning}
                onClick={() => {
                  if (!mathRunning) return;
                  if (opt === mathQ.ans) {
                    playTone(720, 0.08);
                    setMathScore((s) => s + 25);
                  } else {
                    playTone(210, 0.1, 'sawtooth');
                  }
                  nextMathQuestion();
                }}
                className="btn-3d-silver py-3 rounded-xl font-black text-lg text-slate-950 cursor-pointer disabled:opacity-50"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Ensure server room has the requested tab game initialized or offer 1-click Launch
  const isSelectedRoomGameActive = gs.activeGame === activeTabGame;

  return (
    <div className="rounded-3xl border border-slate-700 bg-slate-950 keep-dark text-white p-3.5 sm:p-4 space-y-3.5 shadow-2xl">
      {/* Arena Header & Launch Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
        <div className="min-w-0">
          <div className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {activeTabGame === 'draw_guess' && 'Draw & Guess — Live Multiplayer Studio'}
              {activeTabGame === 'whos_spy' && "Who's the Spy — Detective Deduction"}
              {activeTabGame === 'space_werewolf' && 'Space Werewolf — Crewmate vs Killer'}
              {activeTabGame === 'mic_grab' && 'Mic Grab — Live Karaoke Stage'}
              {activeTabGame === 'ludo_dice' && 'Ludo Dice Sprint — 30-Step Race'}
              {activeTabGame === 'gobang' && 'Gobang — Five in a Row Board'}
              {activeTabGame === 'bomb_cats' && 'BOMB Cats — Hot-Fuse Survival'}
              {activeTabGame === 'oh_my_card' && 'Oh My Card — Color & Action Deck'}
              {activeTabGame === 'tic_tac_toe' && 'Tic-Tac-Toe 1v1 Arena'}
              {activeTabGame === 'quiz_battle' && 'Hindi & GK Quiz Royale'}
              {activeTabGame === 'color_arena' && 'Color & Number Virtual Coins Arena'}
            </span>
          </div>
          {isSelectedRoomGameActive && gs.summaryText && (
            <p className="text-xs text-emerald-300 font-bold mt-0.5">{gs.summaryText}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onStartGame(activeTabGame)}
          className="btn-3d-rainbow px-3.5 py-1.5 rounded-xl text-xs font-black text-black flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 text-black" />
          <span>{isSelectedRoomGameActive ? 'New Round' : 'Start Game Now'}</span>
        </button>
      </div>

      {!isSelectedRoomGameActive ? (
        <div className="py-10 text-center space-y-3">
          <div className="text-sm font-black text-white">
            इस गेम को अभी लाइव रूम में शुरू करने के लिए ऊपर &quot;Start Game Now&quot; दबाएं!
          </div>
          <p className="text-xs text-slate-400">
            सभी खेलों में रियल मल्टीप्लेयर + स्मार्ट AI Squad सपोर्ट शामिल है।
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
                    {isDrawer && drawSecretWord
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
                  {isDrawer && (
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
                        Ask AI Friend
                      </button>
                    </>
                  )}
                </div>
              </div>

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

              {/* Guesser Instruction */}
              <div className="px-3 py-2 bg-emerald-600 text-white text-xs font-bold text-center play-keep-white">
                {isDrawer
                  ? 'चित्र बनाएं! ऊपर दिए गए Chat Box में दोस्त आपका शब्द गेस करेंगे।'
                  : 'नीचे Chat Box में सही शब्द लिखकर तुरंत +45 XP व +40 Coins जीतें!'}
              </div>
            </div>
          )}

          {/* ===================== B. WHO'S THE SPY ===================== */}
          {gs.activeGame === 'whos_spy' && gs.whosSpy && (
            <div className="rounded-2xl bg-gradient-to-b from-sky-500 via-blue-600 to-indigo-800 p-4 space-y-4 border border-sky-300/40">
              {/* Top Word Banner matching Reference */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-950/55 border border-sky-300/40">
                <div>
                  <div className="text-[11px] font-bold text-sky-200 uppercase">Voice & Text Spy Mode</div>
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
                        <div className="text-xs font-black text-white play-keep-white truncate">
                          {pl.fullName} {pl.roleReveal ? `(${pl.roleReveal.toUpperCase()})` : ''}
                        </div>
                        <div className="text-[11px] text-amber-200 font-bold truncate">
                          {pl.clue ? `"${pl.clue}"` : 'Waiting for clue...'}
                        </div>
                      </div>
                    </div>

                    {gs.whosSpy?.phase === 'voting' && pl.alive && (
                      <button
                        type="button"
                        onClick={() => onGameAction('spy:vote', { targetUserId: pl.userId })}
                        className="px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer shrink-0"
                      >
                        Vote ({pl.votes})
                      </button>
                    )}
                  </div>
                ))}
              </div>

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

              {gs.whosSpy.phase === 'result' && (
                <div className="p-3 rounded-2xl bg-slate-950/75 border border-amber-400/60 text-center text-xs font-bold text-amber-200">
                  Civilian Word: <span className="text-white">{gs.whosSpy.civilianWordReveal}</span> · Spy Word:{' '}
                  <span className="text-rose-300">{gs.whosSpy.spyWordReveal}</span>
                </div>
              )}
            </div>
          )}

          {/* ===================== C. SPACE WEREWOLF ===================== */}
          {gs.activeGame === 'space_werewolf' && gs.spaceWerewolf && (
            <div className="rounded-2xl bg-gradient-to-b from-slate-800 via-slate-900 to-indigo-950 p-4 space-y-4 border border-purple-400/40">
              {/* Role Identity Badge */}
              <div className="flex justify-center">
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
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-center text-xs font-bold text-amber-300">
                <span>{gs.spaceWerewolf.lastNightEvent}</span>
                {gs.status === 'playing' && secsLeft(gs.spaceWerewolf.endsAt) !== null && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black tabular-nums">
                    {gs.spaceWerewolf.phase.toUpperCase()} · ⏱️ {secsLeft(gs.spaceWerewolf.endsAt)}s
                  </span>
                )}
              </div>
              <div className="text-center text-xs font-bold text-sky-300">
                {gs.spaceWerewolf.inspectedHint && (
                  <div>{gs.spaceWerewolf.inspectedHint}</div>
                )}
              </div>

              {/* Lineup of 8 Space Crewmates with numbered badges */}
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-2">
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
                    <div className="mt-1.5 text-[10px] font-black text-white play-keep-white truncate max-w-full">
                      {pl.fullName}
                    </div>
                    {pl.roleReveal && (
                      <div className="text-[9px] font-black uppercase text-rose-300">{pl.roleReveal}</div>
                    )}

                    {pl.alive && gs.spaceWerewolf?.phase === 'night' && (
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

                    {pl.alive && gs.spaceWerewolf?.phase === 'voting' && (
                      <button
                        type="button"
                        onClick={() => onGameAction('sw:vote', { targetSeatNo: pl.seatNo })}
                        className="mt-1 px-2 py-0.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[9px] font-black cursor-pointer"
                      >
                        Eject ({pl.votes})
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===================== D. MIC GRAB KARAOKE STAGE ===================== */}
          {gs.activeGame === 'mic_grab' && gs.micGrab && (
            <div className="rounded-2xl bg-gradient-to-b from-purple-700 via-fuchsia-800 to-indigo-950 p-4 space-y-4 border border-pink-400/40 relative overflow-hidden">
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
                <div>
                  Black: <strong>{gs.gobang.players.B?.fullName || 'Waiting'}</strong> vs White:{' '}
                  <strong>{gs.gobang.players.W?.fullName || 'Open Slot'}</strong>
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
                      <Bot className="w-3.5 h-3.5" /> Play vs Master AI
                    </button>
                  </div>
                )}
              </div>

              <div className="max-w-sm mx-auto p-2.5 rounded-2xl bg-amber-300 border-4 border-amber-700 shadow-2xl">
                <div className="grid grid-cols-11 gap-0.5 bg-amber-700/40 p-1 rounded-lg">
                  {gs.gobang.board.map((cell, idx) => {
                    const isWin = gs.gobang?.winningCells?.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={gs.status !== 'playing' || cell !== null}
                        onClick={() => {
                          playTone(580, 0.05);
                          onGameAction('gobang:move', { cell: idx });
                        }}
                        className={`aspect-square rounded-sm flex items-center justify-center bg-amber-200 hover:bg-amber-100 cursor-pointer ${
                          isWin ? 'ring-2 ring-emerald-600' : ''
                        }`}
                      >
                        {cell && (
                          <span
                            className={`w-[82%] h-[82%] rounded-full shadow-md ${
                              cell === 'B'
                                ? 'bg-gradient-to-br from-slate-600 to-slate-950'
                                : 'bg-gradient-to-br from-white to-slate-300 border border-slate-400'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ===================== F. BOMB CATS ===================== */}
          {gs.activeGame === 'bomb_cats' && gs.bombCats && (
            <div className="rounded-2xl bg-gradient-to-b from-blue-700 via-indigo-800 to-slate-950 p-4 space-y-4 border border-sky-400/40">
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
                  const hasBomb = idx === gs.bombCats?.holderIndex && pl.alive;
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
                  <div className="flex items-center justify-center gap-3">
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
            </div>
          )}

          {/* ===================== G. OH MY CARD ===================== */}
          {gs.activeGame === 'oh_my_card' && gs.ohMyCard && (
            <div className="rounded-2xl bg-gradient-to-b from-teal-700 via-cyan-800 to-slate-950 p-4 space-y-4 border border-cyan-400/40">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-200">{gs.ohMyCard.lastAction}</span>
                <div className="flex flex-wrap gap-1.5">
                  {gs.ohMyCard.players.map((pl, i) => (
                    <span
                      key={pl.userId}
                      className={`px-2 py-0.5 rounded-full font-black ${
                        i === gs.ohMyCard?.turnIndex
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
                      Your Cards {myTurn ? '— Your Turn!' : '(Waiting...)'}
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
                      <Bot className="w-3.5 h-3.5" /> Start with AI Racers
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {gs.dice.players.map((p, idx) => (
                  <div key={p.userId} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <div className="flex justify-between text-xs font-black">
                      <span style={{ color: p.color }}>
                        {p.fullName} {idx === gs.dice?.turnIndex && gs.status === 'playing' ? '🎲 (Turn)' : ''}
                      </span>
                      <span className="tabular-nums text-amber-300">
                        {p.position} / {gs.dice?.target} {p.lastRoll ? `(Last: 🎲${p.lastRoll})` : ''}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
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
            </div>
          )}

          {/* ===================== I. TIC-TAC-TOE ===================== */}
          {gs.activeGame === 'tic_tac_toe' && gs.ttt && (
            <div className="space-y-3 text-center">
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
                    <Bot className="w-3.5 h-3.5" /> Play vs IOIS Bot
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
            </div>
          )}

          {/* ===================== J. QUIZ BATTLE ===================== */}
          {gs.activeGame === 'quiz_battle' && gs.quiz && (
            <div className="space-y-3">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {gs.quiz.options.map((opt, idx) => {
                  const isReveal = gs.quiz?.revealCorrectIndex === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={gs.status !== 'playing'}
                      onClick={() => {
                        playTone(620, 0.06);
                        onGameAction('quiz:answer', { optionIndex: idx });
                      }}
                      className={`p-3 rounded-xl text-left text-xs sm:text-sm font-black border cursor-pointer transition ${
                        isReveal
                          ? 'bg-emerald-500 text-slate-950 border-white'
                          : 'bg-slate-900 hover:bg-indigo-900/60 border-slate-700 text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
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
                      🪙 {amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => onGameAction('color:bet', { choice: 'red', amount: betAmount })}
                  className="py-3 rounded-xl bg-rose-600 hover:bg-rose-500 font-black text-xs text-white cursor-pointer"
                >
                  RED (2x)
                </button>
                <button
                  type="button"
                  onClick={() => onGameAction('color:bet', { choice: 'gold', amount: betAmount })}
                  className="py-3 rounded-xl bg-amber-500 hover:bg-amber-400 font-black text-xs text-slate-950 cursor-pointer"
                >
                  GOLD 0/5 (4x)
                </button>
                <button
                  type="button"
                  onClick={() => onGameAction('color:bet', { choice: 'emerald', amount: betAmount })}
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-black text-xs text-white cursor-pointer"
                >
                  EMERALD (2x)
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
