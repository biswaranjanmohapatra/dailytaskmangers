import { createFileRoute, notFound } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { ItemRow } from "@/components/ItemRow";
import { Bar, Btn, Chip, Empty, Panel, SectionHead, Stat, inputClass } from "@/components/ui/primitives";
import { fmtHours } from "@/lib/plan";
import { trackStats } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { getTrack, isDoneStatus, needsRevision, statusesFor, trackGroups } from "@/lib/tracks";

import { StriverA2ZQuestionsPage } from "@/routes/questions";

export const Route = createFileRoute("/tracks/$trackId")({
  loader: ({ params }) => {
    const track = getTrack(params.trackId);
    if (!track) throw notFound();
    return { label: track.label, description: track.description };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Unavailable — SDE Prep OS" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${loaderData.label} Tracker — SDE Prep OS`;
    return {
      meta: [
        { title },
        { name: "description", content: loaderData.description },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.description },
      ],
    };
  },
  component: TrackPage,
});

const PAGE = 40;

function TrackPage() {
  const { trackId } = Route.useParams();
  if (trackId === "striver-a2z") {
    return <StriverA2ZQuestionsPage />;
  }

  const { state } = useStore();
  const track = getTrack(trackId)!;
  const stats = trackStats(track, state);
  const records = state.items[track.key] ?? {};

  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [status, setStatus] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [limit, setLimit] = useState(PAGE);

  const groups = useMemo(() => trackGroups(track), [track]);
  const difficulties = useMemo(
    () => [...new Set(track.items.map((i) => i.difficulty).filter(Boolean))] as string[],
    [track],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return track.items.filter((item) => {
      const rec = records[item.id];
      const current = rec?.status ?? "Not Started";
      if (group !== "All" && item.group !== group) return false;
      if (difficulty !== "All" && item.difficulty !== difficulty) return false;
      if (status !== "All" && current !== status) return false;
      if (q && !`${item.name} ${item.group} ${item.meta ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [track, records, group, difficulty, status, query]);

  const timeSpent = Object.values(records).reduce((s, r) => s + (r.minutes ?? 0), 0);

  return (
    <div className="space-y-5">
      <Panel className="relative overflow-hidden p-5">
        <span className="absolute inset-x-0 top-0 h-2 bg-border" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">{track.unit} tracker</p>
            <h1 className="text-3xl font-bold tracking-tight">{track.label}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{track.description}</p>
          </div>
          {track.link ? (
            <a
              href={track.link}
              target="_blank"
              rel="noreferrer"
              className="press rounded-lg border-2 border-border bg-card px-3 py-1.5 text-sm font-bold shadow-hard-sm"
            >
              Open source ↗
            </a>
          ) : null}
        </div>
        <Bar className="mt-4" percent={stats.percent} accent={track.accent} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Chip accent="mint">✓ {stats.done} done</Chip>
          <Chip accent="sun">◐ {stats.attempted} in progress</Chip>
          <Chip accent="ink">○ {stats.remaining} remaining</Chip>
          <Chip accent="coral">↻ {stats.revision} revision</Chip>
          <Chip accent={track.accent}>{stats.percent}%</Chip>
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={`Total ${track.unit}`} value={stats.total} accent={track.accent} />
        <Stat label="Completed" value={stats.done} accent="mint" />
        <Stat label="Remaining" value={stats.remaining} accent="sun" />
        <Stat label="Time logged" value={fmtHours(timeSpent)} accent="grape" />
      </div>

      {stats.byDifficulty.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.byDifficulty.map((d) => (
            <Stat
              key={d.label}
              label={d.label}
              value={`${d.done}/${d.total}`}
              accent={d.label === "Easy" ? "mint" : d.label === "Medium" ? "sun" : "coral"}
            />
          ))}
          <Stat label="Total solved" value={`${stats.done}/${stats.total}`} accent="grape" />
        </div>
      ) : null}

      <Panel className="p-4">
        <SectionHead title="Search & filter" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <input
            className={inputClass}
            placeholder="Search by name or topic"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
          />
          <select className={inputClass} value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="All">All topics</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="All">All statuses</option>
            {statusesFor(track.kind).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            disabled={difficulties.length === 0}
          >
            <option value="All">All difficulties</option>
            {difficulties.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          {filtered.length} of {track.items.length} shown
        </p>
      </Panel>

      <SectionHead title="Topic progress" sub="Completion per topic or step." />
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => {
          const items = track.items.filter((i) => i.group === g);
          const done = items.filter((i) => isDoneStatus(records[i.id]?.status)).length;
          const pct = Math.round((done / items.length) * 100);
          return (
            <button
              key={g}
              onClick={() => {
                setGroup(g);
                setLimit(PAGE);
              }}
              className="panel-flat press p-3 text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm leading-snug font-bold">{g}</span>
                <span className="font-mono text-xs">{pct}%</span>
              </div>
              <Bar className="mt-2 h-2" percent={pct} accent={track.accent} />
              <p className="mt-1 font-mono text-[0.65rem] text-muted-foreground">
                {done}/{items.length} · {items.length - done} left
              </p>
            </button>
          );
        })}
      </div>

      <SectionHead title={`All ${track.unit}`} />
      {filtered.length === 0 ? (
        <Empty>Nothing matches these filters.</Empty>
      ) : (
        <div className="space-y-2">
          {filtered.slice(0, limit).map((item) => (
            <ItemRow key={item.id} track={track} item={item} />
          ))}
          {filtered.length > limit ? (
            <Btn variant="outline" onClick={() => setLimit(limit + PAGE)}>
              Load {Math.min(PAGE, filtered.length - limit)} more
            </Btn>
          ) : null}
        </div>
      )}

      {stats.revision > 0 ? (
        <>
          <SectionHead title="Revision queue" sub="Marked for revision in this track." />
          <div className="space-y-2">
            {track.items
              .filter((i) => needsRevision(records[i.id]?.status))
              .map((item) => (
                <ItemRow key={`rev-${item.id}`} track={track} item={item} />
              ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
