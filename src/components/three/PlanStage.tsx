import { Play, Square } from "lucide-react";
import { lazy, useEffect, useMemo, useState } from "react";

import { blueBtn } from "@/components/ui/primitives";
import { prettyDate } from "@/lib/date";
import { PLAN_DAY_LABEL, planDays, type PlanDay } from "@/lib/plan-days";
import type { AppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MoonRoute } from "../moon/MoonRoute";
import type { CityData } from "./PlanCityScene";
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

/** The replay takes this long for the whole way, but a short plan is not dragged out. */
const REPLAY_MS = 9000;
const DAY_MS = 220;

/** The whole plan as a small city: one building for each day, and a replay of how it was built. */
export function PlanStage({ state, today }: { state: AppState; today: string }) {
  const days = useMemo(() => planDays(state, today), [state, today]);
  const [active, setActive] = useState<string | null>(null);
  const now = days.filter((d) => d.day <= today).length - 1;
  /** The day the replay has reached; null when the plan is shown as it is. */
  const [at, setAt] = useState<number | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const pace = Math.min(DAY_MS, REPLAY_MS / Math.max(1, now));
    let [frame, from, day] = [0, 0, 0];
    const tick = (time: number) => {
      from ||= time;
      const next = Math.floor((time - from) / pace);
      if (next > now) {
        setRunning(false);
        setAt(null);
        return;
      }
      if (next !== day) setAt((day = next));
      frame = requestAnimationFrame(tick);
    };
    setAt(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, now]);

  const data = useMemo<CityData>(
    () => ({
      replay: at,
      days:
        at === null ? days : days.map((d, i) => (i > at ? { ...d, state: "ahead", count: 0 } : d)),
    }),
    [days, at],
  );
  const shown = data.days.find((d) => d.day === active) ?? (at === null ? null : data.days[at]);
  const tally = STATES.map((s) => ({ state: s, n: data.days.filter((d) => d.state === s).length }));
  const says = (d: PlanDay) =>
    `${prettyDate(d.day)}: ${PLAN_DAY_LABEL[d.state].toLowerCase()}${d.count ? `, ${d.count} finished` : ""}`;

  return (
    <>
      <MoonRoute days={days} index={Math.max(0, at ?? now)} />
      <Stage3D
        scene={Scene}
        title="Your plan"
        data={data}
        active={active}
        onActive={setActive}
        still={<Calendar days={data.days} />}
        className="h-[23rem] sm:h-[30rem] lg:h-[36rem]"
      >
        <div className="space-y-3 px-4 pt-3 pb-4 sm:px-6">
          {now > 0 ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                className={cn(
                  blueBtn,
                  "press inline-flex h-9 items-center gap-1.5 px-3.5 text-xs font-bold",
                )}
                onClick={() => {
                  if (running) setAt(null);
                  setRunning(!running);
                }}
              >
                {running ? (
                  <Square aria-hidden="true" className="h-3 w-3 fill-current" />
                ) : (
                  <Play aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
                )}
                {running ? "Stop replay" : "Replay my plan"}
              </button>
              <input
                type="range"
                min={0}
                max={now}
                value={at ?? now}
                aria-label="Go to a day of the plan"
                aria-valuetext={says(data.days[at ?? now]!)}
                onChange={(e) => {
                  const day = Number(e.target.value);
                  setRunning(false);
                  setAt(day === now ? null : day);
                }}
                className="h-9 min-w-40 cursor-pointer accent-blue-600 max-sm:order-1 max-sm:w-full sm:flex-1"
              />
              <span className="ml-auto text-right tabular-nums sm:w-20 font-mono text-sm font-bold text-gray-900 dark:text-white">
                Day {(at ?? now) + 1}
              </span>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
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
            <p className="font-semibold max-sm:min-h-8 text-gray-500 dark:text-zinc-400">
              {shown
                ? says(shown)
                : "One building for each day; the taller, the more you finished."}
            </p>
          </div>
        </div>
      </Stage3D>
    </>
  );
}
