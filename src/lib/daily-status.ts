/** One definition of "today's tasks", shared by the streak, the reminders and the DSA status. */
import { isInPlan } from "./date";
import { getTodayPlanForDate } from "./plan";
import type { AppState } from "./store";
import { getTrack, isDoneStatus } from "./tracks";
import { normalizeNotifications } from "./tracking-prefs";

export const DSA_TRACKS = ["striver-a2z", "striver-cp", "leetcode", "codeforces"] as const;

export type DailyTask = {
  title: string;
  done: boolean;
  dsa: boolean;
  /** Set for plan tasks; custom tasks have none. */
  item?: { trackKey: string; itemId: string } | undefined;
  /** Left over from an earlier day. */
  overdue?: boolean;
  /** Custom tasks only. */
  priority?: "Low" | "Medium" | "High";
};

/** Custom tasks store the label of the track they belong to. */
const isDsaSubject = (subject: string) =>
  DSA_TRACKS.some((key) => getTrack(key)?.label === subject);

/** The day's plan plus the custom tasks dated that day. */
export function dailyTasks(state: AppState, day: string): DailyTask[] {
  const plan = state.plan && isInPlan(day) ? getTodayPlanForDate(day, state) : [];
  return [
    ...plan.map((t) => ({
      title: t.title,
      done: isDoneStatus(state.items[t.trackKey]?.[t.originalItemId]?.status),
      dsa: t.category === "DSA" || (DSA_TRACKS as readonly string[]).includes(t.trackKey),
      item: { trackKey: t.trackKey, itemId: t.originalItemId },
      overdue: t.carriedForward,
    })),
    ...state.tasks
      .filter((t) => t.date === day)
      .map((t) => ({
        title: t.title,
        done: t.done,
        dsa: isDsaSubject(t.subject),
        priority: t.priority,
      })),
  ];
}

/**
 * The unfinished tasks, best one to do now first: the user's own high-priority tasks, then DSA while
 * it is unfinished, then what is left from earlier days, then the rest; low priority comes last.
 */
export function suggestTasks(tasks: DailyTask[], dsaPending: boolean): DailyTask[] {
  const rank = (t: DailyTask) => {
    if (t.priority === "High") return 0;
    if (t.priority === "Low") return 5;
    if (t.dsa && dsaPending) return t.overdue ? 1 : 2;
    return t.overdue ? 3 : 4;
  };
  return tasks.filter((t) => !t.done).sort((a, b) => rank(a) - rank(b));
}

export type DayProgress = { done: number; total: number; percent: number; allDone: boolean };

export function dayProgress(tasks: DailyTask[]): DayProgress {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  return {
    done,
    total,
    percent: total ? Math.floor((done / total) * 100) : 0,
    allDone: total > 0 && done === total,
  };
}

export type DsaStatus = { solved: number; target: number; done: boolean };

/**
 * DSA is finished for the day when every DSA task of the day is done and the number of DSA
 * problems finished reaches the daily target. Only what the user marked done is counted.
 */
export function dsaStatus(state: AppState, day: string, tasks = dailyTasks(state, day)): DsaStatus {
  const solved = new Set<string>();
  for (const key of DSA_TRACKS) {
    for (const [id, rec] of Object.entries(state.items[key] ?? {})) {
      if (isDoneStatus(rec.status) && rec.completed === day) solved.add(`${key}:${id}`);
    }
  }
  const planned = tasks.filter((t) => t.dsa);
  let custom = 0;
  for (const t of planned) {
    if (!t.done) continue;
    if (t.item) solved.add(`${t.item.trackKey}:${t.item.itemId}`);
    else custom++;
  }
  const target = Math.max(
    planned.length,
    normalizeNotifications(state.settings.notifications).dsaTarget,
  );
  const count = solved.size + custom;
  return { solved: count, target, done: count >= target && planned.every((t) => t.done) };
}

const slugOf = (url: string | null | undefined) =>
  url?.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)?.[1]?.toLowerCase();

/** Today's unfinished plan tasks whose LeetCode problem is in `acceptedSlugs`. */
export function matchAccepted(state: AppState, day: string, acceptedSlugs: string[]) {
  const accepted = new Set(acceptedSlugs.map((s) => s.toLowerCase()));
  return dailyTasks(state, day).flatMap((t) => {
    if (t.done || !t.item) return [];
    const { trackKey, itemId } = t.item;
    const track = getTrack(trackKey)?.items.find((i) => i.id === itemId);
    const slug = slugOf(track?.lcUrl) ?? slugOf(track?.link);
    return slug && accepted.has(slug) ? [{ title: t.title, trackKey, itemId, slug }] : [];
  });
}
