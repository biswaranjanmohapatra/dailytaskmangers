import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { getTrack, isDoneStatus } from "@/lib/tracks";

export const Route = createFileRoute("/questions")({
  head: () => ({
    meta: [
      { title: "Question Tracker — SDE Prep OS" },
      { name: "description", content: "Compact table to tick off Striver A2Z, CP, LeetCode and Codeforces questions." },
      { property: "og:title", content: "Question Tracker — SDE Prep OS" },
      { property: "og:description", content: "Compact table to tick off every coding question you solve." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuestionsPage,
});

const TABS = ["striver-a2z", "striver-cp", "leetcode", "codeforces"];
const FAV_KEY = "sde-planner-favorites-v1";
const FILTERS = ["All", "Completed", "Not Completed", "Easy", "Medium", "Hard", "Favorites"] as const;
const DIFF_RANK: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };
const PAGE = 100;

function useFavorites() {
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setFavs(JSON.parse(localStorage.getItem(FAV_KEY) || "{}"));
    } catch {
      /* ignore corrupt */
    }
  }, []);
  const toggle = (id: string) =>
    setFavs((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });
  return { favs, toggle };
}

const diffClass = (d?: string) =>
  d === "Easy" ? "text-mint" : d === "Medium" ? "text-sun" : d === "Hard" ? "text-coral" : "text-muted-foreground";

