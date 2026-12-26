/** Earth to Moon as four legs. The plan's days are spread over them; most belong to the coast. */
import { clamp, range } from "./math";

export const MOON_KM = 384_400;

export const LEGS = [
  { title: "In Earth orbit", body: "The first days: settle in and find your rhythm." },
  {
    title: "On the way to the Moon",
    body: "The long middle. Every finished day keeps you on course.",
  },
  { title: "Into lunar orbit", body: "The last weeks: revise, practise and close the gaps." },
  { title: "Landing", body: "The final days of the plan." },
];
const ENDS = [0, 0.1, 0.8, 0.94, 1];

/** How far along the plan a day is: 0 on the first, 1 on the last. */
export const planPart = (index: number, total: number) => clamp(index / Math.max(1, total - 1));

/** The leg that part of the plan falls on, and how much of the leg is flown. */
export function legAt(part: number): { leg: number; flown: number } {
  let leg = 0;
  while (leg < LEGS.length - 1 && part >= ENDS[leg + 1]!) leg++;
  return { leg, flown: range(part, ENDS[leg]!, ENDS[leg + 1]!) };
}

export type Point = { x: number; y: number };
export const EARTH = { x: 230, y: 320, r: 92 };
export const MOON = { y: 300, r: 46 };

const turn = (c: Point, r: number, from: number, by: number) => (t: number) => ({
  x: c.x + r * Math.cos(from + by * t),
  y: c.y + r * Math.sin(from + by * t),
});
const bezier =
  (...p: [Point, Point, Point, Point]) =>
  (t: number) => {
    const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    return {
      x: p.reduce((n, q, i) => n + q.x * w[i]!, 0),
      y: p.reduce((n, q, i) => n + q.y * w[i]!, 0),
    };
  };

/**
 * The four legs as SVG paths, and where a part of a leg's length lies. Worked out here because
 * asking the browser (getPointAtLength) for every frame kept phones busy.
 */
export function drawRoute(moonX: number) {
  const moon = { x: moonX, y: MOON.y };
  const leave = { x: EARTH.x + 106, y: EARTH.y - 71 };
  const arrive = { x: moonX - 20, y: MOON.y - 84 };
  const down = { x: moonX, y: MOON.y - 86.35 };
  const land = { x: moonX + 30, y: MOON.y - 36 };
  const wide = moonX - leave.x;
  const bend = { x: moonX + 40, y: MOON.y - 70 };
  const angle = (c: Point, p: Point) => Math.atan2(p.y - c.y, p.x - c.x);
  const up = -Math.PI / 2;
  const legs = [
    turn(EARTH, 128, up, 2 * Math.PI + angle(EARTH, leave) - up),
    bezier(leave, { x: leave.x + wide * 0.3, y: 40 }, { x: moonX - wide * 0.27, y: 70 }, arrive),
    turn(moon, 86.35, angle(moon, arrive), 2 * Math.PI + up - angle(moon, arrive)),
    bezier(
      down,
      { x: (down.x + 2 * bend.x) / 3, y: (down.y + 2 * bend.y) / 3 },
      { x: (land.x + 2 * bend.x) / 3, y: (land.y + 2 * bend.y) / 3 },
      land,
    ),
  ].map((at) => {
    const points = Array.from({ length: 97 }, (_, i) => at(i / 96));
    let length = 0;
    const reach = points.map((p, i) => {
      const before = points[i - 1];
      return (length += before ? Math.hypot(p.x - before.x, p.y - before.y) : 0);
    });
    return { points, reach, length };
  });
  return {
    paths: legs.map(
      ({ points }) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`,
    ),
    pointAt(leg: number, flown: number): Point {
      const { points, reach, length } = legs[leg]!;
      const goal = clamp(flown) * length;
      const i = Math.max(
        1,
        reach.findIndex((r) => r >= goal),
      );
      const [a, b] = [points[i - 1]!, points[i]!];
      const t = range(goal, reach[i - 1]!, reach[i]!);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    },
  };
}
