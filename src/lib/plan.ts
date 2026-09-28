import { ALL_DAYS, TOTAL_DAYS, dayNumber, isWeekend, todayKey } from "./date";
import { TRACKS, type Track, type TrackItem, isDoneStatus, needsRevision } from "./tracks";
import { A2Z_PROBLEMS } from "@/data/striverA2z";
import { BB_HTML, BB_CSS, BB_JS, BB_REACT, BB_SQL } from "@/data/bigbinary";
import { QUANT_TOPICS, LOGICAL_TOPICS, VERBAL_TOPICS, TUF_LINKS } from "@/data/aptitude";
import { SUBJECT_TOPICS, INTERVIEW_QUESTIONS } from "@/data/subjects";
import type { AppState } from "./store";

export type TodayTask = {
  id: string;
  originalItemId: string;
  trackKey: string;
  category: "DSA" | "Development" | "Core CS" | "Aptitude" | "Project" | "Interview";
  title: string;
  subtopic?: string;
  difficulty?: string;
  minutes: number;
  directUrl?: string;
  tufUrl?: string | null;
  tufArticle?: string | null;
  lcUrl?: string | null;
  ytUrl?: string | null;
  sourceType: "tuf" | "bigbinary" | "leetcode" | "doc";
};

/** Strict 3-day rotation: Day 1 Quant, Day 2 Logical, Day 3 Verbal, repeat. */
export const APTITUDE_ROTATION = ["quant", "logical", "verbal"] as const;

export function aptitudeTrackFor(dayKey: string): "quant" | "logical" | "verbal" {
  return APTITUDE_ROTATION[(dayNumber(dayKey) - 1) % 3]!;
}

/**
 * Generates the EXACT, FIXED 5-task plan for a specific date.
 * - Max 5 tasks per day.
 * - LeetCode, Codeforces, SDE Notes, System Design are FORBIDDEN from Today Plan.
 * - Interview ONLY allowed starting from 28 November 2026 (2026-11-28).
 * - Completing a task never replaces or adds extra tasks.
 */
