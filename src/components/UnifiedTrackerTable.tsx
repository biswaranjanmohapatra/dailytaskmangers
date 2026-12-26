import { useState, useMemo, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { type ItemStatus } from "@/lib/tracks";
import { NoteModal } from "@/components/NoteModal";

// ─── Small SVG Brand Icons ─────────────────────────────────────
export function TufLogoIcon({ className }: { className?: string }) {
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

export function BigBinaryLogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="24" height="24" rx="5" fill="#3B82F6" />
      <path d="M7 6h6a3 3 0 0 1 3 3 3 3 0 0 1-3 3H7V6z" fill="#FFFFFF" />
      <path d="M7 12h7a3 3 0 0 1 3 3 3 3 0 0 1-3 3H7v-6z" fill="#93C5FD" />
    </svg>
  );
}

export function LeetCodeLogoIcon({ className }: { className?: string }) {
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

export function YouTubeLogoIcon({ className }: { className?: string }) {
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

export function DocumentSourceIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

export function ExternalLinkIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M14 4h6m0 0v6m0-6L10 14" />
    </svg>
  );
}

// ─── Status Radio / Check Button Component ────────────────────
export function StatusButton({
  status,
  onChange,
}: {
  status: ItemStatus | undefined;
  onChange: (s: ItemStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  /** Set by this button's own click, so only a fresh completion turns over, not a page load. */
  const [turned, setTurned] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const current = status || "Not Started";
  const isSolved = current === "Solved" || current === "Completed";
  const isAttempted = current === "Attempted" || current === "Learning" || current === "Practicing";
  const isRevisit = current === "Revisit";
  const isRevision = current === "Revision Needed";

  const toggleSolved = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTurned(!isSolved);
    onChange(isSolved ? "Not Started" : "Solved");
  };

  return (
    <div className="relative inline-flex items-center justify-center align-middle" ref={ref}>
      <button
        type="button"
        onClick={toggleSolved}
        onContextMenu={(e) => {
          e.preventDefault();
          setOpen((v) => !v);
        }}
        title={`Click to mark ${isSolved ? "Not Started" : "Solved"} · Right-click for options`}
        aria-label={`Status: ${current}. Mark ${isSolved ? "not started" : "solved"}`}
        aria-pressed={isSolved}
        className={cn(
          // The invisible ring makes the target 44px for a finger; the mark itself stays small.
          "relative flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors cursor-pointer after:absolute after:-inset-2.5",
          isSolved && turned && "turn-over",
          isSolved
            ? "border-emerald-500 bg-emerald-500 text-white"
            : isAttempted
              ? "border-blue-500 bg-blue-50 text-blue-600"
              : isRevisit
                ? "border-orange-500 bg-orange-50 text-orange-600"
                : isRevision
                  ? "border-red-500 bg-red-50 text-red-600"
                  : "border-gray-300 bg-white hover:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800",
        )}
      >
        {isSolved && (
          <svg viewBox="0 0 16 16" className="h-4 w-4 text-white" fill="currentColor">
            <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
          </svg>
        )}
        {isAttempted && <span className="text-[9px] font-bold">●</span>}
        {isRevisit && <span className="text-[9px] font-bold">↻</span>}
        {isRevision && <span className="text-[9px] font-bold">!</span>}
      </button>

      {/* Context Menu Dropdown */}
      {open && (
        <div className="absolute left-6 top-0 z-50 w-44 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl text-xs dark:border-zinc-800 dark:bg-zinc-900">
          {[
            { label: "○ Not Started", value: "Not Started", color: "text-gray-500" },
            { label: "● Attempted", value: "Attempted", color: "text-blue-600" },
            { label: "✓ Solved / Done", value: "Solved", color: "text-emerald-600" },
            { label: "↻ Revisit", value: "Revisit", color: "text-orange-600" },
            { label: "! Revision Needed", value: "Revision Needed", color: "text-red-600" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value as ItemStatus);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer",
                current === opt.value
                  ? `bg-gray-100 ${opt.color} font-bold dark:bg-zinc-800`
                  : "text-gray-700 hover:bg-gray-50 dark:text-zinc-300 dark:hover:bg-zinc-800",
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

// ─── Topic Pill Colors ────────────────────────────────────────
const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Arrays: { bg: "bg-blue-100 dark:bg-blue-950/50", text: "text-blue-700 dark:text-blue-300" },
  Hashing: {
    bg: "bg-purple-100 dark:bg-purple-950/50",
    text: "text-purple-700 dark:text-purple-300",
  },
  "Binary Search": {
    bg: "bg-emerald-100 dark:bg-emerald-950/50",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  "Linked List": {
    bg: "bg-rose-100 dark:bg-rose-950/50",
    text: "text-rose-700 dark:text-rose-300",
  },
  Recursion: {
    bg: "bg-orange-100 dark:bg-orange-950/50",
    text: "text-orange-700 dark:text-orange-300",
  },
  "Dynamic Programming": {
    bg: "bg-violet-100 dark:bg-violet-950/50",
    text: "text-violet-700 dark:text-violet-300",
  },
  Graphs: {
    bg: "bg-indigo-100 dark:bg-indigo-950/50",
    text: "text-indigo-700 dark:text-indigo-300",
  },
  "Binary Trees": {
    bg: "bg-green-100 dark:bg-green-950/50",
    text: "text-green-700 dark:text-green-300",
  },
  "Stack and Queues": {
    bg: "bg-yellow-100 dark:bg-yellow-950/50",
    text: "text-yellow-800 dark:text-yellow-300",
  },
  Heaps: { bg: "bg-red-100 dark:bg-red-950/50", text: "text-red-700 dark:text-red-300" },
  "Bit Manipulation": {
    bg: "bg-amber-100 dark:bg-amber-950/50",
    text: "text-amber-800 dark:text-amber-300",
  },
  Greedy: { bg: "bg-lime-100 dark:bg-lime-950/50", text: "text-lime-800 dark:text-lime-300" },
  "Sliding Window": {
    bg: "bg-fuchsia-100 dark:bg-fuchsia-950/50",
    text: "text-fuchsia-700 dark:text-fuchsia-300",
  },
  HTML: { bg: "bg-orange-100 dark:bg-orange-950/50", text: "text-orange-700 dark:text-orange-300" },
  CSS: { bg: "bg-blue-100 dark:bg-blue-950/50", text: "text-blue-700 dark:text-blue-300" },
  JavaScript: {
    bg: "bg-yellow-100 dark:bg-yellow-950/50",
    text: "text-yellow-800 dark:text-yellow-300",
  },
  React: { bg: "bg-cyan-100 dark:bg-cyan-950/50", text: "text-cyan-700 dark:text-cyan-300" },
  SQL: { bg: "bg-teal-100 dark:bg-teal-950/50", text: "text-teal-700 dark:text-teal-300" },
  Quantitative: {
    bg: "bg-amber-100 dark:bg-amber-950/50",
    text: "text-amber-800 dark:text-amber-300",
  },
  "Logical Reasoning": {
    bg: "bg-emerald-100 dark:bg-emerald-950/50",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  "Verbal Ability": {
    bg: "bg-pink-100 dark:bg-pink-950/50",
    text: "text-pink-700 dark:text-pink-300",
  },
};

function getCategoryColor(cat?: string) {
  if (!cat) return { bg: "bg-gray-100 dark:bg-zinc-800", text: "text-gray-700 dark:text-zinc-300" };
  for (const [key, val] of Object.entries(CATEGORY_COLORS)) {
    if (cat.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return { bg: "bg-gray-100 dark:bg-zinc-800", text: "text-gray-700 dark:text-zinc-300" };
}

// ─── Difficulty Pill ──────────────────────────────────────────
export function DifficultyBadge({ difficulty }: { difficulty?: string }) {
  if (!difficulty || difficulty === "-") return <span className="text-gray-400 text-xs">-</span>;
  const isEasy = difficulty.toLowerCase().includes("easy");
  const isMedium = difficulty.toLowerCase().includes("medium");
  const isHard = difficulty.toLowerCase().includes("hard");

  const colors = isEasy
    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
    : isMedium
      ? "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
      : isHard
        ? "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300"
        : "bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300";

  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide",
        colors,
      )}
    >
      {difficulty}
    </span>
  );
}

export type TrackerItem = {
  id: string;
  index: number;
  name: string;
  group?: string;
  category?: string;
  difficulty?: string;
  link?: string;
  sourceUrl?: string;
  tufUrl?: string | null;
  tufArticle?: string | null;
  lcUrl?: string | null;
  ytUrl?: string | null;
  type?: string;
};

export type UnifiedTrackerTableProps = {
  trackKey: string;
  title: string;
  description: string;
  sourceLink?: string;
  sourceLabel?: string;
  items: TrackerItem[];
  defaultCategory?: string;
};

export function UnifiedTrackerTable({
  trackKey,
  title,
  description,
  sourceLink,
  sourceLabel = "Open Source ↗",
  items,
}: UnifiedTrackerTableProps) {
  const { state, setItemStatus } = useStore();

  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All Topics");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All Difficulties");
  const [limit, setLimit] = useState(100);

  // Note Modal state
  const [noteTarget, setNoteTarget] = useState<TrackerItem | null>(null);

  const records = state.items[trackKey] || {};

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      const cat = item.category || item.group;
      if (cat) set.add(cat);
    });
    return ["All Topics", ...Array.from(set)];
  }, [items]);

  // Extract unique difficulties
  const difficulties = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.difficulty && item.difficulty !== "-") set.add(item.difficulty);
    });
    return ["All Difficulties", ...Array.from(set)];
  }, [items]);

  // Calculate live statistics
  const stats = useMemo(() => {
    let solved = 0;
    let attempted = 0;
    let revisit = 0;
    let revision = 0;
    let notStarted = 0;

    items.forEach((item) => {
      const st = records[item.id]?.status;
      if (st === "Solved" || st === "Completed" || st === "Strong") solved++;
      else if (st === "Attempted" || st === "Learning" || st === "Practicing" || st === "Practiced")
        attempted++;
      else if (st === "Revisit") revisit++;
      else if (st === "Revision Needed") revision++;
      else notStarted++;
    });

    const total = items.length;
    const pct = total ? Math.round((solved / total) * 100) : 0;
    return { total, solved, attempted, revisit, revision, notStarted, pct };
  }, [items, records]);

  // Filter items based on active filters
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const cat = item.category || item.group || "";
      const diff = item.difficulty || "";

      // Search match
      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchCat = cat.toLowerCase().includes(q);
        const matchIdx = item.index.toString() === q;
        if (!matchName && !matchCat && !matchIdx) return false;
      }

      // Category filter
      if (selectedCategory !== "All Topics" && cat !== selectedCategory) return false;

      // Difficulty filter
      if (selectedDifficulty !== "All Difficulties" && diff !== selectedDifficulty) return false;

      // Status Tag Tab Filter
      const st = records[item.id]?.status;
      const isDone = st === "Solved" || st === "Completed" || st === "Strong";
      const isAtt =
        st === "Attempted" || st === "Learning" || st === "Practicing" || st === "Practiced";
      const isRev = st === "Revisit";
      const isRevReq = st === "Revision Needed";

      if (activeTab === "SOLVED") return isDone;
      if (activeTab === "NOT STARTED") return !st || st === "Not Started";
      if (activeTab === "ATTEMPTED") return isAtt;
      if (activeTab === "REVISIT") return isRev;
      if (activeTab === "REVISION NEEDED") return isRevReq;

      return true;
    });
  }, [items, records, query, selectedCategory, selectedDifficulty, activeTab]);

  const isBigBinaryTrack =
    trackKey.includes("html") ||
    trackKey.includes("css") ||
    trackKey.includes("javascript") ||
    trackKey.includes("react") ||
    trackKey.includes("sql") ||
    trackKey.includes("python");
  const isAptitudeTrack = trackKey === "quant" || trackKey === "logical" || trackKey === "verbal";

  return (
    <div className="space-y-4 text-gray-900 dark:text-zinc-100">
      {/* ─── Header & Progress Bar ────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span>SDE PREP OS TRACKER</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              {title}
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400 max-w-2xl">
              {description}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right font-mono text-xs">
              <div className="font-bold text-gray-900 dark:text-white">
                {stats.solved} / {stats.total} Solved
              </div>
              <div className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                {stats.pct}%
              </div>
            </div>

            {sourceLink && (
              <a
                href={sourceLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2 text-xs font-bold text-gray-800 hover:bg-gray-100 hover:border-gray-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 transition-colors shadow-xs"
              >
                {sourceLabel}
              </a>
            )}
          </div>
        </div>

        {/* Progress Bar Line */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-emerald-400 to-emerald-500 transition-all duration-500"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* ─── Live Status Filter Tags matching Striver A2Z ─── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* ALL Tag */}
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer shadow-xs",
              activeTab === "ALL"
                ? "bg-gray-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
            )}
          >
            <span>ALL</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "ALL"
                  ? "bg-gray-700 text-white dark:bg-zinc-200 dark:text-zinc-900"
                  : "bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-zinc-400",
              )}
            >
              {stats.total}
            </span>
          </button>

          {/* NOT STARTED Tag */}
          <button
            type="button"
            onClick={() => setActiveTab("NOT STARTED")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer shadow-xs",
              activeTab === "NOT STARTED"
                ? "bg-amber-400 text-amber-950 border border-amber-500"
                : "bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-300",
            )}
          >
            <span>○</span>
            <span>NOT STARTED</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "NOT STARTED"
                  ? "bg-amber-500 text-white"
                  : "bg-amber-200/80 text-amber-950 dark:bg-amber-900 dark:text-amber-200",
              )}
            >
              {stats.notStarted}
            </span>
          </button>

          {/* ATTEMPTED Tag */}
          <button
            type="button"
            onClick={() => setActiveTab("ATTEMPTED")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer shadow-xs",
              activeTab === "ATTEMPTED"
                ? "bg-blue-600 text-white border border-blue-700"
                : "bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/30 dark:border-blue-900/50 dark:text-blue-300",
            )}
          >
            <span>●</span>
            <span>ATTEMPTED</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "ATTEMPTED"
                  ? "bg-blue-800 text-white"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
              )}
            >
              {stats.attempted}
            </span>
          </button>

          {/* SOLVED Tag */}
          <button
            type="button"
            onClick={() => setActiveTab("SOLVED")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer shadow-xs",
              activeTab === "SOLVED" || stats.solved > 0
                ? "bg-emerald-500 text-white border border-emerald-600"
                : "bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-300",
            )}
          >
            <span>✓</span>
            <span>SOLVED</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "SOLVED" || stats.solved > 0
                  ? "bg-emerald-700 text-white"
                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
              )}
            >
              {stats.solved}
            </span>
          </button>

          {/* REVISIT Tag */}
          <button
            type="button"
            onClick={() => setActiveTab("REVISIT")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer shadow-xs",
              activeTab === "REVISIT"
                ? "bg-orange-500 text-white border border-orange-600"
                : "bg-orange-50 border border-orange-200 text-orange-700 hover:bg-orange-100 dark:bg-orange-950/30 dark:border-orange-900/50 dark:text-orange-300",
            )}
          >
            <span>↻</span>
            <span>REVISIT</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "REVISIT"
                  ? "bg-orange-700 text-white"
                  : "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
              )}
            >
              {stats.revisit}
            </span>
          </button>

          {/* REVISION NEEDED Tag */}
          <button
            type="button"
            onClick={() => setActiveTab("REVISION NEEDED")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer shadow-xs",
              activeTab === "REVISION NEEDED"
                ? "bg-red-500 text-white border border-red-600"
                : "bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-300",
            )}
          >
            <span>!</span>
            <span>REVISION NEEDED</span>
            <span
              className={cn(
                "ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold",
                activeTab === "REVISION NEEDED"
                  ? "bg-red-700 text-white"
                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
              )}
            >
              {stats.revision}
            </span>
          </button>
        </div>

        {/* Right Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.length > 2 && (
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setLimit(100);
              }}
              className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          {difficulties.length > 2 && (
            <select
              value={selectedDifficulty}
              onChange={(e) => {
                setSelectedDifficulty(e.target.value);
                setLimit(100);
              }}
              className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
            >
              {difficulties.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* ─── Search Bar ───────────────────────────────────── */}
      <div className="relative">
        <svg
          className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-zinc-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-xs font-medium text-gray-800 placeholder-gray-400 shadow-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
          placeholder="Search topics, problems, chapters, or lessons..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(100);
          }}
        />
      </div>

      {/* ─── Compact Table (Matching Reference UI) ────────── */}
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
            <tr>
              <th className="w-16 px-3 py-3 text-center">STATUS</th>
              <th className="w-12 px-3 py-3 text-center">#</th>
              <th className="px-4 py-3">TOPIC / PROBLEM</th>
              <th className="w-44 px-3 py-3">CATEGORY</th>
              <th className="w-28 px-3 py-3">DIFFICULTY</th>
              <th className="w-24 px-2 py-3 text-center">SOURCE</th>
              <th className="w-28 px-2 py-3 text-center">LINKS</th>
              <th className="w-14 px-2 py-3 text-center">NOTE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
            {filteredItems.slice(0, limit).map((item) => {
              const rec = records[item.id];
              const currentStatus = rec?.status;
              const isSolved =
                currentStatus === "Solved" ||
                currentStatus === "Completed" ||
                currentStatus === "Strong";
              const cat = item.category || item.group || "General";
              const catColor = getCategoryColor(cat);
              const directLink = item.sourceUrl || item.link || item.tufUrl;

              return (
                <tr
                  key={item.id}
                  className={cn(
                    "transition-colors hover:bg-blue-50/30 dark:hover:bg-zinc-800/50",
                    isSolved && "bg-emerald-50/20 dark:bg-emerald-950/10",
                  )}
                >
                  {/* STATUS */}
                  <td className="px-3 py-3 text-center">
                    <StatusButton
                      status={currentStatus}
                      onChange={(ns) => setItemStatus(trackKey, item.id, ns)}
                    />
                  </td>

                  {/* # */}
                  <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-gray-400 dark:text-zinc-500">
                    {item.index}
                  </td>

                  {/* TOPIC / PROBLEM */}
                  <td className="px-4 py-3">
                    {directLink ? (
                      <a
                        href={directLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400 transition-colors"
                      >
                        <span>{item.name}</span>
                        {("type" in item &&
                          (item as { type?: string }).type === "Video Tutorial") ||
                        item.ytUrl ||
                        directLink.includes("youtu") ? (
                          <YouTubeLogoIcon className="h-3.5 w-3.5 text-red-600 shrink-0" />
                        ) : (
                          <ExternalLinkIcon className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                        )}
                      </a>
                    ) : (
                      <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-zinc-100">
                        {item.name}
                      </span>
                    )}
                  </td>

                  {/* CATEGORY */}
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap",
                        catColor.bg,
                        catColor.text,
                      )}
                    >
                      {cat}
                    </span>
                  </td>

                  {/* DIFFICULTY */}
                  <td className="px-3 py-3">
                    <DifficultyBadge difficulty={item.difficulty} />
                  </td>

                  {/* SOURCE */}
                  <td className="px-2 py-3 text-center">
                    {directLink ? (
                      <a
                        href={directLink}
                        target="_blank"
                        rel="noreferrer"
                        title={
                          isBigBinaryTrack
                            ? "Open BigBinary Lesson"
                            : isAptitudeTrack
                              ? "Open TakeUForward Topic"
                              : "Open Original Source"
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        {isBigBinaryTrack ? (
                          <BigBinaryLogoIcon className="h-4 w-4" />
                        ) : isAptitudeTrack || item.tufUrl ? (
                          <TufLogoIcon className="h-4 w-4" />
                        ) : (
                          <DocumentSourceIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        )}
                      </a>
                    ) : (
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg opacity-30">
                        <DocumentSourceIcon className="h-4 w-4 text-gray-400" />
                      </span>
                    )}
                  </td>

                  {/* LINKS (TUF + LC + YouTube + Article) */}
                  <td className="px-2 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {item.tufUrl && (
                        <a
                          href={item.tufUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="TUF Practice Problem"
                          className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                        >
                          <TufLogoIcon className="h-4 w-4" />
                        </a>
                      )}

                      {item.lcUrl && (
                        <a
                          href={item.lcUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="LeetCode Problem"
                          className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                        >
                          <LeetCodeLogoIcon className="h-4 w-4" />
                        </a>
                      )}

                      {item.ytUrl && (
                        <a
                          href={item.ytUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="YouTube Solution Video"
                          className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                        >
                          <YouTubeLogoIcon className="h-4 w-4" />
                        </a>
                      )}

                      {item.tufArticle && (
                        <a
                          href={item.tufArticle}
                          target="_blank"
                          rel="noreferrer"
                          title="TUF Article / Solution"
                          className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform text-blue-600"
                        >
                          <DocumentSourceIcon className="h-4 w-4" />
                        </a>
                      )}

                      {!item.tufUrl && !item.lcUrl && !item.ytUrl && !item.tufArticle && (
                        <span className="text-gray-300 dark:text-zinc-700 text-xs">-</span>
                      )}
                    </div>
                  </td>

                  {/* NOTE */}
                  <td className="px-2 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => setNoteTarget(item)}
                      title={rec?.notes ? `Notes: ${rec.notes}` : "Add Notes & Takeaways"}
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer",
                        rec?.notes
                          ? "text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-400"
                          : "text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-zinc-500 dark:hover:bg-zinc-800",
                      )}
                    >
                      <span className="text-sm">📝</span>
                    </button>
                  </td>
                </tr>
              );
            })}

            {filteredItems.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-12 text-center text-sm font-medium text-gray-400 dark:text-zinc-500"
                >
                  No topics or questions match your filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Load More Button */}
      {filteredItems.length > limit && (
        <div className="text-center pt-2 pb-6">
          <button
            type="button"
            onClick={() => setLimit((l) => l + 100)}
            className="rounded-xl border border-gray-300 bg-white px-6 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-400 shadow-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 transition-all cursor-pointer"
          >
            Show {Math.min(100, filteredItems.length - limit)} More Items (
            {filteredItems.length - limit} remaining)
          </button>
        </div>
      )}

      {/* Note Modal */}
      {noteTarget && (
        <NoteModal
          isOpen={!!noteTarget}
          onClose={() => setNoteTarget(null)}
          trackKey={trackKey}
          itemId={noteTarget.id}
          itemName={noteTarget.name}
          itemCategory={noteTarget.category || noteTarget.group}
        />
      )}
    </div>
  );
}
