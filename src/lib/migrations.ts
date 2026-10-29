/**
 * Versioned, idempotent, non-destructive persistence layer.
 *
 * Rules this module enforces:
 *  - The primary key (`sde-planner-v1`) is never cleared, and is only ever overwritten with a
 *    payload that was derived from it (migration) after a backup copy of the original exists.
 *  - A payload that cannot be parsed or migrated is left exactly as it is; a copy is stashed
 *    under a backup key and the caller is told so it can show a recoverable error.
 *  - Migrations are pure functions of the stored object and can be re-run safely.
 *  - Nothing here reads, writes or logs passwords or secrets (the app never stores any).
 *
 * This file has no browser dependencies: callers pass in a Storage-like object.
 */

import { LEGACY_END_DATE, LEGACY_START_DATE, diffDays, isValidDateKey } from "./date";
import type { PlanConfig, RoadmapSchedule } from "./plan-types";

export const STORAGE_KEY = "sde-planner-v1";
export const META_KEY = "sde-planner-meta";
export const BACKUP_PREFIX = "sde-planner-v1.backup";
/** Schema version written by this build. v1 = original payload, v2 = adds `plan`. */
export const CURRENT_STATE_VERSION = 2;
const MAX_META_ENTRIES = 60;
const MAX_PRE_RESET_BACKUPS = 3;

/** The subset of the Web Storage API this module needs. `window.localStorage` satisfies it. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

// ─── Plan config validation ───────────────────────────────────────────────────

export function isPlanConfig(value: unknown): value is PlanConfig {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p["planVersion"] === "number" &&
    isValidDateKey(p["startDate"]) &&
    isValidDateKey(p["endDate"]) &&
    (p["endDate"] as string) >= (p["startDate"] as string) &&
    typeof p["totalDays"] === "number" &&
    typeof p["createdAt"] === "string"
  );
}

/** True when `value` has the shape of a persisted roadmap (days keyed by date, each a task list). */
export function isRoadmapSchedule(value: unknown): value is RoadmapSchedule {
  if (!value || typeof value !== "object") return false;
  const s = value as Record<string, unknown>;
  if (typeof s["roadmapVersion"] !== "string" || !s["hours"] || typeof s["hours"] !== "object") {
    return false;
  }
  const days = s["days"];
  if (!days || typeof days !== "object" || Array.isArray(days)) return false;
  for (const refs of Object.values(days as Record<string, unknown>)) {
    if (!Array.isArray(refs)) return false;
    for (const ref of refs) {
      if (!ref || typeof ref !== "object") return false;
      const r = ref as Record<string, unknown>;
      if (typeof r["k"] !== "string" || typeof r["t"] !== "string" || typeof r["m"] !== "number") {
        return false;
      }
    }
  }
  return true;
}

/** The fixed 28 Sep 2026 -> 28 Mar 2027 calendar every pre-onboarding version of the app used. */
export function legacyPlanConfig(now: string): PlanConfig {
  return {
    planVersion: 1,
    startDate: LEGACY_START_DATE,
    endDate: LEGACY_END_DATE,
    totalDays: diffDays(LEGACY_START_DATE, LEGACY_END_DATE) + 1,
    source: "legacy-migration",
    createdAt: now,
  };
}

// ─── Migration steps ──────────────────────────────────────────────────────────

export type MigrationContext = { now: string };

export type MigrationStep = {
  id: string;
  from: number;
  to: number;
  run: (state: Record<string, unknown>, ctx: MigrationContext) => Record<string, unknown>;
};

export const MIGRATIONS: MigrationStep[] = [
  {
    // v1 -> v2: pin the plan window into the saved data. Everything that already exists on
    // the user's device was created under the fixed 28 Sep 2026 -> 28 Mar 2027 calendar, so
    // that window (and therefore the user's original start date) is recorded as-is.
    id: "2026-10-add-plan-config",
    from: 1,
    to: 2,
    run: (state, { now }) => {
      if (isPlanConfig(state["plan"])) return { ...state };
      return { ...state, plan: legacyPlanConfig(now) };
    },
  },
];

export type MigrationResult =
  | {
      ok: true;
      state: Record<string, unknown>;
      fromVersion: number;
      toVersion: number;
      applied: string[];
    }
  | {
      ok: false;
      code: "not-object" | "newer-version" | "step-failed";
      error: string;
      fromVersion: number;
    };

export function detectVersion(raw: Record<string, unknown>): number {
  const v = raw["version"];
  return typeof v === "number" && Number.isInteger(v) && v >= 1 ? v : 1;
}

