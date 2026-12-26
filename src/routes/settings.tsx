import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { Btn, Chip, Panel, SectionHead, Stat, inputClass } from "@/components/ui/primitives";
import { NotificationSettings } from "@/components/NotificationSettings";
import { android, isAndroidApp } from "@/lib/android";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { addDays, dayNumber, localDateKey, planEndFor, prettyDate, todayKey } from "@/lib/date";
import { BACKUP_PREFIX, listBackupKeys } from "@/lib/migrations";
import { fmtHours, planMode } from "@/lib/plan";
import {
  DEFAULT_HOURS,
  HOUR_CHOICES,
  ROADMAP_VERSION,
  hoursLabel,
  scheduleSummary,
} from "@/lib/roadmap";
import { STORAGE_KEY, useStore } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: `Settings - ${APP_NAME}` },
      {
        name: "description",
        content:
          "Manage your 180-day plan and daily hours, theme, and export, import or reset your saved data.",
      },
      { property: "og:title", content: `Settings - ${APP_NAME}` },
      { property: "og:description", content: "Plan, hours, theme and data export or import." },
    ],
  }),
  component: SettingsPage,
});

const PLAN_SOURCE_LABEL: Record<string, string> = {
  "legacy-migration": "Original fixed calendar (your existing plan)",
  onboarding: "Created when you first opened the app",
  restart: "Started again from Settings",
};

