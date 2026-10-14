import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  DEV_RESOURCES,
  DEV_VIDEO_RESOURCES,
  type DevResource,
  type DevVideoResource,
} from "@/data/development";
import { useStore } from "@/lib/store";
import { StatusButton, YouTubeLogoIcon, ExternalLinkIcon } from "@/components/UnifiedTrackerTable";
import { NoteModal } from "@/components/NoteModal";
import { cn } from "@/lib/utils";
import type { ItemStatus } from "@/lib/tracks";

export function DevelopmentResourceTracker({ trackKey = "development" }: { trackKey?: string }) {
  const { state, setItemStatus, patchItem } = useStore();
  const [activeNoteItem, setActiveNoteItem] = useState<{
    id: string;
    title: string;
    category?: string;
  } | null>(null);

  const records = state.items[trackKey] || {};

  // Stats calculation over all development resources
  const total = DEV_RESOURCES.length;
  const completed = DEV_RESOURCES.filter((r) => {
    const st = records[r.id]?.status;
    return st === "Solved" || st === "Completed" || st === "Strong";
  }).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Separate documentation resources to preserve existing tracking
  const docResources = DEV_RESOURCES.filter((r) => r.type === "Documentation");

  const openNote = (item: { id: string; title: string; category?: string }) => {
    setActiveNoteItem(item);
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
              Track official video tutorials and documentation with clickable titles, independent
              status, planned dates, completion dates, and notes.
            </p>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <div className="text-xs font-bold text-gray-500 dark:text-zinc-400">
                Resources Completed
              </div>
              <div className="text-base font-extrabold text-gray-900 dark:text-white">
                {completed} / {total} Completed
              </div>
            </div>
            <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">{pct}%</div>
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

      {/* ─── Video Resources (Ordered: 01 Tailwind, 02 React.js, 03 Node.js) ─── */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
          <div className="flex items-center gap-2">
            <YouTubeLogoIcon className="h-4 w-4 shrink-0 text-red-600" />
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Video Resources</h2>
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300">
              {DEV_VIDEO_RESOURCES.length} Videos
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            Official video tutorials in structured sequence
          </p>
        </div>

        <div className="divide-y divide-gray-100 p-3 sm:p-4 space-y-3 sm:space-y-3 dark:divide-zinc-800/80">
          {DEV_VIDEO_RESOURCES.map((video: DevVideoResource) => {
            const rec = records[video.id];
            const currentStatus = rec?.status;
            const isSolved =
              currentStatus === "Solved" ||
              currentStatus === "Completed" ||
              currentStatus === "Strong";
            const plannedDate = rec?.assigned || video.plannedDate || "";
            const completionDate = isSolved ? rec?.completed || "Completed" : "—";

            return (
              <div
                key={video.id}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border p-3.5 sm:p-4 transition-all md:flex-row md:items-center md:justify-between",
                  isSolved
                    ? "border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-900/40 dark:bg-emerald-950/20"
                    : "border-gray-200/80 bg-gray-50/40 hover:border-gray-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/40",
                )}
              >
                {/* Left: Status Toggle, Video Number, Tech Name, Type Badge, and Clickable Title */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Status Toggle Button */}
                  <div className="shrink-0">
                    <StatusButton
                      status={currentStatus}
                      onChange={(ns: ItemStatus) => setItemStatus(trackKey, video.id, ns)}
                    />
                  </div>

                  {/* Video Number (01, 02, 03) */}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-100 font-mono text-xs font-black text-red-700 dark:bg-red-950/70 dark:text-red-300 border border-red-200/60 dark:border-red-900/50">
                    {video.number}
                  </span>

                  {/* Meta & Title */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {/* Technology Name */}
                      <span className="text-xs font-bold text-gray-600 dark:text-zinc-300">
                        {video.techName}
                      </span>

                      {/* Resource Type: VIDEO */}
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                        <YouTubeLogoIcon className="h-3 w-3 shrink-0" />
                        <span>VIDEO</span>
                      </span>
                    </div>

                    {/* Clickable Title */}
                    <div>
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-900 transition-colors hover:text-red-600 dark:text-zinc-100 dark:hover:text-red-400"
                        title="Click to open video in new tab"
                      >
                        <span className="truncate">{video.title}</span>
                        <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-red-500 dark:text-zinc-500" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right: Planned Date, Completion Date, Notes Button, and Watch Video Action */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 md:pt-0 md:justify-end border-t md:border-t-0 border-gray-200/60 dark:border-zinc-800">
                  {/* Planned Date */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-gray-400 dark:text-zinc-500">
                      Planned:
                    </span>
                    <input
                      type="date"
                      value={plannedDate}
                      onChange={(e) => patchItem(trackKey, video.id, { assigned: e.target.value })}
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-700 shadow-2xs focus:border-red-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
                      title="Set planned study date"
                    />
                  </div>

                  {/* Completion Status */}
                  {isSolved && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <span>✓</span>
                      <span>{completionDate}</span>
                    </span>
                  )}

                  {/* Notes Action */}
                  <button
                    type="button"
                    onClick={() =>
                      openNote({
                        id: video.id,
                        title: video.title,
                        category: video.techName,
                      })
                    }
                    title={rec?.notes ? `Notes: ${rec.notes}` : "Add Notes & Key Takeaways"}
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                      rec?.notes
                        ? "bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-400"
                        : "text-gray-400 hover:bg-gray-200/60 hover:text-gray-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-300",
                    )}
                  >
                    <span className="text-sm">📝</span>
                  </button>

                  {/* Watch Video Action Button */}
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-red-700 active:scale-95 shrink-0"
                    title="Watch Video on YouTube"
                  >
                    <YouTubeLogoIcon className="h-3.5 w-3.5 fill-white" />
                    <span>Watch Video</span>
                    <ExternalLinkIcon className="h-3 w-3 text-white/90" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Documentation & Guides (Preserving Existing Resources) ─── */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              Official Documentation & Core Tracks
            </h2>
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              {docResources.length} Documentation
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-zinc-400">
            <span>BigBinary React chapters remain unchanged</span>
            <Link
              to="/tracks/$trackId"
              params={{ trackId: "react" }}
              className="inline-flex items-center font-bold text-blue-600 hover:underline dark:text-blue-400"
            >
              View 22 Chapters ↗
            </Link>
          </div>
        </div>

        <div className="divide-y divide-gray-100 p-3 sm:p-4 space-y-3 dark:divide-zinc-800/80">
          {docResources.map((doc: DevResource) => {
            const rec = records[doc.id];
            const currentStatus = rec?.status;
            const isSolved =
              currentStatus === "Solved" ||
              currentStatus === "Completed" ||
              currentStatus === "Strong";
            const plannedDate = rec?.assigned || doc.plannedDate || "";
            const completionDate = isSolved ? rec?.completed || "Completed" : "—";

            return (
              <div
                key={doc.id}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border p-3.5 sm:p-4 transition-all md:flex-row md:items-center md:justify-between",
                  isSolved
                    ? "border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-900/40 dark:bg-emerald-950/20"
                    : "border-gray-200/80 bg-gray-50/40 hover:border-gray-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/40",
                )}
              >
                {/* Left: Status Toggle, Tech Name, Type Badge, and Clickable Title */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="shrink-0">
                    <StatusButton
                      status={currentStatus}
                      onChange={(ns: ItemStatus) => setItemStatus(trackKey, doc.id, ns)}
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-xs font-bold text-gray-600 dark:text-zinc-300">
                        {doc.techName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
                        <span>📖</span>
                        <span>DOCUMENTATION</span>
                      </span>
                    </div>

                    <div>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-900 transition-colors hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                        title="Click to open documentation in new tab"
                      >
                        <span className="truncate">{doc.title}</span>
                        <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-500 dark:text-zinc-500" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right: Planned Date, Completion Date, Notes, and Open Action */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 md:pt-0 md:justify-end border-t md:border-t-0 border-gray-200/60 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-gray-400 dark:text-zinc-500">
                      Planned:
                    </span>
                    <input
                      type="date"
                      value={plannedDate}
                      onChange={(e) => patchItem(trackKey, doc.id, { assigned: e.target.value })}
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-700 shadow-2xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
                      title="Set planned study date"
                    />
                  </div>

                  {isSolved && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <span>✓</span>
                      <span>{completionDate}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      openNote({
                        id: doc.id,
                        title: doc.title,
                        category: doc.techName,
                      })
                    }
                    title={rec?.notes ? `Notes: ${rec.notes}` : "Add Notes & Key Takeaways"}
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                      rec?.notes
                        ? "bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-400"
                        : "text-gray-400 hover:bg-gray-200/60 hover:text-gray-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-300",
                    )}
                  >
                    <span className="text-sm">📝</span>
                  </button>

                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs transition-all hover:bg-gray-50 hover:text-blue-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-750 dark:hover:text-blue-400 shrink-0"
                    title="Open official documentation"
                  >
                    <span>Read Docs</span>
                    <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Notes Modal Dialog (reusing NoteModal) ───────────── */}
      {activeNoteItem && (
        <NoteModal
          isOpen={Boolean(activeNoteItem)}
          onClose={() => setActiveNoteItem(null)}
          trackKey={trackKey}
          itemId={activeNoteItem.id}
          itemName={activeNoteItem.title}
          itemCategory={activeNoteItem.category}
        />
      )}
    </div>
  );
}
