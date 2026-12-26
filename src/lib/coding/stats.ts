/** Pure calculations on the platforms' answers. Days are UTC, as LeetCode reports them. */
import type { Activity, Platform, PlatformStats, Section } from "./types";
import { PLATFORMS, utcDay } from "./types";

export type AllStats = Partial<Record<Platform, PlatformStats>>;

/** Keeps the parts an earlier answer had when the platform failed to send them this time. */
export function keepLastGood(prev: PlatformStats | undefined, next: PlatformStats): PlatformStats {
  if (!prev || prev.platform !== next.platform) return next;
  if (prev.username.toLowerCase() !== next.username.toLowerCase()) return next;
  const keep = <T>(old: Section<T>, now: Section<T>): Section<T> =>
    now.state === "unavailable" && old.state === "ok"
      ? { ...old, from: old.from ?? prev.fetchedAt }
      : now;
  return {
    ...next,
    contests: keep(prev.contests, next.contests),
    activity: keep(prev.activity, next.activity),
    topics: keep(prev.topics, next.topics),
    recent: keep(prev.recent, next.recent),
  };
}

const DAY = 86_400_000;
export const shiftDay = (day: string, by: number) => utcDay(Date.parse(day) + by * DAY);

export type DayCell = {
  day: string;
  /** null: no platform's data covers this day. */
  count: number | null;
  by: Partial<Record<Platform, number>>;
  newlySolved: number;
};

export type ActivityView = {
  cells: DayCell[];
  /** Platforms whose activity is in the numbers, and those connected but missing from them. */
  used: Platform[];
  missing: { platform: Platform; why: "hidden" | "unavailable" }[];
  activeDays: number;
  submissions: number;
  bestStreak: number;
};

function sources(stats: AllStats, only?: Platform) {
  const used: { platform: Platform; data: Activity }[] = [];
  const missing: ActivityView["missing"] = [];
  for (const platform of PLATFORMS) {
    const s = stats[platform];
    if (!s || (only && only !== platform)) continue;
    if (s.activity.state === "ok") used.push({ platform, data: s.activity.data });
    else missing.push({ platform, why: s.activity.state });
  }
  return { used, missing };
}

export function longestStreak(days: Iterable<string>): number {
  let best = 0;
  let run = 0;
  let previous = "";
  for (const day of [...days].sort()) {
    run = previous && shiftDay(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

/** Every day from `from` to `today`, for the chosen platforms. */
export function activityView(
  stats: AllStats,
  from: string,
  today: string,
  only?: Platform,
): ActivityView {
  const { used, missing } = sources(stats, only);
  const cells: DayCell[] = [];
  for (let day = from; day <= today; day = shiftDay(day, 1)) {
    const by: DayCell["by"] = {};
    let count: number | null = null;
    let newlySolved = 0;
    for (const { platform, data } of used) {
      if (data.from && day < data.from) continue;
      const n = data.submissions[day] ?? 0;
      if (n) by[platform] = n;
      count = (count ?? 0) + n;
      newlySolved += data.newlySolved?.[day] ?? 0;
    }
    cells.push({ day, count, by, newlySolved });
  }
  const active = cells.filter((c) => c.count);
  return {
    cells,
    used: used.map((u) => u.platform),
    missing,
    activeDays: active.length,
    submissions: active.reduce((n, c) => n + c.count!, 0),
    bestStreak: longestStreak(active.map((c) => c.day)),
  };
}

export type StreakView = {
  /** null: no connected platform shows its activity. */
  current: number | null;
  best: number | null;
  activeDays: number | null;
  used: Platform[];
};

/** Coding streak over the whole known history. Today does not break it until it is over. */
export function codingStreak(stats: AllStats, today: string): StreakView {
  const { used } = sources(stats);
  if (!used.length) return { current: null, best: null, activeDays: null, used: [] };
  const days = new Set(used.flatMap((u) => Object.keys(u.data.submissions)));
  let current = 0;
  for (let d = days.has(today) ? today : shiftDay(today, -1); days.has(d); d = shiftDay(d, -1)) {
    current++;
  }
  return {
    current,
    best: longestStreak(days),
    activeDays: days.size,
    used: used.map((u) => u.platform),
  };
}

/** Sum over the platforms that answered. A problem solved on both counts on both. */
export function combinedSolved(stats: AllStats): number {
  return PLATFORMS.reduce((n, p) => n + (stats[p]?.solved.total ?? 0), 0);
}

/** Tags the two platforms name differently but mean the same. Others keep their own name. */
const SAME: Record<string, string> = {
  array: "Arrays",
  string: "Strings",
  strings: "Strings",
  "linked list": "Linked Lists",
  sorting: "Sorting",
  sortings: "Sorting",
  "binary search": "Binary Search",
  "binary tree": "Binary Trees",
  tree: "Trees",
  trees: "Trees",
  "graph theory": "Graphs",
  graph: "Graphs",
  graphs: "Graphs",
  "dynamic programming": "Dynamic Programming",
  dp: "Dynamic Programming",
  greedy: "Greedy",
  math: "Mathematics",
  "two pointers": "Two Pointers",
  "bit manipulation": "Bit Manipulation",
  bitmasks: "Bitmasks",
  "divide and conquer": "Divide and Conquer",
  "number theory": "Number Theory",
  geometry: "Geometry",
  "union-find": "Union-Find",
  "union find": "Union-Find",
  dsu: "Union-Find",
  "shortest path": "Shortest Paths",
  "shortest paths": "Shortest Paths",
  combinatorics: "Combinatorics",
  "game theory": "Game Theory",
  games: "Game Theory",
  "brute force": "Brute Force",
  "dfs and similar": "DFS and similar",
  fft: "FFT",
  "2-sat": "2-SAT",
};
const titled = (name: string) =>
  SAME[name.toLowerCase()] ?? name.charAt(0).toUpperCase() + name.slice(1);

export type TopicRow = { name: string; total: number; by: Partial<Record<Platform, number>> };

export function topicRows(stats: AllStats, only?: Platform): TopicRow[] {
  const rows = new Map<string, TopicRow>();
  for (const platform of PLATFORMS) {
    const topics = stats[platform]?.topics;
    if (topics?.state !== "ok" || (only && only !== platform)) continue;
    for (const t of topics.data) {
      const name = titled(t.name);
      const row = rows.get(name) ?? { name, total: 0, by: {} };
      row.total += t.solved;
      row.by[platform] = (row.by[platform] ?? 0) + t.solved;
      rows.set(name, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

/** 0 for no submissions, then four fixed steps, so a colour means the same in every view. */
export const HEAT_STEPS = [1, 3, 6, 10] as const;
export const heatLevel = (count: number) => HEAT_STEPS.filter((s) => count >= s).length;
