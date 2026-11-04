/**
 * 180-day roadmap for new users.
 *
 * Everything here is a pure function of (start date, hours profile, bundled curriculum data):
 * no clock reads, no randomness, no storage access. That makes the schedule reproducible,
 * testable, and safe to persist - the app stores the *result* and never regenerates it on
 * login, refresh or navigation, only when the user explicitly asks.
 *
 * Shape of a day
 *   learn days   (Mon-Fri)   core subject topics + DSA + build/practice + interview questions
 *   practice day (Saturday)  weekly revision + DSA practice + interview/mock block
 *   review day   (Sunday)    weekly review + weak-spot review + catch-up buffer
 *
 * Topic order is driven by the dependency data in src/data/library (a topic is only scheduled
 * after the topics it requires). Dependencies shape the *schedule*; they never lock anything
 * in the UI - a learner can still open and complete any topic at any time.
 */

import { A2Z_PROBLEMS } from "@/data/striverA2z";
import { CP_PROBLEMS } from "@/data/striverCp";
import { BB_PYTHON, BB_SQL } from "@/data/bigbinary";
import { INTERVIEW_QUESTIONS } from "@/data/subjects";
import { getDevResource } from "@/data/development";
import {
  LIBRARY_TOPICS,
  checklistGroups,
  getLibraryTopic,
  getPrimaryResource,
  subjectInfo,
  type LibrarySubject,
  type LibraryTopic,
} from "@/data/library";
import { addDays, diffDays, parseKey, PLAN_LENGTH_DAYS } from "./date";
import type { HoursProfile, RoadmapSchedule, RoadmapTaskRef, TaskCategory } from "./plan-types";
import type { TodayTask } from "./plan";
import { isDoneStatus, type ItemStatus } from "./tracks";

export const ROADMAP_VERSION = "2026.10.1";
/** `PlanConfig.planVersion` of the 180-day roadmap (1 is the original fixed plan). */
export const ROADMAP_PLAN_VERSION = 2;

// ─── Hours ────────────────────────────────────────────────────────────────────

/** Default study time: 4 h on weekdays, 5 h on weekends (inside the 3-5 h/day target). */
export const DEFAULT_HOURS: HoursProfile = { weekdayMinutes: 240, weekendMinutes: 300 };
export const HOURS_LIMITS = { minMinutes: 90, maxMinutes: 720, step: 15 } as const;

/** Selectable daily study times, in minutes (30-minute steps). */
export const HOUR_CHOICES: readonly number[] = (() => {
  const out: number[] = [];
  for (let m = HOURS_LIMITS.minMinutes; m <= HOURS_LIMITS.maxMinutes; m += 30) out.push(m);
  return out;
})();

export function hoursLabel(minutes: number): string {
  const h = minutes / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
}

function clampMinutes(value: unknown, fallback: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  const stepped = Math.round(n / HOURS_LIMITS.step) * HOURS_LIMITS.step;
  return Math.min(HOURS_LIMITS.maxMinutes, Math.max(HOURS_LIMITS.minMinutes, stepped));
}

export function normalizeHours(input?: Partial<HoursProfile> | null): HoursProfile {
  return {
    weekdayMinutes: clampMinutes(input?.weekdayMinutes, DEFAULT_HOURS.weekdayMinutes),
    weekendMinutes: clampMinutes(input?.weekendMinutes, DEFAULT_HOURS.weekendMinutes),
  };
}

// ─── Phases ───────────────────────────────────────────────────────────────────

export type RoadmapPhase = {
  n: 1 | 2 | 3 | 4 | 5 | 6;
  from: number;
  to: number;
  name: string;
  focus: string[];
};

export const ROADMAP_PHASES: readonly RoadmapPhase[] = [
  {
    n: 1,
    from: 1,
    to: 30,
    name: "Foundations",
    focus: [
      "Java fundamentals & OOP",
      "SQL basics",
      "OS & networking foundations",
      "Python basics",
      "DSA foundations",
    ],
  },
  {
    n: 2,
    from: 31,
    to: 60,
    name: "Core build-out",
    focus: [
      "Core Java, collections & exceptions",
      "SQL joins & subqueries",
      "DBMS fundamentals",
      "CPU scheduling",
      "Networking fundamentals",
    ],
  },
  {
    n: 3,
    from: 61,
    to: 90,
    name: "Depth",
    focus: [
      "Java problem solving",
      "Advanced SQL",
      "Normalization & transactions",
      "Synchronization",
      "Memory management",
      "Subnetting & routing",
    ],
  },
  {
    n: 4,
    from: 91,
    to: 120,
    name: "Systems & practice",
    focus: [
      "DSA practice",
      "Java concurrency & JVM",
      "Query optimization",
      "OS revision",
      "Transport & application networking",
    ],
  },
  {
    n: 5,
    from: 121,
    to: 150,
    name: "Interview mode",
    focus: ["Mixed DSA", "Subject revision", "Coding interviews", "Projects", "Mock tests"],
  },
  {
    n: 6,
    from: 151,
    to: 180,
    name: "Final stretch",
    focus: [
      "Full revision",
      "Weak-topic recovery",
      "Timed assessments",
      "Project polish",
      "Interview preparation",
    ],
  },
];

