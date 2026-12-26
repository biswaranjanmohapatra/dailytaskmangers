import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { Onboarding } from "@/components/Onboarding";
import { SiteFooter } from "@/components/SiteFooter";
import { StorageBanner, StorageRecovery } from "@/components/StorageNotices";
import { Btn } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { useCloudSync, type SyncStatus } from "@/lib/cloud";
import {
  END_DATE,
  START_DATE,
  TOTAL_DAYS,
  dayNumber,
  diffDays,
  localDateKey,
  prettyDate,
  todayKey,
} from "@/lib/date";
import { planMode } from "@/lib/plan";
import { useStore } from "@/lib/store";
import { overallProgress } from "@/lib/stats";
import { cn } from "@/lib/utils";

type NavLink = {
  /** In-app route. Use `href` instead for an external site. */
  to?: string;
  href?: string;
  label: string;
  params?: Record<string, string>;
  search?: Record<string, string>;
};

const NAV: { group: string; links: NavLink[] }[] = [
  {
    group: "Daily",
    links: [
      { to: "/", label: "Dashboard" },
      { to: "/today", label: "Today" },
      { to: "/plan", label: "Roadmap" },
      { to: "/tasks", label: "Tasks" },
      { to: "/coding", label: "Coding stats" },
    ],
  },
  {
    group: "Problem solving",
    links: [
      { to: "/dsa", label: "DSA Hub" },
      { to: "/questions", label: "Striver A2Z" },
      { to: "/tracks/$trackId", params: { trackId: "striver-cp" }, label: "Striver CP" },
      { to: "/tracks/$trackId", params: { trackId: "leetcode" }, label: "LeetCode" },
      { to: "/tracks/$trackId", params: { trackId: "codeforces" }, label: "Codeforces" },
    ],
  },
  {
    group: "Development - BigBinary",
    links: [
      { to: "/bigbinary", label: "BigBinary Dashboard" },
      { to: "/tracks/$trackId", params: { trackId: "html" }, label: "HTML (15 Ch)" },
      { to: "/tracks/$trackId", params: { trackId: "css" }, label: "CSS (52 Ch)" },
      { to: "/tracks/$trackId", params: { trackId: "javascript" }, label: "JavaScript (76 Ch)" },
      { to: "/tracks/$trackId", params: { trackId: "react" }, label: "React (22 Ch)" },
      { to: "/tracks/$trackId", params: { trackId: "sql" }, label: "SQL (65 Ch)" },
      { to: "/tracks/$trackId", params: { trackId: "python" }, label: "Python (33 Ch)" },
      {
        to: "/tracks/$trackId",
        params: { trackId: "development" },
        label: "Dev Resources (React, Node, Java, Python, Tailwind)",
      },
    ],
  },
  {
    group: "Aptitude (3-Day Rotation)",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "quant" }, label: "Quantitative" },
      { to: "/tracks/$trackId", params: { trackId: "logical" }, label: "Logical Reasoning" },
      { to: "/tracks/$trackId", params: { trackId: "verbal" }, label: "Verbal Ability" },
    ],
  },
  {
    group: "Core CS",
    links: [
      { to: "/library", label: "Resource Library" },
      { to: "/tracks/$trackId", params: { trackId: "dbms" }, label: "DBMS" },
      { to: "/tracks/$trackId", params: { trackId: "os" }, label: "OS" },
      { to: "/tracks/$trackId", params: { trackId: "cn" }, label: "CN" },
      { to: "/tracks/$trackId", params: { trackId: "cybersecurity" }, label: "Cybersecurity" },
      { to: "/tracks/$trackId", params: { trackId: "oop" }, label: "OOP" },
      { to: "/tracks/$trackId", params: { trackId: "system-design" }, label: "System Design" },
      { to: "/tracks/$trackId", params: { trackId: "sde-notes" }, label: "SDE Notes" },
      { to: "/interview", search: { subject: "dbms" }, label: "DBMS interview Q&A" },
      { to: "/interview", search: { subject: "os" }, label: "OS interview Q&A" },
      { to: "/interview", search: { subject: "cn" }, label: "CN interview Q&A" },
      {
        to: "/interview",
        search: { subject: "system-design" },
        label: "System Design interview Q&A",
      },
    ],
  },
  {
    group: "Java",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "java" }, label: "All Java topics" },
      { to: "/interview", search: { subject: "java" }, label: "Java interview Q&A" },
    ],
  },
  {
    group: "Spring Boot",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "spring" }, label: "Spring Boot topics" },
      { to: "/interview", search: { subject: "spring" }, label: "Spring Boot interview Q&A" },
    ],
  },
  {
    group: "Node.js",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "nodejs" }, label: "All Node.js topics" },
      { to: "/interview", search: { subject: "node" }, label: "Node.js interview Q&A" },
    ],
  },
  {
    group: "Tailwind CSS",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "tailwind" }, label: "All Tailwind topics" },
      { href: "https://tailwindcss.com/docs/", label: "Tailwind CSS docs" },
    ],
  },
  {
    group: "Next.js",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "nextjs" }, label: "All Next.js topics" },
      { to: "/interview", search: { subject: "nextjs" }, label: "Next.js interview Q&A" },
      { href: "https://nextjs.org/docs", label: "Next.js docs" },
    ],
  },
  {
    group: "Career & Projects",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "development" }, label: "Development Roadmap" },
      { to: "/projects", label: "Projects Tracker" },
      { to: "/tracks/$trackId", params: { trackId: "interview" }, label: "Interview Prep" },
      { to: "/tracks/$trackId", params: { trackId: "resume" }, label: "Resume Builder" },
    ],
  },
  {
    group: "Review & Stats",
    links: [
      { to: "/calendar", label: "Calendar" },
      { to: "/analytics", label: "Analytics" },
      { to: "/completed", label: "Completed Log" },
      { to: "/reviews", label: "Revision Queue" },
      { to: "/prepbot", label: "PrepBot AI" },
      { to: "/profile", label: "Profile" },
      { to: "/settings", label: "Settings" },
    ],
  },
];

