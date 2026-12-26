import { useEffect, useMemo, useRef } from "react";

import { prettyDate } from "@/lib/date";
import type { PlanDay } from "@/lib/plan-days";
import { cn } from "@/lib/utils";
import { useMotion } from "../three/motion";
import { easeOut } from "./math";
import { EARTH, LEGS, MOON, MOON_KM, drawRoute, legAt, planPart } from "./route";

const WIDE = drawRoute(1180);
const NARROW = drawRoute(610);

const DRAW_MS = 2600;

/** One drawing for wide screens and one for phones, where the Moon is nearer and the text larger. */
function Drawing({
  part,
  days,
  narrow,
  className,
}: {
  part: number;
  days: PlanDay[];
  narrow?: boolean;
  className: string;
}) {
  const moon = narrow ? 610 : 1180;
  const id = narrow ? "route-s" : "route-l";
  const { paths: legs, pointAt } = narrow ? NARROW : WIDE;
  const root = useRef<SVGSVGElement>(null);
  const inked = useRef<SVGPathElement[]>([]);
  const capsule = useRef<SVGGElement>(null);
  const motion = useMotion();
  /** The part shown now; null until the drawing has been in view once. */
  const shown = useRef<number | null>(null);
  const goal = useRef(part);
  const wake = useRef<() => void>(() => {});

  // Only the months that start during the coast: around Earth and Moon there is no room for them.
  const months = useMemo(
    () =>
      days.flatMap(({ day }, i) => {
        const { leg, flown } = legAt(planPart(i, days.length));
        return day.endsWith("-01") && leg === 1 && flown > 0.04 && flown < 0.96
          ? [{ key: day, flown, name: prettyDate(day).split(" ")[1]!, ...pointAt(1, flown) }]
          : [];
      }),
    [days, pointAt],
  );

  useEffect(() => {
    const svg = root.current;
    if (!svg) return;
    let [frame, last, from] = [0, 0, 0];
    const draw = (value: number) => {
      shown.current = value;
      const { leg, flown } = legAt(value);
      inked.current.forEach((path, i) => {
        path.style.strokeDashoffset = String(i < leg ? 0 : i === leg ? 1 - flown : 1);
      });
      const { x, y } = pointAt(leg, flown);
      capsule.current?.setAttribute("transform", `translate(${x} ${y})`);
    };
    const tick = (now: number) => {
      frame = 0;
      if (from) {
        // The first time: from the launch to today.
        const t = Math.min(1, (now - from) / DRAW_MS);
        draw(goal.current * easeOut(t));
        if (t === 1) from = 0;
      } else {
        const gap = goal.current - shown.current!;
        const dt = Math.min(0.05, (now - last) / 1000);
        draw(
          Math.abs(gap) < 0.0005 ? goal.current : shown.current! + gap * (1 - Math.exp(-dt * 12)),
        );
      }
      last = now;
      if (from || shown.current !== goal.current) frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (shown.current === null || frame) return;
      if (!motion) return draw(goal.current);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    if (!motion) {
      draw(goal.current);
      return;
    }
    if (shown.current === null) draw(0);
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        if (shown.current === 0) from = performance.now();
        wake.current();
      },
      { threshold: 0.35 },
    );
    seen.observe(svg);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [motion, pointAt]);

  useEffect(() => {
    goal.current = part;
    if (shown.current) wake.current();
  }, [part]);

  const size = narrow ? 24 : 17;
  return (
    <svg
      ref={root}
      aria-hidden="true"
      viewBox={narrow ? "80 70 630 420" : "60 78 1290 412"}
      className={cn("w-full", className)}
    >
      <defs>
        <clipPath id={`${id}-earth`}>
          <circle cx={EARTH.x} cy={EARTH.y} r={EARTH.r} />
        </clipPath>
        <radialGradient id={`${id}-moon`} cx="35%" cy="35%" r="75%">
          <stop offset="0" stopColor="#e4e6ea" />
          <stop offset="0.7" stopColor="#8b909b" />
          <stop offset="1" stopColor="#2a2e36" />
        </radialGradient>
        <radialGradient id={`${id}-air`}>
          <stop offset="0.8" stopColor="#6fb6ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#6fb6ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-sea`} cx="38%" cy="32%" r="80%">
          <stop offset="0" stopColor="#8cc4ff" />
          <stop offset="0.55" stopColor="#2563eb" />
          <stop offset="1" stopColor="#0b1c4a" />
        </radialGradient>
      </defs>
      <g fill="#fff">
        {Array.from({ length: narrow ? 40 : 80 }, (_, i) => (
          <circle
            key={i}
            cx={60 + ((i * 173) % (narrow ? 660 : 1290))}
            cy={78 + ((i * 97) % 412)}
            r={i % 7 === 0 ? 1.4 : 0.8}
            opacity={0.15 + ((i * 37) % 50) / 100}
          />
        ))}
      </g>
      <circle cx={EARTH.x} cy={EARTH.y} r={EARTH.r * 1.18} fill={`url(#${id}-air)`} />
      {/* The blue ball stands in until the picture is there. */}
      <circle cx={EARTH.x} cy={EARTH.y} r={EARTH.r} fill={`url(#${id}-sea)`} />
      <image
        href="/moon/earth.webp"
        x={EARTH.x - EARTH.r}
        y={EARTH.y - EARTH.r}
        width={EARTH.r * 2}
        height={EARTH.r * 2}
        clipPath={`url(#${id}-earth)`}
      />
      <circle cx={moon} cy={MOON.y} r={MOON.r} fill={`url(#${id}-moon)`} />
      <g fill="#5d626c" opacity="0.6">
        <circle cx={moon - 14} cy={MOON.y - 10} r="7" />
        <circle cx={moon + 12} cy={MOON.y + 14} r="5" />
        <circle cx={moon + 18} cy={MOON.y - 18} r="3.5" />
      </g>
      {/* The whole way, then what has been flown of it. */}
      {legs.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="#fff"
          strokeOpacity="0.3"
          strokeWidth={narrow ? 2.5 : 1.5}
          strokeDasharray="3 7"
        />
      ))}
      {legs.map((d, i) => (
        <path
          key={d}
          ref={(el) => {
            if (el) inked.current[i] = el;
          }}
          d={d}
          pathLength={1}
          fill="none"
          stroke={i === 1 ? "#6fb6ff" : "#f2e6c9"}
          strokeWidth={narrow ? 4.5 : 3}
          strokeDasharray="1 1"
          strokeDashoffset="1"
        />
      ))}
      <g className="font-mono" fontSize={size} fill="#aeb4c0" textAnchor="middle">
        {months.map((m) => (
          <g key={m.key} transform={`translate(${m.x} ${m.y})`}>
            <circle r={narrow ? 5 : 3.5} fill="#0b0f18" stroke="#aeb4c0" strokeWidth="1.5" />
            {/* On the free side of the curve: below it on the way up, above it on the way down. */}
            <text x={size * 0.6} y={m.flown < 0.5 ? size * 1.4 : -size * 0.6} textAnchor="start">
              {m.name}
            </text>
          </g>
        ))}
        <text x={EARTH.x} y={EARTH.y + 156}>
          Day 1
        </text>
        <text x={moon} y={MOON.y + 118}>
          Day {days.length}
        </text>
      </g>
      <g ref={capsule}>
        <circle r={narrow ? 20 : 14} fill="#6fb6ff" opacity="0.3" />
        <circle r={narrow ? 8 : 6} fill="#fff" />
      </g>
    </svg>
  );
}

