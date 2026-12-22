/**
 * Daily streak.
 *
 * A streak day needs `minPercent` of the day's tasks (default 100%). The result is stored once per
 * date in that day's log (`days[date].streak`), which is already one database row per user and
 * date, so a day cannot count twice and every device sees the same history. Only the current
 * Asia/Kolkata day is ever written: past days are frozen and future days are ignored.
 *
 * Before this rule existed, any activity made a day count. Those days are frozen in
 * `settings.streak.legacyDays` when the rule first runs, so existing streaks are kept.
 */
import { istDateKey } from "./clock";
import { dailyTasks, dayProgress } from "./daily-status";
import { addDays } from "./date";
import { completionsByDay, loggedMinutes } from "./stats";
import type { AppState } from "./store";
import { normalizeStreak, type StreakPrefs } from "./tracking-prefs";

export type StreakDay = {
  done: number;
  total: number;
  qualified: boolean;
};

export function qualifies(
  progress: { done: number; total: number },
  minPercent: number,
  anyActivity: boolean,
): boolean {
  if (minPercent === 0 || progress.total === 0) return anyActivity;
  return progress.done * 100 >= minPercent * progress.total;
}

function activeDays(state: AppState): Set<string> {
  const active = new Set(Object.keys(completionsByDay(state)));
  for (const day of Object.keys(state.days)) if (loggedMinutes(state, day) > 0) active.add(day);
  return active;
}

function evaluate(state: AppState, day: string, minPercent: number, active: boolean): StreakDay {
  const { done, total } = dayProgress(dailyTasks(state, day));
  return { done, total, qualified: qualifies({ done, total }, minPercent, active) };
}

/** Every day that counts towards a streak, up to and including `today`. */
export function streakDays(state: AppState, today = istDateKey()): Set<string> {
  const prefs = normalizeStreak(state.settings.streak);
  const active = activeDays(state);
  const since = prefs.since ?? today;
  const legacy = prefs.legacyDays ?? [...active];
  const out = new Set(legacy.filter((d) => d < since && d < today));
  for (const [day, log] of Object.entries(state.days)) {
    if (day >= since && day < today && log.streak?.qualified) out.add(day);
  }
  if (evaluate(state, today, prefs.minPercent, active.has(today)).qualified) out.add(today);
  return out;
}

export function longestRun(days: Iterable<string>): number {
  let longest = 0;
  let run = 0;
  let previous = "";
  for (const day of [...days].sort()) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return longest;
}

export type StreakSummary = {
  current: number;
  longest: number;
  totalDays: number;
  todayQualified: boolean;
  days: Set<string>;
};

/** Until today is finished the streak shows yesterday's value: it breaks only on a missed day. */
export function streakSummary(state: AppState, today = istDateKey()): StreakSummary {
  const days = streakDays(state, today);
  let current = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  return {
    current,
    longest: Math.max(longestRun(days), normalizeStreak(state.settings.streak).best ?? 0),
    totalDays: days.size,
    todayQualified: days.has(today),
    days,
  };
}

export function streaks(state: AppState): { current: number; longest: number } {
  const { current, longest } = streakSummary(state);
  return { current, longest };
}

/** What must be saved now, or null when everything is already recorded (so it is idempotent). */
export function pendingStreakUpdate(
  state: AppState,
  today = istDateKey(),
): { streak?: StreakPrefs; day?: StreakDay } | null {
  const prefs = normalizeStreak(state.settings.streak);
  const active = activeDays(state);
  const out: { streak?: StreakPrefs; day?: StreakDay } = {};
  let next = prefs;
  if (!prefs.since) {
    next = {
      ...prefs,
      since: today,
      legacyDays: [...streakDays(state, today)].filter((d) => d < today).sort(),
    };
  }
  const { longest } = streakSummary(state, today);
  if (longest > (prefs.best ?? 0)) next = { ...next, best: longest };
  if (next !== prefs) out.streak = next;

  const saved = state.days[today]?.streak;
  const now = evaluate(state, today, prefs.minPercent, active.has(today));
  const worthSaving = saved || now.done > 0 || now.qualified;
  if (
    worthSaving &&
    (saved?.done !== now.done || saved.total !== now.total || saved.qualified !== now.qualified)
  ) {
    out.day = now;
  }
  return out.streak || out.day ? out : null;
}

export type HistoryCell = { day: string; state: "done" | "partial" | "missed" | "today" | "none" };

/** The last `weeks` Monday-started weeks, oldest first; days after today are left out. */
export function streakHistory(state: AppState, weeks = 5, today = istDateKey()): HistoryCell[] {
  const days = streakDays(state, today);
  const active = activeDays(state);
  const first = [...days, ...active, state.plan?.startDate ?? today].sort()[0]!;
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const start = addDays(today, -(weekday + (weeks - 1) * 7));
  const cells: HistoryCell[] = [];
  for (let day = start; day <= today; day = addDays(day, 1)) {
    const partial = active.has(day) || (state.days[day]?.streak?.done ?? 0) > 0;
    cells.push({
      day,
      state: days.has(day)
        ? "done"
        : day === today
          ? "today"
          : day < first
            ? "none"
            : partial
              ? "partial"
              : "missed",
    });
  }
  return cells;
}

export function streakMessage(s: StreakSummary): string {
  if (s.todayQualified && s.current >= 7) return `${s.current} days strong! Keep going 🔥`;
  if (s.todayQualified) return "Today is locked in. Consistency beats motivation!";
  if (s.current > 0) return "Don't break the chain today!";
  if (s.totalDays > 0) return "Your 50 LPA journey is still alive! Restart the chain today.";
  return "Finish today's tasks to start your streak.";
}
