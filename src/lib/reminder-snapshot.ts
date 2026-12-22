/**
 * What the Android app needs to schedule reminders by itself while it is closed: the user's
 * preferences plus the unfinished tasks of the next days. The native scheduler re-checks this
 * right before showing anything (see android/.../ReminderPlanner.java), so finished tasks are
 * never announced.
 */
import { DSA_MESSAGES, GENERAL_MESSAGES } from "@/data/motivation-messages";
import { istDateKey } from "./clock";
import { dailyTasks, dayProgress, dsaStatus } from "./daily-status";
import { addDays } from "./date";
import type { AppState } from "./store";
import { normalizeNotifications, type NotificationPrefs } from "./tracking-prefs";

/** Days covered if the app is not opened again; it is refreshed on every open. */
export const SNAPSHOT_DAYS = 14;

export type ReminderDay = {
  total: number;
  /** Titles of unfinished tasks only. */
  pending: string[];
  dsaPending: boolean;
  dsaTitle?: string | undefined;
};

export type ReminderSnapshot = {
  v: 1;
  prefs: NotificationPrefs;
  days: Record<string, ReminderDay>;
  messages: { dsa: readonly string[]; general: readonly string[] };
};

export function buildReminderSnapshot(state: AppState, today = istDateKey()): ReminderSnapshot {
  const days: Record<string, ReminderDay> = {};
  // Yesterday is included because the 12 AM reminder belongs to the day that just ended.
  for (let i = -1; i < SNAPSHOT_DAYS; i++) {
    const day = addDays(today, i);
    const tasks = dailyTasks(state, day);
    const pending = tasks.filter((t) => !t.done);
    const allDone = dayProgress(tasks).allDone || tasks.length === 0;
    days[day] = {
      total: tasks.length,
      pending: pending.map((t) => t.title),
      dsaPending: !allDone && !dsaStatus(state, day, tasks).done,
      dsaTitle: pending.find((t) => t.dsa)?.title,
    };
  }
  return {
    v: 1,
    prefs: normalizeNotifications(state.settings.notifications),
    days,
    messages: { dsa: DSA_MESSAGES, general: GENERAL_MESSAGES },
  };
}
