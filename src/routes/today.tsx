import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Bar, Btn, Chip, Panel, SectionHead, Stat, inputClass } from "@/components/ui/primitives";
import { addDays, isInPlan, isWeekend, prettyDate, todayKey, weekdayName } from "@/lib/date";
import { fmtHours, planForDay, slotMinutes, aptitudeTrackFor } from "@/lib/plan";
import { dashboardSummary } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { StatusButton, DifficultyBadge, BigBinaryLogoIcon, TufLogoIcon, DocumentSourceIcon } from "@/components/UnifiedTrackerTable";
import { NoteModal } from "@/components/NoteModal";
import { cn } from "@/lib/utils";
import type { Track, TrackItem } from "@/lib/tracks";

export const Route = createFileRoute("/today")({
  head: () => ({
    meta: [
      { title: "Today's Plan — SDE Prep OS" },
      {
        name: "description",
        content:
          "The daily SDE preparation plan: Striver A2Z DSA, BigBinary Academy chapters, Core CS, and 3-day Aptitude rotation.",
      },
    ],
  }),
  component: TodayPage,
});

export function TodayPage() {
  const { state, patchDay, logMinutes, setItemStatus } = useStore();
  const [day, setDay] = useState(todayKey());
  const [noteTarget, setNoteTarget] = useState<{ trackKey: string; item: TrackItem } | null>(null);

  const plan = planForDay(day, state);
  const summary = dashboardSummary(state, day);
  const slots = state.settings.slots;
  const log = state.days[day] ?? {};

  const currentAptitude = aptitudeTrackFor(day);

  return (
    <div className="space-y-5 text-gray-900 dark:text-zinc-100">
      {/* ─── Top Date & Session Navigation ────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span>{isWeekend(day) ? "WEEKEND FOCUS SESSION" : "WEEKDAY SDE SESSION"}</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              {weekdayName(day)}, {prettyDate(day)}
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
              Aptitude Rotation Today:{" "}
              <strong className="text-blue-600 dark:text-blue-400">
                {currentAptitude === "quant" ? "Quantitative" : currentAptitude === "logical" ? "Logical Reasoning" : "Verbal Ability"}
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDay(addDays(day, -1))}
              disabled={!isInPlan(addDays(day, -1))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              ← Prev Day
            </button>
            <button
              type="button"
              onClick={() => setDay(todayKey())}
              className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDay(addDays(day, 1))}
              disabled={!isInPlan(addDays(day, 1))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              Next Day →
            </button>
          </div>
        </div>
      </div>

      {/* ─── Summary Stats Bar ────────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Target Hours</div>
          <div className="text-xl font-bold text-gray-900 dark:text-white mt-1">{fmtHours(summary.targetToday)}</div>
        </div>
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/30 p-4 shadow-xs dark:border-emerald-950 dark:bg-emerald-950/20">
          <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Hours Logged</div>
          <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">{fmtHours(summary.doneToday)}</div>
        </div>
        <div className="rounded-2xl border border-amber-500/20 bg-amber-50/30 p-4 shadow-xs dark:border-amber-950 dark:bg-amber-950/20">
          <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">Remaining Hours</div>
          <div className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-1">{fmtHours(summary.remainingToday)}</div>
        </div>
        <div className="rounded-2xl border border-blue-500/20 bg-blue-50/30 p-4 shadow-xs dark:border-blue-950 dark:bg-blue-950/20">
          <div className="text-[11px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">Items Done Today</div>
          <div className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-1">{summary.completedToday}</div>
        </div>
      </div>

      {/* ─── Hour Log per Slot ────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Daily Hour Log</h3>
            <p className="text-xs text-gray-500">Minutes studied per subject slot. Auto-saved instantly.</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => {
            const target = slotMinutes(slot, day);
            const done = log.minutes?.[slot.key] ?? 0;
            const pct = target === 0 ? (done > 0 ? 100 : 0) : Math.min(100, (done / target) * 100);

            return (
              <div
                key={slot.key}
                className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-800/60"
              >
                <div className="flex items-center justify-between text-xs font-bold text-gray-800 dark:text-zinc-200">
                  <span>{slot.label}</span>
                  <span className="text-gray-400 font-normal">Target: {fmtHours(target)}</span>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={done || ""}
                    placeholder="0"
                    onChange={(e) => logMinutes(day, slot.key, Number(e.target.value) || 0)}
                    className="w-24 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-bold text-gray-900 outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                  <span className="text-xs text-gray-400 font-mono">min</span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-700">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
          <input
            type="number"
            min={0}
            max={100}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            placeholder="Today's Self Marks (out of 100)"
            value={log.marks ?? ""}
            onChange={(e) => patchDay(day, { marks: e.target.value === "" ? undefined : Number(e.target.value) })}
          />
          <input
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            placeholder="Today's Session Notes & Observations"
            value={log.note ?? ""}
            onChange={(e) => patchDay(day, { note: e.target.value })}
          />
        </div>
      </div>

      {/* ─── Assigned Tasks (Matching Compact Unified UI) ─── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Assigned Tasks for {weekdayName(day)}
          </h2>
          <span className="text-xs font-mono text-gray-500">
            {plan.reduce((s, p) => s + p.items.length, 0)} items assigned
          </span>
        </div>

        {plan.map(({ track, items }) => (
          <div key={track.key} className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {track.label}
              </span>
              <Link
                to="/tracks/$trackId"
                params={{ trackId: track.key }}
                className="text-xs font-semibold text-gray-500 hover:text-blue-600 transition-colors"
              >
                View Full Track →
              </Link>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full min-w-[700px] text-sm">
                <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
                  <tr>
                    <th className="w-16 px-3 py-2.5 text-center">STATUS</th>
                    <th className="w-12 px-3 py-2.5 text-center">#</th>
                    <th className="px-4 py-2.5">TOPIC / PROBLEM</th>
                    <th className="w-40 px-3 py-2.5">CATEGORY</th>
                    <th className="w-24 px-3 py-2.5">DIFFICULTY</th>
                    <th className="w-20 px-2 py-2.5 text-center">SOURCE</th>
                    <th className="w-14 px-2 py-2.5 text-center">NOTE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
                  {items.map((item) => {
                    const rec = state.items[track.key]?.[item.id];
                    const currentStatus = rec?.status;
                    const isDone = currentStatus === "Solved" || currentStatus === "Completed" || currentStatus === "Strong";
                    const isBigBinary = track.key.includes("html") || track.key.includes("css") || track.key.includes("javascript") || track.key.includes("react") || track.key.includes("sql");
                    const isAptitude = track.key === "quant" || track.key === "logical" || track.key === "verbal";

                    return (
                      <tr
                        key={item.id}
                        className={cn(
                          "transition-colors hover:bg-blue-50/30 dark:hover:bg-zinc-800/50",
                          isDone && "bg-emerald-50/20 dark:bg-emerald-950/10"
                        )}
                      >
                        {/* STATUS */}
                        <td className="px-3 py-2.5 text-center">
                          <StatusButton
                            status={currentStatus}
                            onChange={(ns) => setItemStatus(track.key, item.id, ns)}
                          />
                        </td>

                        {/* # */}
                        <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold text-gray-400 dark:text-zinc-500">
                          {item.index}
                        </td>

                        {/* TOPIC / PROBLEM */}
                        <td className="px-4 py-2.5">
                          {item.link ? (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs sm:text-sm font-bold text-gray-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400 transition-colors"
                            >
                              {item.name}
                            </a>
                          ) : (
                            <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-zinc-100">
                              {item.name}
                            </span>
                          )}
                        </td>

                        {/* CATEGORY */}
                        <td className="px-3 py-2.5">
                          <span className="inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            {item.group}
                          </span>
                        </td>

                        {/* DIFFICULTY */}
                        <td className="px-3 py-2.5">
                          <DifficultyBadge difficulty={item.difficulty} />
                        </td>

                        {/* SOURCE */}
                        <td className="px-2 py-2.5 text-center">
                          {item.link ? (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noreferrer"
                              title="Open Direct Lesson / Problem"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                              {isBigBinary ? (
                                <BigBinaryLogoIcon className="h-4 w-4" />
                              ) : isAptitude ? (
                                <TufLogoIcon className="h-4 w-4" />
                              ) : (
                                <DocumentSourceIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                              )}
                            </a>
                          ) : (
                            <span className="text-gray-300 text-xs">—</span>
                          )}
                        </td>

                        {/* NOTE */}
                        <td className="px-2 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => setNoteTarget({ trackKey: track.key, item })}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
                          >
                            📝
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Note Modal */}
      {noteTarget && (
        <NoteModal
          isOpen={!!noteTarget}
          onClose={() => setNoteTarget(null)}
          trackKey={noteTarget.trackKey}
          itemId={noteTarget.item.id}
          itemName={noteTarget.item.name}
          itemCategory={noteTarget.item.group}
        />
      )}
    </div>
  );
}
