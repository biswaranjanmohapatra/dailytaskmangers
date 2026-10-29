import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  DEV_COURSE_RESOURCES,
  DEV_DOC_RESOURCES,
  DEV_RESOURCES,
  DEV_VIDEO_RESOURCES,
  type DevResource,
  type DevResourceKind,
} from "@/data/development";
import { useStore } from "@/lib/store";
import { scheduledDateFor } from "@/lib/roadmap";
import { StatusButton, YouTubeLogoIcon, ExternalLinkIcon } from "@/components/UnifiedTrackerTable";
import { NoteModal } from "@/components/NoteModal";
import { cn } from "@/lib/utils";
import { isDoneStatus, type ItemStatus } from "@/lib/tracks";

type Look = {
  badge: string;
  badgeClass: string;
  numberClass: string;
  titleHover: string;
  focusRing: string;
  action: string;
  actionTitle: string;
  actionClass: string;
};

// Full class names are spelled out so Tailwind can see them at build time.
const LOOKS: Record<DevResourceKind, Look> = {
  video: {
    badge: "VIDEO",
    badgeClass:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300",
    numberClass:
      "bg-red-100 text-red-700 border-red-200/60 dark:bg-red-950/70 dark:text-red-300 dark:border-red-900/50",
    titleHover: "hover:text-red-600 dark:hover:text-red-400",
    focusRing: "focus-visible:ring-red-500",
    action: "Watch Video",
    actionTitle: "Watch on YouTube (opens in a new tab)",
    actionClass: "bg-red-600 text-white hover:bg-red-700",
  },
  course: {
    badge: "COURSE",
    badgeClass:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300",
    numberClass: "",
    titleHover: "hover:text-violet-600 dark:hover:text-violet-400",
    focusRing: "focus-visible:ring-violet-500",
    action: "Open Course",
    actionTitle: "Open the course (opens in a new tab)",
    actionClass: "bg-violet-600 text-white hover:bg-violet-700",
  },
  documentation: {
    badge: "DOCUMENTATION",
    badgeClass:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300",
    numberClass: "",
    titleHover: "hover:text-blue-600 dark:hover:text-blue-400",
    focusRing: "focus-visible:ring-blue-500",
    action: "Read Docs",
    actionTitle: "Open the documentation (opens in a new tab)",
    actionClass:
      "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:text-blue-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:text-blue-400",
  },
  guide: {
    badge: "GUIDE",
    badgeClass:
      "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/50 dark:bg-teal-950/40 dark:text-teal-300",
    numberClass: "",
    titleHover: "hover:text-teal-600 dark:hover:text-teal-400",
    focusRing: "focus-visible:ring-teal-500",
    action: "Open Guide",
    actionTitle: "Open the guide (opens in a new tab)",
    actionClass:
      "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:text-teal-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:text-teal-400",
  },
};

type NoteTarget = { id: string; title: string; category: string };

