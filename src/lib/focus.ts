/**
 * The focus timer. It is a start time and a length, so it goes on counting while the page is closed
 * or asleep. It lives on this device; only the finished minutes are saved with the day.
 */
export const FOCUS_KEY = "sde-focus-timer";
/** The slot of `DayLog.minutes` that focused time is added to. */
export const FOCUS_SLOT = "focus";
export const FOCUS_LENGTHS = [25, 45, 60] as const;

export type Focus = {
  /** The account that started it: nobody else on this device gets its minutes. */
  owner: string;
  /** The study day it was started on. */
  day: string;
  taskId: string;
  title: string;
  /** Full length in ms. */
  total: number;
  /** When it ends (ms since 1970) while it runs, null while it is paused. */
  end: number | null;
  /** What was left (ms) when it was last paused or started. */
  left: number;
};

export const startFocus = (
  info: Pick<Focus, "owner" | "day" | "taskId" | "title">,
  minutes: number,
  now: number,
): Focus => ({
  ...info,
  total: minutes * 60_000,
  left: minutes * 60_000,
  end: now + minutes * 60_000,
});

/** Never more than its length, even if the device's clock was set back. */
export const focusLeft = (f: Focus, now: number) =>
  Math.min(f.total, Math.max(0, f.end === null ? f.left : f.end - now));

export const pauseFocus = (f: Focus, now: number): Focus => ({
  ...f,
  left: focusLeft(f, now),
  end: null,
});

export const resumeFocus = (f: Focus, now: number): Focus =>
  f.end === null ? { ...f, end: now + f.left } : f;

/** Whole minutes worked so far. */
export const focusMinutes = (f: Focus, now: number) =>
  Math.floor((f.total - focusLeft(f, now)) / 60_000);

/** 25:00, 1:00:00. A started second counts as left, so it reaches 0:00 only at the end. */
export function focusClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)];
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** Reads what was stored; anything damaged counts as no timer. */
export function parseFocus(text: string | null): Focus | null {
  try {
    const f = JSON.parse(text ?? "null") as Focus | null;
    const ok =
      f &&
      [f.owner, f.day, f.taskId, f.title].every((v) => typeof v === "string") &&
      Number.isFinite(f.total) &&
      f.total > 0 &&
      f.total <= 4 * 3_600_000 &&
      Number.isFinite(f.left) &&
      (f.end === null || Number.isFinite(f.end));
    return ok ? f : null;
  } catch {
    return null;
  }
}
