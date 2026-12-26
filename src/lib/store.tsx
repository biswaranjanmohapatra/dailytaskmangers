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

import { DEFAULT_SLOTS, type HourSlot } from "./plan";
import {
  PLAN_LENGTH_DAYS,
  configurePlan,
  dayNumber,
  isValidDateKey,
  localDateKey,
  planEndFor,
  todayKey,
} from "./date";
import {
  CURRENT_STATE_VERSION,
  STORAGE_KEY as PRIMARY_KEY,
  appendMeta,
  backupBeforeReset,
  isPlanConfig,
  isRoadmapSchedule,
  legacyPlanConfig,
  loadPersisted,
  migrateState,
  persistState,
  type KeyValueStore,
  type LoadErrorCode,
} from "./migrations";
import type { HoursProfile, PlanConfig, PlanSource } from "./plan-types";
import { installDevDiagnostics } from "./storage-diagnostics";
import { DEFAULT_HOURS, ROADMAP_PLAN_VERSION, generateRoadmap, normalizeHours } from "./roadmap";
import { isDoneStatus, type ItemStatus } from "./tracks";
import {
  normalizeName,
  normalizeNotifications,
  normalizeProfiles,
  normalizeStreak,
  type NotificationPrefs,
  type ProfilePrefs,
  type StreakPrefs,
} from "./tracking-prefs";
import type { StreakDay } from "./streak";
import { onClockChange, syncClock } from "./clock";

export const STORAGE_KEY = PRIMARY_KEY;
export const STATE_VERSION = CURRENT_STATE_VERSION;

export type ItemRecord = {
  status: ItemStatus;
  assigned?: string | undefined;
  attempted?: string | undefined;
  completed?: string | undefined;
  attempts?: number | undefined;
  minutes?: number | undefined;
  approach?: string | undefined;
  notes?: string | undefined;
  timeComplexity?: string | undefined;
  spaceComplexity?: string | undefined;
  /** ISO instants; stamped on first write / every write of the record. */
  createdAt?: string | undefined;
  updatedAt?: string | undefined;
};

export type Task = {
  id: string;
  title: string;
  date: string;
  subject: string;
  category: string;
  priority: "Low" | "Medium" | "High";
  done: boolean;
};

export type ProjectStage =
  "Idea" | "Planning" | "Building" | "Testing" | "Deployed" | "Resume Ready";

export const PROJECT_STAGES: ProjectStage[] = [
  "Idea",
  "Planning",
  "Building",
  "Testing",
  "Deployed",
  "Resume Ready",
];

export type Project = {
  id: string;
  name: string;
  stack: string;
  stage: ProjectStage;
  repo?: string | undefined;
  demo?: string | undefined;
  notes?: string | undefined;
};

export type DayLog = {
  /** Minutes studied per hour slot. */
  minutes?: Record<string, number> | undefined;
  /** Self-assessed marks out of 100 for the day. */
  marks?: number | undefined;
  note?: string | undefined;
  /** Whether the day counted towards the streak; written only on the day itself. */
  streak?: StreakDay | undefined;
};

export type Settings = {
  slots: HourSlot[];
  weeklyTargetMinutes: number;
  theme: "light" | "dark";
  /** Absent until first changed; read through the normalize* helpers, which fill in defaults. */
  notifications?: NotificationPrefs | undefined;
  streak?: StreakPrefs | undefined;
  profiles?: ProfilePrefs | undefined;
  /** The name shown to this user; absent until they enter one. */
  displayName?: string | undefined;
};

export type AppState = {
  version: number;
  /** null until a brand-new user has chosen a start date (onboarding). */
  plan: PlanConfig | null;
  items: Record<string, Record<string, ItemRecord>>;
  days: Record<string, DayLog>;
  tasks: Task[];
  projects: Project[];
  settings: Settings;
};

