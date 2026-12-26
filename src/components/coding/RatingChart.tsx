import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { PLATFORM_LABEL, utcDay, type PlatformStats, type RatingPoint } from "@/lib/coding/types";
import { prettyDate } from "@/lib/date";

const HEIGHT = 190;
const PAD = { left: 42, right: 16, top: 14, bottom: 24 };

function ticksFor(low: number, high: number): number[] {
  const step = [25, 50, 100, 200, 250, 500, 1000].find((s) => (high - low) / s <= 4) ?? 2000;
  const first = Math.floor(low / step) * step;
  const out = [first];
  while (out.at(-1)! < high) out.push(out.at(-1)! + step);
  return out;
}

function Line({ history, platform }: { history: RatingPoint[]; platform: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setWidth(el.clientWidth));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const values = history.map((h) => h.rating);
  const ticks = ticksFor(Math.min(...values), Math.max(...values));
  const [low, high] = [ticks[0]!, ticks.at(-1)! === ticks[0] ? ticks[0]! + 1 : ticks.at(-1)!];
  const [start, end] = [history[0]!.at, history.at(-1)!.at];
  const x = (t: number) =>
    end === start
      ? (PAD.left + width - PAD.right) / 2
      : PAD.left + ((t - start) / (end - start)) * (width - PAD.left - PAD.right);
  const y = (v: number) =>
    HEIGHT - PAD.bottom - ((v - low) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);
  const path = history
    .map((h, i) => `${i ? "L" : "M"}${x(h.at).toFixed(1)},${y(h.rating).toFixed(1)}`)
    .join("");
  const nearest = (px: number) =>
    history.reduce(
      (best, h, i) => (Math.abs(x(h.at) - px) < Math.abs(x(history[best]!.at) - px) ? i : best),
      0,
    );
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === "Escape") return setAt(null);
    if (!step) return;
    e.preventDefault();
    setAt((i) => Math.min(history.length - 1, Math.max(0, (i ?? history.length) + step)));
  };
  const shown = at === null ? undefined : history[at];
  const last = history.at(-1)!;
  const month = (t: number) =>
    new Date(t).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div ref={box} className="relative mt-3" style={{ height: HEIGHT }}>
      {width ? (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          tabIndex={0}
          aria-label={`Rating after each of ${history.length} contests, now ${last.rating}. Use the left and right arrow keys to read them.`}
          className="block touch-pan-y rounded-md text-[11px] tabular-nums outline-none focus-visible:outline-2 focus-visible:-outline-offset-2"
          onPointerMove={(e) =>
            setAt(nearest(e.clientX - e.currentTarget.getBoundingClientRect().left))
          }
          onPointerDown={(e) =>
            setAt(nearest(e.clientX - e.currentTarget.getBoundingClientRect().left))
          }
          onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
          onKeyDown={onKey}
          onBlur={() => setAt(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--color-gray-300)"
              />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fill="var(--color-gray-500)">
                {t.toLocaleString("en-US")}
              </text>
            </g>
          ))}
          <text x={PAD.left} y={HEIGHT - 6} fill="var(--color-gray-500)">
            {month(start)}
          </text>
          {end !== start ? (
            <text
              x={width - PAD.right}
              y={HEIGHT - 6}
              textAnchor="end"
              fill="var(--color-gray-500)"
            >
              {month(end)}
            </text>
          ) : null}
          {shown ? (
            <line
              x1={x(shown.at)}
              x2={x(shown.at)}
              y1={PAD.top}
              y2={HEIGHT - PAD.bottom}
              stroke="var(--color-gray-500)"
            />
          ) : null}
          <path
            d={path}
            pathLength={1}
            className="rating-line"
            fill="none"
            stroke={`var(--${platform})`}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {[last, ...(shown && shown !== last ? [shown] : [])].map((h) => (
            <circle
              key={h.at}
              cx={x(h.at)}
              cy={y(h.rating)}
              r={5}
              fill={`var(--${platform})`}
              stroke="var(--card)"
              strokeWidth={2}
            />
          ))}
        </svg>
      ) : null}
      {shown ? (
        <div
          role="status"
          className="pointer-events-none absolute top-0 z-10 w-48 rounded-lg bg-foreground px-3 py-2 text-xs text-background"
          style={{
            left: Math.min(
              Math.max(x(shown.at) + (x(shown.at) > width / 2 ? -204 : 12), 0),
              Math.max(0, width - 192),
            ),
          }}
        >
          <p className="text-sm font-bold">{shown.rating}</p>
          <p className="break-words">{shown.contest}</p>
          <p>
            {prettyDate(utcDay(shown.at))}
            {shown.rank ? `, rank ${shown.rank.toLocaleString("en-US")}` : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function RatingPanel({ stats }: { stats: PlatformStats }) {
  const { platform, contests } = stats;
  const id = `rating-${platform}`;
  if (contests.state !== "ok") {
    return (
      <section aria-labelledby={id} className="card p-4 sm:p-5">
        <h2 id={id} className="text-lg font-bold">
          {PLATFORM_LABEL[platform]} rating
        </h2>
        <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">
          {PLATFORM_LABEL[platform]} did not send its contest results. Press Refresh to try again.
        </p>
      </section>
    );
  }
  const c = contests.data;
  const rated = c.rating !== null;
  return (
    <section aria-labelledby={id} className="card p-4 sm:p-5">
      <h2 id={id} className="text-lg font-bold">
        {PLATFORM_LABEL[platform]} rating
      </h2>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p className="text-3xl font-bold tracking-tight">
          {c.rating ?? "Unrated"}
          {c.title && rated ? (
            <span className="ml-2 text-sm font-medium tracking-normal text-gray-500 dark:text-zinc-400">
              {capital(c.title)}
            </span>
          ) : null}
        </p>
        {rated ? (
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            Highest {c.best ?? c.rating}
            {c.bestTitle && c.bestTitle !== c.title ? ` (${c.bestTitle})` : ""}, {c.rated} rated{" "}
            {c.rated === 1 ? "contest" : "contests"}
          </p>
        ) : null}
      </div>
      {c.history.length ? (
        <Line history={c.history} platform={platform} />
      ) : (
        <p className="mt-2 max-w-prose text-sm text-gray-500 dark:text-zinc-400">
          {c.unrated
            ? `Joined ${c.unrated} ${c.unrated === 1 ? "contest" : "contests"} without a rated result. `
            : ""}
          The rating and its history appear after the first rated contest.
        </p>
      )}
    </section>
  );
}
