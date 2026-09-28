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
        content: "Official Striver A2Z DSA Sheet Question Tracker with verified TakeUForward, LeetCode, and YouTube solution links.",
      },
      { property: "og:title", content: "Striver A2Z DSA Question Tracker" },
      { property: "og:description", content: "Track all 495 Striver A2Z DSA sheet questions in a compact dark problem tracker." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StriverA2ZQuestionsPage,
});

const FAV_KEY = "sde-planner-favorites-v1";
const FILTERS = ["All", "Solved (✓)", "Not Started (○)", "Revisit (↻)", "Revision Needed (!)", "Favorites (☆)", "Easy", "Medium", "Hard"] as const;
const PAGE_SIZE = 100;

function useFavorites() {
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setFavs(JSON.parse(localStorage.getItem(FAV_KEY) || "{}"));
    } catch {
      /* ignore corrupt */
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

// Brand SVG Logos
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

function ExternalLinkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor">
      <path d="M4.75 3.5a.75.75 0 0 0 0 1.5h4.44L3.22 10.97a.75.75 0 1 0 1.06 1.06L10.25 6.06v4.44a.75.75 0 0 0 1.5 0v-7a.75.75 0 0 0-.75-.75h-6.25z" />
    </svg>
  );
}

// Status dropdown selector
function StatusCell({
  status,
  onChange,
}: {
  status: ItemStatus | undefined;
  onChange: (newStatus: ItemStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const current = status || "Not Started";
  const isSolved = current === "Solved" || current === "Completed";
  const isRevisit = current === "Revisit";
  const isRevision = current === "Revision Needed";

  const mainSymbol = isSolved ? "✓" : isRevisit ? "↻" : isRevision ? "!" : "○";

  const togglePrimary = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(isSolved ? "Not Started" : "Solved");
  };

  return (
    <div className="relative inline-block" ref={ref}>
      <div className="flex items-center gap-1">
        <button
          title={`Click to mark ${isSolved ? "Not Started" : "Solved"}`}
          onClick={togglePrimary}
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold transition-all shadow-sm",
            isSolved
              ? "border-emerald-500 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
              : isRevisit
              ? "border-sky-500 bg-sky-500/20 text-sky-400 hover:bg-sky-500/30"
              : isRevision
              ? "border-amber-500 bg-amber-500/20 text-amber-400 hover:bg-amber-500/30"
              : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
          )}
        >
          {mainSymbol}
        </button>

        <button
          title="Change status"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          className="text-[0.65rem] text-zinc-500 hover:text-zinc-300 px-0.5"
        >
          ▼
        </button>
      </div>

      {open && (
        <div className="absolute left-0 top-7 z-50 w-44 rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 shadow-2xl backdrop-blur font-mono text-xs">
          {[
            { label: "○ Not Started", value: "Not Started" },
            { label: "✓ Solved", value: "Solved" },
            { label: "↻ Revisit", value: "Revisit" },
            { label: "! Revision Needed", value: "Revision Needed" },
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
                  ? "bg-zinc-800 text-emerald-400 font-bold"
                  : "text-zinc-300 hover:bg-zinc-800/60 hover:text-white"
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

export function StriverA2ZQuestionsPage() {
  const { state, setItemStatus } = useStore();
  const { favs, toggle: toggleFav } = useFavorites();

  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [query, setQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState<string>("All");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const [sort, setSort] = useState<{ key: "index" | "name" | "status" | "difficulty"; dir: 1 | -1 }>({
    key: "index",
    dir: 1,
  });

  const records = state.items["striver-a2z"] || {};
  const favId = (id: string) => `striver-a2z:${id}`;

  const allSections = useMemo(() => {
    return ["All", ...new Set(A2Z_PROBLEMS.map((p) => p.section))];
  }, []);

  const stats = useMemo(() => {
    let solved = 0;
    let revisit = 0;
    let revision = 0;
    let notStarted = 0;
    let favorites = 0;

    const byDiff = {
      Easy: { total: 0, solved: 0 },
      Medium: { total: 0, solved: 0 },
      Hard: { total: 0, solved: 0 },
    };

    A2Z_PROBLEMS.forEach((p) => {
      const st = records[p.id]?.status;
      const isDone = st === "Solved" || st === "Completed";
      if (isDone) solved++;
      else if (st === "Revisit") revisit++;
      else if (st === "Revision Needed") revision++;
      else notStarted++;

      if (favs[favId(p.id)]) favorites++;

      if (byDiff[p.difficulty]) {
        byDiff[p.difficulty].total++;
        if (isDone) byDiff[p.difficulty].solved++;
      }
    });

    const total = A2Z_PROBLEMS.length;
    const pct = total ? Math.round((solved / total) * 100) : 0;

    return { total, solved, revisit, revision, notStarted, favorites, pct, byDiff };
  }, [records, favs]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = A2Z_PROBLEMS.filter((p) => {
      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchSection = p.section.toLowerCase().includes(q);
        const matchIndex = p.index.toString() === q;
        if (!matchName && !matchSection && !matchIndex) return false;
      }

      if (sectionFilter !== "All" && p.section !== sectionFilter) return false;

      const st = records[p.id]?.status;
      const isDone = st === "Solved" || st === "Completed";
      const isFav = !!favs[favId(p.id)];

      if (filter === "Solved (✓)") return isDone;
      if (filter === "Not Started (○)") return !st || st === "Not Started";
      if (filter === "Revisit (↻)") return st === "Revisit";
      if (filter === "Revision Needed (!)") return st === "Revision Needed";
      if (filter === "Favorites (☆)") return isFav;
      if (filter === "Easy" || filter === "Medium" || filter === "Hard") return p.difficulty === filter;

      return true;
    });

    const diffRank: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };

    return [...list].sort((a, b) => {
      let x: number | string = a.index;
      let y: number | string = b.index;

      if (sort.key === "name") {
        x = a.name.toLowerCase();
        y = b.name.toLowerCase();
      } else if (sort.key === "difficulty") {
        x = diffRank[a.difficulty] || 9;
        y = diffRank[b.difficulty] || 9;
      } else if (sort.key === "status") {
        const stA = records[a.id]?.status;
        const stB = records[b.id]?.status;
        x = stA === "Solved" || stA === "Completed" ? 1 : 0;
        y = stB === "Solved" || stB === "Completed" ? 1 : 0;
      }

      return (x < y ? -1 : x > y ? 1 : a.index - b.index) * sort.dir;
    });
  }, [query, filter, sectionFilter, records, favs, sort]);

  const toggleSort = (key: typeof sort.key) => {
    setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: 1 }));
  };

  const arrow = (key: typeof sort.key) => (sort.key === key ? (sort.dir === 1 ? " ▲" : " ▼") : "");

  // Interactive Example Row setup for Two Sum (#111 in A2Z)
  const sampleTwoSum = A2Z_PROBLEMS.find((p) => p.name === "Two Sum") || A2Z_PROBLEMS[0];
  const sampleStatus = records[sampleTwoSum.id]?.status;
  const sampleIsSolved = sampleStatus === "Solved" || sampleStatus === "Completed";
  const sampleFav = !!favs[favId(sampleTwoSum.id)];

  return (
    <div className="space-y-6 text-zinc-100">
      {/* Header Banner */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-mono font-medium text-blue-400">
              <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse" />
              OFFICIAL STRIVER A2Z DSA SHEET
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl text-white">
              Striver A2Z DSA Question Tracker
            </h1>
            <p className="mt-1 text-sm text-zinc-400 max-w-2xl">
              Track all <strong>{stats.total}</strong> topics and coding problems in exact original sheet order.
              Verified links to TakeUForward, LeetCode, and YouTube video solutions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <a
              href="https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:border-blue-500 hover:text-white transition-colors"
            >
              <TufLogoIcon className="h-4 w-4" />
              Official A2Z Sheet <ExternalLinkIcon className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Required Interactive Example Row Banner */}
      <div className="rounded-xl border border-emerald-500/30 bg-zinc-900/90 p-4 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-400">
            ★ Required Example Row Demonstration
          </span>
          <span className="font-mono text-[0.7rem] text-zinc-400">
            Click controls below to test LocalStorage persistence
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900 text-left font-mono text-[0.65rem] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="w-16 px-3 py-2 text-center">STATUS</th>
                <th className="w-12 px-2 py-2 text-center">STAR</th>
                <th className="px-3 py-2">QUESTION</th>
                <th className="w-24 px-3 py-2">DIFFICULTY</th>
                <th className="w-20 px-2 py-2 text-center">TUF</th>
                <th className="w-24 px-2 py-2 text-center">LEETCODE</th>
                <th className="w-24 px-2 py-2 text-center">YOUTUBE</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-emerald-950/20 border-t border-zinc-800/80 font-mono text-xs">
                <td className="px-3 py-2 text-center">
                  <StatusCell
                    status={sampleStatus}
                    onChange={(ns) => setItemStatus("striver-a2z", sampleTwoSum.id, ns)}
                  />
                </td>
                <td className="px-2 py-2 text-center">
                  <button
                    aria-label={sampleFav ? "Unfavorite Two Sum" : "Favorite Two Sum"}
                    onClick={() => toggleFav(favId(sampleTwoSum.id))}
                    className={cn(
                      "text-base transition-transform hover:scale-125",
                      sampleFav ? "text-amber-400 drop-shadow" : "text-zinc-600 hover:text-amber-300"
                    )}
                  >
                    {sampleFav ? "★" : "☆"}
                  </button>
                </td>
                <td className="px-3 py-2">
                  <div className="font-bold text-white flex items-center gap-2">
                    <span className="text-zinc-500">#{sampleTwoSum.index}</span> {sampleTwoSum.name}
                  </div>
                  <div className="text-[0.65rem] text-zinc-400 font-mono">{sampleTwoSum.section}</div>
                </td>
                <td className="px-3 py-2">
                  <span className="inline-block rounded px-2 py-0.5 text-[0.7rem] font-bold border border-amber-500/30 bg-amber-500/10 text-amber-400">
                    {sampleTwoSum.difficulty}
                  </span>
                </td>
                <td className="px-2 py-2 text-center">
                  <a
                    href={sampleTwoSum.tufUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Open exact TUF question page"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-blue-500/40 bg-blue-500/10 hover:bg-blue-500/30 transition-all"
                  >
                    <TufLogoIcon className="h-4 w-4" />
                  </a>
                </td>
                <td className="px-2 py-2 text-center">
                  <a
                    href={sampleTwoSum.lcUrl!}
                    target="_blank"
                    rel="noreferrer"
                    title="Open direct LeetCode problem page"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/30 transition-all"
                  >
                    <LeetCodeLogoIcon className="h-4 w-4" />
                  </a>
                </td>
                <td className="px-2 py-2 text-center">
                  <a
                    href={sampleTwoSum.ytUrl!}
                    target="_blank"
                    rel="noreferrer"
                    title="Open verified YouTube solution video"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/30 transition-all"
                  >
                    <YouTubeLogoIcon className="h-4 w-4" />
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Progress & Summary Bar */}
      <div className="grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-4 lg:grid-cols-7">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
          <div className="text-[0.65rem] uppercase text-zinc-400 font-semibold">Total Sheet</div>
          <div className="text-xl font-bold text-white">{stats.total}</div>
        </div>
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3">
          <div className="text-[0.65rem] uppercase text-emerald-400 font-semibold">✓ Solved</div>
          <div className="text-xl font-bold text-emerald-400">{stats.solved}</div>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
          <div className="text-[0.65rem] uppercase text-zinc-400 font-semibold">○ Remaining</div>
          <div className="text-xl font-bold text-zinc-300">{stats.total - stats.solved}</div>
        </div>
        <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3">
          <div className="text-[0.65rem] uppercase text-amber-400 font-semibold">☆ Favorites</div>
          <div className="text-xl font-bold text-amber-400">{stats.favorites}</div>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
          <div className="text-[0.65rem] uppercase text-emerald-400 font-semibold">Easy</div>
          <div className="text-base font-bold text-emerald-400">
            {stats.byDiff.Easy.solved}/{stats.byDiff.Easy.total}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
          <div className="text-[0.65rem] uppercase text-amber-400 font-semibold">Medium</div>
          <div className="text-base font-bold text-amber-400">
            {stats.byDiff.Medium.solved}/{stats.byDiff.Medium.total}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
          <div className="text-[0.65rem] uppercase text-rose-400 font-semibold">Hard</div>
          <div className="text-base font-bold text-rose-400">
            {stats.byDiff.Hard.solved}/{stats.byDiff.Hard.total}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="flex justify-between font-mono text-xs text-zinc-400">
          <span>Overall Sheet Completion</span>
          <span className="font-bold text-emerald-400">{stats.pct}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full border border-zinc-800 bg-zinc-900">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-emerald-400 to-emerald-500 transition-all duration-500"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="min-w-64 flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
          placeholder="Search question name or section..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        />

        <select
          value={sectionFilter}
          onChange={(e) => {
            setSectionFilter(e.target.value);
            setLimit(PAGE_SIZE);
          }}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-mono text-zinc-300 focus:border-blue-500 focus:outline-none max-w-xs"
        >
          {allSections.map((sec) => (
            <option key={sec} value={sec}>
              {sec === "All" ? "All Topics/Sections" : sec}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setLimit(PAGE_SIZE);
              }}
              className={cn(
                "rounded-md border px-2.5 py-1 font-mono text-[0.7rem] font-bold transition-all",
                filter === f
                  ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-sm"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Main Compact Dark Question Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900/90 text-left font-mono text-[0.7rem] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="w-16 px-3 py-2.5 text-center">
                <button onClick={() => toggleSort("status")} className="hover:text-white">
                  STATUS{arrow("status")}
                </button>
              </th>
              <th className="w-12 px-2 py-2.5 text-center">STAR</th>
              <th className="px-3 py-2.5">
                <button onClick={() => toggleSort("name")} className="hover:text-white">
                  QUESTION{arrow("name")}
                </button>
              </th>
              <th className="w-28 px-3 py-2.5">
                <button onClick={() => toggleSort("difficulty")} className="hover:text-white">
                  DIFFICULTY{arrow("difficulty")}
                </button>
              </th>
              <th className="w-20 px-2 py-2.5 text-center">TUF</th>
              <th className="w-24 px-2 py-2.5 text-center">LEETCODE</th>
              <th className="w-24 px-2 py-2.5 text-center">YOUTUBE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900 font-mono text-xs">
            {rows.slice(0, limit).map((item, idx) => {
              const status = records[item.id]?.status;
              const isFav = !!favs[favId(item.id)];

              return (
                <tr
                  key={item.id}
                  className={cn(
                    "transition-colors hover:bg-zinc-900/80",
                    idx % 2 ? "bg-zinc-950" : "bg-zinc-900/40"
                  )}
                >
                  {/* STATUS */}
                  <td className="px-3 py-2 text-center">
                    <StatusCell
                      status={status}
                      onChange={(ns) => setItemStatus("striver-a2z", item.id, ns)}
                    />
                  </td>

                  {/* STAR */}
                  <td className="px-2 py-2 text-center">
                    <button
                      aria-label={isFav ? "Unfavorite" : "Favorite"}
                      onClick={() => toggleFav(favId(item.id))}
                      className={cn(
                        "text-base transition-transform hover:scale-125",
                        isFav ? "text-amber-400 drop-shadow" : "text-zinc-600 hover:text-amber-300"
                      )}
                    >
                      {isFav ? "★" : "☆"}
                    </button>
                  </td>

                  {/* QUESTION */}
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500 font-bold min-w-[2.2rem]">#{item.index}</span>
                      <a
                        href={item.tufUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-zinc-100 font-medium hover:text-blue-400 hover:underline transition-colors"
                      >
                        {item.name}
                      </a>
                    </div>
                    <div className="text-[0.65rem] text-zinc-500 pl-11">{item.section}</div>
                  </td>

                  {/* DIFFICULTY */}
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        "inline-block rounded px-2 py-0.5 text-[0.65rem] font-bold border",
                        item.difficulty === "Easy"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                          : item.difficulty === "Medium"
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                          : "border-rose-500/30 bg-rose-500/10 text-rose-400"
                      )}
                    >
                      {item.difficulty}
                    </span>
                  </td>

                  {/* TUF LOGO */}
                  <td className="px-2 py-2 text-center">
                    <a
                      href={item.tufUrl}
                      target="_blank"
                      rel="noreferrer"
                      title={`Open exact TUF page for ${item.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/30 transition-all hover:scale-110"
                    >
                      <TufLogoIcon className="h-4 w-4" />
                    </a>
                  </td>

                  {/* LEETCODE LOGO */}
                  <td className="px-2 py-2 text-center">
                    {item.lcUrl ? (
                      <a
                        href={item.lcUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={`Open direct LeetCode page for ${item.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/30 transition-all hover:scale-110"
                      >
                        <LeetCodeLogoIcon className="h-4 w-4" />
                      </a>
                    ) : (
                      <span
                        title="LeetCode problem unavailable for this topic"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/50 text-zinc-700 cursor-not-allowed opacity-40"
                      >
                        <LeetCodeLogoIcon className="h-4 w-4 grayscale" />
                      </span>
                    )}
                  </td>

                  {/* YOUTUBE LOGO */}
                  <td className="px-2 py-2 text-center">
                    {item.ytUrl ? (
                      <a
                        href={item.ytUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={`Watch video solution for ${item.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/30 transition-all hover:scale-110"
                      >
                        <YouTubeLogoIcon className="h-4 w-4" />
                      </a>
                    ) : (
                      <span
                        title="Video solution unavailable for this topic"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/50 text-zinc-700 cursor-not-allowed opacity-40"
                      >
                        <YouTubeLogoIcon className="h-4 w-4 grayscale" />
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}

            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                  No questions match your filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Load More */}
      {rows.length > limit && (
        <div className="text-center pt-2">
          <button
            onClick={() => setLimit((l) => l + PAGE_SIZE)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2 text-xs font-mono font-bold text-zinc-200 hover:border-emerald-500 hover:text-white transition-all shadow-md"
          >
            Show {Math.min(PAGE_SIZE, rows.length - limit)} More Questions ({rows.length - limit} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