/** Pure: never mutates `raw`. Running it on an already-current payload is a no-op. */
export function migrateState(raw: unknown, now: string): MigrationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, code: "not-object", error: "Saved data is not an object.", fromVersion: 0 };
  }
  const fromVersion = detectVersion(raw as Record<string, unknown>);
  if (fromVersion > CURRENT_STATE_VERSION) {
    return {
      ok: false,
      code: "newer-version",
      error: `Saved data is schema v${fromVersion}, but this build only understands up to v${CURRENT_STATE_VERSION}.`,
      fromVersion,
    };
  }
  let state: Record<string, unknown> = { ...(raw as Record<string, unknown>) };
  let version = fromVersion;
  const applied: string[] = [];
  try {
    while (version < CURRENT_STATE_VERSION) {
      const step = MIGRATIONS.find((m) => m.from === version);
      if (!step) throw new Error(`No migration step from schema v${version}.`);
      state = step.run(state, { now });
      state["version"] = step.to;
      version = step.to;
      applied.push(step.id);
    }
  } catch (e) {
    return {
      ok: false,
      code: "step-failed",
      error: e instanceof Error ? e.message : String(e),
      fromVersion,
    };
  }
  return { ok: true, state, fromVersion, toVersion: version, applied };
}

// ─── Migration log (no user data) ─────────────────────────────────────────────

export type MetaEntry = {
  at: string;
  kind: "migration" | "load-error" | "backup" | "reset" | "recovery" | "plan";
  ok: boolean;
  id?: string | undefined;
  fromVersion?: number | undefined;
  toVersion?: number | undefined;
  detail?: string | undefined;
};

export type Meta = { schema: 1; history: MetaEntry[] };

export function readMeta(store: KeyValueStore): Meta {
  try {
    const raw = store.getItem(META_KEY);
    if (!raw) return { schema: 1, history: [] };
    const parsed = JSON.parse(raw) as Partial<Meta> | null;
    if (parsed && Array.isArray(parsed.history)) return { schema: 1, history: parsed.history };
  } catch {
    /* ignore — the log is advisory */
  }
  return { schema: 1, history: [] };
}

export function appendMeta(store: KeyValueStore, entry: MetaEntry): void {
  try {
    const meta = readMeta(store);
    meta.history.push(entry);
    if (meta.history.length > MAX_META_ENTRIES) {
      meta.history.splice(0, meta.history.length - MAX_META_ENTRIES);
    }
    store.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    /* quota or access errors must never break the app */
  }
}

// ─── Backups ──────────────────────────────────────────────────────────────────

function stamp(nowIso: string): string {
  return nowIso.replace(/[^0-9]/g, "").slice(0, 14);
}

/** Small non-cryptographic hash, only used to avoid writing the same corrupt copy twice. */
function fingerprint(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `${text.length.toString(36)}-${(h >>> 0).toString(36)}`;
}

export type BackupOutcome = "created" | "exists" | "failed";

/** Writes `value` to `key` unless a backup is already there (the earliest backup wins). */
export function createBackup(store: KeyValueStore, key: string, value: string): BackupOutcome {
  try {
    if (store.getItem(key) !== null) return "exists";
    store.setItem(key, value);
    return store.getItem(key) === value ? "created" : "failed";
  } catch {
    return "failed";
  }
}

export function listBackupKeys(store: KeyValueStore): string[] {
  const keys: string[] = [];
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.startsWith(BACKUP_PREFIX)) keys.push(k);
    }
  } catch {
    /* ignore */
  }
  return keys.sort();
}

/** Back up the current payload before an explicit user reset; prune only old pre-reset copies. */
export function backupBeforeReset(store: KeyValueStore, nowIso: string): BackupOutcome {
  let raw: string | null = null;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch {
    return "failed";
  }
  if (raw === null) return "exists";
  const outcome = createBackup(store, `${BACKUP_PREFIX}.pre-reset.${stamp(nowIso)}`, raw);
  if (outcome === "created") {
    const resetKeys = listBackupKeys(store).filter((k) => k.startsWith(`${BACKUP_PREFIX}.pre-reset.`));
    for (const old of resetKeys.slice(0, Math.max(0, resetKeys.length - MAX_PRE_RESET_BACKUPS))) {
      try {
        store.removeItem(old);
      } catch {
        /* ignore */
      }
    }
  }
  appendMeta(store, { at: nowIso, kind: "backup", ok: outcome !== "failed", id: "pre-reset" });
  return outcome;
}

