import { A2Z_PROBLEMS } from "@/data/striverA2z";
import { BB_CSS, BB_HTML, BB_JS, BB_REACT, BB_SQL, BB_PYTHON } from "@/data/bigbinary";
import { QUANT_TOPICS, LOGICAL_TOPICS, VERBAL_TOPICS, TUF_LINKS } from "@/data/aptitude";
import { CF_PROBLEMS } from "@/data/codeforces";
import { LC_PROBLEMS } from "@/data/leetcode";
import { CP_PROBLEMS } from "@/data/striverCp";
import { SUBJECT_TOPICS, INTERVIEW_QUESTIONS } from "@/data/subjects";
import { JAVA_TRACKER_LINKS } from "@/data/tracker-links";
import { JAVA_ADVANCED_ROWS } from "@/data/java-advanced";
import { SPRING_BOOT_ROWS } from "@/data/spring-boot";
import { NODE_ROWS } from "@/data/nodejs";
import { TAILWIND_ROWS } from "@/data/tailwind";
import { NEXTJS_ROWS } from "@/data/nextjs";
import { DEV_RESOURCES } from "@/data/development";
import { INDIABIX_LINKS } from "@/data/indiabix";
import { CN_LINKS, DBMS_LINKS, OS_LINKS, SYSTEM_DESIGN_LINKS } from "@/data/cs-tracker-links";
import { OS_EXTRA_ROWS } from "@/data/os-extra";
import { CYBERSECURITY_ROWS } from "@/data/cybersecurity";

export type StatusKind = "code" | "learn" | "interview";

export const CODE_STATUSES = [
  "Not Started",
  "Attempted",
  "Solved",
  "Revisit",
  "Revision Needed",
] as const;
export const LEARN_STATUSES = [
  "Not Started",
  "Learning",
  "Practicing",
  "Completed",
  "Revision Needed",
] as const;
export const INTERVIEW_STATUSES = [
  "Not Practiced",
  "Practiced",
  "Strong",
  "Revision Needed",
] as const;

export type ItemStatus =
  | (typeof CODE_STATUSES)[number]
  | (typeof LEARN_STATUSES)[number]
  | (typeof INTERVIEW_STATUSES)[number];

export function statusesFor(kind: StatusKind): readonly ItemStatus[] {
  if (kind === "code") return CODE_STATUSES;
  if (kind === "interview") return INTERVIEW_STATUSES;
  return LEARN_STATUSES;
}

/** A status that counts as finished work (used for every counter in the app). */
export function isDoneStatus(status: ItemStatus | undefined): boolean {
  return status === "Solved" || status === "Completed" || status === "Strong";
}

export function isAttemptedStatus(status: ItemStatus | undefined): boolean {
  return (
    status === "Attempted" ||
    status === "Learning" ||
    status === "Practicing" ||
    status === "Practiced" ||
    status === "Revisit"
  );
}

export function needsRevision(status: ItemStatus | undefined): boolean {
  return status === "Revision Needed" || status === "Revisit";
}

export type AccentKey = "coral" | "grape" | "lime" | "sky" | "mint" | "sun" | "pink" | "ink";

export type TrackItem = {
  id: string;
  /** Sequential label shown in the row, e.g. "STRIVER A2Z #12" */
  index: number;
  name: string;
  group: string;
  difficulty?: string | undefined;
  meta?: string | undefined;
  link?: string | undefined;
  tufUrl?: string | null | undefined;
  tufArticle?: string | null | undefined;
  lcUrl?: string | null | undefined;
  ytUrl?: string | null | undefined;
  type?: "Documentation" | "Video Tutorial" | string | undefined;
  plannedDate?: string | undefined;
};

export type Track = {
  key: string;
  label: string;
  short: string;
  accent: AccentKey;
  kind: StatusKind;
  badge: string;
  unit: "questions" | "topics" | "chapters";
  description: string;
  link?: string;
  items: TrackItem[];
};

