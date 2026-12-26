/**
 * Public LeetCode statistics. Runs on our server, because LeetCode refuses other websites.
 *
 * LeetCode answers the whole profile with null when one requested field is private, so the parts
 * that an account can hide (activity, recent submissions) are asked for separately.
 */
import type {
  Accepted,
  Activity,
  Contests,
  PlatformStats,
  ProfilePreview,
  Result,
  Section,
  Topic,
} from "./types";
import { utcDay } from "./types";

type Answer = { data?: Record<string, unknown> | null; errors?: { message?: string }[] };
type Obj = Record<string, unknown>;

const obj = (v: unknown): Obj | null =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : null;
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!obj(x)) : []);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

const PROFILE = `query q($u: String!) { matchedUser(username: $u) {
  username profile { realName userAvatar ranking }
  submitStatsGlobal { acSubmissionNum { difficulty count } }
  tagProblemCounts {
    advanced { tagName problemsSolved }
    intermediate { tagName problemsSolved }
    fundamental { tagName problemsSolved }
  }
} }`;
const CONTESTS = `query q($u: String!) {
  userContestRanking(username: $u) { attendedContestsCount rating }
  userContestRankingHistory(username: $u) { attended rating ranking contest { title startTime } }
}`;
const RECENT = `query q($u: String!) {
  recentAcSubmissionList(username: $u, limit: 20) { title titleSlug timestamp }
}`;
const YEARS = `query q($u: String!) { matchedUser(username: $u) { userCalendar { activeYears } } }`;

async function ask(query: string, u: string): Promise<Answer | null> {
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "content-type": "application/json", referer: "https://leetcode.com/" },
      body: JSON.stringify({ query, variables: { u } }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? ((await res.json()) as Answer) : null;
  } catch {
    return null;
  }
}

const said = (a: Answer | null, pattern: RegExp) =>
  !!a?.errors?.some((e) => pattern.test(e.message ?? ""));

type Core = {
  username: string;
  name: string;
  avatar: string;
  ranking: number | null;
  solved: PlatformStats["solved"];
  topics: Section<Topic[]>;
};

/** Accepts only a complete, well-formed answer: a partial one is "unavailable", never zeros. */
export function parseProfile(answer: Answer | null): Result<Core> {
  const user = obj(answer?.data?.["matchedUser"]);
  if (!user) {
    const missing =
      said(answer, /does not exist/i) || (answer?.data?.["matchedUser"] === null && !answer.errors);
    return { ok: false, reason: missing ? "not-found" : "unavailable" };
  }
  const counts = list(obj(user["submitStatsGlobal"])?.["acSubmissionNum"]);
  const count = (d: string) => num(counts.find((c) => c["difficulty"] === d)?.["count"]);
  const [total, easy, medium, hard] = [count("All"), count("Easy"), count("Medium"), count("Hard")];
  if (total === null || easy === null || medium === null || hard === null) {
    return { ok: false, reason: "unavailable" };
  }
  const tags = obj(user["tagProblemCounts"]);
  const topics = tags
    ? ["fundamental", "intermediate", "advanced"].flatMap((level) =>
        list(tags[level]).flatMap((t) => {
          const solved = num(t["problemsSolved"]);
          return typeof t["tagName"] === "string" && solved ? [{ name: t["tagName"], solved }] : [];
        }),
      )
    : null;
  const profile = obj(user["profile"]);
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    ok: true,
    data: {
      username: text(user["username"]),
      name: text(profile?.["realName"]),
      avatar: text(profile?.["userAvatar"]),
      ranking: num(profile?.["ranking"]),
      solved: { total, complete: true, byDifficulty: { easy, medium, hard } },
      topics: topics ? { state: "ok", data: topics } : { state: "unavailable" },
    },
  };
}

