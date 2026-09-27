import { createFileRoute } from "@tanstack/react-router";

import { ItemRow } from "@/components/ItemRow";
import { Chip, Empty, Panel, SectionHead, Stat } from "@/components/ui/primitives";
import { revisionQueue } from "@/lib/plan";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Revision Queue — SDE Prep OS" },
      {
        name: "description",
        content: "Everything you flagged as Revision Needed or Revisit, grouped by track and ready to redo.",
      },
      { property: "og:title", content: "Revision Queue — SDE Prep OS" },
      { property: "og:description", content: "All work flagged for revision, in one queue." },
    ],
  }),
  component: ReviewsPage,
});

function ReviewsPage() {
  const { state } = useStore();
  const queue = revisionQueue(state);
  const groups = [...new Set(queue.map((q) => q.track.key))];

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Spaced repetition</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Revision queue</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Anything marked Revision Needed or Revisit lands here until you mark it done again.
        </p>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="In queue" value={queue.length} accent="coral" />
        <Stat label="Tracks affected" value={groups.length} accent="sun" />
        <Stat
          label="Oldest track"
          value={groups.length ? (queue[0]?.track.short ?? "—") : "—"}
          accent="grape"
          mono={false}
        />
      </div>

      {queue.length === 0 ? (
        <Empty>Revision queue is empty. Flag an item as Revision Needed and it shows up here.</Empty>
      ) : (
        groups.map((key) => {
          const items = queue.filter((q) => q.track.key === key);
          const track = items[0]!.track;
          return (
            <div key={key} className="space-y-2">
              <SectionHead title={track.label} sub={`${items.length} to revise`} />
              {items.map(({ item }) => (
                <ItemRow key={item.id} track={track} item={item} />
              ))}
            </div>
          );
        })
      )}

      {queue.length > 0 ? (
        <Panel flat className="p-3">
          <Chip accent="sky">Tip</Chip>
          <span className="ml-2 text-sm text-muted-foreground">
            Revision items are also offered again inside your daily plan.
          </span>
        </Panel>
      ) : null}
    </div>
  );
}
