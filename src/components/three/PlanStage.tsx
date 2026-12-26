import { lazy, useMemo, useState } from "react";

import { prettyDate } from "@/lib/date";
import { PLAN_DAY_LABEL, planDays, type PlanDay } from "@/lib/plan-days";
import type { AppState } from "@/lib/store";
import { Stage3D } from "./Stage3D";

const Scene = lazy(() => import("./PlanCityScene"));

const COLOR: Record<PlanDay["state"], string> = {
  done: "var(--done)",
  partial: "var(--day-partial)",
  missed: "var(--day-missed)",
  today: "var(--stage)",
  ahead: "var(--day-ahead)",
};
const STATES = Object.keys(PLAN_DAY_LABEL) as PlanDay["state"][];

/** Until the 3D picture is there, and instead of it: the same days as a flat calendar. */
function Calendar({ days }: { days: PlanDay[] }) {
  const offset = days[0] ? (new Date(`${days[0].day}T00:00:00Z`).getUTCDay() + 6) % 7 : 0;
  return (
    <div
      aria-hidden="true"
      className="grid w-full max-w-3xl grid-flow-col grid-rows-7 gap-[3px] px-4"
    >
      {Array.from({ length: offset }, (_, i) => (
        <span key={i} />
      ))}
      {days.map((d) => (
        <span
          key={d.day}
          className="aspect-square rounded-[3px] border border-black/5 dark:border-white/5"
          style={{ background: COLOR[d.state] }}
        />
      ))}
    </div>
  );
}

/** The whole plan as a small city: one building for each day. */
export function PlanStage({ state, today }: { state: AppState; today: string }) {
  const days = useMemo(() => planDays(state, today), [state, today]);
  const [active, setActive] = useState<string | null>(null);
  const shown = days.find((d) => d.day === active);
  const tally = STATES.map((s) => ({ state: s, n: days.filter((d) => d.state === s).length }));
  return (
    <div>
      <Stage3D
        scene={Scene}
        data={days}
        active={active}
        onActive={setActive}
        still={<Calendar days={days} />}
        className="h-[19rem] sm:h-[24rem]"
      />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-2 pb-4 text-xs sm:px-6">
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-gray-600 dark:text-zinc-300">
          {tally.map(({ state: s, n }) => (
            <li key={s} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-[3px] border border-black/10 dark:border-white/10"
                style={{ background: COLOR[s] }}
              />
              {PLAN_DAY_LABEL[s]}
              {s === "today" ? null : <strong className="font-mono">{n}</strong>}
            </li>
          ))}
        </ul>
        <p className="font-semibold text-gray-500 dark:text-zinc-400">
          {shown
            ? `${prettyDate(shown.day)}: ${PLAN_DAY_LABEL[shown.state].toLowerCase()}${shown.count ? `, ${shown.count} finished` : ""}`
            : "One building for each day; the taller, the more you finished."}
        </p>
      </div>
    </div>
  );
}
