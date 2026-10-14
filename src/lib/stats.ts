import { ALL_DAYS, addDays, monthKey, todayKey, weekDays } from "./date";
import { dayTargetMinutes, weekTargetMinutes } from "./plan";
import type { AppState } from "./store";
import { TRACKS, type Track, isAttemptedStatus, isDoneStatus, needsRevision } from "./tracks";

export type TrackStats = {
  track: Track;
  total: number;
  done: number;
  attempted: number;
  revision: number;
  remaining: number;
  percent: number;
  byDifficulty: { label: string; done: number; total: number }[];
};

export function trackStats(track: Track, state: AppState): TrackStats {
  const records = state.items[track.key] ?? {};
  let done = 0;
  let attempted = 0;
  let revision = 0;
  const diff = new Map<string, { done: number; total: number }>();
  for (const item of track.items) {
    const status = records[item.id]?.status;
    if (isDoneStatus(status)) done += 1;
    else if (isAttemptedStatus(status)) attempted += 1;
    if (needsRevision(status)) revision += 1;
    if (item.difficulty) {
      const bucket = diff.get(item.difficulty) ?? { done: 0, total: 0 };
      bucket.total += 1;
      if (isDoneStatus(status)) bucket.done += 1;
      diff.set(item.difficulty, bucket);
    }
  }
  const total = track.items.length;
  const order = ["Easy", "Medium", "Hard"];
  const byDifficulty = [...diff.entries()]
    .sort((a, b) => {
      const ai = order.indexOf(a[0]);
      const bi = order.indexOf(b[0]);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    })
    .map(([label, v]) => ({ label, ...v }));
  return {
    track,
    total,
    done,
    attempted,
    revision,
    remaining: total - done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    byDifficulty,
  };
}

export function allTrackStats(state: AppState): TrackStats[] {
  return TRACKS.map((t) => trackStats(t, state));
}

export function overallProgress(state: AppState): { done: number; total: number; percent: number } {
  const stats = allTrackStats(state);
  const done = stats.reduce((s, t) => s + t.done, 0);
  const total = stats.reduce((s, t) => s + t.total, 0);
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export type Completion = {
  trackKey: string;
  trackLabel: string;
  itemId: string;
  name: string;
  date: string;
};

/** Every finished item with the date it was finished on. */
export function completions(state: AppState): Completion[] {
  const out: Completion[] = [];
  for (const track of TRACKS) {
    const records = state.items[track.key] ?? {};
    for (const item of track.items) {
      const rec = records[item.id];
      if (rec && isDoneStatus(rec.status) && rec.completed) {
        out.push({
          trackKey: track.key,
          trackLabel: track.label,
          itemId: item.id,
          name: item.name,
          date: rec.completed,
        });
      }
    }
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function completionsByDay(state: AppState): Record<string, number> {
  const map: Record<string, number> = {};
  for (const c of completions(state)) map[c.date] = (map[c.date] ?? 0) + 1;
  return map;
}

export function countOn(state: AppState, dayKey: string): number {
  return completionsByDay(state)[dayKey] ?? 0;
}

export function countIn(state: AppState, days: string[]): number {
  const map = completionsByDay(state);
  return days.reduce((s, d) => s + (map[d] ?? 0), 0);
}

export function loggedMinutes(state: AppState, dayKey: string): number {
  const mins = state.days[dayKey]?.minutes ?? {};
  return Object.values(mins).reduce((s, v) => s + (Number(v) || 0), 0);
}

export function loggedMinutesIn(state: AppState, days: string[]): number {
  return days.reduce((s, d) => s + loggedMinutes(state, d), 0);
}

/** A day counts for the streak when something was completed or hours were logged. */
export function isActiveDay(state: AppState, dayKey: string): boolean {
  return countOn(state, dayKey) > 0 || loggedMinutes(state, dayKey) > 0;
}

export function streaks(state: AppState): { current: number; longest: number } {
  const today = todayKey();
  let current = 0;
  let cursor = today;
  while (isActiveDay(state, cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  let longest = 0;
  let run = 0;
  for (const day of ALL_DAYS) {
    if (isActiveDay(state, day)) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }
  return { current, longest: Math.max(longest, current) };
}

export function dashboardSummary(state: AppState, day = todayKey()) {
  const slots = state.settings.slots;
  const week = weekDays(day);
  const month = ALL_DAYS.filter((d) => monthKey(d) === monthKey(day));
  const targetToday = dayTargetMinutes(slots, day);
  const doneToday = loggedMinutes(state, day);
  const targetWeek = weekTargetMinutes(slots, week);
  const doneWeek = loggedMinutesIn(state, week);
  return {
    targetToday,
    doneToday,
    remainingToday: Math.max(0, targetToday - doneToday),
    marksToday: state.days[day]?.marks,
    targetWeek,
    doneWeek,
    remainingWeek: Math.max(0, targetWeek - doneWeek),
    monthMinutes: loggedMinutesIn(state, month),
    completedToday: countOn(state, day),
    completedWeek: countIn(state, week),
    completedMonth: countIn(state, month),
    ...streaks(state),
    overall: overallProgress(state),
  };
}

/** Lowest-completion track with real work left — used by the dashboard and PrepBot. */
export function weakestTracks(state: AppState, limit = 3): TrackStats[] {
  return allTrackStats(state)
    .filter((s) => s.total > 0)
    .sort((a, b) => a.percent - b.percent || b.remaining - a.remaining)
    .slice(0, limit);
}
