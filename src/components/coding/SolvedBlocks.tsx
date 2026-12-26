import { Component, Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from "react";

import { combinedSolved, type AllStats } from "@/lib/coding/stats";
import { cn } from "@/lib/utils";
import { BlocksFlat } from "./BlocksFlat";
import { problemsPerBlock, type Tower } from "./blocks";

const BlocksScene = lazy(() => import("./BlocksScene"));

/** The 3D code failed to load (offline, for example): the still drawing is enough. */
class Quiet extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  override componentDidCatch() {
    this.props.onFail();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function canRender3d(): boolean {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) < 3) return false;
  if ((nav.hardwareConcurrency || 8) < 3) return false;
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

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
  const [mode, setMode] = useState<"flat" | "loading" | "3d">("flat");
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!canRender3d()) return;
    // The page's own content comes first; three.js is fetched once the browser is idle.
    const start = () => setMode("loading");
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(start, 400);
      return () => clearTimeout(timer);
    }
    const id = requestIdleCallback(start, { timeout: 2000 });
    return () => cancelIdleCallback(id);
  }, []);
  const ready = useCallback(() => setMode("3d"), []);
  const fail = useCallback(() => setMode("flat"), []);

  const towers = towersOf(stats);
  const per = problemsPerBlock(towers);
  const lc = stats.leetcode?.solved.total;
  const cf = stats.codeforces?.solved;
  const both = lc !== undefined && cf !== undefined;

  return (
    <section
      aria-labelledby="solved-title"
      className="panel grid overflow-hidden md:grid-cols-[minmax(0,1.5fr)_minmax(16rem,1fr)]"
    >
      <div className="relative order-2 h-52 md:order-1 md:h-[21rem]">
        {mode !== "3d" ? (
          <div className="absolute inset-0 px-4 pt-6 pb-3">
            <BlocksFlat towers={towers} per={per} active={active} />
          </div>
        ) : null}
        {mode !== "flat" ? (
          <Quiet onFail={fail}>
            <Suspense fallback={null}>
              <BlocksScene
                towers={towers}
                per={per}
                active={active}
                onActive={setActive}
                onReady={ready}
                onFail={fail}
              />
            </Suspense>
          </Quiet>
        ) : null}
      </div>

      <div className="order-1 p-5 md:order-2 md:self-center md:pr-7">
        <h2 id="solved-title" className="text-sm font-semibold text-muted-foreground">
          Problems solved{both ? " on both platforms" : ""}
        </h2>
        <p className="mt-1 text-6xl leading-none font-bold tracking-tighter">
          {combinedSolved(stats).toLocaleString("en-US")}
          {cf && !cf.complete ? "+" : ""}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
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
                "flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors",
                active === t.id && "bg-muted",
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
        <p className="mt-3 text-xs text-muted-foreground">
          {per === 1 ? "Each block is one problem." : `Each block stands for ${per} problems.`}
          {cf && !cf.complete
            ? " Only the newest part of this Codeforces history could be read, so the total is a minimum."
            : ""}
        </p>
      </div>
    </section>
  );
}
