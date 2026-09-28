import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef } from "react";

import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { A2Z_PROBLEMS, type A2ZProblem } from "@/data/striverA2z";
import { type ItemStatus } from "@/lib/tracks";

export const Route = createFileRoute("/questions")({
  head: () => ({
    meta: [
      { title: "Striver A2Z DSA Question Tracker" },
      {
        name: "description",
        content:
          "Official Striver A2Z DSA Sheet Question Tracker with verified TakeUForward, LeetCode, and YouTube solution links.",
      },
    ],
  }),
  component: StriverA2ZQuestionsPage,
});

const FAV_KEY = "sde-planner-favorites-v1";
const NOTES_KEY = "sde-planner-notes-v1";
const PAGE_SIZE = 100;

type FilterTab = "All" | "Not Started" | "Attempted" | "Solved" | "Revisit" | "Revision Needed";
const FILTER_TABS: FilterTab[] = ["All", "Not Started", "Attempted", "Solved", "Revisit", "Revision Needed"];

// ─── Notes Hook ──────────────────────────────────────────────
function useNotes() {
  const [notes, setNotes] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      setNotes(JSON.parse(localStorage.getItem(NOTES_KEY) || "{}"));
    } catch {
      /* ignore */
    }
  }, []);

  const setNote = (id: string, text: string) =>
    setNotes((prev) => {
      const next = { ...prev };
      if (text.trim()) next[id] = text.trim();
      else delete next[id];
      localStorage.setItem(NOTES_KEY, JSON.stringify(next));
      return next;
    });

  return { notes, setNote };
}

// ─── Favorites Hook ──────────────────────────────────────────
function useFavorites() {
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setFavs(JSON.parse(localStorage.getItem(FAV_KEY) || "{}"));
    } catch {
      /* ignore */
    }
  }, []);

  const toggle = (id: string) =>
    setFavs((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });

  return { favs, toggle };
}

// ─── SVG Icons ───────────────────────────────────────────────
function TufLogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="6" fill="#18181B" />
      <path
        d="M23.5 8H8.5C7.67 8 7 8.67 7 9.5V11.5C7 12.33 7.67 13 8.5 13H13V23.5C13 24.33 13.67 25 14.5 25H17.5C18.33 25 19 24.33 19 23.5V13H23.5C24.33 13 25 12.33 25 11.5V9.5C25 8.67 24.33 8 23.5 8Z"
        fill="#327CF6"
      />
      <path d="M16 14L22 22H10L16 14Z" fill="#38BDF8" opacity="0.85" />
    </svg>
  );
}

function LeetCodeLogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.23 2.148 5.753 2.11 7.933-.086l2.717-2.735a1.353 1.353 0 0 0-.005-1.921 1.38 1.38 0 0 0-1.932.012l-2.717 2.736c-1.127 1.134-2.95 1.156-4.102.049l-4.277-4.193a3.178 3.178 0 0 1-.68-.971 3.1 3.1 0 0 1-.186-.546 2.928 2.928 0 0 1-.033-1.255 3.03 3.03 0 0 1 .655-1.144l3.858-4.128 5.39-5.772a1.353 1.353 0 0 0 0-1.92 1.374 1.374 0 0 0-.962-.439z"
        fill="#FFA116"
      />
      <path
        d="M9.833 8.163a1.374 1.374 0 0 0-.96.438L4.6 13.064a1.353 1.353 0 0 0 0 1.92 1.38 1.38 0 0 0 1.932 0l4.273-4.463a1.353 1.353 0 0 0 0-1.92 1.374 1.374 0 0 0-.972-.438z"
        fill="#000000"
        opacity="0.45"
      />
      <path
        d="M22.082 12.01a1.374 1.374 0 0 0-.962.438l-4.273 4.463a1.353 1.353 0 0 0 0 1.92 1.38 1.38 0 0 0 1.932 0l4.273-4.463a1.353 1.353 0 0 0 0-1.92 1.374 1.374 0 0 0-.97-.438z"
        fill="#FFA116"
      />
    </svg>
  );
}

function YouTubeLogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
        fill="#FF0000"
      />
      <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#FFFFFF" />
    </svg>
  );
}

function BookmarkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function ClipboardIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="2" width="6" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

