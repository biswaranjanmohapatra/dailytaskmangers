/** Public Codeforces statistics from the official API (https://codeforces.com/apiHelp). */
import type { Accepted, Contests, PlatformStats, ProfilePreview, Result, Section } from "./types";
import { utcDay } from "./types";

type User = {
  handle: string;
  firstName?: string;
  lastName?: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  maxRank?: string;
  titlePhoto?: string;
};
type RatingChange = {
  contestName: string;
  rank: number;
  ratingUpdateTimeSeconds: number;
  newRating: number;
};
export type Submission = {
  id: number;
  creationTimeSeconds: number;
  verdict?: string;
  problem: {
    contestId?: number;
    problemsetName?: string;
    index: string;
    name: string;
    tags?: string[];
  };
};

const GAP_MS = 2100; // the API allows one request every two seconds
const PAGE = 5000;
const MAX_PAGES = 6;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;

/** Runs the calls of this server one after another, at the pace the API allows. */
function paced<T>(run: () => Promise<T>): Promise<T> {
  const next = queue.then(async () => {
    await wait(Math.max(0, lastCall + GAP_MS - Date.now()));
    lastCall = Date.now();
    return run();
  });
  queue = next.catch(() => undefined);
  return next;
}

export function readAnswer<T>(body: unknown): Result<T> {
  const b = body as { status?: string; comment?: string; result?: T } | null;
  if (b?.status === "OK" && b.result !== undefined) return { ok: true, data: b.result };
  const comment = b?.comment ?? "";
  if (/not found|should contain/i.test(comment)) return { ok: false, reason: "not-found" };
  if (/limit exceeded/i.test(comment)) return { ok: false, reason: "rate-limited" };
  return { ok: false, reason: "unavailable" };
}

async function api<T>(method: string, params: Record<string, string>): Promise<Result<T>> {
  let result: Result<T> = { ok: false, reason: "unavailable" };
  for (let attempt = 0; attempt < 3; attempt++) {
    result = await paced(async () => {
      try {
        const url = `https://codeforces.com/api/${method}?${new URLSearchParams(params)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
        return readAnswer<T>(await res.json());
      } catch {
        return { ok: false, reason: "unavailable" };
      }
    });
    if (result.ok || result.reason === "not-found") return result;
  }
  return result;
}

/**
 * Counts each accepted problem once, however often it was submitted. Rounds held for two divisions
 * at once list the same problem in two neighbouring contests; that is one problem too.
 */
export function uniqueSolved(submissions: Submission[]): Submission[] {
  const accepted = submissions
    .filter((s) => s.verdict === "OK")
    .sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds);
  const seen = new Set<string>();
  return accepted.filter(({ problem: p }) => {
    const set = p.contestId ?? p.problemsetName ?? "";
    const key = `${set}/${p.index}`;
    const twins =
      p.contestId === undefined
        ? []
        : [p.contestId - 1, p.contestId + 1].map((id) => `${id}#${p.name}`);
    const known = seen.has(key) || twins.some((t) => seen.has(t));
    seen.add(key);
    if (p.contestId !== undefined) seen.add(`${p.contestId}#${p.name}`);
    return !known;
  });
}

const problemUrl = ({ contestId, index, problemsetName }: Submission["problem"]) =>
  contestId === undefined
    ? `https://codeforces.com/problemsets/${problemsetName ?? "acmsguru"}`
    : contestId >= 100_000
      ? `https://codeforces.com/gym/${contestId}/problem/${index}`
      : `https://codeforces.com/problemset/problem/${contestId}/${index}`;

export function summarize(
  user: User,
  ratings: Result<RatingChange[]>,
  submissions: Submission[],
  complete: boolean,
  now: number,
): PlatformStats {
  const solved = uniqueSolved(submissions);
  const perDay = (rows: Submission[]) => {
    const days: Record<string, number> = {};
    for (const s of rows) {
      const day = utcDay(s.creationTimeSeconds * 1000);
      days[day] = (days[day] ?? 0) + 1;
    }
    return days;
  };
  const tags = new Map<string, number>();
  for (const s of solved) {
    for (const tag of s.problem.tags ?? []) {
      if (!tag.startsWith("*")) tags.set(tag, (tags.get(tag) ?? 0) + 1);
    }
  }
  const oldest = submissions.at(-1);
  const newestFirst = [...solved].reverse();
  const recent: Accepted[] = newestFirst.slice(0, 20).map((s) => ({
    title: `${s.problem.contestId ?? ""}${s.problem.index}. ${s.problem.name}`,
    url: problemUrl(s.problem),
    at: s.creationTimeSeconds * 1000,
  }));
  const contests: Section<Contests> = ratings.ok
    ? {
        state: "ok",
        data: {
          rating: user.rating ?? null,
          best: user.maxRating ?? null,
          ...(user.rank ? { title: user.rank } : {}),
          ...(user.maxRank ? { bestTitle: user.maxRank } : {}),
          rated: ratings.data.length,
          unrated: 0,
          history: ratings.data.map((r) => ({
            at: r.ratingUpdateTimeSeconds * 1000,
            rating: r.newRating,
            contest: r.contestName,
            rank: r.rank,
          })),
        },
      }
    : { state: "unavailable" };
  return {
    platform: "codeforces",
    username: user.handle,
    solved: { total: solved.length, complete },
    contests,
    activity: {
      state: "ok",
      data: {
        submissions: perDay(submissions),
        newlySolved: perDay(solved),
        from: complete || !oldest ? null : utcDay(oldest.creationTimeSeconds * 1000),
      },
    },
    topics: { state: "ok", data: [...tags].map(([name, n]) => ({ name, solved: n })) },
    recent: { state: "ok", data: recent },
    fetchedAt: now,
  };
}

async function fetchUser(handle: string): Promise<Result<User>> {
  const users = await api<User[]>("user.info", { handles: handle });
  if (!users.ok) return users;
  const user = users.data[0];
  return user ? { ok: true, data: user } : { ok: false, reason: "not-found" };
}

export async function previewCodeforces(handle: string): Promise<Result<ProfilePreview>> {
  const user = await fetchUser(handle);
  if (!user.ok) return user;
  const { firstName, lastName, titlePhoto, rating, rank } = user.data;
  const name = [firstName, lastName].filter(Boolean).join(" ");
  return {
    ok: true,
    data: {
      platform: "codeforces",
      username: user.data.handle,
      ...(name ? { name } : {}),
      ...(titlePhoto?.startsWith("https://") ? { avatar: titlePhoto } : {}),
      facts: rating === undefined ? ["Unrated"] : [`Rating ${rating}`, ...(rank ? [rank] : [])],
    },
  };
}

export async function fetchCodeforces(handle: string): Promise<Result<PlatformStats>> {
  const user = await fetchUser(handle);
  if (!user.ok) return user;
  // The pages are newest first; a submission made between two pages shifts them by one.
  const byId = new Map<number, Submission>();
  let complete = false;
  for (let page = 0; page < MAX_PAGES && !complete; page++) {
    const rows = await api<Submission[]>("user.status", {
      handle,
      from: String(page * PAGE + 1),
      count: String(PAGE),
    });
    if (!rows.ok) return rows; // a shorter history would look like fewer solved problems
    for (const s of rows.data) byId.set(s.id, s);
    complete = rows.data.length < PAGE;
  }
  const ratings = await api<RatingChange[]>("user.rating", { handle });
  return {
    ok: true,
    data: summarize(user.data, ratings, [...byId.values()], complete, Date.now()),
  };
}
