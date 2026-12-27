import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  addDays,
  dayNumber,
  isInPlan,
  isWeekend,
  prettyDate,
  todayKey,
  weekdayName,
} from "@/lib/date";
import { getDailyTargetHours, getTodayPlanForDate, type TodayTask } from "@/lib/plan";
import { dashboardSummary } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { FocusTimer } from "@/components/FocusTimer";
import { StreakPanel } from "@/components/StreakPanel";
import { TaskTable } from "@/components/TaskTable";
import { DayStage } from "@/components/three/DayStage";
import { blueBtn, softBtn } from "@/components/ui/primitives";
import { isDoneStatus } from "@/lib/tracks";
import { useFocus } from "@/lib/use-focus";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/today")({
  head: () => ({
    meta: [
      { title: "Today's Plan - SDE Prep OS" },
      {
        name: "description",
        content:
          "Daily focused 3–4 task plan with carry-forward support: Striver A2Z DSA, Striver CP, Java Daily, OOP, SQL, Core CS, and Interview Prep.",
      },
    ],
  }),
  component: TodayPage,
});

export function TodayPage() {
  const { state, today, patchDay } = useStore();
  const [day, setDay] = useState(todayKey());
  // At midnight a page showing "today" moves on to the new day; other days stay put.
  const shownToday = useRef(day);
  useEffect(() => {
    const next = todayKey();
    const previous = shownToday.current;
    shownToday.current = next;
    if (next !== previous) setDay((d) => (d === previous ? next : d));
  }, [today]);

  // Deterministic, fixed task list with carry-forward lifecycle for the date
  const tasks = useMemo(() => getTodayPlanForDate(day, state), [day, state]);
  const targetHours = getDailyTargetHours(day);
  const summary = useMemo(() => dashboardSummary(state, day), [state, day]);
  const timer = useFocus();
  const { focus, left } = timer;
  const focused = useMemo(
    () => (focus?.day === day ? { id: focus.taskId, part: 1 - left / focus.total } : null),
    [focus, left, day],
  );
  const log = state.days[day] ?? {};

  const isDone = (t: TodayTask) =>
    isDoneStatus(state.items[t.trackKey]?.[t.originalItemId]?.status);
  const finished = tasks.filter(isDone);
  const completedCount = finished.length;
  const totalCompletedMinutes = finished.reduce((n, t) => n + t.minutes, 0);
  const completedHoursDecimal = (totalCompletedMinutes / 60).toFixed(1);
  const allCompleted = completedCount === tasks.length && tasks.length > 0;

  return (
    <div className="flex flex-col gap-5 text-gray-900 dark:text-zinc-100">
      {/* ─── Date, navigation and the day in 3D ───────────── */}
      <header className="card relative overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:grid-rows-[1fr_auto]">
        <div className="flex flex-col justify-center gap-4 p-5 max-lg:pb-2 sm:p-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              <span>
                {isWeekend(day) ? "WEEKEND FOCUS PLAN (8 HOURS)" : "WEEKDAY SDE PLAN (5 HOURS)"}
              </span>
            </div>
            <h1 className="mt-2 text-3xl leading-tight font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-white">
              {weekdayName(day)}, {prettyDate(day)}
            </h1>
            <p
              className="mt-2 text-base font-bold text-gray-800 dark:text-zinc-100"
              aria-live="polite"
            >
              {allCompleted
                ? `🎉 All ${tasks.length} tasks finished. Great work!`
                : `${completedCount} of ${tasks.length} tasks finished`}
            </p>
            <p className="mt-1 max-w-sm text-xs text-gray-500 dark:text-zinc-400">
              Each finished task drops onto the stack. Unfinished tasks carry forward to the next
              day by themselves.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDay(addDays(day, -1))}
              disabled={!isInPlan(addDays(day, -1))}
              className={cn(softBtn, "press px-3 py-2 text-xs font-bold disabled:opacity-40")}
            >
              ← Prev Day
            </button>
            <button
              type="button"
              onClick={() => setDay(todayKey())}
              className={cn(blueBtn, "press px-3.5 py-2 text-xs font-bold")}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDay(addDays(day, 1))}
              disabled={!isInPlan(addDays(day, 1))}
              className={cn(softBtn, "press px-3 py-2 text-xs font-bold disabled:opacity-40")}
            >
              Next Day →
            </button>
          </div>
        </div>
        <DayStage
          key={day}
          title={`Day ${dayNumber(day)}`}
          tasks={tasks}
          isDone={isDone}
          focus={focused}
          className="h-80 sm:h-[26rem] lg:h-[36rem]"
        />
        {day === todayKey() ? (
          <div className="border-t border-gray-100 p-4 sm:px-6 lg:col-start-1 lg:row-start-2 lg:py-5 dark:border-zinc-800">
            <FocusTimer day={day} tasks={tasks} isDone={isDone} timer={timer} />
          </div>
        ) : null}
      </header>

      {/* ─── Summary Metrics Bar ──────────────────────────── */}
      {/* On a phone the tasks come first, so that the stack is in view while they are ticked. */}
      <div className="rise grid grid-cols-2 gap-3 max-md:order-1 lg:grid-cols-4">
        <div className="lift rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider dark:text-zinc-400">
            Target
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-white mt-1">
            {targetHours} Hours
          </div>
        </div>

        <div className="lift rounded-2xl border border-emerald-500/20 bg-emerald-50/30 p-4 shadow-xs dark:border-emerald-950 dark:bg-emerald-950/20">
          <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Progress
          </div>
          <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            {completedHoursDecimal} / {targetHours} Hours
          </div>
        </div>

        <div className="lift rounded-2xl border border-blue-500/20 bg-blue-50/30 p-4 shadow-xs dark:border-blue-950 dark:bg-blue-950/20">
          <div className="text-[11px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
            Tasks Done
          </div>
          <div className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-1">
            {completedCount} / {tasks.length} Completed
          </div>
        </div>

        <div className="lift rounded-2xl border border-purple-500/20 bg-purple-50/30 p-4 shadow-xs dark:border-purple-950 dark:bg-purple-950/20">
          <div className="text-[11px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
            Streak
          </div>
          <div className="text-xl font-bold text-purple-700 dark:text-purple-400 mt-1">
            🔥 {summary.current} Days
          </div>
        </div>
      </div>

      {/* ─── Fixed Today Task Table ──────────── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-200">
            {day === todayKey() ? "Today's Tasks" : "Tasks"} ({tasks.length})
          </h2>
          <span className="font-mono text-xs text-gray-500 dark:text-zinc-400">
            {completedCount} of {tasks.length} finished
          </span>
        </div>

        <TaskTable tasks={tasks} />
      </div>

      <div className="max-md:order-2">
        <StreakPanel />
      </div>

      {/* ─── Hour Log & Marks ─────────────────────────────── */}
      <div className="max-md:order-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-3">
          Daily Session Log & Marks
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="number"
            min={0}
            max={100}
            aria-label="Self marks out of 100"
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-500 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            placeholder="Today's Self Marks (out of 100)"
            value={log.marks ?? ""}
            onChange={(e) =>
              patchDay(day, { marks: e.target.value === "" ? undefined : Number(e.target.value) })
            }
          />
          <input
            aria-label="Session notes and observations"
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-500 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            placeholder="Today's Session Notes & Observations"
            value={log.note ?? ""}
            onChange={(e) => patchDay(day, { note: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