function download(filename: string, text: string) {
  if (isAndroidApp()) {
    // Web views cannot save blob: links, so the app opens Android's "save file" screen.
    void android.saveFile(filename, text).catch(() => undefined);
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Lists the safety copies this browser holds and lets the user download any of them. */
function BackupList({ refreshKey }: { refreshKey: unknown }) {
  const [keys, setKeys] = useState<string[]>([]);
  useEffect(() => {
    try {
      setKeys(listBackupKeys(window.localStorage));
    } catch {
      setKeys([]);
    }
  }, [refreshKey]);
  if (keys.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-xs font-bold">Safety copies kept in this browser</p>
      <ul className="mt-1 space-y-1">
        {keys.map((key) => (
          <li key={key} className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <code className="font-mono break-all">{key.replace(BACKUP_PREFIX, "backup")}</code>
            <Btn
              size="sm"
              variant="outline"
              onClick={() => {
                try {
                  const raw = window.localStorage.getItem(key);
                  if (raw !== null) download(`${key}.json`, raw);
                } catch {
                  /* ignore */
                }
              }}
            >
              Download
            </Btn>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HoursSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (minutes: number) => void;
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="w-28 font-mono text-xs">{label}</span>
      <select
        className={inputClass}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {HOUR_CHOICES.map((m) => (
          <option key={m} value={m}>
            {hoursLabel(m)} a day
          </option>
        ))}
      </select>
    </label>
  );
}

function PlanPanel({ onMessage }: { onMessage: (text: string) => void }) {
  const { state, plan, updateRoadmapHours, startNewRoadmap } = useStore();
  const mode = planMode(state);
  const profile = plan?.schedule?.hours ?? DEFAULT_HOURS;
  const [weekdayMinutes, setWeekdayMinutes] = useState<number>(profile.weekdayMinutes);
  const [weekendMinutes, setWeekendMinutes] = useState<number>(profile.weekendMinutes);
  const [newStart, setNewStart] = useState(localDateKey());
  const [confirmNew, setConfirmNew] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!plan) return null;
  const summary = plan.schedule ? scheduleSummary(plan.schedule) : null;
  const dayNow = dayNumber(todayKey());
  const isRoadmap = mode !== "legacy";

  return (
    <Panel className="p-4">
      <SectionHead
        title="Your plan"
        sub="Your start date is fixed. The plan never restarts when you reopen the app."
      />
      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Start date (Day 1)</dt>
          <dd className="font-mono font-bold">{prettyDate(plan.startDate)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">End date (Day {plan.totalDays})</dt>
          <dd className="font-mono font-bold">{prettyDate(plan.endDate)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Today</dt>
          <dd className="font-mono font-bold">
            Day {dayNow} of {plan.totalDays}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Origin</dt>
          <dd className="text-right font-bold">{PLAN_SOURCE_LABEL[plan.source] ?? plan.source}</dd>
        </div>
        {summary ? (
          <>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Roadmap version</dt>
              <dd className="font-mono font-bold">
                {plan.schedule?.roadmapVersion ?? ROADMAP_VERSION}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Scheduled tasks</dt>
              <dd className="font-mono font-bold">
                {summary.tasks} · {fmtHours(summary.minutes)}
              </dd>
            </div>
          </>
        ) : null}
      </dl>

      {isRoadmap && plan.schedule ? (
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-sm font-bold">Daily study time</p>
          <p className="text-xs text-muted-foreground">
            Changing this rebuilds the days after today. Days that are already behind you, and
            everything you have completed, stay exactly as they are.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <HoursSelect label="Weekdays" value={weekdayMinutes} onChange={setWeekdayMinutes} />
            <HoursSelect label="Weekends" value={weekendMinutes} onChange={setWeekendMinutes} />
            <Btn
              onClick={() => {
                const result = updateRoadmapHours({ weekdayMinutes, weekendMinutes });
                if (result.ok) {
                  setError(null);
                  onMessage("Hours updated. Days from tomorrow were rebuilt.");
                } else setError(result.error);
              }}
            >
              Apply from tomorrow
            </Btn>
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-border p-3 text-xs text-muted-foreground">
          You are on the original fixed plan ({prettyDate(plan.startDate)} →{" "}
          {prettyDate(plan.endDate)}). Your progress and notes are untouched and this plan keeps
          working as before. You can optionally switch to the 180-day roadmap below.
        </p>
      )}

      <div className="mt-4 border-t border-border pt-4">
        <p className="text-sm font-bold">
          {isRoadmap ? "Start a new 180-day roadmap" : "Switch to the 180-day roadmap"}
        </p>
        <p className="text-xs text-muted-foreground">
          Builds a fresh schedule from the date you choose. Your completed items, notes and history
          are kept and completed topics are skipped. A backup of your current data is saved first.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="w-28 font-mono text-xs">New Day 1</span>
            <input
              type="date"
              className={inputClass}
              value={newStart}
              min={addDays(localDateKey(), -30)}
              max={addDays(localDateKey(), 90)}
              onChange={(e) => setNewStart(e.target.value)}
            />
          </label>
          <span className="font-mono text-xs text-muted-foreground">
            → ends {newStart ? prettyDate(planEndFor(newStart)) : "-"}
          </span>
          {confirmNew ? (
            <>
              <Btn
                variant="accent"
                onClick={() => {
                  const result = startNewRoadmap({
                    startDate: newStart,
                    hours: { weekdayMinutes, weekendMinutes },
                  });
                  setConfirmNew(false);
                  if (result.ok) {
                    setError(null);
                    onMessage(
                      "New 180-day roadmap created. A backup of your previous data was saved.",
                    );
                  } else setError(result.error);
                }}
              >
                Yes, build it
              </Btn>
              <Btn variant="ghost" onClick={() => setConfirmNew(false)}>
                Cancel
              </Btn>
            </>
          ) : (
            <Btn variant="outline" onClick={() => setConfirmNew(true)}>
              {isRoadmap ? "Start new roadmap…" : "Switch to roadmap…"}
            </Btn>
          )}
        </div>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-xs font-bold text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </Panel>
  );
}

function SettingsPage() {
  const { state, lastSaved, storage, setSlot, patchSettings, importData, resetState } = useStore();
  const { session } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const slots = state.settings.slots;
  const weekday = slots.reduce((s, x) => s + x.weekday, 0);
  const weekend = slots.reduce((s, x) => s + x.weekend, 0);
  const weekly = weekday * 5 + weekend * 2;

  const exportData = () => {
    download(
      `sde-prep-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state, null, 2),
    );
    setProblem(null);
    setMessage("Backup file downloaded.");
  };

  const importFile = async (file: File) => {
    const result = importData(await file.text());
    if (result.ok) {
      setProblem(null);
      setMessage("Backup imported. A copy of your previous data was saved first.");
    } else {
      setMessage(null);
      setProblem(result.error);
    }
  };

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Configuration</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {session
            ? "Your progress is saved to your account and kept on this device for offline use. "
            : "Your progress is saved in this browser. "}
          {lastSaved ? `Last saved: ${lastSaved}.` : ""}
        </p>
      </Panel>

      <PlanPanel
        onMessage={(text) => {
          setProblem(null);
          setMessage(text);
        }}
      />

      <NotificationSettings />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Weekday target" value={fmtHours(weekday)} accent="sky" />
        <Stat label="Weekend target" value={fmtHours(weekend)} accent="grape" />
        <Stat label="Weekly total" value={fmtHours(weekly)} accent="mint" />
      </div>

      <Panel className="p-4">
        <SectionHead
          title="Hour allocation"
          sub="Minutes per slot, for weekdays and weekends. These feed the targets on the dashboard and calendar."
        />
        <div className="mt-3 space-y-2">
          {slots.map((slot) => (
            <div
              key={slot.key}
              className="panel-flat grid gap-2 p-3 sm:grid-cols-3 sm:items-center"
            >
              <input
                className={inputClass}
                value={slot.label}
                onChange={(e) => setSlot(slot.key, { label: e.target.value })}
                aria-label="Slot name"
              />
              <label className="flex items-center gap-2">
                <span className="w-20 font-mono text-xs">Weekday</span>
                <input
                  type="number"
                  min={0}
                  className={inputClass}
                  value={slot.weekday}
                  onChange={(e) =>
                    setSlot(slot.key, { weekday: Math.max(0, Number(e.target.value)) })
                  }
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="w-20 font-mono text-xs">Weekend</span>
                <input
                  type="number"
                  min={0}
                  className={inputClass}
                  value={slot.weekend}
                  onChange={(e) =>
                    setSlot(slot.key, { weekend: Math.max(0, Number(e.target.value)) })
                  }
                />
              </label>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="flex items-center gap-2">
            <span className="w-40 font-mono text-xs">Weekly target (minutes)</span>
            <input
              type="number"
              min={60}
              className={inputClass}
              value={state.settings.weeklyTargetMinutes}
              onChange={(e) =>
                patchSettings({ weeklyTargetMinutes: Math.max(60, Number(e.target.value)) })
              }
            />
          </label>
          <div className="flex items-center gap-2">
            <span className="w-40 font-mono text-xs">Theme</span>
            <Btn
              variant="outline"
              onClick={() =>
                patchSettings({ theme: state.settings.theme === "dark" ? "light" : "dark" })
              }
            >
              {state.settings.theme === "dark" ? "☀ Switch to light" : "☾ Switch to dark"}
            </Btn>
          </div>
        </div>
      </Panel>

      <Panel className="p-4">
        <SectionHead
          title="Your data"
          sub={`This device's copy is stored under "${STORAGE_KEY}".`}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn onClick={exportData}>Export backup</Btn>
          <Btn variant="outline" onClick={() => fileRef.current?.click()}>
            Import backup
          </Btn>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            aria-label="Import a backup file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importFile(file);
              e.target.value = "";
            }}
          />
          {confirmReset ? (
            <>
              <Btn
                variant="accent"
                onClick={() => {
                  const result = resetState();
                  setConfirmReset(false);
                  if (result.ok) {
                    setProblem(null);
                    setMessage("Progress cleared. A copy of your previous data was saved first.");
                  } else {
                    setMessage(null);
                    setProblem(result.error);
                  }
                }}
              >
                Yes, erase my progress
              </Btn>
              <Btn variant="ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </Btn>
            </>
          ) : (
            <Btn variant="outline" onClick={() => setConfirmReset(true)}>
              ⟲ Reset all data
            </Btn>
          )}
        </div>
        {message ? (
          <p className="mt-3" role="status">
            <Chip accent="mint">{message}</Chip>
          </p>
        ) : null}
        {problem ? (
          <p className="mt-3 text-xs font-bold text-red-700 dark:text-red-400" role="alert">
            {problem}
          </p>
        ) : null}
        {storage.kind === "unavailable" ? (
          <p className="mt-3 text-xs font-bold text-amber-700 dark:text-amber-400">
            Browser storage is unavailable, so this session is not being saved.
          </p>
        ) : null}
        <BackupList refreshKey={`${message}|${problem}`} />
        <p className="mt-3 text-xs text-muted-foreground">
          Export regularly - clearing your browser storage removes this data permanently, and it is
          not copied to any server.
        </p>
      </Panel>
    </div>
  );
}
