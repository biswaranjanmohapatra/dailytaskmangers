import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { Btn, Chip, Panel, SectionHead, Stat, inputClass } from "@/components/ui/primitives";
import { fmtHours } from "@/lib/plan";
import { STORAGE_KEY, useStore, type AppState } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — SDE Prep OS" },
      {
        name: "description",
        content:
          "Configure daily hour allocations, weekly target, theme, and export, import or reset your saved data.",
      },
      { property: "og:title", content: "Settings — SDE Prep OS" },
      { property: "og:description", content: "Hour allocations, theme and data export or import." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { state, lastSaved, setSlot, patchSettings, replaceState, resetState } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const slots = state.settings.slots;
  const weekday = slots.reduce((s, x) => s + x.weekday, 0);
  const weekend = slots.reduce((s, x) => s + x.weekend, 0);
  const weekly = weekday * 5 + weekend * 2;

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sde-prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Backup file downloaded.");
  };

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as AppState;
      replaceState(parsed);
      setMessage("Backup imported. Anything unrecognised was skipped.");
    } catch {
      setMessage("That file isn't a valid backup — nothing was changed.");
    }
  };

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Configuration</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything is stored on this device only. {lastSaved ? `Last saved: ${lastSaved}.` : ""}
        </p>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Weekday target" value={fmtHours(weekday)} accent="sky" />
        <Stat label="Weekend target" value={fmtHours(weekend)} accent="grape" />
        <Stat label="Weekly total" value={fmtHours(weekly)} accent="mint" />
      </div>

      <Panel className="p-4">
        <SectionHead title="Hour allocation" sub="Minutes per slot, for weekdays and weekends." />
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
        <SectionHead title="Your data" sub={`Stored in this browser under "${STORAGE_KEY}".`} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn onClick={exportData}>⭳ Export backup</Btn>
          <Btn variant="outline" onClick={() => fileRef.current?.click()}>
            ⭱ Import backup
          </Btn>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importData(file);
              e.target.value = "";
            }}
          />
          {confirmReset ? (
            <>
              <Btn
                variant="accent"
                onClick={() => {
                  resetState();
                  setConfirmReset(false);
                  setMessage("All progress cleared.");
                }}
              >
                Yes, erase everything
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
          <p className="mt-3">
            <Chip accent="mint">{message}</Chip>
          </p>
        ) : null}
        <p className="mt-3 text-xs text-muted-foreground">
          Export regularly — clearing your browser storage removes this data permanently.
        </p>
      </Panel>
    </div>
  );
}
