import { lazy, useMemo, useState } from "react";

import { Stage3D } from "@/components/three/Stage3D";
import { combinedSolved, type AllStats } from "@/lib/coding/stats";
import { cn } from "@/lib/utils";
import { BlocksFlat } from "./BlocksFlat";
import { problemsPerBlock, type Tower } from "./blocks";

const Scene = lazy(() => import("@/components/three/SolvedTowersScene"));

function towersOf(stats: AllStats): Tower[] {
  const d = stats.leetcode?.solved.byDifficulty;
  return [
    ...(d
      ? [
          { id: "easy", label: "LeetCode Easy", count: d.easy, color: "--lc-easy" },
          { id: "medium", label: "LeetCode Medium", count: d.medium, color: "--lc-medium" },
          { id: "hard", label: "LeetCode Hard", count: d.hard, color: "--lc-hard" },
        ]
      : []),
    ...(stats.codeforces
      ? [
          {
            id: "codeforces",
            label: "Codeforces",
            count: stats.codeforces.solved.total,
            color: "--codeforces",
          },
        ]
      : []),
  ];
}

export function SolvedBlocks({ stats }: { stats: AllStats }) {
  const [active, setActive] = useState<string | null>(null);
  const data = useMemo(() => {
    const towers = towersOf(stats);
    return { towers, per: problemsPerBlock(towers) };
  }, [stats]);
  const { towers, per } = data;
  const lc = stats.leetcode?.solved.total;
  const cf = stats.codeforces?.solved;
  const both = lc !== undefined && cf !== undefined;

  return (
    <section
      aria-labelledby="solved-title"
      className="card grid overflow-hidden md:grid-cols-[minmax(0,2.4fr)_minmax(14rem,1fr)]"
    >
      <div className="stage-floor order-2 md:order-1">
        <Stage3D
          title="Problems solved"
          scene={Scene}
          data={data}
          active={active}
          onActive={setActive}
          still={
            <div className="h-full w-full px-4 pt-6 pb-3">
              <BlocksFlat towers={towers} per={per} active={active} />
            </div>
          }
          className="h-[24rem] md:h-[35rem]"
        />
      </div>

      <div className="order-1 p-5 md:order-2 md:self-center md:px-7">
        <h2
          id="solved-title"
          className="text-[11px] font-bold tracking-wider text-gray-500 uppercase dark:text-zinc-400"
        >
          Problems solved{both ? " on both platforms" : ""}
        </h2>
        <p className="mt-1 text-6xl leading-none font-bold tracking-tighter">
          {combinedSolved(stats).toLocaleString("en-US")}
          {cf && !cf.complete ? "+" : ""}
        </p>
        <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">
          {both
            ? `${lc} on LeetCode plus ${cf.total} on Codeforces. A problem solved on both counts twice.`
            : lc !== undefined
              ? "On LeetCode."
              : "Different problems accepted on Codeforces."}
        </p>
        <ul className="mt-4 -ml-2">
          {towers.map((t) => (
            <li
              key={t.id}
              onPointerEnter={() => setActive(t.id)}
              onPointerLeave={() => setActive(null)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors",
                active === t.id && "bg-gray-100 dark:bg-zinc-800",
              )}
            >
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 rounded-[3px]"
                style={{ background: `var(${t.color})` }}
              />
              <span className="flex-1">{t.label}</span>
              <span className="font-semibold tabular-nums">{t.count}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-gray-500 dark:text-zinc-400">
          {per === 1 ? "Each block is one problem." : `Each block stands for ${per} problems.`}
          {cf && !cf.complete
            ? " Only the newest part of this Codeforces history could be read, so the total is a minimum."
            : ""}
        </p>
      </div>
    </section>
  );
}
