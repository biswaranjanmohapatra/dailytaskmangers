import { useMemo, useState } from "react";

import { dailyTasks, dayProgress } from "@/lib/daily-status";
import { prettyDate } from "@/lib/date";
import { useStore } from "@/lib/store";
import { streakHistory, streakMessage, streakSummary, type HistoryCell } from "@/lib/streak";
import { STREAK_RULES, normalizeStreak } from "@/lib/tracking-prefs";
import { cn } from "@/lib/utils";

const CELL: Record<HistoryCell["state"], { label: string; mark: string; className: string }> = {
  done: { label: "Completed", mark: "✓", className: "bg-done text-done-foreground" },
  partial: {
    label: "Partly done",
    mark: "~",
    className: "bg-amber-200 text-amber-950 dark:bg-amber-900/70 dark:text-amber-100",
  },
  missed: {
    label: "Missed",
    mark: "✕",
    className: "border border-gray-300 text-gray-500 dark:border-zinc-600 dark:text-zinc-400",
  },
  today: {
    label: "Today, in progress",
    mark: "•",
    className: "border-2 border-primary text-primary",
  },
  none: { label: "Before you started", mark: "", className: "bg-muted" },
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
    { label: "Current streak", value: days(summary.current) },
    { label: "Best streak", value: days(summary.longest) },
    { label: "Today's tasks", value: `${progress.done}/${progress.total}` },
    { label: "Completion", value: `${progress.percent}%` },
    { label: "Completed days", value: `${summary.totalDays} total` },
  ];
  // Turns today's cell over once, when the day becomes complete while the page is open.
  const [seen, setSeen] = useState({ qualified: summary.todayQualified, turned: false });
  if (seen.qualified !== summary.todayQualified) {
    setSeen({ qualified: summary.todayQualified, turned: summary.todayQualified });
  }

  return (
    <section aria-label="Daily streak" className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold">Daily streak</h2>
        <p className="text-sm text-muted-foreground">{streakMessage(summary)}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <div>
          <div
            aria-hidden="true"
            className="grid w-fit grid-cols-7 gap-1 text-center text-xs text-muted-foreground"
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

        <div className="min-w-0 flex-1 basis-64">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 xl:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-xs font-medium text-muted-foreground">{s.label}</dt>
                <dd className="mt-0.5 text-xl font-bold tracking-tight">{s.value}</dd>
              </div>
            ))}
          </dl>
          <label className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            A streak day needs
            <StreakRuleSelect className="rounded-lg border border-input bg-card px-3 py-2 text-sm font-medium text-foreground" />
          </label>
        </div>
      </div>
    </section>
  );
}
