import { ALL_DAYS, TOTAL_DAYS, START_DATE, dayNumber, isWeekend, todayKey, addDays } from "./date";
import { TRACKS, type Track, type TrackItem, isDoneStatus, needsRevision } from "./tracks";
import { A2Z_PROBLEMS } from "@/data/striverA2z";
import { CP_PROBLEMS } from "@/data/striverCp";
import { BB_HTML, BB_CSS, BB_JS, BB_SQL } from "@/data/bigbinary";
import { SUBJECT_TOPICS, INTERVIEW_QUESTIONS } from "@/data/subjects";
import { getDevResource } from "@/data/development";
import { roadmapTodayPlan } from "./roadmap";
import type { TaskCategory } from "./plan-types";
import type { AppState } from "./store";

export type TodayTask = {
  id: string;
  sourceId: string;
  originalItemId: string;
  trackKey: string;
  category: TaskCategory;
  title: string;
  subtopic?: string;
  difficulty?: string;
  minutes: number;
  directUrl?: string;
  tufUrl?: string | null;
  tufArticle?: string | null;
  lcUrl?: string | null;
  ytUrl?: string | null;
  sourceType: "tuf" | "bigbinary" | "doc";
  carriedForward: boolean;
  originalDate: string;
};

/**
 * START DATE: 28 September 2026 (2026-09-28)
 * PHASE 1 (Days 1 to 30: 2026-09-28 -> 2026-10-27):
 *   - DSA: Striver A2Z / Striver CP
 *   - Java: MANDATORY DAILY (throughout all 6 months)
 *   - OOP: 30-Day Track (Days 1 to 30)
 *   - SQL: 30-Day Finish Target (BigBinary SQL) / OS / CN / HTML / CSS / JS
 *   - Interview: ONLY starting from 10 October 2026 (2026-10-10)
 *
 * PHASE 2 (Days 31 to 60: 2026-10-28 -> 2026-11-26):
 *   - DSA: Striver A2Z / Striver CP
 *   - Java: MANDATORY DAILY
 *   - DBMS: Primary Core CS 30-Day Track (Days 1 to 30)
 *   - Dev / Interview: HTML / CSS / JS or Interview Practice
 *
 * PHASE 3 (Days 61+ : 2026-11-27 onwards):
 *   - DSA: Striver A2Z / CP
 *   - Java: MANDATORY DAILY
 *   - Development: JavaScript / React
 *   - Interview / Core CS Revision
 *
 * FORBIDDEN FROM TODAY PLAN:
 *   ❌ LeetCode, Codeforces, System Design, Aptitude, Reasoning, Verbal Ability, SDE Notes, Projects
 */

/**
 * Days (1-based, counted from the original 28-Sep-2026 start) on which the original fixed plan
 * schedules a development resource in its fourth slot. Days 34, 35, 58 and 64 are unchanged from
 * earlier versions; 37, 67 and 70 add the Tailwind install guide, Python course and Java video.
 * None of them is a multiple of 3, so they never collide with the interview rotation.
 */
/** The original plan only started interview questions on 10 October 2026 (day 13). */
const LEGACY_INTERVIEW_START = "2026-10-10";

const LEGACY_DEV_SCHEDULE: Readonly<Record<number, string>> = {
  34: "dev-tailwind-docs",
  35: "dev-tailwind-video",
  37: "dev-tailwind-install",
  58: "dev-react-video",
  64: "dev-node-video",
  67: "dev-python-course",
  70: "dev-java-video",
};

/** Builds a plan task for a development resource. URLs come from the single source of truth. */
export function devResourceTask(resourceId: string, dayKey: string, minutes: number): TodayTask {
  const resource = getDevResource(resourceId);
  if (!resource) throw new Error(`Unknown development resource: ${resourceId}`);
  return {
    id: `task-${resource.id}`,
    sourceId: resource.id,
    originalItemId: resource.id,
    trackKey: "development",
    category: "Development",
    title: resource.title,
    subtopic: resource.techName,
    minutes,
    directUrl: resource.url,
    ...(resource.isYouTube ? { ytUrl: resource.url } : {}),
    sourceType: "doc",
    carriedForward: false,
    originalDate: dayKey,
  };
}

