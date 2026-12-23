/**
 * What the Android app needs to schedule reminders by itself while it is closed: the user's
 * preferences plus the unfinished tasks of the next days. The native scheduler re-checks this
 * right before showing anything (see android/.../ReminderPlanner.java), so finished tasks are
 * never announced.
 */
import {
  ALARM_MESSAGES,
  DSA_MESSAGES,
  GENERAL_MESSAGES,
  PROBLEM_MESSAGES,
  TOPIC_MESSAGES,
} from "@/data/motivation-messages";
import { istDateKey } from "./clock";
import {
  dailyTasks,
  dayProgress,
  dsaStatus,
  problemName,
  suggestTasks,
  type DailyTask,
} from "./daily-status";
import { addDays } from "./date";
import type { AppState } from "./store";
import { getTrack, isDoneStatus } from "./tracks";
import { normalizeNotifications, type NotificationPrefs } from "./tracking-prefs";

/** Days covered if the app is not opened again; it is refreshed on every open. */
export const SNAPSHOT_DAYS = 14;
/** Tasks the "Another task" button of a reminder goes through. */
const MAX_PICKS = 8;

export type ReminderDay = {
  total: number;
  /** Titles of unfinished tasks only. */
  pending: string[];
  dsaPending: boolean;
  dsaTitle?: string | undefined;
  /** What to do now: the best task of every topic, then the others, best first. */
  picks: ReminderPick[];
};

export type ReminderPick = {
  title: string;
  /** The page that has the task. */
  path: string;
  /** Which jokes fit: a key of `messages`. */
  topic: ReminderTopic;
  /** DSA only: what a joke calls the problem, with its number if that is known. */
  problem?: string | undefined;
};

export type ReminderSnapshot = {
  v: 1;
  prefs: NotificationPrefs;
  days: Record<string, ReminderDay>;
  messages: Record<ReminderTopic | "problem" | "alarm", readonly string[]>;
};

type ReminderTopic = "dsa" | "general" | keyof typeof TOPIC_MESSAGES;

const TOPIC_OF_TRACK: Record<string, ReminderTopic> = {
  javascript: "javascript",
  nodejs: "javascript",
  react: "react",
  nextjs: "react",
  java: "java",
  spring: "java",
  python: "python",
  sql: "sql",
  dbms: "sql",
  html: "web",
  css: "web",
  tailwind: "web",
  os: "core",
  cn: "core",
  cybersecurity: "core",
  oop: "core",
  "system-design": "core",
};

function pickOf(task: DailyTask): ReminderPick {
  return {
    title: task.title,
    path: task.item ? "/today" : "/tasks",
    topic: task.dsa ? "dsa" : (TOPIC_OF_TRACK[task.trackKey ?? ""] ?? "general"),
    problem: task.dsa && task.item ? problemName(task.item) : undefined,
  };
}

/**
 * The daily plan rarely has React or JavaScript, so the reminders also suggest the next unfinished
 * lesson of each. This does not change the plan, the streak or what the alarm asks for.
 */
function practicePicks(state: AppState): ReminderPick[] {
  return (["react", "javascript"] as const).flatMap((key) => {
    const track = getTrack(key);
    const next = track?.items.find((i) => !isDoneStatus(state.items[key]?.[i.id]?.status));
    return track && next
      ? [{ title: `${track.label} - ${next.name}`, path: `/tracks/${key}`, topic: key }]
      : [];
  });
}

/** Every topic gets its turn: the best task of each first, in the given order. */
function topicsFirst(picks: ReminderPick[]): ReminderPick[] {
  const isFirst = (p: ReminderPick, i: number) => picks.findIndex((x) => x.topic === p.topic) === i;
  return [...picks.filter(isFirst), ...picks.filter((p, i) => !isFirst(p, i))];
}

export function buildReminderSnapshot(state: AppState, today = istDateKey()): ReminderSnapshot {
  const days: Record<string, ReminderDay> = {};
  // Yesterday is included because the 12 AM reminder belongs to the day that just ended.
  for (let i = -1; i < SNAPSHOT_DAYS; i++) {
    const day = addDays(today, i);
    const tasks = dailyTasks(state, day);
    const pending = tasks.filter((t) => !t.done);
    const allDone = dayProgress(tasks).allDone || tasks.length === 0;
    const dsaPending = !allDone && !dsaStatus(state, day, tasks).done;
    days[day] = {
      total: tasks.length,
      pending: pending.map((t) => t.title),
      dsaPending,
      dsaTitle: pending.find((t) => t.dsa)?.title,
      picks: pending.length
        ? topicsFirst([
            ...suggestTasks(tasks, dsaPending).map(pickOf),
            ...practicePicks(state),
          ]).slice(0, MAX_PICKS)
        : [],
    };
  }
  return {
    v: 1,
    prefs: normalizeNotifications(state.settings.notifications),
    days,
    messages: {
      dsa: DSA_MESSAGES,
      general: GENERAL_MESSAGES,
      problem: PROBLEM_MESSAGES,
      alarm: ALARM_MESSAGES,
      ...TOPIC_MESSAGES,
    },
  };
}
