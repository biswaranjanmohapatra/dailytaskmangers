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
import { todayKey } from "./date";
import { TRACKS, type ItemStatus } from "./tracks";

export const STORAGE_KEY = "sde-planner-v1";
export const STATE_VERSION = 1;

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
};

export type Settings = {
  slots: HourSlot[];
  weeklyTargetMinutes: number;
  theme: "light" | "dark";
};

export type AppState = {
  version: number;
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

/** Defensive merge — an empty, partial, or corrupted payload can never crash the app. */
export function normalize(raw: unknown): AppState {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Partial<AppState>;
  const trackKeys = new Set(TRACKS.map((t) => t.key));

  const items: AppState["items"] = {};
  if (input.items && typeof input.items === "object") {
    for (const [trackKey, records] of Object.entries(input.items)) {
      if (!trackKeys.has(trackKey) || !records || typeof records !== "object") continue;
      const ids = new Set(TRACKS.find((t) => t.key === trackKey)!.items.map((i) => i.id));
      const clean: Record<string, ItemRecord> = {};
      for (const [id, rec] of Object.entries(records as Record<string, ItemRecord>)) {
        if (!ids.has(id) || !rec || typeof rec !== "object" || typeof rec.status !== "string")
          continue;
        clean[id] = rec;
      }
      items[trackKey] = clean;
    }
  }

  const days: AppState["days"] = {};
  if (input.days && typeof input.days === "object") {
    for (const [key, log] of Object.entries(input.days as Record<string, DayLog>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !log || typeof log !== "object") continue;
      days[key] = log;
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
  };

  return { version: STATE_VERSION, items, days, tasks, projects, settings };
}

type Ctx = {
  state: AppState;
  hydrated: boolean;
  lastSaved: string | null;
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
  replaceState: (next: AppState) => void;
  resetState: () => void;
};

// Keep one context instance across hot reloads so provider and consumers always match.
const g = globalThis as unknown as { __sdeStoreCtx?: import("react").Context<Ctx | null> };
const StoreContext = (g.__sdeStoreCtx ??= createContext<Ctx | null>(null));

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => defaultState());
  const [hydrated, setHydrated] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const skipSave = useRef(true);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setState(normalize(JSON.parse(raw)));
    } catch {
      /* corrupted payload — keep the empty default state */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setLastSaved(new Date().toLocaleTimeString());
    } catch {
      /* storage full or unavailable — the session keeps working in memory */
    }
  }, [state, hydrated]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", state.settings.theme === "dark");
  }, [state.settings.theme]);

  const setItemStatus = useCallback((trackKey: string, itemId: string, status: ItemStatus) => {
    setState((prev) => {
      const track = prev.items[trackKey] ?? {};
      const existing = track[itemId];
      if (existing?.status === status) return prev;
      const now = todayKey(new Date());
      const done = status === "Solved" || status === "Completed" || status === "Strong";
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
      };
      return { ...prev, items: { ...prev.items, [trackKey]: { ...track, [itemId]: next } } };
    });
  }, []);

  const patchItem = useCallback((trackKey: string, itemId: string, patch: Partial<ItemRecord>) => {
    setState((prev) => {
      const track = prev.items[trackKey] ?? {};
      const existing = track[itemId] ?? { status: "Not Started" as ItemStatus };
      return {
        ...prev,
        items: { ...prev.items, [trackKey]: { ...track, [itemId]: { ...existing, ...patch } } },
      };
    });
  }, []);

  const patchDay = useCallback((dayKey: string, patch: Partial<DayLog>) => {
    setState((prev) => ({
      ...prev,
      days: { ...prev.days, [dayKey]: { ...prev.days[dayKey], ...patch } },
    }));
  }, []);

  const logMinutes = useCallback((dayKey: string, slotKey: string, minutes: number) => {
    setState((prev) => {
      const day = prev.days[dayKey] ?? {};
      const mins = { ...(day.minutes ?? {}), [slotKey]: Math.max(0, Math.round(minutes)) };
      return { ...prev, days: { ...prev.days, [dayKey]: { ...day, minutes: mins } } };
    });
  }, []);

  const addTask = useCallback((task: Omit<Task, "id" | "done">) => {
    setState((prev) => ({
      ...prev,
      tasks: [...prev.tasks, { ...task, id: `t-${Date.now()}-${prev.tasks.length}`, done: false }],
    }));
  }, []);

  const toggleTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  }, []);

  const removeTask = useCallback((id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
  }, []);

  const moveTask = useCallback((id: string, date: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, date } : t)),
    }));
  }, []);

  const patchProject = useCallback((id: string, patch: Partial<Project>) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const setSlot = useCallback((key: string, patch: Partial<HourSlot>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        slots: prev.settings.slots.map((s) => (s.key === key ? { ...s, ...patch } : s)),
      },
    }));
  }, []);

  const replaceState = useCallback((next: AppState) => setState(normalize(next)), []);
  const resetState = useCallback(() => setState(defaultState()), []);

  const record = useCallback(
    (trackKey: string, itemId: string) => state.items[trackKey]?.[itemId],
    [state.items],
  );

  const value = useMemo<Ctx>(
    () => ({
      state,
      hydrated,
      lastSaved,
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
      replaceState,
      resetState,
    }),
    [
      state,
      hydrated,
      lastSaved,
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
      replaceState,
      resetState,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