export function phaseForDay(day: number): RoadmapPhase {
  const clamped = Math.min(Math.max(Math.trunc(day) || 1, 1), PLAN_LENGTH_DAYS);
  return ROADMAP_PHASES.find((p) => clamped >= p.from && clamped <= p.to) ?? ROADMAP_PHASES[5]!;
}

const phaseStartDay = (n: number): number => ROADMAP_PHASES.find((p) => p.n === n)?.from ?? 1;

/** Share of a learn day given to each lane; DSA receives whatever is left (>= 30%). */
const SHARES: Record<number, { core: number; build: number; iv: number }> = {
  1: { core: 0.4, build: 0.3, iv: 0 },
  2: { core: 0.4, build: 0.2, iv: 0.1 },
  3: { core: 0.4, build: 0.15, iv: 0.15 },
  4: { core: 0.35, build: 0.15, iv: 0.2 },
  5: { core: 0.25, build: 0.2, iv: 0.25 },
  6: { core: 0.25, build: 0.15, iv: 0.3 },
};

// ─── Catalogue ────────────────────────────────────────────────────────────────

type Lane = "core" | "build" | "iv";

type CatalogItem = {
  key: string;
  title: string;
  category: TaskCategory;
  minutes: number;
  sub?: string | undefined;
  /** First roadmap day on which the item may be scheduled. */
  minDay: number;
  /** Item keys that must be scheduled on an earlier day. */
  requires: string[];
  /** Phase used for pacing (core lane only). */
  phase: number;
  /** Scheduling priority: lower ranks are picked first when several streams are eligible. */
  rank: number;
  /** Stream label used to interleave subjects / areas fairly. */
  stream: string;
};

const SUBJECT_CATEGORY: Record<LibrarySubject, TaskCategory> = {
  java: "Programming",
  os: "Core CS",
  dbms: "Database",
  cn: "Core CS",
  cs: "Core CS",
};

const libraryKey = (topicId: string) => `library:${topicId}`;

function coreTopicItem(topic: LibraryTopic): CatalogItem {
  const info = subjectInfo(topic.subject);
  return {
    key: libraryKey(topic.id),
    title: `${info.label} - ${topic.subtopic}`,
    category: SUBJECT_CATEGORY[topic.subject],
    minutes: topic.minutes,
    sub: topic.topic,
    minDay: phaseStartDay(topic.phase),
    requires: topic.requires.map(libraryKey),
    phase: topic.phase,
    rank: topic.phase,
    stream: topic.subject,
  };
}

/** Revision blocks: each covers ~3 checklist headings of one subject. Two full cycles. */
function revisionItems(): CatalogItem[] {
  const out: CatalogItem[] = [];
  const subjects: LibrarySubject[] = ["java", "dbms", "os", "cn", "cs"];
  const cycles = [
    // Rank 5.5: after the phase-5 topics themselves, before anything in phase 6.
    { n: 1, minDay: phaseStartDay(5), phase: 5, rank: 5.5, label: "Subject revision" },
    { n: 2, minDay: phaseStartDay(6), phase: 6, rank: 6, label: "Full revision" },
  ];
  for (const cycle of cycles) {
    const perSubject: CatalogItem[][] = subjects.map((subject) => {
      const groups = checklistGroups(subject);
      const items: CatalogItem[] = [];
      for (let i = 0; i < groups.length; i += 3) {
        const chunk = groups.slice(i, i + 3);
        const id = `rev${cycle.n}-${subject}-${items.length + 1}`;
        items.push({
          key: `roadmap:${id}`,
          title: `${cycle.label} - ${subjectInfo(subject).label}`,
          category: "Revision",
          minutes: 60,
          sub: chunk.join(" · "),
          minDay: cycle.minDay,
          requires: [],
          phase: cycle.phase,
          rank: cycle.rank,
          stream: `rev${cycle.n}-${subject}`,
        });
      }
      return items;
    });
    // Interleave the subjects so every revision week touches all of them.
    const longest = Math.max(...perSubject.map((l) => l.length));
    for (let i = 0; i < longest; i++) {
      for (const list of perSubject) if (list[i]) out.push(list[i]!);
    }
  }
  // Weak-topic recovery rounds (the live list is whatever is marked "Revision Needed").
  for (let i = 1; i <= 8; i++) {
    out.push({
      key: `roadmap:weak-${i}`,
      title: `Weak-topic recovery - round ${i}`,
      category: "Revision",
      minutes: 45,
      sub: 'Work through every topic marked "Revision Needed" or not yet completed',
      minDay: phaseStartDay(6),
      requires: [],
      phase: 6,
      rank: 6,
      stream: "weak",
    });
  }
  return out;
}

