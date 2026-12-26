import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { trustedNow } from "@/lib/clock";
import {
  HEAT_STEPS,
  activityView,
  heatLevel,
  shiftDay,
  type AllStats,
  type DayCell,
} from "@/lib/coding/stats";
import { PLATFORMS, PLATFORM_LABEL, utcDay, type Platform } from "@/lib/coding/types";
import { prettyDate } from "@/lib/date";
import { Segmented } from "./Segmented";

const RANGES = [
  { id: "3", label: "3 months" },
  { id: "6", label: "6 months" },
  { id: "12", label: "12 months" },
] as const;
type Range = (typeof RANGES)[number]["id"];

const GAP = 3;
const LEFT = 30;
const TOP = 18;
const DAY_NAMES = ["Mon", "", "Wed", "", "Fri", "", ""];

const weekday = (day: string) => (new Date(day).getUTCDay() + 6) % 7;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function firstDay(today: string, months: number): string {
  const d = new Date(today);
  d.setUTCMonth(d.getUTCMonth() - months);
  return shiftDay(utcDay(d.getTime()), 1);
}

function describe(c: DayCell): { head: string; lines: string[] } {
  if (c.count === null) return { head: "No data for this day", lines: [] };
  const parts = PLATFORMS.flatMap((p) => (c.by[p] ? [`${PLATFORM_LABEL[p]} ${c.by[p]}`] : []));
  return {
    head: c.count ? plural(c.count, "submission") : "No submissions",
    lines: [
      ...(parts.length ? [parts.join(", ")] : []),
      ...(c.newlySolved ? [`${plural(c.newlySolved, "new Codeforces problem")} solved`] : []),
    ],
  };
}

