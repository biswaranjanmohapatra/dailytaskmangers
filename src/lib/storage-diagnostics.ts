/**
 * Development-only diagnostics for the persisted app data.
 *
 * `inspectStorage` reports which keys exist, their sizes, schema versions, a count summary
 * and the migration history. It never returns raw stored values, and any field whose name
 * looks like a credential is replaced with "[redacted]" (the app stores none, this is a guard).
 */

import { BACKUP_PREFIX, META_KEY, STORAGE_KEY, readMeta, type KeyValueStore, type Meta } from "./migrations";

const SENSITIVE_NAME = /pass(word)?|secret|token|api[-_]?key|authorization|credential/i;
const APP_KEY_PREFIX = "sde-planner";

export type KeyReport = {
  key: string;
  kind: "primary" | "meta" | "backup" | "other";
  bytes: number;
};

export type PrimarySummary =
  | { parsed: false; reason: string }
  | {
      parsed: true;
      version: number | null;
      topLevelFields: string[];
      plan: { planVersion: number; startDate: string; endDate: string; source: string } | null;
      counts: {
        trackBuckets: number;
        itemRecords: number;
        dayLogs: number;
        tasks: number;
        projects: number;
      };
    };

export type StorageReport = {
  generatedAt: string;
  keys: KeyReport[];
  primary: PrimarySummary | { parsed: false; reason: "missing" };
  backups: { key: string; version: number | null; parsed: boolean }[];
  meta: Meta;
};

/** Returns a copy of `value` with credential-looking fields masked. Exported for tests. */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = SENSITIVE_NAME.test(k) ? "[redacted]" : redact(v, depth + 1);
  }
  return out;
}

function classify(key: string): KeyReport["kind"] {
  if (key === STORAGE_KEY) return "primary";
  if (key === META_KEY) return "meta";
  if (key.startsWith(BACKUP_PREFIX)) return "backup";
  return "other";
}

function summarise(text: string): PrimarySummary {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { parsed: false, reason: e instanceof Error ? e.message : "invalid JSON" };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { parsed: false, reason: "not an object" };
  }
  const safe = redact(data) as Record<string, unknown>;
  const items = safe["items"] && typeof safe["items"] === "object" ? (safe["items"] as Record<string, unknown>) : {};
  const days = safe["days"] && typeof safe["days"] === "object" ? (safe["days"] as Record<string, unknown>) : {};
  const plan = safe["plan"] && typeof safe["plan"] === "object" ? (safe["plan"] as Record<string, unknown>) : null;
  return {
    parsed: true,
    version: typeof safe["version"] === "number" ? safe["version"] : null,
    topLevelFields: Object.keys(safe).sort(),
    plan: plan
      ? {
          planVersion: Number(plan["planVersion"]),
          startDate: String(plan["startDate"]),
          endDate: String(plan["endDate"]),
          source: String(plan["source"]),
        }
      : null,
    counts: {
      trackBuckets: Object.keys(items).length,
      itemRecords: Object.values(items).reduce<number>(
        (n, bucket) => n + (bucket && typeof bucket === "object" ? Object.keys(bucket).length : 0),
        0,
      ),
      dayLogs: Object.keys(days).length,
      tasks: Array.isArray(safe["tasks"]) ? safe["tasks"].length : 0,
      projects: Array.isArray(safe["projects"]) ? safe["projects"].length : 0,
    },
  };
}

export function inspectStorage(store: KeyValueStore, nowIso: string): StorageReport {
  const keys: KeyReport[] = [];
  const backups: StorageReport["backups"] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (!key || !key.startsWith(APP_KEY_PREFIX)) continue;
    const text = store.getItem(key) ?? "";
    const kind = classify(key);
    keys.push({ key, kind, bytes: text.length * 2 });
    if (kind === "backup") {
      const s = summarise(text);
      backups.push({
        key,
        parsed: s.parsed,
        version: s.parsed ? s.version : null,
      });
    }
  }
  const primaryText = store.getItem(STORAGE_KEY);
  return {
    generatedAt: nowIso,
    keys: keys.sort((a, b) => a.key.localeCompare(b.key)),
    primary: primaryText === null ? { parsed: false, reason: "missing" } : summarise(primaryText),
    backups,
    meta: readMeta(store),
  };
}

/** Installs `window.__sdeStorage.inspect()` for the browser console. Call only in dev builds. */
export function installDevDiagnostics(store: KeyValueStore): void {
  if (typeof window === "undefined") return;
  (window as unknown as { __sdeStorage?: unknown }).__sdeStorage = {
    inspect: () => inspectStorage(store, new Date().toISOString()),
  };
}