function buildCatalog(): { core: CatalogItem[]; build: CatalogItem[]; iv: CatalogItem[] } {
  const topics = [...LIBRARY_TOPICS].sort((a, b) => a.phase - b.phase || a.order - b.order);
  const core = [...topics.map(coreTopicItem), ...revisionItems()];

  // Build / practice lane - ordered; the first eligible item is taken.
  const build: CatalogItem[] = [];
  const push = (item: {
    key: string;
    title: string;
    category: TaskCategory;
    minutes: number;
    sub?: string;
    minDay: number;
    stream?: string;
  }) =>
    build.push({
      key: item.key,
      title: item.title,
      category: item.category,
      minutes: item.minutes,
      sub: item.sub,
      minDay: item.minDay,
      requires: [],
      phase: 0,
      rank: 0,
      stream: item.stream ?? "build",
    });

  const dev = (id: string, minutes: number, minDay: number, category: TaskCategory = "Development") => {
    const r = getDevResource(id);
    if (!r) throw new Error(`Unknown development resource: ${id}`);
    push({ key: `development:${r.id}`, title: r.title, category, minutes, sub: r.techName, minDay });
  };

  dev("dev-java-video", 60, 2, "Programming");
  dev("dev-python-course", 30, 3);
  const sqlBasics = BB_SQL.slice(0, 25);
  const py = BB_PYTHON.slice();
  for (let i = 0; i < Math.max(py.length, sqlBasics.length); i++) {
    const p = py[i];
    if (p)
      push({
        key: `python:${p.id}`,
        title: `Python - Ch ${p.number}: ${p.title}`,
        category: "Development",
        minutes: 25,
        sub: "BigBinary Python",
        minDay: 4,
      });
    const s = sqlBasics[i];
    if (s)
      push({
        key: `sql:${s.id}`,
        title: `SQL - Ch ${s.number}: ${s.title}`,
        category: "Database",
        minutes: 20,
        sub: "BigBinary SQL",
        minDay: 1,
      });
  }
  for (const s of BB_SQL.slice(25, 50)) {
    push({
      key: `sql:${s.id}`,
      title: `SQL - Ch ${s.number}: ${s.title}`,
      category: "Database",
      minutes: 20,
      sub: "BigBinary SQL",
      minDay: phaseStartDay(2),
    });
  }
  dev("dev-tailwind-install", 30, phaseStartDay(3));
  dev("dev-tailwind-docs", 45, phaseStartDay(3));
  for (const s of BB_SQL.slice(50)) {
    push({
      key: `sql:${s.id}`,
      title: `SQL - Ch ${s.number}: ${s.title}`,
      category: "Database",
      minutes: 20,
      sub: "BigBinary SQL",
      minDay: phaseStartDay(3),
    });
  }
  dev("dev-tailwind-video", 45, phaseStartDay(3) + 5);
  dev("dev-react-video", 60, phaseStartDay(4));
  dev("dev-node-video", 60, phaseStartDay(4) + 5);

  const sprints = [
    "choose the project, define scope and set up the repository",
    "build the core feature end to end",
    "data layer and API",
    "UI, empty states and error handling",
    "tests and continuous integration",
    "deploy and record a demo",
  ];
  sprints.forEach((what, i) =>
    push({
      key: `roadmap:proj-${i + 1}`,
      title: `Project sprint ${i + 1} - ${what}`,
      category: "Project",
      minutes: 60,
      minDay: phaseStartDay(5) + i * 4,
      stream: "project",
    }),
  );
  [
    "README, screenshots and architecture notes",
    "write resume bullets for each project",
    "practise explaining the architecture aloud",
    "final bug bash and clean-up",
  ].forEach((what, i) =>
    push({
      key: `roadmap:polish-${i + 1}`,
      title: `Project polish ${i + 1} - ${what}`,
      category: "Project",
      minutes: 45,
      minDay: phaseStartDay(6) + i * 4,
      stream: "project",
    }),
  );

  // Interview lane: one 20-minute question per slot, areas unlocked by phase.
  const areaStart: Record<string, number> = {
    oop: 2,
    java: 2,
    sql: 3,
    dbms: 3,
    os: 3,
    cn: 3,
    dsa: 4,
    javascript: 5,
    react: 5,
    "system-design": 5,
    projects: 5,
  };
  const iv: CatalogItem[] = [];
  for (const [area, questions] of Object.entries(INTERVIEW_QUESTIONS)) {
    const label = area.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
    questions.forEach((question, i) =>
      iv.push({
        key: `interview:iv-${area}-${i + 1}`,
        title: `Interview - ${question}`,
        category: "Interview",
        minutes: 20,
        sub: label,
        minDay: phaseStartDay(areaStart[area] ?? 5),
        requires: [],
        phase: 0,
        rank: 0,
        stream: area,
      }),
    );
  }
  return { core, build, iv };
}