export function ActivityHeatmap({ stats }: { stats: AllStats }) {
  const connected = PLATFORMS.filter((p) => stats[p]);
  const [only, setOnly] = useState<"all" | Platform>("all");
  const [range, setRange] = useState<Range>(() => (window.innerWidth < 640 ? "3" : "12"));
  const [at, setAt] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  const today = utcDay(trustedNow());
  const filter = only !== "all" && stats[only] ? only : undefined;
  const view = useMemo(
    () => activityView(stats, firstDay(today, Number(range)), today, filter),
    [stats, today, range, filter],
  );
  useEffect(() => setAt(null), [range, filter]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setWidth(el.clientWidth));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  // The newest weeks matter most when the year is wider than the screen.
  useEffect(() => {
    if (box.current) box.current.scrollLeft = box.current.scrollWidth;
  }, [range, width]);

  const offset = weekday(view.cells[0]!.day);
  const weeks = Math.ceil((view.cells.length + offset) / 7);
  const fit = Math.floor((width - LEFT) / weeks) - GAP;
  const cell = Math.max(11, Math.min(20, fit));
  const pitch = cell + GAP;
  const place = (i: number) => ({
    x: LEFT + Math.floor((i + offset) / 7) * pitch,
    y: TOP + ((i + offset) % 7) * pitch,
  });
  const months = view.cells.flatMap((c, i) =>
    c.day.endsWith("-01") || i === 0
      ? [
          {
            x: place(i).x,
            text: new Date(c.day).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
          },
        ]
      : [],
  );
  const labels = months.filter((m, i) => !months[i + 1] || months[i + 1]!.x - m.x > 26);

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (e.key === "Escape") return setAt(null);
    if (!step) return;
    e.preventDefault();
    const last = view.cells.length - 1;
    setAt((i) => (i === null ? last : Math.min(last, Math.max(0, i + step))));
  };
  const shown = at === null ? undefined : view.cells[at];
  const spot = at === null ? null : place(at);
  const scroll = box.current?.scrollLeft ?? 0;
  const text = shown ? describe(shown) : null;
  const nothing = !view.used.length;

  return (
    <section aria-labelledby="activity-title" className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="activity-title" className="text-lg font-bold">
          Submission activity
        </h2>
        <div className="flex flex-wrap gap-2">
          {connected.length > 1 ? (
            <Segmented
              label="Platform"
              value={filter ?? "all"}
              onChange={setOnly}
              options={[
                { id: "all", label: "Both" },
                ...connected.map((id) => ({ id, label: PLATFORM_LABEL[id] })),
              ]}
            />
          ) : null}
          <Segmented label="Period" value={range} onChange={setRange} options={[...RANGES]} />
        </div>
      </div>

      {view.missing.map(({ platform, why }) => (
        <p
          key={platform}
          className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {why === "hidden"
            ? `This LeetCode account keeps its activity private, so it is not counted here. Make it public in LeetCode's privacy settings, then press Refresh.`
            : `${PLATFORM_LABEL[platform]} did not send its activity, so it is not counted here. Press Refresh to try again.`}
        </p>
      ))}

      <div className="relative mt-4">
        <div
          ref={box}
          className="overflow-x-auto pb-1"
          onScroll={() => setAt(null)}
          hidden={nothing}
        >
          <svg
            width={LEFT + weeks * pitch}
            height={TOP + 7 * pitch}
            role="img"
            tabIndex={0}
            aria-label={`${plural(view.submissions, "submission")} on ${plural(view.activeDays, "day")}. Use the arrow keys to read single days.`}
            className="block rounded-md text-xs outline-none focus-visible:outline-2 focus-visible:-outline-offset-2"
            onKeyDown={onKey}
            onFocus={(e) => {
              if (e.target.matches(":focus-visible")) setAt((i) => i ?? view.cells.length - 1);
            }}
            onBlur={() => setAt(null)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
          >
            {labels.map((m) => (
              <text key={m.x} x={m.x} y={11} fill="var(--color-gray-500)">
                {m.text}
              </text>
            ))}
            {DAY_NAMES.map((d, i) =>
              d ? (
                <text
                  key={d}
                  x={0}
                  y={TOP + i * pitch + cell - 2}
                  fill="var(--color-gray-500)"
                  fontSize={11}
                >
                  {d}
                </text>
              ) : null,
            )}
            {view.cells.map((c, i) => {
              const { x, y } = place(i);
              const known = c.count !== null;
              return (
                <g
                  key={c.day}
                  onPointerEnter={() => setAt(i)}
                  onPointerDown={() => setAt(i)}
                  style={{
                    transform: at === i ? "translateY(-2px)" : undefined,
                    transition: "transform 0.12s ease-out",
                  }}
                >
                  <rect x={x} y={y} width={pitch} height={pitch} fill="transparent" />
                  <rect
                    x={known ? x : x + 0.5}
                    y={known ? y : y + 0.5}
                    width={known ? cell : cell - 1}
                    height={known ? cell : cell - 1}
                    rx={2.5}
                    fill={known ? `var(--heat-${heatLevel(c.count!)})` : "none"}
                    stroke={
                      at === i ? "var(--foreground)" : known ? "none" : "var(--color-gray-300)"
                    }
                    strokeWidth={at === i ? 1.5 : 1}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {text && shown && spot ? (
          <div
            role="status"
            className="pointer-events-none absolute z-10 w-max max-w-56 rounded-lg bg-foreground px-3 py-2 text-xs text-background"
            style={{
              left: Math.min(Math.max(spot.x - scroll - 70, 0), Math.max(0, width - 190)),
              top: spot.y - 10,
              transform: "translateY(-100%)",
            }}
          >
            <p className="text-sm font-bold">{text.head}</p>
            <p>{prettyDate(shown.day)}</p>
            {text.lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
        ) : null}
      </div>

      {nothing ? null : (
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <dl className="flex flex-wrap gap-x-7 gap-y-2 text-sm">
            {[
              ["Submissions", view.submissions],
              ["Active days", view.activeDays],
              ["Best streak", plural(view.bestStreak, "day")],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline gap-1.5">
                <dt className="text-gray-500 dark:text-zinc-400">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div
            className="flex items-center gap-1 text-xs text-gray-500 dark:text-zinc-400"
            aria-label={`Colour steps: 0, ${HEAT_STEPS.join(", ")} or more submissions a day`}
            role="img"
          >
            <span className="mr-1">0</span>
            {[0, 1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className="h-3 w-3 rounded-[2.5px]"
                style={{ background: `var(--heat-${n})` }}
              />
            ))}
            <span className="ml-1">{HEAT_STEPS.at(-1)}+ a day</span>
          </div>
        </div>
      )}

      {nothing ? null : (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-gray-500 dark:text-zinc-400">
            What is counted, and the days as a table
          </summary>
          <p className="mt-2 max-w-prose text-gray-500 dark:text-zinc-400">
            Submissions of any result, because that is the one number both platforms publish per
            day. Days follow UTC, as on LeetCode. An outlined square means that no platform has data
            for that day.
          </p>
          <div className="mt-2 max-h-64 overflow-y-auto">
            <table className="w-full max-w-lg text-left">
              <thead className="text-xs text-gray-500 dark:text-zinc-400">
                <tr>
                  <th className="py-1 font-medium">Day</th>
                  {view.used.map((p) => (
                    <th key={p} className="py-1 text-right font-medium">
                      {PLATFORM_LABEL[p]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {view.cells
                  .filter((c) => c.count)
                  .reverse()
                  .map((c) => (
                    <tr key={c.day} className="border-t border-gray-100 dark:border-zinc-800">
                      <td className="py-1">{prettyDate(c.day)}</td>
                      {view.used.map((p) => (
                        <td key={p} className="py-1 text-right">
                          {c.by[p] ?? 0}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}
