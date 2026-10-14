import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { DEV_RESOURCES, type DevResource } from "@/data/development";
import { useStore } from "@/lib/store";
import { StatusButton, YouTubeLogoIcon } from "@/components/UnifiedTrackerTable";
import { cn } from "@/lib/utils";
import type { ItemStatus } from "@/lib/tracks";

export function ExternalLinkIcon({ className }: { className?: string }) {
  return (
    <svg
      className={cn("inline-block shrink-0", className || "h-3.5 w-3.5")}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
      />
    </svg>
  );
}

export function DevelopmentResourceTracker({
  trackKey = "development",
}: {
  trackKey?: string;
}) {
  const { state, setItemStatus, patchItem } = useStore();
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  const records = state.items[trackKey] || {};

  const categories: Array<"Tailwind CSS" | "React" | "Node.js"> = [
    "Tailwind CSS",
    "React",
    "Node.js",
  ];

  // Stats calculation
  const total = DEV_RESOURCES.length;
  const completed = DEV_RESOURCES.filter((r) => {
    const st = records[r.id]?.status;
    return st === "Solved" || st === "Completed" || st === "Strong";
  }).length;
  const pct = Math.round((completed / total) * 100);

  const openNoteDialog = (resource: DevResource) => {
    setEditingNoteId(resource.id);
    setNoteText(records[resource.id]?.notes || "");
  };

  const saveNote = () => {
    if (editingNoteId) {
      patchItem(trackKey, editingNoteId, { notes: noteText });
      setEditingNoteId(null);
    }
  };

  return (
    <div className="space-y-6 text-gray-900 dark:text-zinc-100">
      {/* ─── Header & Progress Summary ────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span>DEVELOPMENT LEARNING RESOURCES</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Tailwind CSS, React & Node.js Tracker
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400 max-w-2xl">
              Track official documentation and video tutorials with clickable titles, independent status, planned dates, completion dates, and notes.
            </p>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <div className="text-xs font-bold text-gray-500 dark:text-zinc-400">Resources Completed</div>
              <div className="text-base font-extrabold text-gray-900 dark:text-white">
                {completed} / {total} Completed
              </div>
            </div>
            <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
              {pct}%
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* ─── Compact Resource Tracker Tables Grouped by Category ─── */}
      <div className="space-y-6">
        {categories.map((category) => {
          const items = DEV_RESOURCES.filter((r) => r.category === category);
          return (
            <div
              key={category}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              {/* Category Subheader */}
              <div className="flex flex-wrap items-center justify-between border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-blue-500" />
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    {category}
                  </h3>
                  <span className="rounded-full bg-gray-200/80 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-zinc-700 dark:text-zinc-300">
                    {items.length} {items.length === 1 ? "Resource" : "Resources"}
                  </span>
                </div>

                {category === "React" && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-zinc-400">
                    <span>Existing BigBinary React chapters remain unchanged</span>
                    <Link
                      to="/tracks/$trackId"
                      params={{ trackId: "react" }}
                      className="inline-flex items-center font-bold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      View 22 Chapters ↗
                    </Link>
                  </div>
                )}
              </div>

              {/* Compact Tracker Table: STATUS | TOPIC | TYPE | PLANNED DATE | COMPLETION DATE | NOTE */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50/50 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/30 dark:text-zinc-400">
                    <tr>
                      <th className="w-16 px-3 py-3 text-center">STATUS</th>
                      <th className="px-4 py-3">TOPIC</th>
                      <th className="w-36 px-3 py-3">TYPE</th>
                      <th className="w-36 px-3 py-3">PLANNED DATE</th>
                      <th className="w-36 px-3 py-3">COMPLETION DATE</th>
                      <th className="w-16 px-2 py-3 text-center">NOTE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
                    {items.map((item) => {
                      const rec = records[item.id];
                      const currentStatus = rec?.status;
                      const isSolved =
                        currentStatus === "Solved" ||
                        currentStatus === "Completed" ||
                        currentStatus === "Strong";
                      const plannedDate = rec?.assigned || item.plannedDate || "";
                      const completionDate = isSolved ? rec?.completed || "Completed" : "—";

                      return (
                        <tr
                          key={item.id}
                          className={cn(
                            "transition-colors hover:bg-blue-50/30 dark:hover:bg-zinc-800/50",
                            isSolved && "bg-emerald-50/20 dark:bg-emerald-950/10"
                          )}
                        >
                          {/* STATUS */}
                          <td className="px-3 py-3 text-center">
                            <StatusButton
                              status={currentStatus}
                              onChange={(ns: ItemStatus) =>
                                setItemStatus(trackKey, item.id, ns)
                              }
                            />
                          </td>

                          {/* TOPIC — Mandatory Clickable Title */}
                          <td className="px-4 py-3">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400 transition-colors"
                            >
                              <span>{item.title}</span>
                              {item.type === "Documentation" ? (
                                <ExternalLinkIcon className="h-3.5 w-3.5 text-blue-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                              ) : (
                                <YouTubeLogoIcon className="h-4 w-4 shrink-0 text-red-600 group-hover:scale-110 transition-transform" />
                              )}
                            </a>
                          </td>

                          {/* TYPE */}
                          <td className="px-3 py-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap border",
                                item.type === "Documentation"
                                  ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
                                  : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                              )}
                            >
                              {item.type === "Documentation" ? "📖 " : "▶ "}
                              {item.type}
                            </span>
                          </td>

                          {/* PLANNED DATE */}
                          <td className="px-3 py-3">
                            <input
                              type="date"
                              value={plannedDate}
                              onChange={(e) =>
                                patchItem(trackKey, item.id, { assigned: e.target.value })
                              }
                              className="rounded-lg border border-gray-200 bg-gray-50/50 px-2 py-1 text-xs font-semibold text-gray-700 shadow-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
                              title="Click to change planned date"
                            />
                          </td>

                          {/* COMPLETION DATE */}
                          <td className="px-3 py-3 font-mono text-xs font-medium text-gray-600 dark:text-zinc-400">
                            {completionDate !== "—" ? (
                              <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                                <span>✓</span>
                                <span>{completionDate}</span>
                              </span>
                            ) : (
                              <span className="text-gray-300 dark:text-zinc-600">—</span>
                            )}
                          </td>

                          {/* NOTE */}
                          <td className="px-2 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => openNoteDialog(item)}
                              title={rec?.notes ? `Notes: ${rec.notes}` : "Add Notes & Takeaways"}
                              className={cn(
                                "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer",
                                rec?.notes
                                  ? "text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-400"
                                  : "text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-zinc-500 dark:hover:bg-zinc-800"
                              )}
                            >
                              <span className="text-sm">📝</span>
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
        })}
      </div>

      {/* ─── Notes Modal Dialog ───────────────────────────────── */}
      {editingNoteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Resource Notes & Takeaways
            </h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
              {DEV_RESOURCES.find((r) => r.id === editingNoteId)?.title}
            </p>
            <textarea
              className="mt-3 w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs font-medium text-gray-800 placeholder-gray-400 shadow-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
              rows={4}
              placeholder="Write your notes, key takeaways, code snippets, or revision remarks here..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
            />
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingNoteId(null)}
                className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveNote}
                className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
