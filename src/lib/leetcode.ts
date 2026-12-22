/** Reads the public part of a LeetCode profile. Runs on our server (LeetCode blocks other sites). */
import { isUsername } from "./tracking-prefs";

export type LeetCodeProfile = {
  username: string;
  solved: { all: number; easy: number; medium: number; hard: number };
  /** Latest accepted submissions LeetCode shows publicly, newest first. `at` is epoch ms. */
  recent: { title: string; slug: string; at: number }[];
  fetchedAt: number;
};

export type LeetCodeResult =
  | { ok: true; profile: LeetCodeProfile }
  | { ok: false; reason: "invalid" | "not-found" | "unavailable" };

const QUERY = `query publicProgress($username: String!) {
  matchedUser(username: $username) {
    submitStatsGlobal { acSubmissionNum { difficulty count } }
  }
  recentAcSubmissionList(username: $username, limit: 20) { title titleSlug timestamp }
}`;

/** Accepts only a complete, well-formed answer: a partial one is "unavailable", never zeros. */
export function parseLeetCode(username: string, body: unknown, now: number): LeetCodeResult {
  const data = (body as { data?: Record<string, unknown> } | null)?.data;
  if (!data) return { ok: false, reason: "unavailable" };
  if (data["matchedUser"] === null) return { ok: false, reason: "not-found" };
  const stats = (
    data["matchedUser"] as {
      submitStatsGlobal?: { acSubmissionNum?: { difficulty: string; count: number }[] };
    }
  )?.submitStatsGlobal?.acSubmissionNum;
  const count = (d: string) =>
    Array.isArray(stats) ? stats.find((s) => s.difficulty === d)?.count : undefined;
  const [all, easy, medium, hard] = [count("All"), count("Easy"), count("Medium"), count("Hard")];
  if (
    typeof all !== "number" ||
    typeof easy !== "number" ||
    typeof medium !== "number" ||
    typeof hard !== "number"
  ) {
    return { ok: false, reason: "unavailable" };
  }
  const list = Array.isArray(data["recentAcSubmissionList"]) ? data["recentAcSubmissionList"] : [];
  const recent = (list as { title?: unknown; titleSlug?: unknown; timestamp?: unknown }[]).flatMap(
    (s) => {
      const at = Number(s.timestamp) * 1000;
      return typeof s.title === "string" && typeof s.titleSlug === "string" && at > 0
        ? [{ title: s.title, slug: s.titleSlug, at }]
        : [];
    },
  );
  return {
    ok: true,
    profile: { username, solved: { all, easy, medium, hard }, recent, fetchedAt: now },
  };
}

export async function fetchLeetCode(username: string): Promise<LeetCodeResult> {
  if (!isUsername(username)) return { ok: false, reason: "invalid" };
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "content-type": "application/json", referer: "https://leetcode.com/" },
      body: JSON.stringify({ query: QUERY, variables: { username } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, reason: "unavailable" };
    return parseLeetCode(username, await res.json(), Date.now());
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
