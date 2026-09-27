import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { ItemRow } from "@/components/ItemRow";
import { Bar, Btn, Chip, Empty, Panel, SectionHead, Stat, inputClass } from "@/components/ui/primitives";
import { addDays, isInPlan, isWeekend, prettyDate, todayKey, weekdayName } from "@/lib/date";
import { fmtHours, planForDay, slotMinutes } from "@/lib/plan";
import { dashboardSummary } from "@/lib/stats";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/today")({
  head: () => ({
    meta: [
      { title: "Today's Plan — SDE Prep OS" },
      {
        name: "description",
        content:
          "The generated study plan for today: coding sheet questions, course chapters, core CS topics, project work and revision, with hour logging.",
      },
      { property: "og:title", content: "Today's Plan — SDE Prep OS" },
      { property: "og:description", content: "Your generated study plan and hour log for today." },
    ],
  }),
  component: TodayPage,
});

function TodayPage() {
  const { state, patchDay, logMinutes } = useStore();
  const [day, setDay] = useState(todayKey());
  const plan = planForDay(day, state);
  const summary = dashboardSummary(state, day);
  const slots = state.settings.slots;
  const log = state.days[day] ?? {};

  return (
    <div className="space-y-5">
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">{isWeekend(day) ? "Weekend session" : "Weekday session"}</p>
            <h1 className="text-2xl font-bold tracking-tight">
              {weekdayName(day)}, {prettyDate(day)}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Btn size="sm" variant="outline" onClick={() => setDay(addDays(day, -1))} disabled={!isInPlan(addDays(day, -1))}>
              ← Prev
            </Btn>
            <Btn size="sm" variant="outline" onClick={() => setDay(todayKey())}>
              Today
            </Btn>
            <Btn size="sm" variant="outline" onClick={() => setDay(addDays(day, 1))} disabled={!isInPlan(addDays(day, 1))}>
              Next →
            </Btn>
          </div>
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Target" value={fmtHours(summary.targetToday)} accent="coral" />
        <Stat label="Logged" value={fmtHours(summary.doneToday)} accent="mint" />
        <Stat label="Remaining" value={fmtHours(summary.remainingToday)} accent="sun" />
        <Stat label="Items completed" value={summary.completedToday} accent="grape" />
      </div>

      <Panel className="p-4">
        <SectionHead title="Hour log" sub="Minutes studied per slot. Saves the moment you type." />
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {slots.map((slot) => {
            const target = slotMinutes(slot, day);
            const done = log.minutes?.[slot.key] ?? 0;
            return (
              <div key={slot.key} className="panel-flat p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{slot.label}</span>
                  <Chip accent="ink">target {fmtHours(target)}</Chip>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    className={inputClass}
                    value={done || ""}
                    placeholder="0"
                    onChange={(e) => logMinutes(day, slot.key, Number(e.target.value))}
                  />
                  <span className="font-mono text-xs text-muted-foreground">min</span>
                </div>
                <Bar
                  className="mt-2 h-2"
                  percent={target === 0 ? (done > 0 ? 100 : 0) : (done / target) * 100}
                  accent="mint"
                />
              </div>
            );
          })}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input
            type="number"
            min={0}
            max={100}
            className={inputClass}
            placeholder="Today's marks out of 100"
            value={log.marks ?? ""}
            onChange={(e) =>
              patchDay(day, { marks: e.target.value === "" ? undefined : Number(e.target.value) })
            }
          />
          <input
            className={inputClass}
            placeholder="Day note"
            value={log.note ?? ""}
            onChange={(e) => patchDay(day, { note: e.target.value })}
          />
        </div>
      </Panel>

      <SectionHead
        title="Generated plan"
        sub="Sequential and prerequisite-ordered. Finished work is never reassigned; missed work rolls forward without overloading a day."
      />
      {plan.length === 0 ? (
        <Empty>No assignments for this date.</Empty>
      ) : (
        <div className="space-y-4">
          {plan.map((entry) => (
            <div key={entry.track.key} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Chip accent={entry.track.accent}>{entry.track.label}</Chip>
                <span className="font-mono text-[0.7rem] text-muted-foreground">
                  {entry.items.length} {entry.track.unit}
                </span>
                {entry.adjusted ? <Chip accent="sun">rescheduled</Chip> : null}
              </div>
              {entry.items.map((item) => (
                <ItemRow key={item.id} track={entry.track} item={item} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