function QuestionsPage() {
  const { state, setItemStatus } = useStore();
  const { favs, toggle } = useFavorites();
  const [tab, setTab] = useState(TABS[0]!);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: "index" | "name" | "status" | "difficulty"; dir: 1 | -1 }>({
    key: "index",
    dir: 1,
  });
  const [limit, setLimit] = useState(PAGE);

  const track = getTrack(tab)!;
  const records = state.items[track.key] ?? {};
  const isDone = (id: string) => isDoneStatus(records[id]?.status);
  const favId = (id: string) => `${track.key}:${id}`;

  const counts = useMemo(() => {
    const done = track.items.filter((i) => isDoneStatus(records[i.id]?.status)).length;
    const byDiff = ["Easy", "Medium", "Hard"].map((d) => {
      const items = track.items.filter((i) => i.difficulty === d);
      return { d, total: items.length, done: items.filter((i) => isDoneStatus(records[i.id]?.status)).length };
    });
    return { done, total: track.items.length, byDiff };
  }, [track, records]);
  const pct = counts.total ? Math.round((counts.done / counts.total) * 100) : 0;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = track.items.filter((i) => {
      if (q && !i.name.toLowerCase().includes(q)) return false;
      const done = isDoneStatus(records[i.id]?.status);
      if (filter === "Completed") return done;
      if (filter === "Not Completed") return !done;
      if (filter === "Favorites") return !!favs[`${track.key}:${i.id}`];
      if (filter === "Easy" || filter === "Medium" || filter === "Hard") return i.difficulty === filter;
      return true;
    });
    const val = (i: (typeof list)[number]): number | string =>
      sort.key === "name"
        ? i.name.toLowerCase()
        : sort.key === "status"
          ? isDoneStatus(records[i.id]?.status) ? 1 : 0
          : sort.key === "difficulty"
            ? DIFF_RANK[i.difficulty ?? ""] ?? 9
            : i.index;
    return [...list].sort((a, b) => {
      const x = val(a), y = val(b);
      return (x < y ? -1 : x > y ? 1 : a.index - b.index) * sort.dir;
    });
  }, [track, records, filter, query, favs, sort]);

  const toggleSort = (key: typeof sort.key) =>
    setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: 1 }));
  const arrow = (key: typeof sort.key) => (sort.key === key ? (sort.dir === 1 ? " ▲" : " ▼") : "");

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Question tracking</p>
        <h1 className="text-3xl font-bold tracking-tight">Question Tracker</h1>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist">
        {TABS.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => {
              setTab(k);
              setLimit(PAGE);
            }}
            className={cn(
              "press rounded-lg border-2 border-border px-3 py-1.5 text-sm font-bold",
              tab === k ? "bg-foreground text-background" : "bg-card",
            )}
          >
            {getTrack(k)!.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-4">
        {[
          ["Completed", counts.done],
          ["Remaining", counts.total - counts.done],
          ["Total", counts.total],
          ["Progress", `${pct}%`],
        ].map(([l, v]) => (
          <div key={l} className="rounded-lg border-2 border-border bg-card px-3 py-2">
            <div className="text-[0.65rem] uppercase text-muted-foreground">{l}</div>
            <div className="text-lg font-bold">{v}</div>
          </div>
        ))}
      </div>
      <div className="h-2 overflow-hidden rounded-full border border-border bg-muted">
        <div className="h-full bg-mint" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex flex-wrap gap-3 font-mono text-xs">
        {counts.byDiff.map((d) => (
          <span key={d.d} className={diffClass(d.d)}>
            {d.d.toUpperCase()} {d.done}/{d.total}
          </span>
        ))}
        {counts.byDiff.every((d) => d.total === 0) ? (
          <span className="text-muted-foreground">No difficulty data in this source.</span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="min-w-48 flex-1 rounded-md border-2 border-border bg-card px-3 py-1.5 text-sm"
          placeholder="Search problem name"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
        />
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setLimit(PAGE);
              }}
              className={cn(
                "rounded-md border border-border px-2 py-1 font-mono text-[0.7rem] font-bold",
                filter === f ? "bg-foreground text-background" : "bg-card text-muted-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border-2 border-border bg-zinc-950 text-zinc-100">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-zinc-900 text-left font-mono text-[0.7rem] uppercase tracking-wide text-zinc-400">
            <tr>
              <th className="w-16 px-3 py-2">
                <button onClick={() => toggleSort("status")}>Status{arrow("status")}</button>
              </th>
              <th className="w-12 px-2 py-2">Star</th>
              <th className="px-3 py-2">
                <button onClick={() => toggleSort("name")}>Problem{arrow("name")}</button>
              </th>
              <th className="w-28 px-3 py-2">
                <button onClick={() => toggleSort("difficulty")}>Difficulty{arrow("difficulty")}</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((item, i) => {
              const done = isDone(item.id);
              const fav = !!favs[favId(item.id)];
              return (
                <tr key={item.id} className={i % 2 ? "bg-zinc-900/60" : "bg-zinc-950"}>
                  <td className="px-3 py-1.5">
                    <button
                      aria-label={done ? "Mark not completed" : "Mark completed"}
                      onClick={() =>
                        setItemStatus(track.key, item.id, done ? "Not Started" : track.kind === "code" ? "Solved" : "Completed")
                      }
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full border-2 text-[0.65rem] font-bold",
                        done ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-500 hover:border-emerald-400",
                      )}
                    >
                      {done ? "✓" : ""}
                    </button>
                  </td>
                  <td className="px-2 py-1.5">
                    <button
                      aria-label={fav ? "Unfavorite" : "Favorite"}
                      onClick={() => toggle(favId(item.id))}
                      className={fav ? "text-amber-400" : "text-zinc-500 hover:text-amber-300"}
                    >
                      {fav ? "★" : "☆"}
                    </button>
                  </td>
                  <td className="px-3 py-1.5">
                    <span className="text-zinc-500">{item.index}. </span>
                    {item.link ? (
                      <a href={item.link} target="_blank" rel="noreferrer" className="hover:underline">
                        {item.name} <span className="text-zinc-400">↗</span>
                      </a>
                    ) : (
                      item.name
                    )}
                    <div className="font-mono text-[0.65rem] text-zinc-500">{item.group}</div>
                  </td>
                  <td
                    className={cn(
                      "px-3 py-1.5 font-mono text-xs font-bold",
                      item.difficulty === "Easy"
                        ? "text-emerald-400"
                        : item.difficulty === "Medium"
                          ? "text-amber-400"
                          : item.difficulty === "Hard"
                            ? "text-rose-400"
                            : "text-zinc-500",
                    )}
                  >
                    {item.difficulty ?? "—"}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-zinc-500">
                  No questions match.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {rows.length > limit ? (
        <button
          onClick={() => setLimit(limit + PAGE)}
          className="press rounded-lg border-2 border-border bg-card px-3 py-1.5 text-sm font-bold"
        >
          Show {Math.min(PAGE, rows.length - limit)} more ({rows.length - limit} left)
        </button>
      ) : null}
    </div>
  );
}
