import { ALL_DAYS, TOTAL_DAYS, dayNumber, isWeekend, todayKey } from "./date";
import { TRACKS, type Track, type TrackItem, isDoneStatus, needsRevision } from "./tracks";
import type { AppState } from "./store";

/** Tracks that get a scheduled item on study days, in plan order (LeetCode removed). */
export const DAILY_TRACK_KEYS = [
  "striver-a2z",
  "striver-cp",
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

/** Deterministic base slice — the exact scheduled items for a specific day. */
export function baseSlice(track: Track, dayKey: string): TrackItem[] {
  const n = track.items.length;
  if (n === 0) return [];
  const d = dayNumber(dayKey);
  const from = Math.round((n * (d - 1)) / TOTAL_DAYS);
  const to = Math.round((n * d) / TOTAL_DAYS);
  const slice = track.items.slice(from, to);
  // Ensure at least 1 item is scheduled if track has items
  if (slice.length === 0 && n > 0) {
    const idx = (d - 1) % n;
    return [track.items[idx]!];
  }
  return slice;
}

export type PlanEntry = {
  track: Track;
  items: TrackItem[];
  adjusted: boolean;
};

/** Strict 3-day rotation: Day 1 Quant, Day 2 Logical, Day 3 Verbal, repeat. */
export const APTITUDE_ROTATION = ["quant", "logical", "verbal"] as const;

export function aptitudeTrackFor(dayKey: string): string {
  return APTITUDE_ROTATION[(dayNumber(dayKey) - 1) % 3]!;
}

/** Exact topic scheduled for today's aptitude category based on the 3-day rotation. */
export function aptitudePlan(dayKey: string, state?: AppState): PlanEntry {
  const track = TRACKS.find((t) => t.key === aptitudeTrackFor(dayKey))!;
  const n = track.items.length;
  const occurrence = Math.floor((dayNumber(dayKey) - 1) / 3); // 0-based slot for this category
  const item = track.items[occurrence % n]!;
  return { track, items: [item], adjusted: false };
}

/**
 * Returns the exact scheduled plan for the given day.
 * Completed items are NEVER removed from today's plan, and extra/backlog items are not added.
 */
export function planForDay(dayKey: string, state?: AppState): PlanEntry[] {
  const entries: PlanEntry[] = [];

  for (const key of DAILY_TRACK_KEYS) {
    const track = TRACKS.find((t) => t.key === key);
    if (!track) continue;
    const items = baseSlice(track, dayKey);
    if (items.length > 0) {
      entries.push({ track, items, adjusted: false });
    }
  }

  // Add the 3-day Aptitude rotation topic for this day
  const aptEntry = aptitudePlan(dayKey, state);
  if (aptEntry.items.length > 0) {
    entries.push(aptEntry);
  }

  return entries;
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
  { key: "dsa", label: "DSA (Striver A2Z)", weekday: 90, weekend: 120 },
  { key: "lang", label: "JavaScript / React", weekday: 45, weekend: 60 },
  { key: "cs", label: "CS Fundamentals", weekday: 60, weekend: 90 },
  { key: "dev", label: "Development / BigBinary", weekday: 60, weekend: 120 },
  { key: "aptitude", label: "Aptitude (3-Day Rotation)", weekday: 45, weekend: 60 },
  { key: "interview", label: "Revision / Interview", weekday: 0, weekend: 30 },
];

export function slotMinutes(slot: HourSlot, dayKey: string): number {
  return isWeekend(dayKey) ? slot.weekend : slot.weekday;
}

export function dayTargetMinutes(slots: HourSlot[], dayKey: string): number {
  return slots.reduce((sum, s) => sum + slotMinutes(s, dayKey), 0);
}