// ─── Load ─────────────────────────────────────────────────────────────────────

export type LoadErrorCode =
  | "corrupt"
  | "migration-failed"
  | "newer-version"
  | "backup-failed"
  | "write-failed";

export type LoadResult =
  | { status: "empty" }
  | { status: "unavailable"; error: string }
  | { status: "ok"; state: Record<string, unknown> }
  | {
      status: "migrated";
      state: Record<string, unknown>;
      applied: string[];
      fromVersion: number;
      backupKey: string;
    }
  | {
      status: "error";
      code: LoadErrorCode;
      error: string;
      /** Where a copy of the untouched original was stashed, if that succeeded. */
      backupKey?: string | undefined;
      /** The untouched original text, so the UI can offer a download. */
      raw: string;
    };

/** Read, validate, back up and (if needed) migrate the saved payload. Never throws. */
export function loadPersisted(store: KeyValueStore | null, nowIso: string): LoadResult {
  if (!store) return { status: "unavailable", error: "Browser storage is not available." };

  let raw: string | null;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch (e) {
    return { status: "unavailable", error: e instanceof Error ? e.message : String(e) };
  }
  if (raw === null) return { status: "empty" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    const backupKey = `${BACKUP_PREFIX}.corrupt.${fingerprint(raw)}`;
    const outcome = createBackup(store, backupKey, raw);
    appendMeta(store, {
      at: nowIso,
      kind: "load-error",
      ok: false,
      id: "corrupt",
      detail: e instanceof Error ? e.message : String(e),
    });
    return {
      status: "error",
      code: "corrupt",
      error: "Your saved data could not be read (it is not valid JSON). The original was left untouched.",
      backupKey: outcome === "failed" ? undefined : backupKey,
      raw,
    };
  }

  const result = migrateState(parsed, nowIso);
  if (!result.ok) {
    const backupKey = `${BACKUP_PREFIX}.unreadable.${fingerprint(raw)}`;
    const outcome = createBackup(store, backupKey, raw);
    appendMeta(store, {
      at: nowIso,
      kind: "load-error",
      ok: false,
      id: result.code,
      fromVersion: result.fromVersion,
      detail: result.error,
    });
    return {
      status: "error",
      code: result.code === "newer-version" ? "newer-version" : "migration-failed",
      error: `${result.error} The original was left untouched.`,
      backupKey: outcome === "failed" ? undefined : backupKey,
      raw,
    };
  }

  if (result.applied.length === 0) return { status: "ok", state: result.state };

  // A migration is needed: back up the original FIRST (earliest backup for a version wins).
  const backupKey = `${BACKUP_PREFIX}.v${result.fromVersion}`;
  const backup = createBackup(store, backupKey, raw);
  if (backup === "failed") {
    appendMeta(store, {
      at: nowIso,
      kind: "migration",
      ok: false,
      id: "backup-failed",
      fromVersion: result.fromVersion,
    });
    return {
      status: "error",
      code: "backup-failed",
      error:
        "A backup of your data could not be created (browser storage may be full), so the upgrade was not applied. The original was left untouched.",
      raw,
    };
  }

  // Persist the migrated payload (pins the plan window), verify it, and roll back if it differs.
  const migratedText = JSON.stringify(result.state);
  try {
    store.setItem(STORAGE_KEY, migratedText);
    if (store.getItem(STORAGE_KEY) !== migratedText) throw new Error("Write verification failed.");
  } catch (e) {
    try {
      store.setItem(STORAGE_KEY, raw);
    } catch {
      /* the backup copy still holds the original */
    }
    appendMeta(store, {
      at: nowIso,
      kind: "migration",
      ok: false,
      id: "write-failed",
      fromVersion: result.fromVersion,
      detail: e instanceof Error ? e.message : String(e),
    });
    return {
      status: "error",
      code: "write-failed",
      error: "The upgraded data could not be saved. The original was restored.",
      backupKey,
      raw,
    };
  }

  for (const id of result.applied) {
    appendMeta(store, {
      at: nowIso,
      kind: "migration",
      ok: true,
      id,
      fromVersion: result.fromVersion,
      toVersion: result.toVersion,
    });
  }
  return {
    status: "migrated",
    state: result.state,
    applied: result.applied,
    fromVersion: result.fromVersion,
    backupKey,
  };
}

// ─── Save ─────────────────────────────────────────────────────────────────────

export function persistState(
  store: KeyValueStore | null,
  state: unknown,
): { ok: true } | { ok: false; error: string } {
  if (!store) return { ok: false, error: "Browser storage is not available." };
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
