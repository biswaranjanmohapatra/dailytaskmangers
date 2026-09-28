import { ALL_DAYS, TOTAL_DAYS, dayNumber, isWeekend, todayKey } from "./date";
import { TRACKS, type Track, type TrackItem, isDoneStatus, needsRevision } from "./tracks";
import type { AppState } from "./store";

/** Tracks that get a scheduled item on (nearly) every study day, in plan order. */
export const DAILY_TRACK_KEYS = [
  "striver-a2z",
  "striver-cp",
  "leetcode",
  "codeforces",
  "sde-notes",
  "html",
  "css",
  "javascript",
  "react",
  "sql",
  "java",
  "dbms",
  "os",
  "cn",
  "oop",
  "system-design",
  "development",
  "interview",
];

function perDay(total: number): number {
  return Math.max(1, Math.ceil(total / TOTAL_DAYS));
}

/** How many items of a track should be finished by the end of a given day. */
export function targetByDay(total: number, dayKey: string): number {
  return Math.min(total, Math.round((total * dayNumber(dayKey)) / TOTAL_DAYS));
}

/** Deterministic base slice — used for history and for the printed 6-month plan. */
export function baseSlice(track: Track, dayKey: string): TrackItem[] {
  const n = track.items.length;
  if (n === 0) return [];
  const d = dayNumber(dayKey);
  const from = Math.round((n * (d - 1)) / TOTAL_DAYS);
  const to = Math.round((n * d) / TOTAL_DAYS);
  return track.items.slice(from, to);
}

export type PlanEntry = {
  track: Track;
  items: TrackItem[];
  /** True when the day's base work was already finished and newer work was pulled in. */
  adjusted: boolean;
};

/**
 * Today's (or a future day's) assignment: the first still-pending items of each
 * track, sized by the day's target plus any backlog, capped so a missed day can
 * never overload the next one.
 */
export function adaptivePlan(track: Track, dayKey: string, state: AppState): PlanEntry {
  const records = state.items[track.key] ?? {};
  const pending = track.items.filter((i) => !isDoneStatus(records[i.id]?.status));
  const done = track.items.length - pending.length;
  const step = perDay(track.items.length);
  const behind = targetByDay(track.items.length, dayKey) - done;
  const count = Math.min(Math.max(step, behind), step * 2);
  const items = pending.slice(0, Math.max(0, count));
  const base = baseSlice(track, dayKey);
  const adjusted = items.length > 0 && base.length > 0 && items[0]!.id !== base[0]!.id;
  return { track, items, adjusted };
}

/** Strict 3-day rotation: Day 1 Quant, Day 2 Logical, Day 3 Verbal, repeat. */
export const APTITUDE_ROTATION = ["quant", "logical", "verbal"] as const;

export function aptitudeTrackFor(dayKey: string): string {
  return APTITUDE_ROTATION[(dayNumber(dayKey) - 1) % 3]!;
}

/** One topic of the day's aptitude category; after all are done, cycles for revision. */
export function aptitudePlan(dayKey: string, state: AppState, historic: boolean): PlanEntry {
  const track = TRACKS.find((t) => t.key === aptitudeTrackFor(dayKey))!;
  const n = track.items.length;
  const occurrence = Math.floor((dayNumber(dayKey) - 1) / 3); // 0-based slot for this category
  const records = state.items[track.key] ?? {};
  if (historic) return { track, items: [track.items[occurrence % n]!], adjusted: false };
  const pending = track.items.find((i) => !isDoneStatus(records[i.id]?.status));
  const item = pending ?? track.items[occurrence % n]!;
  return { track, items: [item], adjusted: !pending || item.id !== track.items[occurrence % n]?.id };
}

export function planForDay(dayKey: string, state: AppState): PlanEntry[] {
  const today = todayKey();
  const historic = dayKey < today;
  return [...DAILY_TRACK_KEYS.map((key) => {
    const track = TRACKS.find((t) => t.key === key)!;
    if (historic) return { track, items: baseSlice(track, dayKey), adjusted: false };
    return adaptivePlan(track, dayKey, state);
  }), aptitudePlan(dayKey, state, historic)].filter((entry) => entry.items.length > 0);
}

/** Items explicitly flagged for revision across every track. */
export function revisionQueue(state: AppState): { track: Track; item: TrackItem }[] {
  const out: { track: Track; item: TrackItem }[] = [];
  for (const track of TRACKS) {
    const records = state.items[track.key] ?? {};
    for (const item of track.items) {
      if (needsRevision(records[item.id]?.status)) out.push({ track, item });
    }
  }
  return out;
}

/* ---------------------------------- hours --------------------------------- */

export type HourSlot = { key: string; label: string; weekday: number; weekend: number };

export const DEFAULT_SLOTS: HourSlot[] = [
  { key: "dsa", label: "DSA", weekday: 90, weekend: 120 },
  { key: "lang", label: "Java / JavaScript", weekday: 45, weekend: 60 },
  { key: "cs", label: "CS Fundamentals", weekday: 60, weekend: 90 },
  { key: "dev", label: "Development / Project", weekday: 60, weekend: 120 },
  { key: "leetcode", label: "LeetCode / Revision", weekday: 45, weekend: 60 },
  { key: "interview", label: "Revision / Interview", weekday: 0, weekend: 30 },
];

export function slotMinutes(slot: HourSlot, dayKey: string): number {
  return isWeekend(dayKey) ? slot.weekend : slot.weekday;
}

export function dayTargetMinutes(slots: HourSlot[], dayKey: string): number {
  return slots.reduce((sum, s) => sum + slotMinutes(s, dayKey), 0);
}

export function weekTargetMinutes(slots: HourSlot[], days: string[]): number {
  return days.reduce((sum, d) => sum + dayTargetMinutes(slots, d), 0);
}

export function fmtHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export const PLAN_DAYS = ALL_DAYS;
