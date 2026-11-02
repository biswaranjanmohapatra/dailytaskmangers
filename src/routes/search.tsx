import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Empty, Panel, inputClass } from "@/components/ui/primitives";
import { APP_NAME } from "@/lib/brand";
import { TRACKS, type TrackItem } from "@/lib/tracks";

const MAX_RESULTS = 200;

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" ? { q: search["q"] } : {},
  head: () => ({
    meta: [{ title: `Search topics — ${APP_NAME}` }],
  }),
  component: SearchPage,
});

type Hit = { trackKey: string; trackLabel: string; item: TrackItem };

/** Every topic in every tracker, searchable by topic name, section or tracker name. */
const ALL_HITS: Hit[] = TRACKS.flatMap((track) =>
  track.items.map((item) => ({ trackKey: track.key, trackLabel: track.label, item })),
);

function SearchPage() {
  const { q: initial } = Route.useSearch();
  const [query, setQuery] = useState(initial ?? "");
  const [track, setTrack] = useState("all");

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const matches = useMemo(() => {
    return ALL_HITS.filter((hit) => {
      if (track !== "all" && hit.trackKey !== track) return false;
      if (terms.length === 0) return false;
      const haystack = `${hit.item.name} ${hit.item.group} ${hit.trackLabel}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [terms.join(" "), track]);

  const shown = matches.slice(0, MAX_RESULTS);

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Find a topic</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Search all topics</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Search across every tracker, including Java, Spring Boot, DBMS, operating systems and
          networking. Open a tracker to tick topics off.
        </p>
      </Panel>

      <Panel className="p-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            type="search"
            className={inputClass}
            placeholder="Search by topic, section or tracker…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search all topics"
            autoFocus
          />
          <select
            className={inputClass}
            value={track}
            onChange={(e) => setTrack(e.target.value)}
            aria-label="Filter by tracker"
          >
            <option value="all">All trackers</option>
            {TRACKS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
          {terms.length === 0
            ? "Type to search."
            : `${matches.length} ${matches.length === 1 ? "topic" : "topics"} found${
                matches.length > MAX_RESULTS ? `, showing the first ${MAX_RESULTS}` : ""
              }`}
        </p>
      </Panel>

      {terms.length > 0 && matches.length === 0 ? (
        <Empty>No topics match “{query.trim()}”. Try a shorter word.</Empty>
      ) : null}

      {shown.length > 0 ? (
        <ul className="space-y-2" aria-label="Search results">
          {shown.map(({ trackKey, trackLabel, item }) => (
            <li
              key={`${trackKey}:${item.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-border bg-card p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.group} · {trackLabel}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <Link
                  to="/tracks/$trackId"
                  params={{ trackId: trackKey }}
                  className="font-bold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
                >
                  Open {trackLabel}
                </Link>
                {item.link ? (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold underline-offset-2 hover:underline"
                    aria-label={`${item.name} on the source site (opens in a new tab)`}
                  >
                    Read ↗
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