// ─── Status Circle ───────────────────────────────────────────
function StatusCircle({
  status,
  onChange,
}: {
  status: ItemStatus | undefined;
  onChange: (s: ItemStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const current = status || "Not Started";
  const isSolved = current === "Solved" || current === "Completed";
  const isRevisit = current === "Revisit";
  const isRevision = current === "Revision Needed";
  const isAttempted = current === "Attempted";

  const togglePrimary = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(isSolved ? "Not Started" : "Solved");
  };

  return (
    <div className="relative inline-flex items-center justify-center" ref={ref}>
      <button
        title={`Click to mark ${isSolved ? "Not Started" : "Solved"}`}
        onClick={togglePrimary}
        onContextMenu={(e) => {
          e.preventDefault();
          setOpen((v) => !v);
        }}
        className={cn(
          "flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all",
          isSolved
            ? "border-emerald-500 bg-emerald-500"
            : isRevisit
            ? "border-blue-500 bg-blue-50"
            : isRevision
            ? "border-red-500 bg-red-50"
            : isAttempted
            ? "border-amber-500 bg-amber-50"
            : "border-gray-300 bg-white hover:border-gray-400"
        )}
      >
        {isSolved && (
          <svg viewBox="0 0 16 16" className="h-3 w-3 text-white" fill="currentColor">
            <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
          </svg>
        )}
        {isRevisit && <span className="text-[8px] font-bold text-blue-500">↻</span>}
        {isRevision && <span className="text-[8px] font-bold text-red-500">!</span>}
        {isAttempted && <span className="text-[8px] font-bold text-amber-500">~</span>}
      </button>

      {open && (
        <div className="absolute left-6 top-0 z-50 w-44 rounded-lg border border-gray-200 bg-white p-1.5 shadow-xl text-xs">
          {[
            { label: "Not Started", value: "Not Started", color: "text-gray-500" },
            { label: "Attempted", value: "Attempted", color: "text-amber-600" },
            { label: "Solved", value: "Solved", color: "text-emerald-600" },
            { label: "Revisit", value: "Revisit", color: "text-blue-600" },
            { label: "Revision Needed", value: "Revision Needed", color: "text-red-600" },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => {
                onChange(opt.value as ItemStatus);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center rounded-md px-2 py-1.5 text-left text-xs font-medium transition-colors",
                current === opt.value
                  ? `bg-gray-100 ${opt.color} font-bold`
                  : "text-gray-700 hover:bg-gray-50"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Note Cell ───────────────────────────────────────────────
function NoteCell({
  note,
  onSave,
}: {
  note: string;
  onSave: (text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(note);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="w-full rounded border border-blue-300 bg-white px-2 py-1 text-xs text-gray-700 outline-none"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          onSave(value);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onSave(value);
            setEditing(false);
          }
          if (e.key === "Escape") setEditing(false);
        }}
      />
    );
  }

  return (
    <button
      onClick={() => {
        setValue(note);
        setEditing(true);
      }}
      className={cn(
        "inline-flex items-center justify-center rounded p-1 transition-colors",
        note ? "text-blue-600 hover:text-blue-800" : "text-gray-300 hover:text-gray-500"
      )}
      title={note || "Add a note"}
    >
      <ClipboardIcon className="h-4 w-4" />
    </button>
  );
}

// ─── Topic Color Mapping ─────────────────────────────────────
const TOPIC_COLORS: Record<string, { bg: string; text: string }> = {
  Fundamentals: { bg: "bg-slate-100", text: "text-slate-700" },
  Patterns: { bg: "bg-purple-100", text: "text-purple-700" },
  Hashing: { bg: "bg-violet-100", text: "text-violet-700" },
  "Basic Maths": { bg: "bg-teal-100", text: "text-teal-700" },
  "Basic Arrays": { bg: "bg-sky-100", text: "text-sky-700" },
  "Basic Strings": { bg: "bg-pink-100", text: "text-pink-700" },
  "Basic Recursion": { bg: "bg-indigo-100", text: "text-indigo-700" },
  Sorting: { bg: "bg-cyan-100", text: "text-cyan-700" },
  Arrays: { bg: "bg-blue-100", text: "text-blue-700" },
  "Binary Search": { bg: "bg-emerald-100", text: "text-emerald-700" },
  Recursion: { bg: "bg-orange-100", text: "text-orange-700" },
  "Linked List": { bg: "bg-rose-100", text: "text-rose-700" },
  "Bit Manipulation": { bg: "bg-amber-100", text: "text-amber-700" },
  Greedy: { bg: "bg-lime-100", text: "text-lime-700" },
  "Sliding Window & Two Pointer": { bg: "bg-fuchsia-100", text: "text-fuchsia-700" },
  "Stack and Queues": { bg: "bg-yellow-100", text: "text-yellow-700" },
  "Binary Trees": { bg: "bg-green-100", text: "text-green-700" },
  "Binary Search Trees": { bg: "bg-teal-100", text: "text-teal-700" },
  Heaps: { bg: "bg-red-100", text: "text-red-700" },
  Graphs: { bg: "bg-indigo-100", text: "text-indigo-700" },
  "Dynamic Programming": { bg: "bg-violet-100", text: "text-violet-700" },
  Tries: { bg: "bg-cyan-100", text: "text-cyan-700" },
  "Strings Advanced": { bg: "bg-pink-100", text: "text-pink-700" },
  "String Algorithms": { bg: "bg-fuchsia-100", text: "text-fuchsia-700" },
  "Number Theory": { bg: "bg-amber-100", text: "text-amber-700" },
};

function getTopicColor(topic: string) {
  return TOPIC_COLORS[topic] || { bg: "bg-gray-100", text: "text-gray-700" };
}

// ─── Difficulty Badge ────────────────────────────────────────
function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const colors =
    difficulty === "Easy"
      ? "bg-emerald-100 text-emerald-700"
      : difficulty === "Medium"
      ? "bg-amber-100 text-amber-700"
      : "bg-red-100 text-red-700";

  return (
    <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold", colors)}>
      {difficulty}
    </span>
  );
}

// ─── Main Page Component ─────────────────────────────────────
export function StriverA2ZQuestionsPage() {
  const { state, setItemStatus } = useStore();
  const { favs, toggle: toggleFav } = useFavorites();
  const { notes, setNote } = useNotes();

  const [activeTab, setActiveTab] = useState<FilterTab>("All");
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState<string>("All");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("All");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const records = state.items["striver-a2z"] || {};

  const allTopics = useMemo(() => {
    return ["All", ...new Set(A2Z_PROBLEMS.map((p) => p.section))];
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

  const tabCounts: Record<FilterTab, number> = {
    All: stats.total,
    "Not Started": stats.notStarted,
    Attempted: stats.attempted,
    Solved: stats.solved,
    Revisit: stats.revisit,
    "Revision Needed": stats.revision,
  };

  // ─── Filtered Rows ────────────────────────────────────────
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
      if (topicFilter !== "All" && p.section !== topicFilter) return false;

      // Difficulty filter
      if (difficultyFilter !== "All" && p.difficulty !== difficultyFilter) return false;

      // Tab filter
      const st = records[p.id]?.status;
      const isDone = st === "Solved" || st === "Completed";
      if (activeTab === "Solved") return isDone;
      if (activeTab === "Not Started") return !st || st === "Not Started";
      if (activeTab === "Attempted") return st === "Attempted";
      if (activeTab === "Revisit") return st === "Revisit";
      if (activeTab === "Revision Needed") return st === "Revision Needed";

      return true;
    });
  }, [query, activeTab, topicFilter, difficultyFilter, records]);

  // ─── Tab color helper ─────────────────────────────────────
  const tabStyle = (tab: FilterTab) => {
    if (tab === activeTab) {
      const tabColors: Record<FilterTab, string> = {
        All: "bg-blue-600 text-white",
        "Not Started": "bg-gray-600 text-white",
        Attempted: "bg-amber-500 text-white",
        Solved: "bg-emerald-500 text-white",
        Revisit: "bg-blue-500 text-white",
        "Revision Needed": "bg-red-500 text-white",
      };
      return tabColors[tab];
    }
    const tabBorders: Record<FilterTab, string> = {
      All: "border-gray-300 text-gray-600 hover:border-blue-400",
      "Not Started": "border-gray-300 text-gray-600 hover:border-gray-400",
      Attempted: "border-gray-300 text-gray-600 hover:border-amber-400",
      Solved: "border-gray-300 text-gray-600 hover:border-emerald-400",
      Revisit: "border-gray-300 text-gray-600 hover:border-blue-400",
      "Revision Needed": "border-gray-300 text-gray-600 hover:border-red-400",
    };
    return `border ${tabBorders[tab]} bg-white`;
  };

  return (
    <div className="space-y-5 bg-white min-h-screen text-gray-900 -m-4 p-6">
      {/* ─── Header ──────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900">
            <TufLogoIcon className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Striver A2Z DSA Sheet</h1>
            <p className="text-sm text-gray-500">
              Track all{" "}
              <span className="inline-flex items-center justify-center rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {stats.total}
              </span>{" "}
              problems with direct links to TakeUForward, LeetCode and YouTube solutions
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>
            {stats.solved} / {stats.total} solved
          </span>
          <span className="text-lg font-bold text-blue-600">{stats.pct}%</span>
        </div>
      </div>

      {/* ─── Filter Tabs + Topic/Difficulty Dropdowns ───── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setLimit(PAGE_SIZE);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                tabStyle(tab)
              )}
            >
              {tab === "Solved" && "● "}
              {tab === "Revisit" && "● "}
              {tab === "Revision Needed" && "● "}
              {tab === "Attempted" && "● "}
              {tab}
              <span
                className={cn(
                  "ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  tab === activeTab ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
                )}
              >
                {tabCounts[tab]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 focus:border-blue-500 focus:outline-none"
          >
            {allTopics.map((t) => (
              <option key={t} value={t}>
                {t === "All" ? "All Topics" : t}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      {/* ─── Search Bar ───────────────────────────────────── */}
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-10 pr-4 text-sm text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          placeholder="Search problems, topics, tags... (e.g. Two Sum, Array, DP)"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        />
      </div>

      {/* ─── Table ────────────────────────────────────────── */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
            <tr>
              <th className="w-12 px-4 py-3 text-center">#</th>
              <th className="w-16 px-2 py-3 text-center">STATUS</th>
              <th className="px-4 py-3">PROBLEM</th>
              <th className="w-44 px-4 py-3">TOPIC</th>
              <th className="w-28 px-4 py-3">DIFFICULTY</th>
              <th className="w-24 px-2 py-3 text-center">SOURCE</th>
              <th className="w-28 px-2 py-3 text-center">LINKS</th>
              <th className="w-16 px-2 py-3 text-center">NOTE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.slice(0, limit).map((item) => {
              const status = records[item.id]?.status;
              const topicColor = getTopicColor(item.section);
              const noteKey = `a2z:${item.id}`;
              const tufArticleUrl = (item as any).tufArticle || null;

              return (
                <tr key={item.id} className="transition-colors hover:bg-blue-50/40">
                  {/* # */}
                  <td className="px-4 py-3 text-center text-xs font-medium text-gray-400">
                    {item.index}
                  </td>

                  {/* STATUS */}
                  <td className="px-2 py-3 text-center">
                    <StatusCircle
                      status={status}
                      onChange={(ns) => setItemStatus("striver-a2z", item.id, ns)}
                    />
                  </td>

                  {/* PROBLEM */}
                  <td className="px-4 py-3">
                    <span className="text-sm font-medium text-gray-900">{item.name}</span>
                  </td>

                  {/* TOPIC */}
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        topicColor.bg,
                        topicColor.text
                      )}
                    >
                      {item.section}
                    </span>
                  </td>

                  {/* DIFFICULTY */}
                  <td className="px-4 py-3">
                    <DifficultyBadge difficulty={item.difficulty} />
                  </td>

                  {/* SOURCE (TUF logo + Article bookmark) */}
                  <td className="px-2 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {item.tufUrl ? (
                        <a
                          href={item.tufUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="TUF Practice"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <TufLogoIcon className="h-5 w-5" />
                        </a>
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg opacity-20">
                          <TufLogoIcon className="h-5 w-5 grayscale" />
                        </span>
                      )}
                      {tufArticleUrl ? (
                        <a
                          href={tufArticleUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="TUF Article/Solution"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
                        >
                          <BookmarkIcon className="h-4 w-4" />
                        </a>
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-gray-200">
                          <BookmarkIcon className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  </td>

                  {/* LINKS (LeetCode + YouTube) */}
                  <td className="px-2 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {item.lcUrl ? (
                        <a
                          href={item.lcUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="LeetCode Problem"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-amber-50 transition-colors"
                        >
                          <LeetCodeLogoIcon className="h-5 w-5" />
                        </a>
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg opacity-20">
                          <LeetCodeLogoIcon className="h-5 w-5 grayscale" />
                        </span>
                      )}
                      {item.ytUrl ? (
                        <a
                          href={item.ytUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="YouTube Solution"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <YouTubeLogoIcon className="h-5 w-5" />
                        </a>
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg opacity-20">
                          <YouTubeLogoIcon className="h-5 w-5 grayscale" />
                        </span>
                      )}
                    </div>
                  </td>

                  {/* NOTE */}
                  <td className="px-2 py-3 text-center">
                    <NoteCell
                      note={notes[noteKey] || ""}
                      onSave={(text) => setNote(noteKey, text)}
                    />
                  </td>
                </tr>
              );
            })}

            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                  No problems match your filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ─── Pagination ───────────────────────────────────── */}
      {rows.length > limit && (
        <div className="text-center pt-2">
          <button
            onClick={() => setLimit((l) => l + PAGE_SIZE)}
            className="rounded-lg border border-gray-300 bg-white px-5 py-2 text-xs font-semibold text-gray-700 hover:border-blue-500 hover:text-blue-600 transition-all shadow-sm"
          >
            Show {Math.min(PAGE_SIZE, rows.length - limit)} More Problems ({rows.length - limit}{" "}
            remaining)
          </button>
        </div>
      )}
    </div>
  );
}