export const DEFAULT_PROJECTS: Project[] = [
  { id: "p1", name: "Project 1", stack: "React + JavaScript", stage: "Idea" },
  { id: "p2", name: "Project 2", stack: "React + REST API", stage: "Idea" },
  { id: "p3", name: "Project 3", stack: "Java + SQL", stage: "Idea" },
  { id: "p4", name: "Project 4", stack: "Full stack", stage: "Idea" },
  { id: "p5", name: "Project 5", stack: "System design build", stage: "Idea" },
  { id: "p6", name: "Capstone", stack: "Full stack + deployment", stage: "Idea" },
];

export function defaultState(): AppState {
  return {
    version: STATE_VERSION,
    plan: null,
    items: {},
    days: {},
    tasks: [],
    projects: DEFAULT_PROJECTS.map((p) => ({ ...p })),
    settings: {
      slots: DEFAULT_SLOTS.map((s) => ({ ...s })),
      weeklyTargetMinutes: 41 * 60,
      theme: "light",
    },
  };
}

/** Study-hour slots scaled so a weekday / weekend adds up to the plan's hours profile. */
export function slotsForHours(hours: HoursProfile): HourSlot[] {
  const weekdayBase = DEFAULT_SLOTS.reduce((n, s) => n + s.weekday, 0);
  const weekendBase = DEFAULT_SLOTS.reduce((n, s) => n + s.weekend, 0);
  const scale = (value: number, base: number, target: number) =>
    Math.round(((value / base) * target) / 5) * 5;
  const slots = DEFAULT_SLOTS.map((s) => ({
    ...s,
    weekday: scale(s.weekday, weekdayBase, hours.weekdayMinutes),
    weekend: scale(s.weekend, weekendBase, hours.weekendMinutes),
  }));
  // Put any rounding remainder on the largest slot so the totals are exact.
  const weekdayGap = hours.weekdayMinutes - slots.reduce((n, s) => n + s.weekday, 0);
  const weekendGap = hours.weekendMinutes - slots.reduce((n, s) => n + s.weekend, 0);
  slots[0] = {
    ...slots[0]!,
    weekday: slots[0]!.weekday + weekdayGap,
    weekend: slots[0]!.weekend + weekendGap,
  };
  return slots;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** True when the payload holds anything the user could have created. */
function hasUserData(input: Partial<AppState>): boolean {
  const items = isObject(input.items) ? Object.values(input.items) : [];
  if (items.some((bucket) => isObject(bucket) && Object.keys(bucket).length > 0)) return true;
  if (isObject(input.days) && Object.keys(input.days).length > 0) return true;
  return Array.isArray(input.tasks) && input.tasks.length > 0;
}

const KNOWN_STATUSES = new Set<string>([
  "Not Started",
  "Attempted",
  "Solved",
  "Revisit",
  "Revision Needed",
  "Learning",
  "Practicing",
  "Completed",
  "Not Practiced",
  "Practiced",
  "Strong",
]);

/**
 * Defensive merge - an empty, partial, or corrupted payload can never crash the app.
 *
 * It is deliberately *preserving*: records for tracks or ids this build does not know about are
 * kept (a newer or older dataset may still need them), and a record with an unrecognised status
 * keeps its notes and dates instead of being dropped.
 */
export function normalize(raw: unknown, now: string = new Date().toISOString()): AppState {
  const base = defaultState();
  if (!isObject(raw)) return base;
  const input = raw as Partial<AppState>;

  const items: AppState["items"] = {};
  if (isObject(input.items)) {
    for (const [trackKey, records] of Object.entries(input.items)) {
      if (!isObject(records)) continue;
      const clean: Record<string, ItemRecord> = {};
      for (const [id, rec] of Object.entries(records)) {
        if (!isObject(rec)) continue;
        const status =
          typeof rec["status"] === "string" && KNOWN_STATUSES.has(rec["status"])
            ? rec["status"]
            : "Not Started";
        clean[id] = { ...(rec as Partial<ItemRecord>), status: status as ItemStatus };
      }
      items[trackKey] = clean;
    }
  }

  const days: AppState["days"] = {};
  if (isObject(input.days)) {
    for (const [key, log] of Object.entries(input.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isObject(log)) continue;
      days[key] = log as DayLog;
    }
  }

  const seenTaskIds = new Set<string>();
  const tasks = (Array.isArray(input.tasks) ? input.tasks : [])
    .filter((t): t is Task => !!t && typeof t.title === "string" && typeof t.id === "string")
    .filter((t) => (seenTaskIds.has(t.id) ? false : (seenTaskIds.add(t.id), true)))
    .map((t) => ({ ...t, done: Boolean(t.done) }));

  const projects =
    Array.isArray(input.projects) && input.projects.length
      ? input.projects.filter((p): p is Project => !!p && typeof p.name === "string")
      : base.projects;

  const displayName = normalizeName(input.settings?.displayName);
  const settings: Settings = {
    slots:
      Array.isArray(input.settings?.slots) && input.settings!.slots.length
        ? input.settings!.slots.filter((s): s is HourSlot => !!s && typeof s.key === "string")
        : base.settings.slots,
    weeklyTargetMinutes:
      typeof input.settings?.weeklyTargetMinutes === "number" &&
      input.settings.weeklyTargetMinutes > 0
        ? input.settings.weeklyTargetMinutes
        : base.settings.weeklyTargetMinutes,
    theme: input.settings?.theme === "dark" ? "dark" : "light",
    ...(input.settings?.notifications
      ? { notifications: normalizeNotifications(input.settings.notifications) }
      : {}),
    ...(input.settings?.streak ? { streak: normalizeStreak(input.settings.streak) } : {}),
    ...(input.settings?.profiles ? { profiles: normalizeProfiles(input.settings.profiles) } : {}),
    ...(displayName ? { displayName } : {}),
  };

  // The plan is never invented for someone who has data: a payload that has progress but no
  // valid plan record keeps the original fixed calendar. Only an empty payload yields no plan.
  let plan: PlanConfig | null = null;
  if (isPlanConfig(input.plan)) {
    const { schedule, ...rest } = input.plan;
    plan = isRoadmapSchedule(schedule) ? { ...rest, schedule } : { ...rest };
  } else if (hasUserData(input)) {
    plan = legacyPlanConfig(now);
  }

  return { version: STATE_VERSION, plan, items, days, tasks, projects, settings };
}

// ─── Storage status ───────────────────────────────────────────────────────────

export type StorageStatus =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "migrated"; applied: string[]; fromVersion: number; backupKey: string }
  | { kind: "unavailable"; message: string }
  | { kind: "save-failed"; message: string }
  | {
      kind: "error";
      code: LoadErrorCode;
      message: string;
      backupKey?: string | undefined;
      /** The untouched original text, so it can be downloaded. */
      raw: string;
      /** False until the user explicitly chooses to continue; nothing is written meanwhile. */
      acknowledged: boolean;
    };

