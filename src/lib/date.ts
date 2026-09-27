export const START_DATE = "2026-09-28";
export const END_DATE = "2027-03-28";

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

export const TOTAL_DAYS = diffDays(START_DATE, END_DATE) + 1;

/** All plan day keys, Day 1 = 28 September 2026. */
export const ALL_DAYS: string[] = Array.from({ length: TOTAL_DAYS }, (_, i) => addDays(START_DATE, i));

/** 1-based day number inside the plan, clamped to the plan window. */
export function dayNumber(key: string): number {
  return Math.min(Math.max(diffDays(START_DATE, key) + 1, 1), TOTAL_DAYS);
}

export function isWeekend(key: string): boolean {
  const d = parseKey(key).getDay();
  return d === 0 || d === 6;
}

export function weekdayName(key: string): string {
  return parseKey(key).toLocaleDateString(undefined, { weekday: "short" });
}

export function prettyDate(key: string): string {
  return parseKey(key).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Monday-started week index (1-based) inside the plan. */
export function weekNumber(key: string): number {
  return Math.floor((dayNumber(key) - 1) / 7) + 1;
}

export const TOTAL_WEEKS = Math.ceil(TOTAL_DAYS / 7);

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
  return parseKey(`${monthKey(key)}-01`).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

export const PLAN_MONTHS: string[] = Array.from(new Set(ALL_DAYS.map(monthKey)));

/** Today clamped into the plan window, so the app is usable before/after the window. */
export function todayKey(now: Date = new Date()): string {
  const k = toKey(now);
  if (k < START_DATE) return START_DATE;
  if (k > END_DATE) return END_DATE;
  return k;
}

export function isInPlan(key: string): boolean {
  return key >= START_DATE && key <= END_DATE;
}
