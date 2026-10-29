import { CN } from "./cn";
import { CS } from "./cs";
import { DBMS } from "./dbms";
import { JAVA } from "./java";
import { OS } from "./os";
import type { LibraryResource, LibrarySubject, LibraryTopic, SubjectInfo } from "./types";

export type {
  Difficulty,
  LibraryResource,
  LibrarySubject,
  LibraryTopic,
  Phase,
  Provider,
  ResourceType,
  SubjectInfo,
  UrlStatus,
} from "./types";

/** Bucket under `state.items` where learning status / notes for library topics are stored. */
export const LIBRARY_BUCKET = "library";

export const SUBJECTS: readonly SubjectInfo[] = [
  {
    id: "java",
    label: "Java",
    blurb:
      "Syntax, OOP, exceptions, collections, generics, concurrency, I/O, Java 8 streams and the JVM.",
    landingUrl: "https://www.geeksforgeeks.org/java/java-tutorial/",
    landingLabel: "GeeksforGeeks Java Tutorial",
    officialUrl: "https://docs.oracle.com/en/java/index.html",
    officialLabel: "Oracle Java documentation",
  },
  {
    id: "dbms",
    label: "DBMS",
    blurb:
      "Data models, keys, ER design, normalization, transactions, concurrency, indexing and recovery.",
    landingUrl: "https://www.geeksforgeeks.org/dbms/dbms/",
    landingLabel: "GeeksforGeeks DBMS Tutorial",
  },
  {
    id: "os",
    label: "Operating Systems",
    blurb:
      "Processes, scheduling, synchronization, deadlocks, memory, file systems, disks and I/O.",
    landingUrl: "https://www.geeksforgeeks.org/operating-systems/operating-systems/",
    landingLabel: "GeeksforGeeks Operating System Tutorial",
  },
  {
    id: "cn",
    label: "Computer Networks",
    blurb:
      "OSI and TCP/IP, addressing and subnetting, routing, TCP/UDP, DNS, HTTP and network security.",
    landingUrl: "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
    landingLabel: "GeeksforGeeks Computer Network Tutorial",
  },
  {
    id: "cs",
    label: "Computer Science",
    blurb:
      "Computer organization, number systems and logic, compilers, software engineering, discrete maths and complexity.",
    landingUrl: "https://www.geeksforgeeks.org/tutorials/articles-on-computer-science-subjects-gq/",
    landingLabel: "GeeksforGeeks Computer Science Core Subjects",
  },
];

export const LIBRARY_TOPICS: readonly LibraryTopic[] = [
  ...JAVA.topics,
  ...OS.topics,
  ...DBMS.topics,
  ...CN.topics,
  ...CS.topics,
];

export const LIBRARY_RESOURCES: readonly LibraryResource[] = [
  ...JAVA.resources,
  ...OS.resources,
  ...DBMS.resources,
  ...CN.resources,
  ...CS.resources,
];

const TOPIC_BY_ID = new Map(LIBRARY_TOPICS.map((topic) => [topic.id, topic]));
const RESOURCES_BY_TOPIC = new Map<string, LibraryResource[]>();
for (const resource of LIBRARY_RESOURCES) {
  const list = RESOURCES_BY_TOPIC.get(resource.topicId);
  if (list) list.push(resource);
  else RESOURCES_BY_TOPIC.set(resource.topicId, [resource]);
}

export function getLibraryTopic(id: string): LibraryTopic | undefined {
  return TOPIC_BY_ID.get(id);
}

export function getTopicResources(topicId: string): readonly LibraryResource[] {
  return RESOURCES_BY_TOPIC.get(topicId) ?? [];
}

export function getPrimaryResource(topicId: string): LibraryResource | undefined {
  return getTopicResources(topicId).find((resource) => resource.primary);
}

export function topicsForSubject(subject: LibrarySubject): LibraryTopic[] {
  return LIBRARY_TOPICS.filter((topic) => topic.subject === subject);
}

export function subjectInfo(subject: LibrarySubject): SubjectInfo {
  const info = SUBJECTS.find((entry) => entry.id === subject);
  if (!info) throw new Error(`Unknown library subject: ${subject}`);
  return info;
}

/** Distinct checklist headings (the "topic" field) in their original order, per subject. */
export function checklistGroups(subject: LibrarySubject): string[] {
  const seen: string[] = [];
  for (const topic of topicsForSubject(subject)) {
    if (!seen.includes(topic.topic)) seen.push(topic.topic);
  }
  return seen;
}
