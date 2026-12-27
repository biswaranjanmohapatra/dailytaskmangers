import { useMemo, useState } from "react";

import { dailyTasks, dayProgress } from "@/lib/daily-status";
import { prettyDate } from "@/lib/date";
import { useStore } from "@/lib/store";
import { streakHistory, streakMessage, streakSummary, type HistoryCell } from "@/lib/streak";
import { STREAK_RULES, normalizeStreak } from "@/lib/tracking-prefs";
import { cn } from "@/lib/utils";

const CELL: Record<HistoryCell["state"], { label: string; mark: string; className: string }> = {
  done: { label: "Completed", mark: "✓", className: "bg-emerald-500 text-white" },
  partial: {
    label: "Partly done",
    mark: "~",
    className: "bg-amber-200 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200",
  },
  missed: {
    label: "Missed",
    mark: "✕",
    className: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  },
  today: {
    label: "Today, in progress",
    mark: "•",
    className: "border-2 border-blue-500 text-blue-600 dark:text-blue-400",
  },
  none: {
    label: "Before you started",
    mark: "",
    className: "bg-gray-100 text-gray-400 dark:bg-zinc-800",
  },
};

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

const streakRuleLabel = (percent: number) =>
  percent === 0
    ? "Any activity"
    : percent === 100
      ? "All tasks of the day"
      : `${percent}% of the day's tasks`;

export function StreakRuleSelect({ className }: { className?: string }) {
  const { state, patchSettings } = useStore();
  const prefs = normalizeStreak(state.settings.streak);
  return (
    <select
      aria-label="What counts as a streak day"
      className={className}
      value={prefs.minPercent}
      onChange={(e) => patchSettings({ streak: { ...prefs, minPercent: Number(e.target.value) } })}
    >
      {STREAK_RULES.map((p) => (
        <option key={p} value={p}>
          {streakRuleLabel(p)}
        </option>
      ))}
    </select>
  );
}

export function StreakPanel() {
  const { state, today } = useStore();
  const { summary, history, progress } = useMemo(
    () => ({
      summary: streakSummary(state, today),
      history: streakHistory(state, 5, today),
      progress: dayProgress(dailyTasks(state, today)),
    }),
    [state, today],
  );
  const stats = [
    { label: "Current streak", value: `🔥 ${days(summary.current)}` },
    { label: "Best streak", value: `🏆 ${days(summary.longest)}` },
    { label: "Today's tasks", value: `✅ ${progress.done}/${progress.total}` },
    { label: "Completion", value: `📊 ${progress.percent}%` },
    { label: "Completed days", value: `${summary.totalDays} total` },
  ];
  // Turns today's cell over once, when the day becomes complete while the page is open.
  const [seen, setSeen] = useState({ qualified: summary.todayQualified, turned: false });
  if (seen.qualified !== summary.todayQualified) {
    setSeen({ qualified: summary.todayQualified, turned: summary.todayQualified });
  }

  return (
    <section aria-label="Daily streak" className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-200">
          Daily streak
        </h2>
        <p className="text-xs font-bold text-purple-700 dark:text-purple-400">
          {streakMessage(summary)}
        </p>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              {s.label}
            </dt>
            <dd className="mt-0.5 text-base font-bold text-gray-900 dark:text-white">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div
            aria-hidden="true"
            className="grid w-fit grid-cols-7 gap-1 text-center text-[10px] font-bold text-gray-500 dark:text-zinc-400"
          >
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} className="w-8">
                {d}
              </span>
            ))}
          </div>
          <ol className="mt-1 grid w-fit grid-cols-7 gap-1" aria-label="Last five weeks">
            {history.map((c) => {
              const label = `${prettyDate(c.day)}: ${CELL[c.state].label}`;
              return (
                <li
                  key={c.day}
                  title={label}
                  aria-label={label}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-md text-xs font-bold",
                    CELL[c.state].className,
                    c.day === today && seen.turned && "turn-over",
                  )}
                >
                  {CELL[c.state].mark}
                </li>
              );
            })}
          </ol>
        </div>
        <label className="text-xs text-gray-500 dark:text-zinc-400">
          A streak day needs
          <StreakRuleSelect className="mt-1 block rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
        </label>
      </div>
    </section>
  );
}