let catalogCache: ReturnType<typeof buildCatalog> | undefined;
const catalog = () => (catalogCache ??= buildCatalog());

// ─── Day types ────────────────────────────────────────────────────────────────

export type DayType = "learn" | "practice" | "review";

/**
 * Saturdays are practice days and Sundays review days - but only once a week has had at least
 * two learning days, so a plan that starts on a weekend still opens with learning.
 */
export function dayTypesFor(startDate: string, totalDays: number = PLAN_LENGTH_DAYS): DayType[] {
  const out: DayType[] = [];
  let learnThisWeek = 0;
  for (let i = 0; i < totalDays; i++) {
    const dow = parseKey(addDays(startDate, i)).getDay(); // 0 = Sunday ... 6 = Saturday
    if (dow === 1) learnThisWeek = 0;
    if (dow === 6 && learnThisWeek >= 2) out.push("practice");
    else if (dow === 0 && learnThisWeek >= 2) out.push("review");
    else {
      out.push("learn");
      learnThisWeek++;
    }
  }
  return out;
}

const isWeekendDate = (key: string): boolean => {
  const d = parseKey(key).getDay();
  return d === 0 || d === 6;
};

// ─── Generator ────────────────────────────────────────────────────────────────

export type GenerateOptions = {
  startDate: string;
  hours?: Partial<HoursProfile> | null;
  /** ISO instant recorded as `generatedAt` (passed in so the generator stays pure). */
  now: string;
  totalDays?: number;
  /**
   * Keep days `1 .. fromDay-1` exactly as they are in `previous` and regenerate the rest.
   * Used when the user changes their hours: history is never rewritten.
   */
  previous?: RoadmapSchedule | undefined;
  fromDay?: number | undefined;
  /**
   * Items to leave out (already finished by the learner). They count as "scheduled before the
   * plan began", so topics that depend on them are unblocked.
   */
  skipKeys?: ReadonlySet<string> | undefined;
};

type Scheduler = {
  scheduledDay: Map<string, number>;
  pointers: Map<string, number>;
};

function difficultyMinutes(difficulty: string | undefined): number {
  if (difficulty === "Easy") return 30;
  if (difficulty === "Hard") return 60;
  return 45;
}

