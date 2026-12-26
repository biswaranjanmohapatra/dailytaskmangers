import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "./auth";
import { useCloudSync } from "./cloud";
import {
  FOCUS_KEY,
  FOCUS_SLOT,
  focusLeft,
  focusMinutes,
  parseFocus,
  pauseFocus,
  resumeFocus,
  startFocus,
  type Focus,
} from "./focus";
import { useStore } from "./store";

const read = () => {
  try {
    return parseFocus(localStorage.getItem(FOCUS_KEY));
  } catch {
    return null;
  }
};
const write = (f: Focus | null) => {
  try {
    if (f) localStorage.setItem(FOCUS_KEY, JSON.stringify(f));
    else localStorage.removeItem(FOCUS_KEY);
  } catch {
    // Private mode: the timer lasts until the page is closed.
  }
};

/** The focus timer of the signed-in person, ticking once a second while it is shown. */
export function useFocus() {
  const { state, hydrated, logMinutes } = useStore();
  const { loading, session } = useAuth();
  const { status } = useCloudSync();
  const owner = session?.user.id ?? "";
  // Minutes are only added once this account's own days are loaded.
  const ready =
    hydrated && !loading && !["pulling", "blocked", "signed-out"].includes(status.phase);

  const [focus, setFocus] = useState<Focus | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<{ taskId: string; minutes: number } | null>(null);

  useEffect(() => {
    if (!ready) return;
    const sync = () => {
      const saved = read();
      setNow(Date.now());
      setFocus(saved?.owner === owner ? saved : null);
    };
    sync();
    // Paused or stopped in another tab.
    const onStorage = (e: StorageEvent) => e.key === FOCUS_KEY && sync();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [ready, owner]);

  const running = !!focus && focus.end !== null;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const change = useCallback((next: Focus | null) => {
    write(next);
    setNow(Date.now());
    setFocus(next);
  }, []);

  /** Ends the timer and adds the minutes worked to the day it was started on. */
  const finish = useCallback(() => {
    if (!focus) return;
    // Another tab that ended the same timer has already removed it and saved its minutes.
    const saved = read();
    const mine = saved?.taskId === focus.taskId && saved.day === focus.day;
    const minutes = focusMinutes(focus, Date.now());
    change(null);
    if (!mine || !minutes) return;
    const before = state.days[focus.day]?.minutes?.[FOCUS_SLOT] ?? 0;
    logMinutes(focus.day, FOCUS_SLOT, before + minutes);
    setResult({ taskId: focus.taskId, minutes });
  }, [focus, state.days, logMinutes, change]);

  const left = focus ? focusLeft(focus, now) : 0;
  useEffect(() => {
    if (ready && running && left === 0) finish();
  }, [ready, running, left, finish]);

  return useMemo(
    () => ({
      ready,
      focus,
      running,
      left,
      /** The last finished session, until the person has answered it. */
      result,
      start: (info: Pick<Focus, "day" | "taskId" | "title">, minutes: number) => {
        setResult(null);
        change(startFocus({ ...info, owner }, minutes, Date.now()));
      },
      pause: () => focus && change(pauseFocus(focus, Date.now())),
      resume: () => focus && change(resumeFocus(focus, Date.now())),
      finish,
      dismiss: () => setResult(null),
    }),
    [ready, focus, running, left, result, owner, change, finish],
  );
}
