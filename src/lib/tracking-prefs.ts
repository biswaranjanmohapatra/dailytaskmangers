/** Saved preferences for notifications, streaks and coding profiles (part of `settings`). */
import { isHandle } from "./coding/handles";
import { PLATFORMS, type Platform } from "./coding/types";

export type NotificationPrefs = {
  /** Reminders listing today's unfinished tasks, at `dailyTimes`. */
  daily: boolean;
  dailyTimes: string[];
  /** Funny motivational messages between `startHour` and `endHour`. */
  hourly: boolean;
  startHour: number;
  /** 24 means midnight at the end of the day. */
  endHour: number;
  everyHours: number;
  /** One reminder a day, plus DSA jokes in the hourly messages, while DSA is unfinished. */
  dsa: boolean;
  dsaTime: string;
  /** DSA problems to finish per day. */
  dsaTarget: number;
  /** Rings like an alarm at `alarmTime` if any task of the day is unfinished. */
  alarm: boolean;
  alarmTime: string;
};

export type StreakPrefs = {
  /** Share of the day's tasks needed for a streak day. 0 = any activity (the original rule). */
  minPercent: number;
  /** First day judged by this rule; earlier days were counted by the original rule. */
  since?: string | undefined;
  /** Streak days earned before `since`, frozen so later edits cannot change history. */
  legacyDays?: string[] | undefined;
  /** Longest streak ever reached; never goes down. */
  best?: number | undefined;
};

export type ProfilePrefs = {
  /** Public usernames; "" means not connected. A linked name is not a proof of ownership. */
  leetcode: string;
  codeforces: string;
  takeuforward: string;
  /** The account used before the current one, offered again when reconnecting. */
  previous?: { leetcode?: string; codeforces?: string } | undefined;
};

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  daily: true,
  dailyTimes: ["09:00", "21:30"],
  hourly: true,
  startHour: 10,
  endHour: 24,
  everyHours: 1,
  dsa: true,
  dsaTime: "19:30",
  dsaTarget: 1,
  alarm: true,
  alarmTime: "22:00",
};

/** Default rule: every task of the day must be finished. */
export const DEFAULT_STREAK: StreakPrefs = { minPercent: 100 };
export const STREAK_RULES = [100, 75, 50, 0] as const;

/** Nobody starts with someone else's accounts: every user connects their own. */
export const DEFAULT_PROFILES: ProfilePrefs = { leetcode: "", codeforces: "", takeuforward: "" };

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const int = (v: unknown, d: number, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : d;
const isTime = (v: unknown): v is string =>
  typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function normalizeNotifications(raw: unknown): NotificationPrefs {
  const r = obj(raw);
  const d = DEFAULT_NOTIFICATIONS;
  const startHour = int(r["startHour"], d.startHour, 0, 23);
  const endHour = int(r["endHour"], d.endHour, 1, 24);
  const times = Array.isArray(r["dailyTimes"]) ? r["dailyTimes"].filter(isTime) : [];
  return {
    daily: bool(r["daily"], d.daily),
    dailyTimes: times.length ? [...new Set(times)].sort().slice(0, 6) : d.dailyTimes,
    hourly: bool(r["hourly"], d.hourly),
    startHour: startHour < endHour ? startHour : d.startHour,
    endHour: startHour < endHour ? endHour : d.endHour,
    everyHours: int(r["everyHours"], d.everyHours, 1, 6),
    dsa: bool(r["dsa"], d.dsa),
    dsaTime: isTime(r["dsaTime"]) ? r["dsaTime"] : d.dsaTime,
    dsaTarget: int(r["dsaTarget"], d.dsaTarget, 1, 20),
    alarm: bool(r["alarm"], d.alarm),
    alarmTime: isTime(r["alarmTime"]) ? r["alarmTime"] : d.alarmTime,
  };
}

export function normalizeStreak(raw: unknown): StreakPrefs {
  const r = obj(raw);
  return {
    minPercent: int(r["minPercent"], DEFAULT_STREAK.minPercent, 0, 100),
    ...(isDay(r["since"]) ? { since: r["since"] } : {}),
    ...(Array.isArray(r["legacyDays"]) ? { legacyDays: r["legacyDays"].filter(isDay) } : {}),
    ...(typeof r["best"] === "number" && r["best"] >= 0 ? { best: Math.floor(r["best"]) } : {}),
  };
}

export const isUsername = (v: unknown): v is string =>
  typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v);

export function normalizeProfiles(raw: unknown): ProfilePrefs {
  const r = obj(raw);
  const handle = (platform: Platform, v: unknown) => (isHandle(platform, v) ? v : "");
  const before = obj(r["previous"]);
  const previous = Object.fromEntries(
    PLATFORMS.flatMap((p) => (isHandle(p, before[p]) ? [[p, before[p]]] : [])),
  ) as NonNullable<ProfilePrefs["previous"]>;
  return {
    leetcode: handle("leetcode", r["leetcode"]),
    codeforces: handle("codeforces", r["codeforces"]),
    takeuforward: isUsername(r["takeuforward"]) ? r["takeuforward"] : "",
    ...(Object.keys(previous).length ? { previous } : {}),
  };
}

/** Links (or, with "", unlinks) one platform and remembers the name it replaces. */
export function linkProfile(prefs: ProfilePrefs, platform: Platform, name: string): ProfilePrefs {
  const old = prefs[platform];
  const replaced = old && old.toLowerCase() !== name.toLowerCase();
  return {
    ...prefs,
    [platform]: name,
    ...(replaced ? { previous: { ...prefs.previous, [platform]: old } } : {}),
  };
}

export const NAME_MAX = 40;

/** The name a user wants to be shown as: one line, no control characters, at most 40 letters. */
export function normalizeName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const line = raw
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...line].slice(0, NAME_MAX).join("").trim();
}

export const takeuforwardUrl = (user: string) => `https://takeuforward.org/profile/${user}`;
