import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Btn, Chip, Empty, Panel, SectionHead, inputClass } from "@/components/ui/primitives";
import { prettyDate, todayKey } from "@/lib/date";
import { useStore, type Task } from "@/lib/store";
import { TRACKS } from "@/lib/tracks";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — SDE Prep OS" },
      {
        name: "description",
        content: "Custom study tasks with date, subject, category and priority, on top of the generated plan.",
      },
      { property: "og:title", content: "Tasks — SDE Prep OS" },
      { property: "og:description", content: "Your own tasks alongside the generated study plan." },
    ],
  }),
  component: TasksPage,
});

const CATEGORIES = ["Study", "Practice", "Revision", "Project", "Interview", "Admin"];
const PRIORITIES: Task["priority"][] = ["High", "Medium", "Low"];

function TasksPage() {
  const { state, addTask, toggleTask, removeTask, moveTask } = useStore();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayKey());
  const [subject, setSubject] = useState(TRACKS[0]!.label);
  const [category, setCategory] = useState(CATEGORIES[0]!);
  const [priority, setPriority] = useState<Task["priority"]>("Medium");
  const [filter, setFilter] = useState<"all" | "open" | "done">("open");

  const tasks = [...state.tasks]
    .filter((t) => (filter === "all" ? true : filter === "open" ? !t.done : t.done))
    .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? -1 : 1));

  const submit = () => {
    if (!title.trim()) return;
    addTask({ title: title.trim(), date, subject, category, priority });
    setTitle("");
  };

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Your own work</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Tasks</h1>
      </Panel>

      <Panel className="p-4">
        <SectionHead title="Add a task" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <input
            className={inputClass}
            placeholder="Task title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
          <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
          <select className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)}>
            {TRACKS.map((t) => (
              <option key={t.key} value={t.label}>
                {t.label}
              </option>
            ))}
          </select>
          <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={priority}
            onChange={(e) => setPriority(e.target.value as Task["priority"])}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} priority
              </option>
            ))}
          </select>
          <Btn onClick={submit}>+ Add task</Btn>
        </div>
      </Panel>

      <SectionHead
        title="Task list"
        sub={`${state.tasks.filter((t) => !t.done).length} open`}
        right={
          <div className="flex gap-1.5">
            {(["open", "done", "all"] as const).map((f) => (
              <Btn key={f} size="sm" variant={filter === f ? "accent" : "outline"} onClick={() => setFilter(f)}>
                {f}
              </Btn>
            ))}
          </div>
        }
      />

      {tasks.length === 0 ? (
        <Empty>No tasks here yet.</Empty>
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => (
            <Panel key={t.id} flat className="flex flex-wrap items-center gap-2 p-3">
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => toggleTask(t.id)}
                className="h-5 w-5 shrink-0 accent-mint"
                aria-label={`Mark ${t.title} done`}
              />
              <span className={`min-w-0 flex-1 text-sm font-bold ${t.done ? "line-through opacity-60" : ""}`}>
                {t.title}
              </span>
              <Chip accent={t.priority === "High" ? "coral" : t.priority === "Medium" ? "sun" : "sky"}>
                {t.priority}
              </Chip>
              <Chip accent="ink">{t.subject}</Chip>
              <Chip accent="grape">{t.category}</Chip>
              <span className="font-mono text-xs text-muted-foreground">{prettyDate(t.date)}</span>
              <input
                type="date"
                className="rounded-md border-2 border-border bg-card px-1.5 py-0.5 font-mono text-xs"
                value={t.date}
                onChange={(e) => moveTask(t.id, e.target.value)}
                aria-label="Move task"
              />
              <Btn size="sm" variant="outline" onClick={() => removeTask(t.id)}>
                Delete
              </Btn>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
