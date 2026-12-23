import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";

import {
  END_DATE,
  TOTAL_DAYS,
  TOTAL_WEEKS,
  dayNumber,
  diffDays,
  monthLabel,
  prettyDate,
  todayKey,
  weekNumber,
  weekdayName,
  isWeekend,
} from "@/lib/date";
import { fmtHours, getDailyTargetHours, getTodayPlanForDate, type TodayTask } from "@/lib/plan";
import { allTrackStats, dashboardSummary, weakestTracks } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { TRACKS, type Track, isDoneStatus } from "@/lib/tracks";
import {
  StatusButton,
  BigBinaryLogoIcon,
  TufLogoIcon,
  DocumentSourceIcon,
  LeetCodeLogoIcon,
  YouTubeLogoIcon,
  ExternalLinkIcon,
} from "@/components/UnifiedTrackerTable";
import { NoteModal } from "@/components/NoteModal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard - SDE Prep OS" },
      {
        name: "description",
        content:
          "Mission control dashboard for the 6-month SDE preparation plan: live today tasks, daily study metrics, streak tracking, and per-subject progress.",
      },
      { property: "og:title", content: "Dashboard - SDE Prep OS" },
      {
        property: "og:description",
        content: "Days remaining, hours, streaks and progress across every preparation subject.",
      },
    ],
  }),
  component: Dashboard,
});