export function getBaseScheduledTasks(dayKey: string): TodayTask[] {
  const d = dayNumber(dayKey);
  const weekend = isWeekend(dayKey);

  // Time allocations (Weekday total = 300m = 5h; Weekend total = 480m = 8h)
  const dsaMins = weekend ? 150 : 90;
  const javaMins = weekend ? 90 : 60;
  const coreMins = weekend ? 120 : 75;
  const fourthMins = weekend ? 120 : 75;

  // ─── 1. DSA TASK (Striver A2Z / Striver CP) ───────────────────
  let dsaTask: TodayTask;
  // Interleave A2Z and CP: mostly A2Z, CP every 3rd day
  if (d % 3 === 0) {
    const cpIdx = Math.floor((d - 1) / 3) % CP_PROBLEMS.length;
    const cpProb = CP_PROBLEMS[cpIdx] || CP_PROBLEMS[0];
    dsaTask = {
      id: `task-cp-${cpProb.id}`,
      sourceId: cpProb.id,
      originalItemId: cpProb.id,
      trackKey: "striver-cp",
      category: "DSA",
      title: `Striver CP - ${cpProb.problem}`,
      subtopic: cpProb.topic,
      difficulty: cpProb.tag,
      minutes: dsaMins,
      directUrl: cpProb.link,
      sourceType: "doc",
      carriedForward: false,
      originalDate: dayKey,
    };
  } else {
    const a2zIdx = (d - 1) % A2Z_PROBLEMS.length;
    const a2zProb = A2Z_PROBLEMS[a2zIdx] || A2Z_PROBLEMS[0];
    dsaTask = {
      id: `task-a2z-${a2zProb.id}`,
      sourceId: a2zProb.id,
      originalItemId: a2zProb.id,
      trackKey: "striver-a2z",
      category: "DSA",
      title: `Striver A2Z - ${a2zProb.name}`,
      subtopic: a2zProb.section,
      difficulty: a2zProb.difficulty,
      minutes: dsaMins,
      directUrl:
        a2zProb.tufUrl || a2zProb.link || `https://takeuforward.org/practice/dsa/${a2zProb.slug}`,
      tufUrl: a2zProb.tufUrl,
      tufArticle: a2zProb.tufArticle,
      lcUrl: a2zProb.lcUrl,
      ytUrl: a2zProb.ytUrl,
      sourceType: "tuf",
      carriedForward: false,
      originalDate: dayKey,
    };
  }

  // ─── 2. JAVA MANDATORY DAILY TASK ──────────────────────────────
  const javaTopics = SUBJECT_TOPICS.java || [];
  const javaIdx = (d - 1) % javaTopics.length;
  const javaTopic = javaTopics[javaIdx] || "Java Fundamentals";
  const javaTask: TodayTask = {
    id: `task-java-${javaIdx + 1}`,
    sourceId: `java-${javaIdx + 1}`,
    originalItemId: `java-${javaIdx + 1}`,
    trackKey: "java",
    category: "Programming",
    title: `Java - ${javaTopic}`,
    subtopic: "Core Java",
    minutes: javaMins,
    sourceType: "doc",
    carriedForward: false,
    originalDate: dayKey,
  };

  // ─── 3. CORE CS / OOP / DBMS TASK ──────────────────────────────
  let coreTask: TodayTask;
  if (d <= 30) {
    // Phase 1 (Days 1 to 30): OOP 30-Day Track
    const oopTopics = SUBJECT_TOPICS.oop || [];
    const oopIdx = (d - 1) % oopTopics.length;
    const oopTopic = oopTopics[oopIdx] || `Day ${d} OOP Topic`;
    coreTask = {
      id: `task-oop-${oopIdx + 1}`,
      sourceId: `oop-${oopIdx + 1}`,
      originalItemId: `oop-${oopIdx + 1}`,
      trackKey: "oop",
      category: "Core CS",
      title: `OOP (Day ${d}/30) - ${oopTopic}`,
      subtopic: "Object Oriented Programming",
      minutes: coreMins,
      sourceType: "doc",
      carriedForward: false,
      originalDate: dayKey,
    };
  } else if (d <= 60) {
    // Phase 2 (Days 31 to 60: 28 Oct to 26 Nov): DBMS 30-Day Track
    const dbmsTopics = SUBJECT_TOPICS.dbms || [];
    const dbmsDay = d - 30;
    const dbmsIdx = (dbmsDay - 1) % dbmsTopics.length;
    const dbmsTopic = dbmsTopics[dbmsIdx] || `Day ${dbmsDay} DBMS Topic`;
    coreTask = {
      id: `task-dbms-${dbmsIdx + 1}`,
      sourceId: `dbms-${dbmsIdx + 1}`,
      originalItemId: `dbms-${dbmsIdx + 1}`,
      trackKey: "dbms",
      category: "Core CS",
      title: `DBMS (Day ${dbmsDay}/30) - ${dbmsTopic}`,
      subtopic: "Database Management Systems",
      minutes: coreMins,
      sourceType: "doc",
      carriedForward: false,
      originalDate: dayKey,
    };
  } else {
    // Phase 3 (Days 61+): OS / CN / Revision
    const osTopics = SUBJECT_TOPICS.os || [];
    const cnTopics = SUBJECT_TOPICS.cn || [];
    const isOs = d % 2 === 1;
    const trackKey = isOs ? "os" : "cn";
    const trackLabel = isOs ? "OS" : "CN";
    const list = isOs ? osTopics : cnTopics;
    const topicIdx = Math.floor((d - 61) / 2) % list.length;
    const topicName = list[topicIdx] || `${trackLabel} Topic`;

    coreTask = {
      id: `task-cs-${trackKey}-${topicIdx + 1}`,
      sourceId: `${trackKey}-${topicIdx + 1}`,
      originalItemId: `${trackKey}-${topicIdx + 1}`,
      trackKey,
      category: "Core CS",
      title: `${trackLabel} - ${topicName}`,
      subtopic: trackLabel,
      minutes: coreMins,
      sourceType: "doc",
      carriedForward: false,
      originalDate: dayKey,
    };
  }

  // ─── 4. FOURTH TASK: SQL / DEV / INTERVIEW ─────────────────────
  // Interview eligibility: strictly from 10 October 2026 (dayKey >= '2026-10-10')
  const isInterviewEligible = dayKey >= LEGACY_INTERVIEW_START;
  let fourthTask: TodayTask;

  if (d <= 30) {
    // Phase 1 (First 30 Days): SQL BigBinary 30-Day Completion Target (65 Chapters)
    // Distribute ~2 chapters/day or paired lessons
    const sqlIdx = ((d - 1) * 2) % BB_SQL.length;
    const sqlCh = BB_SQL[sqlIdx] || BB_SQL[0];

    // Every 4th day from Oct 10, schedule an Interview question instead of SQL/Dev
    if (isInterviewEligible && d % 4 === 0) {
      const ivQuestions = INTERVIEW_QUESTIONS["technical-core"] || [
        "Explain OOP principles in depth",
        "Explain Java Memory Model and Garbage Collection",
        "Explain SQL Joins and Normalization",
      ];
      const ivIdx = (d - 1) % ivQuestions.length;
      const ivName = ivQuestions[ivIdx] || "Technical Interview Practice";
      fourthTask = {
        id: `task-interview-${ivIdx + 1}`,
        sourceId: `iv-technical-core-${ivIdx + 1}`,
        originalItemId: `iv-technical-core-${ivIdx + 1}`,
        trackKey: "interview",
        category: "Interview",
        title: `Interview Prep - ${ivName}`,
        subtopic: "Core CS Interview",
        minutes: fourthMins,
        sourceType: "doc",
        carriedForward: false,
        originalDate: dayKey,
      };
    } else {
      fourthTask = {
        id: `task-sql-${sqlCh.id}`,
        sourceId: sqlCh.id,
        originalItemId: sqlCh.id,
        trackKey: "sql",
        category: "Development",
        title: `SQL - Ch ${sqlCh.number}: ${sqlCh.title}`,
        subtopic: "BigBinary SQL (30-Day Target)",
        minutes: fourthMins,
        directUrl: sqlCh.link,
        sourceType: "bigbinary",
        carriedForward: false,
        originalDate: dayKey,
      };
    }
  } else if (d <= 60) {
    // Phase 2 (Days 31 to 60): HTML / CSS / JS Development or Interview
    if (isInterviewEligible && d % 3 === 0) {
      const ivQuestions = INTERVIEW_QUESTIONS["dbms"] || [
        "Explain ACID properties and transaction isolation levels",
        "What is database indexing and how do B-Trees work?",
        "Explain 1NF, 2NF, 3NF and BCNF with examples",
      ];
      const ivIdx = (d - 31) % ivQuestions.length;
      const ivName = ivQuestions[ivIdx] || "DBMS Interview Practice";
      fourthTask = {
        id: `task-interview-dbms-${ivIdx + 1}`,
        sourceId: `iv-dbms-${ivIdx + 1}`,
        originalItemId: `iv-dbms-${ivIdx + 1}`,
        trackKey: "interview",
        category: "Interview",
        title: `Interview - ${ivName}`,
        subtopic: "DBMS & Technical",
        minutes: fourthMins,
        sourceType: "doc",
        carriedForward: false,
        originalDate: dayKey,
      };
    } else if (LEGACY_DEV_SCHEDULE[d]) {
      // Development resources scheduled on fixed days (ids -> src/data/development.ts)
      fourthTask = devResourceTask(LEGACY_DEV_SCHEDULE[d]!, dayKey, fourthMins);
    } else {
      // JavaScript progression
      const jsIdx = (d - 31) % BB_JS.length;
      const jsCh = BB_JS[jsIdx] || BB_JS[0];
      fourthTask = {
        id: `task-js-${jsCh.id}`,
        sourceId: jsCh.id,
        originalItemId: jsCh.id,
        trackKey: "javascript",
        category: "Development",
        title: `JavaScript - Ch ${jsCh.number}: ${jsCh.title}`,
        subtopic: "BigBinary JavaScript",
        minutes: fourthMins,
        directUrl: jsCh.link,
        sourceType: "bigbinary",
        carriedForward: false,
        originalDate: dayKey,
      };
    }
  } else if (LEGACY_DEV_SCHEDULE[d]) {
    // Development resources scheduled on fixed days (ids -> src/data/development.ts)
    fourthTask = devResourceTask(LEGACY_DEV_SCHEDULE[d]!, dayKey, fourthMins);
  } else {
    // Phase 3 (Days 61+): HTML / CSS / JS / React or Interview
    const jsIdx = (d - 1) % BB_JS.length;
    const jsCh = BB_JS[jsIdx] || BB_JS[0];
    fourthTask = {
      id: `task-js-${jsCh.id}`,
      sourceId: jsCh.id,
      originalItemId: jsCh.id,
      trackKey: "javascript",
      category: "Development",
      title: `JavaScript - Ch ${jsCh.number}: ${jsCh.title}`,
      subtopic: "BigBinary JavaScript",
      minutes: fourthMins,
      directUrl: jsCh.link,
      sourceType: "bigbinary",
      carriedForward: false,
      originalDate: dayKey,
    };
  }

  // Exactly 4 tasks per day (Target 3-4, Maximum 4)
  return [dsaTask, javaTask, coreTask, fourthTask];
}