export function generateRoadmap(options: GenerateOptions): RoadmapSchedule {
  const total = options.totalDays ?? PLAN_LENGTH_DAYS;
  const hours = normalizeHours(options.hours ?? options.previous?.hours);
  const fromDay = Math.min(Math.max(options.fromDay ?? 1, 1), total + 1);
  const types = dayTypesFor(options.startDate, total);
  const cat = catalog();

  const days: Record<string, RoadmapTaskRef[]> = {};
  const state: Scheduler = { scheduledDay: new Map(), pointers: new Map() };

  // Frozen history: copy it and mark every key in it as already scheduled.
  if (options.previous && fromDay > 1) {
    for (let i = 1; i < fromDay; i++) {
      const date = addDays(options.startDate, i - 1);
      const refs = options.previous.days[date] ?? [];
      days[date] = refs.map((r) => ({ ...r }));
      for (const r of refs) state.scheduledDay.set(r.k, i);
    }
  }

  const coreByStream = groupByStream(cat.core);
  const ivByStream = groupByStream(cat.iv);

  // DSA is a sequence: Striver A2Z in order, with a Striver CP problem after every three
  // A2Z problems once the foundations phase is over. Already-scheduled/finished problems are
  // skipped, so the pointers can always restart from the top.
  let a2zIdx = 0;
  let cpIdx = 0;
  let dsaSeq = 0;
  for (const key of state.scheduledDay.keys()) {
    if (key.startsWith("striver-a2z:") || key.startsWith("striver-cp:")) dsaSeq++;
  }
  for (const key of options.skipKeys ?? []) {
    if (!state.scheduledDay.has(key)) state.scheduledDay.set(key, 0);
  }

  const credit = { core: 0, build: 0, iv: 0 };

  const eligible = (item: CatalogItem, day: number): boolean => {
    if (state.scheduledDay.has(item.key) || item.minDay > day) return false;
    return item.requires.every((req) => {
      const at = state.scheduledDay.get(req);
      return at !== undefined && at < day;
    });
  };

  const refOf = (item: CatalogItem): RoadmapTaskRef => ({
    k: item.key,
    m: item.minutes,
    t: item.title,
    c: item.category,
    ...(item.sub ? { s: item.sub } : {}),
  });

  /** Picks the next item from the stream that is furthest behind (fair interleaving). */
  const pickFromStreams = (
    namespace: string,
    streams: Map<string, CatalogItem[]>,
    day: number,
    maxMinutes: number,
  ): CatalogItem | undefined => {
    let best: { item: CatalogItem; progress: number; order: number } | undefined;
    let order = 0;
    for (const [id, items] of streams) {
      order++;
      const pointerKey = `${namespace}:${id}`;
      let from = state.pointers.get(pointerKey) ?? 0;
      // Skip the already-scheduled prefix.
      while (from < items.length && state.scheduledDay.has(items[from]!.key)) from++;
      state.pointers.set(pointerKey, from);
      let done = 0;
      for (const it of items) if (state.scheduledDay.has(it.key)) done++;
      let candidate: CatalogItem | undefined;
      for (let i = from; i < items.length && i < from + 14; i++) {
        const it = items[i]!;
        if (eligible(it, day) && it.minutes <= maxMinutes) {
          candidate = it;
          break;
        }
      }
      if (!candidate) continue;
      const progress = done / items.length;
      // Older phases first (spill-over from earlier phases is never starved), then the stream
      // that is furthest behind, then declaration order.
      const better =
        !best ||
        candidate.rank < best.item.rank ||
        (candidate.rank === best.item.rank &&
          (progress < best.progress - 1e-9 ||
            (Math.abs(progress - best.progress) < 1e-9 && order < best.order)));
      if (better) best = { item: candidate, progress, order };
    }
    return best?.item;
  };

  const pickFromList = (list: CatalogItem[], day: number, maxMinutes: number) => {
    for (const it of list) {
      if (eligible(it, day) && it.minutes <= maxMinutes) return it;
    }
    return undefined;
  };

  const mark = (item: CatalogItem | RoadmapTaskRef, day: number) => {
    state.scheduledDay.set("key" in item ? item.key : item.k, day);
  };

  const takeCp = (maxMinutes: number): RoadmapTaskRef | undefined => {
    while (cpIdx < CP_PROBLEMS.length) {
      const p = CP_PROBLEMS[cpIdx++]!;
      if (state.scheduledDay.has(`striver-cp:${p.id}`)) continue;
      dsaSeq++;
      return {
        k: `striver-cp:${p.id}`,
        m: Math.min(45, maxMinutes),
        t: `Striver CP - ${p.problem}`,
        c: "DSA",
        s: p.topic,
      };
    }
    return undefined;
  };

  const takeA2z = (maxMinutes: number): RoadmapTaskRef | undefined => {
    while (a2zIdx < A2Z_PROBLEMS.length) {
      const p = A2Z_PROBLEMS[a2zIdx++]!;
      if (state.scheduledDay.has(`striver-a2z:${p.id}`)) continue;
      dsaSeq++;
      return {
        k: `striver-a2z:${p.id}`,
        m: Math.min(difficultyMinutes(p.difficulty), maxMinutes),
        t: `Striver A2Z - ${p.name}`,
        c: "DSA",
        s: p.section,
      };
    }
    return undefined;
  };

  const nextDsa = (day: number, maxMinutes: number): RoadmapTaskRef | undefined => {
    if (maxMinutes < 15) return undefined;
    const wantCp = day >= phaseStartDay(3) && dsaSeq % 4 === 3;
    return (wantCp ? takeCp(maxMinutes) : undefined) ?? takeA2z(maxMinutes) ?? takeCp(maxMinutes);
  };

  /** Fills `budget` minutes from DSA; the last problem is time-boxed to what is left. */
  const fillDsa = (day: number, budget: number, out: RoadmapTaskRef[]) => {
    let left = budget;
    while (left >= 15) {
      const ref = nextDsa(day, left);
      if (!ref) break;
      state.scheduledDay.set(ref.k, day);
      out.push(ref);
      left -= ref.m;
    }
  };

  const coreRemaining = (phase: number): number => {
    let sum = 0;
    for (const it of cat.core) {
      if (it.phase <= phase && !state.scheduledDay.has(it.key)) sum += it.minutes;
    }
    return sum;
  };

  const learnDaysLeftInPhase = (day: number): number => {
    const phase = phaseForDay(day);
    let n = 0;
    for (let d = day; d <= Math.min(phase.to, total); d++) if (types[d - 1] === "learn") n++;
    return Math.max(1, n);
  };

  const weekTopics = (day: number): string[] => {
    const names: string[] = [];
    for (let back = 1; back <= 6; back++) {
      const d = day - back;
      if (d < 1) break;
      const date = addDays(options.startDate, d - 1);
      if (parseKey(date).getDay() === 0) break; // previous Sunday ends the week
      for (const ref of days[date] ?? []) {
        if (ref.k.startsWith("library:") && !names.includes(ref.t)) names.push(ref.t);
      }
    }
    return names;
  };

  for (let day = fromDay; day <= total; day++) {
    const date = addDays(options.startDate, day - 1);
    const type = types[day - 1] ?? "learn";
    const phase = phaseForDay(day);
    const budget = isWeekendDate(date) ? hours.weekendMinutes : hours.weekdayMinutes;
    const out: RoadmapTaskRef[] = [];

    if (type === "learn") {
      const share = SHARES[phase.n] ?? SHARES[6]!;
      const dsaFloor = Math.max(30, Math.round(budget * 0.25));
      const cap = budget - dsaFloor;
      let used = 0;

      // Core lane - paced so a phase's topics finish by the end of the phase.
      const pace = Math.ceil(coreRemaining(phase.n) / learnDaysLeftInPhase(day));
      const coreBudget = Math.min(Math.round(share.core * budget), Math.max(pace, 0));
      credit.core = Math.min(credit.core + coreBudget, coreBudget * 2 + 15);
      for (;;) {
        const room = Math.min(credit.core + 20, cap - used);
        const item = pickFromStreams("core", coreByStream, day, room);
        if (!item || item.minutes > credit.core + Math.round(item.minutes * 0.35)) break;
        out.push(refOf(item));
        mark(item, day);
        credit.core -= item.minutes;
        used += item.minutes;
      }

      // DSA reserved space is filled last (see below). Build lane next.
      const buildBudget = Math.round(share.build * budget);
      credit.build = Math.min(credit.build + buildBudget, buildBudget * 2 + 15);
      for (;;) {
        const room = Math.min(credit.build + 20, cap - used);
        const item = pickFromList(cat.build, day, room);
        if (!item || item.minutes > credit.build + Math.round(item.minutes * 0.35)) break;
        out.push(refOf(item));
        mark(item, day);
        credit.build -= item.minutes;
        used += item.minutes;
      }

      const ivBudget = Math.round(share.iv * budget);
      credit.iv = Math.min(credit.iv + ivBudget, ivBudget * 2 + 15);
      for (;;) {
        const room = Math.min(credit.iv + 10, cap - used);
        const item = pickFromStreams("iv", ivByStream, day, room);
        if (!item || item.minutes > credit.iv + Math.round(item.minutes * 0.35)) break;
        out.push(refOf(item));
        mark(item, day);
        credit.iv -= item.minutes;
        used += item.minutes;
      }

      // DSA takes every minute that is left, so the day always adds up to the budget.
      const dsa: RoadmapTaskRef[] = [];
      fillDsa(day, budget - used, dsa);
      // Display order: core, DSA, build/practice, interview.
      const coreRefs = out.filter((r) => r.k.startsWith("library:") || /^roadmap:(rev[12]|weak)-/.test(r.k));
      const ivRefs = out.filter((r) => r.k.startsWith("interview:"));
      const buildRefs = out.filter((r) => !coreRefs.includes(r) && !ivRefs.includes(r));
      days[date] = [...coreRefs, ...dsa, ...buildRefs, ...ivRefs];
    } else if (type === "practice") {
      const revisionMinutes = Math.round((budget * 0.3) / 5) * 5;
      const topics = weekTopics(day);
      const revision: RoadmapTaskRef = {
        k: `roadmap:revise-${date}`,
        m: revisionMinutes,
        t: "Weekly revision - re-do this week's topics from memory",
        c: "Revision",
        ...(topics.length
          ? { s: topics.slice(0, 6).join(" · ") + (topics.length > 6 ? ` · +${topics.length - 6} more` : "") }
          : {}),
      };
      state.scheduledDay.set(revision.k, day);
      out.push(revision);

      const lastBlock = Math.round((budget * 0.3) / 5) * 5;
      if (phase.n >= 5) {
        const label = phase.n === 5 ? "Timed mock test" : "Timed assessment";
        const mock: RoadmapTaskRef = {
          k: `roadmap:mock-${date}`,
          m: lastBlock,
          t: `${label} - mixed DSA and core CS, strict time limit`,
          c: "Interview",
          s: "Review every mistake afterwards and mark weak topics as Revision Needed",
        };
        state.scheduledDay.set(mock.k, day);
        out.push(mock);
      } else {
        // Interview questions when unlocked, otherwise the build/practice lane.
        let left = lastBlock;
        for (;;) {
          const item =
            pickFromStreams("iv", ivByStream, day, left) ?? pickFromList(cat.build, day, left);
          if (!item) break;
          out.push(refOf(item));
          mark(item, day);
          left -= item.minutes;
          if (left < 15) break;
        }
      }
      const used = out.reduce((n, r) => n + r.m, 0);
      const dsa: RoadmapTaskRef[] = [];
      fillDsa(day, budget - used, dsa);
      days[date] = [out[0]!, ...dsa, ...out.slice(1)];
    } else {
      const reviewMinutes = 45;
      const weakMinutes = Math.min(45, Math.max(0, budget - reviewMinutes - 30));
      const review: RoadmapTaskRef = {
        k: `roadmap:review-${date}`,
        m: reviewMinutes,
        t: "Weekly review - what got done, what slipped, what next",
        c: "Review",
        s: "Tick off finished items, note weak topics, set next week's focus in the day log",
      };
      out.push(review);
      state.scheduledDay.set(review.k, day);
      if (weakMinutes >= 15) {
        const weak: RoadmapTaskRef = {
          k: `roadmap:weakspot-${date}`,
          m: weakMinutes,
          t: "Weak-spot review - notes on topics marked Revision Needed",
          c: "Revision",
        };
        out.push(weak);
        state.scheduledDay.set(weak.k, day);
      }
      const buffer: RoadmapTaskRef = {
        k: `roadmap:buffer-${date}`,
        m: Math.max(15, Math.min(90, budget - out.reduce((n, r) => n + r.m, 0))),
        t: "Catch-up buffer - finish anything left unfinished this week",
        c: "Buffer",
        s: "Unfinished tasks also carry forward automatically on the Today page",
      };
      out.push(buffer);
      state.scheduledDay.set(buffer.k, day);
      // Whatever is left of a long Sunday goes to extra DSA practice.
      const dsa: RoadmapTaskRef[] = [];
      fillDsa(day, budget - out.reduce((n, r) => n + r.m, 0), dsa);
      days[date] = [...out, ...dsa];
    }

    if (day === total) {
      const refs = days[date] ?? [];
      const retro: RoadmapTaskRef = {
        k: `roadmap:retro-${date}`,
        m: 30,
        t: "Plan complete - final retrospective and next steps",
        c: "Review",
        s: "Write down what to keep practising and what to do after Day 180",
      };
      state.scheduledDay.set(retro.k, day);
      days[date] = [...refs, retro];
    }
  }

  return {
    roadmapVersion: ROADMAP_VERSION,
    generatedAt: options.now,
    rebalancedFromDay: fromDay,
    hours,
    days,
  };
}

