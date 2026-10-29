/**
 * Pure conversion, merge and diff logic for syncing the local store with Supabase.
 *
 * The device's localStorage stays the working copy (the app keeps working offline); the
 * database is the per-account record. Nothing in here touches the network or the browser,
 * so every rule below is covered by unit tests.
 *
 * Merge rules (applied when an account's cloud data is pulled):
 *  - Item progress: per record, the newer `updatedAt` wins; ties keep the local copy.
 *  - Plan, settings, projects: the cloud copy wins unless this device has unsent changes.
 *    That keeps an account's original start date: logging in never regenerates a plan.
 *  - Day logs and tasks: union by key. On a conflict the cloud copy wins unless this device
 *    has unsent changes. A local task the cloud no longer has is dropped only when it had
 *    already been synced (so it was deleted on another device); unsent new tasks are kept.
 */

import { isValidDateKey } from "./date";
import type { PlanConfig } from "./plan-types";
import type { AppState, DayLog, ItemRecord, Project, Settings, Task } from "./store";

// ─── Database row shapes (mirror supabase/migrations) ─────────────────────────

export type UserStateRow = {
  state_version: number;
  plan: PlanConfig | null;
  settings: Settings;
  projects: Project[];
};

export type ItemRow = {
  track_key: string;
  item_id: string;
  status: string;
  notes: string | null;
  record: Omit<ItemRecord, "status" | "notes">;
};

export type DayRow = { day: string; log: DayLog };

export type TaskRow = {
  id: string;
  title: string;
  date: string;
  subject: string;
  category: string;
  priority: Task["priority"];
  done: boolean;
};

export type CloudSnapshot = {
  userState: UserStateRow | null;
  items: ItemRow[];
  days: DayRow[];
  tasks: TaskRow[];
};

/** Rows keyed by their primary key (without user_id) for diffing. */
export type RowSet = {
  userState: UserStateRow;
  items: Map<string, ItemRow>;
  days: Map<string, DayRow>;
  tasks: Map<string, TaskRow>;
};

export const itemKey = (trackKey: string, itemId: string) => `${trackKey}\u0000${itemId}`;

// ─── Conversion ───────────────────────────────────────────────────────────────

export function toRows(state: AppState): RowSet {
  const items = new Map<string, ItemRow>();
  for (const [trackKey, records] of Object.entries(state.items)) {
    for (const [itemId, rec] of Object.entries(records)) {
      const { status, notes, ...rest } = rec;
      items.set(itemKey(trackKey, itemId), {
        track_key: trackKey,
        item_id: itemId,
        status,
        notes: notes ?? null,
        record: rest,
      });
    }
  }
  const days = new Map<string, DayRow>();
  for (const [day, log] of Object.entries(state.days)) {
    if (isValidDateKey(day)) days.set(day, { day, log });
  }
  const tasks = new Map<string, TaskRow>();
  for (const t of state.tasks) {
    // A task with an unreadable date cannot satisfy the table's `date` column; it stays local.
    if (!isValidDateKey(t.date)) continue;
    tasks.set(t.id, {
      id: t.id,
      title: t.title,
      date: t.date,
      subject: t.subject ?? "",
      category: t.category ?? "",
      priority: t.priority === "High" || t.priority === "Low" ? t.priority : "Medium",
      done: Boolean(t.done),
    });
  }
  return {
    userState: {
      state_version: state.version,
      plan: state.plan,
      settings: state.settings,
      projects: state.projects,
    },
    items,
    days,
    tasks,
  };
}

/** Rebuilds the store's raw payload from database rows (run it through `normalize`). */
export function fromSnapshot(snap: CloudSnapshot): Record<string, unknown> | null {
  const empty = !snap.userState && !snap.items.length && !snap.days.length && !snap.tasks.length;
  if (empty) return null;
  const items: Record<string, Record<string, ItemRecord>> = {};
  for (const row of snap.items) {
    const bucket = (items[row.track_key] ??= {});
    bucket[row.item_id] = {
      ...(row.record ?? {}),
      status: row.status as ItemRecord["status"],
      ...(row.notes != null ? { notes: row.notes } : {}),
    };
  }
  const days: Record<string, DayLog> = {};
  for (const row of snap.days) days[row.day] = row.log ?? {};
  return {
    version: snap.userState?.state_version,
    plan: snap.userState?.plan ?? null,
    settings: snap.userState?.settings,
    projects: snap.userState?.projects,
    items,
    days,
    tasks: snap.tasks.map((t) => ({ ...t })),
  };
}

// ─── Merge ────────────────────────────────────────────────────────────────────

