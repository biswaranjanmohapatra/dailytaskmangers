/**
 * Keeps the signed-in account's database rows in step with the local store.
 *
 * Order of operations for a sign-in on this device:
 *   1. Pull every row of the account (RLS limits reads to the user's own rows).
 *   2. If the local data has never been tied to an account, back it up (localStorage copy +
 *      a snapshot row in `local_backups`) and claim it for this account.
 *      If it belongs to a *different* account, back it up and switch to this account's data.
 *   3. Merge (see cloud-sync.ts), then push whatever the database is missing.
 * After that, every local change is pushed shortly after it happens. A failed push leaves the
 * change in localStorage, marks the device as "pending", and is retried - nothing is dropped.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "./auth";
import {
  SYNC_META_KEY,
  diffRows,
  fromSnapshot,
  isEmptyDiff,
  mergeStates,
  parseSyncMeta,
  toRows,
  type CloudSnapshot,
  type DayRow,
  type ItemRow,
  type RowSet,
  type SyncMeta,
  type TaskRow,
  type UserStateRow,
} from "./cloud-sync";
import { STORAGE_KEY, backupBeforeReset } from "./migrations";
import { defaultState, normalize, useStore } from "./store";
import { getSupabase } from "./supabase";

export type SyncPhase =
  | "disabled" // Supabase not configured: device-only mode
  | "signed-out"
  | "pulling" // first load for this account
  | "synced"
  | "saving"
  | "pending" // local changes not yet in the database (offline / error); will retry
  | "blocked"; // cannot safely show data (another account's data is on this device and we are offline)

export type SyncStatus = {
  phase: SyncPhase;
  message?: string | undefined;
  lastSyncedAt?: string | undefined;
};

type CloudCtx = { status: SyncStatus; retry: () => void };

const CloudContext = createContext<CloudCtx | null>(null);

const PAGE = 1000;
const CHUNK = 500;
const PUSH_DELAY_MS = 1200;
const RETRY_MS = 30_000;

function localStore(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readMeta(): SyncMeta {
  try {
    return parseSyncMeta(localStore()?.getItem(SYNC_META_KEY) ?? null);
  } catch {
    return parseSyncMeta(null);
  }
}

function writeMeta(meta: SyncMeta): void {
  try {
    localStore()?.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    /* bookkeeping only; a lost write means the next load re-sends everything (idempotent) */
  }
}

async function fetchAll<T>(sb: SupabaseClient, table: string, columns: string, uid: string) {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from(table)
      .select(columns)
      .eq("user_id", uid)
      .range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data as T[]));
    if (!data || data.length < PAGE) return out;
  }
}

async function fetchSnapshot(sb: SupabaseClient, uid: string): Promise<CloudSnapshot> {
  const [userState, items, days, tasks] = await Promise.all([
    fetchAll<UserStateRow>(sb, "user_state", "state_version, plan, settings, projects", uid),
    fetchAll<ItemRow>(sb, "item_progress", "track_key, item_id, status, notes, record", uid),
    fetchAll<DayRow>(sb, "day_logs", "day, log", uid),
    fetchAll<TaskRow>(sb, "tasks", "id, title, date, subject, category, priority, done", uid),
  ]);
  return { userState: userState[0] ?? null, items, days, tasks };
}

async function upsertChunks(
  sb: SupabaseClient,
  table: string,
  rows: object[],
  uid: string,
  onConflict: string,
) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const batch = rows.slice(i, i + CHUNK).map((r) => ({ ...r, user_id: uid }));
    const { error } = await sb.from(table).upsert(batch, { onConflict });
    if (error) throw error;
  }
}

const message = (e: unknown) =>
  e instanceof Error
    ? e.message
    : typeof e === "object" && e && "message" in e
      ? String(e.message)
      : String(e);

