// Synchronized Live Voice-Room Music Groove Engine (Web Audio API)
// Ensures every member inside a room hears the same synchronized beat & melody track cleanly alongside live WebRTC voice.

export interface PartyMusicTrack {
  id: string;
  title: string;
  bpm: number;
  chords: number[][];
  bass: number[];
  wave: OscillatorType;
}

export const PARTY_MUSIC_TRACKS: PartyMusicTrack[] = [
  {
    id: 'party_chill',
    title: '🌙 Cosmic Lo-Fi Chill',
    bpm: 92,
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    bass: [130.81, 110.0, 87.31, 98.0],
    wave: 'sine',
  },
  {
    id: 'party_edm',
    title: '⚡ Neon Party Drop',
    bpm: 122,
    chords: [
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [233.08, 293.66, 349.23],
      [220.0, 277.18, 329.63],
    ],
    bass: [146.83, 130.81, 116.54, 110.0],
    wave: 'triangle',
  },
  {
    id: 'party_romantic',
    title: '💖 Starlight Lounge',
    bpm: 84,
    chords: [
      [246.94, 311.13, 369.99],
      [220.0, 277.18, 329.63],
      [196.0, 246.94, 293.66],
      [185.0, 233.08, 277.18],
    ],
    bass: [123.47, 110.0, 98.0, 92.5],
    wave: 'sine',
  },
  {
    id: 'party_royal',
    title: '👑 Royal Celebration Beat',
    bpm: 108,
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 369.99, 440.0],
      [329.63, 392.0, 493.88],
      [196.0, 246.94, 293.66],
    ],
    bass: [130.81, 146.83, 164.81, 98.0],
    wave: 'triangle',
  },
];

let ctx: AudioContext | null = null;
let loopTimer: number | null = null;
let currentTrackId = '';
let currentPlaying = false;
let currentVolume = 0.28;
let syncEpochMs = Date.now();

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playStep(track: PartyMusicTrack, stepIndex: number) {
  const c = getAudioCtx();
  if (!c || currentVolume <= 0.01) return;

  const chord = track.chords[stepIndex % track.chords.length];
  const bassFreq = track.bass[stepIndex % track.bass.length];
  const now = c.currentTime;
  const beatSec = 60 / track.bpm;

  // Soft pad chord
  chord.forEach((freq) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = track.wave;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.032 * currentVolume, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + beatSec * 1.8);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + beatSec * 1.85);
  });

  // Warm bass pulse
  const bOsc = c.createOscillator();
  const bGain = c.createGain();
  bOsc.type = 'sine';
  bOsc.frequency.setValueAtTime(bassFreq, now);
  bGain.gain.setValueAtTime(0.0001, now);
  bGain.gain.exponentialRampToValueAtTime(0.09 * currentVolume, now + 0.02);
  bGain.gain.exponentialRampToValueAtTime(0.0001, now + beatSec * 0.9);
  bOsc.connect(bGain);
  bGain.connect(c.destination);
  bOsc.start(now);
  bOsc.stop(now + beatSec * 0.95);
}

export function stopPartyMusicLoop(): void {
  currentPlaying = false;
  if (loopTimer !== null) {
    window.clearInterval(loopTimer);
    loopTimer = null;
  }
}

export function syncPartyMusicEngine(options: {
  trackId: string;
  playing: boolean;
  updatedAt?: number;
  volume?: number;
}): void {
  if (typeof options.volume === 'number') {
    currentVolume = Math.max(0, Math.min(1, options.volume));
  }

  if (!options.playing) {
    stopPartyMusicLoop();
    currentTrackId = options.trackId;
    return;
  }

  const track = PARTY_MUSIC_TRACKS.find((t) => t.id === options.trackId) || PARTY_MUSIC_TRACKS[0];
  const stepMs = Math.round((60 / track.bpm) * 2 * 1000);
  const nextEpoch = options.updatedAt || Date.now();

  if (currentPlaying && currentTrackId === track.id && syncEpochMs === nextEpoch && loopTimer !== null) {
    return;
  }

  stopPartyMusicLoop();
  currentTrackId = track.id;
  currentPlaying = true;
  syncEpochMs = nextEpoch;

  const getSyncedStep = () => Math.max(0, Math.floor((Date.now() - syncEpochMs) / stepMs));
  playStep(track, getSyncedStep());

  loopTimer = window.setInterval(() => {
    if (!currentPlaying) return;
    playStep(track, getSyncedStep());
  }, stepMs);
}
