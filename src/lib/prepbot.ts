import { monthDays, prettyDate, todayKey, weekDays } from "./date";
import { fmtHours, planForDay, revisionQueue } from "./plan";
import {
  allTrackStats,
  countIn,
  countOn,
  dashboardSummary,
  loggedMinutes,
  weakestTracks,
} from "./stats";
import type { AppState } from "./store";
import { TRACKS } from "./tracks";

export type BotReply = { text: string; lines?: string[] };

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));

/** Rule-based answers. Every number comes from saved state — nothing is invented. */
export function askPrepBot(question: string, state: AppState): BotReply {
  const q = question.toLowerCase().trim();
  const today = todayKey();
  const plan = planForDay(today, state);
  const s = dashboardSummary(state, today);
  const stats = allTrackStats(state);

  const trackLines = (keys: string[]) =>
    plan
      .filter((p) => keys.includes(p.track.key))
      .flatMap((p) => p.items.map((i) => `${p.track.badge} #${i.index} — ${i.name}`));

  if (q === "")
    return { text: "Ask me about today's plan, your progress, or your revision queue." };

  if (has(q, "revision", "revise", "review queue")) {
    const queue = revisionQueue(state);
    return {
      text: queue.length
        ? `You have ${queue.length} items flagged for revision.`
        : "Your revision queue is empty right now.",
      lines: queue.slice(0, 12).map((r) => `${r.track.label} — ${r.item.name}`),
    };
  }

  if (has(q, "weakest", "weak", "behind", "focus")) {
    const weak = weakestTracks(state, 3);
    return {
      text: `Your weakest area is ${weak[0]?.track.label ?? "nothing yet"}.`,
      lines: weak.map((w) => `${w.track.label} — ${w.percent}% done, ${w.remaining} left`),
    };
  }

  if (has(q, "striver a2z", "a2z")) {
    const lines = trackLines(["striver-a2z"]);
    const st = stats.find((t) => t.track.key === "striver-a2z")!;
    return {
      text: `Striver A2Z: ${st.done}/${st.total} solved (${st.percent}%). Today's questions:`,
      lines: lines.length ? lines : ["Nothing scheduled — the sheet is finished."],
    };
  }

  if (has(q, "cp sheet", "striver cp", " cp")) {
    const lines = trackLines(["striver-cp"]);
    const st = stats.find((t) => t.track.key === "striver-cp")!;
    return {
      text: `Striver CP: ${st.done}/${st.total} solved (${st.percent}%). Today's problems:`,
      lines: lines.length ? lines : ["Nothing scheduled — the sheet is finished."],
    };
  }

  if (has(q, "leetcode", "leet")) {
    const st = stats.find((t) => t.track.key === "leetcode")!;
    return {
      text: `LeetCode: ${st.done}/${st.total} solved (${st.percent}%). ${st.byDifficulty
        .map((d) => `${d.label} ${d.done}/${d.total}`)
        .join(", ")}.`,
      lines: trackLines(["leetcode"]),
    };
  }

  if (has(q, "codeforces", "cf ")) {
    const st = stats.find((t) => t.track.key === "codeforces")!;
    return {
      text: `Codeforces: ${st.done}/${st.total} solved (${st.percent}%). I don't store contest ratings or ranks, so I won't guess them.`,
      lines: trackLines(["codeforces"]),
    };
  }

  if (has(q, "bigbinary", "chapter", "javascript", "react", "sql", "python")) {
    const keys = has(q, "react")
      ? ["react"]
      : has(q, "sql")
        ? ["sql"]
        : has(q, "python")
          ? ["python"]
          : has(q, "javascript")
            ? ["javascript"]
            : ["javascript", "react", "sql", "python"];
    const picked = stats.filter((t) => keys.includes(t.track.key));
    return {
      text: "BigBinary progress and today's chapters:",
      lines: [
        ...picked.map((t) => `${t.track.label} — ${t.done}/${t.total} chapters (${t.percent}%)`),
        ...trackLines(keys),
      ],
    };
  }

  if (has(q, "streak")) {
    return { text: `Current streak: ${s.current} days. Longest streak: ${s.longest} days.` };
  }

  if (has(q, "hours", "time", "minutes")) {
    return {
      text: `Today you logged ${fmtHours(loggedMinutes(state, today))} of a ${fmtHours(s.targetToday)} target.`,
      lines: [
        `This week: ${fmtHours(s.doneWeek)} of ${fmtHours(s.targetWeek)}`,
        `This month: ${fmtHours(s.monthMinutes)}`,
      ],
    };
  }

  if (has(q, "missed", "miss", "left", "remaining", "pending")) {
    const pending = plan.flatMap((p) =>
      p.items
        .filter((i) => !state.items[p.track.key]?.[i.id]?.completed)
        .map((i) => `${p.track.label} — ${i.name}`),
    );
    return {
      text: pending.length
        ? `${pending.length} scheduled items are still open today. Anything you skip rolls into tomorrow automatically.`
        : "Nothing pending today — everything scheduled is done.",
      lines: pending.slice(0, 15),
    };
  }

  if (has(q, "completed", "done", "solved today", "finished")) {
    return {
      text: `Completed today: ${countOn(state, today)}. This week: ${countIn(state, weekDays(today))}. This month: ${countIn(state, monthDays(today))}.`,
    };
  }

  if (has(q, "percent", "progress", "overall", "%")) {
    return {
      text: `Overall you are ${s.overall.percent}% through (${s.overall.done} of ${s.overall.total} tracked items).`,
      lines: stats.map((t) => `${t.track.label} — ${t.percent}%`),
    };
  }

  if (has(q, "move", "reschedule", "tomorrow")) {
    return {
      text: "Unfinished work moves forward on its own: each day assigns the next pending items plus any backlog, capped so one missed day can't overload the next. Custom tasks can be moved with the date field on the Tasks page.",
    };
  }

  if (has(q, "mark", "complete", "update status")) {
    return {
      text: "Open any tracker or the Today page and pick a status on the item — Solved/Completed updates every counter instantly, and switching back reverses it.",
    };
  }

  if (has(q, "plan", "today", "schedule", "what should i")) {
    return {
      text: `Plan for ${prettyDate(today)} — target ${fmtHours(s.targetToday)}:`,
      lines: plan.flatMap((p) => p.items.map((i) => `${p.track.label}: ${i.name}`)),
    };
  }

  return {
    text: "I can answer questions about today's plan, each sheet or course, completion percentages, hours, streaks, your weakest subject and your revision queue.",
    lines: [
      "Try: what is today's plan?",
      "Try: what is my Striver CP question today?",
      "Try: which subject am I weakest in?",
      "Try: what is in my revision queue?",
    ],
  };
}

export const SUGGESTIONS = [
  "What is today's plan?",
  "What is my Striver A2Z question today?",
  "What is my Striver CP question today?",
  "How many LeetCode problems have I solved?",
  "Which subject am I weakest in?",
  "What is in my revision queue?",
  "How many hours have I studied today?",
  "What did I miss today?",
  "What is my streak?",
];

export const BOT_TRACK_COUNT = TRACKS.length;
