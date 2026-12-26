import { useState } from "react";

import { NoteModal } from "@/components/NoteModal";
import {
  BigBinaryLogoIcon,
  DocumentSourceIcon,
  ExternalLinkIcon,
  LeetCodeLogoIcon,
  StatusButton,
  TufLogoIcon,
  YouTubeLogoIcon,
} from "@/components/UnifiedTrackerTable";
import type { TodayTask } from "@/lib/plan";
import { useStore } from "@/lib/store";
import { isDoneStatus } from "@/lib/tracks";
import { cn } from "@/lib/utils";

const iconLink =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-gray-100 md:h-7 md:w-7 dark:hover:bg-zinc-800";
const chip =
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap";

function TypeChip({ carried }: { carried: boolean }) {
  return carried ? (
    <span
      title="Left over from an earlier day"
      className={cn(chip, "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300")}
    >
      <span aria-hidden="true">↻</span> Carried forward
    </span>
  ) : (
    <span
      className={cn(
        chip,
        "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
      )}
    >
      <span aria-hidden="true">●</span> New
    </span>
  );
}

/**
 * A day's plan tasks. One table for the dashboard and Today; on a phone each row becomes a card,
 * so nothing is hidden behind sideways scrolling. The Android tests click the first button of a
 * `tbody tr` and read "emerald" in its class as finished.
 */
