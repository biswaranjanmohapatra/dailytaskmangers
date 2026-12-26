/** Server side of /api/coding: who may ask, and how often the platforms are asked. */
import { fetchCodeforces, previewCodeforces } from "./codeforces";
import { isHandle, isPlatform } from "./handles";
import { fetchLeetCode, previewLeetCode } from "./leetcode";
import { keepLastGood } from "./stats";
import type { Platform, PlatformStats, ProfilePreview, Result } from "./types";

const TTL_MS = 10 * 60_000;
/** A pressed Refresh gets new numbers at most this often. */
const FRESH_MS = 60_000;
const MAX_ENTRIES = 300;

type Entry = { stats: PlatformStats; at: number };
const cache = new Map<string, Entry>();
const running = new Map<string, Promise<Result<PlatformStats>>>();

const READ = { leetcode: fetchLeetCode, codeforces: fetchCodeforces };
const PREVIEW = { leetcode: previewLeetCode, codeforces: previewCodeforces };

export async function readStats(
  platform: Platform,
  handle: string,
  fresh: boolean,
  read: (handle: string) => Promise<Result<PlatformStats>> = READ[platform],
): Promise<Result<PlatformStats>> {
  const key = `${platform}:${handle.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < (fresh ? FRESH_MS : TTL_MS)) {
    return { ok: true, data: hit.stats };
  }
  const current = running.get(key);
  if (current) return current;
  const work = read(handle)
    .then((result) => {
      if (!result.ok) return result;
      const stats = keepLastGood(hit?.stats, result.data);
      cache.delete(key);
      cache.set(key, { stats, at: Date.now() });
      if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
      return { ok: true as const, data: stats };
    })
    .finally(() => running.delete(key));
  running.set(key, work);
  return work;
}

const checked = new Map<string, number>();

/**
 * Asks Supabase whether the token belongs to a signed-in user; null when Supabase did not answer.
 * Open when accounts are off.
 */
async function signedIn(request: Request): Promise<boolean | null> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const apikey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !apikey) return true;
  const authorization = request.headers.get("authorization") ?? "";
  if (!/^Bearer [\w.-]+$/.test(authorization)) return false;
  if ((checked.get(authorization) ?? 0) > Date.now()) return true;
  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey, authorization },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return res.status >= 500 || res.status === 429 ? null : false;
  } catch {
    return null;
  }
  if (checked.size > 1000) checked.clear();
  checked.set(authorization, Date.now() + 5 * 60_000);
  return true;
}

const STATUS = {
  invalid: 400,
  "signed-out": 401,
  "not-found": 404,
  "rate-limited": 429,
  unavailable: 503,
};

/** GET /api/coding?platform=leetcode|codeforces&user=name[&view=preview][&fresh=1] */
export async function handleCoding(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const platform = q.get("platform");
  const user = q.get("user");
  const answer = async (): Promise<Result<PlatformStats | ProfilePreview>> => {
    if (!isPlatform(platform) || !isHandle(platform, user)) return { ok: false, reason: "invalid" };
    const known = await signedIn(request);
    if (!known) return { ok: false, reason: known === null ? "unavailable" : "signed-out" };
    if (q.get("view") === "preview") return PREVIEW[platform](user);
    return readStats(platform, user, q.get("fresh") === "1");
  };
  const result = await answer();
  return Response.json(result, {
    status: result.ok ? 200 : STATUS[result.reason],
    headers: { "cache-control": "private, no-store" },
  });
}
