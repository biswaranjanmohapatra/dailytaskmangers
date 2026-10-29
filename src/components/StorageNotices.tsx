import { useState } from "react";

import { useStore, type StorageStatus } from "@/lib/store";
import { cn } from "@/lib/utils";

const btn =
  "inline-flex items-center justify-center rounded-xl px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer disabled:opacity-50";
const btnPrimary = `${btn} bg-blue-600 text-white hover:bg-blue-700`;
const btnOutline = `${btn} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700`;
const btnDanger = `${btn} border border-red-300 bg-red-50 text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300`;

function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Shown instead of the app when saved data exists but could not be read or upgraded.
 * Nothing is overwritten while this screen is up: the original text is still in the browser,
 * a copy was set aside under a backup key, and it can be downloaded from here.
 */
export function StorageRecovery() {
  const { storage, recovery } = useStore();
  const [message, setMessage] = useState<string | null>(null);
  const [confirmFresh, setConfirmFresh] = useState(false);
  if (storage.kind !== "error") return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 dark:bg-zinc-950">
      <div
        role="alertdialog"
        aria-labelledby="recovery-title"
        aria-describedby="recovery-desc"
        className="w-full max-w-xl rounded-2xl border border-amber-300 bg-white p-6 shadow-sm dark:border-amber-900/60 dark:bg-zinc-900"
      >
        <p className="text-[11px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-400">
          Saved data needs attention
        </p>
        <h1 id="recovery-title" className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
          Your progress was not loaded
        </h1>
        <p id="recovery-desc" className="mt-2 text-sm text-gray-700 dark:text-zinc-300">
          {storage.message}
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-gray-600 dark:text-zinc-400">
          <li>Nothing has been deleted or overwritten.</li>
          <li>
            {storage.backupKey
              ? "A copy was set aside in this browser so it can be recovered later."
              : "A backup copy could not be created, so download your data below before doing anything else."}
          </li>
        </ul>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className={btnPrimary}
            onClick={() =>
              downloadText(
                `sde-prep-os-unreadable-data-${new Date().toISOString().slice(0, 10)}.json`,
                storage.raw,
              )
            }
          >
            Download my saved data
          </button>
          <button type="button" className={btnOutline} onClick={recovery.retry}>
            Try loading again
          </button>
          <button type="button" className={btnOutline} onClick={recovery.continueWithoutSaving}>
            Look around without saving
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-red-200 bg-red-50/60 p-3 dark:border-red-900/50 dark:bg-red-950/20">
          <p className="text-xs font-bold text-red-800 dark:text-red-300">Start over instead</p>
          <p className="mt-1 text-xs text-red-800/80 dark:text-red-300/80">
            Begins a new, empty plan. The unreadable data stays in a backup copy.
          </p>
          {confirmFresh ? (
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className={btnDanger}
                onClick={() => {
                  const result = recovery.startFresh();
                  if (!result.ok) setMessage(result.error);
                }}
              >
                Yes, start a new plan
              </button>
              <button type="button" className={btnOutline} onClick={() => setConfirmFresh(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" className={cn(btnDanger, "mt-2")} onClick={() => setConfirmFresh(true)}>
              Start a new plan…
            </button>
          )}
        </div>

        {message && (
          <p role="status" className="mt-3 text-xs font-semibold text-red-700 dark:text-red-400">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

type Banner = { tone: "info" | "warn" | "error"; text: string; dismiss?: boolean };

function bannerFor(storage: StorageStatus): Banner | null {
  switch (storage.kind) {
    case "migrated":
      return {
        tone: "info",
        dismiss: true,
        text: "Your saved data was upgraded to the latest format. Your progress, notes and original start date are unchanged, and a backup of the previous version is kept in this browser.",
      };
    case "unavailable":
      return {
        tone: "warn",
        text: `Browser storage is unavailable (${storage.message}). You can use the app, but nothing will be saved after you close this tab.`,
      };
    case "save-failed":
      return { tone: "error", dismiss: true, text: storage.message };
    case "error":
      return storage.acknowledged
        ? {
            tone: "warn",
            text: "Your saved data could not be read, so this session is temporary and nothing is being saved. Your original data is untouched — reload to try again.",
          }
        : null;
    default:
      return null;
  }
}

const TONE: Record<Banner["tone"], string> = {
  info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200",
  warn: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200",
  error:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200",
};

export function StorageBanner() {
  const { storage, dismissStorageNotice } = useStore();
  const banner = bannerFor(storage);
  if (!banner) return null;
  return (
    <div
      role={banner.tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium",
        TONE[banner.tone],
      )}
    >
      <p>{banner.text}</p>
      {banner.dismiss && (
        <button
          type="button"
          onClick={dismissStorageNotice}
          className="shrink-0 cursor-pointer rounded-md px-1.5 font-bold hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-white/10"
          aria-label="Dismiss this notice"
        >
          ✕
        </button>
      )}
    </div>
  );
}
