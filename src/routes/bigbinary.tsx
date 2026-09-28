import { createFileRoute, Link } from "@tanstack/react-router";

import { Bar, Chip, Panel, SectionHead, Stat } from "@/components/ui/primitives";
import { trackStats } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { getTrack, isDoneStatus, isAttemptedStatus } from "@/lib/tracks";

export const Route = createFileRoute("/bigbinary")({
  head: () => ({
    meta: [
      { title: "BigBinary Academy — SDE Prep OS" },
      {
        name: "description",
        content:
          "Chapter-by-chapter progress for BigBinary Academy's Learn JavaScript, Learn React and Learn SQL courses.",
      },
      { property: "og:title", content: "BigBinary Academy — SDE Prep OS" },
      { property: "og:description", content: "Chapter-level tracking for JavaScript, React and SQL courses." },
    ],
  }),
  component: BigBinaryPage,
});

const KEYS = ["html", "css", "javascript", "react", "sql"];

function BigBinaryPage() {
  const { state } = useStore();
  const stats = KEYS.map((k) => trackStats(getTrack(k)!, state));
  const total = stats.reduce((s, t) => s + t.total, 0);
  const done = stats.reduce((s, t) => s + t.done, 0);

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Courses</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">BigBinary Academy</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every numbered chapter of the three courses, tracked individually.
        </p>
        <Bar className="mt-4" percent={total ? (done / total) * 100 : 0} accent="sky" />
        <p className="mt-2 font-mono text-xs text-muted-foreground">{done}/{total} chapters completed</p>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map((t) => (
          <Stat
            key={t.track.key}
            label={t.track.label}
            value={`${t.done}/${t.total}`}
            accent={t.track.accent}
            sub={`${t.percent}% complete`}
          />
        ))}
      </div>

      {stats.map((t) => {
        const records = state.items[t.track.key] ?? {};
        return (
          <div key={t.track.key} className="space-y-2">
            <SectionHead
              title={`Learn ${t.track.label}`}
              sub={`${t.remaining} chapters left`}
              right={
                <Link
                  to="/tracks/$trackId"
                  params={{ trackId: t.track.key }}
                  className="press rounded-lg border-2 border-border bg-card px-3 py-1.5 text-sm font-bold shadow-hard-sm"
                >
                  Open tracker →
                </Link>
              }
            />
            {t.total === 0 ? (
              <Panel flat className="border-dashed p-4 text-sm text-muted-foreground">
                Chapter list unavailable for this course.
              </Panel>
            ) : (
              <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                {t.track.items.map((item) => {
                  const status = records[item.id]?.status;
                  return (
                    <div key={item.id} className="panel-flat flex items-start justify-between gap-2 p-2">
                      <span className="text-xs leading-snug font-bold">
                        <span className="font-mono text-muted-foreground">#{item.index} </span>
                        {item.name}
                      </span>
                      <Chip
                        accent={isDoneStatus(status) ? "mint" : isAttemptedStatus(status) ? "sun" : "ink"}
                        className="shrink-0"
                      >
                        {isDoneStatus(status) ? "✓ Done" : isAttemptedStatus(status) ? status! : "Not Started"}
                      </Chip>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
