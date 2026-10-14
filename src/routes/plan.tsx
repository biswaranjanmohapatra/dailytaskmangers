import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Bar, Btn, Chip, Panel, SectionHead } from "@/components/ui/primitives";
import {
  ALL_DAYS,
  PLAN_MONTHS,
  TOTAL_DAYS,
  TOTAL_WEEKS,
  dayNumber,
  isWeekend,
  monthLabel,
  prettyDate,
  todayKey,
  weekdayName,
} from "@/lib/date";
import {
  DAILY_TRACK_KEYS,
  aptitudeTrackFor,
  baseSlice,
  dayTargetMinutes,
  fmtHours,
} from "@/lib/plan";
import { countOn } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { TRACKS } from "@/lib/tracks";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "6-Month Plan — SDE Prep OS" },
      {
        name: "description",
        content:
          "The full day-by-day plan from 28 September 2026 to 28 March 2027, with every sheet question, chapter and topic distributed in order.",
      },
      { property: "og:title", content: "6-Month Plan — SDE Prep OS" },
      {
        property: "og:description",
        content: "Every day of the six-month preparation plan, laid out in order.",
      },
    ],
  }),
  component: PlanPage,
});

const dailyTracks = DAILY_TRACK_KEYS.map((k) => TRACKS.find((t) => t.key === k)!);

function PlanPage() {
  const { state } = useStore();
  const today = todayKey();
  const [month, setMonth] = useState(today.slice(0, 7));

  const days = useMemo(() => ALL_DAYS.filter((d) => d.startsWith(month)), [month]);

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">28 Sep 2026 → 28 Mar 2027</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">The 6-month plan</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {TOTAL_DAYS} days · {TOTAL_WEEKS} weeks · {PLAN_MONTHS.length} months. Curriculum is
          divided in prerequisite order, so each day continues exactly where the previous day
          stopped.
        </p>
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

      <SectionHead
        title={monthLabel(`${month}-01`)}
        sub="Scheduled work for each day of the month."
      />
      <div className="space-y-3">
        {days.map((day) => {
          const target = dayTargetMinutes(state.settings.slots, day);
          const done = countOn(state, day);
          return (
            <Panel key={day} className={day === today ? "border-4 p-4" : "p-4"}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Chip accent={day === today ? "coral" : "ink"}>Day {dayNumber(day)}</Chip>
                  <span className="text-sm font-bold">
                    {weekdayName(day)}, {prettyDate(day)}
                  </span>
                  <Chip accent={isWeekend(day) ? "grape" : "sky"}>
                    {isWeekend(day) ? "Weekend" : "Weekday"} · {fmtHours(target)}
                  </Chip>
                  {done > 0 ? <Chip accent="mint">✓ {done} completed</Chip> : null}
                </div>
                <Link
                  to="/today"
                  className="press rounded-lg border-2 border-border bg-card px-2.5 py-1 text-xs font-bold shadow-hard-sm"
                >
                  Open day →
                </Link>
              </div>
              <div className="mt-2.5 grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
                {dailyTracks.map((track) => {
                  const items = baseSlice(track, day);
                  if (items.length === 0) return null;
                  return (
                    <div key={track.key} className="panel-flat p-2">
                      <Chip accent={track.accent}>{track.label}</Chip>
                      <ul className="mt-1 space-y-0.5">
                        {items.map((i) => (
                          <li key={i.id} className="font-mono text-[0.7rem] leading-snug">
                            #{i.index} {i.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                {(() => {
                  const apt = TRACKS.find((t) => t.key === aptitudeTrackFor(day))!;
                  const item = apt.items[Math.floor((dayNumber(day) - 1) / 3) % apt.items.length]!;
                  return (
                    <div className="panel-flat p-2">
                      <Chip accent={apt.accent}>{apt.label}</Chip>
                      <p className="mt-1 font-mono text-[0.7rem]">
                        #{item.index} {item.name}
                      </p>
                    </div>
                  );
                })()}
              </div>
              <Bar
                className="mt-2.5 h-2"
                percent={(dayNumber(day) / TOTAL_DAYS) * 100}
                accent="grape"
              />
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
