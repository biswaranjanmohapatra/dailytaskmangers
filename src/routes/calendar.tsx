import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Btn, Chip, Panel, SectionHead } from "@/components/ui/primitives";
import { ALL_DAYS, PLAN_MONTHS, monthLabel, parseKey, prettyDate, todayKey } from "@/lib/date";
import { dayTargetMinutes, fmtHours } from "@/lib/plan";
import { completionsByDay, loggedMinutes } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar - SDE Prep OS" },
      {
        name: "description",
        content:
          "Month calendar of study history: hours logged, items completed and missed days across the plan.",
      },
      { property: "og:title", content: "Calendar - SDE Prep OS" },
      {
        property: "og:description",
        content: "Study history month by month, with hours and completions.",
      },
    ],
  }),
  component: CalendarPage,
});

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function CalendarPage() {
  const { state } = useStore();
  const today = todayKey();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const byDay = completionsByDay(state);

  const days = ALL_DAYS.filter((d) => d.startsWith(month));
  const first = days[0] ?? `${month}-01`;
  const offset = (parseKey(first).getDay() + 6) % 7;
  const log = state.days[selected] ?? {};

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">History</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Calendar</h1>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PLAN_MONTHS.map((m) => (
            <Btn
              key={m}
              size="sm"
              variant={m === month ? "accent" : "outline"}
              onClick={() => setMonth(m)}
            >
              {monthLabel(`${m}-01`)}
            </Btn>
          ))}
        </div>
      </Panel>

      <Panel className="p-4">
        <SectionHead title={monthLabel(`${month}-01`)} />
        <div key={month} className="pop-in mt-3 grid grid-cols-7 gap-1.5">
          {WEEK.map((w) => (
            <span key={w} className="eyebrow text-center">
              {w}
            </span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={`pad-${i}`} />
          ))}
          {days.map((day) => {
            const completed = byDay[day] ?? 0;
            const minutes = loggedMinutes(state, day);
            const past = day < today;
            const missed = past && completed === 0 && minutes === 0;
            return (
              <button
                key={day}
                type="button"
                aria-pressed={day === selected}
                aria-label={`${prettyDate(day)}: ${completed} completed${minutes ? `, ${fmtHours(minutes)} logged` : ""}`}
                onClick={() => setSelected(day)}
                className={cn(
                  "press cursor-pointer rounded-lg border border-border p-1.5 text-left",
                  day === selected && "ring-2 ring-ring",
                  day === today
                    ? "border-primary bg-primary text-primary-foreground"
                    : completed > 0 || minutes > 0
                      ? "bg-mint text-mint-foreground"
                      : missed
                        ? "bg-muted"
                        : "bg-card",
                )}
              >
                <span className="block text-sm font-bold">{Number(day.slice(8))}</span>
                <span className="block text-xs leading-tight">
                  {completed > 0 ? `✓${completed}` : missed ? "-" : ""}
                </span>
                <span className="block text-xs leading-tight max-sm:hidden">
                  {minutes > 0 ? fmtHours(minutes) : ""}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel className="p-4">
        <SectionHead title={prettyDate(selected)} sub="Day detail" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Chip accent="mint">✓ {byDay[selected] ?? 0} completed</Chip>
          <Chip accent="sky">{fmtHours(loggedMinutes(state, selected))} logged</Chip>
          <Chip accent="coral">
            target {fmtHours(dayTargetMinutes(state.settings.slots, selected))}
          </Chip>
          {log.marks !== undefined ? <Chip accent="grape">{log.marks} marks</Chip> : null}
        </div>
        {log.note ? <p className="mt-2 text-sm">{log.note}</p> : null}
      </Panel>
    </div>
  );
}
