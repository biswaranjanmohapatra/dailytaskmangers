import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { DayStack } from "@/components/DayStack";
import { StreakPanel } from "@/components/StreakPanel";
import { TaskTable } from "@/components/TaskTable";
import { Btn, inputClass } from "@/components/ui/primitives";
import { addDays, isInPlan, isWeekend, prettyDate, todayKey, weekdayName } from "@/lib/date";
import { getDailyTargetHours, getTodayPlanForDate } from "@/lib/plan";
import { useStore } from "@/lib/store";
import { isDoneStatus } from "@/lib/tracks";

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
  const log = state.days[day] ?? {};

  const finished = tasks.filter((t) =>
    isDoneStatus(state.items[t.trackKey]?.[t.originalItemId]?.status),
  );
  const doneHours = (finished.reduce((n, t) => n + t.minutes, 0) / 60).toFixed(1);
  const allDone = tasks.length > 0 && finished.length === tasks.length;
  const isToday = day === todayKey();

  return (
    <div className="space-y-5">
      <header className="panel flex items-center justify-between gap-4 p-4 sm:px-6 sm:py-5">
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-4xl">
            {weekdayName(day)}, {prettyDate(day)}
          </h1>
          <p className="mt-2 text-base font-semibold" aria-live="polite">
            {allDone
              ? `All ${tasks.length} tasks finished. Well done.`
              : `${finished.length} of ${tasks.length} tasks finished`}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {doneHours} of {targetHours} hours, {isWeekend(day) ? "weekend" : "weekday"} plan
          </p>
          <div className="mt-4 flex gap-1.5">
            <Btn
              variant="outline"
              size="sm"
              title="Previous day"
              disabled={!isInPlan(addDays(day, -1))}
              onClick={() => setDay(addDays(day, -1))}
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              <span className="max-sm:sr-only">Previous</span>
            </Btn>
            <Btn
              size="sm"
              variant={isToday ? "outline" : "solid"}
              disabled={isToday}
              onClick={() => setDay(todayKey())}
            >
              Today
            </Btn>
            <Btn
              variant="outline"
              size="sm"
              title="Next day"
              disabled={!isInPlan(addDays(day, 1))}
              onClick={() => setDay(addDays(day, 1))}
            >
              <span className="max-sm:sr-only">Next</span>
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </Btn>
          </div>
        </div>
        <DayStack
          key={day}
          done={finished.length}
          total={tasks.length}
          className="max-[380px]:-mr-4 sm:mr-6"
        />
      </header>

      <section aria-labelledby="tasks-title">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 px-1">
          <h2 id="tasks-title" className="text-lg font-bold">
            {isToday ? "Today's tasks" : "Tasks"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Unfinished tasks move to the next day by themselves.
          </p>
        </div>
        <TaskTable tasks={tasks} />
      </section>

      <StreakPanel />

      <section aria-labelledby="log-title" className="panel p-4 sm:p-5">
        <h2 id="log-title" className="text-lg font-bold">
          Session log
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr]">
          <label className="block text-sm font-medium">
            Self marks, out of 100
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              className={`${inputClass} mt-1`}
              value={log.marks ?? ""}
              onChange={(e) =>
                patchDay(day, { marks: e.target.value === "" ? undefined : Number(e.target.value) })
              }
            />
          </label>
          <label className="block text-sm font-medium">
            Notes and observations
            <input
              className={`${inputClass} mt-1`}
              value={log.note ?? ""}
              onChange={(e) => patchDay(day, { note: e.target.value })}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
