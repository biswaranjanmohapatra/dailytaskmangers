/**
 * Plan calendar.
 *
 * The plan window is NOT hard-coded for new users: it is configured at runtime from the
 * persisted plan (see `configurePlan`). The LEGACY_* constants only describe the fixed
 * window that every pre-onboarding version of this app used, so existing users keep their
 * original start date when their saved data is migrated.
 */
import { istDateKey } from "./clock";

export const LEGACY_START_DATE = "2026-09-28";
export const LEGACY_END_DATE = "2027-03-28";

/** Length of the roadmap generated for new users: Day 1 .. Day 180 inclusive. */
export const PLAN_LENGTH_DAYS = 180;

export const DAY_MS = 86400000;

/** Parse a YYYY-MM-DD key into a local Date at midnight. */
export function parseKey(key: string): Date {
  const parts = key.split("-").map(Number);
  return new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1);
}

export function toKey(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(key: string, days: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return toKey(d);
}

export function diffDays(from: string, to: string): number {
  const a = parseKey(from).getTime();
  const b = parseKey(to).getTime();
  return Math.round((b - a) / DAY_MS);
}

/** True for a real calendar date written as YYYY-MM-DD (rejects 2026-02-31 and the like). */
export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toKey(parseKey(value)) === value;
}

/** Today's calendar date in Asia/Kolkata (see clock.ts), as YYYY-MM-DD. */
export function localDateKey(now?: Date): string {
  return now ? toKey(now) : istDateKey();
}

/** Last day of a plan that starts on `startDate` and runs for `totalDays` days inclusive. */
export function planEndFor(startDate: string, totalDays: number = PLAN_LENGTH_DAYS): string {
  return addDays(startDate, totalDays - 1);
}

// ─── Live plan window ─────────────────────────────────────────────────────────
// These are `let` exports (ES live bindings). Every consumer reads them at render time, and
// the app only renders plan screens after the store has configured the window.

function buildWindow(start: string, end: string) {
  const total = diffDays(start, end) + 1;
  const days = Array.from({ length: total }, (_, i) => addDays(start, i));
  return {
    total,
    days,
    weeks: Math.ceil(total / 7),
    months: Array.from(new Set(days.map((d) => d.slice(0, 7)))),
  };
}

const initial = buildWindow(LEGACY_START_DATE, LEGACY_END_DATE);

export let START_DATE: string = LEGACY_START_DATE;
export let END_DATE: string = LEGACY_END_DATE;
export let TOTAL_DAYS: number = initial.total;
/** All plan day keys: Day 1 is START_DATE. */
export let ALL_DAYS: string[] = initial.days;
export let TOTAL_WEEKS: number = initial.weeks;
export let PLAN_MONTHS: string[] = initial.months;

let planConfigured = false;

/**
 * Point the calendar at a user's plan window. Idempotent and cheap when nothing changed.
 * Returns false (and leaves the window untouched) when the dates are invalid.
 */
export function configurePlan(start: string, end: string): boolean {
  if (!isValidDateKey(start) || !isValidDateKey(end) || end < start) return false;
  if (planConfigured && start === START_DATE && end === END_DATE) return true;
  const w = buildWindow(start, end);
  START_DATE = start;
  END_DATE = end;
  TOTAL_DAYS = w.total;
  ALL_DAYS = w.days;
  TOTAL_WEEKS = w.weeks;
  PLAN_MONTHS = w.months;
  planConfigured = true;
  return true;
}

export function isPlanConfigured(): boolean {
  return planConfigured;
}

/** Test helper: forget the configured window. Not used by the app. */
export function resetPlanWindowForTests(): void {
  planConfigured = false;
  START_DATE = LEGACY_START_DATE;
  END_DATE = LEGACY_END_DATE;
  const w = buildWindow(LEGACY_START_DATE, LEGACY_END_DATE);
  TOTAL_DAYS = w.total;
  ALL_DAYS = w.days;
  TOTAL_WEEKS = w.weeks;
  PLAN_MONTHS = w.months;
}

/** 1-based day number inside the plan, clamped to the plan window. */
export function dayNumber(key: string): number {
  return Math.min(Math.max(diffDays(START_DATE, key) + 1, 1), TOTAL_DAYS);
}

export function isWeekend(key: string): boolean {
  const d = parseKey(key).getDay();
  return d === 0 || d === 6;
}

export function weekdayName(key: string): string {
  return parseKey(key).toLocaleDateString("en-GB", { weekday: "short" });
}

export function prettyDate(key: string): string {
  return parseKey(key).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Monday-started week index (1-based) inside the plan. */
export function weekNumber(key: string): number {
  return Math.floor((dayNumber(key) - 1) / 7) + 1;
}

export function weekDays(key: string): string[] {
  const start = (weekNumber(key) - 1) * 7;
  return ALL_DAYS.slice(start, start + 7);
}

export function monthKey(key: string): string {
  return key.slice(0, 7);
}

export function monthDays(key: string): string[] {
  const mk = monthKey(key);
  return ALL_DAYS.filter((d) => monthKey(d) === mk);
}

export function monthLabel(key: string): string {
  return parseKey(`${monthKey(key)}-01`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
}

/** Today clamped into the plan window, so the app is usable before/after the window. */
export function todayKey(now?: Date): string {
  const k = localDateKey(now);
  if (k < START_DATE) return START_DATE;
  if (k > END_DATE) return END_DATE;
  return k;
}

export function isInPlan(key: string): boolean {
  return key >= START_DATE && key <= END_DATE;
}
