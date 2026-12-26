import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Bar, Chip, Empty, Panel, inputClass } from "@/components/ui/primitives";
import {
  LIBRARY_BUCKET,
  SUBJECTS,
  checklistGroups,
  getTopicResources,
  topicsForSubject,
  type Difficulty,
  type LibraryResource,
  type LibrarySubject,
  type LibraryTopic,
  type SubjectInfo,
} from "@/data/library";
import { APP_NAME } from "@/lib/brand";
import { prettyDate } from "@/lib/date";
import { scheduledDateFor, unmetPrerequisites } from "@/lib/roadmap";
import { useStore } from "@/lib/store";
import { LEARN_STATUSES, isDoneStatus, type ItemStatus } from "@/lib/tracks";
import { cn } from "@/lib/utils";

const SUBJECT_IDS = new Set<string>(SUBJECTS.map((s) => s.id));

export const Route = createFileRoute("/library")({
  validateSearch: (search: Record<string, unknown>): { subject?: LibrarySubject } =>
    typeof search["subject"] === "string" && SUBJECT_IDS.has(search["subject"])
      ? { subject: search["subject"] as LibrarySubject }
      : {},
  head: () => ({
    meta: [
      { title: `Resource Library - ${APP_NAME}` },
      {
        name: "description",
        content:
          "Curated Java, DBMS, operating systems, computer networks and computer science topics in study order, each linked to a verified GeeksforGeeks or Oracle page.",
      },
      { property: "og:title", content: `Resource Library - ${APP_NAME}` },
      {
        property: "og:description",
        content: "Java, DBMS, OS, networking and CS fundamentals with verified learning links.",
      },
    ],
  }),
  component: LibraryPage,
});

const DIFFICULTY_ACCENT: Record<Difficulty, "mint" | "sun" | "coral"> = {
  Beginner: "mint",
  Intermediate: "sun",
  Advanced: "coral",
};

const STATUS_FILTERS = ["All", "Not done", "Done", "Revision Needed"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

function urlNote(resource: LibraryResource): string | null {
  if (resource.urlStatus === "landing")
    return "Topic page not verified - opens the subject tutorial";
  if (resource.urlStatus === "supplied") return "Link as supplied, not independently checked";
  return null;
}

function ResourceLink({ resource }: { resource: LibraryResource }) {
  const note = urlNote(resource);
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-blue-700 underline-offset-2 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
        aria-label={`${resource.title} on ${resource.provider} (opens in a new tab)`}
      >
        {resource.title} ↗
      </a>
      <span className="text-muted-foreground">
        {resource.provider} · {resource.type}
      </span>
      {note ? <span className="text-amber-700 dark:text-amber-400">({note})</span> : null}
    </li>
  );
}