const difficultyFallback = (i: number): string =>
  i % 3 === 0 ? "Hard" : i % 2 === 0 ? "Medium" : "Easy";

/**
 * All Java topics in one list. The core checklist keeps ids java-1..java-51 so saved progress is
 * unchanged; advanced topics follow as java-52 onwards, skipping any name already in the core list.
 */
function javaItems(): TrackItem[] {
  const core = fromTopics(
    "java",
    "Java",
    SUBJECT_TOPICS["java"] ?? [],
    undefined,
    JAVA_TRACKER_LINKS,
  );
  const names = new Set(core.map((item) => item.name));
  const extra = JAVA_ADVANCED_ROWS.filter(([, name]) => !names.has(name));
  const advanced = fromRows("java", extra).map((item, i) => ({
    ...item,
    id: `java-${core.length + i + 1}`,
    index: core.length + i + 1,
  }));
  return [...core, ...advanced];
}

/** The 40 OS checklist topics, then the extra topics; extra ids continue after the checklist. */
function osItems(): TrackItem[] {
  const core = fromTopics("os", "OS", SUBJECT_TOPICS["os"] ?? [], undefined, OS_LINKS);
  const extra = fromRows("os", OS_EXTRA_ROWS).map((item, i) => ({
    ...item,
    id: `os-${core.length + i + 1}`,
    index: core.length + i + 1,
  }));
  return [...core, ...extra];
}

/** Builds items from [section, topic, link] rows, e.g. the Spring Boot and Java Advanced lists. */
function fromRows(
  prefix: string,
  rows: readonly (readonly [string, string, string])[],
): TrackItem[] {
  return rows.map(([group, name, link], i) => ({
    id: `${prefix}-${i + 1}`,
    index: i + 1,
    name,
    group,
    link,
  }));
}

function fromTopics(
  prefix: string,
  group: string,
  topics: string[],
  link?: string,
  topicLinks?: Readonly<Record<string, string>>,
): TrackItem[] {
  return topics.map((name, i) => ({
    id: `${prefix}-${i + 1}`,
    index: i + 1,
    name,
    group,
    // A topic-specific page wins over the subject-level link.
    link: topicLinks?.[name] ?? link,
  }));
}

const a2zItems: TrackItem[] = A2Z_PROBLEMS.map((p) => ({
  id: p.id,
  index: p.index,
  name: p.name,
  group: p.section,
  difficulty: p.difficulty,
  meta: p.section,
  link: p.tufUrl,
  tufUrl: p.tufUrl,
  tufArticle: "tufArticle" in p ? ((p as { tufArticle?: string | null }).tufArticle ?? null) : null,
  lcUrl: p.lcUrl,
  ytUrl: p.ytUrl,
}));

const cpItems: TrackItem[] = CP_PROBLEMS.map((p) => ({
  id: p.id,
  index: p.index,
  name: p.problem,
  group: p.topic,
  difficulty: p.tag || undefined,
  meta: `#${p.topicIndex} in topic`,
  link: p.link,
}));

const lcItems: TrackItem[] = LC_PROBLEMS.map((p) => ({
  id: p.id,
  index: p.index,
  name: `${p.number}. ${p.name}`,
  group: p.topic,
  difficulty: p.difficulty,
  meta: p.pattern,
  link: p.link,
}));

const cfItems: TrackItem[] = CF_PROBLEMS.map((p) => ({
  id: p.id,
  index: p.index,
  name: `CF ${p.code}`,
  group: p.topic,
  meta: `contest ${p.contestId} · problem ${p.problemIndex}`,
  link: p.link,
}));

const chapterItems = (chapters: typeof BB_JS): TrackItem[] =>
  chapters.map((c) => ({
    id: c.id,
    index: c.number,
    name: c.title,
    group: `Learn ${c.course}`,
    link: c.link,
  }));