/**
 * Master Today Plan with Two-State Carry Forward Lifecycle:
 *
 * STATE A: CURRENT DAY
 * - Fixed list of maximum 4 tasks.
 * - Completed tasks (status: Solved / Completed / Strong) STAY visible with a checkmark ✓.
 * - NEVER replace completed tasks on the same day.
 * - NEVER remove completed tasks.
 * - NEVER increase or decrease task count on the current day.
 *
 * STATE B: NEXT DAY ROLLOVER
 * - Completed tasks from yesterday move into historical logs.
 * - Incomplete tasks carry forward to today (marked [Carried Forward]).
 * - Fill remaining slots with new tasks for today up to maximum 4 (target 3-4).
 * - Java daily requirement is always preserved.
 */
function getLegacyTodayPlan(dayKey: string, state: AppState): TodayTask[] {
  // Base case: first day of the plan window
  if (dayKey <= START_DATE) {
    return getBaseScheduledTasks(dayKey).slice(0, 4);
  }

  // Check previous date's plan for incomplete tasks
  const prevDate = addDays(dayKey, -1);
  const prevPlan = getLegacyTodayPlan(prevDate, state);

  const carriedTasks: TodayTask[] = [];
  for (const t of prevPlan) {
    const rec = state.items[t.trackKey]?.[t.originalItemId];
    const isCompleted = isDoneStatus(rec?.status);
    if (!isCompleted) {
      carriedTasks.push({
        ...t,
        carriedForward: true,
        originalDate: t.originalDate || prevDate,
      });
    }
  }

  // If 4 incomplete tasks carried forward, they fill all 4 available slots
  if (carriedTasks.length >= 4) {
    return carriedTasks.slice(0, 4);
  }

  // Otherwise, fill remaining slots with new scheduled tasks for dayKey
  const baseScheduled = getBaseScheduledTasks(dayKey);
  const availableSlots = 4 - carriedTasks.length;
  const carriedKeys = new Set(carriedTasks.map((t) => `${t.trackKey}-${t.originalItemId}`));
  const newTasks: TodayTask[] = [];

  for (const t of baseScheduled) {
    const key = `${t.trackKey}-${t.originalItemId}`;
    if (!carriedKeys.has(key)) {
      newTasks.push({
        ...t,
        carriedForward: false,
        originalDate: dayKey,
      });
      if (newTasks.length >= availableSlots) break;
    }
  }

  return [...carriedTasks, ...newTasks].slice(0, 4);
}

