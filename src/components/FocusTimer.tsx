import { Pause, Play } from "lucide-react";
import { useState } from "react";

import { Segmented } from "@/components/coding/Segmented";
import { blueBtn, softBtn } from "@/components/ui/primitives";
import { FOCUS_LENGTHS, FOCUS_SLOT, focusClock } from "@/lib/focus";
import type { TodayTask } from "@/lib/plan";
import { useStore } from "@/lib/store";
import type { useFocus } from "@/lib/use-focus";
import { cn } from "@/lib/utils";

const button = "press inline-flex h-10 items-center justify-center gap-1.5 px-4 text-xs font-bold";

/** Study one of today's tasks for a set time. The minutes are saved; the task is never ticked by itself. */
export function FocusTimer({
  day,
  tasks,
  isDone,
  timer,
}: {
  day: string;
  tasks: TodayTask[];
  isDone: (task: TodayTask) => boolean;
  timer: ReturnType<typeof useFocus>;
}) {
  const { state, setItemStatus } = useStore();
  const [choice, setChoice] = useState("");
  const [length, setLength] = useState<string>("25");
  const { focus, running, left, result } = timer;
  const open = tasks.filter((t) => !isDone(t));
  const chosen = open.find((t) => t.id === choice) ?? open[0];
  const today = state.days[day]?.minutes?.[FOCUS_SLOT] ?? 0;
  const ended = result ? tasks.find((t) => t.id === result.taskId) : undefined;

  return (
    <section aria-labelledby="focus-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="focus-title"
          className="text-[11px] font-bold tracking-wider text-gray-500 uppercase dark:text-zinc-400"
        >
          Focus timer
        </h2>
        {today ? (
          <span className="font-mono text-xs text-gray-500 dark:text-zinc-400">
            {today} min today
          </span>
        ) : null}
      </div>

      {focus ? (
        <div className="mt-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p
              role="timer"
              aria-label="Time left"
              className="font-mono text-4xl leading-none font-bold tabular-nums sm:text-5xl"
            >
              {focusClock(left)}
            </p>
            <div className="flex gap-1.5">
              <button
                type="button"
                className={cn(running ? softBtn : blueBtn, button)}
                onClick={running ? timer.pause : timer.resume}
              >
                {running ? (
                  <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                {running ? "Pause" : "Continue"}
                <span className="sr-only"> timer</span>
              </button>
              <button type="button" className={cn(softBtn, button)} onClick={timer.finish}>
                End and save
              </button>
            </div>
          </div>
          <p className="mt-2 truncate text-sm font-bold text-gray-800 dark:text-zinc-100">
            {focus.title}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-700">
            <div
              className="h-full rounded-full bg-amber-400 transition-[width] duration-1000 ease-linear"
              style={{ width: `${(1 - left / focus.total) * 100}%` }}
            />
          </div>
        </div>
      ) : result ? (
        <div className="mt-2" role="status">
          <p className="text-base font-bold text-gray-900 dark:text-white">
            {result.minutes} {result.minutes === 1 ? "minute" : "minutes"} saved
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ended && !isDone(ended) ? (
              <button
                type="button"
                className={cn(blueBtn, button)}
                onClick={() => {
                  setItemStatus(ended.trackKey, ended.originalItemId, "Solved");
                  timer.dismiss();
                }}
              >
                Mark task finished
              </button>
            ) : null}
            <button type="button" className={cn(softBtn, button)} onClick={timer.dismiss}>
              {ended && !isDone(ended) ? "Not finished yet" : "Set a new timer"}
            </button>
          </div>
        </div>
      ) : chosen ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select
            aria-label="Task to focus on"
            value={chosen.id}
            onChange={(e) => setChoice(e.target.value)}
            className="h-10 min-w-0 flex-[1_1_100%] cursor-pointer truncate rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          >
            {open.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <Segmented
            label="Length in minutes"
            value={length}
            onChange={setLength}
            options={FOCUS_LENGTHS.map((n) => ({ id: `${n}`, label: `${n} min` }))}
          />
          <button
            type="button"
            disabled={!timer.ready}
            className={cn(blueBtn, button, "flex-1 disabled:opacity-50 sm:flex-none")}
            onClick={() =>
              timer.start({ day, taskId: chosen.id, title: chosen.title }, Number(length))
            }
          >
            <Play aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
            Start
          </button>
        </div>
      ) : (
        <p className="mt-1 text-sm text-gray-600 dark:text-zinc-300">
          Nothing left to focus on today.
        </p>
      )}
    </section>
  );
}
