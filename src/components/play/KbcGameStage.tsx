import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Lock,
  LogOut,
  Mic,
  PhoneCall,
  RefreshCw,
  Scissors,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { PartyRoomDetailClient, RoomSeatClient } from '../../types/playHub';
import { soundFx } from '../../utils/soundFx';
import {
  playKbcHostVoice,
  stopKbcHostVoice,
  unlockKbcHostAudio,
} from '../../utils/kbcHostVoice';
import { Kbc3DVoiceStudio } from './Kbc3DVoiceStudio';

type KbcState = NonNullable<PartyRoomDetailClient['gameState']['kbc']>;

interface KbcGameStageProps {
  kbc: KbcState;
  seats: RoomSeatClient[];
  status: PartyRoomDetailClient['gameState']['status'];
  round: number;
  currentUserId: string;
  onGameAction: (action: string, payload?: Record<string, unknown>) => void;
  onStartNewGame: () => void;
  onTakeSeat?: (seatIndex: number) => void;
  onLeaveSeat?: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

const DIFFICULTY_TEXT: Record<KbcState['difficulty'], string> = {
  easy: 'प्राथमिक पड़ाव',
  medium: 'मध्यम पड़ाव',
  hard: 'कठिन पड़ाव',
  jackpot: 'महा-विजेता पड़ाव',
};

const SOURCE_LABEL: Record<NonNullable<KbcState['questionSource']>, string> = {
  live_gemini_gk: 'Live AI Hindi GK API',
  live_opentdb_api: 'Live World GK API',
  curated_gk: 'KBC GK Bank',
};

export const KbcGameStage: React.FC<KbcGameStageProps> = ({
  kbc,
  seats,
  status,
  round,
  currentUserId,
  onGameAction,
  onStartNewGame,
  onTakeSeat,
  onLeaveSeat,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [hostSpeaking, setHostSpeaking] = useState(false);
  const [hostVoiceMode, setHostVoiceMode] = useState<'ai' | 'fallback' | 'idle'>('idle');
  const prevPhaseRef = useRef<KbcState['phase'] | null>(null);
  const prevRoundQuestionRef = useRef<string>('');
  const prevSpokenKeyRef = useRef<string>('');
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const normalizedUid = currentUserId.trim().toUpperCase();
  const isContestant = kbc.playerUserId.toUpperCase() === normalizedUid;
  const mySeat = seats.find((s) => s.userId?.toUpperCase() === normalizedUid);
  const activeStepMeta = kbc.prizeLadder[kbc.currentStep] || kbc.prizeLadder[0];
  const hasSpectatorVoted = kbc.audienceVotedUsers.includes(normalizedUid);
  const isFinished =
    kbc.phase === 'won_crorepati' || kbc.phase === 'lost' || kbc.phase === 'quit';

  const handleGrabSeatAndPlay = (seatIdx: number) => {
    unlockKbcHostAudio();
    const clicked = seats[seatIdx];
    if (clicked && !clicked.userId && !clicked.locked && onTakeSeat) {
      onTakeSeat(seatIdx);
    } else if (!clicked?.userId) {
      onGameAction('kbc:grab_hotseat');
    }
  };

  const buildHostSpokenScript = () => {
    const line = (kbc.hostDialogue || kbc.lastEvent || '').trim();
    if (!line) return '';
    if (kbc.phase === 'playing' && !kbc.audiencePoll && !kbc.expertHint) {
      return `${line} ... प्रश्न यह रहा: ${kbc.question}`;
    }
    return line;
  };

  // Live countdown ticker when timerEndsAt is active
  useEffect(() => {
    if (!kbc.timerEndsAt || kbc.phase !== 'playing') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [kbc.timerEndsAt, kbc.phase]);

  const secondsLeft = useMemo(() => {
    if (!kbc.timerEndsAt) return null;
    return Math.max(0, Math.ceil((kbc.timerEndsAt - nowMs) / 1000));
  }, [kbc.timerEndsAt, nowMs]);

  // Studio KBC audio cues tied cleanly to phase & round transitions
  useEffect(() => {
    const roundKey = `${round}:${kbc.currentStep}:${kbc.questionId}`;
    if (prevRoundQuestionRef.current !== roundKey) {
      if (kbc.currentStep === 0 && kbc.phase === 'playing') {
        soundFx.kbcIntro();
      }
      prevRoundQuestionRef.current = roundKey;
    }

    if (prevPhaseRef.current !== kbc.phase) {
      if (kbc.phase === 'locked') {
        soundFx.kbcLock();
      } else if (kbc.phase === 'revealed_correct' || kbc.phase === 'won_crorepati') {
        soundFx.kbcCorrect();
      } else if (kbc.phase === 'lost') {
        soundFx.kbcWrong();
      }
      prevPhaseRef.current = kbc.phase;
    }
  }, [kbc.phase, kbc.currentStep, kbc.questionId, round]);

  // Amitabh Bachchan Style Baritone Host Voice Narration (Gemini Studio TTS + Web Audio Baritone Chain)
  useEffect(() => {
    if (!voiceEnabled) {
      stopKbcHostVoice();
      setHostSpeaking(false);
      setHostVoiceMode('idle');
      return;
    }
    const line = (kbc.hostDialogue || kbc.lastEvent || '').trim();
    const spokenKey = `${round}:${kbc.currentStep}:${kbc.questionId}:${kbc.phase}:${line}`;
    if (!line || prevSpokenKeyRef.current === spokenKey) return;
    prevSpokenKeyRef.current = spokenKey;

    const script =
      kbc.phase === 'playing' && !kbc.audiencePoll && !kbc.expertHint
        ? `${line} ... प्रश्न यह रहा: ${kbc.question}`
        : line;

    void playKbcHostVoice(script, {
      onSpeakingChange: (speaking, mode) => {
        setHostSpeaking(speaking);
        setHostVoiceMode(mode);
      },
    });
  }, [
    voiceEnabled,
    round,
    kbc.currentStep,
    kbc.questionId,
    kbc.phase,
    kbc.hostDialogue,
    kbc.lastEvent,
    kbc.question,
    kbc.audiencePoll,
    kbc.expertHint,
  ]);

  useEffect(() => {
    return () => {
      stopKbcHostVoice();
    };
  }, []);

  // Celebratory Gold Confetti Burst on Safe Haven or Mega IOIS Coins Winner
  useEffect(() => {
    const shouldCelebrate =
      kbc.phase === 'won_crorepati' ||
      (kbc.phase === 'revealed_correct' && activeStepMeta?.isSafeHaven);
    if (!shouldCelebrate) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(200, Math.floor(rect.height * dpr));
    ctx.scale(dpr, dpr);

    const w = rect.width || 640;
    const h = rect.height || 420;
    const colors = ['#fbbf24', '#fde047', '#f59e0b', '#38bdf8', '#34d399', '#ffffff'];
    const particles = Array.from({ length: kbc.phase === 'won_crorepati' ? 95 : 48 }, () => ({
      x: w * (0.2 + Math.random() * 0.6),
      y: h * 0.25 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 9,
      vy: -3 - Math.random() * 6,
      size: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      life: 1,
    }));

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.99;
        p.rot += p.vRot;
        p.life -= 0.011;
        if (p.life > 0 && p.y < h + 20) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        }
      }
      if (alive) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [kbc.phase, activeStepMeta?.isSafeHaven]);

  const ladderTopToBottom = useMemo(() => [...kbc.prizeLadder].reverse(), [kbc.prizeLadder]);
  const liveSourceText = SOURCE_LABEL[kbc.questionSource || 'curated_gk'];

  return (
    <div className="relative rounded-2xl border border-[#e8c67c]/30 bg-gradient-to-b from-[#170b33] via-[#221048] to-[#0e0720] text-slate-100 p-2.5 sm:p-3.5 overflow-hidden shadow-2xl space-y-2.5">
      {/* Celebratory Gold Confetti Overlay */}
      <canvas
        ref={confettiCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-20"
      />

      {/* Interactive Three.js 3D Digital KBC Voice Studio Stage */}
      <Kbc3DVoiceStudio
        seats={seats}
        hotSeatUserId={kbc.playerUserId}
        hotSeatPlayerName={kbc.playerName}
        currentUserId={currentUserId}
        phase={kbc.phase}
        onGrabSeat={handleGrabSeatAndPlay}
        onLeaveSeat={() => onLeaveSeat && onLeaveSeat()}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_268px] gap-4 items-start">
        {/* LEFT / MAIN HOT SEAT STAGE */}
        <div className="space-y-3 min-w-0">
          {/* Contestant & Clock Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e8c67c]/25 bg-[#120829]/85 px-3 py-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                <Crown className="w-4 h-4 shrink-0 text-amber-400" />
                <span className="truncate">कौन बनेगा IOIS COINS WINNER 🏆</span>
              </div>
              <p className="text-[11px] sm:text-xs text-indigo-100/90 mt-0.5 tabular-nums">
                हॉट सीट: <strong className="text-white">{kbc.playerName}</strong> · सवाल{' '}
                {kbc.currentStep + 1}/15 · {kbc.category} ·{' '}
                <span className="text-sky-300">{liveSourceText}</span> · सुरक्षित पड़ाव:{' '}
                <span className="text-emerald-300 font-bold">{kbc.guaranteedLabel}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Live Instant Coins Earned */}
              <div className="flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-extrabold text-emerald-200 tabular-nums">
                <Coins className="w-3.5 h-3.5 text-amber-300" />
                <span>+{kbc.instantCoinsEarned || 0} लाइव</span>
              </div>

              {/* Clock / Unlimited */}
              <div
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                  secondsLeft === null
                    ? 'border-amber-400/35 bg-amber-500/10 text-amber-200'
                    : secondsLeft <= 10
                    ? 'border-rose-400/60 bg-rose-600/25 text-rose-200'
                    : 'border-sky-400/35 bg-sky-500/15 text-sky-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{secondsLeft === null ? '∞ असीमित समय' : `${secondsLeft}s`}</span>
              </div>

              {/* Toggle Host Voice */}
              <button
                type="button"
                onClick={() => {
                  unlockKbcHostAudio();
                  setVoiceEnabled((v) => !v);
                }}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${
                  voiceEnabled
                    ? 'border-amber-400/50 bg-amber-400/20 text-amber-200'
                    : 'border-white/15 bg-slate-900 text-slate-400'
                }`}
                title="कंप्यूटर महाशय डीप बैरिटोन स्टूडियो आवाज़ चालू या बंद करें"
              >
                {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{voiceEnabled ? 'होस्ट आवाज़ ON' : 'म्यूट'}</span>
              </button>

              {isContestant && status === 'playing' && kbc.phase === 'playing' && (
                <button
                  type="button"
                  onClick={() => {
                    unlockKbcHostAudio();
                    onGameAction('kbc:quit');
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-amber-300/40 bg-slate-900/90 hover:bg-amber-500/20 text-[11px] font-bold text-amber-200 flex items-center gap-1 transition cursor-pointer"
                  title="मौजूदा जीते हुए IOIS Coins सुरक्षित लेकर खेल समाप्त करें"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="tabular-nums">क्विट ({kbc.currentWonLabel})</span>
                </button>
              )}
            </div>
          </div>

          {/* Deep Baritone Studio Host Dialogue Box ("कंप्यूटर महाशय") */}
          <div className="rounded-xl border border-[#e8c67c]/30 bg-gradient-to-r from-[#1c0d3d]/95 via-[#291358]/90 to-[#160a30]/95 px-3 py-2 flex items-start gap-2.5 shadow">
            <div
              className={`w-9 h-9 rounded-xl bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600 text-slate-950 font-black flex items-center justify-center shrink-0 border border-amber-100 shadow text-sm ${
                hostSpeaking ? 'ring-2 ring-amber-300 animate-pulse' : ''
              }`}
            >
              🎙️
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] font-black text-amber-200 uppercase tracking-wide">
                    कंप्यूटर महाशय · डीप बैरिटोन होस्ट
                  </span>
                  {hostSpeaking && (
                    <span className="inline-flex items-center gap-1 text-[9.5px] font-extrabold text-emerald-300">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      {hostVoiceMode === 'ai' ? 'स्टूडियो बैरिटोन लाइव' : 'बोल रहे हैं...'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      unlockKbcHostAudio();
                      const script = buildHostSpokenScript();
                      if (script) {
                        setVoiceEnabled(true);
                        void playKbcHostVoice(script, {
                          onSpeakingChange: (speaking, mode) => {
                            setHostSpeaking(speaking);
                            setHostVoiceMode(mode);
                          },
                        });
                      }
                    }}
                    className="px-2 py-0.5 rounded-md border border-amber-300/35 bg-amber-400/15 hover:bg-amber-400/30 text-[9.5px] font-extrabold text-amber-200 flex items-center gap-1 cursor-pointer transition"
                    title="होस्ट की गहरी बैरिटोन आवाज़ फिर से सुनें"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>फिर सुनें</span>
                  </button>
                  <span className="text-[11px] font-black text-emerald-300 tabular-nums">
                    {activeStepMeta.amountLabel} · {DIFFICULTY_TEXT[kbc.difficulty]}
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-amber-50 leading-relaxed mt-0.5">
                &ldquo;{kbc.hostDialogue || kbc.lastEvent}&rdquo;
              </p>
            </div>
          </div>

          {/* 4 KBC Lifelines Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              {
                key: 'fiftyFifty' as const,
                label: '50:50',
                sub: '2 गलत हटें',
                icon: Scissors,
                available: kbc.lifelines.fiftyFifty,
              },
              {
                key: 'audiencePoll' as const,
                label: 'Audience Poll',
                sub: 'दर्शक वोट',
                icon: Users,
                available: kbc.lifelines.audiencePoll,
              },
              {
                key: 'phoneFriend' as const,
                label: 'Phone a Friend',
                sub: 'एक्सपर्ट सलाह',
                icon: PhoneCall,
                available: kbc.lifelines.phoneFriend,
              },
              {
                key: 'flipQuestion' as const,
                label: 'Flip Question',
                sub: 'नया सवाल',
                icon: RefreshCw,
                available: kbc.lifelines.flipQuestion,
              },
            ].map((item) => {
              const Icon = item.icon;
              const canClick =
                item.available && isContestant && status === 'playing' && kbc.phase === 'playing';
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={!canClick}
                  onClick={() => {
                    unlockKbcHostAudio();
                    onGameAction('kbc:lifeline', { type: item.key });
                  }}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 transition ${
                    item.available
                      ? canClick
                        ? 'border-amber-400/55 bg-gradient-to-br from-indigo-900/90 to-slate-900 hover:border-amber-300 hover:from-indigo-800/90 text-white cursor-pointer shadow-sm'
                        : 'border-amber-400/30 bg-indigo-950/60 text-slate-200 cursor-default'
                      : 'border-white/10 bg-slate-900/45 text-slate-500 opacity-55 line-through cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      item.available
                        ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <div className="text-[11px] sm:text-xs font-extrabold truncate">{item.label}</div>
                    <div className="text-[10px] text-indigo-200/75 truncate">{item.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Lifeline Panels: Audience Poll */}
          {kbc.audiencePoll && (
            <div className="rounded-xl border border-sky-400/35 bg-slate-900/90 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-sky-300 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  ऑडियंस पोल परिणाम
                </span>
                <span className="text-[11px] text-slate-300 tabular-nums">
                  {kbc.audienceVotesCount > 0
                    ? `स्टूडियो + ${kbc.audienceVotesCount} लाइव दर्शक वोट`
                    : 'स्टूडियो ऑडियंस सर्वे'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {OPTION_LABELS.map((letter, idx) => {
                  const pct = kbc.audiencePoll?.[idx] ?? 0;
                  const eliminated = kbc.eliminatedIndices.includes(idx);
                  return (
                    <div key={letter} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                        <span className={eliminated ? 'text-slate-500' : 'text-amber-300'}>
                          {letter}
                        </span>
                        <span className="text-slate-200">{eliminated ? '0%' : `${pct}%`}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-sm bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-300"
                          style={{ width: eliminated ? '0%' : `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {!isContestant && kbc.phase === 'playing' && (
                <div className="pt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-300">
                    {hasSpectatorVoted
                      ? 'आपका लाइव दर्शक वोट दर्ज हो गया है — आप चाहें तो बदल सकते हैं:'
                      : 'दर्शक के रूप में अपना लाइव वोट चुनें:'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {OPTION_LABELS.map((letter, idx) => (
                      <button
                        key={letter}
                        type="button"
                        disabled={kbc.eliminatedIndices.includes(idx)}
                        onClick={() => onGameAction('kbc:audience_vote', { optionIndex: idx })}
                        className="min-h-[34px] min-w-[38px] px-2.5 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/30 text-xs font-extrabold text-sky-100 disabled:opacity-30 cursor-pointer"
                      >
                        {letter}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Active Lifeline Panel: Phone a Friend Expert Clue */}
          {kbc.expertHint && (
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/55 px-3.5 py-2.5 flex items-start gap-2.5">
              <PhoneCall className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-100 leading-relaxed">
                <span className="font-extrabold text-emerald-300">एक्सपर्ट मित्र की सलाह: </span>
                {kbc.expertHint}
              </div>
            </div>
          )}

          {/* Question Plaque */}
          <div className="rounded-2xl border-2 border-amber-400/50 bg-gradient-to-b from-indigo-950/95 via-[#09133a] to-slate-950 p-4 sm:p-5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-amber-300/95 mb-1.5 tabular-nums">
              <span>
                प्रश्न #{kbc.currentStep + 1} · {activeStepMeta.amountLabel} (+5 लाइव Coins सही उत्तर पर)
              </span>
              <span className="text-sky-300">{kbc.category}</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
              {kbc.question}
            </h3>
          </div>

          {/* 2x2 Lockable Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {kbc.options.map((optText, idx) => {
              const letter = OPTION_LABELS[idx];
              const isEliminated = kbc.eliminatedIndices.includes(idx);
              const isLocked = kbc.lockedIndex === idx;
              const isRevealedCorrect = kbc.revealCorrectIndex === idx;
              const isRevealedWrong =
                kbc.revealCorrectIndex !== null &&
                isLocked &&
                kbc.revealCorrectIndex !== idx;

              const canSelect =
                !isEliminated &&
                isContestant &&
                status === 'playing' &&
                kbc.phase === 'playing';

              let cardCls =
                'border-indigo-400/35 bg-[#0c1642]/95 text-slate-100 hover:border-amber-400/80 hover:bg-indigo-900/75';

              if (isEliminated) {
                cardCls = 'border-white/10 bg-slate-900/40 text-slate-500 opacity-35 cursor-not-allowed';
              } else if (isRevealedCorrect) {
                cardCls =
                  'border-emerald-400 bg-emerald-600/30 text-white ring-2 ring-emerald-400/60';
              } else if (isRevealedWrong) {
                cardCls = 'border-rose-400 bg-rose-700/35 text-rose-100 ring-2 ring-rose-400/50';
              } else if (isLocked && kbc.phase === 'locked') {
                cardCls =
                  'border-amber-300 bg-amber-500/25 text-amber-100 ring-2 ring-amber-400/65';
              } else if (!canSelect) {
                cardCls = 'border-indigo-400/25 bg-[#0c1642]/80 text-slate-200 cursor-default';
              }

              return (
                <button
                  key={`${kbc.questionId}-${letter}`}
                  type="button"
                  disabled={!canSelect}
                  onClick={() => {
                    unlockKbcHostAudio();
                    onGameAction('kbc:lock', { optionIndex: idx });
                  }}
                  className={`min-h-[52px] w-full rounded-xl border-2 px-3.5 py-2.5 text-left flex items-center justify-between gap-2.5 transition ${cardCls} ${
                    canSelect ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-black shrink-0 border ${
                        isRevealedCorrect
                          ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                          : isLocked && kbc.phase === 'locked'
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-amber-400/15 text-amber-300 border-amber-400/40'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-xs sm:text-sm font-bold leading-snug break-words">
                      {isEliminated ? '— विकल्प हटाया गया —' : optText}
                    </span>
                  </div>

                  {isLocked && kbc.phase === 'locked' && (
                    <Lock className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />
                  )}
                  {isRevealedCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  )}
                  {isRevealedWrong && <XCircle className="w-4 h-4 text-rose-300 shrink-0" />}
                </button>
              );
            })}
          </div>

          {!isContestant && !isFinished && (
            <div className="rounded-xl border border-amber-400/25 bg-slate-900/75 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <span>
                आप अभी दर्शक/को-होस्ट मोड में हैं — हॉट सीट पर{' '}
                <strong className="text-amber-300">{kbc.playerName}</strong> खेल रहे हैं।
              </span>
              <button
                type="button"
                onClick={() => {
                  unlockKbcHostAudio();
                  const free = seats.find((s) => !s.userId && !s.locked);
                  if (!mySeat && free && onTakeSeat) {
                    onTakeSeat(free.seatIndex);
                  } else {
                    onStartNewGame();
                  }
                }}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer transition"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>3D Seat Grab करें &amp; हॉट सीट लें</span>
              </button>
            </div>
          )}

          {/* Official IOIS COINS WINNER Digital Certificate */}
          {isFinished && (
            <div
              className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3 ${
                kbc.phase === 'won_crorepati'
                  ? 'border-amber-300 bg-gradient-to-br from-amber-950/90 via-indigo-950 to-slate-950'
                  : 'border-amber-400/45 bg-gradient-to-br from-indigo-950/95 via-slate-900 to-slate-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/25 pb-2.5">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-xs sm:text-sm font-black text-amber-300">
                      कौन बनेगा IOIS COINS WINNER 🏆 — डिजिटल कॉइन्स सर्टिफिकेट
                    </div>
                    <div className="text-[11px] text-slate-300">
                      हॉट सीट विजेता प्रमाण-पत्र · आधिकारिक IOIS Coins पुरस्कार
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-emerald-300 tabular-nums">
                  कुल +{(kbc.currentWonCoins || 0) + (kbc.instantCoinsEarned || 0)} Coins क्रेडिट
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="rounded-xl bg-black/30 border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">विजेता खिलाड़ी (Player Name)</div>
                  <div className="text-sm sm:text-base font-black text-white mt-0.5">
                    {kbc.playerName}
                  </div>
                </div>
                <div className="rounded-xl bg-black/30 border border-amber-400/30 p-3">
                  <div className="text-[11px] text-amber-200/80">जीते गए कुल IOIS Coins 🏆</div>
                  <div className="text-base sm:text-xl font-black text-amber-300 tabular-nums mt-0.5">
                    {kbc.currentWonLabel}{' '}
                    {(kbc.instantCoinsEarned || 0) > 0
                      ? `(+${kbc.instantCoinsEarned} लाइव GK बोनस)`
                      : ''}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  सभी IOIS Coins व XP आपके प्रोफ़ाइल वॉलेट में तुरंत जोड़ दिए गए हैं।
                </span>
                <button
                  type="button"
                  onClick={() => {
                    unlockKbcHostAudio();
                    onGameAction('kbc:grab_hotseat');
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-md transition"
                >
                  3D Seat पकड़कर नया राउंड शुरू करें 🏆
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT / 15-STEP IOIS COINS WINNER LADDER */}
        <aside className="rounded-xl border border-amber-400/25 bg-[#050819]/90 p-2.5 sm:p-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
            <span className="text-xs font-black text-amber-300">IOIS Coins पड़ाव (15)</span>
            <span className="text-[10px] font-bold text-slate-400">सुरक्षित पड़ाव ★</span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-1 gap-1">
            {ladderTopToBottom.map((tier) => {
              const stepIdx = tier.step - 1;
              const isCurrent = stepIdx === kbc.currentStep && !isFinished;
              const isPassed =
                stepIdx < kbc.currentStep ||
                (kbc.phase === 'won_crorepati' && tier.step === 15);
              return (
                <div
                  key={tier.step}
                  className={`flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold tabular-nums transition ${
                    isCurrent
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black shadow'
                      : isPassed
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                      : tier.isSafeHaven
                      ? 'bg-indigo-950/75 text-amber-300 border border-amber-400/25'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1 shrink-0">
                    <span className="w-4 text-right opacity-80">{tier.step}</span>
                    {tier.isSafeHaven && <span aria-hidden="true">★</span>}
                  </span>
                  <span className="truncate">{tier.amountLabel}</span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