export type ActionResult = { ok: true } | { ok: false; error: string };

type Ctx = {
  state: AppState;
  plan: PlanConfig | null;
  hydrated: boolean;
  lastSaved: string | null;
  storage: StorageStatus;
  /** Today in Asia/Kolkata. Part of the context so screens re-render when the day changes. */
  today: string;
  setItemStatus: (trackKey: string, itemId: string, status: ItemStatus) => void;
  patchItem: (trackKey: string, itemId: string, patch: Partial<ItemRecord>) => void;
  record: (trackKey: string, itemId: string) => ItemRecord | undefined;
  patchDay: (dayKey: string, patch: Partial<DayLog>) => void;
  logMinutes: (dayKey: string, slotKey: string, minutes: number) => void;
  addTask: (task: Omit<Task, "id" | "done">) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  moveTask: (id: string, date: string) => void;
  patchProject: (id: string, patch: Partial<Project>) => void;
  patchSettings: (patch: Partial<Settings>) => void;
  setSlot: (key: string, patch: Partial<HourSlot>) => void;
  /** Validates, backs up, then replaces everything with an imported export. */
  importData: (text: string) => ActionResult;
  /** Backs up first, then clears progress and returns to onboarding. */
  resetState: () => ActionResult;
  /** Backs up the stored copy, then replaces everything with a state merged from the cloud. */
  adoptState: (next: AppState, options?: { backup?: boolean }) => ActionResult;
  /** First-run: pick a start date and daily hours, generate the 180-day roadmap. */
  completeOnboarding: (input: {
    startDate?: string;
    hours?: Partial<HoursProfile>;
  }) => ActionResult;
  /** Regenerates the days after today for new hours; earlier days stay exactly as they were. */
  updateRoadmapHours: (hours: Partial<HoursProfile>) => ActionResult;
  /** Explicit, backed-up switch (or restart) to a fresh 180-day roadmap that keeps all progress. */
  startNewRoadmap: (input: { startDate?: string; hours?: Partial<HoursProfile> }) => ActionResult;
  dismissStorageNotice: () => void;
  recovery: {
    retry: () => void;
    continueWithoutSaving: () => void;
    startFresh: () => ActionResult;
  };
};

