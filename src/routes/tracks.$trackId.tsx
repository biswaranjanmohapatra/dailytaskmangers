import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import type { LibrarySubject } from "@/data/library";
import { getTrack, type ItemStatus } from "@/lib/tracks";
import {
  UnifiedTrackerTable,
  StatusButton,
  YouTubeLogoIcon,
} from "@/components/UnifiedTrackerTable";
import { DevelopmentResourceTracker } from "@/components/DevelopmentResourceTracker";
import { useStore } from "@/lib/store";
import { devUrl, getDevResource } from "@/data/development";

export const Route = createFileRoute("/tracks/$trackId")({
  loader: ({ params }) => {
    const track = getTrack(params.trackId);
    if (!track) throw notFound();
    return { label: track.label, description: track.description };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Unavailable — SDE Prep OS" }, { name: "robots", content: "noindex" }],
      };
    }
    const title = `${loaderData.label} Tracker — SDE Prep OS`;
    return {
      meta: [
        { title },
        { name: "description", content: loaderData.description },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.description },
      ],
    };
  },
  component: TrackPage,
});

/** Core CS trackers that have a matching section in the Resource Library. */
const LIBRARY_SUBJECT: Partial<Record<string, LibrarySubject>> = {
  java: "java",
  dbms: "dbms",
  os: "os",
  cn: "cn",
};

function TrackPage() {
  const { trackId } = Route.useParams();
  const track = getTrack(trackId);
  const { state, setItemStatus, patchItem } = useStore();
  if (!track) return null;

  if (trackId === "development") {
    return (
      <div className="space-y-6">
        <DevelopmentResourceTracker trackKey="development" />
        <div className="pt-2 border-t border-gray-200 dark:border-zinc-800">
          <UnifiedTrackerTable
            trackKey={track.key}
            title="Full Web Development Checklist"
            description="Topic-level tracking across HTML, CSS, JavaScript, Git, REST, and DevOps fundamentals."
            items={track.items.map((item) => ({
              id: item.id,
              index: item.index,
              name: item.name,
              group: item.group,
              category: item.group,
              difficulty: item.difficulty,
              link: item.link,
              sourceUrl: item.link,
              ytUrl: item.ytUrl,
            }))}
          />
        </div>
      </div>
    );
  }

  const items = track.items.map((item) => ({
    id: item.id,
    index: item.index,
    name: item.name,
    group: item.group,
    category: item.group,
    difficulty: item.difficulty,
    link: item.link,
    sourceUrl: item.link || item.tufUrl || undefined,
    tufUrl: item.tufUrl,
    tufArticle: item.tufArticle,
    lcUrl: item.lcUrl,
    ytUrl: item.ytUrl,
  }));

  const sourceLabel =
    track.key.includes("html") ||
    track.key.includes("css") ||
    track.key.includes("javascript") ||
    track.key.includes("react") ||
    track.key.includes("sql") ||
    track.key.includes("python")
      ? `Open BigBinary ${track.label} ↗`
      : track.key === "quant" || track.key === "logical" || track.key === "verbal"
        ? `Open TUF ${track.label} ↗`
        : `Open ${track.label} ↗`;

  const reactVideoRec = state.items["development"]?.["dev-react-video"];
  const isReactVideoSolved =
    reactVideoRec?.status === "Solved" ||
    reactVideoRec?.status === "Completed" ||
    reactVideoRec?.status === "Strong";

  const librarySubject = LIBRARY_SUBJECT[trackId];

  return (
    <div className="space-y-6">
      {librarySubject ? (
        <p className="text-xs text-gray-600 dark:text-zinc-400">
          Topic-by-topic GeeksforGeeks links for {track.label} are in the{" "}
          <Link
            to="/library"
            search={{ subject: librarySubject }}
            className="font-bold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
          >
            Resource Library
          </Link>
          .
        </p>
      ) : null}
      {/* ─── React Section: Featured Video Tutorial Resource ──── */}
      {trackId === "react" && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 dark:border-zinc-800">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                ▶ Video Tutorial (Independent Resource)
              </span>
              <h2 className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                React.js Video Learning Resource
              </h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                Tracked independently. The 22 BigBinary React chapters below remain completely
                intact.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right text-xs">
                <span className="font-semibold text-gray-500 dark:text-zinc-400">Status: </span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {reactVideoRec?.status || "Not Started"}
                </span>
              </div>
              <StatusButton
                status={reactVideoRec?.status}
                onChange={(ns: ItemStatus) => setItemStatus("development", "dev-react-video", ns)}
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <a
                href={devUrl("dev-react-video")}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
              >
                <span>React.js — Video Tutorial</span>
                <YouTubeLogoIcon className="h-4 w-4 shrink-0 text-red-600 group-hover:scale-110 transition-transform" />
              </a>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="text-gray-500 dark:text-zinc-400">Planned: </span>
                <input
                  type="date"
                  value={
                    reactVideoRec?.assigned ||
                    getDevResource("dev-react-video")?.legacyPlannedDate ||
                    ""
                  }
                  onChange={(e) =>
                    patchItem("development", "dev-react-video", { assigned: e.target.value })
                  }
                  className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-xs font-semibold text-gray-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
                />
              </div>

              <div>
                <span className="text-gray-500 dark:text-zinc-400">Completion: </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {isReactVideoSolved ? reactVideoRec?.completed || "Completed" : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Chapter Tracker Table ─────────────────────────── */}
      <UnifiedTrackerTable
        trackKey={track.key}
        title={track.label}
        description={track.description}
        sourceLink={track.link}
        sourceLabel={sourceLabel}
        items={items}
      />
    </div>
  );
}
