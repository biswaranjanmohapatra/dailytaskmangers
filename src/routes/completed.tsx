import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { monthDays, todayKey, weekDays, prettyDate } from "@/lib/date";
import { completions, countIn, countOn } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { TRACKS } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/completed")({
  head: () => ({
    meta: [
      { title: "Completed Work — SDE Prep OS" },
      {
        name: "description",
        content: "Every question, chapter and topic completed across the SDE preparation program.",
      },
    ],
  }),
  component: CompletedPage,
});

export function CompletedPage() {
  const { state } = useStore();
  const today = todayKey();
  const all = useMemo(() => completions(state), [state]);
  const [selectedTrack, setSelectedTrack] = useState("All");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(50);

  const filtered = all.filter(
    (c) =>
      (selectedTrack === "All" || c.trackKey === selectedTrack) &&
      (query.trim() === "" || c.name.toLowerCase().includes(query.trim().toLowerCase())),
  );

  return (
    <div className="space-y-5 text-gray-900 dark:text-zinc-100">
      {/* ─── Header ───────────────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>PROOF OF WORK</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Completed Log
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
              Complete history of every problem, chapter, and topic completed.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              {all.length} Total Finished
            </span>
          </div>
        </div>
      </div>

      {/* ─── Stats ────────────────────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            Done Today
          </div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {countOn(state, today)}
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            Done This Week
          </div>
          <div className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {countIn(state, weekDays(today))}
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            Done This Month
          </div>
          <div className="text-xl font-bold text-purple-600 dark:text-purple-400 mt-1">
            {countIn(state, monthDays(today))}
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            All Time Solved
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-white mt-1">{all.length}</div>
        </div>
      </div>

      {/* ─── Filters & Search ─────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="min-w-64 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          placeholder="Search completed items..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(50);
          }}
        />

        <select
          value={selectedTrack}
          onChange={(e) => {
            setSelectedTrack(e.target.value);
            setLimit(50);
          }}
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
        >
          <option value="All">All Tracks</option>
          {TRACKS.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {/* ─── Completed Table ──────────────────────────────── */}
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
            <tr>
              <th className="w-16 px-3 py-3 text-center">STATUS</th>
              <th className="px-4 py-3">COMPLETED ITEM</th>
              <th className="w-44 px-3 py-3">TRACK</th>
              <th className="w-36 px-3 py-3 text-center">COMPLETION DATE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
            {filtered.slice(0, limit).map((c) => (
              <tr
                key={`${c.trackKey}-${c.itemId}`}
                className="transition-colors hover:bg-emerald-50/20 dark:hover:bg-zinc-800/50"
              >
                <td className="px-3 py-3 text-center">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white mx-auto shadow-xs">
                    <svg viewBox="0 0 16 16" className="h-3 w-3 text-white" fill="currentColor">
                      <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
                    </svg>
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-zinc-100">
                    {c.name}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    {c.trackLabel}
                  </span>
                </td>
                <td className="px-3 py-3 text-center font-mono text-xs text-gray-500 dark:text-zinc-400">
                  {prettyDate(c.date)}
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-12 text-center text-sm font-medium text-gray-400 dark:text-zinc-500"
                >
                  No completed items in this view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > limit && (
        <div className="text-center pt-2 pb-6">
          <button
            type="button"
            onClick={() => setLimit((l) => l + 50)}
            className="rounded-xl border border-gray-300 bg-white px-6 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
          >
            Show 50 More ({filtered.length - limit} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