export function DevelopmentResourceTracker({ trackKey = "development" }: { trackKey?: string }) {
  const { state, setItemStatus, patchItem } = useStore();
  const [activeNote, setActiveNote] = useState<NoteTarget | null>(null);

  const records = state.items[trackKey] ?? {};
  const schedule = state.plan?.schedule;

  const total = DEV_RESOURCES.length;
  const completed = DEV_RESOURCES.filter((r) => isDoneStatus(records[r.id]?.status)).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  /** Own planned date, else the roadmap's date, else (original plan only) the legacy default. */
  const plannedFor = (resource: DevResource): string =>
    records[resource.id]?.assigned ??
    scheduledDateFor(schedule, trackKey, resource.id) ??
    (schedule ? "" : (resource.legacyPlannedDate ?? ""));

  const renderRow = (resource: DevResource) => {
    const look = LOOKS[resource.kind];
    const rec = records[resource.id];
    const status = rec?.status;
    const done = isDoneStatus(status);
    const planned = plannedFor(resource);
    const isVideo = resource.kind === "video";

    return (
      <li
        key={resource.id}
        data-resource-id={resource.id}
        className={cn(
          "flex flex-col gap-3 rounded-xl border p-3.5 transition-all sm:p-4 md:flex-row md:items-center md:justify-between",
          done
            ? "border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-900/40 dark:bg-emerald-950/20"
            : "border-gray-200/80 bg-gray-50/40 hover:border-gray-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/40",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="shrink-0">
            <StatusButton
              status={status}
              onChange={(next: ItemStatus) => setItemStatus(trackKey, resource.id, next)}
            />
          </div>

          {isVideo && resource.videoNumber && (
            <span
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black",
                look.numberClass,
              )}
              aria-label={`Video ${resource.videoNumber}`}
            >
              {resource.videoNumber}
            </span>
          )}

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-bold text-gray-600 dark:text-zinc-300">
                {resource.techName}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider",
                  look.badgeClass,
                )}
              >
                {isVideo && <YouTubeLogoIcon className="h-3 w-3 shrink-0" />}
                <span>{look.badge}</span>
              </span>
            </div>

            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "group inline-flex items-center gap-1.5 rounded text-xs font-bold text-gray-900 transition-colors focus-visible:outline-none focus-visible:ring-2 sm:text-sm dark:text-zinc-100",
                look.titleHover,
                look.focusRing,
              )}
              aria-label={`${resource.title} (opens in a new tab)`}
            >
              <span className="truncate">{resource.title}</span>
              <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:text-zinc-500" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-gray-200/60 pt-2 md:justify-end md:border-t-0 md:pt-0 dark:border-zinc-800">
          <label className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-gray-400 dark:text-zinc-500">
              Planned:
            </span>
            <input
              type="date"
              value={planned}
              onChange={(e) => patchItem(trackKey, resource.id, { assigned: e.target.value })}
              className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-700 shadow-2xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              aria-label={`Planned date for ${resource.title}`}
            />
          </label>

          {done && (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <span aria-hidden="true">✓</span>
              <span>{rec?.completed ?? "Completed"}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() =>
              setActiveNote({ id: resource.id, title: resource.title, category: resource.techName })
            }
            title={rec?.notes ? `Notes: ${rec.notes}` : "Add notes and key takeaways"}
            aria-label={`Notes for ${resource.title}`}
            className={cn(
              "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
              rec?.notes
                ? "bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-400"
                : "text-gray-400 hover:bg-gray-200/60 hover:text-gray-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-300",
            )}
          >
            <span className="text-sm" aria-hidden="true">
              📝
            </span>
          </button>

          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            title={look.actionTitle}
            aria-label={`${look.action}: ${resource.title} (opens in a new tab)`}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-xs transition-all focus-visible:outline-none focus-visible:ring-2 active:scale-95",
              look.actionClass,
              look.focusRing,
            )}
          >
            {isVideo && <YouTubeLogoIcon className="h-3.5 w-3.5 fill-white" />}
            <span>{look.action}</span>
            <ExternalLinkIcon className="h-3 w-3" />
          </a>
        </div>
      </li>
    );
  };

  const section = (
    id: string,
    heading: string,
    badge: string,
    badgeClass: string,
    subtitle: string,
    resources: DevResource[],
    extra?: ReactNode,
  ) => (
    <section
      aria-labelledby={id}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
        <div className="flex items-center gap-2">
          <h2 id={id} className="text-sm font-bold text-gray-900 dark:text-white">
            {heading}
          </h2>
          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", badgeClass)}>
            {badge}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-zinc-400">
          <span>{subtitle}</span>
          {extra}
        </div>
      </div>
      <ul className="space-y-3 p-3 sm:p-4">{resources.map(renderRow)}</ul>
    </section>
  );

  return (
    <div className="space-y-6 text-gray-900 dark:text-zinc-100">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" aria-hidden="true" />
              <span>DEVELOPMENT RESOURCES</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              React, Node.js, Java, Python &amp; Tailwind CSS
            </h1>
            <p className="mt-0.5 max-w-2xl text-xs text-gray-500 dark:text-zinc-400">
              Videos, a course and official docs, each tracked on its own with status, planned
              date, completion date and notes. Links open the exact resource in a new tab.
            </p>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <div className="text-xs font-bold text-gray-500 dark:text-zinc-400">
                Resources completed
              </div>
              <div className="text-base font-extrabold text-gray-900 dark:text-white">
                {completed} / {total}
              </div>
            </div>
            <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">{pct}%</div>
          </div>
        </div>

        <div
          className="mt-4 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Development resources completed"
        >
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {section(
        "dev-videos",
        "Video Tutorials",
        `${DEV_VIDEO_RESOURCES.length} videos`,
        "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
        "In study order: React, Node.js, Java",
        DEV_VIDEO_RESOURCES,
      )}

      {section(
        "dev-courses",
        "Courses",
        `${DEV_COURSE_RESOURCES.length} course`,
        "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
        "BigBinary Academy",
        DEV_COURSE_RESOURCES,
      )}

      {section(
        "dev-docs",
        "Documentation & Guides",
        `${DEV_DOC_RESOURCES.length} resources`,
        "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
        "Tailwind CSS official docs",
        DEV_DOC_RESOURCES,
        <Link
          to="/tracks/$trackId"
          params={{ trackId: "react" }}
          className="inline-flex items-center font-bold text-blue-600 hover:underline dark:text-blue-400"
        >
          React chapters ↗
        </Link>,
      )}

      {activeNote && (
        <NoteModal
          isOpen={Boolean(activeNote)}
          onClose={() => setActiveNote(null)}
          trackKey={trackKey}
          itemId={activeNote.id}
          itemName={activeNote.title}
          itemCategory={activeNote.category}
        />
      )}
    </div>
  );
}
