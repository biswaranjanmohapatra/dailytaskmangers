import { createFileRoute, notFound } from "@tanstack/react-router";
import { getTrack } from "@/lib/tracks";
import { UnifiedTrackerTable } from "@/components/UnifiedTrackerTable";

export const Route = createFileRoute("/tracks/$trackId")({
  loader: ({ params }) => {
    const track = getTrack(params.trackId);
    if (!track) throw notFound();
    return { label: track.label, description: track.description };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Unavailable — SDE Prep OS" }, { name: "robots", content: "noindex" }] };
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

function TrackPage() {
  const { trackId } = Route.useParams();
  const track = getTrack(trackId);
  if (!track) return null;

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

  const sourceLabel = track.key.includes("html") || track.key.includes("css") || track.key.includes("javascript") || track.key.includes("react") || track.key.includes("sql")
    ? `Open BigBinary ${track.label} ↗`
    : track.key === "quant" || track.key === "logical" || track.key === "verbal"
    ? `Open TUF ${track.label} ↗`
    : `Open ${track.label} ↗`;

  return (
    <UnifiedTrackerTable
      trackKey={track.key}
      title={track.label}
      description={track.description}
      sourceLink={track.link}
      sourceLabel={sourceLabel}
      items={items}
    />
  );
}
