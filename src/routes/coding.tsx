import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink, RefreshCw } from "lucide-react";

import { ActivityHeatmap } from "@/components/coding/ActivityHeatmap";
import { Connections } from "@/components/coding/Connections";
import { RatingPanel } from "@/components/coding/RatingChart";
import { SolvedBlocks } from "@/components/coding/SolvedBlocks";
import { Topics } from "@/components/coding/Topics";
import { Btn, softBtn } from "@/components/ui/primitives";
import { APP_NAME } from "@/lib/brand";
import { trustedNow } from "@/lib/clock";
import { profileUrl } from "@/lib/coding/handles";
import { codingStreak, type AllStats } from "@/lib/coding/stats";
import { PLATFORMS, PLATFORM_LABEL, utcDay } from "@/lib/coding/types";
import { syncText, useCoding } from "@/lib/coding/use-coding";
import { prettyDate } from "@/lib/date";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/coding")({
  head: () => ({
    meta: [
      { title: `Coding stats - ${APP_NAME}` },
      {
        name: "description",
        content:
          "Your public LeetCode and Codeforces progress: solved problems, activity, topics and ratings.",
      },
    ],
  }),
  component: CodingPage,
});

const days = (n: number | null) => (n === null ? "Not public" : `${n} ${n === 1 ? "day" : "days"}`);

function Figures({ stats }: { stats: AllStats }) {
  const streak = codingStreak(stats, utcDay(trustedNow()));
  const contests = PLATFORMS.flatMap((p) => {
    const c = stats[p]?.contests;
    return c?.state === "ok" ? [c.data.rated] : [];
  });
  const connected = PLATFORMS.filter((p) => stats[p]);
  const partial = streak.used.length > 0 && streak.used.length < connected.length;
  const figures = [
    {
      tone: "border-purple-500/20 bg-purple-50/40 text-purple-700 dark:border-purple-950 dark:bg-purple-950/20 dark:text-purple-300",
      label: "Current coding streak",
      value: `🔥 ${days(streak.current)}`,
    },
    {
      tone: "border-amber-500/20 bg-amber-50/40 text-amber-800 dark:border-amber-950 dark:bg-amber-950/20 dark:text-amber-300",
      label: "Best coding streak",
      value: `🏆 ${days(streak.best)}`,
    },
    {
      tone: "border-emerald-500/20 bg-emerald-50/40 text-emerald-700 dark:border-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-300",
      label: "Active coding days",
      value: streak.activeDays ?? "Not public",
    },
    {
      tone: "border-blue-500/20 bg-blue-50/40 text-blue-700 dark:border-blue-950 dark:bg-blue-950/20 dark:text-blue-300",
      label: "Rated contests",
      value: contests.length ? contests.reduce((a, b) => a + b, 0) : "Not available",
    },
  ];
  return (
    <section aria-label="Coding streak and contests">
      <dl className="rise grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className={cn("lift rounded-2xl border p-4 shadow-xs", f.tone)}>
            <dt className="text-[11px] font-bold tracking-wider uppercase">{f.label}</dt>
            <dd className="mt-1 text-2xl font-bold tracking-tight">{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 px-1 text-sm text-gray-500 dark:text-zinc-400">
        {partial ? `Streak and active days count ${PLATFORM_LABEL[streak.used[0]!]} only. ` : ""}
        These are separate from your study streak, which follows your daily tasks.
      </p>
    </section>
  );
}

function Recent({ stats }: { stats: AllStats }) {
  const rows = PLATFORMS.flatMap((p) => {
    const recent = stats[p]?.recent;
    return recent?.state === "ok" ? recent.data.map((r) => ({ ...r, platform: p })) : [];
  })
    .sort((a, b) => b.at - a.at)
    .slice(0, 10);
  const hidden = stats.leetcode?.recent.state === "hidden";
  if (!rows.length && !hidden) return null;
  return (
    <section aria-labelledby="recent-title" className="card p-4 sm:p-5">
      <h2 id="recent-title" className="text-lg font-bold">
        Recently accepted
      </h2>
      {hidden ? (
        <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
          This LeetCode account keeps its recent submissions private.
        </p>
      ) : null}
      <ul className="mt-2 divide-y divide-gray-100 dark:divide-zinc-800">
        {rows.map((r) => (
          <li
            key={`${r.platform}-${r.url}-${r.at}`}
            className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm"
          >
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline-offset-4 hover:underline"
            >
              {r.title}
            </a>
            <span className="text-gray-500 dark:text-zinc-400">
              {PLATFORM_LABEL[r.platform]}, {prettyDate(utcDay(r.at))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CodingPage() {
  const { syncs, stats, refresh, connected } = useCoding();
  const loading = connected.some((p) => syncs[p].loading);
  const loaded = connected.filter((p) => stats[p]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-1 pt-1">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Coding stats</h1>
          {connected.length ? (
            <ul
              className="mt-2 space-y-0.5 text-sm text-gray-500 dark:text-zinc-400"
              aria-live="polite"
            >
              {connected.map((p) => (
                <li key={p}>
                  <a
                    href={profileUrl(p, stats[p]?.username ?? syncs[p].username)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-foreground underline-offset-4 hover:underline"
                  >
                    {PLATFORM_LABEL[p]}: {stats[p]?.username ?? syncs[p].username}
                    <ExternalLink aria-hidden="true" className="mb-0.5 ml-1 inline h-3 w-3" />
                  </a>
                  <span className="ml-2">{syncText(syncs[p])}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 max-w-prose text-gray-500 dark:text-zinc-400">
              Connect your public profiles to see solved problems, activity, topics and ratings in
              one place.
            </p>
          )}
        </div>
        {connected.length ? (
          <div className="flex gap-2">
            <Link
              to="/profile"
              className={cn(
                softBtn,
                "press inline-flex items-center px-3.5 py-2 text-sm font-bold",
              )}
            >
              Edit accounts
            </Link>
            <Btn variant="blue" onClick={refresh} disabled={loading}>
              <RefreshCw
                aria-hidden="true"
                className={cn("h-4 w-4", loading && "animate-spin motion-reduce:animate-none")}
              />
              Refresh
            </Btn>
          </div>
        ) : null}
      </header>

      {connected.length < PLATFORMS.length && !loaded.length ? (
        <section className="card p-4 sm:p-5" aria-label="Connect accounts">
          <Connections syncs={syncs} />
        </section>
      ) : null}

      {loaded.length ? (
        <>
          <SolvedBlocks stats={stats} />
          <Figures stats={stats} />
          <ActivityHeatmap stats={stats} />
          <Topics stats={stats} />
          <div className={cn("grid gap-5", loaded.length > 1 && "xl:grid-cols-2")}>
            {loaded.map((p) => (
              <RatingPanel key={p} stats={stats[p]!} />
            ))}
          </div>
          <Recent stats={stats} />
        </>
      ) : connected.length && loading ? (
        <div className="card h-80 animate-pulse" role="status">
          <span className="sr-only">Loading your statistics</span>
        </div>
      ) : null}
    </div>
  );
}
