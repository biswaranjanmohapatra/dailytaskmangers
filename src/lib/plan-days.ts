/** The whole plan, day by day, for the picture on the dashboard. Only what was recorded counts. */
import { istDateKey } from "./clock";
import { dailyTasks, dayProgress } from "./daily-status";
import { ALL_DAYS } from "./date";
import { completionsByDay, loggedMinutes } from "./stats";
import type { AppState } from "./store";
import { streakDays } from "./streak";

export type PlanDay = {
  day: string;
  state: "done" | "partial" | "missed" | "today" | "ahead";
  /** Finished tasks and topics. For today: the day's finished tasks. */
  count: number;
};

export function planDays(state: AppState, today = istDateKey()): PlanDay[] {
  const finished = completionsByDay(state);
  const kept = streakDays(state, today);
  return ALL_DAYS.map((day) => {
    if (day > today) return { day, state: "ahead", count: 0 };
    const count = Math.max(finished[day] ?? 0, state.days[day]?.streak?.done ?? 0);
    if (day === today) {
      const { done } = dayProgress(dailyTasks(state, day));
      return { day, state: "today", count: Math.max(count, done) };
    }
    if (kept.has(day)) return { day, state: "done", count };
    const some = count > 0 || loggedMinutes(state, day) > 0;
    return { day, state: some ? "partial" : "missed", count };
  });
}

export const PLAN_DAY_LABEL: Record<PlanDay["state"], string> = {
  done: "Completed",
  partial: "Partly done",
  missed: "Missed",
  today: "Today",
  ahead: "Ahead",
};