export function TaskTable({ tasks }: { tasks: TodayTask[] }) {
  const { state, setItemStatus } = useStore();
  const [noteTarget, setNoteTarget] = useState<TodayTask | null>(null);

  return (
    <>
      <div className="card">
        <table role="table" className="block w-full text-sm md:table">
          <thead className="hidden border-b border-gray-200 text-left text-[11px] font-bold tracking-wider text-gray-500 uppercase md:table-header-group dark:border-zinc-800 dark:text-zinc-400 [&_th]:bg-gray-50/80 dark:[&_th]:bg-zinc-800/60 [&_th:first-child]:rounded-tl-2xl [&_th:last-child]:rounded-tr-2xl">
            <tr>
              <th scope="col" className="w-16 px-3 py-3 text-center">
                Status
              </th>
              <th scope="col" className="w-10 px-2 py-3 text-center max-lg:hidden">
                #
              </th>
              <th scope="col" className="px-3 py-3">
                Task
              </th>
              <th scope="col" className="px-3 py-3">
                Category
              </th>
              <th scope="col" className="px-3 py-3 max-lg:hidden">
                Type
              </th>
              <th scope="col" className="px-3 py-3 text-center">
                Time
              </th>
              <th scope="col" className="px-2 py-3 text-center">
                Source
              </th>
              <th scope="col" className="px-2 py-3 text-center">
                Links
              </th>
              <th scope="col" className="px-2 py-3 pr-4 text-center">
                Note
              </th>
            </tr>
          </thead>
          <tbody
            role="rowgroup"
            className="block divide-y divide-gray-100 md:table-row-group dark:divide-zinc-800/80"
          >
            {tasks.map((task, i) => {
              const rec = state.items[task.trackKey]?.[task.originalItemId];
              const done = isDoneStatus(rec?.status);
              return (
                <tr
                  key={task.id}
                  role="row"
                  className={cn(
                    "grid grid-cols-[2.75rem_1fr_auto_auto_auto] items-center gap-x-1 px-2 py-3 transition-colors md:table-row",
                    // The card cannot clip its rows (the status menu reaches outside), so they are rounded.
                    "max-md:first:rounded-t-2xl max-md:last:rounded-b-2xl md:last:[&>td:first-child]:rounded-bl-2xl md:last:[&>td:last-child]:rounded-br-2xl",
                    done
                      ? "max-md:bg-emerald-50/70 md:[&>td]:bg-emerald-50/70 dark:max-md:bg-emerald-950/20 dark:md:[&>td]:bg-emerald-950/20"
                      : "md:hover:[&>td]:bg-blue-50/40 dark:md:hover:[&>td]:bg-zinc-800/50",
                  )}
                >
                  <td role="cell" className="row-span-2 text-center md:px-3 md:py-3">
                    <StatusButton
                      status={rec?.status}
                      onChange={(s) => setItemStatus(task.trackKey, task.originalItemId, s)}
                    />
                  </td>
                  <td
                    role="cell"
                    className="hidden text-center font-mono text-xs font-semibold text-gray-500 lg:table-cell dark:text-zinc-400"
                  >
                    {i + 1}
                  </td>
                  <td role="cell" className="col-span-4 min-w-0 pb-1 md:px-3 md:py-3">
                    {task.directUrl ? (
                      <a
                        href={task.directUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold text-gray-900 transition-colors hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                      >
                        {task.title}
                        <ExternalLinkIcon className="mb-0.5 ml-1.5 inline h-3.5 w-3.5 text-blue-500" />
                      </a>
                    ) : (
                      <span className="text-sm font-bold text-gray-900 dark:text-zinc-100">
                        {task.title}
                      </span>
                    )}
                  </td>
                  <td role="cell" className="md:px-3 md:py-3">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          chip,
                          "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
                        )}
                      >
                        {task.category}
                      </span>
                      <span className="lg:hidden">
                        <TypeChip carried={!!task.carriedForward} />
                      </span>
                      <span className="font-mono text-xs text-gray-500 md:hidden dark:text-zinc-400">
                        {task.minutes} min
                      </span>
                    </span>
                  </td>
                  <td role="cell" className="hidden px-3 py-3 lg:table-cell">
                    <TypeChip carried={!!task.carriedForward} />
                  </td>
                  <td
                    role="cell"
                    className="hidden px-3 py-3 text-center font-mono text-xs font-semibold whitespace-nowrap text-gray-600 md:table-cell dark:text-zinc-400"
                  >
                    {task.minutes} min
                  </td>
                  <td role="cell" className="text-center md:px-2 md:py-2">
                    {task.directUrl ? (
                      <a
                        href={task.directUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={iconLink}
                        aria-label={`Lesson for ${task.title}`}
                        title="Open the lesson"
                      >
                        {task.sourceType === "bigbinary" ? (
                          <BigBinaryLogoIcon className="h-4 w-4" />
                        ) : task.sourceType === "tuf" ? (
                          <TufLogoIcon className="h-4 w-4" />
                        ) : (
                          <DocumentSourceIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        )}
                      </a>
                    ) : null}
                  </td>
                  <td role="cell" className="text-center whitespace-nowrap md:px-2 md:py-2">
                    {task.lcUrl ? (
                      <a
                        href={task.lcUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={iconLink}
                        aria-label={`LeetCode problem for ${task.title}`}
                        title="Open on LeetCode"
                      >
                        <LeetCodeLogoIcon className="h-4 w-4" />
                      </a>
                    ) : null}
                    {task.ytUrl ? (
                      <a
                        href={task.ytUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={iconLink}
                        aria-label={`Video for ${task.title}`}
                        title="Watch the video"
                      >
                        <YouTubeLogoIcon className="h-4 w-4" />
                      </a>
                    ) : null}
                  </td>
                  <td role="cell" className="text-center md:px-2 md:py-2 md:pr-4">
                    <button
                      type="button"
                      onClick={() => setNoteTarget(task)}
                      className={cn(
                        iconLink,
                        "cursor-pointer",
                        rec?.notes && "bg-blue-50 dark:bg-blue-950/40",
                      )}
                      aria-label={`${rec?.notes ? "Edit" : "Add"} notes for ${task.title}`}
                      title={rec?.notes ? `Notes: ${rec.notes}` : "Add notes"}
                    >
                      <span aria-hidden="true">📝</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {noteTarget ? (
        <NoteModal
          isOpen
          onClose={() => setNoteTarget(null)}
          trackKey={noteTarget.trackKey}
          itemId={noteTarget.originalItemId}
          itemName={noteTarget.title}
          itemCategory={noteTarget.category}
        />
      ) : null}
    </>
  );
}
