import { createFileRoute } from "@tanstack/react-router";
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
} from "@/data/library";
import { APP_NAME } from "@/lib/brand";
import { prettyDate } from "@/lib/date";
import { scheduledDateFor, unmetPrerequisites } from "@/lib/roadmap";
import { useStore } from "@/lib/store";
import { LEARN_STATUSES, isDoneStatus, type ItemStatus } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: `Resource Library — ${APP_NAME}` },
      {
        name: "description",
        content:
          "Curated Java, operating systems, DBMS and computer networks topics in study order, each linked to a verified GeeksforGeeks or Oracle page.",
      },
      { property: "og:title", content: `Resource Library — ${APP_NAME}` },
      {
        property: "og:description",
        content: "Java, OS, DBMS and networking topics with verified learning links.",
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
    return "Topic page not verified — opens the subject tutorial";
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

function LibraryPage() {
  const { state } = useStore();
  const [subject, setSubject] = useState<LibrarySubject>("java");
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "All">("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const records = state.items[LIBRARY_BUCKET] ?? {};
  const info = SUBJECTS.find((s) => s.id === subject)!;
  const topics = useMemo(() => topicsForSubject(subject), [subject]);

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

  const q = query.trim().toLowerCase();
  const visible = topics.filter((t) => {
    if (difficulty !== "All" && t.difficulty !== difficulty) return false;
    const status = records[t.id]?.status;
    if (statusFilter === "Done" && !isDoneStatus(status)) return false;
    if (statusFilter === "Not done" && isDoneStatus(status)) return false;
    if (statusFilter === "Revision Needed" && status !== "Revision Needed") return false;
    if (!q) return true;
    return `${t.topic} ${t.subtopic}`.toLowerCase().includes(q);
  });
  const groups = checklistGroups(subject)
    .map((heading) => ({ heading, topics: visible.filter((t) => t.topic === heading) }))
    .filter((g) => g.topics.length > 0);

  const current = progress[subject];
  const percent = current.total ? (current.done / current.total) * 100 : 0;

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Core CS</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Resource Library</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Topics in study order, each linked to a checked GeeksforGeeks or Oracle page. The
          &ldquo;suggested first&rdquo; hints are advice only — nothing is locked.
        </p>
      </Panel>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Subjects">
        {SUBJECTS.map((s) => {
          const active = s.id === subject;
          const p = progress[s.id];
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubject(s.id)}
              className={cn(
                "press rounded-lg border-2 border-border px-3 py-1.5 text-sm font-bold shadow-hard-sm",
                active ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground",
              )}
            >
              {s.label}{" "}
              <span className="font-mono text-xs opacity-75">
                {p.done}/{p.total}
              </span>
            </button>
          );
        })}
      </div>

      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold">
              {info.label}: {current.done} of {current.total} topics done
            </p>
            <p className="text-xs text-muted-foreground">
              Main tutorial:{" "}
              <a
                href={info.landingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline-offset-2 hover:underline"
              >
                {info.landingLabel} ↗
              </a>
              {info.officialUrl ? (
                <>
                  {" · "}
                  <a
                    href={info.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold underline-offset-2 hover:underline"
                  >
                    {info.officialLabel} ↗
                  </a>
                </>
              ) : null}
            </p>
          </div>
          <span className="font-mono text-2xl font-bold">{Math.round(percent)}%</span>
        </div>
        <Bar percent={percent} accent="mint" className="mt-3" />

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <input
            type="search"
            className={inputClass}
            placeholder="Search topics…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search topics"
          />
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
      </Panel>

      {groups.length === 0 ? (
        <Empty>No topics match these filters.</Empty>
      ) : (
        groups.map((g) => (
          <section key={g.heading} aria-label={g.heading} className="space-y-2">
            <h2 className="text-base font-bold tracking-tight">{g.heading}</h2>
            <ul className="space-y-2">
              {g.topics.map((t) => (
                <TopicRow key={t.id} topic={t} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
