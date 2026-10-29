/**
 * Shared plan types. This file has no runtime imports so the store, the migration layer,
 * the roadmap generator and the UI can all depend on it without import cycles.
 */

export type TaskCategory =
  | "DSA"
  | "Development"
  | "Programming"
  | "Core CS"
  | "Interview"
  | "Database"
  | "Revision"
  | "Practice"
  | "Project"
  | "Review"
  | "Buffer";

/** One scheduled task, stored compactly inside the persisted roadmap schedule. */
export type RoadmapTaskRef = {
  /** Item key: `${trackKey}:${itemId}` — status and notes live in `state.items[trackKey][itemId]`. */
  k: string;
  /** Planned minutes. */
  m: number;
  /** Display title captured when the schedule was generated (fallback if the item is renamed). */
  t: string;
  c: TaskCategory;
  /** Optional sub-line (for revision/review tasks this lists the topics to revise). */
  s?: string | undefined;
};

export type HoursProfile = { weekdayMinutes: number; weekendMinutes: number };

/** A generated, persisted roadmap. It is only regenerated on an explicit user request. */
export type RoadmapSchedule = {
  roadmapVersion: string;
  generatedAt: string;
  /** Day number from which this schedule was (re)generated; earlier days are frozen history. */
  rebalancedFromDay: number;
  hours: HoursProfile;
  days: Record<string, RoadmapTaskRef[]>;
};

export type PlanSource = "legacy-migration" | "onboarding" | "restart";

export type PlanConfig = {
  /** 1 = the original fixed six-month plan (kept for existing users). 2 = 180-day roadmap. */
  planVersion: number;
  startDate: string;
  endDate: string;
  totalDays: number;
  source: PlanSource;
  /** ISO instant at which this plan record was created. */
  createdAt: string;
  schedule?: RoadmapSchedule | undefined;
};