export type MergeOptions = {
  /** This device holds changes that never reached the database. */
  pending: boolean;
  /** Task ids this device has seen in the database before. */
  syncedTaskIds: ReadonlySet<string>;
  /** Task ids deleted on this device whose deletion has not been sent yet. */
  deletedTaskIds: ReadonlySet<string>;
};

const newer = (a?: string, b?: string) => (a ?? "") > (b ?? "");

export function mergeStates(local: AppState, cloud: AppState | null, opts: MergeOptions): AppState {
  if (!cloud) return local;
  const { pending } = opts;

  const items: AppState["items"] = {};
  for (const track of new Set([...Object.keys(cloud.items), ...Object.keys(local.items)])) {
    const l = local.items[track] ?? {};
    const c = cloud.items[track] ?? {};
    const merged: Record<string, ItemRecord> = { ...c };
    for (const [id, rec] of Object.entries(l)) {
      const other = c[id];
      if (!other || !newer(other.updatedAt, rec.updatedAt)) merged[id] = rec;
    }
    items[track] = merged;
  }

  const days: AppState["days"] = { ...cloud.days };
  for (const [day, log] of Object.entries(local.days)) {
    if (!days[day] || pending) days[day] = log;
  }

  const cloudTasks = new Map(cloud.tasks.map((t) => [t.id, t]));
  const tasks: Task[] = [];
  const seen = new Set<string>();
  for (const t of local.tasks) {
    seen.add(t.id);
    const c = cloudTasks.get(t.id);
    if (c) tasks.push(pending ? t : c);
    else if (!opts.syncedTaskIds.has(t.id)) tasks.push(t); // new here, not yet sent
  }
  for (const t of cloud.tasks) {
    if (!seen.has(t.id) && !opts.deletedTaskIds.has(t.id)) tasks.push(t);
  }

  const useLocal = pending || !cloud.plan;
  return {
    version: local.version,
    plan: useLocal ? (local.plan ?? cloud.plan) : cloud.plan,
    settings: useLocal ? local.settings : cloud.settings,
    projects: useLocal ? local.projects : cloud.projects,
    items,
    days,
    tasks,
  };
}

// ─── Diff ─────────────────────────────────────────────────────────────────────

export type RowDiff = {
  userState: UserStateRow | null;
  items: ItemRow[];
  days: DayRow[];
  tasks: TaskRow[];
  deletedTaskIds: string[];
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Rows that differ from what the database is known to hold. `base` null = database empty. */
export function diffRows(base: RowSet | null, next: RowSet): RowDiff {
  const changed = <T>(prev: Map<string, T> | undefined, cur: Map<string, T>) =>
    [...cur].filter(([k, v]) => !prev || !same(prev.get(k), v)).map(([, v]) => v);
  return {
    userState: base && same(base.userState, next.userState) ? null : next.userState,
    items: changed(base?.items, next.items),
    days: changed(base?.days, next.days),
    tasks: changed(base?.tasks, next.tasks),
    deletedTaskIds: base ? [...base.tasks.keys()].filter((id) => !next.tasks.has(id)) : [],
  };
}

export function isEmptyDiff(d: RowDiff): boolean {
  return (
    !d.userState && !d.items.length && !d.days.length && !d.tasks.length && !d.deletedTaskIds.length
  );
}

// ─── Per-device sync bookkeeping (localStorage, no user data) ─────────────────

export const SYNC_META_KEY = "sde-planner-cloud-v1";

export type SyncMeta = {
  /** Supabase user id the local data belongs to; absent for data created before sign-in. */
  ownerId?: string | undefined;
  pending: boolean;
  syncedTaskIds: string[];
  deletedTaskIds: string[];
  lastSyncedAt?: string | undefined;
  /** When the pre-sync snapshot of this device's data was uploaded for this owner. */
  backedUpAt?: string | undefined;
};

export function parseSyncMeta(raw: string | null): SyncMeta {
  try {
    const m = raw ? (JSON.parse(raw) as Partial<SyncMeta>) : null;
    if (m && typeof m === "object") {
      return {
        ownerId: typeof m.ownerId === "string" ? m.ownerId : undefined,
        pending: Boolean(m.pending),
        syncedTaskIds: Array.isArray(m.syncedTaskIds) ? m.syncedTaskIds.map(String) : [],
        deletedTaskIds: Array.isArray(m.deletedTaskIds) ? m.deletedTaskIds.map(String) : [],
        lastSyncedAt: typeof m.lastSyncedAt === "string" ? m.lastSyncedAt : undefined,
        backedUpAt: typeof m.backedUpAt === "string" ? m.backedUpAt : undefined,
      };
    }
  } catch {
    /* unreadable bookkeeping only means we treat the data as unsynced */
  }
  return { pending: false, syncedTaskIds: [], deletedTaskIds: [] };
}
