/**
 * "What day is it?" for the whole app.
 *
 * Days follow Asia/Kolkata (fixed UTC+05:30, no daylight saving) whatever the device time zone is.
 * While online, the time comes from our own server and is advanced with the monotonic
 * `performance.now()`, so changing the phone clock does not move the app to another day.
 * Offline there is nothing to check against, so the device clock is used until the next sync.
 */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

let anchor: { server: number; mono: number } | null = null;
const listeners = new Set<() => void>();

/** Current time in epoch ms: server-backed when available, the device clock otherwise. */
export function trustedNow(): number {
  return anchor ? anchor.server + (performance.now() - anchor.mono) : Date.now();
}

export function isClockTrusted(): boolean {
  return anchor !== null;
}

/** Calendar date in Asia/Kolkata, as YYYY-MM-DD. */
export function istDateKey(ms: number = trustedNow()): string {
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** Pass null to fall back to the device clock. */
export function setServerTime(serverMs: number | null): void {
  anchor = serverMs === null ? null : { server: serverMs, mono: performance.now() };
  listeners.forEach((fn) => fn());
}

export function onClockChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** Reads the server time. On failure the device clock is used (monotonic time may have slept). */
export async function syncClock(): Promise<boolean> {
  try {
    const start = performance.now();
    const res = await fetch("/api/time", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const body = (await res.json()) as { now?: unknown };
    if (!res.ok || typeof body.now !== "number" || !Number.isFinite(body.now)) throw new Error();
    setServerTime(body.now + (performance.now() - start) / 2);
    return true;
  } catch {
    setServerTime(null);
    return false;
  }
}