/** Sidebar search: sends the query to the /search page, which looks across every topic. */
function TopicSearch({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    onNavigate?.();
    void navigate({ to: "/search", search: { q } });
  };
  return (
    <form onSubmit={submit} role="search" className="px-1">
      <label htmlFor="topic-search" className="sr-only">
        Search all topics
      </label>
      <input
        id="topic-search"
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search all topics…"
        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500"
      />
    </form>
  );
}

function NavList({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  return (
    <nav aria-label="Main navigation" className="space-y-4">
      <TopicSearch onNavigate={onNavigate} />
      {NAV.map((section) => (
        <div key={section.group}>
          <p className="eyebrow px-2 text-[0.6rem] font-bold tracking-wider uppercase text-gray-400 dark:text-zinc-500">
            {section.group}
          </p>
          <ul className="mt-1.5 space-y-0.5">
            {section.links.map((link) => (
              <li key={`${link.to}-${link.label}`}>
                {link.href ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onNavigate}
                    className="block rounded-xl px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
                  >
                    {link.label} ↗
                  </a>
                ) : (
                  <Link
                    to={link.to!}
                    params={link.params as never}
                    search={link.search as never}
                    onClick={onNavigate}
                    activeOptions={{ exact: link.to === "/" }}
                    className="block rounded-xl px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
                    activeProps={{
                      className:
                        "block rounded-xl bg-blue-600 px-2.5 py-1.5 text-xs font-bold !text-white shadow-xs hover:!bg-blue-700",
                    }}
                  >
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Pages reachable without an account. */
const AUTH_PATHS = new Set(["/login", "/signup", "/forgot-password", "/reset-password"]);

function LoadingScreen({ label = "Loading your plan…" }: { label?: string }) {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500 dark:bg-zinc-950 dark:text-zinc-400"
      role="status"
      aria-live="polite"
    >
      {label}
    </div>
  );
}

function RoadmapMissingBanner() {
  const { state, startNewRoadmap } = useStore();
  const [error, setError] = useState<string | null>(null);
  if (planMode(state) !== "roadmap-missing" || !state.plan) return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
    >
      <p>
        Your roadmap schedule is missing or unreadable. Your progress is untouched; you can rebuild
        the schedule with the same start date.
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          onClick={() => {
            const startDate = state.plan?.startDate;
            const result = startNewRoadmap(startDate ? { startDate } : {});
            if (!result.ok) setError(result.error);
          }}
        >
          Rebuild schedule
        </button>
        {error && <span className="font-semibold text-red-700 dark:text-red-400">{error}</span>}
      </div>
    </div>
  );
}

function SyncBlocked({ status, onRetry }: { status: SyncStatus; onRetry: () => void }) {
  const { signOut } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-zinc-950">
      <div
        role="alert"
        className="max-w-md space-y-4 text-center text-sm text-gray-700 dark:text-zinc-300"
      >
        <p>{status.message}</p>
        <div className="flex justify-center gap-2">
          <Btn onClick={onRetry}>Try again</Btn>
          <Btn variant="outline" onClick={() => void signOut()}>
            Sign out
          </Btn>
        </div>
      </div>
    </div>
  );
}

function syncLabel(status: SyncStatus): string | null {
  switch (status.phase) {
    case "saving":
      return "Syncing…";
    case "synced":
      return "Synced to your account";
    case "pending":
      return "Saved on this device · sync pending";
    default:
      return null;
  }
}

function saveLabel(
  hydrated: boolean,
  lastSaved: string | null,
  kind: ReturnType<typeof useStore>["storage"]["kind"],
  acknowledged: boolean,
  sync: SyncStatus,
): string {
  if (!hydrated) return "Loading…";
  if (kind === "unavailable") return "Not saved";
  if (kind === "error" && acknowledged) return "Not saving";
  if (kind === "save-failed") return "Save failed";
  const synced = syncLabel(sync);
  if (synced) return synced;
  return lastSaved ? `Saved: ${lastSaved}` : "Saved on this device";
}

/** Phone navigation. Closes on Escape and gives the focus back to the button that opened it. */
function Drawer({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    panel.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panel.current) return;
      const stops = panel.current.querySelectorAll<HTMLElement>("a, button, input");
      const [first, last] = [stops[0], stops[stops.length - 1]];
      const at = document.activeElement;
      if (e.shiftKey ? at === first || at === panel.current : at === last) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    };
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        tabIndex={-1}
        className="slide-in-left absolute top-0 left-0 h-full w-72 max-w-[85vw] overflow-y-auto border-r border-gray-200 bg-white p-4 outline-none dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-zinc-800">
          <span className="text-sm font-bold">Navigation</span>
          <button
            type="button"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800"
            onClick={onClose}
            aria-label="Close navigation"
          >
            ✕
          </button>
        </div>
        <NavList onNavigate={onClose} />
      </div>
    </div>
  );
}

/** Cards marked `lift` lean towards the mouse. One listener for all of them. */
function useLean() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.<HTMLElement>(".lift");
      if (!card) return;
      const { left, top, width, height } = card.getBoundingClientRect();
      const [x, y] = [(e.clientX - left) / width - 0.5, (e.clientY - top) / height - 0.5];
      card.style.setProperty("--lean-x", `${(-y * 16).toFixed(1)}deg`);
      card.style.setProperty("--lean-y", `${(x * 16).toFixed(1)}deg`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, plan, hydrated, lastSaved, storage, patchSettings } = useStore();
  const auth = useAuth();
  const { status: sync, retry } = useCloudSync();
  useLean();
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  const navigate = useNavigate();
  const location = useRouterState({ select: (s) => s.location });
  const pathname = location.pathname;
  /** Path plus query string, so a post-login return lands on exactly the same view. */
  const here = `${location.pathname}${location.searchStr}`;
  const redirect = (location.search as { redirect?: string }).redirect;

  const authPage = AUTH_PATHS.has(pathname);
  // Protected routes: with accounts enabled, every page except the auth pages needs a session.
  const needsLogin = auth.enabled && !auth.loading && !auth.session && !authPage;
  const leaveAuthPage =
    auth.enabled && !!auth.session && (pathname === "/login" || pathname === "/signup");

  useEffect(() => {
    if (needsLogin) {
      void navigate({
        to: "/login",
        search: here === "/" ? {} : { redirect: here },
        replace: true,
      });
    }
  }, [needsLogin, navigate, here]);

  useEffect(() => {
    if (leaveAuthPage) void navigate({ href: redirect ?? "/", replace: true });
  }, [leaveAuthPage, navigate, redirect]);

  if (authPage && !leaveAuthPage) {
    return (
      <>
        {children}
        <div className="mx-auto max-w-md px-4 pb-6">
          <SiteFooter />
        </div>
      </>
    );
  }

  // Gates: nothing but a status line renders until storage and the session have been read;
  // unreadable data is handled before anything else; the account's data is pulled before the
  // first screen (so a returning user never sees onboarding); a brand-new user picks a start date.
  if (!hydrated) return <LoadingScreen />;
  if (auth.enabled && (auth.loading || !auth.session)) {
    return <LoadingScreen label="Checking your session…" />;
  }
  if (storage.kind === "error" && !storage.acknowledged) return <StorageRecovery />;
  if (sync.phase === "pulling") return <LoadingScreen label="Syncing your account…" />;
  if (sync.phase === "blocked") return <SyncBlocked status={sync} onRetry={retry} />;
  if (!plan) return <Onboarding />;

  const today = todayKey();
  const realToday = localDateKey();
  const notStarted = realToday < START_DATE;
  const finished = realToday > END_DATE;
  const remaining = Math.max(0, diffDays(today, END_DATE));
  const day = dayNumber(today);
  const overall = overallProgress(state);
  const dark = state.settings.theme === "dark";
  const acknowledged = storage.kind === "error" && storage.acknowledged;

  return (
    <div
      className={cn(
        "min-h-screen bg-gray-50/50 text-gray-900 dark:bg-zinc-950 dark:text-zinc-100",
        dark && "dark",
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-blue-600 focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95 shadow-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-2.5">
          <Btn
            variant="outline"
            size="sm"
            className="h-9 lg:hidden"
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
          >
            ☰ Menu
          </Btn>
          <Link to="/" className="flex items-center gap-2.5" aria-label={`${APP_NAME} - dashboard`}>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 font-mono text-[11px] font-extrabold text-white shadow-xs"
            >
              {"</>"}
            </span>
            <span className="text-sm leading-tight font-bold text-gray-900 dark:text-white">
              {APP_NAME}
              <span className="block font-mono text-[0.65rem] font-normal text-gray-400 dark:text-zinc-500">
                {prettyDate(START_DATE)} → {prettyDate(END_DATE)}
              </span>
            </span>
          </Link>
          <span className="sr-only">{APP_TAGLINE}</span>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {notStarted ? (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                Starts {prettyDate(START_DATE)}
              </span>
            ) : finished ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                180-day plan finished
              </span>
            ) : (
              <>
                <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700 dark:bg-red-950/40 dark:text-red-400">
                  {remaining} days remaining
                </span>
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                  Day {day}/{TOTAL_DAYS}
                </span>
              </>
            )}
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              {overall.percent}% overall
            </span>

            <span
              className="hidden font-mono text-[0.65rem] text-gray-400 sm:inline dark:text-zinc-500"
              aria-live="polite"
            >
              {saveLabel(hydrated, lastSaved, storage.kind, acknowledged, sync)}
            </span>

            <Link
              to="/profile"
              className="inline-flex max-w-44 items-center rounded-xl border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-600 transition-colors hover:bg-gray-50 max-sm:hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              <span className="truncate">{state.settings.displayName ?? "Profile"}</span>
            </Link>
            {auth.session ? (
              <button
                type="button"
                onClick={() => void auth.signOut()}
                title={auth.user?.email ? `Signed in as ${auth.user.email}` : "Sign out"}
                className="rounded-xl border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-600 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                Sign out
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => patchSettings({ theme: dark ? "light" : "dark" })}
              title="Toggle theme"
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="flex h-7 w-7 items-center justify-center rounded-xl border border-gray-200 bg-white text-xs text-gray-600 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              {dark ? "☀" : "☾"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-5">
        <aside className="sticky top-[4.5rem] hidden h-[calc(100vh-6rem)] w-60 shrink-0 overflow-y-auto pr-2 lg:block">
          <NavList />
        </aside>

        {menu ? <Drawer onClose={closeMenu} /> : null}

        <main id="main-content" className="min-w-0 flex-1 space-y-5 pb-16">
          <StorageBanner />
          {sync.phase === "pending" ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
            >
              <p>{sync.message}</p>
              <Btn size="sm" variant="outline" onClick={retry}>
                Retry now
              </Btn>
            </div>
          ) : null}
          <RoadmapMissingBanner />
          {children}
          <SiteFooter />
        </main>
      </div>
    </div>
  );
}
