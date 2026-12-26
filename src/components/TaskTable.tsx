import { FileText, RotateCcw } from "lucide-react";
import { useState } from "react";

import { NoteModal } from "@/components/NoteModal";
import {
  BigBinaryLogoIcon,
  DocumentSourceIcon,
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
  "inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-gray-100 md:h-7 md:w-7 dark:hover:bg-zinc-800";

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
      <div className="panel overflow-visible">
        <table role="table" className="block w-full text-sm md:table">
          <thead className="hidden border-b border-border text-left text-xs font-semibold text-muted-foreground md:table-header-group">
            <tr>
              <th scope="col" className="w-14 py-2.5 pl-4">
                <span className="sr-only">Status</span>
              </th>
              <th scope="col" className="px-2 py-2.5">
                Task
              </th>
              <th scope="col" className="w-32 px-2 py-2.5">
                Subject
              </th>
              <th scope="col" className="w-20 px-2 py-2.5 text-right">
                Time
              </th>
              <th scope="col" className="w-40 py-2.5 pr-4 text-right">
                Open
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="block divide-y divide-border md:table-row-group">
            {tasks.map((task) => {
              const rec = state.items[task.trackKey]?.[task.originalItemId];
              const done = isDoneStatus(rec?.status);
              return (
                <tr
                  key={task.id}
                  role="row"
                  className={cn(
                    "grid grid-cols-[3rem_1fr_auto] items-center gap-x-1 px-2 py-2.5 transition-colors md:table-row",
                    // The card cannot clip its rows (the status menu reaches outside), so they are rounded.
                    "max-md:first:rounded-t-xl max-md:last:rounded-b-xl md:last:[&>td:first-child]:rounded-bl-xl md:last:[&>td:last-child]:rounded-br-xl",
                    done &&
                      "max-md:bg-emerald-600/5 md:[&>td]:bg-emerald-600/5 dark:max-md:bg-emerald-400/5 dark:md:[&>td]:bg-emerald-400/5",
                  )}
                >
                  <td role="cell" className="row-span-2 text-center md:py-3 md:pl-4 md:text-left">
                    <StatusButton
                      status={rec?.status}
                      onChange={(s) => setItemStatus(task.trackKey, task.originalItemId, s)}
                    />
                  </td>
                  <td role="cell" className="col-span-2 min-w-0 md:px-2 md:py-3">
                    {task.directUrl ? (
                      <a
                        href={task.directUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mr-2 text-[0.9375rem] leading-snug font-semibold underline-offset-4 hover:underline"
                      >
                        {task.title}
                      </a>
                    ) : (
                      <span className="mr-2 text-[0.9375rem] leading-snug font-semibold">
                        {task.title}
                      </span>
                    )}
                    {task.carriedForward && !done ? (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap text-amber-800 dark:text-amber-300"
                        title="Left over from an earlier day"
                      >
                        <RotateCcw aria-hidden="true" className="h-3 w-3" />
                        Carried forward
                      </span>
                    ) : null}
                  </td>
                  <td
                    role="cell"
                    className="text-xs text-muted-foreground md:px-2 md:py-3 md:text-sm"
                  >
                    {task.category}
                    <span className="md:hidden"> · {task.minutes} min</span>
                  </td>
                  <td
                    role="cell"
                    className="hidden text-right text-muted-foreground tabular-nums md:table-cell md:px-2 md:py-3"
                  >
                    {task.minutes} min
                  </td>
                  <td role="cell" className="text-right whitespace-nowrap md:py-3 md:pr-4">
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
                    <button
                      type="button"
                      onClick={() => setNoteTarget(task)}
                      className={cn(
                        iconLink,
                        "cursor-pointer",
                        rec?.notes ? "text-blue-600 dark:text-blue-400" : "text-muted-foreground",
                      )}
                      aria-label={`${rec?.notes ? "Edit" : "Add"} notes for ${task.title}`}
                      title={rec?.notes ? `Notes: ${rec.notes}` : "Add notes"}
                    >
                      <FileText
                        aria-hidden="true"
                        className="h-4 w-4"
                        fill={rec?.notes ? "currentColor" : "none"}
                        fillOpacity={0.2}
                      />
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
