import { useState } from "react";

import { Btn, Chip, Panel, inputClass } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import {
  isDoneStatus,
  needsRevision,
  statusesFor,
  type ItemStatus,
  type Track,
  type TrackItem,
} from "@/lib/tracks";

const difficultyAccent = (d?: string) =>
  d === "Easy" ? "mint" : d === "Medium" ? "sun" : d === "Hard" ? "coral" : "ink";

export function StatusRadios({
  track,
  item,
  compact,
}: {
  track: Track;
  item: TrackItem;
  compact?: boolean;
}) {
  const { record, setItemStatus } = useStore();
  const current = (record(track.key, item.id)?.status ?? "Not Started") as ItemStatus;
  const name = `${track.key}-${item.id}`;
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", compact && "gap-1")}>
      {statusesFor(track.kind).map((status) => {
        const active = current === status;
        return (
          <label
            key={status}
            className={cn(
              "press cursor-pointer rounded-md border-2 border-border px-2 py-0.5 font-mono text-[0.65rem] font-bold tracking-wide uppercase",
              active
                ? isDoneStatus(status)
                  ? "bg-mint text-mint-foreground shadow-hard-sm"
                  : needsRevision(status)
                    ? "bg-coral text-coral-foreground shadow-hard-sm"
                    : "bg-sun text-sun-foreground shadow-hard-sm"
                : "bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={active}
              onChange={() => setItemStatus(track.key, item.id, status)}
            />
            {status}
          </label>
        );
      })}
    </div>
  );
}

export function ItemRow({ track, item }: { track: Track; item: TrackItem }) {
  const { record, patchItem } = useStore();
  const [open, setOpen] = useState(false);
  const rec = record(track.key, item.id);
  const done = isDoneStatus(rec?.status);

  return (
    <Panel flat className={cn("p-3", done && "bg-mint/10")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip accent={track.accent}>
              {track.badge} #{item.index}
            </Chip>
            {item.difficulty ? (
              <Chip accent={difficultyAccent(item.difficulty)}>{item.difficulty}</Chip>
            ) : null}
            {done ? <Chip accent="mint">✓ Completed</Chip> : null}
            {needsRevision(rec?.status) ? <Chip accent="coral">Revision</Chip> : null}
          </div>
          <p className="mt-1.5 text-sm leading-snug font-bold break-words">{item.name}</p>
          <p className="mt-0.5 font-mono text-[0.7rem] text-muted-foreground">
            {item.group}
            {item.meta ? ` · ${item.meta}` : ""}
            {rec?.completed ? ` · done ${rec.completed}` : ""}
            {rec?.attempts ? ` · ${rec.attempts} attempt${rec.attempts > 1 ? "s" : ""}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {item.link ? (
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className="press inline-flex items-center gap-1 rounded-lg border-2 border-border bg-card px-2.5 py-1 font-mono text-[0.65rem] font-bold tracking-wide uppercase shadow-hard-sm"
            >
              Open {track.short} ↗
            </a>
          ) : null}
          <Btn size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
            {open ? "Hide details" : "Details"}
          </Btn>
        </div>
      </div>

      <div className="mt-2.5">
        <StatusRadios track={track} item={item} />
      </div>

      {open ? (
        <div className="mt-3 grid gap-2 border-t-2 border-dashed border-border pt-3 sm:grid-cols-2">
          <input
            className={inputClass}
            placeholder="Time taken (e.g. 25m)"
            value={rec?.minutes ? String(rec.minutes) : ""}
            onChange={(e) =>
              patchItem(track.key, item.id, {
                minutes: Number(e.target.value.replace(/\D/g, "")) || 0,
              })
            }
          />
          <input
            className={inputClass}
            placeholder="Approach"
            value={rec?.approach ?? ""}
            onChange={(e) => patchItem(track.key, item.id, { approach: e.target.value })}
          />
          <input
            className={inputClass}
            placeholder="Time complexity"
            value={rec?.timeComplexity ?? ""}
            onChange={(e) => patchItem(track.key, item.id, { timeComplexity: e.target.value })}
          />
          <input
            className={inputClass}
            placeholder="Space complexity"
            value={rec?.spaceComplexity ?? ""}
            onChange={(e) => patchItem(track.key, item.id, { spaceComplexity: e.target.value })}
          />
          <textarea
            className={cn(inputClass, "sm:col-span-2")}
            rows={2}
            placeholder="Notes"
            value={rec?.notes ?? ""}
            onChange={(e) => patchItem(track.key, item.id, { notes: e.target.value })}
          />
        </div>
      ) : null}
    </Panel>
  );
}
