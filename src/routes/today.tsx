import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, useMemo } from "react";

import { addDays, isInPlan, isWeekend, prettyDate, todayKey, weekdayName } from "@/lib/date";
import { getTodayPlanForDate, getDailyTargetHours, type TodayTask } from "@/lib/plan";
import { dashboardSummary } from "@/lib/stats";
import { useStore } from "@/lib/store";
import {
  StatusButton,
  DifficultyBadge,
  BigBinaryLogoIcon,
  TufLogoIcon,
  DocumentSourceIcon,
  LeetCodeLogoIcon,
  YouTubeLogoIcon,
  ExternalLinkIcon,
} from "@/components/UnifiedTrackerTable";
import { StreakPanel } from "@/components/StreakPanel";
import { NoteModal } from "@/components/NoteModal";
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
  const { state, today, patchDay, logMinutes, setItemStatus } = useStore();
  const [day, setDay] = useState(todayKey());
  // At midnight a page showing "today" moves on to the new day; other days stay put.
  const shownToday = useRef(day);
  useEffect(() => {
    const next = todayKey();
    const previous = shownToday.current;
    shownToday.current = next;
    if (next !== previous) setDay((d) => (d === previous ? next : d));
  }, [today]);
  const [noteTarget, setNoteTarget] = useState<TodayTask | null>(null);

  // Deterministic, fixed 5-task list with carry-forward lifecycle for the date
  const tasks = useMemo(() => getTodayPlanForDate(day, state), [day, state]);
  const targetHours = getDailyTargetHours(day);
  const summary = dashboardSummary(state, day);
  const log = state.days[day] ?? {};

  // Calculate completed tasks for this day's plan
  const completedCount = useMemo(() => {
    let count = 0;
    tasks.forEach((t) => {
      const rec = state.items[t.trackKey]?.[t.originalItemId];
      if (rec?.status === "Solved" || rec?.status === "Completed" || rec?.status === "Strong") {
        count++;
      }
    });
    return count;
  }, [tasks, state.items]);

  // Calculate completed study hours from logged or finished tasks
  const totalCompletedMinutes = useMemo(() => {
    let mins = 0;
    tasks.forEach((t) => {
      const rec = state.items[t.trackKey]?.[t.originalItemId];
      if (rec?.status === "Solved" || rec?.status === "Completed" || rec?.status === "Strong") {
        mins += t.minutes;
      }
    });
    return mins;
  }, [tasks, state.items]);

  const completedHoursDecimal = (totalCompletedMinutes / 60).toFixed(1);
  const allCompleted = completedCount === tasks.length && tasks.length > 0;

  return (
    <div className="space-y-5 text-gray-900 dark:text-zinc-100">
      {/* ─── Top Date & Session Navigation ────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              <span>
                {isWeekend(day) ? "WEEKEND FOCUS PLAN (8 HOURS)" : "WEEKDAY SDE PLAN (5 HOURS)"}
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              {weekdayName(day)}, {prettyDate(day)}
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
              Fixed daily plan of exactly <strong>{tasks.length} tasks</strong>. Unfinished tasks
              carry forward automatically on new days.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDay(addDays(day, -1))}
              disabled={!isInPlan(addDays(day, -1))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              ← Prev Day
            </button>
            <button
              type="button"
              onClick={() => setDay(todayKey())}
              className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDay(addDays(day, 1))}
              disabled={!isInPlan(addDays(day, 1))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              Next Day →
            </button>
          </div>
        </div>
      </div>

      {/* ─── Summary Metrics Bar ──────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Target</div>
          <div className="text-xl font-bold text-gray-900 dark:text-white mt-1">
            {targetHours} Hours
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/30 p-4 shadow-xs dark:border-emerald-950 dark:bg-emerald-950/20">
          <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Progress
          </div>
          <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            {completedHoursDecimal} / {targetHours} Hours
          </div>
        </div>

        <div className="rounded-2xl border border-blue-500/20 bg-blue-50/30 p-4 shadow-xs dark:border-blue-950 dark:bg-blue-950/20">
          <div className="text-[11px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
            Tasks Done
          </div>
          <div className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-1">
            {completedCount} / {tasks.length} Completed
          </div>
        </div>

        <div className="rounded-2xl border border-purple-500/20 bg-purple-50/30 p-4 shadow-xs dark:border-purple-950 dark:bg-purple-950/20">
          <div className="text-[11px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
            Streak
          </div>
          <div className="text-xl font-bold text-purple-700 dark:text-purple-400 mt-1">
            🔥 {summary.current} Days
          </div>
        </div>
      </div>

      <StreakPanel />

      {/* ─── Celebratory Banner When All Tasks Completed ──── */}
      {allCompleted && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-50 p-4 text-center dark:bg-emerald-950/30 dark:border-emerald-800">
          <div className="text-base font-bold text-emerald-800 dark:text-emerald-300">
            🎉 Today's Plan Completed!
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
            All {tasks.length} / {tasks.length} tasks finished ({targetHours} / {targetHours} Hours
            logged). Great work!
          </div>
        </div>
      )}

      {/* ─── Fixed Today Task Table (Max 5 Rows) ──────────── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-200">
            Today's Tasks ({tasks.length} / 4 Slots)
          </h2>
          <span className="text-xs font-mono text-gray-500">
            {completedCount} of {tasks.length} solved
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
              <tr>
                <th className="w-16 px-3 py-3 text-center">STATUS</th>
                <th className="w-12 px-3 py-3 text-center">#</th>
                <th className="px-4 py-3">TASK</th>
                <th className="w-36 px-3 py-3">CATEGORY</th>
                <th className="w-32 px-3 py-3">TYPE</th>
                <th className="w-24 px-3 py-3 text-center">TIME</th>
                <th className="w-20 px-2 py-3 text-center">SOURCE</th>
                <th className="w-24 px-2 py-3 text-center">LINKS</th>
                <th className="w-14 px-2 py-3 text-center">NOTE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
              {tasks.map((task, idx) => {
                const rec = state.items[task.trackKey]?.[task.originalItemId];
                const currentStatus = rec?.status;
                const isSolved =
                  currentStatus === "Solved" ||
                  currentStatus === "Completed" ||
                  currentStatus === "Strong";

                return (
                  <tr
                    key={task.id}
                    className={cn(
                      "transition-colors hover:bg-blue-50/30 dark:hover:bg-zinc-800/50",
                      isSolved && "bg-emerald-50/20 dark:bg-emerald-950/10",
                    )}
                  >
                    {/* STATUS BUTTON */}
                    <td className="px-3 py-3 text-center">
                      <StatusButton
                        status={currentStatus}
                        onChange={(ns) => setItemStatus(task.trackKey, task.originalItemId, ns)}
                      />
                    </td>

                    {/* # */}
                    <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-gray-400 dark:text-zinc-500">
                      {idx + 1}
                    </td>

                    {/* TASK TITLE */}
                    <td className="px-4 py-3">
                      {task.directUrl ? (
                        <a
                          href={task.directUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400 transition-colors"
                        >
                          <span>{task.title}</span>
                          {task.ytUrl || task.directUrl.includes("youtu") ? (
                            <YouTubeLogoIcon className="h-3.5 w-3.5 shrink-0 text-red-600" />
                          ) : (
                            <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                          )}
                        </a>
                      ) : (
                        <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-zinc-100">
                          {task.title}
                        </span>
                      )}
                    </td>

                    {/* CATEGORY */}
                    <td className="px-3 py-3">
                      <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                        {task.category}
                      </span>
                    </td>

                    {/* TYPE: [Carried Forward] vs [New] */}
                    <td className="px-3 py-3">
                      {task.carriedForward ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
                          <span>↻</span>
                          <span>Carried Forward</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                          <span>●</span>
                          <span>New</span>
                        </span>
                      )}
                    </td>

                    {/* TIME */}
                    <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-gray-600 dark:text-zinc-400">
                      {task.minutes} min
                    </td>

                    {/* SOURCE */}
                    <td className="px-2 py-3 text-center">
                      {task.directUrl ? (
                        <a
                          href={task.directUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open Verified Topic / Lesson"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          {task.sourceType === "bigbinary" ? (
                            <BigBinaryLogoIcon className="h-4 w-4" />
                          ) : task.sourceType === "tuf" ? (
                            <TufLogoIcon className="h-4 w-4" />
                          ) : (
                            <DocumentSourceIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                          )}
                        </a>
                      ) : (
                        <span className="text-gray-300 text-xs">-</span>
                      )}
                    </td>

                    {/* LINKS (TUF / LC / YouTube) */}
                    <td className="px-2 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {task.lcUrl && (
                          <a
                            href={task.lcUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="LeetCode Problem"
                            className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                          >
                            <LeetCodeLogoIcon className="h-4 w-4" />
                          </a>
                        )}
                        {task.ytUrl && (
                          <a
                            href={task.ytUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="YouTube Solution Video"
                            className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                          >
                            <YouTubeLogoIcon className="h-4 w-4" />
                          </a>
                        )}
                        {!task.lcUrl && !task.ytUrl && (
                          <span className="text-gray-300 text-xs">-</span>
                        )}
                      </div>
                    </td>

                    {/* NOTE */}
                    <td className="px-2 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setNoteTarget(task)}
                        title={rec?.notes ? `Notes: ${rec.notes}` : "Add Notes & Takeaways"}
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer",
                          rec?.notes
                            ? "text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400"
                            : "text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-zinc-500 dark:hover:bg-zinc-800",
                        )}
                      >
                        📝
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Hour Log & Marks ─────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-3">
          Daily Session Log & Marks
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="number"
            min={0}
            max={100}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            placeholder="Today's Self Marks (out of 100)"
            value={log.marks ?? ""}
            onChange={(e) =>
              patchDay(day, { marks: e.target.value === "" ? undefined : Number(e.target.value) })
            }
          />
          <input
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            placeholder="Today's Session Notes & Observations"
            value={log.note ?? ""}
            onChange={(e) => patchDay(day, { note: e.target.value })}
          />
        </div>
      </div>

      {/* Note Modal */}
      {noteTarget && (
        <NoteModal
          isOpen={!!noteTarget}
          onClose={() => setNoteTarget(null)}
          trackKey={noteTarget.trackKey}
          itemId={noteTarget.originalItemId}
          itemName={noteTarget.title}
          itemCategory={noteTarget.category}
        />
      )}
    </div>
  );
}
