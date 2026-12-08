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