/** Which engine drives the Today list for this saved state. */
export function planMode(state: AppState): "roadmap" | "roadmap-missing" | "legacy" {
  if (state.plan?.schedule) return "roadmap";
  if (state.plan && state.plan.planVersion >= 2) return "roadmap-missing";
  return "legacy";
}

/**
 * The state with items finished on `dayKey` still open. Choosing the day's list from it keeps the
 * list fixed all day: a finished task stays visible instead of being replaced from the backlog.
 */
function asOfDayStart(state: AppState, dayKey: string): AppState {
  const items: AppState["items"] = {};
  for (const [track, records] of Object.entries(state.items)) {
    const kept = Object.entries(records).filter(
      ([, rec]) => !(isDoneStatus(rec.status) && rec.completed === dayKey),
    );
    items[track] = Object.fromEntries(kept);
  }
  return { ...state, items };
}

export type TodayPlan = { tasks: TodayTask[]; overdueTotal: number; mode: ReturnType<typeof planMode> };

/**
 * The Today list for a date.
 *  - 180-day roadmap users: the day's scheduled tasks plus unfinished earlier tasks.
 *  - Everyone else (the original fixed plan): the original 4-slot plan with carry-forward.
 */
export function getTodayPlan(dayKey: string, current: AppState): TodayPlan {
  const state = asOfDayStart(current, dayKey);
  const mode = planMode(state);
  if (mode === "roadmap") {
    const { tasks, overdueTotal } = roadmapTodayPlan(
      state.plan!.schedule!,
      dayKey,
      (trackKey, itemId) => state.items[trackKey]?.[itemId]?.status,
    );
    return { tasks, overdueTotal, mode };
  }
  if (mode === "roadmap-missing") return { tasks: [], overdueTotal: 0, mode };
  return { tasks: getLegacyTodayPlan(dayKey, state), overdueTotal: 0, mode };
}