/**
 * The plan as a flight from the Earth to the Moon, with today (or the day of the replay) on it.
 * Based on the "Trajectory" section of the SELENE template by Scrolltide.
 */
export function MoonRoute({ days, index }: { days: PlanDay[]; index: number }) {
  const part = planPart(index, days.length);
  const now = LEGS[legAt(part).leg]!;
  const left = days.length - 1 - index;
  const last = days.at(-1);
  return (
    <section aria-labelledby="route-title" className="bg-[#0b0f18] text-[#c9ccd3]">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-4 pt-5 sm:px-6">
        <div>
          <h2 id="route-title" className="text-base font-bold text-white">
            {now.title}
          </h2>
          <p className="mt-0.5 text-xs">{now.body}</p>
        </div>
        <p className="text-xs">
          <span className="font-mono text-2xl font-extrabold text-white tabular-nums">
            {Math.round(part * MOON_KM).toLocaleString("en-US")}
          </span>{" "}
          of {MOON_KM.toLocaleString("en-US")} km
        </p>
      </div>
      <Drawing part={part} days={days} narrow className="sm:hidden" />
      <Drawing part={part} days={days} className="max-sm:hidden" />
      <p className="px-4 pb-4 text-xs sm:px-6">
        Day {index + 1} of {days.length}.{" "}
        {left && last
          ? `${left} ${left === 1 ? "day" : "days"} to go, until ${prettyDate(last.day)}.`
          : "You have arrived."}{" "}
        The distance counts days, not finished tasks.
      </p>
    </section>
  );
}
