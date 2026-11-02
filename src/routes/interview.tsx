import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Empty, Panel, inputClass } from "@/components/ui/primitives";
import { type InterviewQA, JAVA_QA, SPRING_QA } from "@/data/interview-qa";
import { NODE_QA } from "@/data/node-qa";
import { NEXTJS_QA } from "@/data/nextjs-qa";
import { CN_QA, DBMS_QA, OS_QA, SYSTEM_DESIGN_QA } from "@/data/cs-qa";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

type Subject = "java" | "spring" | "node" | "nextjs" | "os" | "cn" | "dbms" | "system-design";
const SUBJECT_KEYS: readonly Subject[] = [
  "java",
  "spring",
  "node",
  "nextjs",
  "os",
  "cn",
  "dbms",
  "system-design",
];

const SUBJECTS: Record<
  Subject,
  { label: string; qa: readonly InterviewQA[]; reference: string; referenceLabel: string }
> = {
  java: {
    label: "Java",
    qa: JAVA_QA,
    reference: "https://www.geeksforgeeks.org/java/java-interview-questions/",
    referenceLabel: "GeeksforGeeks Java interview questions",
  },
  spring: {
    label: "Spring Boot",
    qa: SPRING_QA,
    reference:
      "https://www.geeksforgeeks.org/springboot/spring-boot-interview-questions-and-answers/",
    referenceLabel: "GeeksforGeeks Spring Boot interview questions",
  },
  nextjs: {
    label: "Next.js",
    qa: NEXTJS_QA,
    reference: "https://nextjs.org/docs",
    referenceLabel: "Next.js documentation",
  },
  node: {
    label: "Node.js",
    qa: NODE_QA,
    reference: "https://www.geeksforgeeks.org/node-js/node-interview-questions-and-answers/",
    referenceLabel: "GeeksforGeeks Node.js interview questions",
  },
  os: {
    label: "Operating Systems",
    qa: OS_QA,
    reference:
      "https://www.geeksforgeeks.org/operating-systems/operating-systems-interview-questions/",
    referenceLabel: "GeeksforGeeks Operating System interview questions",
  },
  cn: {
    label: "Computer Networks",
    qa: CN_QA,
    reference:
      "https://www.geeksforgeeks.org/computer-networks/commonly-asked-computer-networks-interview-questions-set-1/",
    referenceLabel: "GeeksforGeeks Computer Networks interview questions",
  },
  dbms: {
    label: "DBMS",
    qa: DBMS_QA,
    reference: "https://www.geeksforgeeks.org/dbms/commonly-asked-dbms-interview-questions/",
    referenceLabel: "GeeksforGeeks DBMS interview questions",
  },
  "system-design": {
    label: "System Design",
    qa: SYSTEM_DESIGN_QA,
    reference:
      "https://www.geeksforgeeks.org/system-design/most-commonly-asked-system-design-interview-problems-questions/",
    referenceLabel: "GeeksforGeeks system design interview questions",
  },
};

export const Route = createFileRoute("/interview")({
  validateSearch: (search: Record<string, unknown>): { subject?: Subject } =>
    typeof search["subject"] === "string" &&
    (SUBJECT_KEYS as readonly string[]).includes(search["subject"])
      ? { subject: search["subject"] as Subject }
      : {},
  head: () => ({
    meta: [
      { title: `Interview questions — ${APP_NAME}` },
      {
        name: "description",
        content: "Java and Spring Boot interview questions with short, revision-ready answers.",
      },
    ],
  }),
  component: InterviewPage,
});

function InterviewPage() {
  const { subject: subjectParam } = Route.useSearch();
  const subject: Subject = subjectParam ?? "java";
  const info = SUBJECTS[subject];
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("All");

  const sections = useMemo(() => {
    const seen: string[] = [];
    for (const item of info.qa) if (!seen.includes(item.section)) seen.push(item.section);
    return seen;
  }, [info]);

  const q = query.trim().toLowerCase();
  const visible = info.qa.filter(
    (item) =>
      (section === "All" || item.section === section) &&
      (!q || `${item.q} ${item.a}`.toLowerCase().includes(q)),
  );

  const groups = sections
    .map((name) => ({ name, items: visible.filter((item) => item.section === name) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Interview preparation</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{info.label} interview questions</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Open a question to see its answer. Answers are written for quick revision. For more
          practice, see the{" "}
          <a
            href={info.reference}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline-offset-2 hover:underline"
            aria-label={`${info.referenceLabel} (opens in a new tab)`}
          >
            {info.referenceLabel} ↗
          </a>
          .
        </p>
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Interview subjects">
          {(Object.keys(SUBJECTS) as Subject[]).map((key) => (
            <Link
              key={key}
              to="/interview"
              search={{ subject: key }}
              role="tab"
              aria-selected={key === subject}
              className={cn(
                "rounded-lg border-2 border-border px-3 py-1.5 text-sm font-bold shadow-hard-sm",
                key === subject
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-card-foreground",
              )}
            >
              {SUBJECTS[key].label} ({SUBJECTS[key].qa.length})
            </Link>
          ))}
        </div>
      </Panel>

      <Panel className="p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            type="search"
            className={inputClass}
            placeholder="Search questions or answers…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search interview questions"
          />
          <select
            className={inputClass}
            value={section}
            onChange={(e) => setSection(e.target.value)}
            aria-label="Filter by section"
          >
            <option value="All">All sections</option>
            {sections.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
          {visible.length} of {info.qa.length} questions shown
        </p>
      </Panel>

      {groups.length === 0 ? (
        <Empty>No questions match these filters.</Empty>
      ) : (
        groups.map((g) => (
          <section key={g.name} aria-label={g.name} className="space-y-2">
            <h2 className="text-base font-bold tracking-tight">{g.name}</h2>
            <div className="space-y-2">
              {g.items.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-xl border-2 border-border bg-card p-3 open:shadow-hard-sm"
                >
                  <summary className="cursor-pointer list-none text-sm font-bold focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span
                      className="mr-2 text-muted-foreground group-open:hidden"
                      aria-hidden="true"
                    >
                      ＋
                    </span>
                    <span
                      className="mr-2 hidden text-muted-foreground group-open:inline"
                      aria-hidden="true"
                    >
                      −
                    </span>
                    {item.q}
                  </summary>
                  <p className="mt-2 border-t border-border pt-2 text-sm text-muted-foreground">
                    {item.a}
                  </p>
                  {item.example ? (
                    <pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs">
                      <code>{item.example}</code>
                    </pre>
                  ) : null}
                </details>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
