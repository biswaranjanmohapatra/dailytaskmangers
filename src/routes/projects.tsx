import { createFileRoute } from "@tanstack/react-router";

import { Bar, Chip, Panel, SectionHead, Stat, inputClass } from "@/components/ui/primitives";
import { PROJECT_STAGES, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Project Tracker — SDE Prep OS" },
      {
        name: "description",
        content:
          "Track each portfolio project from idea to resume-ready, with stack, repository and demo links.",
      },
      { property: "og:title", content: "Project Tracker — SDE Prep OS" },
      { property: "og:description", content: "Portfolio projects from idea to resume-ready." },
    ],
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { state, patchProject } = useStore();
  const projects = state.projects;
  const ready = projects.filter((p) => p.stage === "Resume Ready").length;
  const shipped = projects.filter(
    (p) => p.stage === "Deployed" || p.stage === "Resume Ready",
  ).length;

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Portfolio</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Project tracker</h1>
        <Bar
          className="mt-4"
          percent={(ready / Math.max(1, projects.length)) * 100}
          accent="lime"
        />
      </Panel>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Projects" value={projects.length} accent="grape" />
        <Stat label="Deployed" value={shipped} accent="sky" />
        <Stat label="Resume ready" value={ready} accent="mint" />
      </div>

      <SectionHead title="All projects" sub="Update the stage as each project moves forward." />
      <div className="grid gap-3 md:grid-cols-2">
        {projects.map((p) => (
          <Panel key={p.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <input
                className="min-w-0 flex-1 border-b-2 border-dashed border-border bg-transparent text-base font-bold outline-none"
                value={p.name}
                onChange={(e) => patchProject(p.id, { name: e.target.value })}
                aria-label="Project name"
              />
              <Chip accent={p.stage === "Resume Ready" ? "mint" : "sun"}>{p.stage}</Chip>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {PROJECT_STAGES.map((stage) => (
                <button
                  key={stage}
                  onClick={() => patchProject(p.id, { stage })}
                  className={cn(
                    "press rounded-md border-2 border-border px-2 py-0.5 font-mono text-[0.65rem] font-bold uppercase",
                    p.stage === stage
                      ? "bg-lime text-lime-foreground shadow-hard-sm"
                      : "bg-card text-muted-foreground",
                  )}
                >
                  {stage}
                </button>
              ))}
            </div>
            <div className="mt-3 grid gap-2">
              <input
                className={inputClass}
                placeholder="Tech stack"
                value={p.stack}
                onChange={(e) => patchProject(p.id, { stack: e.target.value })}
              />
              <input
                className={inputClass}
                placeholder="Repository link"
                value={p.repo ?? ""}
                onChange={(e) => patchProject(p.id, { repo: e.target.value })}
              />
              <input
                className={inputClass}
                placeholder="Live demo link"
                value={p.demo ?? ""}
                onChange={(e) => patchProject(p.id, { demo: e.target.value })}
              />
              <textarea
                className={inputClass}
                rows={2}
                placeholder="Notes / features built"
                value={p.notes ?? ""}
                onChange={(e) => patchProject(p.id, { notes: e.target.value })}
              />
            </div>
            <div className="mt-2 flex gap-2">
              {p.repo ? (
                <a
                  href={p.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="press rounded-lg border-2 border-border bg-card px-2.5 py-1 font-mono text-[0.65rem] font-bold uppercase shadow-hard-sm"
                >
                  Open repo ↗
                </a>
              ) : null}
              {p.demo ? (
                <a
                  href={p.demo}
                  target="_blank"
                  rel="noreferrer"
                  className="press rounded-lg border-2 border-border bg-card px-2.5 py-1 font-mono text-[0.65rem] font-bold uppercase shadow-hard-sm"
                >
                  Open demo ↗
                </a>
              ) : null}
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
