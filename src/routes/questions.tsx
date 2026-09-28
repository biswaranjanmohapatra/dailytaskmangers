import { createFileRoute } from "@tanstack/react-router";
import { A2Z_PROBLEMS } from "@/data/striverA2z";
import { UnifiedTrackerTable } from "@/components/UnifiedTrackerTable";

export const Route = createFileRoute("/questions")({
  head: () => ({
    meta: [
      { title: "Striver A2Z DSA Sheet — SDE Prep OS" },
      {
        name: "description",
        content:
          "Official Striver A2Z DSA Sheet Question Tracker with verified TakeUForward, LeetCode, and YouTube solution links.",
      },
    ],
  }),
  component: StriverA2ZQuestionsPage,
});

export function StriverA2ZQuestionsPage() {
  const items = A2Z_PROBLEMS.map((p) => ({
    id: p.id,
    index: p.index,
    name: p.name,
    group: p.section,
    category: p.section,
    difficulty: p.difficulty,
    link: p.tufUrl || p.link || `https://takeuforward.org/practice/dsa/${p.slug}`,
    sourceUrl: p.tufUrl || p.link || `https://takeuforward.org/practice/dsa/${p.slug}`,
    tufUrl: p.tufUrl,
    tufArticle: p.tufArticle,
    lcUrl: p.lcUrl,
    ytUrl: p.ytUrl,
  }));

  return (
    <UnifiedTrackerTable
      trackKey="striver-a2z"
      title="Striver A2Z DSA Sheet"
      description="Track all 495 problems in exact original sheet order with verified direct links to TakeUForward, LeetCode and YouTube solutions."
      sourceLink="https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet"
      sourceLabel="Official A2Z Sheet ↗"
      items={items}
    />
  );
}