export function getTodayPlanForDate(dayKey: string, state: AppState): TodayTask[] {
  return getTodayPlan(dayKey, state).tasks;
}

/** Target study hours for a day: from the user's own hours profile on the roadmap. */
export function getDailyTargetHours(dayKey: string, state?: AppState): number {
  const hours = state?.plan?.schedule?.hours;
  if (hours) return (isWeekend(dayKey) ? hours.weekendMinutes : hours.weekdayMinutes) / 60;
  return isWeekend(dayKey) ? 8.0 : 5.0;
}

/** Items explicitly flagged for revision across every track. */
export function revisionQueue(state: AppState): { track: Track; item: TrackItem }[] {
  const out: { track: Track; item: TrackItem }[] = [];
  for (const track of TRACKS) {
    const records = state.items[track.key] ?? {};
    for (const item of track.items) {
      if (needsRevision(records[item.id]?.status)) out.push({ track, item });
    }
  }
  return out;
}

export type HourSlot = { key: string; label: string; weekday: number; weekend: number };

export const DEFAULT_SLOTS: HourSlot[] = [
  { key: "dsa", label: "DSA (Striver A2Z / CP)", weekday: 90, weekend: 150 },
  { key: "java", label: "Java (Daily Mandatory)", weekday: 60, weekend: 90 },
  { key: "core_cs", label: "Core CS (OOP / OS / CN / DBMS)", weekday: 75, weekend: 120 },
  { key: "dev_sql", label: "Development / SQL / Interview", weekday: 75, weekend: 120 },
];

