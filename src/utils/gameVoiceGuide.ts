// Live Voice Guide & Realistic 16-21yr Companion Speech Engine

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeAbortCtrl: AbortController | null = null;
let lastSpokenKey = "";
let lastSpokenAt = 0;

export const GAME_VOICE_GUIDES: Record<string, { title: string; guideText: string }> = {
  kbc_crorepati: {
    title: "Kaun Banega IOIS Coins Winner",
    guideText:
      "Namaste doston! Kaun Banega IOIS Coins Winner me aapka swagat hai. Hot seat grab karein, char lifelines jaise 50-50 aur Audience Poll use karein, aur har sahi jawab par live IOIS Coins jeetein!",
  },
  draw_guess: {
    title: "Draw & Guess Live",
    guideText:
      "Draw and Guess me ek player live canvas par drawing banata hai aur baaki sabhi ko chat me sahi word guess karna hota hai. Sabse tez sahi guess karne wale ko milte hain bonus coins aur XP!",
  },
  whos_spy: {
    title: "Who's the Spy",
    guideText:
      "Who's the Spy me har player ko ek secret word milta hai, par ek jaasoos ke paas thoda alag word hota hai. Chhoti clue bhejein aur voting me asli spy ko pakdein!",
  },
  space_werewolf: {
    title: "Space Werewolf",
    guideText:
      "Space Werewolf ek thrilling team mystery game hai! Night phase me detective jaanch karein aur emergency meeting me crewmates milkar killer ko bahar vote karein.",
  },
  mic_grab: {
    title: "Mic Grab Karaoke",
    guideText:
      "Mic Grab Stage par aaiye! Queue join karein, mic grab karke live lyrics gaayein, aur friends ko cheer aur gifts bhejkar stage score 100 tak le jaayein!",
  },
  gobang: {
    title: "Gobang 5-in-a-Row",
    guideText:
      "Gobang board par Black aur White gotiyan rakhkar seedhi, tirchi ya khadi line me lagataar paanch gotiyan milaayein aur jeetein!",
  },
  bomb_cats: {
    title: "BOMB Cats Survival",
    guideText:
      "BOMB Cats me jiske haath me jalta bomb hai, fuse khatam hone se pehle pass karein ya shield se bachav karein. Aakhri bacha player champion banta hai!",
  },
  oh_my_card: {
    title: "Oh My Card Party",
    guideText:
      "Oh My Card me upar rakhe card ke rang ya number se apna card match karein, +2 aur Skip cards se doston ko chaukayein aur sabse pehle haath khali karein!",
  },
  tic_tac_toe: {
    title: "Tic-Tac-Toe 1v1",
    guideText:
      "Tic Tac Toe me apni chaal chal kar X ya O ki teen seedhi line poori karein. Live dost ya room buddy ke saath turant rematch bhi khel sakte hain!",
  },
  ludo_dice: {
    title: "Ludo Dice Sprint",
    guideText:
      "Ludo Dice Sprint me paasa fek kar 30 kadam ki race jeetein! 6 aane par bonus turn aur special tiles par speed boost milta hai.",
  },
  quiz_battle: {
    title: "Live Trivia Quiz Battle",
    guideText:
      "Live Trivia Quiz Battle me har question par timer ke andar sabse tez sahi option chunein. Jitni tez sahi answer denge, utne zyada points aur coins milenge!",
  },
  color_arena: {
    title: "Party Color Arena",
    guideText:
      "Party Color Arena me timer khatam hone se pehle apna lucky color ya number chunein aur virtual coins jeetein!",
  },
  tile_connect: {
    title: "Tile Connect Arena",
    guideText:
      "Tile Connect board par ek jaise cute emojis ke 8 pairs sabse kam samay me match karein aur Top Scorer banein!",
  },
  reflex_math: {
    title: "Reflex Speed Math",
    guideText:
      "Reflex Speed Math me 25 second ke sprint me jitne ho sake utne sahi hisab lagayein. Har sahi jawab par turant 25 points judte hain!",
  },
  party_club: {
    title: "Live Voice & Party Club",
    guideText:
      "IOIS Voice Room Club me aapka swagat hai! Khali mic seat par tap karein, friends se live baat karein, gifts aur charms bhejein, ya koi bhi multiplayer game start karein!",
  },
};

export function stopCompanionVoice(): void {
  if (activeAbortCtrl) {
    try {
      activeAbortCtrl.abort();
    } catch {
      // ignore
    }
    activeAbortCtrl = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // ignore
    }
    activeAudioUrl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function speakBrowserFallback(text: string, voicePreset: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const indianVoice =
      voices.find((v) => /hi-in|en-in/i.test(v.lang) && /female|lekha|heera|kalpana|swara|aditi|neerja|google/i.test(v.name)) ||
      voices.find((v) => /hi-in|en-in/i.test(v.lang)) ||
      voices[0];
    if (indianVoice) utt.voice = indianVoice;
    utt.lang = indianVoice?.lang || "hi-IN";
    utt.pitch = voicePreset === "Puck" ? 0.98 : 1.18;
    utt.rate = 1.03;
    utt.volume = 0.92;
    window.speechSynthesis.speak(utt);
  } catch {
    // ignore speech fallback errors
  }
}

export async function playCompanionVoice(
  text: string,
  options?: {
    voicePreset?: "Zephyr" | "Kore" | "Puck" | "guide";
    speakerName?: string;
    ageGroup?: string;
    allowRepeat?: boolean;
  }
): Promise<boolean> {
  const clean = String(text || "").trim();
  if (!clean) return false;

  const preset = options?.voicePreset || "Zephyr";
  const dedupeKey = `${preset}:${clean}`;
  const now = Date.now();
  if (!options?.allowRepeat && dedupeKey === lastSpokenKey && now - lastSpokenAt < 2500) {
    return false;
  }
  lastSpokenKey = dedupeKey;
  lastSpokenAt = now;

  stopCompanionVoice();
  const ctrl = new AbortController();
  activeAbortCtrl = ctrl;

  try {
    const resp = await fetch("/api/voice/companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: clean,
        voicePreset: preset,
        speakerName: options?.speakerName || "Ananya",
        ageGroup: options?.ageGroup || "18-20 yrs",
      }),
      signal: ctrl.signal,
    });
    if (!resp.ok) {
      throw new Error(`TTS HTTP ${resp.status}`);
    }
    const blob = await resp.blob();
    if (ctrl.signal.aborted || !blob || blob.size < 120) {
      return false;
    }
    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;
    const audio = new Audio(url);
    activeAudioEl = audio;
    audio.volume = 0.95;
    audio.onended = () => {
      if (activeAudioUrl === url) {
        URL.revokeObjectURL(url);
        activeAudioUrl = null;
      }
      if (activeAudioEl === audio) {
        activeAudioEl = null;
      }
    };
    await audio.play().catch(() => {
      speakBrowserFallback(clean, preset);
    });
    return true;
  } catch (err: any) {
    if (err?.name === "AbortError") return false;
    speakBrowserFallback(clean, preset);
    return false;
  }
}

export async function speakGameGuide(gameId: string): Promise<boolean> {
  const guide = GAME_VOICE_GUIDES[gameId] || GAME_VOICE_GUIDES.party_club;
  return playCompanionVoice(guide.guideText, {
    voicePreset: "guide",
    speakerName: "Riya",
    ageGroup: "19 yrs",
    allowRepeat: true,
  });
}
