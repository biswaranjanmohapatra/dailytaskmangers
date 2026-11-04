import {
  GFG_VERIFIED,
  GFG_VERIFIED_2,
  ORACLE_SUPPLIED,
  ORACLE_VERIFIED,
  VERIFIED_ON,
  VERIFIED_ON_2,
} from "./verified-links";
import type {
  Difficulty,
  LibraryResource,
  LibrarySubject,
  LibraryTopic,
  Phase,
  Provider,
  ResourceType,
} from "./types";

export const GFG_ORIGIN = "https://www.geeksforgeeks.org";
export const ADDED_ON = "2026-10-28";

/**
 * Use as the `gfg` argument of `t()` when no GeeksforGeeks page for the topic could be
 * verified. The entry then points at the subject's verified landing page and is labelled so.
 */
export const LANDING = "@landing";

export type Extra = {
  provider: Provider;
  type: ResourceType;
  /** GFG: path starting with "/". Oracle: absolute https URL. */
  target: string;
  /** Display label for Oracle extras (their page title is not in the GFG ledger). */
  label?: string;
};

export type Row = {
  slug: string;
  topic: string;
  sub: string;
  d: "B" | "I" | "A";
  p: Phase;
  min: number;
  req: string[];
  /** Primary GeeksforGeeks page path, or null when the primary entry is the first `more` item. */
  gfg: string | null;
  /** Resource type of the primary entry. */
  type: ResourceType;
  more: Extra[];
};

/** Row builder: keeps the data files compact. */
export function t(
  slug: string,
  topic: string,
  sub: string,
  d: Row["d"],
  p: Phase,
  min: number,
  req: string[],
  gfg: string | null,
  more: Extra[] = [],
  type: ResourceType = "Article",
): Row {
  return { slug, topic, sub, d, p, min, req, gfg, type, more };
}

/** Extra GeeksforGeeks page for the same topic. */
export const g = (path: string, type: ResourceType = "Article"): Extra => ({
  provider: "GeeksforGeeks",
  type,
  target: path,
});

/** Extra Oracle documentation page for the same topic. */
export const o = (label: string, url: string): Extra => ({
  provider: "Oracle",
  type: "Documentation",
  target: url,
  label,
});

const DIFF: Record<Row["d"], Difficulty> = { B: "Beginner", I: "Intermediate", A: "Advanced" };

export type SubjectLanding = { url: string; label: string };

export type DefinedSubject = { topics: LibraryTopic[]; resources: LibraryResource[] };

export function cleanTitle(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(/\s*[-|–]\s*GeeksforGeeks.*$/i, "")
    .trim();
}

const ORACLE_HOME = "https://docs.oracle.com/en/java/index.html";

/**
 * Expands compact rows into topics + resources. A GeeksforGeeks path that is missing from the
 * verification ledger automatically falls back to the subject landing page and is marked
 * `urlStatus: "landing"` - an unverified deep link can never be shipped by accident.
 */
export function defineSubject(
  subject: LibrarySubject,
  landing: SubjectLanding,
  rows: Row[],
): DefinedSubject {
  const topics: LibraryTopic[] = [];
  const resources: LibraryResource[] = [];

  rows.forEach((row, order) => {
    const topicId = `${subject}.${row.slug}`;
    topics.push({
      id: topicId,
      subject,
      topic: row.topic,
      subtopic: row.sub,
      difficulty: DIFF[row.d],
      phase: row.p,
      minutes: row.min,
      requires: row.req,
      order,
    });

    const entries: { provider: Provider; type: ResourceType; target: string; label?: string }[] = [
      ...(row.gfg === null
        ? []
        : [{ provider: "GeeksforGeeks" as Provider, type: row.type, target: row.gfg }]),
      ...row.more,
    ];

    entries.forEach((entry, i) => {
      let url: string;
      let title: string;
      let urlStatus: LibraryResource["urlStatus"];
      let checkedOn: string | undefined;

      if (entry.provider === "GeeksforGeeks") {
        const first = entry.target === LANDING ? undefined : GFG_VERIFIED[entry.target];
        const second = entry.target === LANDING ? undefined : GFG_VERIFIED_2[entry.target];
        const hit = first ?? second;
        if (hit) {
          url = `${GFG_ORIGIN}${entry.target}`;
          title = cleanTitle(hit);
          urlStatus = "verified";
          checkedOn = first ? VERIFIED_ON : VERIFIED_ON_2;
        } else {
          url = landing.url;
          title = `${landing.label} (topic page not verified)`;
          urlStatus = "landing";
        }
      } else {
        const hit = ORACLE_VERIFIED[entry.target];
        const supplied = ORACLE_SUPPLIED[entry.target];
        if (hit) {
          url = entry.target;
          title = entry.label ?? hit;
          urlStatus = "verified";
          checkedOn = VERIFIED_ON;
        } else if (supplied) {
          url = entry.target;
          title = entry.label ?? supplied;
          urlStatus = "supplied";
        } else {
          url = ORACLE_HOME;
          title = `${entry.label ?? "Oracle Java documentation"} (page not verified - documentation home)`;
          urlStatus = "supplied";
        }
      }

      resources.push({
        id: `${topicId}:r${i + 1}`,
        topicId,
        subject,
        topic: row.topic,
        subtopic: row.sub,
        title,
        provider: entry.provider,
        url,
        urlStatus,
        type: entry.type,
        difficulty: DIFF[row.d],
        primary: i === 0,
        addedOn: ADDED_ON,
        checkedOn,
      });
    });
  });

  return { topics, resources };
}
