import { lazy, useMemo, useState } from "react";

import { DayStack } from "@/components/DayStack";
import type { TodayTask } from "@/lib/plan";
import { Stage3D } from "./Stage3D";
import type { StackData } from "./TaskStackScene";

const Scene = lazy(() => import("./TaskStackScene"));

/** The day's tasks as a 3D stack, with the name of the slab under the pointer. */
export function DayStage({
  title,
  tasks,
  isDone,
  className,
}: {
  title: string;
  tasks: TodayTask[];
  isDone: (task: TodayTask) => boolean;
  className?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const state = tasks.map((t) => (isDone(t) ? 1 : 0)).join("");
  const data = useMemo<StackData>(
    () => ({
      title,
      tasks: tasks.map((t, i) => ({ id: t.id, label: t.category, done: state[i] === "1" })),
    }),
    [title, tasks, state],
  );
  const shown = data.tasks.findIndex((t) => t.id === active);
  return (
    <div className={className}>
      <Stage3D
        scene={Scene}
        data={data}
        active={active}
        onActive={setActive}
        still={<DayStack done={data.tasks.filter((t) => t.done).length} total={tasks.length} />}
        className="h-full"
      />
      <p
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 bottom-2 truncate text-center text-xs font-bold text-gray-600 dark:text-zinc-300"
      >
        {shown >= 0
          ? `${tasks[shown]!.title}, ${data.tasks[shown]!.done ? "finished" : "open"}`
          : null}
      </p>
    </div>
  );
}
