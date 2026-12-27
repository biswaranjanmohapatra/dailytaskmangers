import { useState } from "react";

import { Btn } from "@/components/ui/primitives";
import { topicRows, type AllStats } from "@/lib/coding/stats";
import { PLATFORMS, PLATFORM_LABEL, type Platform } from "@/lib/coding/types";
import { Segmented } from "./Segmented";

const SHORT = 12;

export function Topics({ stats }: { stats: AllStats }) {
  const [only, setOnly] = useState<"all" | Platform>("all");
  const [all, setAll] = useState(false);
  const connected = PLATFORMS.filter((p) => stats[p]);
  const filter = only !== "all" && stats[only] ? only : undefined;
  const rows = topicRows(stats, filter);
  const most = Math.max(1, ...rows.map((r) => r.total));
  const failed = connected.filter(
    (p) => stats[p]!.topics.state !== "ok" && (!filter || filter === p),
  );

  return (
    <section aria-labelledby="topics-title" className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="topics-title" className="text-lg font-bold">
            Solved by topic
          </h2>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-zinc-400">
            A problem can have several topics, so these add up to more than the total.
          </p>
        </div>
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
      </div>
      {failed.map((p) => (
        <p key={p} className="mt-3 text-sm text-gray-500 dark:text-zinc-400">
          {PLATFORM_LABEL[p]} did not send its topics. Press Refresh to try again.
        </p>
      ))}

      {rows.length ? (
        <>
          <ul className="mt-4 grid gap-x-10 gap-y-2.5 md:grid-cols-2">
            {(all ? rows : rows.slice(0, SHORT)).map((r) => (
              <li
                key={r.name}
                className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3 text-sm"
                title={PLATFORMS.flatMap((p) =>
                  r.by[p] ? [`${PLATFORM_LABEL[p]}: ${r.by[p]}`] : [],
                ).join(", ")}
              >
                <span className="leading-tight">{r.name}</span>
                <span aria-hidden="true" className="flex h-3 gap-0.5">
                  {PLATFORMS.map((p) =>
                    r.by[p] ? (
                      <span
                        key={p}
                        className="h-full min-w-[3px] transition-[width] duration-300 ease-out last:rounded-r-[4px]"
                        style={{ width: `${(r.by[p]! / most) * 100}%`, background: `var(--${p})` }}
                      />
                    ) : null,
                  )}
                </span>
                <span className="text-right font-semibold tabular-nums">{r.total}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {connected.length > 1 && !filter ? (
              <ul className="flex gap-4 text-sm text-gray-500 dark:text-zinc-400">
                {connected.map((p) => (
                  <li key={p} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-[3px]"
                      style={{ background: `var(--${p})` }}
                    />
                    {PLATFORM_LABEL[p]}
                  </li>
                ))}
              </ul>
            ) : (
              <span />
            )}
            {rows.length > SHORT ? (
              <Btn variant="soft" size="sm" onClick={() => setAll((v) => !v)}>
                {all ? "Show fewer topics" : `View all ${rows.length} topics`}
              </Btn>
            ) : null}
          </div>
        </>
      ) : failed.length ? null : (
        <p className="mt-4 text-sm text-gray-500 dark:text-zinc-400">
          No topics yet. They appear after the first solved problem that has one.
        </p>
      )}
    </section>
  );
}
