import { useState } from "react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { type ItemStatus } from "@/lib/tracks";
import { type A2ZProblem } from "@/data/striverA2z";

// ─── SVG Brand Logos ─────────────────────────────────────────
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

export function DocumentNoteIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="#2563EB"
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

export function BookIcon({ className }: { className?: string }) {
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
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

const STATUS_PILLS: { status: ItemStatus; label: string; icon: string; activeClass: string }[] = [
  {
    status: "Not Started",
    label: "NOT STARTED",
    icon: "!",
    activeClass: "bg-amber-400 text-amber-950 font-extrabold border-amber-500 shadow-sm",
  },
  {
    status: "Attempted",
    label: "ATTEMPTED",
    icon: "⬡",
    activeClass: "bg-blue-500 text-white font-extrabold border-blue-600 shadow-sm",
  },
  {
    status: "Solved",
    label: "SOLVED",
    icon: "✓",
    activeClass: "bg-emerald-500 text-white font-extrabold border-emerald-600 shadow-sm",
  },
  {
    status: "Revisit",
    label: "REVISIT",
    icon: "↻",
    activeClass: "bg-orange-500 text-white font-extrabold border-orange-600 shadow-sm",
  },
  {
    status: "Revision Needed",
    label: "REVISION NEEDED",
    icon: "!",
    activeClass: "bg-red-500 text-white font-extrabold border-red-600 shadow-sm",
  },
];

export function A2ZProblemCard({ problem }: { problem: A2ZProblem }) {
  const { state, setItemStatus, patchItem } = useStore();
  const [openDetails, setOpenDetails] = useState(false);

  const rec = state.items["striver-a2z"]?.[problem.id];
  const currentStatus: ItemStatus = (rec?.status as ItemStatus) || "Not Started";
  const isSolved = currentStatus === "Solved" || currentStatus === "Completed";

  const togglePrimary = () => {
    setItemStatus("striver-a2z", problem.id, isSolved ? "Not Started" : "Solved");
  };

  const difficultyColor =
    problem.difficulty === "Easy"
      ? "bg-emerald-100 text-emerald-800"
      : problem.difficulty === "Medium"
        ? "bg-amber-400 text-amber-950"
        : "bg-red-500 text-white";

  const directLink =
    problem.tufUrl || problem.link || `https://takeuforward.org/practice/dsa/${problem.slug}`;

  return (
    <div className="group rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-sm transition-all hover:border-gray-300 hover:shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left Side: Checkbox + A2Z Badge + Problem info */}
        <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
          {/* Large Status Circle Checkbox */}
          <button
            type="button"
            onClick={togglePrimary}
            title={isSolved ? "Mark as Not Started" : "Mark as Solved"}
            className={cn(
              "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all cursor-pointer mt-0.5 sm:mt-0",
              isSolved
                ? "bg-emerald-500 border-emerald-500 text-white shadow-sm"
                : "border-gray-400 bg-white hover:border-emerald-500 hover:bg-emerald-50",
            )}
          >
            {isSolved ? (
              <svg viewBox="0 0 16 16" className="h-4 w-4 text-white" fill="currentColor">
                <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
              </svg>
            ) : null}
          </button>

          {/* Purple A2Z Stacked Badge */}
          <div className="flex flex-col items-center justify-center min-w-[3.2rem] flex-shrink-0">
            <span className="rounded bg-purple-600 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase shadow-xs">
              A2Z
            </span>
            <span className="mt-0.5 text-sm font-extrabold text-purple-700">#{problem.index}</span>
          </div>

          {/* Problem Details */}
          <div className="flex-1 min-w-0 space-y-1.5">
            {/* Top row: Difficulty + Title + Link Icons */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase",
                  difficultyColor,
                )}
              >
                {problem.difficulty === "Easy" && "● "}
                {problem.difficulty}
              </span>

              <a
                href={directLink}
                target="_blank"
                rel="noreferrer"
                className="text-sm sm:text-base font-bold text-gray-900 hover:text-blue-600 transition-colors cursor-pointer"
              >
                {problem.name}
              </a>

              {/* Action Icons: TUF, LeetCode, YouTube, Article */}
              <div className="inline-flex items-center gap-1.5 ml-1">
                {/* TUF Practice Link */}
                {problem.tufUrl ? (
                  <a
                    href={problem.tufUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Open TakeUForward Practice"
                    className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                  >
                    <TufLogoIcon className="h-5 w-5" />
                  </a>
                ) : null}

                {/* LeetCode Link */}
                {problem.lcUrl ? (
                  <a
                    href={problem.lcUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Open LeetCode Problem"
                    className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                  >
                    <LeetCodeLogoIcon className="h-5 w-5" />
                  </a>
                ) : null}

                {/* YouTube Link */}
                {problem.ytUrl ? (
                  <a
                    href={problem.ytUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Watch YouTube Solution Video"
                    className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                  >
                    <YouTubeLogoIcon className="h-5 w-5" />
                  </a>
                ) : null}

                {/* Article / Solution Bookmark Link */}
                {problem.tufArticle ? (
                  <a
                    href={problem.tufArticle}
                    target="_blank"
                    rel="noreferrer"
                    title="Read TUF Article / Solution"
                    className="inline-flex h-6 w-6 items-center justify-center rounded hover:scale-110 transition-transform"
                  >
                    <DocumentNoteIcon className="h-5 w-5" />
                  </a>
                ) : null}
              </div>
            </div>

            {/* Middle row: Breadcrumbs Topic */}
            <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
              <BookIcon className="h-3.5 w-3.5 text-gray-400" />
              <span>
                {problem.section} &gt; Learn the basics &gt; Step{" "}
                {Math.max(1, Math.min(18, Math.ceil(problem.index / 28)))}
              </span>
            </div>

            {/* Bottom row: Status selector pill buttons */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {STATUS_PILLS.map((sp) => {
                const isCurrent = currentStatus === sp.status;
                return (
                  <button
                    key={sp.status}
                    type="button"
                    onClick={() => setItemStatus("striver-a2z", problem.id, sp.status)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-all cursor-pointer border",
                      isCurrent
                        ? sp.activeClass
                        : "border-transparent bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-gray-700",
                    )}
                  >
                    <span>{sp.icon}</span>
                    <span>{sp.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Open A2Z button + Details dropdown */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
          <a
            href={directLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50 hover:border-gray-400 shadow-sm transition-all"
          >
            OPEN A2Z ↗
          </a>

          <button
            type="button"
            onClick={() => setOpenDetails((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
          >
            <span>Details</span>
            <span className="text-[10px]">{openDetails ? "▲" : "▼"}</span>
          </button>
        </div>
      </div>

      {/* Expandable Details Drawer */}
      {openDetails ? (
        <div className="mt-4 border-t border-dashed border-gray-200 pt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Time Spent (minutes)
              </label>
              <input
                type="number"
                placeholder="e.g. 25"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-800 outline-none focus:border-blue-500 focus:bg-white"
                value={rec?.minutes || ""}
                onChange={(e) =>
                  patchItem("striver-a2z", problem.id, { minutes: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Approach / Algorithm
              </label>
              <input
                type="text"
                placeholder="e.g. Kadane's Algorithm / Two Pointers"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-800 outline-none focus:border-blue-500 focus:bg-white"
                value={rec?.approach || ""}
                onChange={(e) => patchItem("striver-a2z", problem.id, { approach: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-600 mb-1">
              Personal Notes & Takeaways
            </label>
            <textarea
              rows={2}
              placeholder="Write your notes, edge cases, formulas, or key observations here..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-800 outline-none focus:border-blue-500 focus:bg-white"
              value={rec?.notes || ""}
              onChange={(e) => patchItem("striver-a2z", problem.id, { notes: e.target.value })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
