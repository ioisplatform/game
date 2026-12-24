// Studio-processed Gemini TTS Host Voice Engine ("कंप्यूटर महाशय" · Amitabh Bachchan style baritone)

let voiceAudioCtx: AudioContext | null = null;
let voiceReverbNode: ConvolverNode | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let currentFetchAbort: AbortController | null = null;
let activePlaybackToken = 0;

const clientAudioBufferCache = new Map<string, AudioBuffer>();

function getOrCreateVoiceAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!voiceAudioCtx || voiceAudioCtx.state === 'closed') {
      voiceAudioCtx = new AudioCtx();
      voiceReverbNode = buildStudioHallReverb(voiceAudioCtx);
    }
    if (voiceAudioCtx.state === 'suspended') {
      voiceAudioCtx.resume().catch(() => {});
    }
    return voiceAudioCtx;
  } catch {
    return null;
  }
}

function buildStudioHallReverb(ctx: AudioContext): ConvolverNode | null {
  try {
    const duration = 0.44;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.4);
        data[i] = (Math.random() * 2 - 1) * decay * 0.42;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  } catch {
    return null;
  }
}

export function unlockKbcHostAudio(): void {
  const ctx = getOrCreateVoiceAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function pickFallbackHindiBaritoneVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => /hi[-_]?in/i.test(v.lang) && /male|hemant|prabhat|madhur|rishi|dev/i.test(v.name)) ||
    voices.find((v) => /hi[-_]?in/i.test(v.lang) && !/female|kalpana|swara|heera/i.test(v.name)) ||
    voices.find((v) => /hi[-_]?in/i.test(v.lang)) ||
    voices.find((v) => /en[-_]?in/i.test(v.lang) && /male|rishi|prabhat/i.test(v.name)) ||
    voices.find((v) => /en[-_]?in/i.test(v.lang)) ||
    null
  );
}

function speakBrowserFallback(
  text: string,
  token: number,
  onSpeakingChange?: (speaking: boolean, mode: 'ai' | 'fallback' | 'idle') => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onSpeakingChange?.(false, 'idle');
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickFallbackHindiBaritoneVoice();
    if (voice) utter.voice = voice;
    utter.lang = 'hi-IN';
    utter.pitch = 0.65;
    utter.rate = 0.85;
    utter.volume = 1.0;
    utter.onstart = () => {
      if (token === activePlaybackToken) onSpeakingChange?.(true, 'fallback');
    };
    utter.onend = () => {
      if (token === activePlaybackToken) onSpeakingChange?.(false, 'idle');
    };
    utter.onerror = () => {
      if (token === activePlaybackToken) onSpeakingChange?.(false, 'idle');
    };
    window.speechSynthesis.speak(utter);
  } catch {
    onSpeakingChange?.(false, 'idle');
  }
}

function playDecodedStudioBuffer(
  ctx: AudioContext,
  buffer: AudioBuffer,
  token: number,
  onSpeakingChange?: (speaking: boolean, mode: 'ai' | 'fallback' | 'idle') => void
): boolean {
  if (token !== activePlaybackToken) return false;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    // Commanding theatrical quizmaster baritone cadence (slight pitch drop + dignified pacing)
    source.playbackRate.value = 0.9;

    // Deep chest-baritone foundation (low-shelf @ 115Hz)
    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowshelf';
    bassFilter.frequency.value = 115;
    bassFilter.gain.value = 5.8;

    // Warm resonant lower-mid body (peaking @ 220Hz)
    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'peaking';
    warmthFilter.frequency.value = 220;
    warmthFilter.Q.value = 0.9;
    warmthFilter.gain.value = 2.4;

    // Crisp Hindi vocal articulation (presence peaking @ 2.7kHz)
    const presenceFilter = ctx.createBiquadFilter();
    presenceFilter.type = 'peaking';
    presenceFilter.frequency.value = 2700;
    presenceFilter.Q.value = 1.0;
    presenceFilter.gain.value = 2.8;

    // Smooth broadcast roll-off so bass stays rich without harshness
    const highShelf = ctx.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 7800;
    highShelf.gain.value = -1.6;

    // Broadcast television studio compressor
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 14;
    compressor.ratio.value = 4.5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.2;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.95;

    source.connect(bassFilter);
    bassFilter.connect(warmthFilter);
    warmthFilter.connect(presenceFilter);
    presenceFilter.connect(highShelf);
    highShelf.connect(compressor);
    compressor.connect(dryGain);
    dryGain.connect(ctx.destination);

    if (voiceReverbNode) {
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.15;
      compressor.connect(voiceReverbNode);
      voiceReverbNode.connect(wetGain);
      wetGain.connect(ctx.destination);
    }

    currentSource = source;
    onSpeakingChange?.(true, 'ai');
    source.onended = () => {
      if (currentSource === source) currentSource = null;
      if (token === activePlaybackToken) {
        onSpeakingChange?.(false, 'idle');
      }
    };
    source.start(0);
    return true;
  } catch {
    return false;
  }
}

export function stopKbcHostVoice(): void {
  activePlaybackToken += 1;
  if (currentFetchAbort) {
    currentFetchAbort.abort();
    currentFetchAbort = null;
  }
  if (currentSource) {
    try {
      currentSource.onended = null;
      currentSource.stop();
      currentSource.disconnect();
    } catch {}
    currentSource = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

export async function playKbcHostVoice(
  rawText: string,
  options?: {
    onSpeakingChange?: (speaking: boolean, mode: 'ai' | 'fallback' | 'idle') => void;
  }
): Promise<void> {
  const cleanText = rawText.replace(/\s+/g, ' ').trim().slice(0, 620);
  if (!cleanText) return;

  stopKbcHostVoice();
  const token = activePlaybackToken;
  const onSpeakingChange = options?.onSpeakingChange;

  const ctx = getOrCreateVoiceAudioContext();
  const cached = clientAudioBufferCache.get(cleanText);
  if (cached && ctx) {
    const ok = playDecodedStudioBuffer(ctx, cached, token, onSpeakingChange);
    if (ok) return;
  }

  const abortCtrl = new AbortController();
  currentFetchAbort = abortCtrl;

  try {
    const resp = await fetch('/api/kbc/voice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText }),
      signal: abortCtrl.signal,
    });
    if (token !== activePlaybackToken) return;
    if (!resp.ok) {
      throw new Error(`TTS HTTP ${resp.status}`);
    }
    const arrayBuffer = await resp.arrayBuffer();
    if (token !== activePlaybackToken) return;

    const activeCtx = getOrCreateVoiceAudioContext();
    if (!activeCtx) {
      speakBrowserFallback(cleanText, token, onSpeakingChange);
      return;
    }
    const decoded = await activeCtx.decodeAudioData(arrayBuffer.slice(0));
    if (token !== activePlaybackToken) return;

    if (clientAudioBufferCache.size >= 40) {
      const oldest = clientAudioBufferCache.keys().next().value;
      if (oldest) clientAudioBufferCache.delete(oldest);
    }
    clientAudioBufferCache.set(cleanText, decoded);

    const started = playDecodedStudioBuffer(activeCtx, decoded, token, onSpeakingChange);
    if (!started) {
      speakBrowserFallback(cleanText, token, onSpeakingChange);
    }
  } catch (err: any) {
    if (err?.name === 'AbortError' || token !== activePlaybackToken) return;
    speakBrowserFallback(cleanText, token, onSpeakingChange);
  } finally {
    if (currentFetchAbort === abortCtrl) {
      currentFetchAbort = null;
    }
  }
}
