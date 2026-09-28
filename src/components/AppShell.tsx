import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { Btn, Chip } from "@/components/ui/primitives";
import { END_DATE, START_DATE, TOTAL_DAYS, dayNumber, diffDays, prettyDate, todayKey } from "@/lib/date";
import { useStore } from "@/lib/store";
import { overallProgress } from "@/lib/stats";
import { cn } from "@/lib/utils";

type NavLink = { to: string; label: string; params?: Record<string, string> };

const NAV: { group: string; links: NavLink[] }[] = [
  {
    group: "Daily",
    links: [
      { to: "/", label: "Dashboard" },
      { to: "/today", label: "Today" },
      { to: "/plan", label: "6-Month Plan" },
      { to: "/tasks", label: "Tasks" },
    ],
  },
  {
    group: "Problem solving",
    links: [
      { to: "/dsa", label: "DSA" },
      { to: "/questions", label: "Question Tracker" },
      { to: "/tracks/$trackId", params: { trackId: "striver-a2z" }, label: "Striver A2Z" },
      { to: "/tracks/$trackId", params: { trackId: "striver-cp" }, label: "Striver CP" },
      { to: "/tracks/$trackId", params: { trackId: "leetcode" }, label: "LeetCode" },
      { to: "/tracks/$trackId", params: { trackId: "codeforces" }, label: "Codeforces" },
    ],
  },
  {
    group: "BigBinary Academy",
    links: [
      { to: "/bigbinary", label: "Overview" },
      { to: "/tracks/$trackId", params: { trackId: "javascript" }, label: "JavaScript" },
      { to: "/tracks/$trackId", params: { trackId: "react" }, label: "React" },
      { to: "/tracks/$trackId", params: { trackId: "html" }, label: "HTML" },
      { to: "/tracks/$trackId", params: { trackId: "css" }, label: "CSS" },
      { to: "/tracks/$trackId", params: { trackId: "sql" }, label: "SQL" },
      { to: "/tracks/$trackId", params: { trackId: "quant" }, label: "Quantitative" },
      { to: "/tracks/$trackId", params: { trackId: "logical" }, label: "Logical Reasoning" },
      { to: "/tracks/$trackId", params: { trackId: "verbal" }, label: "Verbal Ability" },
    ],
  },
  {
    group: "Core CS",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "java" }, label: "Java" },
      { to: "/tracks/$trackId", params: { trackId: "dbms" }, label: "DBMS" },
      { to: "/tracks/$trackId", params: { trackId: "os" }, label: "OS" },
      { to: "/tracks/$trackId", params: { trackId: "cn" }, label: "CN" },
      { to: "/tracks/$trackId", params: { trackId: "oop" }, label: "OOP" },
      { to: "/tracks/$trackId", params: { trackId: "system-design" }, label: "System Design" },
      { to: "/tracks/$trackId", params: { trackId: "sde-notes" }, label: "SDE Notes" },
    ],
  },
  {
    group: "Career",
    links: [
      { to: "/tracks/$trackId", params: { trackId: "development" }, label: "Development" },
      { to: "/projects", label: "Projects" },
      { to: "/tracks/$trackId", params: { trackId: "interview" }, label: "Interview" },
      { to: "/tracks/$trackId", params: { trackId: "resume" }, label: "Resume" },
    ],
  },
  {
    group: "Review",
    links: [
      { to: "/calendar", label: "Calendar" },
      { to: "/analytics", label: "Analytics" },
      { to: "/completed", label: "Completed" },
      { to: "/reviews", label: "Reviews" },
      { to: "/prepbot", label: "PrepBot" },
      { to: "/settings", label: "Settings" },
    ],
  },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-4">
      {NAV.map((section) => (
        <div key={section.group}>
          <p className="eyebrow px-2 text-[0.6rem]">{section.group}</p>
          <ul className="mt-1.5 space-y-0.5">
            {section.links.map((link) => (
              <li key={`${link.to}-${link.label}`}>
                <Link
                  to={link.to}
                  params={link.params as never}
                  onClick={onNavigate}
                  activeOptions={{ exact: link.to === "/" }}
                  className="block rounded-lg px-2 py-1.5 text-sm font-bold text-foreground/75 transition-colors hover:bg-muted hover:text-foreground"
                  activeProps={{
                    className:
                      "block rounded-lg border-2 border-border bg-lime px-2 py-1.5 text-sm font-bold text-lime-foreground shadow-hard-sm",
                  }}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, hydrated, lastSaved, patchSettings } = useStore();
  const [menu, setMenu] = useState(false);
  const today = todayKey();
  const remaining = Math.max(0, diffDays(today, END_DATE));
  const day = dayNumber(today);
  const overall = overallProgress(state);
  const dark = state.settings.theme === "dark";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b-2 border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-4 py-2.5">
          <Btn variant="outline" size="sm" className="lg:hidden" onClick={() => setMenu((v) => !v)}>
            ☰ Menu
          </Btn>
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-border bg-coral font-mono text-sm font-bold text-coral-foreground shadow-hard-sm">
              SD
            </span>
            <span className="text-sm leading-tight font-bold">
              SDE Prep OS
              <span className="block font-mono text-[0.65rem] font-normal text-muted-foreground">
                {prettyDate(START_DATE)} → {prettyDate(END_DATE)}
              </span>
            </span>
          </Link>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Chip accent="coral">{remaining} days remaining</Chip>
            <Chip accent="grape">
              Day {day}/{TOTAL_DAYS}
            </Chip>
            <Chip accent="mint">{overall.percent}% overall</Chip>
            <span className="hidden font-mono text-[0.65rem] text-muted-foreground sm:inline">
              {hydrated ? (lastSaved ? `Last saved: ${lastSaved}` : "Saved locally") : "Loading…"}
            </span>
            <Btn
              size="sm"
              variant="outline"
              onClick={() => patchSettings({ theme: dark ? "light" : "dark" })}
              title="Toggle dark mode"
            >
              {dark ? "☀" : "☾"}
            </Btn>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-5 px-4 py-5">
        <aside className="sticky top-[4.5rem] hidden h-[calc(100vh-6rem)] w-56 shrink-0 overflow-y-auto pr-1 lg:block">
          <NavList />
        </aside>
        {menu ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-primary/40"
              onClick={() => setMenu(false)}
              aria-hidden="true"
            />
            <div className="absolute top-0 left-0 h-full w-64 overflow-y-auto border-r-2 border-border bg-card p-4">
              <Btn size="sm" variant="outline" className="mb-3" onClick={() => setMenu(false)}>
                ✕ Close
              </Btn>
              <NavList onNavigate={() => setMenu(false)} />
            </div>
          </div>
        ) : null}
        <main className={cn("min-w-0 flex-1 space-y-5 pb-16")}>{children}</main>
      </div>
    </div>
  );
}
