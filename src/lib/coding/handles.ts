import type { Platform } from "./types";

const HANDLE: Record<Platform, RegExp> = {
  leetcode: /^[A-Za-z0-9_-]{1,40}$/,
  codeforces: /^[A-Za-z0-9_.-]{3,24}$/,
};
const HOSTS: Record<Platform, RegExp> = {
  leetcode: /^(www\.)?leetcode\.com$/,
  codeforces: /^(www\.|m[1-3]\.|mirror\.)?codeforces\.com$/,
};
const PATHS: Record<Platform, RegExp> = {
  leetcode: /^\/(?:u\/)?([^/]+)\/?$/,
  codeforces: /^\/profile\/([^/]+)\/?$/,
};
/** One-segment LeetCode pages that are not profiles. */
const NOT_PROFILES = new Set(["problemset", "contest", "discuss", "explore", "u", "problems"]);

export const isHandle = (platform: Platform, v: unknown): v is string =>
  typeof v === "string" && HANDLE[platform].test(v);

export const isPlatform = (v: unknown): v is Platform => v === "leetcode" || v === "codeforces";

/**
 * Reads a username out of what the user typed: the name itself or a public profile address.
 * Only the name is ever used afterwards, so no address a user enters is fetched.
 */
export function parseHandle(platform: Platform, input: string): string | null {
  const text = input.trim().replace(/^@/, "");
  if (isHandle(platform, text) && !/\.com$/i.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!HOSTS[platform].test(url.hostname.toLowerCase())) return null;
  const name = PATHS[platform].exec(url.pathname)?.[1];
  return isHandle(platform, name) && !NOT_PROFILES.has(name) ? name : null;
}

export const profileUrl = (platform: Platform, name: string) =>
  platform === "leetcode"
    ? `https://leetcode.com/u/${name}/`
    : `https://codeforces.com/profile/${name}`;
