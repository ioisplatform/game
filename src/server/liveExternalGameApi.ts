import crypto from "crypto";

export interface LiveQuizQuestion {
  q: string;
  opts: string[];
  ans: number;
  category?: string;
  source: "opentdb" | "iois";
}

export interface ExternalBrowserGame {
  id: number;
  title: string;
  thumbnail: string;
  shortDescription: string;
  genre: string;
  platform: string;
  gameUrl: string;
}

function decodeHtmlEntities(input: string): string {
  return String(input || "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&lsquo;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&ndash;/g, "-")
    .replace(/&mdash;/g, "-")
    .replace(/&hellip;/g, "...")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

let liveTriviaCache: LiveQuizQuestion[] = [];
let lastTriviaFetchAt = 0;
let triviaInFlight: Promise<LiveQuizQuestion[]> | null = null;

export async function refreshLiveTriviaCache(force = false): Promise<LiveQuizQuestion[]> {
  const now = Date.now();
  if (!force && liveTriviaCache.length >= 5 && now - lastTriviaFetchAt < 5 * 60 * 1000) {
    return liveTriviaCache;
  }
  if (triviaInFlight) return triviaInFlight;

  triviaInFlight = (async () => {
    try {
      const res = await fetch("https://opentdb.com/api.php?amount=15&type=multiple", {
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return liveTriviaCache;
      const data = (await res.json()) as {
        response_code?: number;
        results?: Array<{
          category?: string;
          question?: string;
          correct_answer?: string;
          incorrect_answers?: string[];
        }>;
      };
      if (!Array.isArray(data?.results) || data.results.length === 0) {
        return liveTriviaCache;
      }

      const parsed: LiveQuizQuestion[] = [];
      for (const item of data.results) {
        if (!item.question || !item.correct_answer || !Array.isArray(item.incorrect_answers)) continue;
        const correct = decodeHtmlEntities(item.correct_answer);
        const allOpts = [
          correct,
          ...item.incorrect_answers.slice(0, 3).map((x) => decodeHtmlEntities(x)),
        ].slice(0, 4);
        if (allOpts.length < 4) continue;
        // Fisher-Yates shuffle
        for (let i = allOpts.length - 1; i > 0; i--) {
          const j = crypto.randomInt(0, i + 1);
          [allOpts[i], allOpts[j]] = [allOpts[j], allOpts[i]];
        }
        const ansIdx = allOpts.indexOf(correct);
        if (ansIdx < 0) continue;
        parsed.push({
          q: decodeHtmlEntities(item.question),
          opts: allOpts,
          ans: ansIdx,
          category: item.category ? decodeHtmlEntities(item.category) : "World Trivia",
          source: "opentdb",
        });
      }

      if (parsed.length > 0) {
        liveTriviaCache = parsed;
        lastTriviaFetchAt = Date.now();
      }
      return liveTriviaCache;
    } catch {
      return liveTriviaCache;
    } finally {
      triviaInFlight = null;
    }
  })();

  return triviaInFlight;
}

export function getCachedLiveTrivia(): LiveQuizQuestion[] {
  return liveTriviaCache;
}

let externalGamesCache: ExternalBrowserGame[] = [];
let lastExternalGamesFetchAt = 0;
let externalGamesInFlight: Promise<ExternalBrowserGame[]> | null = null;

export async function fetchLiveExternalBrowserGames(force = false): Promise<{
  source: "freetogame" | "cache";
  games: ExternalBrowserGame[];
}> {
  const now = Date.now();
  if (!force && externalGamesCache.length > 0 && now - lastExternalGamesFetchAt < 15 * 60 * 1000) {
    return { source: "freetogame", games: externalGamesCache };
  }
  if (externalGamesInFlight) {
    const games = await externalGamesInFlight;
    return { source: games.length > 0 ? "freetogame" : "cache", games };
  }

  externalGamesInFlight = (async () => {
    try {
      const res = await fetch("https://www.freetogame.com/api/games?platform=browser", {
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) return externalGamesCache;
      const list = (await res.json()) as Array<Record<string, any>>;
      if (!Array.isArray(list) || list.length === 0) return externalGamesCache;
      const normalized: ExternalBrowserGame[] = list
        .slice(0, 24)
        .map((g) => ({
          id: Number(g.id || 0),
          title: String(g.title || "Online Game"),
          thumbnail: String(g.thumbnail || ""),
          shortDescription: String(g.short_description || ""),
          genre: String(g.genre || "Multiplayer"),
          platform: String(g.platform || "Web Browser"),
          gameUrl: String(g.game_url || "https://www.freetogame.com"),
        }))
        .filter((g) => g.id > 0 && g.title);
      if (normalized.length > 0) {
        externalGamesCache = normalized;
        lastExternalGamesFetchAt = Date.now();
      }
      return externalGamesCache;
    } catch {
      return externalGamesCache;
    } finally {
      externalGamesInFlight = null;
    }
  })();

  const games = await externalGamesInFlight;
  return { source: games.length > 0 ? "freetogame" : "cache", games };
}

export function getExternalGamesCacheCount(): number {
  return externalGamesCache.length;
}

// =========================================================================
// Live KBC GK Question API Pipeline (Gemini Hindi GK + OpenTDB Live GK)
// =========================================================================
export type KbcDifficultyTier = "easy" | "medium" | "hard" | "jackpot";
export type KbcQuestionSource = "live_gemini_gk" | "live_opentdb_api" | "curated_gk";

export interface LiveKbcQuestion {
  id: string;
  tier: KbcDifficultyTier;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  hint: string;
  source: KbcQuestionSource;
}

export type LiveKbcGeminiBatchGenerator = (
  tier: KbcDifficultyTier,
  count: number,
  recentQuestions: string[]
) => Promise<Array<Omit<LiveKbcQuestion, "id" | "source">>>;

const liveKbcQueue: Record<KbcDifficultyTier, LiveKbcQuestion[]> = {
  easy: [],
  medium: [],
  hard: [],
  jackpot: [],
};
const recentAskedTexts: string[] = [];
const inFlightTierRefresh: Partial<Record<KbcDifficultyTier, Promise<void>>> = {};
let registeredGeminiKbcGen: LiveKbcGeminiBatchGenerator | null = null;

export function registerLiveKbcGenerator(fn?: LiveKbcGeminiBatchGenerator) {
  if (fn) registeredGeminiKbcGen = fn;
}

function trackRecentQuestionText(q: string) {
  recentAskedTexts.push(q);
  if (recentAskedTexts.length > 60) {
    recentAskedTexts.splice(0, recentAskedTexts.length - 60);
  }
}

async function fetchOpenTdbForKbcTier(tier: KbcDifficultyTier): Promise<LiveKbcQuestion[]> {
  const diffParam =
    tier === "easy" ? "easy" : tier === "medium" ? "medium" : "hard";
  try {
    const res = await fetch(
      `https://opentdb.com/api.php?amount=8&category=9&difficulty=${diffParam}&type=multiple`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        category?: string;
        question?: string;
        correct_answer?: string;
        incorrect_answers?: string[];
      }>;
    };
    if (!Array.isArray(data?.results)) return [];

    const out: LiveKbcQuestion[] = [];
    for (const item of data.results) {
      if (!item.question || !item.correct_answer || !Array.isArray(item.incorrect_answers)) continue;
      const correct = decodeHtmlEntities(item.correct_answer);
      const opts = [
        correct,
        ...item.incorrect_answers.slice(0, 3).map((x) => decodeHtmlEntities(x)),
      ].slice(0, 4);
      if (opts.length !== 4) continue;
      for (let i = opts.length - 1; i > 0; i--) {
        const j = crypto.randomInt(0, i + 1);
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      const correctIndex = opts.indexOf(correct) as 0 | 1 | 2 | 3;
      if (correctIndex < 0) continue;
      const cat = decodeHtmlEntities(item.category || "World GK");
      out.push({
        id: `live_otdb_${tier}_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
        tier,
        category: `Live GK · ${cat}`,
        question: decodeHtmlEntities(item.question),
        options: [opts[0], opts[1], opts[2], opts[3]],
        correctIndex,
        hint: `कंप्यूटर महाशय Live GK एक्सपर्ट संकेत: यह प्रश्न "${cat}" श्रेणी से जुड़ा है — विकल्पों में से सबसे सटीक तथ्य चुनें।`,
        source: "live_opentdb_api",
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function refillLiveKbcTierPool(tier: KbcDifficultyTier): Promise<void> {
  if (liveKbcQueue[tier].length >= 6) return;
  if (inFlightTierRefresh[tier]) return inFlightTierRefresh[tier];

  inFlightTierRefresh[tier] = (async () => {
    try {
      let added = 0;
      if (registeredGeminiKbcGen) {
        try {
          const generated = await registeredGeminiKbcGen(tier, 5, recentAskedTexts.slice(-20));
          for (const g of generated) {
            if (!g?.question || !Array.isArray(g.options) || g.options.length !== 4) continue;
            const cIdx = Number(g.correctIndex);
            if (![0, 1, 2, 3].includes(cIdx)) continue;
            liveKbcQueue[tier].push({
              id: `live_gem_${tier}_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
              tier,
              category: g.category || "सामान्य ज्ञान (Live)",
              question: g.question,
              options: [g.options[0], g.options[1], g.options[2], g.options[3]],
              correctIndex: cIdx as 0 | 1 | 2 | 3,
              hint: g.hint || "तथ्य और ऐतिहासिक संदर्भ पर ध्यान दें।",
              source: "live_gemini_gk",
            });
            added++;
          }
        } catch {
          // fall through to OpenTDB Live GK API
        }
      }

      if (added === 0 || liveKbcQueue[tier].length < 3) {
        const otdb = await fetchOpenTdbForKbcTier(tier);
        liveKbcQueue[tier].push(...otdb);
      }
    } finally {
      delete inFlightTierRefresh[tier];
    }
  })();

  return inFlightTierRefresh[tier];
}

export function warmAllLiveKbcPools() {
  const tiers: KbcDifficultyTier[] = ["easy", "medium", "hard", "jackpot"];
  tiers.forEach((t) => {
    refillLiveKbcTierPool(t).catch(() => {});
  });
}

export function popLiveKbcQuestionFromPool(
  tier: KbcDifficultyTier,
  usedIds: string[]
): LiveKbcQuestion | null {
  const bucket = liveKbcQueue[tier];
  const idx = bucket.findIndex(
    (q) => !usedIds.includes(q.id) && !recentAskedTexts.includes(q.question)
  );
  let picked: LiveKbcQuestion | null = null;
  if (idx >= 0) {
    picked = bucket.splice(idx, 1)[0];
  } else if (bucket.length > 0) {
    picked = bucket.shift() || null;
  }
  if (picked) {
    trackRecentQuestionText(picked.question);
  }
  if (bucket.length < 3) {
    refillLiveKbcTierPool(tier).catch(() => {});
  }
  return picked;
}

// =========================================================================
// Live Draw & Guess Word Pool API (random-word-api)
// =========================================================================
let liveDrawWordsCache: string[] = [];
let lastDrawWordsFetchAt = 0;

export async function refreshLiveDrawWordsCache(force = false): Promise<string[]> {
  const now = Date.now();
  if (!force && liveDrawWordsCache.length >= 6 && now - lastDrawWordsFetchAt < 10 * 60 * 1000) {
    return liveDrawWordsCache;
  }
  try {
    const res = await fetch("https://random-word-api.herokuapp.com/word?number=16&length=6", {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return liveDrawWordsCache;
    const raw = (await res.json()) as unknown;
    if (!Array.isArray(raw)) return liveDrawWordsCache;
    const clean = raw
      .map((w) => String(w || "").trim().toLowerCase())
      .filter((w) => /^[a-z]{4,10}$/.test(w))
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1));
    if (clean.length > 0) {
      liveDrawWordsCache = clean;
      lastDrawWordsFetchAt = Date.now();
    }
    return liveDrawWordsCache;
  } catch {
    return liveDrawWordsCache;
  }
}

export function getCachedLiveDrawWords(): string[] {
  return liveDrawWordsCache;
}