export function slotMinutes(slot: HourSlot, dayKey: string): number {
  return isWeekend(dayKey) ? slot.weekend : slot.weekday;
}

export function dayTargetMinutes(slots: HourSlot[], dayKey: string): number {
  return slots.reduce((sum, s) => sum + slotMinutes(s, dayKey), 0);
}

export function fmtHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export const DAILY_TRACK_KEYS = [
  "striver-a2z",
  "html",
  "css",
  "javascript",
  "react",
  "sql",
  "python",
  "java",
  "dbms",
  "os",
  "cn",
  "oop",
] as const;

export const APTITUDE_ROTATION = ["quant", "logical", "verbal"] as const;

export function aptitudeTrackFor(dayKey: string): "quant" | "logical" | "verbal" {
  return APTITUDE_ROTATION[(dayNumber(dayKey) - 1) % 3]!;
}

export function baseSlice(track: Track, dayKey: string): TrackItem[] {
  const d = dayNumber(dayKey);
  const idx = (d - 1) % Math.max(1, track.items.length);
  return track.items[idx] ? [track.items[idx]] : [];
}

/** Planned minutes across the given days (callers pass a plan week from `weekDays`). */
export function weekTargetMinutes(slots: HourSlot[], days: readonly string[]): number {
  return days.reduce((sum, day) => sum + dayTargetMinutes(slots, day), 0);
}

export type PlanEntry = { track: Track; items: TrackItem[]; adjusted: boolean };

export function planForDay(dayKey: string, state?: AppState): PlanEntry[] {
  const entries: PlanEntry[] = [];
  for (const key of DAILY_TRACK_KEYS) {
    const track = TRACKS.find((t) => t.key === key);
    if (!track) continue;
    const items = baseSlice(track, dayKey);
    if (items.length > 0) {
      entries.push({ track, items, adjusted: false });
    }
  }
  return entries;
}