export function Dashboard() {
  const { state, setItemStatus } = useStore();
  const today = todayKey();
  const s = dashboardSummary(state, today);
  const allStats = allTrackStats(state);
  const weakest = weakestTracks(state, 3);
  const remaining = Math.max(0, diffDays(today, END_DATE));
  const targetHours = getDailyTargetHours(today);

  const [noteTarget, setNoteTarget] = useState<TodayTask | null>(null);
  const [activeTab, setActiveTab] = useState<
    "all" | "dsa" | "dev" | "aptitude" | "core" | "career"
  >("all");

  // Today's 5 fixed tasks with carry-forward lifecycle
  const todayTasks = useMemo(() => getTodayPlanForDate(today, state), [today, state]);

  // Completed task count
  const completedTodayCount = useMemo(() => {
    let count = 0;
    todayTasks.forEach((t) => {
      const rec = state.items[t.trackKey]?.[t.originalItemId];
      if (isDoneStatus(rec?.status)) count++;
    });
    return count;
  }, [todayTasks, state.items]);

  // Completed study minutes
  const completedTodayMinutes = useMemo(() => {
    let mins = 0;
    todayTasks.forEach((t) => {
      const rec = state.items[t.trackKey]?.[t.originalItemId];
      if (isDoneStatus(rec?.status)) mins += t.minutes;
    });
    return mins;
  }, [todayTasks, state.items]);

  const completedTodayHours = (completedTodayMinutes / 60).toFixed(1);

  // Grouped Track Stats
  const categorizedStats = useMemo(() => {
    const dsaKeys = ["striver-a2z", "striver-cp", "leetcode", "codeforces"];
    const devKeys = ["html", "css", "javascript", "react", "sql", "python"];
    const aptitudeKeys = ["quant", "logical", "verbal"];
    const coreKeys = [
      "java",
      "dbms",
      "os",
      "cn",
      "cybersecurity",
      "oop",
      "system-design",
      "sde-notes",
    ];
    const careerKeys = ["development", "interview", "resume"];

    return {
      dsa: allStats.filter((t) => dsaKeys.includes(t.track.key)),
      dev: allStats.filter((t) => devKeys.includes(t.track.key)),
      aptitude: allStats.filter((t) => aptitudeKeys.includes(t.track.key)),
      core: allStats.filter((t) => coreKeys.includes(t.track.key)),
      career: allStats.filter((t) => careerKeys.includes(t.track.key)),
    };
  }, [allStats]);

  const displayedStats = useMemo(() => {
    if (activeTab === "all") return allStats;
    return categorizedStats[activeTab] || allStats;
  }, [activeTab, allStats, categorizedStats]);

  return (
    <div className="space-y-6 text-gray-900 dark:text-zinc-100">
      {/* ─── 1. MISSION CONTROL HERO ──────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
              <span>6-MONTH SDE ROADMAP MISSION CONTROL</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              Day {dayNumber(today)}{" "}
              <span className="text-gray-400 font-normal">/ {TOTAL_DAYS}</span>
            </h1>

            <p className="text-xs sm:text-sm text-gray-600 dark:text-zinc-400">
              {weekdayName(today)}, {prettyDate(today)} · Week {weekNumber(today)} of {TOTAL_WEEKS}{" "}
              · {monthLabel(today)} ·{" "}
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {isWeekend(today) ? "Weekend 8h Session" : "Weekday 5h Session"}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/20 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {remaining} Days Remaining
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                🔥 {s.current} Day Streak (Best: {s.longest})
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-blue-500/20 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
                ✓ {s.overall.done} of {s.overall.total} Finished
              </span>
            </div>
          </div>

          {/* Overall Progress Gauge Card */}
          <div className="w-full lg:w-80 rounded-xl border border-gray-200 bg-gray-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                Total Prep Progress
              </span>
              <span className="text-lg font-mono font-extrabold text-blue-600 dark:text-blue-400">
                {s.overall.percent}%
              </span>
            </div>

            <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 transition-all duration-700"
                style={{ width: `${s.overall.percent}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-zinc-400">
              <span>{s.overall.done} Completed</span>
              <span>{s.overall.total - s.overall.done} Remaining</span>
            </div>

            <div className="mt-4 flex gap-2">
              <Link
                to="/today"
                className="flex-1 text-center rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-xs"
              >
                Today's Plan →
              </Link>
              <Link
                to="/questions"
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              >
                Striver A2Z
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 2. TODAY'S QUICK FOCUS WIDGET (3-4 TASK PREVIEW) ─── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Today's Fixed Daily Focus ({todayTasks.length} Tasks)
              </h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
              Interactive checklist for today ({completedTodayCount}/{todayTasks.length} done ·{" "}
              {completedTodayHours}/{targetHours}h). Mark tasks directly here!
            </p>
          </div>

          <Link
            to="/today"
            className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Open Full Today Plan ↗
          </Link>
        </div>

        {/* Task Table Preview */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
              <tr>
                <th className="w-14 px-3 py-2.5 text-center">STATUS</th>
                <th className="w-10 px-2 py-2.5 text-center">#</th>
                <th className="px-3 py-2.5">TASK / TOPIC</th>
                <th className="w-32 px-3 py-2.5">CATEGORY</th>
                <th className="w-28 px-3 py-2.5">TYPE</th>
                <th className="w-20 px-2 py-2.5 text-center">TIME</th>
                <th className="w-20 px-2 py-2.5 text-center">SOURCE</th>
                <th className="w-20 px-2 py-2.5 text-center">LINKS</th>
                <th className="w-12 px-2 py-2.5 text-center">NOTE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
              {todayTasks.map((task, idx) => {
                const rec = state.items[task.trackKey]?.[task.originalItemId];
                const currentStatus = rec?.status;
                const isSolved = isDoneStatus(currentStatus);

                return (
                  <tr
                    key={task.id}
                    className={cn(
                      "transition-colors hover:bg-blue-50/30 dark:hover:bg-zinc-800/50",
                      isSolved && "bg-emerald-50/20 dark:bg-emerald-950/10",
                    )}
                  >
                    {/* Status Button */}
                    <td className="px-3 py-2.5 text-center">
                      <StatusButton
                        status={currentStatus}
                        onChange={(ns) => setItemStatus(task.trackKey, task.originalItemId, ns)}
                      />
                    </td>

                    {/* Number */}
                    <td className="px-2 py-2.5 text-center font-mono text-xs font-semibold text-gray-400 dark:text-zinc-500">
                      {idx + 1}
                    </td>

                    {/* Task Title */}
                    <td className="px-3 py-2.5">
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

                    {/* Category */}
                    <td className="px-3 py-2.5">
                      <span className="inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                        {task.category}
                      </span>
                    </td>

                    {/* Type Badge */}
                    <td className="px-3 py-2.5">
                      {task.carriedForward ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
                          <span>↻</span>
                          <span>Carried</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                          <span>●</span>
                          <span>New</span>
                        </span>
                      )}
                    </td>

                    {/* Time */}
                    <td className="px-2 py-2.5 text-center font-mono text-xs font-semibold text-gray-600 dark:text-zinc-400">
                      {task.minutes}m
                    </td>

                    {/* Source Icon */}
                    <td className="px-2 py-2.5 text-center">
                      {task.directUrl ? (
                        <a
                          href={task.directUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open Verified Source Link"
                          className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          {task.sourceType === "bigbinary" ? (
                            <BigBinaryLogoIcon className="h-3.5 w-3.5" />
                          ) : task.sourceType === "tuf" ? (
                            <TufLogoIcon className="h-3.5 w-3.5" />
                          ) : (
                            <DocumentSourceIcon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                          )}
                        </a>
                      ) : (
                        <span className="text-gray-300 text-xs">-</span>
                      )}
                    </td>

                    {/* Links */}
                    <td className="px-2 py-2.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {task.lcUrl && (
                          <a
                            href={task.lcUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="LeetCode Problem"
                            className="inline-flex h-5 w-5 items-center justify-center rounded hover:scale-110 transition-transform"
                          >
                            <LeetCodeLogoIcon className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {task.ytUrl && (
                          <a
                            href={task.ytUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="YouTube Solution Video"
                            className="inline-flex h-5 w-5 items-center justify-center rounded hover:scale-110 transition-transform"
                          >
                            <YouTubeLogoIcon className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {!task.lcUrl && !task.ytUrl && (
                          <span className="text-gray-300 text-xs">-</span>
                        )}
                      </div>
                    </td>

                    {/* Note */}
                    <td className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => setNoteTarget(task)}
                        title={rec?.notes ? `Notes: ${rec.notes}` : "Add Notes & Takeaways"}
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded transition-colors cursor-pointer",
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

      {/* ─── 3. STUDY METRICS CARDS ───────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Today Target & Hours */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Today Target
            </span>
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              {targetHours} Hours
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-gray-900 dark:text-white">
            {completedTodayHours}{" "}
            <span className="text-sm font-normal text-gray-500">/ {targetHours}h</span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
            {completedTodayCount} of {todayTasks.length} daily tasks finished
          </p>
        </div>

        {/* Streak Stats */}
        <div className="rounded-2xl border border-purple-500/20 bg-purple-50/20 p-4 shadow-xs dark:border-purple-950 dark:bg-purple-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
              Study Streak
            </span>
            <span className="text-sm">🔥</span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-purple-700 dark:text-purple-300">
            {s.current} <span className="text-sm font-normal">Days</span>
          </div>
          <p className="mt-1 text-xs text-purple-600/80 dark:text-purple-400/80">
            Longest streak: {s.longest} consecutive days
          </p>
        </div>

        {/* Weekly Completion */}
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/20 p-4 shadow-xs dark:border-emerald-950 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Weekly Progress
            </span>
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              Week {weekNumber(today)}
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
            {fmtHours(s.doneWeek)}
          </div>
          <p className="mt-1 text-xs text-emerald-600/80 dark:text-emerald-400/80">
            {s.completedWeek} items finished this week
          </p>
        </div>

        {/* Monthly Activity & Marks */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-50/20 p-4 shadow-xs dark:border-amber-950 dark:bg-amber-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Month & Marks
            </span>
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              {monthLabel(today)}
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-amber-700 dark:text-amber-300">
            {s.marksToday !== undefined ? `${s.marksToday}/100` : "-"}
          </div>
          <p className="mt-1 text-xs text-amber-600/80 dark:text-amber-400/80">
            {s.completedMonth} items completed this month
          </p>
        </div>
      </div>

      {/* ─── 4. SUBJECT TRACKS SECTION WITH TAB FILTERS ──── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Subject Mastery Tracks
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              Live tracking across DSA sheets, BigBinary Academy courses, Aptitude rotation, and
              Core CS.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(
              [
                { id: "all", label: "All Tracks" },
                { id: "dsa", label: "DSA" },
                { id: "dev", label: "Development" },
                { id: "aptitude", label: "Aptitude" },
                { id: "core", label: "Core CS" },
                { id: "career", label: "Career" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                  activeTab === tab.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-200",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tracks Grid */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedStats.map((t) => {
            const isA2z = t.track.key === "striver-a2z";
            const targetLink = isA2z ? "/questions" : `/tracks/${t.track.key}`;

            return (
              <Link
                key={t.track.key}
                to={targetLink as "/questions"}
                className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-4.5 shadow-xs hover:border-blue-500 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-blue-500 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-gray-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400 transition-colors">
                          {t.track.label}
                        </span>
                        {t.track.badge && (
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold text-gray-600 dark:bg-zinc-800 dark:text-zinc-400">
                            {t.track.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-gray-500 dark:text-zinc-400 line-clamp-1">
                        {t.track.description}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-extrabold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                      {t.percent}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-500 group-hover:bg-blue-500"
                      style={{ width: `${t.percent}%` }}
                    />
                  </div>
                </div>

                {/* Bottom Counts */}
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    ✓ {t.done} done
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                    ◐ {t.attempted} in-prog
                  </span>
                  <span className="text-gray-400 dark:text-zinc-500">○ {t.remaining} left</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ─── 5. PRIORITY REVISION & ATTENTION SECTION ─────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-200">
              Needs Immediate Attention
            </h3>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
              Lowest completion subjects with pending topics. Focus your extra study sessions here.
            </p>
          </div>

          <Link
            to="/reviews"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Revision Queue →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {weakest.map((t) => {
            const isA2z = t.track.key === "striver-a2z";
            const targetLink = isA2z ? "/questions" : `/tracks/${t.track.key}`;

            return (
              <Link
                key={t.track.key}
                to={targetLink as "/questions"}
                className="rounded-xl border border-gray-200 bg-gray-50/50 p-3.5 hover:border-blue-500 hover:bg-white dark:border-zinc-800 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900 dark:text-zinc-100">
                    {t.track.label}
                  </span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.2 text-[10px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    {t.percent}% Done
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-gray-500 dark:text-zinc-400">
                  <strong className="text-gray-800 dark:text-zinc-200 font-mono">
                    {t.remaining}
                  </strong>{" "}
                  {t.track.unit} still pending
                </p>
              </Link>
            );
          })}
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
