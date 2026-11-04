/**
 * Resource library data model.
 *
 * The library is static, curated data: topics (what to study) and resources (where to study
 * it). A user's own progress on a topic - learning status, notes, dates - is stored in the
 * normal app state under `state.items["library"][topicId]`, so it follows the same rules,
 * migrations and backups as every other tracker.
 */

export type LibrarySubject = "java" | "os" | "dbms" | "cn" | "cs";

export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

export type ResourceType =
  "Article" | "Documentation" | "Practice" | "Interview" | "Quiz" | "Tutorial index";

export type Provider = "GeeksforGeeks" | "Oracle";

/**
 * "verified"  - the exact page was found on the provider's own site (fetched, listed on the
 *               provider's index page, or returned by a search) and its title recorded in the
 *               verification ledger (see verified-links.ts) on `checkedOn`.
 * "supplied"  - the URL was given in the project brief and is used as supplied; it could not
 *               be independently loaded from the build environment.
 * "landing"   - the topic page could not be verified, so the entry points at the verified
 *               subject landing page instead and is labelled accordingly in the UI.
 */
export type UrlStatus = "verified" | "supplied" | "landing";

export type Phase = 1 | 2 | 3 | 4 | 5 | 6;

export type LibraryTopic = {
  /** Stable id, e.g. "java.jdk-jre-jvm". Never reuse or rename. */
  id: string;
  subject: LibrarySubject;
  /** The checklist heading this topic belongs to. */
  topic: string;
  subtopic: string;
  difficulty: Difficulty;
  /** Earliest roadmap phase (1-6) in which this topic may be scheduled. */
  phase: Phase;
  /** Planned study minutes for the topic's primary resource. */
  minutes: number;
  /** Topic ids that must be scheduled on an earlier day than this topic. */
  requires: string[];
  /** Position inside the subject (0-based). */
  order: number;
};

export type LibraryResource = {
  /** Stable id: `${topicId}:r1` is the primary resource, `:r2`... are extras. */
  id: string;
  topicId: string;
  subject: LibrarySubject;
  topic: string;
  subtopic: string;
  title: string;
  provider: Provider;
  url: string;
  urlStatus: UrlStatus;
  type: ResourceType;
  difficulty: Difficulty;
  /** The primary resource is the one the roadmap schedules for this topic. */
  primary: boolean;
  /** Date this entry was added to the library data (not a user timestamp). */
  addedOn: string;
  /** Date the URL was last verified, when urlStatus is "verified". */
  checkedOn?: string | undefined;
};

export type SubjectInfo = {
  id: LibrarySubject;
  label: string;
  /** Verified subject landing page, used as the fallback target. */
  landingUrl: string;
  landingLabel: string;
  /** Official reference (for Java: Oracle's documentation). */
  officialUrl?: string | undefined;
  officialLabel?: string | undefined;
  /** One-line summary shown on the subject card. */
  blurb: string;
};
