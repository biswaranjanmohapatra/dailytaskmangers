import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { OPEN_PATH_EVENT, android, isAndroidApp } from "@/lib/android";
import { useAuth } from "@/lib/auth";
import { useCloudSync } from "@/lib/cloud";
import { buildReminderSnapshot } from "@/lib/reminder-snapshot";
import { useStore } from "@/lib/store";
import { pendingStreakUpdate } from "@/lib/streak";

const ASKED_KEY = "dailytask-notifications-asked";

/** Shows Android's permission dialog once, when there is a plan to be reminded about. */
async function askOnce() {
  if (localStorage.getItem(ASKED_KEY)) return;
  localStorage.setItem(ASKED_KEY, "1");
  if ((await android.status()).permission === "prompt") await android.requestPermission();
}

/** Invisible: records the streak and keeps the Android app's reminders up to date. */
export function DailyTracker() {
  const { state, today, hydrated, storage, patchDay, patchSettings } = useStore();
  const { enabled, loading, session } = useAuth();
  const { status } = useCloudSync();
  const navigate = useNavigate();

  const signedOut = enabled && !loading && !session;
  // Wait for the account's data, so another device's history is never judged by a stale copy.
  const ready =
    hydrated &&
    storage.kind !== "error" &&
    !!state.plan &&
    !signedOut &&
    !loading &&
    status.phase !== "pulling" &&
    status.phase !== "blocked" &&
    status.phase !== "signed-out";

  useEffect(() => {
    if (!ready) return;
    const update = pendingStreakUpdate(state, today);
    if (update?.day) patchDay(today, { streak: update.day });
    if (update?.streak) patchSettings({ streak: update.streak });
  }, [ready, state, today, patchDay, patchSettings]);

  useEffect(() => {
    if (!isAndroidApp()) return;
    if (signedOut) {
      void android.clear().catch(console.error);
      return;
    }
    if (!ready) return;
    let sent = false;
    const send = () => {
      if (sent) return;
      sent = true;
      void android.sync(buildReminderSnapshot(state, today)).then(askOnce).catch(console.error);
    };
    const timer = setTimeout(send, 300);
    // Leaving the app may be the last moment this page runs.
    const onHide = () => document.visibilityState === "hidden" && send();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [ready, signedOut, state, today]);

  useEffect(() => {
    if (!isAndroidApp()) return;
    // The app keeps the requested page until it is collected here, before or after loading.
    const onOpen = () =>
      void android.launchPath().then(({ path }) => {
        if (path && /^\/(?!\/)/.test(path)) void navigate({ href: path });
      }, console.error);
    window.addEventListener(OPEN_PATH_EVENT, onOpen);
    onOpen();
    return () => window.removeEventListener(OPEN_PATH_EVENT, onOpen);
  }, [navigate]);

  return null;
}
