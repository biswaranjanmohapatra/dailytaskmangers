import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { normalizeProfiles } from "@/lib/tracking-prefs";
import { keepLastGood, type AllStats } from "./stats";
import {
  PLATFORMS,
  type FailReason,
  type Platform,
  type PlatformStats,
  type ProfilePreview,
  type Result,
} from "./types";

const STALE_MS = 10 * 60_000;
const POLL_MS = 15 * 60_000;

/** The last good answer of each account stays on the device, so a failure never shows zeros. */
const CACHE_PREFIX = "sde-coding-v1:";
const cacheKey = (platform: Platform, user: string) =>
  `${CACHE_PREFIX}${platform}:${user.toLowerCase()}`;

function readCache(platform: Platform, user: string): PlatformStats | undefined {
  try {
    const raw = localStorage.getItem(cacheKey(platform, user));
    const stats = raw ? (JSON.parse(raw) as PlatformStats) : undefined;
    return stats?.platform === platform && typeof stats.solved?.total === "number"
      ? stats
      : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(platform: Platform, user: string, stats: PlatformStats) {
  try {
    const mine = cacheKey(platform, user);
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(`${CACHE_PREFIX}${platform}:`) && key !== mine)
        localStorage.removeItem(key);
    }
    localStorage.setItem(mine, JSON.stringify(stats));
  } catch {
    /* only a cache: without it the numbers are loaded again */
  }
}

export class CodingError extends Error {
  constructor(public reason: FailReason) {
    super(reason);
  }
}

async function request<T>(params: Record<string, string>, token: string | undefined): Promise<T> {
  let result: Result<T>;
  try {
    const res = await fetch(`/api/coding?${new URLSearchParams(params)}`, {
      ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}),
      signal: AbortSignal.timeout(90_000),
    });
    result = (await res.json()) as Result<T>;
  } catch {
    throw new CodingError("unavailable");
  }
  if (!result.ok) throw new CodingError(result.reason);
  return result.data;
}

/**
 * Codeforces may turn away servers but answers browsers directly, so the user's own browser asks
 * when the server could not. LeetCode does not allow that.
 */
async function orDirectly<T>(
  platform: Platform,
  viaServer: Promise<T>,
  direct: (api: typeof import("./codeforces")) => Promise<Result<T>>,
): Promise<T> {
  try {
    return await viaServer;
  } catch (error) {
    if (platform !== "codeforces") throw error;
    if (!(error instanceof CodingError) || error.reason !== "unavailable") throw error;
    const result = await direct(await import("./codeforces")).catch(() => null);
    if (!result) throw error;
    if (!result.ok) throw new CodingError(result.reason);
    return result.data;
  }
}

/** Looks a username up before it is connected. */
export function usePreview() {
  const token = useAuth().session?.access_token;
  return useCallback(
    (platform: Platform, user: string) =>
      orDirectly(
        platform,
        request<ProfilePreview>({ platform, user, view: "preview" }, token),
        (codeforces) => codeforces.previewCodeforces(user),
      ),
    [token],
  );
}

export type PlatformSync = {
  platform: Platform;
  /** "" when not connected. */
  username: string;
  stats: PlatformStats | undefined;
  loading: boolean;
  error: FailReason | null;
};

/**
 * One platform's statistics. The username is part of the query key, so an answer that arrives
 * after the account was changed lands under the old name and is never shown.
 */
function usePlatform(platform: Platform, username: string) {
  const token = useAuth().session?.access_token;
  const client = useQueryClient();
  const queryKey = useMemo(
    () => ["coding", platform, username.toLowerCase()],
    [platform, username],
  );
  const read = useCallback(
    async (fresh: boolean) => {
      const next = await orDirectly(
        platform,
        request<PlatformStats>(
          { platform, user: username, ...(fresh ? { fresh: "1" } : {}) },
          token,
        ),
        (codeforces) => codeforces.fetchCodeforces(username),
      );
      const stats = keepLastGood(
        client.getQueryData<PlatformStats>(queryKey) ?? readCache(platform, username),
        next,
      );
      writeCache(platform, username, stats);
      return stats;
    },
    [client, platform, queryKey, token, username],
  );
  const query = useQuery({
    queryKey,
    enabled: username !== "",
    queryFn: () => read(false),
    initialData: () => (username ? readCache(platform, username) : undefined),
    initialDataUpdatedAt: () => (username ? readCache(platform, username)?.fetchedAt : undefined),
    staleTime: STALE_MS,
    refetchInterval: POLL_MS,
    retry: (count, error) =>
      count < 2 && error instanceof CodingError && error.reason === "unavailable",
    retryDelay: (attempt) => 2000 * 2 ** attempt,
  });
  const refresh = useCallback(
    // A failure is already shown through the query's own state.
    () =>
      client.fetchQuery({ queryKey, queryFn: () => read(true), staleTime: 0 }).then(
        () => undefined,
        () => undefined,
      ),
    [client, queryKey, read],
  );
  const { data, isFetching, error } = query;
  const sync = useMemo<PlatformSync>(
    () => ({
      platform,
      username,
      stats: username ? data : undefined,
      loading: isFetching,
      error: error ? (error instanceof CodingError ? error.reason : "unavailable") : null,
    }),
    [platform, username, data, isFetching, error],
  );
  return { sync, refresh };
}

export function useCoding() {
  const { state } = useStore();
  const profiles = normalizeProfiles(state.settings.profiles);
  const leetcode = usePlatform("leetcode", profiles.leetcode);
  const codeforces = usePlatform("codeforces", profiles.codeforces);
  const [a, b] = [leetcode.refresh, codeforces.refresh];
  const { leetcode: lcName, codeforces: cfName } = profiles;
  const refresh = useCallback(() => {
    if (lcName) void a();
    if (cfName) void b();
  }, [a, b, lcName, cfName]);
  const syncs: Record<Platform, PlatformSync> = {
    leetcode: leetcode.sync,
    codeforces: codeforces.sync,
  };
  const [lc, cf] = [leetcode.sync.stats, codeforces.sync.stats];
  const stats = useMemo<AllStats>(
    () => ({ ...(lc ? { leetcode: lc } : {}), ...(cf ? { codeforces: cf } : {}) }),
    [lc, cf],
  );
  return { syncs, stats, refresh, connected: PLATFORMS.filter((p) => syncs[p].username) };
}

export const FAIL_TEXT: Record<FailReason, string> = {
  invalid: "That is not a valid username.",
  "not-found": "There is no public profile with this name.",
  "rate-limited": "The platform is limiting requests right now. Try again in a minute.",
  unavailable: "The platform did not answer. Try again in a minute.",
  "signed-out": "Your session has ended. Sign in again.",
};

/** One line on how fresh the numbers are, or why there are none. */
export function syncText(s: PlatformSync): string {
  if (s.loading) return s.stats ? "Updating" : "Loading statistics";
  const when = s.stats
    ? new Date(s.stats.fetchedAt).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;
  if (s.error) return `${FAIL_TEXT[s.error]}${when ? ` Showing the numbers from ${when}.` : ""}`;
  return when ? `Updated ${when}` : "";
}