function groupByStream(items: CatalogItem[]): Map<string, CatalogItem[]> {
  const map = new Map<string, CatalogItem[]>();
  for (const it of items) {
    const list = map.get(it.stream);
    if (list) list.push(it);
    else map.set(it.stream, [it]);
  }
  return map;
}

// ─── Reading a schedule ───────────────────────────────────────────────────────

export function splitKey(key: string): { trackKey: string; itemId: string } {
  const i = key.indexOf(":");
  return { trackKey: key.slice(0, i), itemId: key.slice(i + 1) };
}

const dateIndexCache = new WeakMap<RoadmapSchedule, Map<string, string>>();

/** Date on which an item is scheduled in the roadmap, if it is. */
export function scheduledDateFor(
  schedule: RoadmapSchedule | undefined,
  trackKey: string,
  itemId: string,
): string | undefined {
  if (!schedule) return undefined;
  let index = dateIndexCache.get(schedule);
  if (!index) {
    index = new Map();
    for (const [date, refs] of Object.entries(schedule.days)) {
      for (const ref of refs) if (!index.has(ref.k)) index.set(ref.k, date);
    }
    dateIndexCache.set(schedule, index);
  }
  return index.get(`${trackKey}:${itemId}`);
}

export function scheduleTasksOn(schedule: RoadmapSchedule | undefined, dayKey: string): RoadmapTaskRef[] {
  return schedule?.days[dayKey] ?? [];
}