// Keep one context instance across hot reloads so provider and consumers always match.
const g = globalThis as unknown as { __sdeStoreCtx?: import("react").Context<Ctx | null> };
const StoreContext = (g.__sdeStoreCtx ??= createContext<Ctx | null>(null));

function browserStorage(): KeyValueStore | null {
  try {
    if (typeof window === "undefined") return null;
    const ls = window.localStorage;
    // Some browsers expose localStorage but throw on access (private mode / blocked cookies).
    ls.getItem(STORAGE_KEY);
    return ls;
  } catch {
    return null;
  }
}

/** Copies the stored payload aside before a risky action. False means "do not proceed". */
function backupBeforeChange(store: KeyValueStore | null, nowIso: string): boolean {
  if (!store) return true; // nothing is stored, so nothing can be lost
  return backupBeforeReset(store, nowIso) !== "failed";
}

/** Keys of every finished item, as `${trackKey}:${itemId}`. */
export function completedKeys(state: AppState): Set<string> {
  const keys = new Set<string>();
  for (const [trackKey, records] of Object.entries(state.items)) {
    for (const [id, rec] of Object.entries(records)) {
      if (isDoneStatus(rec.status)) keys.add(`${trackKey}:${id}`);
    }
  }
  return keys;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => defaultState());
  const [hydrated, setHydrated] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [storage, setStorage] = useState<StorageStatus>({ kind: "loading" });
  const [today, setToday] = useState(() => localDateKey());

  const storeRef = useRef<KeyValueStore | null>(null);
  /** Latest state, so actions can validate synchronously instead of inside an updater. */
  const stateRef = useRef(state);
  stateRef.current = state;
  /** Saving is switched off while the original payload could not be read. */
  const persistEnabled = useRef(true);
  /**
   * States produced by the store's own actions: only these are ever written back. Marking the
   * state itself (not a shared flag) keeps an update made while another one is being saved.
   */
  const unsaved = useRef(new WeakSet<AppState>());

  // Point the calendar at this user's plan *during render*, so every consumer reads the right
  // window in the same pass (the call is idempotent and cheap when nothing changed).
  if (state.plan) configurePlan(state.plan.startDate, state.plan.endDate);

  const update = useCallback((fn: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = fn(prev);
      if (next !== prev) unsaved.current.add(next);
      return next;
    });
  }, []);

  const hydrate = useCallback(() => {
    const store = browserStorage();
    storeRef.current = store;
    const nowIso = new Date().toISOString();
    const result = loadPersisted(store, nowIso);

    if (import.meta.env.DEV && store) installDevDiagnostics(store);

    switch (result.status) {
      case "empty":
        persistEnabled.current = true;
        setState(defaultState());
        setStorage({ kind: "ready" });
        break;
      case "unavailable":
        persistEnabled.current = false;
        setState(defaultState());
        setStorage({ kind: "unavailable", message: result.error });
        break;
      case "ok":
        persistEnabled.current = true;
        setState(normalize(result.state, nowIso));
        setStorage({ kind: "ready" });
        break;
      case "migrated":
        persistEnabled.current = true;
        setState(normalize(result.state, nowIso));
        setStorage({
          kind: "migrated",
          applied: result.applied,
          fromVersion: result.fromVersion,
          backupKey: result.backupKey,
        });
        break;
      case "error":
        // Never overwrite what could not be read: run in memory until the user decides.
        persistEnabled.current = false;
        setState(defaultState());
        setStorage({
          kind: "error",
          code: result.code,
          message: result.error,
          backupKey: result.backupKey,
          raw: result.raw,
          acknowledged: false,
        });
        break;
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Write back only user-driven changes, and only when it is safe to.
  useEffect(() => {
    if (!hydrated || !unsaved.current.has(state) || !persistEnabled.current) return;
    const result = persistState(storeRef.current, state);
    if (result.ok) {
      setLastSaved(new Date().toLocaleTimeString());
      setStorage((s) => (s.kind === "save-failed" ? { kind: "ready" } : s));
    } else {
      setStorage({
        kind: "save-failed",
        message: `${result.error} Your changes are kept in this tab but are not saved.`,
      });
    }
  }, [state, hydrated]);

  // Adopt changes made in another tab (not marked as unsaved, so nothing is echoed back).
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || event.newValue === null || !persistEnabled.current) return;
      try {
        const result = migrateState(JSON.parse(event.newValue), new Date().toISOString());
        if (result.ok) {
          setState(normalize(result.state));
        }
      } catch {
        /* ignore a half-written value; the other tab will write again */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", state.settings.theme === "dark");
  }, [state.settings.theme]);

  // Follow the Asia/Kolkata day: re-read the server time on return, and roll over at midnight.
  useEffect(() => {
    const refresh = () => setToday(localDateKey());
    const onVisible = () => {
      refresh();
      if (document.visibilityState === "visible") void syncClock();
    };
    const off = onClockChange(refresh);
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    void syncClock();
    return () => {
      off();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, []);

  const stamp = () => new Date().toISOString();

  const setItemStatus = useCallback(
    (trackKey: string, itemId: string, status: ItemStatus) => {
      update((prev) => {
        const track = prev.items[trackKey] ?? {};
        const existing = track[itemId];
        if (existing?.status === status) return prev;
        const now = todayKey();
        const at = stamp();
        const done = isDoneStatus(status);
        const next: ItemRecord = {
          ...existing,
          status,
          assigned: existing?.assigned ?? now,
          attempts:
            status === "Not Started"
              ? existing?.attempts
              : (existing?.attempts ?? 0) + (existing?.status === status ? 0 : 1),
          attempted: status === "Not Started" ? existing?.attempted : (existing?.attempted ?? now),
          completed: done ? (existing?.completed ?? now) : undefined,
          createdAt: existing?.createdAt ?? at,
          updatedAt: at,
        };
        return { ...prev, items: { ...prev.items, [trackKey]: { ...track, [itemId]: next } } };
      });
    },
    [update],
  );

  const patchItem = useCallback(
    (trackKey: string, itemId: string, patch: Partial<ItemRecord>) => {
      update((prev) => {
        const track = prev.items[trackKey] ?? {};
        const existing = track[itemId] ?? { status: "Not Started" as ItemStatus };
        const at = stamp();
        return {
          ...prev,
          items: {
            ...prev.items,
            [trackKey]: {
              ...track,
              [itemId]: {
                ...existing,
                ...patch,
                createdAt: existing.createdAt ?? at,
                updatedAt: at,
              },
            },
          },
        };
      });
    },
    [update],
  );

  const patchDay = useCallback(
    (dayKey: string, patch: Partial<DayLog>) => {
      update((prev) => ({
        ...prev,
        days: { ...prev.days, [dayKey]: { ...prev.days[dayKey], ...patch } },
      }));
    },
    [update],
  );

  const logMinutes = useCallback(
    (dayKey: string, slotKey: string, minutes: number) => {
      update((prev) => {
        const day = prev.days[dayKey] ?? {};
        const mins = { ...(day.minutes ?? {}), [slotKey]: Math.max(0, Math.round(minutes)) };
        return { ...prev, days: { ...prev.days, [dayKey]: { ...day, minutes: mins } } };
      });
    },
    [update],
  );

  const addTask = useCallback(
    (task: Omit<Task, "id" | "done">) => {
      update((prev) => ({
        ...prev,
        tasks: [
          ...prev.tasks,
          { ...task, id: `t-${Date.now()}-${prev.tasks.length}`, done: false },
        ],
      }));
    },
    [update],
  );

  const toggleTask = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
    },
    [update],
  );

  const removeTask = useCallback(
    (id: string) => {
      update((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    },
    [update],
  );

  const moveTask = useCallback(
    (id: string, date: string) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, date } : t)),
      }));
    },
    [update],
  );

  const patchProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      update((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
    },
    [update],
  );

  const patchSettings = useCallback(
    (patch: Partial<Settings>) => {
      update((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    },
    [update],
  );

  const setSlot = useCallback(
    (key: string, patch: Partial<HourSlot>) => {
      update((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          slots: prev.settings.slots.map((s) => (s.key === key ? { ...s, ...patch } : s)),
        },
      }));
    },
    [update],
  );

  const importData = useCallback(
    (text: string): ActionResult => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return { ok: false, error: "That file is not valid JSON, so nothing was changed." };
      }
      const result = migrateState(parsed, stamp());
      if (!result.ok) return { ok: false, error: `${result.error} Nothing was changed.` };
      if (!backupBeforeChange(storeRef.current, stamp())) {
        return {
          ok: false,
          error:
            "Could not back up your current data first (storage may be full). Nothing was changed.",
        };
      }
      const next = normalize(result.state, stamp());
      persistEnabled.current = true;
      update(() => next);
      return { ok: true };
    },
    [update],
  );

  const resetState = useCallback((): ActionResult => {
    if (!backupBeforeChange(storeRef.current, stamp())) {
      return {
        ok: false,
        error: "Could not back up your data first (storage may be full), so nothing was reset.",
      };
    }
    persistEnabled.current = true;
    update(() => defaultState());
    return { ok: true };
  }, [update]);

  const adoptState = useCallback(
    (next: AppState, options?: { backup?: boolean }): ActionResult => {
      if (options?.backup !== false && !backupBeforeChange(storeRef.current, stamp())) {
        return {
          ok: false,
          error: "Could not back up the data on this device first, so it was not replaced.",
        };
      }
      persistEnabled.current = true;
      update(() => normalize(next, stamp()));
      return { ok: true };
    },
    [update],
  );

  const buildPlan = (
    prev: AppState,
    input: { startDate?: string; hours?: Partial<HoursProfile> },
    source: PlanSource,
  ): { plan: PlanConfig; slots: HourSlot[] } | { error: string } => {
    const startDate = input.startDate ?? localDateKey();
    if (!isValidDateKey(startDate)) return { error: "Choose a valid start date." };
    const hours = normalizeHours(input.hours ?? DEFAULT_HOURS);
    const now = stamp();
    const schedule = generateRoadmap({ startDate, hours, now, skipKeys: completedKeys(prev) });
    return {
      plan: {
        planVersion: ROADMAP_PLAN_VERSION,
        startDate,
        endDate: planEndFor(startDate, PLAN_LENGTH_DAYS),
        totalDays: PLAN_LENGTH_DAYS,
        source,
        createdAt: now,
        schedule,
      },
      slots: slotsForHours(hours),
    };
  };

  const completeOnboarding = useCallback(
    (input: { startDate?: string; hours?: Partial<HoursProfile> }): ActionResult => {
      const prev = stateRef.current;
      if (prev.plan) return { ok: false, error: "A plan already exists on this device." };
      const built = buildPlan(prev, input, "onboarding");
      if ("error" in built) return { ok: false, error: built.error };
      persistEnabled.current = persistEnabled.current || storeRef.current !== null;
      update((s) => ({ ...s, plan: built.plan, settings: { ...s.settings, slots: built.slots } }));
      return { ok: true };
    },
    [update],
  );

  const startNewRoadmap = useCallback(
    (input: { startDate?: string; hours?: Partial<HoursProfile> }): ActionResult => {
      const prev = stateRef.current;
      const built = buildPlan(prev, input, "restart");
      if ("error" in built) return { ok: false, error: built.error };
      if (!backupBeforeChange(storeRef.current, stamp())) {
        return {
          ok: false,
          error:
            "Could not back up your data first (storage may be full), so the plan was not changed.",
        };
      }
      const store = storeRef.current;
      if (store)
        appendMeta(store, { at: stamp(), kind: "plan", ok: true, id: "start-new-roadmap" });
      update((s) => ({ ...s, plan: built.plan, settings: { ...s.settings, slots: built.slots } }));
      return { ok: true };
    },
    [update],
  );

  const updateRoadmapHours = useCallback(
    (input: Partial<HoursProfile>): ActionResult => {
      const prev = stateRef.current;
      const plan = prev.plan;
      if (!plan?.schedule)
        return { ok: false, error: "Hours can only be rebalanced on the 180-day roadmap." };
      const hours = normalizeHours({ ...plan.schedule.hours, ...input });
      const fromDay = Math.min(plan.totalDays + 1, Math.max(1, dayNumber(todayKey()) + 1));
      const schedule = generateRoadmap({
        startDate: plan.startDate,
        hours,
        now: stamp(),
        previous: plan.schedule,
        fromDay,
        skipKeys: completedKeys(prev),
      });
      update((s) => ({
        ...s,
        plan: s.plan ? { ...s.plan, schedule } : s.plan,
        settings: { ...s.settings, slots: slotsForHours(hours) },
      }));
      return { ok: true };
    },
    [update],
  );

  const dismissStorageNotice = useCallback(() => {
    setStorage((s) => (s.kind === "migrated" || s.kind === "save-failed" ? { kind: "ready" } : s));
  }, []);

  const recovery = useMemo(
    () => ({
      retry: () => {
        setHydrated(false);
        hydrate();
      },
      continueWithoutSaving: () => {
        setStorage((s) => (s.kind === "error" ? { ...s, acknowledged: true } : s));
      },
      startFresh: (): ActionResult => {
        // The unreadable original already sits in a backup key (made when it failed to load);
        // take one more copy now, and refuse if neither copy exists.
        const hadBackup = storage.kind === "error" && !!storage.backupKey;
        const store = storeRef.current;
        const outcome = store ? backupBeforeReset(store, stamp()) : "exists";
        if (outcome === "failed" && !hadBackup) {
          return {
            ok: false,
            error:
              "Could not back up the existing data, so nothing was changed. Download it first.",
          };
        }
        persistEnabled.current = true;
        setStorage({ kind: "ready" });
        update(() => defaultState());
        return { ok: true };
      },
    }),
    [hydrate, update, storage],
  );

  const record = useCallback(
    (trackKey: string, itemId: string) => state.items[trackKey]?.[itemId],
    [state.items],
  );

  const value = useMemo<Ctx>(
    () => ({
      state,
      plan: state.plan,
      hydrated,
      lastSaved,
      storage,
      today,
      setItemStatus,
      patchItem,
      record,
      patchDay,
      logMinutes,
      addTask,
      toggleTask,
      removeTask,
      moveTask,
      patchProject,
      patchSettings,
      setSlot,
      importData,
      resetState,
      adoptState,
      completeOnboarding,
      updateRoadmapHours,
      startNewRoadmap,
      dismissStorageNotice,
      recovery,
    }),
    [
      state,
      hydrated,
      lastSaved,
      storage,
      today,
      setItemStatus,
      patchItem,
      record,
      patchDay,
      logMinutes,
      addTask,
      toggleTask,
      removeTask,
      moveTask,
      patchProject,
      patchSettings,
      setSlot,
      importData,
      resetState,
      adoptState,
      completeOnboarding,
      updateRoadmapHours,
      startNewRoadmap,
      dismissStorageNotice,
      recovery,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