export function getFixedTodayTasks(dayKey: string): TodayTask[] {
  const d = dayNumber(dayKey);
  const weekend = isWeekend(dayKey);

  // 1. Task 1: DSA (Striver A2Z)
  const dsaIndex = (d - 1) % A2Z_PROBLEMS.length;
  const dsaProb = A2Z_PROBLEMS[dsaIndex] || A2Z_PROBLEMS[0];
  const dsaTask: TodayTask = {
    id: `today-${dayKey}-dsa`,
    originalItemId: dsaProb.id,
    trackKey: "striver-a2z",
    category: "DSA",
    title: `DSA — ${dsaProb.name}`,
    subtopic: dsaProb.section,
    difficulty: dsaProb.difficulty,
    minutes: weekend ? 120 : 90,
    directUrl: dsaProb.tufUrl || dsaProb.link || `https://takeuforward.org/practice/dsa/${dsaProb.slug}`,
    tufUrl: dsaProb.tufUrl,
    tufArticle: dsaProb.tufArticle,
    lcUrl: dsaProb.lcUrl,
    ytUrl: dsaProb.ytUrl,
    sourceType: "tuf",
  };

  // 2. Task 2: Development (BigBinary Academy in sequential progression: HTML -> CSS -> JS -> React -> SQL)
  let devCourse = "HTML";
  let devTrackKey = "html";
  let devCh = BB_HTML[0];

  if (d <= 15) {
    devCourse = "HTML";
    devTrackKey = "html";
    devCh = BB_HTML[(d - 1) % BB_HTML.length] || BB_HTML[0];
  } else if (d <= 67) {
    devCourse = "CSS";
    devTrackKey = "css";
    devCh = BB_CSS[(d - 16) % BB_CSS.length] || BB_CSS[0];
  } else if (d <= 143) {
    devCourse = "JavaScript";
    devTrackKey = "javascript";
    devCh = BB_JS[(d - 68) % BB_JS.length] || BB_JS[0];
  } else if (d <= 165) {
    devCourse = "React";
    devTrackKey = "react";
    devCh = BB_REACT[(d - 144) % BB_REACT.length] || BB_REACT[0];
  } else {
    devCourse = "SQL";
    devTrackKey = "sql";
    devCh = BB_SQL[(d - 166) % BB_SQL.length] || BB_SQL[0];
  }

  const devTask: TodayTask = {
    id: `today-${dayKey}-dev`,
    originalItemId: devCh.id,
    trackKey: devTrackKey,
    category: "Development",
    title: `${devCourse} — Ch ${devCh.number}: ${devCh.title}`,
    subtopic: `Learn ${devCourse}`,
    minutes: weekend ? 120 : 90,
    directUrl: devCh.link,
    sourceType: "bigbinary",
  };

  // 3. Task 3: Core CS (Java / DBMS / OS / CN / OOP rotating)
  const coreTracks = [
    { key: "java", label: "Java", list: SUBJECT_TOPICS.java },
    { key: "dbms", label: "DBMS", list: SUBJECT_TOPICS.dbms },
    { key: "os", label: "OS", list: SUBJECT_TOPICS.os },
    { key: "cn", label: "CN", list: SUBJECT_TOPICS.cn },
    { key: "oop", label: "OOP", list: SUBJECT_TOPICS.oop },
  ];
  const csIndex = (d - 1) % coreTracks.length;
  const selectedCs = coreTracks[csIndex]!;
  const csTopicIdx = Math.floor((d - 1) / 5) % selectedCs.list.length;
  const csTopicName = selectedCs.list[csTopicIdx] || selectedCs.list[0];

  const csTask: TodayTask = {
    id: `today-${dayKey}-core-cs`,
    originalItemId: `${selectedCs.key}-${csTopicIdx + 1}`,
    trackKey: selectedCs.key,
    category: "Core CS",
    title: `${selectedCs.label} — ${csTopicName}`,
    subtopic: selectedCs.label,
    minutes: weekend ? 90 : 60,
    sourceType: "doc",
  };

  // 4. Task 4: Aptitude (Strict 3-Day Rotation: Quant -> Logical -> Verbal)
  const aptKey = aptitudeTrackFor(dayKey);
  const aptOccurrence = Math.floor((d - 1) / 3);
  let aptLabel = "Quantitative";
  let aptTopic = QUANT_TOPICS[0];
  let aptUrl = TUF_LINKS.quant;

  if (aptKey === "quant") {
    aptLabel = "Quantitative";
    aptTopic = QUANT_TOPICS[aptOccurrence % QUANT_TOPICS.length];
    aptUrl = TUF_LINKS.quant;
  } else if (aptKey === "logical") {
    aptLabel = "Logical Reasoning";
    aptTopic = LOGICAL_TOPICS[aptOccurrence % LOGICAL_TOPICS.length];
    aptUrl = TUF_LINKS.logical;
  } else {
    aptLabel = "Verbal Ability";
    aptTopic = VERBAL_TOPICS[aptOccurrence % VERBAL_TOPICS.length];
    aptUrl = TUF_LINKS.verbal;
  }

  const aptTask: TodayTask = {
    id: `today-${dayKey}-aptitude`,
    originalItemId: `${aptKey}-${(aptOccurrence % 10) + 1}`,
    trackKey: aptKey,
    category: "Aptitude",
    title: `${aptLabel} — ${aptTopic}`,
    subtopic: aptLabel,
    minutes: weekend ? 60 : 45,
    directUrl: aptUrl,
    sourceType: "tuf",
  };

  // 5. Task 5: Project or Interview (Interview ONLY from 28 November 2026 onward)
  const isAfterInterviewDate = dayKey >= "2026-11-28";
  let fifthTask: TodayTask;

  if (isAfterInterviewDate && d % 2 === 0) {
    // Scheduled Interview Task
    const ivQuestions = INTERVIEW_QUESTIONS["technical-core"] || [
      "Tell me about yourself",
      "Explain your project architecture",
      "Explain OOP principles in depth",
    ];
    const ivIdx = (d - 1) % ivQuestions.length;
    const ivName = ivQuestions[ivIdx] || "Technical Interview Practice";

    fifthTask = {
      id: `today-${dayKey}-interview`,
      originalItemId: `iv-technical-core-${ivIdx + 1}`,
      trackKey: "interview",
      category: "Interview",
      title: `Interview Prep — ${ivName}`,
      subtopic: "Technical Interview",
      minutes: weekend ? 90 : 45,
      sourceType: "doc",
    };
  } else {
    // Project Development Task
    fifthTask = {
      id: `today-${dayKey}-project`,
      originalItemId: `proj-${((d - 1) % 6) + 1}`,
      trackKey: "projects",
      category: "Project",
      title: `Project — Development & Milestone Build`,
      subtopic: "Portfolio Projects",
      minutes: weekend ? 90 : 45,
      sourceType: "doc",
    };
  }

  // Exactly 5 tasks
  return [dsaTask, devTask, csTask, aptTask, fifthTask];
}

/** Total target hours for the day: 5.0h on weekdays, 8.0h on weekends */
export function getDailyTargetHours(dayKey: string): number {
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
  { key: "dsa", label: "DSA (Striver A2Z)", weekday: 90, weekend: 120 },
  { key: "dev", label: "Development (BigBinary)", weekday: 90, weekend: 120 },
  { key: "cs", label: "Core CS Fundamentals", weekday: 60, weekend: 90 },
  { key: "aptitude", label: "Aptitude (3-Day Rotation)", weekday: 45, weekend: 60 },
  { key: "project", label: "Project / Interview", weekday: 45, weekend: 90 },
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
