import { useMemo, useState } from "react";

import { addDays, isValidDateKey, localDateKey, planEndFor, prettyDate } from "@/lib/date";
import { DEFAULT_HOURS, HOUR_CHOICES, ROADMAP_PHASES, hoursLabel } from "@/lib/roadmap";
import { APP_NAME } from "@/lib/brand";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const PRESETS = [
  { id: "steady", label: "Steady", weekday: 180, weekend: 240, note: "3 h weekdays · 4 h weekends" },
  { id: "standard", label: "Standard", weekday: 240, weekend: 300, note: "4 h weekdays · 5 h weekends" },
  { id: "intensive", label: "Intensive", weekday: 300, weekend: 360, note: "5 h weekdays · 6 h weekends" },
] as const;

/** First-run screen: choose a start date and daily hours, then generate the 180-day roadmap. */
export function Onboarding() {
  const { completeOnboarding } = useStore();
  const today = useMemo(() => localDateKey(), []);
  const [startDate, setStartDate] = useState(today);
  const [weekday, setWeekday] = useState<number>(DEFAULT_HOURS.weekdayMinutes);
  const [weekend, setWeekend] = useState<number>(DEFAULT_HOURS.weekendMinutes);
  const [error, setError] = useState<string | null>(null);

  const valid = isValidDateKey(startDate);
  const endDate = valid ? planEndFor(startDate) : null;
  const minDate = addDays(today, -30);
  const maxDate = addDays(today, 90);
  const preset = PRESETS.find((p) => p.weekday === weekday && p.weekend === weekend);

  const submit = () => {
    if (!valid) {
      setError("Choose a valid start date.");
      return;
    }
    const result = completeOnboarding({ startDate, hours: { weekdayMinutes: weekday, weekendMinutes: weekend } });
    if (!result.ok) setError(result.error);
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 text-gray-900 dark:bg-zinc-950 dark:text-zinc-100">
      <main className="mx-auto max-w-3xl space-y-6">
        <header>
          <p className="text-[11px] font-bold tracking-wider text-blue-700 uppercase dark:text-blue-400">
            {APP_NAME}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Plan your 180-day SDE preparation</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-zinc-400">
            Pick a start date and how much time you can study. The app builds a day-by-day roadmap -
            Java, DSA, SQL, OS, DBMS and networking - with real dates, weekly revision and a
            catch-up buffer. Day 1 is the date you choose; it never restarts when you log in,
            refresh or reopen the app.
          </p>
        </header>

        <section
          aria-labelledby="ob-when"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <h2 id="ob-when" className="text-sm font-bold">
            1. Start date
          </h2>
          <div className="mt-3 flex flex-wrap items-end gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Day 1</span>
              <input
                type="date"
                value={startDate}
                min={minDate}
                max={maxDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 block rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>
            <div className="text-sm">
              <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Day 180</span>
              <p className="mt-1 py-2 font-semibold">{endDate ? prettyDate(endDate) : "-"}</p>
            </div>
            {startDate !== today && valid && (
              <button
                type="button"
                onClick={() => setStartDate(today)}
                className="cursor-pointer rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                Use today ({prettyDate(today)})
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-zinc-500">
            Defaults to today in your device&apos;s time zone.
          </p>
        </section>

        <section
          aria-labelledby="ob-hours"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <h2 id="ob-hours" className="text-sm font-bold">
            2. Study time
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="ob-hours">
            {PRESETS.map((p) => {
              const active = preset?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setWeekday(p.weekday);
                    setWeekend(p.weekend);
                  }}
                  className={cn(
                    "cursor-pointer rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                    active
                      ? "border-blue-600 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/30"
                      : "border-gray-200 hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-800",
                  )}
                >
                  <span className="block text-sm font-bold">{p.label}</span>
                  <span className="block text-xs text-gray-600 dark:text-zinc-400">{p.note}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
                Weekdays (Mon–Fri)
              </span>
              <select
                value={weekday}
                onChange={(e) => setWeekday(Number(e.target.value))}
                className="mt-1 block rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold dark:border-zinc-700 dark:bg-zinc-800"
              >
                {HOUR_CHOICES.map((m) => (
                  <option key={m} value={m}>
                    {hoursLabel(m)} a day
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
                Weekends (Sat–Sun)
              </span>
              <select
                value={weekend}
                onChange={(e) => setWeekend(Number(e.target.value))}
                className="mt-1 block rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold dark:border-zinc-700 dark:bg-zinc-800"
              >
                {HOUR_CHOICES.map((m) => (
                  <option key={m} value={m}>
                    {hoursLabel(m)} a day
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-zinc-500">
            You can change this later in Settings; days that are already behind you are never
            rewritten.
          </p>
        </section>

        <section
          aria-labelledby="ob-phases"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <h2 id="ob-phases" className="text-sm font-bold">
            What the 180 days look like
          </h2>
          <ol className="mt-3 space-y-2">
            {ROADMAP_PHASES.map((p) => (
              <li key={p.n} className="rounded-xl border border-gray-100 p-3 dark:border-zinc-800">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold">
                    Phase {p.n} · {p.name}
                  </span>
                  <span className="font-mono text-[11px] text-gray-500 dark:text-zinc-500">
                    Days {p.from}–{p.to}
                    {valid ? ` · ${prettyDate(addDays(startDate, p.from - 1))} → ${prettyDate(addDays(startDate, p.to - 1))}` : ""}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-600 dark:text-zinc-400">{p.focus.join(" · ")}</p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-gray-500 dark:text-zinc-500">
            Saturdays are for weekly revision and practice, Sundays for review and catch-up.
            Topics follow a dependency order, but nothing is ever locked - you can open or complete
            anything at any time.
          </p>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={submit}
            disabled={!valid}
            className="cursor-pointer rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50"
          >
            Start my 180-day roadmap
          </button>
          {error && (
            <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
        </div>

        <p className="text-xs text-gray-500 dark:text-zinc-500">
          There is no account or sign-in. Your plan and progress are saved in this browser only
          (local storage) and are not synced to other devices - use Settings → Export to keep a
          copy.
        </p>
      </main>
    </div>
  );
}
