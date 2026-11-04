import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { revisionQueue } from "@/lib/plan";
import { useStore } from "@/lib/store";
import { StatusButton, DifficultyBadge } from "@/components/UnifiedTrackerTable";
import { NoteModal } from "@/components/NoteModal";
import { cn } from "@/lib/utils";
import type { TrackItem } from "@/lib/tracks";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Revision Queue - SDE Prep OS" },
      {
        name: "description",
        content:
          "Everything flagged as Revision Needed or Revisit, ready for spaced repetition in the unified table layout.",
      },
    ],
  }),
  component: ReviewsPage,
});

export function ReviewsPage() {
  const { state, setItemStatus } = useStore();
  const queue = revisionQueue(state);
  const groups = [...new Set(queue.map((q) => q.track.key))];
  const [noteTarget, setNoteTarget] = useState<{ trackKey: string; item: TrackItem } | null>(null);

  return (
    <div className="space-y-5 text-gray-900 dark:text-zinc-100">
      {/* ─── Header ───────────────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700 dark:bg-red-950/40 dark:text-red-400">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
              <span>SPACED REPETITION QUEUE</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Revision Queue
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
              Topics and problems flagged as <strong>Revision Needed</strong> or{" "}
              <strong>Revisit</strong>.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-red-50 px-3.5 py-1 text-xs font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
              {queue.length} In Queue
            </span>
            <span className="rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {groups.length} Tracks Affected
            </span>
          </div>
        </div>
      </div>

      {/* ─── Grouped Tables ───────────────────────────────── */}
      {queue.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm font-medium text-gray-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500">
          🎉 Revision queue is empty! Mark any problem as <strong>Revision Needed</strong> or{" "}
          <strong>Revisit</strong> to queue it here.
        </div>
      ) : (
        groups.map((key) => {
          const items = queue.filter((q) => q.track.key === key);
          const track = items[0]!.track;

          return (
            <div key={key} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {track.label} ({items.length} to revise)
                </span>
                <Link
                  to="/tracks/$trackId"
                  params={{ trackId: track.key }}
                  className="text-xs font-semibold text-gray-500 hover:text-blue-600 transition-colors"
                >
                  Open {track.label} Tracker →
                </Link>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <table className="w-full min-w-[700px] text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
                    <tr>
                      <th className="w-16 px-3 py-2.5 text-center">STATUS</th>
                      <th className="w-12 px-3 py-2.5 text-center">#</th>
                      <th className="px-4 py-2.5">TOPIC / PROBLEM</th>
                      <th className="w-40 px-3 py-2.5">CATEGORY</th>
                      <th className="w-24 px-3 py-2.5">DIFFICULTY</th>
                      <th className="w-20 px-2 py-2.5 text-center">SOURCE</th>
                      <th className="w-14 px-2 py-2.5 text-center">NOTE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
                    {items.map(({ item }) => {
                      const rec = state.items[track.key]?.[item.id];
                      const currentStatus = rec?.status;

                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-blue-50/30 dark:hover:bg-zinc-800/50"
                        >
                          {/* STATUS */}
                          <td className="px-3 py-2.5 text-center">
                            <StatusButton
                              status={currentStatus}
                              onChange={(ns) => setItemStatus(track.key, item.id, ns)}
                            />
                          </td>

                          {/* # */}
                          <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold text-gray-400 dark:text-zinc-500">
                            {item.index}
                          </td>

                          {/* TOPIC / PROBLEM */}
                          <td className="px-4 py-2.5">
                            {item.link ? (
                              <a
                                href={item.link}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs sm:text-sm font-bold text-gray-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400 transition-colors"
                              >
                                {item.name}
                              </a>
                            ) : (
                              <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-zinc-100">
                                {item.name}
                              </span>
                            )}
                          </td>

                          {/* CATEGORY */}
                          <td className="px-3 py-2.5">
                            <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                              {item.group}
                            </span>
                          </td>

                          {/* DIFFICULTY */}
                          <td className="px-3 py-2.5">
                            <DifficultyBadge difficulty={item.difficulty} />
                          </td>

                          {/* SOURCE */}
                          <td className="px-2 py-2.5 text-center">
                            {item.link ? (
                              <a
                                href={item.link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-6 w-6 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                              >
                                🔗
                              </a>
                            ) : (
                              <span className="text-gray-300 text-xs">-</span>
                            )}
                          </td>

                          {/* NOTE */}
                          <td className="px-2 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => setNoteTarget({ trackKey: track.key, item })}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
                            >
                              📝
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      )}

      {/* Note Modal */}
      {noteTarget && (
        <NoteModal
          isOpen={!!noteTarget}
          onClose={() => setNoteTarget(null)}
          trackKey={noteTarget.trackKey}
          itemId={noteTarget.item.id}
          itemName={noteTarget.item.name}
          itemCategory={noteTarget.item.group}
        />
      )}
    </div>
  );
}
