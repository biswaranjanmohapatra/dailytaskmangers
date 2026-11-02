import { Link, createFileRoute } from "@tanstack/react-router";

import { Panel } from "@/components/ui/primitives";
import { JAVA_QA, SPRING_QA } from "@/data/interview-qa";
import { NODE_QA } from "@/data/node-qa";
import { CN_QA, DBMS_QA, OS_QA, SYSTEM_DESIGN_QA } from "@/data/cs-qa";
import { APP_NAME } from "@/lib/brand";
import { TRACKS } from "@/lib/tracks";

export const Route = createFileRoute("/export")({
  head: () => ({
    meta: [
      { title: `All topics and PDF — ${APP_NAME}` },
      { name: "description", content: "Every topic and interview question, ready to save as PDF." },
    ],
  }),
  component: ExportPage,
});

const INTERVIEW_SETS = [
  { label: "Java interview questions", items: JAVA_QA },
  { label: "Spring Boot interview questions", items: SPRING_QA },
  { label: "Node.js interview questions", items: NODE_QA },
  { label: "Operating Systems interview questions", items: OS_QA },
  { label: "Computer Networks interview questions", items: CN_QA },
  { label: "DBMS interview questions", items: DBMS_QA },
  { label: "System Design interview questions", items: SYSTEM_DESIGN_QA },
];

function ExportPage() {
  const topicCount = TRACKS.reduce((n, t) => n + t.items.length, 0);
  const questionCount = INTERVIEW_SETS.reduce((n, s) => n + s.items.length, 0);

  return (
    <div className="space-y-5 print:space-y-4">
      <Panel className="p-5 print:border-0 print:shadow-none">
        <p className="eyebrow print:hidden">Download</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          All topics and interview questions
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground print:text-black">
          {topicCount} topics across {TRACKS.length} trackers, and {questionCount} interview
          questions with answers. To save a PDF, use Download PDF and choose “Save as PDF” as the
          printer.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border-2 border-border bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-hard-sm"
          >
            Download PDF
          </button>
          <Link
            to="/search"
            className="rounded-lg border-2 border-border bg-card px-4 py-2 text-sm font-bold text-card-foreground shadow-hard-sm"
          >
            Search topics
          </Link>
        </div>
      </Panel>

      <section aria-label="Topics" className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight">Topics</h2>
        {TRACKS.map((track) => (
          <div key={track.key} className="break-inside-avoid space-y-1">
            <h3 className="text-base font-bold">
              {track.label}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({track.items.length})
              </span>
            </h3>
            <ol className="ml-5 list-decimal space-y-0.5 text-sm">
              {track.items.map((item) => (
                <li key={item.id}>
                  <span className="font-medium">{item.name}</span>
                  <span className="text-muted-foreground"> — {item.group}</span>
                  {item.link ? (
                    <>
                      {" "}
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 underline-offset-2 hover:underline print:text-black print:no-underline dark:text-blue-400"
                      >
                        <span className="print:hidden">link ↗</span>
                        <span className="hidden print:inline">{item.link}</span>
                      </a>
                    </>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      {INTERVIEW_SETS.map((set) => (
        <section
          key={set.label}
          aria-label={set.label}
          className="space-y-3 print:break-before-page"
        >
          <h2 className="text-xl font-bold tracking-tight">{set.label}</h2>
          <ol className="space-y-3">
            {set.items.map((item, i) => (
              <li key={item.q} className="break-inside-avoid text-sm">
                <p className="font-bold">
                  {i + 1}. {item.q}
                </p>
                <p className="mt-0.5 text-muted-foreground print:text-black">{item.a}</p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