export function parseContests(answer: Answer | null): Section<Contests> {
  const data = answer?.data;
  if (!data || !Array.isArray(data["userContestRankingHistory"])) return { state: "unavailable" };
  const attended = list(data["userContestRankingHistory"]).filter((c) => c["attended"] === true);
  // LeetCode lists contests without a result as "attended" with rank 0 and the starting rating.
  const history = attended.flatMap((c) => {
    const contest = obj(c["contest"]);
    const [rating, rank, start] = [
      num(c["rating"]),
      num(c["ranking"]),
      num(contest?.["startTime"]),
    ];
    return rating !== null && rank && start
      ? [{ at: start * 1000, rating: Math.round(rating), contest: String(contest!["title"]), rank }]
      : [];
  });
  const rating = num(obj(data["userContestRanking"])?.["rating"]);
  return {
    state: "ok",
    data: {
      rating: rating === null ? null : Math.round(rating),
      best: history.length ? Math.max(...history.map((h) => h.rating)) : null,
      rated: history.length,
      unrated: attended.length - history.length,
      history,
    },
  };
}

export function parseRecent(answer: Answer | null): Section<Accepted[]> {
  const raw = answer?.data?.["recentAcSubmissionList"];
  if (!Array.isArray(raw)) return { state: "unavailable" };
  const data = list(raw).flatMap((s) => {
    const at = Number(s["timestamp"]) * 1000;
    const slug = s["titleSlug"];
    return typeof s["title"] === "string" && typeof slug === "string" && at > 0
      ? [{ title: s["title"], slug, url: `https://leetcode.com/problems/${slug}/`, at }]
      : [];
  });
  return { state: "ok", data };
}

export function parseCalendars(answer: Answer | null, years: number[]): Section<Activity> {
  const user = obj(answer?.data?.["matchedUser"]);
  if (!user) return { state: said(answer, /no permission|private/i) ? "hidden" : "unavailable" };
  const submissions: Record<string, number> = {};
  for (const year of years) {
    const text = obj(user[`y${year}`])?.["submissionCalendar"];
    if (typeof text !== "string") return { state: "unavailable" };
    let days: unknown;
    try {
      days = JSON.parse(text);
    } catch {
      return { state: "unavailable" };
    }
    for (const [second, count] of Object.entries(obj(days) ?? {})) {
      const n = num(count);
      if (n && Number(second) > 0) submissions[utcDay(Number(second) * 1000)] = n;
    }
  }
  return {
    state: "ok",
    data: { submissions, from: years.length ? `${Math.min(...years)}-01-01` : null },
  };
}

async function fetchActivity(u: string): Promise<Section<Activity>> {
  const first = await ask(YEARS, u);
  const calendar = obj(obj(first?.data?.["matchedUser"])?.["userCalendar"]);
  if (!calendar || !Array.isArray(calendar["activeYears"])) return parseCalendars(first, [NaN]);
  const years = calendar["activeYears"]
    .filter((y): y is number => Number.isInteger(y) && y > 2000 && y < 2200)
    .slice(-15);
  if (!years.length) return { state: "ok", data: { submissions: {}, from: null } };
  const parts = years.map((y) => `y${y}: userCalendar(year: ${y}) { submissionCalendar }`);
  const query = `query q($u: String!) { matchedUser(username: $u) { ${parts.join(" ")} } }`;
  return parseCalendars(await ask(query, u), years);
}

export async function previewLeetCode(u: string): Promise<Result<ProfilePreview>> {
  const core = parseProfile(await ask(PROFILE, u));
  if (!core.ok) return core;
  const { username, name, avatar, solved, ranking } = core.data;
  return {
    ok: true,
    data: {
      platform: "leetcode",
      username,
      ...(name ? { name } : {}),
      ...(avatar.startsWith("https://") ? { avatar } : {}),
      facts: [
        `${solved.total} solved`,
        ...(ranking ? [`Rank ${ranking.toLocaleString("en-US")}`] : []),
      ],
    },
  };
}

export async function fetchLeetCode(u: string): Promise<Result<PlatformStats>> {
  const [profile, contests, recent, activity] = await Promise.all([
    ask(PROFILE, u),
    ask(CONTESTS, u),
    ask(RECENT, u),
    fetchActivity(u),
  ]);
  const core = parseProfile(profile);
  if (!core.ok) return core;
  const accepted = parseRecent(recent);
  return {
    ok: true,
    data: {
      platform: "leetcode",
      username: core.data.username || u,
      solved: core.data.solved,
      topics: core.data.topics,
      contests: parseContests(contests),
      activity,
      // An account that hides its activity gets an empty list here, not a refusal.
      recent:
        activity.state === "hidden" && accepted.state === "ok" && !accepted.data.length
          ? { state: "hidden" }
          : accepted,
      fetchedAt: Date.now(),
    },
  };
}