export function CloudSyncProvider({ children }: { children: ReactNode }) {
  const { enabled, user, loading } = useAuth();
  const { state, hydrated, storage, adoptState } = useStore();
  const [status, setStatus] = useState<SyncStatus>({ phase: enabled ? "pulling" : "disabled" });
  const [attempt, setAttempt] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;
  /** Rows the database is known to hold for the current account; null = nothing yet. */
  const baseline = useRef<RowSet | null>(null);
  /** Account whose initial pull has finished; pushes only run for it. */
  const readyFor = useRef<string | null>(null);
  const pushing = useRef(false);
  const pushAgain = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The initial pull failed; edits made meanwhile must win when it finally succeeds. */
  const offline = useRef(false);

  const uid = user?.id ?? null;
  const storageBlocked = storage.kind === "error" && !storage.acknowledged;

  const push = useCallback(async () => {
    const sb = getSupabase();
    const account = readyFor.current;
    if (!sb || !account) return;
    if (pushing.current) {
      pushAgain.current = true;
      return;
    }
    const rows = toRows(stateRef.current);
    const diff = diffRows(baseline.current, rows);
    const meta = readMeta();
    if (isEmptyDiff(diff)) {
      if (meta.pending) writeMeta({ ...meta, pending: false });
      setStatus((s) =>
        s.phase === "synced" ? s : { phase: "synced", lastSyncedAt: meta.lastSyncedAt },
      );
      return;
    }
    pushing.current = true;
    // Mark first, so a crash or closed tab mid-push is retried on the next load.
    writeMeta({
      ...meta,
      ownerId: account,
      pending: true,
      deletedTaskIds: [...new Set([...meta.deletedTaskIds, ...diff.deletedTaskIds])],
    });
    setStatus({ phase: "saving" });
    try {
      if (diff.userState)
        await upsertChunks(sb, "user_state", [diff.userState], account, "user_id");
      await upsertChunks(sb, "item_progress", diff.items, account, "user_id,track_key,item_id");
      await upsertChunks(sb, "day_logs", diff.days, account, "user_id,day");
      await upsertChunks(sb, "tasks", diff.tasks, account, "user_id,id");
      if (diff.deletedTaskIds.length) {
        const { error } = await sb
          .from("tasks")
          .delete()
          .eq("user_id", account)
          .in("id", diff.deletedTaskIds);
        if (error) throw error;
      }
      if (readyFor.current !== account) return; // signed out meanwhile
      baseline.current = rows;
      const at = new Date().toISOString();
      writeMeta({
        ...readMeta(),
        ownerId: account,
        pending: false,
        deletedTaskIds: [],
        syncedTaskIds: [...rows.tasks.keys()],
        lastSyncedAt: at,
      });
      setStatus({ phase: "synced", lastSyncedAt: at });
    } catch (e) {
      setStatus({
        phase: "pending",
        message: `Not synced yet - your changes are saved on this device and will be retried. (${message(e)})`,
      });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void push(), RETRY_MS);
    } finally {
      pushing.current = false;
      if (pushAgain.current) {
        pushAgain.current = false;
        void push();
      }
    }
  }, []);

  // Initial pull + merge for each signed-in account.
  useEffect(() => {
    if (!enabled) {
      setStatus({ phase: "disabled" });
      return;
    }
    if (loading || !hydrated || storageBlocked) return;
    if (!uid) {
      readyFor.current = null;
      baseline.current = null;
      setStatus({ phase: "signed-out" });
      return;
    }
    if (readyFor.current === uid) return;
    const sb = getSupabase();
    if (!sb) return;

    let cancelled = false;
    setStatus({ phase: "pulling" });
    (async () => {
      const meta = readMeta();
      const local = stateRef.current;
      const ls = localStore();
      const foreign = !!meta.ownerId && meta.ownerId !== uid;
      let snap: CloudSnapshot;
      try {
        snap = await fetchSnapshot(sb, uid);
      } catch (e) {
        if (cancelled) return;
        if (foreign) {
          setStatus({
            phase: "blocked",
            message: `Could not reach the server to load this account (${message(e)}). This device holds another account's data, so it is not shown.`,
          });
          return;
        }
        // Offline with our own (or unclaimed) data: keep working locally and pull again later.
        // Nothing is pushed before a successful pull, so stale data never overwrites the cloud.
        offline.current = true;
        setStatus({
          phase: "pending",
          message: `Working offline - changes are saved on this device and will sync later. (${message(e)})`,
        });
        timer.current = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
        return;
      }
      if (cancelled) return;
      offline.current = false;

      const cloudRaw = fromSnapshot(snap);
      const cloud = cloudRaw ? normalize(cloudRaw) : null;
      let next = local;
      let nextMeta: SyncMeta;

      if (foreign) {
        // Another account's progress is on this device: keep it in a backup, show this account's.
        next = cloud ?? defaultState();
        nextMeta = { ownerId: uid, pending: false, syncedTaskIds: [], deletedTaskIds: [] };
      } else {
        if (!meta.ownerId || !meta.backedUpAt) {
          // First sync of this device's data: keep a copy locally and in the account.
          const raw = ls?.getItem(STORAGE_KEY) ?? null;
          if (ls) backupBeforeReset(ls, new Date().toISOString());
          if (raw) {
            const { error } = await sb
              .from("local_backups")
              .insert({ user_id: uid, source: "pre-sync", payload: JSON.parse(raw) });
            if (error) console.warn("Cloud backup of local data failed:", error.message);
          }
          meta.backedUpAt = new Date().toISOString();
        }
        next = mergeStates(local, cloud, {
          pending: !!meta.ownerId && meta.pending,
          syncedTaskIds: new Set(meta.syncedTaskIds),
          deletedTaskIds: new Set(meta.deletedTaskIds),
        });
        nextMeta = { ...meta, ownerId: uid, syncedTaskIds: snap.tasks.map((t) => t.id) };
      }
      if (cancelled) return;

      if (JSON.stringify(next) !== JSON.stringify(local)) {
        const result = adoptState(next);
        if (!result.ok) {
          setStatus({ phase: "pending", message: result.error });
          return;
        }
        stateRef.current = next;
      }
      baseline.current = cloud ? toRows(cloud) : null;
      writeMeta(nextMeta);
      readyFor.current = uid;
      setStatus({ phase: "synced", lastSyncedAt: meta.lastSyncedAt });
      void push();
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, loading, hydrated, storageBlocked, uid, attempt, adoptState, push]);

  // Push local changes shortly after they happen.
  useEffect(() => {
    if (uid && readyFor.current !== uid && offline.current) {
      const meta = readMeta();
      if (!meta.pending && meta.ownerId === uid) writeMeta({ ...meta, pending: true });
      return;
    }
    if (!uid || readyFor.current !== uid) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void push(), PUSH_DELAY_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state, uid, push]);

  const retry = useCallback(() => {
    if (readyFor.current) void push();
    else setAttempt((n) => n + 1);
  }, [push]);

  // Coming back to the tab or app: pick up what was done on another device in the meantime.
  // Skipped while this device still has unsent changes; the merge never deletes unsent work.
  const refreshing = useRef(false);
  const refresh = useCallback(async () => {
    const sb = getSupabase();
    const account = readyFor.current;
    if (!sb || !account || refreshing.current || pushing.current) return;
    if (!isEmptyDiff(diffRows(baseline.current, toRows(stateRef.current)))) return;
    refreshing.current = true;
    try {
      const snap = await fetchSnapshot(sb, account);
      const local = stateRef.current;
      const changedHere = !isEmptyDiff(diffRows(baseline.current, toRows(local)));
      if (readyFor.current !== account || pushing.current || changedHere) return;
      const raw = fromSnapshot(snap);
      if (!raw) return;
      const cloud = normalize(raw);
      const meta = readMeta();
      const next = mergeStates(local, cloud, {
        pending: false,
        syncedTaskIds: new Set(meta.syncedTaskIds),
        deletedTaskIds: new Set(meta.deletedTaskIds),
      });
      baseline.current = toRows(cloud);
      writeMeta({ ...meta, syncedTaskIds: snap.tasks.map((t) => t.id) });
      if (JSON.stringify(next) !== JSON.stringify(local)) {
        stateRef.current = next;
        adoptState(next, { backup: false });
      }
    } catch {
      /* offline: the next return or edit tries again */
    } finally {
      refreshing.current = false;
    }
  }, [adoptState]);

  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 15_000) void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [refresh]);

  // Retry as soon as the connection comes back.
  useEffect(() => {
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [retry]);

  const value = useMemo(() => ({ status, retry }), [status, retry]);
  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>;
}

export function useCloudSync(): CloudCtx {
  const ctx = useContext(CloudContext);
  if (!ctx) throw new Error("useCloudSync must be used inside CloudSyncProvider");
  return ctx;
}
