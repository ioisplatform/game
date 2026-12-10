const SOUND_PREF_KEY = 'iois_sound_fx_enabled';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!isSoundEnabled()) return null;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    return raw !== '0' && raw !== 'false';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {}
}

function playNote(
  freq: number,
  duration: number,
  delay = 0,
  type: OscillatorType = 'sine',
  volume = 0.08
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {}
}

export const soundFx = {
  click() {
    playNote(620, 0.055, 0, 'triangle', 0.06);
  },
  pop() {
    playNote(480, 0.05, 0, 'sine', 0.07);
    playNote(740, 0.07, 0.04, 'sine', 0.06);
  },
  coin() {
    playNote(987.77, 0.08, 0, 'sine', 0.09);
    playNote(1318.51, 0.18, 0.075, 'sine', 0.09);
  },
  dice() {
    playNote(280, 0.045, 0, 'square', 0.04);
    playNote(360, 0.045, 0.05, 'square', 0.04);
    playNote(440, 0.055, 0.10, 'triangle', 0.05);
  },
  spinTick() {
    playNote(720, 0.03, 0, 'triangle', 0.05);
  },
  gift() {
    playNote(523.25, 0.1, 0, 'triangle', 0.08);
    playNote(659.25, 0.1, 0.07, 'triangle', 0.08);
    playNote(783.99, 0.12, 0.14, 'triangle', 0.08);
    playNote(1046.5, 0.24, 0.22, 'sine', 0.1);
  },
  win() {
    playNote(523.25, 0.11, 0, 'triangle', 0.09);
    playNote(659.25, 0.11, 0.09, 'triangle', 0.09);
    playNote(783.99, 0.12, 0.18, 'triangle', 0.09);
    playNote(1046.5, 0.32, 0.27, 'sine', 0.11);
  },
  levelUp() {
    playNote(440, 0.09, 0, 'sine', 0.09);
    playNote(554.37, 0.09, 0.08, 'sine', 0.09);
    playNote(659.25, 0.09, 0.16, 'sine', 0.09);
    playNote(880, 0.3, 0.24, 'triangle', 0.11);
  },
  error() {
    playNote(240, 0.12, 0, 'sawtooth', 0.05);
    playNote(190, 0.16, 0.11, 'sawtooth', 0.05);
  },
  tone(freq = 540, duration = 0.08, type: OscillatorType = 'sine') {
    playNote(freq, duration, 0, type, 0.08);
  },
  kbcIntro() {
    playNote(293.66, 0.16, 0, 'triangle', 0.09);
    playNote(369.99, 0.16, 0.14, 'triangle', 0.09);
    playNote(440.0, 0.2, 0.28, 'triangle', 0.1);
    playNote(587.33, 0.42, 0.46, 'sine', 0.12);
  },
  kbcLock() {
    playNote(196.0, 0.14, 0, 'triangle', 0.09);
    playNote(246.94, 0.16, 0.12, 'sine', 0.08);
    playNote(196.0, 0.24, 0.28, 'sine', 0.07);
  },
  kbcCorrect() {
    playNote(523.25, 0.1, 0, 'triangle', 0.1);
    playNote(659.25, 0.12, 0.09, 'triangle', 0.1);
    playNote(783.99, 0.14, 0.18, 'triangle', 0.11);
    playNote(1046.5, 0.36, 0.28, 'sine', 0.12);
  },
  kbcWrong() {
    playNote(261.63, 0.18, 0, 'sawtooth', 0.06);
    playNote(220.0, 0.2, 0.16, 'sawtooth', 0.06);
    playNote(164.81, 0.35, 0.34, 'triangle', 0.07);
  },
};
