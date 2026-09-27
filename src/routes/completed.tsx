import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Btn, Chip, Empty, Panel, SectionHead, Stat, inputClass } from "@/components/ui/primitives";
import { monthDays, todayKey, weekDays } from "@/lib/date";
import { completions, countIn, countOn } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { TRACKS } from "@/lib/tracks";

export const Route = createFileRoute("/completed")({
  head: () => ({
    meta: [
      { title: "Completed Work — SDE Prep OS" },
      {
        name: "description",
        content: "Every question, chapter and topic you have finished, with the date it was completed.",
      },
      { property: "og:title", content: "Completed Work — SDE Prep OS" },
      { property: "og:description", content: "A full log of everything you have finished so far." },
    ],
  }),
  component: CompletedPage,
});

function CompletedPage() {
  const { state } = useStore();
  const today = todayKey();
  const all = useMemo(() => completions(state), [state]);
  const [track, setTrack] = useState("All");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(50);

  const filtered = all.filter(
    (c) =>
      (track === "All" || c.trackKey === track) &&
      (query.trim() === "" || c.name.toLowerCase().includes(query.trim().toLowerCase())),
  );

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Proof of work</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Completed</h1>
        <p className="mt-1 text-sm text-muted-foreground">{all.length} items finished so far.</p>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Today" value={countOn(state, today)} accent="mint" />
        <Stat label="This week" value={countIn(state, weekDays(today))} accent="sun" />
        <Stat label="This month" value={countIn(state, monthDays(today))} accent="sky" />
        <Stat label="All time" value={all.length} accent="grape" />
      </div>

      <Panel className="p-4">
        <SectionHead title="Filter" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <select className={inputClass} value={track} onChange={(e) => setTrack(e.target.value)}>
            <option value="All">All tracks</option>
            {TRACKS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
          <input
            className={inputClass}
            placeholder="Search completed items"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </Panel>

      {filtered.length === 0 ? (
        <Empty>Nothing completed yet. Mark work as Solved or Completed and it will appear here.</Empty>
      ) : (
        <div className="space-y-2">
          {filtered.slice(0, limit).map((c) => (
            <Panel key={`${c.trackKey}-${c.itemId}`} flat className="flex flex-wrap items-center gap-2 p-3">
              <Chip accent="mint">✓ Completed</Chip>
              <Chip accent="ink">{c.trackLabel}</Chip>
              <span className="min-w-0 flex-1 text-sm font-bold break-words">{c.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{c.date}</span>
            </Panel>
          ))}
          {filtered.length > limit ? (
            <Btn variant="outline" onClick={() => setLimit(limit + 50)}>
              Load more
            </Btn>
          ) : null}
        </div>
      )}
    </div>
  );
}
