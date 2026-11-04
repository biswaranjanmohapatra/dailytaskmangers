import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { prettyDate, todayKey } from "@/lib/date";
import { useStore, type Task } from "@/lib/store";
import { TRACKS } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks - SDE Prep OS" },
      {
        name: "description",
        content:
          "Custom study tasks with date, subject, category and priority in the unified compact tracker format.",
      },
    ],
  }),
  component: TasksPage,
});

const CATEGORIES = ["Study", "Practice", "Revision", "Project", "Interview", "Admin"];
const PRIORITIES: Task["priority"][] = ["High", "Medium", "Low"];

export function TasksPage() {
  const { state, addTask, toggleTask, removeTask, moveTask } = useStore();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayKey());
  const [subject, setSubject] = useState(TRACKS[0]!.label);
  const [category, setCategory] = useState(CATEGORIES[0]!);
  const [priority, setPriority] = useState<Task["priority"]>("Medium");
  const [filter, setFilter] = useState<"all" | "open" | "done">("open");

  const tasks = [...state.tasks]
    .filter((t) => (filter === "all" ? true : filter === "open" ? !t.done : t.done))
    .sort((a, b) =>
      a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? -1 : 1,
    );

  const submit = () => {
    if (!title.trim()) return;
    addTask({ title: title.trim(), date, subject, category, priority });
    setTitle("");
  };

  const openCount = state.tasks.filter((t) => !t.done).length;
  const doneCount = state.tasks.filter((t) => t.done).length;

  return (
    <div className="space-y-5 text-gray-900 dark:text-zinc-100">
      {/* ─── Header ───────────────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              <span>CUSTOM PLANNER</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Daily & Custom Tasks
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
              Create custom tasks alongside the scheduled SDE preparation plan.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="rounded-full bg-blue-50 px-3 py-1 font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {openCount} Open
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              {doneCount} Completed
            </span>
          </div>
        </div>
      </div>

      {/* ─── Add Task Panel ───────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-3">
          + Add New Task
        </h3>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <input
            className="lg:col-span-2 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            placeholder="Task title (e.g. Revise Binary Search 2D)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
          <input
            type="date"
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-700 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <select
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-700 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            {TRACKS.map((t) => (
              <option key={t.key} value={t.label}>
                {t.label}
              </option>
            ))}
          </select>
          <select
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-700 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={submit}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition-colors cursor-pointer"
          >
            + Add Task
          </button>
        </div>
      </div>

      {/* ─── Task Filter Tags ─────────────────────────────── */}
      <div className="flex items-center gap-2">
        {[
          { key: "open" as const, label: "Open Tasks", count: openCount },
          { key: "done" as const, label: "Completed", count: doneCount },
          { key: "all" as const, label: "All Tasks", count: state.tasks.length },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer shadow-xs",
              filter === f.key
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
            )}
          >
            <span>{f.label}</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                filter === f.key
                  ? "bg-blue-800 text-white"
                  : "bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-zinc-400",
              )}
            >
              {f.count}
            </span>
          </button>
        ))}
      </div>

      {/* ─── Tasks Table (Matching Compact Layout) ────────── */}
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
            <tr>
              <th className="w-16 px-3 py-3 text-center">STATUS</th>
              <th className="px-4 py-3">TASK TITLE</th>
              <th className="w-36 px-3 py-3">SUBJECT</th>
              <th className="w-28 px-3 py-3">CATEGORY</th>
              <th className="w-28 px-3 py-3">PRIORITY</th>
              <th className="w-32 px-3 py-3 text-center">DATE</th>
              <th className="w-20 px-3 py-3 text-center">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
            {tasks.map((task) => (
              <tr
                key={task.id}
                className={cn(
                  "transition-colors hover:bg-blue-50/30 dark:hover:bg-zinc-800/50",
                  task.done && "bg-emerald-50/20 dark:bg-emerald-950/10",
                )}
              >
                {/* STATUS CHECK */}
                <td className="px-3 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all cursor-pointer mx-auto",
                      task.done
                        ? "border-emerald-500 bg-emerald-500 text-white shadow-xs"
                        : "border-gray-300 bg-white hover:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800",
                    )}
                  >
                    {task.done && (
                      <svg viewBox="0 0 16 16" className="h-3 w-3 text-white" fill="currentColor">
                        <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
                      </svg>
                    )}
                  </button>
                </td>

                {/* TASK TITLE */}
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      "text-xs sm:text-sm font-bold",
                      task.done
                        ? "text-gray-400 line-through dark:text-zinc-500"
                        : "text-gray-900 dark:text-zinc-100",
                    )}
                  >
                    {task.title}
                  </span>
                </td>

                {/* SUBJECT */}
                <td className="px-3 py-3">
                  <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    {task.subject}
                  </span>
                </td>

                {/* CATEGORY */}
                <td className="px-3 py-3">
                  <span className="inline-block rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold text-purple-700 dark:bg-purple-950/50 dark:text-purple-300">
                    {task.category}
                  </span>
                </td>

                {/* PRIORITY */}
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                      task.priority === "High"
                        ? "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300"
                        : task.priority === "Medium"
                          ? "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
                          : "bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300",
                    )}
                  >
                    {task.priority}
                  </span>
                </td>

                {/* DATE */}
                <td className="px-3 py-3 text-center text-xs font-mono text-gray-500 dark:text-zinc-400">
                  {prettyDate(task.date)}
                </td>

                {/* ACTIONS */}
                <td className="px-3 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    title="Delete task"
                    className="text-gray-400 hover:text-red-600 transition-colors cursor-pointer text-xs"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}

            {tasks.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-12 text-center text-sm font-medium text-gray-400 dark:text-zinc-500"
                >
                  No tasks in this view. Add one above!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