const interviewItems: TrackItem[] = Object.entries(INTERVIEW_QUESTIONS).flatMap(
  ([area, questions], gi) =>
    questions.map((q, i) => ({
      id: `iv-${area}-${i + 1}`,
      index: gi * 100 + i + 1,
      name: q,
      group: area.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()),
    })),
);

const devResourceItems: TrackItem[] = DEV_RESOURCES.map((r, i) => ({
  id: r.id,
  index: i + 1,
  name: r.title,
  group: r.category,
  link: r.url,
  ytUrl: r.isYouTube ? r.url : undefined,
  type: r.type,
  plannedDate: r.legacyPlannedDate,
}));

const devItems: TrackItem[] = [
  ...devResourceItems,
  ...fromTopics("dev", "Web Fundamentals & Tooling", SUBJECT_TOPICS["development"] ?? []).map(
    (item, idx) => ({
      ...item,
      index: devResourceItems.length + idx + 1,
    }),
  ),
];

export const TRACKS: Track[] = [
  {
    key: "html",
    label: "HTML",
    short: "HTML",
    accent: "coral",
    kind: "learn",
    badge: "HT",
    unit: "chapters",
    description: "BigBinary Academy - Learn HTML, chapter by chapter.",
    link: "https://courses.bigbinaryacademy.com/learn-html/",
    items: chapterItems(BB_HTML),
  },
  {
    key: "css",
    label: "CSS",
    short: "CSS",
    accent: "grape",
    kind: "learn",
    badge: "CS",
    unit: "chapters",
    description: "BigBinary Academy - Learn CSS, chapter by chapter.",
    link: "https://courses.bigbinaryacademy.com/learn-css/",
    items: chapterItems(BB_CSS),
  },
  {
    key: "quant",
    label: "Quantitative",
    short: "Quant",
    accent: "sun",
    kind: "learn",
    badge: "QA",
    unit: "topics",
    description: "TakeUForward Quantitative Aptitude - topic-level tracking, every 3rd day.",
    link: TUF_LINKS.quant,
    items: fromTopics("quant", "Quantitative", QUANT_TOPICS, TUF_LINKS.quant, INDIABIX_LINKS),
  },
  {
    key: "logical",
    label: "Logical Reasoning",
    short: "Logic",
    accent: "mint",
    kind: "learn",
    badge: "LR",
    unit: "topics",
    description: "TakeUForward Logical Reasoning - topic-level tracking, every 3rd day.",
    link: TUF_LINKS.logical,
    items: fromTopics(
      "logical",
      "Logical Reasoning",
      LOGICAL_TOPICS,
      TUF_LINKS.logical,
      INDIABIX_LINKS,
    ),
  },
  {
    key: "verbal",
    label: "Verbal Ability",
    short: "Verbal",
    accent: "pink",
    kind: "learn",
    badge: "VA",
    unit: "topics",
    description: "TakeUForward Verbal Ability - topic-level tracking, every 3rd day.",
    link: TUF_LINKS.verbal,
    items: fromTopics("verbal", "Verbal Ability", VERBAL_TOPICS, TUF_LINKS.verbal, INDIABIX_LINKS),
  },
  {
    key: "striver-a2z",
    label: "Striver A2Z",
    short: "A2Z",
    accent: "grape",
    kind: "code",
    badge: "A2Z",
    unit: "questions",
    description: "Every question of the Striver A2Z DSA sheet, in prerequisite order.",
    link: "https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet",
    items: a2zItems,
  },
  {
    key: "striver-cp",
    label: "Striver CP",
    short: "CP",
    accent: "sky",
    kind: "code",
    badge: "CP",
    unit: "questions",
    description: "All 299 problems from your uploaded Striver CP sheet, original order and topics.",
    items: cpItems,
  },
  {
    key: "leetcode",
    label: "LeetCode",
    short: "Leet",
    accent: "sun",
    kind: "code",
    badge: "LC",
    unit: "questions",
    description: "Pattern-tagged LeetCode bank with per-question status and notes.",
    link: "https://leetcode.com/problemset/",
    items: lcItems,
  },
  {
    key: "codeforces",
    label: "Codeforces",
    short: "CF",
    accent: "pink",
    kind: "code",
    badge: "CF",
    unit: "questions",
    description:
      "Codeforces practice derived from real problems in the CP sheet. No fabricated ratings.",
    link: "https://codeforces.com/problemset",
    items: cfItems,
  },
  {
    key: "javascript",
    label: "JavaScript",
    short: "JS",
    accent: "sun",
    kind: "learn",
    badge: "JS",
    unit: "chapters",
    description: "BigBinary Academy - Learn JavaScript, chapter by chapter.",
    link: "https://courses.bigbinaryacademy.com/learn-javascript/",
    items: chapterItems(BB_JS),
  },
  {
    key: "react",
    label: "React",
    short: "React",
    accent: "sky",
    kind: "learn",
    badge: "RE",
    unit: "chapters",
    description: "BigBinary Academy - Learn React, chapter by chapter.",
    link: "https://courses.bigbinaryacademy.com/learn-react/",
    items: chapterItems(BB_REACT),
  },
  {
    key: "sql",
    label: "SQL",
    short: "SQL",
    accent: "mint",
    kind: "learn",
    badge: "SQL",
    unit: "chapters",
    description: "BigBinary Academy - Learn SQL, chapter by chapter.",
    link: "https://courses.bigbinaryacademy.com/learn-sql/",
    items: chapterItems(BB_SQL),
  },
  {
    key: "python",
    label: "Python",
    short: "Py",
    accent: "sky",
    kind: "learn",
    badge: "PY",
    unit: "chapters",
    description: "BigBinary Academy - Learn Python, chapter by chapter.",
    link: "https://courses.bigbinaryacademy.com/learn-python/",
    items: chapterItems(BB_PYTHON),
  },
  {
    key: "java",
    label: "Java",
    short: "Java",
    accent: "coral",
    kind: "learn",
    badge: "JV",
    unit: "topics",
    description:
      "All Java topics: the core syllabus for interviews, then concurrency, JVM internals, advanced language features and JDBC.",
    link: "https://www.geeksforgeeks.org/java/java-tutorial/",
    items: javaItems(),
  },
  {
    key: "spring",
    label: "Spring Boot",
    short: "Spring",
    accent: "sky",
    kind: "learn",
    badge: "SB",
    unit: "topics",
    description:
      "Spring Boot from the first project to REST APIs, databases, production features and messaging.",
    link: "https://www.geeksforgeeks.org/springboot/introduction-to-spring-boot/",
    items: fromRows("sb", SPRING_BOOT_ROWS),
  },
  {
    key: "nodejs",
    label: "Node.js",
    short: "Node",
    accent: "lime",
    kind: "learn",
    badge: "ND",
    unit: "topics",
    description:
      "Node.js from the basics to modules, async code, streams, Express, npm and deployment.",
    link: "https://www.geeksforgeeks.org/node-js/nodejs/",
    items: fromRows("nd", NODE_ROWS),
  },
  {
    key: "tailwind",
    label: "Tailwind CSS",
    short: "Tailwind",
    accent: "sky",
    kind: "learn",
    badge: "TW",
    unit: "topics",
    description:
      "Tailwind CSS from installation to utility classes, responsive design, dark mode and every core utility.",
    link: "https://tailwindcss.com/docs/",
    items: fromRows("tw", TAILWIND_ROWS),
  },
  {
    key: "nextjs",
    label: "Next.js",
    short: "Next",
    accent: "ink",
    kind: "learn",
    badge: "NX",
    unit: "topics",
    description:
      "Next.js from installation and routing to data fetching, caching, styling and deployment.",
    link: "https://nextjs.org/docs",
    items: fromRows("nx", NEXTJS_ROWS),
  },
  {
    key: "dbms",
    label: "DBMS",
    short: "DBMS",
    accent: "grape",
    kind: "learn",
    badge: "DB",
    unit: "topics",
    description: "Database management systems revision syllabus.",
    items: fromTopics("dbms", "DBMS", SUBJECT_TOPICS["dbms"] ?? [], undefined, DBMS_LINKS),
  },
  {
    key: "os",
    label: "OS",
    short: "OS",
    accent: "mint",
    kind: "learn",
    badge: "OS",
    unit: "topics",
    description: "Operating systems revision syllabus.",
    items: osItems(),
  },
  {
    key: "cn",
    label: "CN",
    short: "CN",
    accent: "sky",
    kind: "learn",
    badge: "CN",
    unit: "topics",
    description: "Computer networks revision syllabus.",
    items: fromTopics("cn", "CN", SUBJECT_TOPICS["cn"] ?? [], undefined, CN_LINKS),
  },
  {
    key: "cybersecurity",
    label: "Cybersecurity",
    short: "Cyber",
    accent: "lime",
    kind: "learn",
    badge: "SEC",
    unit: "topics",
    description:
      "Cybersecurity in separate modules, from the basics to interview prep, with GeeksforGeeks articles.",
    items: fromRows("cyber", CYBERSECURITY_ROWS),
  },
  {
    key: "oop",
    label: "OOP",
    short: "OOP",
    accent: "pink",
    kind: "learn",
    badge: "OOP",
    unit: "topics",
    description: "Object oriented programming concepts.",
    items: fromTopics("oop", "OOP", SUBJECT_TOPICS["oop"] ?? []),
  },
  {
    key: "system-design",
    label: "System Design",
    short: "SysD",
    accent: "coral",
    kind: "learn",
    badge: "SD",
    unit: "topics",
    description: "Low and high level design topics.",
    items: fromTopics(
      "sd",
      "System Design",
      SUBJECT_TOPICS["system-design"] ?? [],
      undefined,
      SYSTEM_DESIGN_LINKS,
    ),
  },
  {
    key: "sde-notes",
    label: "SDE Notes",
    short: "Notes",
    accent: "sun",
    kind: "learn",
    badge: "SDE",
    unit: "topics",
    description: "One short revision note per study day.",
    items: fromTopics("note", "SDE Notes", SUBJECT_TOPICS["sde-notes"] ?? []),
  },
  {
    key: "development",
    label: "Development",
    short: "Dev",
    accent: "lime",
    kind: "learn",
    badge: "DEV",
    unit: "topics",
    description:
      "Video courses, Python course and Tailwind docs, plus core web development skills.",
    items: devItems,
  },
  {
    key: "interview",
    label: "Interview",
    short: "IV",
    accent: "grape",
    kind: "interview",
    badge: "IV",
    unit: "questions",
    description: "Interview question bank across DSA, core CS, and projects.",
    items: interviewItems,
  },
  {
    key: "resume",
    label: "Resume",
    short: "CV",
    accent: "mint",
    kind: "learn",
    badge: "CV",
    unit: "topics",
    description: "Resume readiness checklist. No fake ATS score.",
    items: fromTopics("resume", "Resume", SUBJECT_TOPICS["resume"] ?? []),
  },
];

export const TRACK_MAP: Record<string, Track> = Object.fromEntries(TRACKS.map((t) => [t.key, t]));

export function getTrack(key: string): Track | undefined {
  return TRACK_MAP[key];
}

/** Groups (topic/step) of a track, in first-appearance order. */
export function trackGroups(track: Track): string[] {
  const seen: string[] = [];
  for (const item of track.items) if (!seen.includes(item.group)) seen.push(item.group);
  return seen;
}

export const DIFFICULTY_ORDER = ["Easy", "Medium", "Hard"];

export { difficultyFallback };
