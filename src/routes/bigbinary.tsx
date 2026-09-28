import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useStore } from "@/lib/store";
import { getTrack } from "@/lib/tracks";
import { UnifiedTrackerTable } from "@/components/UnifiedTrackerTable";
import { BigBinaryLogoIcon } from "@/components/UnifiedTrackerTable";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/bigbinary")({
  head: () => ({
    meta: [
      { title: "BigBinary Academy Dashboard — SDE Prep OS" },
      {
        name: "description",
        content:
          "Complete BigBinary Academy course tracking for HTML, CSS, JavaScript, React, and SQL with direct lesson links.",
      },
    ],
  }),
  component: BigBinaryPage,
});

const COURSES_INFO = [
  {
    key: "html",
    label: "HTML",
    fullTitle: "Learn HTML",
    chaptersCount: 15,
    projectsCount: 1,
    hours: 6,
    prerequisites: "None",
    url: "https://courses.bigbinaryacademy.com/learn-html/",
    accent: "border-orange-200 bg-orange-50/50 dark:border-orange-950 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400",
  },
  {
    key: "css",
    label: "CSS",
    fullTitle: "Learn CSS",
    chaptersCount: 52,
    projectsCount: 4,
    hours: 40,
    prerequisites: "HTML",
    url: "https://courses.bigbinaryacademy.com/learn-css/",
    accent: "border-blue-200 bg-blue-50/50 dark:border-blue-950 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400",
  },
  {
    key: "javascript",
    label: "JavaScript",
    fullTitle: "Learn JavaScript",
    chaptersCount: 76,
    projectsCount: 10,
    hours: 160,
    prerequisites: "HTML, CSS",
    url: "https://courses.bigbinaryacademy.com/learn-javascript/",
    accent: "border-amber-200 bg-amber-50/50 dark:border-amber-950 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400",
  },
  {
    key: "react",
    label: "React",
    fullTitle: "Learn React",
    chaptersCount: 22,
    projectsCount: 2,
    hours: 120,
    prerequisites: "HTML, CSS, JavaScript",
    url: "https://courses.bigbinaryacademy.com/learn-react/",
    accent: "border-cyan-200 bg-cyan-50/50 dark:border-cyan-950 dark:bg-cyan-950/20 text-cyan-700 dark:text-cyan-400",
  },
  {
    key: "sql",
    label: "SQL",
    fullTitle: "Learn SQL",
    chaptersCount: 65,
    projectsCount: 0,
    hours: 50,
    prerequisites: "None",
    url: "https://courses.bigbinaryacademy.com/learn-sql/",
    accent: "border-teal-200 bg-teal-50/50 dark:border-teal-950 dark:bg-teal-950/20 text-teal-700 dark:text-teal-400",
  },
];

const JS_PROJECTS = [
  "Event Invitation Creator",
  "Sticky Notes",
  "Battleship Game",
  "Tic-Tac-Toe",
  "Wordle Game",
  "Calculator",
  "Currency Converter",
  "Password Generator",
  "News Explorer",
  "To Do List Project",
];