function TopicRow({ topic }: { topic: LibraryTopic }) {
  const { state, setItemStatus } = useStore();
  const records = state.items[LIBRARY_BUCKET] ?? {};
  const status = records[topic.id]?.status;
  const done = isDoneStatus(status);
  const planned = scheduledDateFor(state.plan?.schedule, LIBRARY_BUCKET, topic.id);
  const missing = done ? [] : unmetPrerequisites(topic.id, (id) => records[id]?.status);
  const resources = getTopicResources(topic.id);
  const statusId = `status-${topic.id}`;

  return (
    <li
      className={cn(
        "rounded-xl border-2 border-border p-3",
        done ? "bg-emerald-50/60 dark:bg-emerald-950/20" : "bg-card",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm font-bold", done && "text-muted-foreground line-through")}>
            {topic.subtopic}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Chip accent={DIFFICULTY_ACCENT[topic.difficulty]} className="text-[0.6rem]">
              {topic.difficulty}
            </Chip>
            <span className="font-mono text-[0.65rem] text-muted-foreground">
              Phase {topic.phase} · {topic.minutes} min
              {planned ? ` · planned ${prettyDate(planned)}` : ""}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor={statusId} className="sr-only">
            Status for {topic.subtopic}
          </label>
          <select
            id={statusId}
            className={cn(inputClass, "w-auto py-1 text-xs font-bold")}
            value={
              LEARN_STATUSES.includes(status as never) ? status : done ? "Completed" : "Not Started"
            }
            onChange={(e) => setItemStatus(LIBRARY_BUCKET, topic.id, e.target.value as ItemStatus)}
          >
            {LEARN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {resources.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {resources.map((r) => (
            <ResourceLink key={r.id} resource={r} />
          ))}
        </ul>
      ) : null}

      {missing.length > 0 ? (
        <p className="mt-2 text-[0.7rem] text-muted-foreground">
          Suggested first: {missing.map((t) => t.subtopic).join(", ")}
        </p>
      ) : null}
    </li>
  );
}

/** Tracker pages that exist for a library subject (Computer Science has none). */
const TRACK_FOR_SUBJECT: Partial<Record<LibrarySubject, string>> = {
  java: "java",
  dbms: "dbms",
  os: "os",
  cn: "cn",
};

const linkClass =
  "font-bold underline-offset-2 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function SubjectCard({
  info,
  done,
  total,
  active,
}: {
  info: SubjectInfo;
  done: number;
  total: number;
  active: boolean;
}) {
  const percent = total ? (done / total) * 100 : 0;
  const track = TRACK_FOR_SUBJECT[info.id];
  return (
    <li
      className={cn(
        "flex flex-col rounded-xl border-2 border-border p-4",
        active ? "bg-primary/5 ring-2 ring-primary" : "bg-card",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-bold tracking-tight">{info.label}</h2>
        <span className="font-mono text-xs text-muted-foreground">
          {done}/{total} done
        </span>
      </div>
      <p className="mt-1 flex-1 text-xs text-muted-foreground">{info.blurb}</p>
      <Bar percent={percent} accent="mint" className="mt-3" />
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <Link
          to="/library"
          search={{ subject: info.id }}
          aria-current={active ? "true" : undefined}
          className={cn(linkClass, "text-blue-700 dark:text-blue-400")}
        >
          {active ? "Showing topics" : "Show topics"}
        </Link>
        <a
          href={info.landingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
          aria-label={`${info.landingLabel} (opens in a new tab)`}
        >
          GeeksforGeeks ↗
        </a>
        {info.officialUrl ? (
          <a
            href={info.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
            aria-label={`${info.officialLabel ?? "Official documentation"} (opens in a new tab)`}
          >
            Docs ↗
          </a>
        ) : null}
        {track ? (
          <Link to="/tracks/$trackId" params={{ trackId: track }} className={linkClass}>
            Tracker
          </Link>
        ) : null}
      </div>
    </li>
  );
}

function LibraryPage() {
  const { state } = useStore();
  const { subject } = Route.useSearch();
  const navigate = useNavigate({ from: "/library" });
  const [query, setQuery] = useState("");
  const [heading, setHeading] = useState("All");
  const [difficulty, setDifficulty] = useState<Difficulty | "All">("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const records = state.items[LIBRARY_BUCKET] ?? {};
  const progress = useMemo(
    () =>
      Object.fromEntries(
        SUBJECTS.map((s) => {
          const list = topicsForSubject(s.id);
          const done = list.filter((t) => isDoneStatus(records[t.id]?.status)).length;
          return [s.id, { done, total: list.length }];
        }),
      ) as Record<LibrarySubject, { done: number; total: number }>,
    [records],
  );

  const shown = subject ? SUBJECTS.filter((s) => s.id === subject) : SUBJECTS;
  const headings = subject ? checklistGroups(subject) : [];

  const q = query.trim().toLowerCase();
  const matches = (t: LibraryTopic) => {
    if (heading !== "All" && t.topic !== heading) return false;
    if (difficulty !== "All" && t.difficulty !== difficulty) return false;
    const status = records[t.id]?.status;
    if (statusFilter === "Done" && !isDoneStatus(status)) return false;
    if (statusFilter === "Not done" && isDoneStatus(status)) return false;
    if (statusFilter === "Revision Needed" && status !== "Revision Needed") return false;
    if (!q) return true;
    const titles = getTopicResources(t.id).map((r) => r.title);
    return [t.topic, t.subtopic, ...titles].join(" ").toLowerCase().includes(q);
  };
  const sections = shown
    .map((info) => {
      const visible = topicsForSubject(info.id).filter(matches);
      const groups = checklistGroups(info.id)
        .map((h) => ({ heading: h, topics: visible.filter((t) => t.topic === h) }))
        .filter((g) => g.topics.length > 0);
      return { info, count: visible.length, groups };
    })
    .filter((s) => s.count > 0);
  const total = sections.reduce((n, s) => n + s.count, 0);

  const selectSubject = (next: string) => {
    setHeading("All");
    void navigate({
      search: SUBJECT_IDS.has(next) ? { subject: next as LibrarySubject } : {},
    });
  };

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Core CS</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Resource Library</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Java, DBMS, operating systems, computer networks and computer science fundamentals in
          study order. Every topic links to a GeeksforGeeks (or Oracle) page that was checked to
          exist. The &ldquo;suggested first&rdquo; hints are advice only - nothing is locked.
        </p>
      </Panel>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Subjects">
        {SUBJECTS.map((s) => (
          <SubjectCard
            key={s.id}
            info={s}
            done={progress[s.id].done}
            total={progress[s.id].total}
            active={s.id === subject}
          />
        ))}
      </ul>

      <Panel className="p-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            className={inputClass}
            placeholder="Search topics or resources…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search topics or resources"
          />
          <select
            className={inputClass}
            value={subject ?? "all"}
            onChange={(e) => selectSubject(e.target.value)}
            aria-label="Filter by subject"
          >
            <option value="all">All subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            aria-label="Filter by topic"
            disabled={!subject}
          >
            <option value="All">
              {subject ? "All topics" : "Pick a subject to filter topics"}
            </option>
            {headings.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty | "All")}
            aria-label="Filter by difficulty"
          >
            <option value="All">All difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <select
            className={inputClass}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            aria-label="Filter by status"
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f} value={f}>
                {f === "All" ? "All statuses" : f}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
          {total} {total === 1 ? "topic" : "topics"} shown
        </p>
      </Panel>

      {sections.length === 0 ? (
        <Empty>No topics match these filters.</Empty>
      ) : (
        sections.map(({ info, groups }) => (
          <section key={info.id} aria-label={info.label} className="space-y-3">
            {subject ? null : <h2 className="text-lg font-bold tracking-tight">{info.label}</h2>}
            {groups.map((g) => (
              <div key={g.heading} className="space-y-2">
                <h3 className="text-base font-bold tracking-tight">{g.heading}</h3>
                <ul className="space-y-2">
                  {g.topics.map((t) => (
                    <TopicRow key={t.id} topic={t} />
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
