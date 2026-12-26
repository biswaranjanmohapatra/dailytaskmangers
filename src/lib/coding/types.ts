/** Shared shapes of the coding statistics, filled in only from what a platform really returned. */

export const PLATFORMS = ["leetcode", "codeforces"] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_LABEL: Record<Platform, string> = {
  leetcode: "LeetCode",
  codeforces: "Codeforces",
};

/**
 * One independently loaded part of a profile.
 * "hidden": the owner keeps it private. "unavailable": the platform did not answer.
 * Neither is ever shown as zero. `from` is set when an earlier answer stands in for a failed one.
 */
export type Section<T> =
  { state: "ok"; data: T; from?: number } | { state: "hidden" } | { state: "unavailable" };

export type Activity = {
  /** Submissions of any verdict per UTC day (YYYY-MM-DD); the one measure both platforms share. */
  submissions: Record<string, number>;
  /** Problems accepted for the first time that day. Codeforces only. */
  newlySolved?: Record<string, number>;
  /** First day the platform's data covers; earlier days are unknown, not empty. */
  from: string | null;
};

export type RatingPoint = {
  at: number;
  rating: number;
  contest: string;
  rank: number | null;
};

export type Contests = {
  rating: number | null;
  best: number | null;
  /** Codeforces ranks, such as "pupil". */
  title?: string;
  bestTitle?: string;
  /** Contests that produced a rating. */
  rated: number;
  /** Contests entered without a rated result. */
  unrated: number;
  history: RatingPoint[];
};

export type Topic = { name: string; solved: number };
export type Accepted = { title: string; url: string; at: number; slug?: string };

export type PlatformStats = {
  platform: Platform;
  /** Spelled the way the platform spells it. */
  username: string;
  solved: {
    total: number;
    /** False when only part of the history could be read, so `total` is a minimum. */
    complete: boolean;
    byDifficulty?: { easy: number; medium: number; hard: number };
  };
  contests: Section<Contests>;
  activity: Section<Activity>;
  topics: Section<Topic[]>;
  recent: Section<Accepted[]>;
  fetchedAt: number;
};

export type ProfilePreview = {
  platform: Platform;
  username: string;
  name?: string;
  avatar?: string;
  facts: string[];
};

export type FailReason = "invalid" | "not-found" | "rate-limited" | "unavailable" | "signed-out";
export type Result<T> = { ok: true; data: T } | { ok: false; reason: FailReason };

export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