export function BigBinaryPage() {
  const { state } = useStore();
  const [selectedCourse, setSelectedCourse] = useState<string>("javascript");

  const courseStats = useMemo(() => {
    return COURSES_INFO.map((c) => {
      const track = getTrack(c.key);
      const items = track ? track.items : [];
      const records = state.items[c.key] || {};

      let completed = 0;
      let lastCompleted = "";
      let nextChapter = "";

      items.forEach((item) => {
        const st = records[item.id]?.status;
        if (st === "Solved" || st === "Completed") {
          completed++;
          lastCompleted = `#${item.index} ${item.name}`;
        } else if (!nextChapter) {
          nextChapter = `#${item.index} ${item.name}`;
        }
      });

      const total = items.length;
      const remaining = Math.max(0, total - completed);
      const pct = total ? Math.round((completed / total) * 100) : 0;

      return {
        ...c,
        track,
        items,
        total,
        completed,
        remaining,
        pct,
        lastCompleted: lastCompleted || "None",
        nextChapter: nextChapter || (total > 0 && completed === total ? "Course Completed! 🎉" : "Chapter 1: Getting Started"),
      };
    });
  }, [state]);

  const activeCourseData = useMemo(() => {
    return courseStats.find((c) => c.key === selectedCourse) || courseStats[2];
  }, [courseStats, selectedCourse]);

  const activeTrackItems = useMemo(() => {
    if (!activeCourseData?.track) return [];
    return activeCourseData.track.items.map((item) => ({
      id: item.id,
      index: item.index,
      name: item.name,
      group: item.group,
      category: item.group,
      difficulty: item.difficulty,
      link: item.link,
      sourceUrl: item.link,
    }));
  }, [activeCourseData]);

  const overallTotal = courseStats.reduce((s, c) => s + c.total, 0);
  const overallDone = courseStats.reduce((s, c) => s + c.completed, 0);
  const overallPct = overallTotal ? Math.round((overallDone / overallTotal) * 100) : 0;

  return (
    <div className="space-y-6 text-gray-900 dark:text-zinc-100">
      {/* ─── Top Overview Banner ──────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 shadow-md">
              <BigBinaryLogoIcon className="h-7 w-7 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Official Curriculum Tracker
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                BigBinary Academy
              </h1>
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                Track all 5 courses (HTML, CSS, JavaScript, React, SQL) with verified lesson URLs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <div className="text-xs font-bold text-gray-500 dark:text-zinc-400">Total Progress</div>
              <div className="text-base font-extrabold text-gray-900 dark:text-white">
                {overallDone} / {overallTotal} Chapters
              </div>
            </div>
            <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
              {overallPct}%
            </div>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      {/* ─── 5 Course Cards Grid ──────────────────────────── */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {courseStats.map((c) => {
          const isSelected = selectedCourse === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setSelectedCourse(c.key)}
              className={cn(
                "rounded-2xl border p-4 text-left transition-all cursor-pointer shadow-xs",
                isSelected
                  ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20 dark:bg-zinc-800/80"
                  : "border-gray-200 bg-white hover:border-gray-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">{c.label}</span>
                <span className="font-mono text-xs font-extrabold text-blue-600 dark:text-blue-400">
                  {c.pct}%
                </span>
              </div>

              <div className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                {c.completed} <span className="text-xs font-normal text-gray-400">/ {c.total}</span>
              </div>

              <div className="mt-2 text-[10px] text-gray-500 dark:text-zinc-400 space-y-0.5">
                <div>Projects: <strong>{c.projectsCount}</strong></div>
                <div>Hours: ~<strong>{c.hours}h</strong></div>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${c.pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* ─── JavaScript Projects Section (if JS selected) ─── */}
      {selectedCourse === "javascript" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-200">
              ⚡ 10 JavaScript Projects Track
            </h3>
            <span className="text-xs text-gray-500">Built inside the BigBinary curriculum</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {JS_PROJECTS.map((proj, idx) => (
              <div
                key={proj}
                className="rounded-xl border border-gray-100 bg-gray-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-800/60"
              >
                <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400">Project #{idx + 1}</div>
                <div className="text-xs font-bold text-gray-900 dark:text-zinc-100 mt-0.5">{proj}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Active Course Chapter Tracker Table ──────────── */}
      <div>
        <UnifiedTrackerTable
          trackKey={activeCourseData.key}
          title={activeCourseData.fullTitle}
          description={`Track all ${activeCourseData.total} chapters in exact sequence with direct lesson URLs on BigBinary Academy.`}
          sourceLink={activeCourseData.url}
          sourceLabel={`Open Official ${activeCourseData.label} Course ↗`}
          items={activeTrackItems}
        />
      </div>
    </div>
  );
}
