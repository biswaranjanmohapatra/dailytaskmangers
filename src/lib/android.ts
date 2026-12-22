/**
 * Bridge to the Android app. The app shows this same website and adds the native `DailyTask`
 * plugin (android/.../DailyTaskPlugin.java). In a normal browser every call here is inert, so the
 * website needs no Capacitor dependency.
 */
import type { ReminderSnapshot } from "./reminder-snapshot";

type Capacitor = {
  isNativePlatform?: () => boolean;
  nativePromise?: (plugin: string, method: string, options?: object) => Promise<unknown>;
};

export type NotificationStatus = {
  /** "prompt" means Android can still show the permission dialog. */
  permission: "granted" | "denied" | "prompt";
  batteryOptimized: boolean;
  /** Android lets reminders ring at the exact minute ("Alarms & reminders" access). */
  exactAlarms: boolean;
  appVersion: string;
  nextAt: number | null;
  history: { at: number; title: string; text: string }[];
};

const cap = () =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { Capacitor?: Capacitor }).Capacitor;

export const isAndroidApp = () => Boolean(cap()?.isNativePlatform?.() && cap()?.nativePromise);

function call<T>(method: string, options: object = {}): Promise<T> {
  const native = cap()?.nativePromise;
  if (!native) return Promise.reject(new Error("Only available in the Android app."));
  return native("DailyTask", method, options) as Promise<T>;
}

export const android = {
  sync: (snapshot: ReminderSnapshot) => call<void>("sync", { snapshot: JSON.stringify(snapshot) }),
  /** Signed out: forget the tasks and cancel every reminder. */
  clear: () => call<void>("clear"),
  status: () => call<NotificationStatus>("status"),
  requestPermission: () => call<NotificationStatus>("requestNotifications"),
  openNotificationSettings: () => call<void>("openNotificationSettings"),
  openBatterySettings: () => call<void>("openBatterySettings"),
  openExactAlarmSettings: () => call<void>("openExactAlarmSettings"),
  test: () => call<void>("testNotification"),
  /** Page a tapped notification asked for; returned once. */
  launchPath: () => call<{ path?: string }>("launchPath"),
  /** Google refuses sign-in inside an app's web view, so it opens in a secure browser tab. */
  openAuth: (url: string) => call<void>("openAuth", { url }),
  saveFile: (name: string, text: string) => call<void>("saveFile", { name, text }),
};

/** Fired on `window` when a notification is tapped; `launchPath` then has the page. */
export const OPEN_PATH_EVENT = "dailytask:open";