/** Tasks that expire with their day (never carried forward). */
const CARRIABLE_ROADMAP_KEY = /^roadmap:(proj|polish|rev[12]|weak)-/;
const isTimeBound = (ref: RoadmapTaskRef): boolean =>
  ref.k.startsWith("roadmap:") && !CARRIABLE_ROADMAP_KEY.test(ref.k);

type StatusLookup = (trackKey: string, itemId: string) => ItemStatus | undefined;

/** Scheduled tasks from before `dayKey` that are not finished, oldest first. */
export function overdueTasks(
  schedule: RoadmapSchedule,
  dayKey: string,
  statusOf: StatusLookup,
): { ref: RoadmapTaskRef; date: string }[] {
  const out: { ref: RoadmapTaskRef; date: string }[] = [];
  const today = new Set((schedule.days[dayKey] ?? []).map((r) => r.k));
  const dates = Object.keys(schedule.days)
    .filter((d) => d < dayKey)
    .sort();
  for (const date of dates) {
    for (const ref of schedule.days[date] ?? []) {
      if (isTimeBound(ref) || today.has(ref.k)) continue;
      const { trackKey, itemId } = splitKey(ref.k);
      if (!isDoneStatus(statusOf(trackKey, itemId))) out.push({ ref, date });
    }
  }
  return out;
}

