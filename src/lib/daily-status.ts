/** One definition of "today's tasks", shared by the streak, the reminders and the DSA status. */
import { isInPlan } from "./date";
import { getTodayPlanForDate } from "./plan";
import type { AppState } from "./store";
import { getTrack, isDoneStatus, TRACKS } from "./tracks";
import { normalizeNotifications } from "./tracking-prefs";

export const DSA_TRACKS = ["striver-a2z", "striver-cp", "leetcode", "codeforces"] as const;

export type DailyTask = {
  title: string;
  done: boolean;
  dsa: boolean;
  /** The subject; none if a custom task's subject is not a track. */
  trackKey?: string | undefined;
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
const trackOfSubject = (subject: string) => TRACKS.find((t) => t.label === subject)?.key;

/** The day's plan plus the custom tasks dated that day. */
export function dailyTasks(state: AppState, day: string): DailyTask[] {
  const plan = state.plan && isInPlan(day) ? getTodayPlanForDate(day, state) : [];
  return [
    ...plan.map((t) => ({
      title: t.title,
      done: isDoneStatus(state.items[t.trackKey]?.[t.originalItemId]?.status),
      dsa: t.category === "DSA" || (DSA_TRACKS as readonly string[]).includes(t.trackKey),
      trackKey: t.trackKey,
      item: { trackKey: t.trackKey, itemId: t.originalItemId },
      overdue: t.carriedForward,
    })),
    ...state.tasks
      .filter((t) => t.date === day)
      .map((t) => ({
        title: t.title,
        done: t.done,
        dsa: isDsaSubject(t.subject),
        trackKey: trackOfSubject(t.subject),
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

const itemOf = (item: { trackKey: string; itemId: string }) =>
  getTrack(item.trackKey)?.items.find((i) => i.id === item.itemId);

/** LeetCode's problem numbers by slug, as far as the LeetCode track names them ("88. Merge …"). */
let numbers: Map<string, string> | undefined;
function leetcodeNumber(slug: string | undefined): string | undefined {
  numbers ??= new Map(
    (getTrack("leetcode")?.items ?? []).flatMap((i) => {
      const itemSlug = slugOf(i.lcUrl) ?? slugOf(i.link);
      const number = /^(\d+)\./.exec(i.name)?.[1];
      return itemSlug && number ? [[itemSlug, number] as const] : [];
    }),
  );
  return slug ? numbers.get(slug) : undefined;
}

/** "LeetCode 88", "CF 151A", or just the name of a problem whose number is not known. */
export function problemName(item: { trackKey: string; itemId: string }): string | undefined {
  const problem = itemOf(item);
  const number = leetcodeNumber(slugOf(problem?.lcUrl) ?? slugOf(problem?.link));
  return number ? `LeetCode ${number}` : problem?.name;
}

/** Today's unfinished plan tasks whose LeetCode problem is in `acceptedSlugs`. */
export function matchAccepted(state: AppState, day: string, acceptedSlugs: string[]) {
  const accepted = new Set(acceptedSlugs.map((s) => s.toLowerCase()));
  return dailyTasks(state, day).flatMap((t) => {
    if (t.done || !t.item) return [];
    const { trackKey, itemId } = t.item;
    const problem = itemOf(t.item);
    const slug = slugOf(problem?.lcUrl) ?? slugOf(problem?.link);
    return slug && accepted.has(slug) ? [{ title: t.title, trackKey, itemId, slug }] : [];
  });
}
