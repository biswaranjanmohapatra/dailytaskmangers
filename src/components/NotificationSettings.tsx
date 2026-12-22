import { useCallback, useEffect, useState, type ReactNode } from "react";

import { StreakRuleSelect } from "@/components/StreakPanel";
import { Btn, Chip, Panel, SectionHead, inputClass } from "@/components/ui/primitives";
import { android, isAndroidApp, type NotificationStatus } from "@/lib/android";
import { dailyTasks, dayProgress, dsaStatus } from "@/lib/daily-status";
import { useStore } from "@/lib/store";
import { streakSummary } from "@/lib/streak";
import { normalizeNotifications, type NotificationPrefs } from "@/lib/tracking-prefs";

const APK_URL = "https://github.com/biswaranjanmohapatra/dailytaskmangers/releases/latest";

const hourLabel = (h: number) =>
  h === 24 ? "12 AM (midnight)" : `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

const when = (ms: number) =>
  new Date(ms).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <span className="w-44 shrink-0 text-right">{children}</span>
    </label>
  );
}

/** Permission, test button and history: things only the Android app has. */
function AndroidStatus() {
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [message, setMessage] = useState("");
  const refresh = useCallback(() => {
    android.status().then(setStatus, () => setMessage("Could not read the notification status."));
  }, []);
  useEffect(() => {
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [refresh]);
  if (!status) return <p className="mt-3 text-sm">{message || "Checking notifications…"}</p>;

  const granted = status.permission === "granted";
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Chip accent={granted ? "mint" : "coral"}>
          Notifications {granted ? "allowed" : "blocked"}
        </Chip>
        {granted ? (
          <Btn
            size="sm"
            variant="outline"
            onClick={() =>
              void android.test().then(
                () => {
                  setMessage("Test notification sent.");
                  refresh();
                },
                () => setMessage("The test notification could not be sent."),
              )
            }
          >
            Send test notification
          </Btn>
        ) : (
          <Btn
            size="sm"
            onClick={() =>
              void (
                status.permission === "prompt"
                  ? android.requestPermission().then(setStatus)
                  : android.openNotificationSettings()
              ).catch(() => setMessage("Allow notifications in Android settings for this app."))
            }
          >
            {status.permission === "prompt" ? "Allow notifications" : "Open Android settings"}
          </Btn>
        )}
        {granted && !status.exactAlarms ? (
          <Btn
            size="sm"
            variant="outline"
            onClick={() => void android.openExactAlarmSettings().catch(() => undefined)}
          >
            Allow on-time reminders
          </Btn>
        ) : null}
        {status.batteryOptimized ? (
          <Btn
            size="sm"
            variant="ghost"
            onClick={() => void android.openBatterySettings().catch(() => undefined)}
          >
            Reminders late? Battery settings
          </Btn>
        ) : null}
      </div>
      {message ? (
        <p role="status" className="text-xs font-bold">
          {message}
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {status.nextAt ? `Next check around ${when(status.nextAt)}. ` : ""}
        {status.exactAlarms
          ? "Reminders are set for the exact minute."
          : "Android may deliver reminders about 10 minutes late, or later when the phone lies unused. Allow on-time reminders to avoid that."}{" "}
        App version {status.appVersion}.
      </p>
      {status.history.length ? (
        <details className="text-xs">
          <summary className="cursor-pointer font-bold">Recent notifications</summary>
          <ul className="mt-2 space-y-1">
            {status.history.map((h) => (
              <li key={`${h.at}-${h.title}`}>
                <span className="font-mono">{when(h.at)}</span> {h.title}: {h.text}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

export function NotificationSettings() {
  const { state, today, patchSettings } = useStore();
  // The website is server-rendered, so ask for the app only after mounting.
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isAndroidApp()), []);

  const prefs = normalizeNotifications(state.settings.notifications);
  const patch = (p: Partial<NotificationPrefs>) =>
    patchSettings({ notifications: normalizeNotifications({ ...prefs, ...p }) });
  const progress = dayProgress(dailyTasks(state, today));
  const dsa = dsaStatus(state, today);
  const streak = streakSummary(state, today);

  const toggle = (key: "daily" | "hourly" | "dsa" | "alarm", label: string) => (
    <Row label={label}>
      <input
        type="checkbox"
        role="switch"
        className="h-5 w-5 accent-blue-600"
        checked={prefs[key]}
        onChange={(e) => patch({ [key]: e.target.checked })}
      />
    </Row>
  );
  const time = (label: string, value: string, set: (v: string) => void) => (
    <Row label={label}>
      <input
        type="time"
        className={inputClass}
        value={value}
        onChange={(e) => e.target.value && set(e.target.value)}
      />
    </Row>
  );
  const select = (
    label: string,
    value: number,
    options: number[],
    show: (n: number) => string,
    set: (n: number) => void,
  ) => (
    <Row label={label}>
      <select className={inputClass} value={value} onChange={(e) => set(Number(e.target.value))}>
        {options.map((o) => (
          <option key={o} value={o}>
            {show(o)}
          </option>
        ))}
      </select>
    </Row>
  );
  const range = (from: number, to: number) =>
    Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

  return (
    <Panel className="p-4">
      <SectionHead
        title="Notifications and streak"
        sub="Times are India time (Asia/Kolkata). Finished tasks are never announced."
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip accent={progress.allDone ? "mint" : "sun"}>
          Today {progress.done}/{progress.total} tasks
        </Chip>
        <Chip accent={dsa.done ? "mint" : "sun"}>
          DSA {dsa.solved}/{dsa.target}
        </Chip>
        <Chip accent="grape">🔥 {streak.current} day streak</Chip>
      </div>

      {inApp ? (
        <AndroidStatus />
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Reminders are delivered by the Android app and follow these settings.{" "}
          <a className="font-bold underline" href={APK_URL} target="_blank" rel="noreferrer">
            Get the Android app
          </a>
        </p>
      )}

      <div className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
        <div className="space-y-3">
          {toggle("daily", "Daily task reminders")}
          {prefs.dailyTimes.map((t, i) => (
            <div key={i}>
              {time(`Reminder ${i + 1}`, t, (v) =>
                patch({ dailyTimes: prefs.dailyTimes.map((x, j) => (j === i ? v : x)) }),
              )}
            </div>
          ))}
          {toggle("dsa", "DSA reminders")}
          {time("DSA reminder", prefs.dsaTime, (dsaTime) => patch({ dsaTime }))}
          {select("DSA problems per day", prefs.dsaTarget, range(1, 10), String, (dsaTarget) =>
            patch({ dsaTarget }),
          )}
          {toggle("alarm", "Alarm if today is unfinished")}
          {time("Alarm", prefs.alarmTime, (alarmTime) => patch({ alarmTime }))}
        </div>
        <div className="space-y-3">
          {toggle("hourly", "Funny hourly reminders")}
          {select("From", prefs.startHour, range(0, prefs.endHour - 1), hourLabel, (startHour) =>
            patch({ startHour }),
          )}
          {select("Until", prefs.endHour, range(prefs.startHour + 1, 24), hourLabel, (endHour) =>
            patch({ endHour }),
          )}
          {select(
            "Frequency",
            prefs.everyHours,
            range(1, 6),
            (n) => (n === 1 ? "Every hour" : `Every ${n} hours`),
            (everyHours) => patch({ everyHours }),
          )}
          <Row label="A streak day needs">
            <StreakRuleSelect className={inputClass} />
          </Row>
        </div>
      </div>
    </Panel>
  );
}