// ─── Resolving refs into Today tasks ──────────────────────────────────────────

const lookupCache: {
  a2z?: Map<string, (typeof A2Z_PROBLEMS)[number]>;
  cp?: Map<string, (typeof CP_PROBLEMS)[number]>;
  bb?: Map<string, { link: string }>;
} = {};

function lookups() {
  lookupCache.a2z ??= new Map(A2Z_PROBLEMS.map((p) => [p.id, p] as const));
  lookupCache.cp ??= new Map(CP_PROBLEMS.map((p) => [p.id, p] as const));
  lookupCache.bb ??= new Map([...BB_PYTHON, ...BB_SQL].map((c) => [c.id, c] as const));
  return { a2z: lookupCache.a2z, cp: lookupCache.cp, bb: lookupCache.bb };
}

export function toTodayTask(
  ref: RoadmapTaskRef,
  dayKey: string,
  carriedFrom?: string,
): TodayTask {
  const { trackKey, itemId } = splitKey(ref.k);
  const base: TodayTask = {
    id: `task-${ref.k.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
    sourceId: itemId,
    originalItemId: itemId,
    trackKey,
    category: ref.c,
    title: ref.t,
    minutes: ref.m,
    sourceType: "doc",
    carriedForward: carriedFrom !== undefined,
    originalDate: carriedFrom ?? dayKey,
    ...(ref.s ? { subtopic: ref.s } : {}),
  };
  const { a2z, cp, bb } = lookups();

  if (trackKey === "library") {
    const resource = getPrimaryResource(itemId);
    if (resource) base.directUrl = resource.url;
    const topic = getLibraryTopic(itemId);
    if (topic) base.difficulty = topic.difficulty;
  } else if (trackKey === "striver-a2z") {
    const p = a2z.get(itemId);
    if (p) {
      base.difficulty = p.difficulty;
      base.directUrl = p.tufUrl || p.link || `https://takeuforward.org/practice/dsa/${p.slug}`;
      base.tufUrl = p.tufUrl ?? null;
      base.tufArticle = p.tufArticle ?? null;
      base.lcUrl = p.lcUrl ?? null;
      base.ytUrl = p.ytUrl ?? null;
      base.sourceType = "tuf";
    }
  } else if (trackKey === "striver-cp") {
    const p = cp.get(itemId);
    if (p) {
      base.directUrl = p.link;
      if (p.tag) base.difficulty = p.tag;
    }
  } else if (trackKey === "python" || trackKey === "sql") {
    const c = bb.get(itemId);
    if (c) {
      base.directUrl = c.link;
      base.sourceType = "bigbinary";
    }
  } else if (trackKey === "development") {
    const r = getDevResource(itemId);
    if (r) {
      base.directUrl = r.url;
      if (r.isYouTube) base.ytUrl = r.url;
    }
  }
  return base;
}

/** The roadmap's Today list: the day's own tasks, then unfinished earlier tasks (oldest first). */
export function roadmapTodayPlan(
  schedule: RoadmapSchedule,
  dayKey: string,
  statusOf: StatusLookup,
  maxCarried = 6,
): { tasks: TodayTask[]; overdueTotal: number } {
  const own = scheduleTasksOn(schedule, dayKey).map((ref) => toTodayTask(ref, dayKey));
  const overdue = overdueTasks(schedule, dayKey, statusOf);
  const carried = overdue.slice(0, maxCarried).map(({ ref, date }) => toTodayTask(ref, dayKey, date));
  return { tasks: [...carried, ...own], overdueTotal: overdue.length };
}

// ─── Soft prerequisites ───────────────────────────────────────────────────────

/** Topics a learner is advised to finish first. Advice only: nothing is ever locked. */
export function unmetPrerequisites(
  topicId: string,
  statusOf: (topicId: string) => ItemStatus | undefined,
): LibraryTopic[] {
  const topic = getLibraryTopic(topicId);
  if (!topic) return [];
  const missing: LibraryTopic[] = [];
  for (const requiredId of topic.requires) {
    const required = getLibraryTopic(requiredId);
    if (required && !isDoneStatus(statusOf(requiredId))) missing.push(required);
  }
  return missing;
}

// ─── Summaries ────────────────────────────────────────────────────────────────

export function scheduleSummary(schedule: RoadmapSchedule) {
  const dates = Object.keys(schedule.days).sort();
  let tasks = 0;
  let minutes = 0;
  for (const date of dates) {
    for (const ref of schedule.days[date] ?? []) {
      tasks++;
      minutes += ref.m;
    }
  }
  return { days: dates.length, tasks, minutes };
}

export function dayNumberIn(startDate: string, dayKey: string): number {
  return diffDays(startDate, dayKey) + 1;
}
