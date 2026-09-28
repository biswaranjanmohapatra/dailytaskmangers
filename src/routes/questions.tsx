import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { A2Z_PROBLEMS } from "@/data/striverA2z";
import { type ItemStatus } from "@/lib/tracks";
import { A2ZProblemCard } from "@/components/A2ZProblemCard";

export const Route = createFileRoute("/questions")({
  head: () => ({
    meta: [
      { title: "Striver A2Z DSA Sheet — Question Tracker" },
      {
        name: "description",
        content:
          "Official Striver A2Z DSA Sheet Question Tracker with verified TakeUForward, LeetCode, and YouTube solution links.",
      },
    ],
  }),
  component: StriverA2ZQuestionsPage,
});

const PAGE_SIZE = 50;

type FilterTab = "All" | "Not Started" | "Attempted" | "Solved" | "Revisit" | "Revision Needed";

export function StriverA2ZQuestionsPage() {
  const { state } = useStore();

  const [activeTab, setActiveTab] = useState<FilterTab>("All");
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState<string>("All");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const records = state.items["striver-a2z"] || {};

  const allTopics = useMemo(() => {
    return ["All Topics", ...new Set(A2Z_PROBLEMS.map((p) => p.section))];
  }, []);

  // ─── Stats ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    let solved = 0;
    let attempted = 0;
    let revisit = 0;
    let revision = 0;
    let notStarted = 0;

    A2Z_PROBLEMS.forEach((p) => {
      const st = records[p.id]?.status;
      if (st === "Solved" || st === "Completed") solved++;
      else if (st === "Attempted") attempted++;
      else if (st === "Revisit") revisit++;
      else if (st === "Revision Needed") revision++;
      else notStarted++;
    });

    const total = A2Z_PROBLEMS.length;
    const pct = total ? Math.round((solved / total) * 100) : 0;
    return { total, solved, attempted, revisit, revision, notStarted, pct };
  }, [records]);

  // ─── Filtered Problem Cards ────────────────────────────────
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return A2Z_PROBLEMS.filter((p) => {
      // Text search
      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchSection = p.section.toLowerCase().includes(q);
        const matchIndex = p.index.toString() === q;
        if (!matchName && !matchSection && !matchIndex) return false;
      }

      // Topic filter
      if (topicFilter !== "All" && topicFilter !== "All Topics" && p.section !== topicFilter) return false;

      // Difficulty filter
      if (difficultyFilter !== "All" && difficultyFilter !== "All Difficulties" && p.difficulty !== difficultyFilter) {
        return false;
      }

      // Status dropdown filter
      const st = records[p.id]?.status || "Not Started";
      const isDone = st === "Solved" || st === "Completed";

      if (statusFilter !== "All" && statusFilter !== "All Status") {
        if (statusFilter === "Solved" && !isDone) return false;
        if (statusFilter === "Not Started" && isDone) return false;
        if (statusFilter !== "Solved" && statusFilter !== "Not Started" && st !== statusFilter) return false;
      }

      // Tab filter
      if (activeTab === "Solved") return isDone;
      if (activeTab === "Not Started") return !records[p.id]?.status || records[p.id]?.status === "Not Started";
      if (activeTab === "Attempted") return st === "Attempted";
      if (activeTab === "Revisit") return st === "Revisit";
      if (activeTab === "Revision Needed") return st === "Revision Needed";

      return true;
    });
  }, [query, activeTab, topicFilter, difficultyFilter, statusFilter, records]);

  return (
    <div className="space-y-4">
      {/* ─── Top Filter Bar ───────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Status Filter Pills matching screenshot */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Not Started Button */}
          <button
            type="button"
            onClick={() => {
              setActiveTab((prev) => (prev === "Not Started" ? "All" : "Not Started"));
              setLimit(PAGE_SIZE);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer",
              activeTab === "Not Started"
                ? "bg-amber-400 text-amber-950 border border-amber-500 shadow-sm"
                : "bg-amber-100/90 text-amber-900 border border-amber-300 hover:bg-amber-200"
            )}
          >
            <span className="font-extrabold text-[13px]">!</span>
            <span>Not Started</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "Not Started" ? "bg-amber-500 text-white" : "bg-amber-200/90 text-amber-950"
              )}
            >
              {stats.notStarted}
            </span>
          </button>

          {/* Attempted Button */}
          <button
            type="button"
            onClick={() => {
              setActiveTab((prev) => (prev === "Attempted" ? "All" : "Attempted"));
              setLimit(PAGE_SIZE);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer",
              activeTab === "Attempted"
                ? "bg-blue-600 text-white border border-blue-700 shadow-sm"
                : "bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100"
            )}
          >
            <span>⬡</span>
            <span>Attempted</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "Attempted" ? "bg-blue-800 text-white" : "bg-blue-100 text-blue-800"
              )}
            >
              {stats.attempted}
            </span>
          </button>

          {/* Solved Button */}
          <button
            type="button"
            onClick={() => {
              setActiveTab((prev) => (prev === "Solved" ? "All" : "Solved"));
              setLimit(PAGE_SIZE);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer",
              activeTab === "Solved" || stats.solved > 0
                ? "bg-emerald-500 text-white border border-emerald-600 shadow-sm"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
            )}
          >
            <span>✓</span>
            <span>Solved</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "Solved" || stats.solved > 0 ? "bg-emerald-700 text-white" : "bg-emerald-100 text-emerald-800"
              )}
            >
              {stats.solved}
            </span>
          </button>

          {/* Revisit Button */}
          <button
            type="button"
            onClick={() => {
              setActiveTab((prev) => (prev === "Revisit" ? "All" : "Revisit"));
              setLimit(PAGE_SIZE);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer",
              activeTab === "Revisit"
                ? "bg-orange-500 text-white border border-orange-600 shadow-sm"
                : "bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100"
            )}
          >
            <span>↻</span>
            <span>Revisit</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "Revisit" ? "bg-orange-700 text-white" : "bg-orange-100 text-orange-800"
              )}
            >
              {stats.revisit}
            </span>
          </button>

          {/* Revision Needed Button */}
          <button
            type="button"
            onClick={() => {
              setActiveTab((prev) => (prev === "Revision Needed" ? "All" : "Revision Needed"));
              setLimit(PAGE_SIZE);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer",
              activeTab === "Revision Needed"
                ? "bg-red-500 text-white border border-red-600 shadow-sm"
                : "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
            )}
          >
            <span className="font-extrabold text-[13px]">!</span>
            <span>Revision Needed</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "Revision Needed" ? "bg-red-700 text-white" : "bg-red-100 text-red-800"
              )}
            >
              {stats.revision}
            </span>
          </button>
        </div>

        {/* Right: Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Topics Dropdown */}
          <select
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-xs focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            {allTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {/* Difficulties Dropdown */}
          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-xs focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-xs focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Status</option>
            <option value="Not Started">Not Started</option>
            <option value="Attempted">Attempted</option>
            <option value="Solved">Solved</option>
            <option value="Revisit">Revisit</option>
            <option value="Revision Needed">Revision Needed</option>
          </select>
        </div>
      </div>

      {/* ─── Search Input ─────────────────────────────────── */}
      <div className="relative">
        <svg
          className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-xs font-medium text-gray-800 placeholder-gray-400 shadow-xs focus:border-blue-500 focus:bg-white focus:outline-none"
          placeholder="Search problems, topics, tags... (e.g. Two Sum, Array, DP)"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        />
      </div>

      {/* ─── Problem Cards List ───────────────────────────── */}
      <div className="space-y-3 pt-1">
        {rows.slice(0, limit).map((problem) => (
          <A2ZProblemCard key={problem.id} problem={problem} />
        ))}

        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm font-medium text-gray-400">
            No problems match your filter criteria.
          </div>
        ) : null}
      </div>

      {/* ─── Load More Button ─────────────────────────────── */}
      {rows.length > limit ? (
        <div className="text-center pt-3 pb-8">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE_SIZE)}
            className="rounded-xl border border-gray-300 bg-white px-6 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-400 shadow-xs transition-all cursor-pointer"
          >
            Show {Math.min(PAGE_SIZE, rows.length - limit)} More Problems ({rows.length - limit} remaining)
          </button>
        </div>
      ) : null}
    </div>
  );
}
